from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import httpx
import time
from datetime import datetime, timedelta




class GenerateRequest(BaseModel):
    prompt: str
    conversation_history: Optional[list] = []
    model: Optional[str] = None
    group_id: Optional[str] = None





app = FastAPI(title="SoftBook AI Backend with Enhanced Group Study")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================
# 🔧 CONFIGURATIONS
# ============================================

# Azure OpenAI (Premium users ke liye)
AZURE_ENDPOINT = "https://rahat-mgau1qoj-eastus2.cognitiveservices.azure.com/"
DEPLOYMENT_NAME = "gpt-4o"
API_VERSION = "2024-12-01-preview"
API_KEYS = {
    "endpoint1": 
}

# GROQ API (Free & Fast)
GROQ_API_KEY = 
GROQ_MODEL = 

# Quota limits
QUOTA_CONFIG = {
    "premium": {
        "gpt4o": 30,
        "groq": 70,
        "reset_hours": 4
    },
    "free": {
        "groq": 50,
        "reset_hours": 4
    }
}

# User database
users_db = {}

# ============================================
# 📊 DATA MODELS
# ============================================

class Message(BaseModel):
    role: str
    content: str

class GenerateRequest(BaseModel):
    prompt: str
    user_id: str
    subscription_type: str = "free"
    conversation_history: Optional[List[Message]] = []
    book_context: Optional[str] = ""
    max_tokens: Optional[int] = 2000
    temperature: Optional[float] = 0.7
    show_thinking: Optional[bool] = True

class GenerateResponse(BaseModel):
    content: str
    thinking: Optional[str] = None
    word_count: int
    model_used: str
    response_time: float
    status: str
    quota_info: dict

class UserQuotaResponse(BaseModel):
    user_id: str
    subscription_type: str
    gpt4o_remaining: int
    groq_remaining: int
    total_used: int
    reset_time: str
    current_model: str

# Enhanced Group Study Models
class GroupTopic(BaseModel):
    id: int
    title: str
    content: str
    creator_id: str
    discussion: List[Dict[str, Any]] = []
    created_at: str
    shared_by: Optional[str] = None
    likes: int = 0
    tags: List[str] = []

class GroupNote(BaseModel):
    id: int
    text: str
    color: str
    created_at: str
    user_id: str

class GroupPost(BaseModel):
    id: int
    user_id: str
    content: str
    timestamp: str
    likes: int = 0

class GroupStudy(BaseModel):
    id: int
    name: str
    admin_user_id: str
    members: List[str] = []
    posts: List[GroupPost] = []
    topics: List[GroupTopic] = []
    notes: List[GroupNote] = []
    created_at: str
    max_members: int = 15

class CreateGroupRequest(BaseModel):
    name: str
    admin_id: str

class CreateTopicRequest(BaseModel):
    title: str
    content: str
    creator_id: str
    discussion: List[Dict[str, Any]] = []
    created_at: str
    shared_by: Optional[str] = None
    likes: int = 0
    tags: List[str] = []

class TopicDiscussionRequest(BaseModel):
    prompt: str
    user_id: str
    subscription_type: str = "free"
    conversation_history: Optional[List[Message]] = []
    book_context: Optional[str] = ""
    temperature: Optional[float] = 0.7
    max_tokens: Optional[int] = 2000

class JoinGroupRequest(BaseModel):
    user_id: str

class KickMemberRequest(BaseModel):
    user_id: str

class AddNoteRequest(BaseModel):
    note: GroupNote
    user_id: str

class UpdateNoteRequest(BaseModel):
    text: str
    user_id: str

class DeleteNoteRequest(BaseModel):
    user_id: str

class AddPostRequest(BaseModel):
    post: GroupPost
    user_id: str

class ShareTopicRequest(BaseModel):
    shared_by: str
    share_note: str

class LikeTopicRequest(BaseModel):
    user_id: str

class UpdateTopicsRequest(BaseModel):
    topics: List[GroupTopic]

# In-memory storage
group_studies_db = {}

# ============================================
# 🔐 USER QUOTA MANAGEMENT
# ============================================

def get_or_create_user(user_id: str, subscription_type: str):
    """User ko database mein get/create karo"""
    if user_id not in users_db:
        print(f"\n✅ Creating new user: {user_id} ({subscription_type})")
        users_db[user_id] = {
            "user_id": user_id,
            "subscription_type": subscription_type,
            "gpt4o_quota": QUOTA_CONFIG["premium"]["gpt4o"] if subscription_type == "premium" else 0,
            "groq_quota": QUOTA_CONFIG[subscription_type]["groq"],
            "last_reset_time": datetime.now().isoformat(),
            "total_prompts_used": 0,
            "current_model": "gpt-4o" if subscription_type == "premium" else "groq"
        }
    else:
        if users_db[user_id]["subscription_type"] != subscription_type:
            print(f"\n🔄 Updating subscription: {user_id} -> {subscription_type}")
            users_db[user_id]["subscription_type"] = subscription_type
            users_db[user_id]["gpt4o_quota"] = QUOTA_CONFIG["premium"]["gpt4o"] if subscription_type == "premium" else 0
            users_db[user_id]["groq_quota"] = QUOTA_CONFIG[subscription_type]["groq"]
            users_db[user_id]["current_model"] = "gpt-4o" if subscription_type == "premium" else "groq"
    
    return users_db[user_id]

def check_and_reset_quota(user: dict):
    """4 hours check karo aur reset karo"""
    last_reset = datetime.fromisoformat(user["last_reset_time"])
    reset_hours = QUOTA_CONFIG[user["subscription_type"]]["reset_hours"]
    
    if datetime.now() - last_reset >= timedelta(hours=reset_hours):
        print(f"\n🔄 Resetting quota for user: {user['user_id']}")
        if user["subscription_type"] == "premium":
            user["gpt4o_quota"] = QUOTA_CONFIG["premium"]["gpt4o"]
            user["groq_quota"] = QUOTA_CONFIG["premium"]["groq"]
            user["current_model"] = "gpt-4o"
        else:
            user["groq_quota"] = QUOTA_CONFIG["free"]["groq"]
            user["current_model"] = "groq"
        
        user["last_reset_time"] = datetime.now().isoformat()
        user["total_prompts_used"] = 0
        return True
    return False

def get_available_model(user: dict):
    """Check karo kaun sa model available hai"""
    check_and_reset_quota(user)
    
    if user["subscription_type"] == "premium":
        if user["gpt4o_quota"] > 0:
            print(f"📊 Using GPT-4o (Remaining: {user['gpt4o_quota']})")
            return "gpt-4o"
        elif user["groq_quota"] > 0:
            print(f"📊 GPT-4o exhausted, switching to Groq (Remaining: {user['groq_quota']})")
            return "groq"
        else:
            print(f"⚠️ All quotas exhausted for {user['user_id']}")
            return None
    else:
        if user["groq_quota"] > 0:
            print(f"📊 Using Groq (Remaining: {user['groq_quota']})")
            return "groq"
        else:
            print(f"⚠️ Quota exhausted for {user['user_id']}")
            return None

def deduct_quota(user: dict, model: str):
    """Quota se deduct karo"""
    if model == "gpt-4o":
        user["gpt4o_quota"] -= 1
        print(f"✅ Deducted GPT-4o quota. Remaining: {user['gpt4o_quota']}")
    elif model == "groq":
        user["groq_quota"] -= 1
        print(f"✅ Deducted Groq quota. Remaining: {user['groq_quota']}")
    
    user["total_prompts_used"] += 1
    user["current_model"] = model

def get_time_until_reset(user: dict):
    """Kitna time baaki hai reset mein"""
    last_reset = datetime.fromisoformat(user["last_reset_time"])
    reset_hours = QUOTA_CONFIG[user["subscription_type"]]["reset_hours"]
    reset_time = last_reset + timedelta(hours=reset_hours)
    remaining = reset_time - datetime.now()
    
    hours = int(remaining.total_seconds() // 3600)
    minutes = int((remaining.total_seconds() % 3600) // 60)
    return f"{hours}h {minutes}m"

# ============================================
# 🤖 AI MODEL FUNCTIONS
# ============================================

async def call_azure_gpt4o(messages: list, max_tokens: int, temperature: float):
    """Azure GPT-4o ko call karo"""
    print("\n🚀 Calling Azure GPT-4o...")
    azure_url = (
        f"{AZURE_ENDPOINT.rstrip('/')}/openai/deployments/"
        f"{DEPLOYMENT_NAME}/chat/completions"
        f"?api-version={API_VERSION}"
    )
    
    headers = {
        "Content-Type": "application/json",
        "api-key": API_KEYS["endpoint1"]
    }
    
    payload = {
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "top_p": 0.95,
        "frequency_penalty": 0.3,
        "presence_penalty": 0.2
    }
    
    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(azure_url, json=payload, headers=headers)
        
        if response.status_code != 200:
            error_msg = f"Azure API Error: {response.status_code} - {response.text}"
            print(f"❌ {error_msg}")
            raise Exception(error_msg)
        
        result = response.json()
        content = result['choices'][0]['message']['content']
        print(f"✅ GPT-4o Response received ({len(content)} chars)")
        return content

async def call_groq_llama(messages: list, max_tokens: int, temperature: float):
    """Groq Llama ko call karo - Fast & Free!"""
    print("\n🚀 Calling Groq Llama (Fast & Free)...")
    
    url = "https://api.groq.com/openai/v1/chat/completions"
    
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": GROQ_MODEL,
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "top_p": 0.95,
        "stream": False
    }
    
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(url, json=payload, headers=headers)
            
            if response.status_code == 200:
                result = response.json()
                content = result['choices'][0]['message']['content']
                print(f"✅ Groq Response received ({len(content)} chars)")
                return content
            else:
                error_msg = f"Groq API Error: {response.status_code} - {response.text}"
                print(f"❌ {error_msg}")
                raise Exception(error_msg)
                
    except Exception as e:
        print(f"❌ Groq Error: {str(e)}")
        raise Exception(f"Groq API call failed: {str(e)}")

# ============================================
# 🌐 BASIC API ENDPOINTS
# ============================================

@app.get("/")
async def root():
    return {
        "message": "✅ SoftBook AI Backend with Enhanced Group Study",
        "status": "online",
        "version": "6.0.1",
        "features": [
            "Premium + Free User Management",
            "GPT-4o (Premium 30 prompts)",
            "Groq Llama (Premium 70 + Free 50 prompts)",
            "4-hour auto quota reset",
            "Smart model switching",
            "Enhanced Group Study with Topics & AI Discussions",
            "Shared Notes & Posts"
        ],
        "active_users": len(users_db),
        "active_groups": len(group_studies_db),
        "models": {
            "premium": "GPT-4o + Groq Llama",
            "free": "Groq Llama"
        }
    }

@app.get("/user/quota/{user_id}")
async def get_user_quota(user_id: str, subscription_type: str = "free"):
    """User ka quota check karo"""
    user = get_or_create_user(user_id, subscription_type)
    check_and_reset_quota(user)
    
    return UserQuotaResponse(
        user_id=user["user_id"],
        subscription_type=user["subscription_type"],
        gpt4o_remaining=user["gpt4o_quota"],
        groq_remaining=user["groq_quota"],
        total_used=user["total_prompts_used"],
        reset_time=get_time_until_reset(user),
        current_model=user["current_model"]
    )

@app.post("/generate", response_model=GenerateResponse)
async def generate_content(request: GenerateRequest):
    start_time = time.time()
    
    print(f"\n{'='*60}")
    print(f"📨 New request from: {request.user_id}")
    print(f"   Subscription: {request.subscription_type}")
    print(f"   Prompt: {request.prompt[:50]}...")
    
    user = get_or_create_user(request.user_id, request.subscription_type)
    available_model = get_available_model(user)
    
    if not available_model:
        print(f"⚠️ Quota exceeded for {user['user_id']}")
        return GenerateResponse(
            content=f"⏳ **Quota Limit Reached!**\n\nAapka quota khatam ho gaya hai.\n\n🕐 Reset hoga: **{get_time_until_reset(user)}** mein\n\n{'⭐ Premium user ban kar unlimited access pao!' if user['subscription_type'] == 'free' else '✅ Thoda wait karo, quota reset hone wala hai!'}",
            thinking=None,
            word_count=0,
            model_used="quota_exceeded",
            response_time=round(time.time() - start_time, 2),
            status="quota_exceeded",
            quota_info={
                "gpt4o_remaining": user["gpt4o_quota"],
                "groq_remaining": user["groq_quota"],
                "reset_in": get_time_until_reset(user),
                "current_model": user["current_model"]
            }
        )
    
    system_prompt = """You are SoftBook AI, an intelligent study companion created by the Soft-Book team.

**Your Role:**
- Friendly tutor and research assistant
- Help students understand topics clearly
- Mix English and Urdu/Roman Urdu naturally for Pakistani students

**Response Style:**
- Give clear, structured answers
- Use examples when helpful
- Keep explanations simple and practical
- Be conversational and supportive

Now respond naturally to the student's question."""

    if request.book_context:
        system_prompt += f"\n\n**Context:** {request.book_context}"
    
    messages = [{"role": "system", "content": system_prompt}]
    
    for msg in request.conversation_history[-10:]:
        messages.append({"role": msg.role, "content": msg.content})
    
    messages.append({"role": "user", "content": request.prompt})
    
    try:
        if available_model == "gpt-4o":
            raw_content = await call_azure_gpt4o(messages, request.max_tokens, request.temperature)
        else:
            raw_content = await call_groq_llama(messages, request.max_tokens, request.temperature)
        
        deduct_quota(user, available_model)
        
        thinking_content = None
        main_content = raw_content
        
        if request.show_thinking and "<thinking>" in raw_content:
            try:
                thinking_start = raw_content.find("<thinking>") + 10
                thinking_end = raw_content.find("</thinking>")
                thinking_content = raw_content[thinking_start:thinking_end].strip()
                
                answer_start = raw_content.find("<answer>") + 8
                answer_end = raw_content.find("</answer>")
                
                if answer_start > 0 and answer_end > 0:
                    main_content = raw_content[answer_start:answer_end].strip()
                else:
                    main_content = raw_content[thinking_end + 11:].strip()
            except:
                main_content = raw_content
        
        word_count = len(main_content.split())
        response_time = round(time.time() - start_time, 2)
        
        print(f"✅ Response generated successfully")
        print(f"   Model: {available_model}")
        print(f"   Words: {word_count}")
        print(f"   Time: {response_time}s")
        print(f"{'='*60}\n")
        
        return GenerateResponse(
            content=main_content,
            thinking=thinking_content,
            word_count=word_count,
            model_used=available_model,
            response_time=response_time,
            status="success",
            quota_info={
                "gpt4o_remaining": user["gpt4o_quota"],
                "groq_remaining": user["groq_quota"],
                "reset_in": get_time_until_reset(user),
                "current_model": user["current_model"]
            }
        )
    
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return GenerateResponse(
            content=f"❌ Error: {str(e)}\n\nKripya thodi der baad try karein.",
            thinking=None,
            word_count=0,
            model_used="error",
            response_time=round(time.time() - start_time, 2),
            status="error",
            quota_info={
                "gpt4o_remaining": user["gpt4o_quota"],
                "groq_remaining": user["groq_quota"],
                "reset_in": get_time_until_reset(user),
                "current_model": user["current_model"]
            }
        )

# ============================================
# 🆕 ENHANCED GROUP STUDY ENDPOINTS
# ============================================

@app.post("/group/create")
async def create_group(request: CreateGroupRequest):
    """Create a new group study"""
    group_id = int(time.time() * 1000)  # Unique ID based on timestamp
    group_data = {
        "id": group_id,
        "name": request.name,
        "admin_user_id": request.admin_id,
        "members": [request.admin_id],
        "posts": [],
        "topics": [],
        "notes": [],
        "created_at": datetime.now().isoformat(),
        "max_members": 15
    }
    group_studies_db[group_id] = group_data
    print(f"✅ Created group: {request.name} (ID: {group_id}) by {request.admin_id}")
    return {"success": True, "group": group_data}

@app.get("/groups")
async def get_groups():
    """Get all groups"""
    groups = [
        {
            "id": group["id"],
            "name": group["name"],
            "admin_user_id": group["admin_user_id"],
            "members": group["members"],
            "posts": group["posts"],
            "notes": group["notes"],
            "created_at": group["created_at"],
            "max_members": group["max_members"]
        } for group in group_studies_db.values()
    ]
    print(f"✅ Fetched {len(groups)} groups")
    return {"groups": groups}

@app.get("/group/{group_id}")
async def get_group(group_id: str):
    """Get specific group details"""
    try:
        group_id_int = int(group_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid group ID format")
    
    if group_id_int not in group_studies_db:
        raise HTTPException(status_code=404, detail="Group not found")
    
    group = group_studies_db[group_id_int]
    group_data = {
        "id": group["id"],
        "name": group["name"],
        "admin_user_id": group["admin_user_id"],
        "members": group["members"],
        "posts": group["posts"],
        "notes": group["notes"],
        "created_at": group["created_at"],
        "max_members": group["max_members"]
    }
    print(f"✅ Fetched group: {group_id_int}")
    return {"group": group_data}

@app.post("/group/{group_id}/join")
async def join_group(group_id: str, request: JoinGroupRequest):
    """Join a group"""
    try:
        group_id_int = int(group_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid group ID format")
    
    if group_id_int not in group_studies_db:
        raise HTTPException(status_code=404, detail="Group not found")
    
    group = group_studies_db[group_id_int]
    if len(group["members"]) >= group["max_members"]:
        return {"success": False, "message": "Group full"}
    
    if request.user_id not in group["members"]:
        group["members"].append(request.user_id)
        print(f"✅ User {request.user_id} joined group {group_id_int}")
    
    return {"success": True, "group": group}

@app.post("/group/{group_id}/leave")
async def leave_group(group_id: str, request: JoinGroupRequest):
    """Allow a member to leave a group"""
    try:
        group_id_int = int(group_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid group ID format")
    
    if group_id_int not in group_studies_db:
        raise HTTPException(status_code=404, detail="Group not found")
    
    group = group_studies_db[group_id_int]
    if request.user_id not in group["members"]:
        raise HTTPException(status_code=400, detail="User not in group")
    if request.user_id == group["admin_user_id"]:
        raise HTTPException(status_code=400, detail="Admin cannot leave group")
    
    group["members"] = [m for m in group["members"] if m != request.user_id]
    print(f"✅ User {request.user_id} left group {group_id_int}")
    
    return {"success": True, "group": group}

@app.delete("/group/{group_id}")
async def delete_group(group_id: str, request: JoinGroupRequest):
    """Delete a group (admin only)"""
    try:
        group_id_int = int(group_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid group ID format")
    
    if group_id_int not in group_studies_db:
        raise HTTPException(status_code=404, detail="Group not found")
    
    group = group_studies_db[group_id_int]
    if request.user_id != group["admin_user_id"]:
        raise HTTPException(status_code=403, detail="Only admin can delete group")
    
    del group_studies_db[group_id_int]
    print(f"✅ Group {group_id_int} deleted by {request.user_id}")
    
    return {"success": True}

@app.post("/group/{group_id}/kick")
async def kick_member(group_id: str, request: KickMemberRequest):
    """Kick a member from group (admin only)"""
    try:
        group_id_int = int(group_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid group ID format")
    
    if group_id_int not in group_studies_db:
        raise HTTPException(status_code=404, detail="Group not found")
    
    group = group_studies_db[group_id_int]
    if request.user_id == group["admin_user_id"]:
        raise HTTPException(status_code=400, detail="Admin cannot be kicked")
    
    if request.user_id in group["members"]:
        group["members"].remove(request.user_id)
        print(f"✅ User {request.user_id} kicked from group {group_id_int}")
    
    return {"success": True, "group": group}

# ============================================
# 🆕 GROUP NOTES ENDPOINTS - FIXED
# ============================================

@app.post("/group/{group_id}/notes")
async def add_group_note(group_id: str, request: AddNoteRequest):
    """Add a shared note to group"""
    try:
        group_id_int = int(group_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid group ID format")
    
    if group_id_int not in group_studies_db:
        raise HTTPException(status_code=404, detail="Group not found")
    
    group = group_studies_db[group_id_int]
    
    note_data = {
        "id": request.note.id,
        "text": request.note.text,
        "color": request.note.color,
        "created_at": request.note.created_at,
        "user_id": request.note.user_id
    }
    
    if "notes" not in group:
        group["notes"] = []
    
    group["notes"].append(note_data)
    print(f"✅ Added note to group {group_id_int} by {request.user_id}")
    
    return {"success": True, "note": note_data}

@app.put("/group/{group_id}/notes/{note_id}")
async def update_group_note(group_id: str, note_id: int, request: UpdateNoteRequest):
    """Update a shared note"""
    try:
        group_id_int = int(group_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid group ID format")
    
    if group_id_int not in group_studies_db:
        raise HTTPException(status_code=404, detail="Group not found")
    
    group = group_studies_db[group_id_int]
    
    for note in group.get("notes", []):
        if note["id"] == note_id and note["user_id"] == request.user_id:
            note["text"] = request.text
            print(f"✅ Updated note {note_id} in group {group_id_int} by {request.user_id}")
            return {"success": True, "note": note}
    
    raise HTTPException(status_code=404, detail="Note not found or not authorized")

@app.delete("/group/{group_id}/notes/{note_id}")
async def delete_group_note(group_id: str, note_id: int, request: DeleteNoteRequest):
    """Delete a shared note"""
    try:
        group_id_int = int(group_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid group ID format")
    
    if group_id_int not in group_studies_db:
        raise HTTPException(status_code=404, detail="Group not found")
    
    group = group_studies_db[group_id_int]
    
    for i, note in enumerate(group.get("notes", [])):
        if note["id"] == note_id and note["user_id"] == request.user_id:
            del group["notes"][i]
            print(f"✅ Deleted note {note_id} from group {group_id_int} by {request.user_id}")
            return {"success": True}
    
    raise HTTPException(status_code=404, detail="Note not found or not authorized")

# ============================================
# 🆕 GROUP POSTS ENDPOINTS - FIXED
# ============================================

@app.post("/group/{group_id}/posts")
async def add_group_post(group_id: str, request: AddPostRequest):
    """Add a post to group"""
    try:
        group_id_int = int(group_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid group ID format")
    
    if group_id_int not in group_studies_db:
        raise HTTPException(status_code=404, detail="Group not found")
    
    group = group_studies_db[group_id_int]
    
    post_data = {
        "id": request.post.id,
        "user_id": request.post.user_id,
        "content": request.post.content,
        "timestamp": request.post.timestamp,
        "likes": request.post.likes
    }
    
    if "posts" not in group:
        group["posts"] = []
    
    group["posts"].append(post_data)
    print(f"✅ Added post to group {group_id_int} by {request.user_id}")
    
    return {"success": True, "post": post_data}

# ============================================
# 🔍 DEBUG & HEALTH ENDPOINTS
# ============================================

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": time.time(),
        "users_registered": len(users_db),
        "active_groups": len(group_studies_db),
        "models_available": {
            "premium": ["gpt-4o", "groq-llama"],
            "free": ["groq-llama"]
        },
        "groq_model": GROQ_MODEL
    }

@app.get("/debug/users")
async def debug_users():
    """Debug: All users ka data dekho"""
    return {
        "total_users": len(users_db),
        "users": users_db
    }

@app.get("/debug/groups")
async def debug_groups():
    """Debug: All groups ka data dekho"""
    return {
        "total_groups": len(group_studies_db),
        "groups": group_studies_db
    }

if __name__ == "__main__":
    import uvicorn
    print("\n" + "="*60)
    print("🚀 SoftBook AI Backend with Enhanced Group Study")
    print("="*60)
    print(f"📊 Premium: GPT-4o (30) + Groq Llama (70)")
    print(f"🆓 Free: Groq Llama (50)")
    print(f"⏰ Reset: Every 4 hours")
    print(f"🤖 Groq Model: {GROQ_MODEL}")
    print(f"📚 Enhanced Features:")
    print(f"   - Group Topics with AI Discussions")
    print(f"   - Shared Notes Management")
    print(f"   - Posts & Social Features")
    print(f"   - Real-time Group Collaboration")
    print("="*60 + "\n")
    
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)


