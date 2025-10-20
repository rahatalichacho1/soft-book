<script>
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import { onMount } from "svelte";

  let BACKEND_URL = "http://127.0.0.1:8000";
  let groupId = null;
  let groupData = {};
  let messages = [];
  let chatInput = "";
  let newNoteText = "";
  let noteColor = "#ffd166";
  let newPostContent = "";
  let commentInputs = {};
  let loading = true;
  let userId = null;
  let userName = "";
  let subscriptionType = "free";
  let showAIChat = false;
  let activeTab = "posts";
  let isDark = true;

  $: groupId = $page?.params?.id || null;

  // Save to backend
  function saveToBackend(key, data) {
    try {
      const storageKey = `${key}_${groupId}`;
      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch (e) {
      console.error("Save failed:", e);
    }
  }

  // Load from backend
  function loadFromBackend(key) {
    try {
      const storageKey = `${key}_${groupId}`;
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.error("Load failed:", e);
      return null;
    }
  }

  onMount(async () => {
    // Load user info
    userId = localStorage.getItem("softbook_user_id") || `user_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    userName = localStorage.getItem("softbook_user_name") || prompt("Apna naam enter karein:") || `User_${Date.now()}`;
    localStorage.setItem("softbook_user_id", userId);
    localStorage.setItem("softbook_user_name", userName);

    // Load theme
    const savedTheme = localStorage.getItem("group_theme");
    if (savedTheme) {
      isDark = savedTheme === "dark";
    }

    await fetchGroupData();
  });

  function toggleTheme() {
    isDark = !isDark;
    localStorage.setItem("group_theme", isDark ? "dark" : "light");
  }

  async function fetchGroupData() {
    if (!groupId) return;
    
    // Load local data first
    const localPosts = loadFromBackend("group_posts") || [];
    const localNotes = loadFromBackend("group_notes") || [];
    const localMessages = loadFromBackend("group_messages") || [];
    
    try {
      const response = await fetch(`${BACKEND_URL}/group/${groupId}`);
      if (response.ok) {
        const data = await response.json();
        groupData = data.group;
        groupData.posts = localPosts.length > 0 ? localPosts : (groupData.posts || []);
        groupData.notes = localNotes.length > 0 ? localNotes : (groupData.notes || []);
        groupData.members = groupData.members || [];
        messages = localMessages;
      }
    } catch (err) {
      console.error("Error:", err);
      groupData = {
        name: "Study Group",
        posts: localPosts,
        notes: localNotes,
        members: []
      };
      messages = localMessages;
    } finally {
      loading = false;
    }
  }

  async function sendChatMessage() {
    if (!chatInput.trim()) return;
    const userMessage = { 
      role: "user", 
      content: chatInput,
      userName: userName,
      timestamp: new Date().toLocaleString()
    };
    messages = [...messages, userMessage];
    saveToBackend("group_messages", messages);

    try {
      const response = await fetch(`${BACKEND_URL}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: chatInput,
          user_id: userId,
          subscription_type: subscriptionType,
          conversation_history: messages.slice(-10),
          max_tokens: 2000,
          temperature: 0.7,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        messages = [...messages, { 
          role: "assistant", 
          content: data.content,
          timestamp: new Date().toLocaleString()
        }];
        saveToBackend("group_messages", messages);
      }
    } catch (err) {
      console.error("Chat error:", err);
    }

    chatInput = "";
  }

  async function addGroupNote() {
    if (!newNoteText.trim()) {
      alert("Note likhein!");
      return;
    }
    const note = {
      id: Date.now(),
      text: newNoteText,
      color: noteColor,
      created_at: new Date().toISOString(),
      user_id: userId,
      user_name: userName,
    };

    groupData.notes = [...(groupData.notes || []), note];
    saveToBackend("group_notes", groupData.notes);
    newNoteText = "";
  }

  async function addGroupPost() {
    if (!newPostContent.trim()) {
      alert("Post likhein!");
      return;
    }
    const post = {
      id: Date.now(),
      user_id: userId,
      user_name: userName,
      content: newPostContent,
      timestamp: new Date().toISOString(),
      likes: 0,
      comments: [],
      likedBy: [],
      showComments: false
    };

    groupData.posts = [...(groupData.posts || []), post];
    saveToBackend("group_posts", groupData.posts);
    newPostContent = "";
  }

  function likePost(postId) {
    groupData.posts = groupData.posts.map(post => {
      if (post.id === postId) {
        if (post.likedBy?.includes(userId)) {
          return {
            ...post,
            likes: post.likes - 1,
            likedBy: post.likedBy.filter(id => id !== userId)
          };
        } else {
          return {
            ...post,
            likes: post.likes + 1,
            likedBy: [...(post.likedBy || []), userId]
          };
        }
      }
      return post;
    });
    saveToBackend("group_posts", groupData.posts);
  }

  function toggleComments(postId) {
    groupData.posts = groupData.posts.map(post => {
      if (post.id === postId) {
        return { ...post, showComments: !post.showComments };
      }
      return post;
    });
  }

  function addComment(postId) {
    const commentText = commentInputs[postId];
    if (!commentText?.trim()) return;

    groupData.posts = groupData.posts.map(post => {
      if (post.id === postId) {
        return {
          ...post,
          comments: [...(post.comments || []), {
            id: Date.now(),
            user_name: userName,
            text: commentText,
            timestamp: new Date().toLocaleString()
          }]
        };
      }
      return post;
    });
    
    commentInputs[postId] = "";
    saveToBackend("group_posts", groupData.posts);
  }

  function deleteNote(noteId) {
    if (confirm("Note delete karein?")) {
      groupData.notes = groupData.notes.filter(n => n.id !== noteId);
      saveToBackend("group_notes", groupData.notes);
    }
  }

  function deletePost(postId) {
    if (confirm("Post delete karein?")) {
      groupData.posts = groupData.posts.filter(p => p.id !== postId);
      saveToBackend("group_posts", groupData.posts);
    }
  }

function goBack() {
  localStorage.setItem("refresh_groups", Date.now().toString());
  goto("/");
}
  async function deleteGroup() {
  if (!groupData.admin_user_id || groupData.admin_user_id !== userId) {
    alert("Only the admin can delete the group!");
    return;
  }
  if (!confirm("Are you sure you want to delete this group? This action cannot be undone.")) return;

  try {
    const response = await fetch(`${BACKEND_URL}/group/${groupId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId }),
    });
    if (response.ok) {
      localStorage.removeItem(`group_posts_${groupId}`);
      localStorage.removeItem(`group_notes_${groupId}`);
      localStorage.removeItem(`group_messages_${groupId}`);
      alert("✅ Group deleted!");
      localStorage.setItem("refresh_groups", Date.now().toString());
      goto("/");
    } else {
      console.error("Delete failed:", response.status);
      alert("Group delete nahi ho paya!");
    }
  } catch (error) {
    console.error("Error deleting group:", error);
    alert(`Group delete nahi ho paya! Error: ${error.message}`);
  }
}

async function leaveGroup() {
  if (groupData.admin_user_id === userId) {
    alert("Admins cannot leave the group. Please delete the group or transfer admin rights.");
    return;
  }
  if (!confirm("Are you sure you want to leave this group?")) return;

  try {
    const response = await fetch(`${BACKEND_URL}/group/${groupId}/leave`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId }),
    });
    if (response.ok) {
      alert("✅ You have left the group!");
      localStorage.setItem("refresh_groups", Date.now().toString());
      goto("/");
    } else {
      console.error("Leave failed:", response.status);
      alert("Group leave nahi ho paya!");
    }
  } catch (error) {
    console.error("Error leaving group:", error);
    alert(`Group leave nahi ho paya! Error: ${error.message}`);
  }
}
</script>

<div class="group-page" class:dark={isDark}>
  <!-- Theme Toggle -->
  <button class="theme-toggle" on:click={toggleTheme} title={isDark ? "Light Mode" : "Dark Mode"}>
    {isDark ? "☀️" : "🌙"}
  </button>

  <!-- Fixed AI Assistant Button -->
  {#if !showAIChat}
    <button class="ai-assistant-btn" on:click={() => showAIChat = true}>
      <div class="ai-icon">🤖</div>
      <span class="ai-label">AI Help</span>
    </button>
  {/if}

  <!-- AI Chat Sidebar -->
  {#if showAIChat}
    <div class="ai-chat-sidebar">
      <div class="ai-header">
        <h3>🤖 AI Study Assistant</h3>
        <button class="close-btn" on:click={() => showAIChat = false}>✕</button>
      </div>
      
      <div class="ai-messages">
        {#if messages.length === 0}
          <div class="ai-welcome">
            <p>👋 Hello! Main aapki study mein help karunga.</p>
            <div class="suggestions">
              <button on:click={() => chatInput = "Is topic ke main points batao"}>📝 Main Points</button>
              <button on:click={() => chatInput = "Examples chahiye"}>💡 Examples</button>
              <button on:click={() => chatInput = "Quiz banao"}>🎯 Quiz</button>
            </div>
          </div>
        {/if}
        {#each messages as msg}
          <div class="ai-message {msg.role}">
            {#if msg.role === "user"}
              <div class="msg-avatar user-avatar">👤</div>
            {:else}
              <div class="msg-avatar ai-avatar">🤖</div>
            {/if}
            <div class="msg-content">
              <span class="msg-name">{msg.userName || "AI"}</span>
              <p>{msg.content}</p>
              <span class="msg-time">{msg.timestamp}</span>
            </div>
          </div>
        {/each}
      </div>

      <div class="ai-input-box">
        <textarea 
          bind:value={chatInput} 
          placeholder="AI se kuch puchein..."
          on:keydown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), sendChatMessage())}
        ></textarea>
        <button on:click={sendChatMessage}>
          📤
        </button>
      </div>
    </div>
  {/if}

  <!-- Main Content -->
  <div class="main-content" class:shifted={showAIChat}>
   <div class="group-header">
  <button class="back-btn" on:click={goBack}>← Back</button>
  <div class="group-info">
    <h1>{groupData.name || "Study Group"}</h1>
    <p>👥 {groupData.members?.length || 0} Members • 👤 {userName}</p>
  </div>
  <div class="group-actions">
    {#if groupData.admin_user_id === userId}
      <button class="delete-group-btn" on:click={deleteGroup}>🗑️ Delete Group</button>
    {:else}
      <button class="leave-group-btn" on:click={leaveGroup}>🚪 Leave Group</button>
    {/if}
  </div>
</div>

    <!-- Tabs -->
    <div class="tabs">
      <button 
        class="tab" 
        class:active={activeTab === "posts"}
        on:click={() => activeTab = "posts"}
      >
        📝 Posts ({groupData.posts?.length || 0})
      </button>
      <button 
        class="tab" 
        class:active={activeTab === "notes"}
        on:click={() => activeTab = "notes"}
      >
        📌 Notes ({groupData.notes?.length || 0})
      </button>
      <button 
        class="tab" 
        class:active={activeTab === "members"}
        on:click={() => activeTab = "members"}
      >
        👥 Members
      </button>
    </div>

    <!-- Posts Tab -->
    {#if activeTab === "posts"}
      <div class="posts-section">
        <div class="create-post">
          <textarea 
            bind:value={newPostContent} 
            placeholder="Apne thoughts share karein..."
          ></textarea>
          <button class="post-btn" on:click={addGroupPost}>📤 Post karein</button>
        </div>

        <div class="posts-list">
          {#if groupData.posts?.length === 0}
            <div class="empty-state">
              <p>Abhi koi post nahi hai. Pehla post karein! 🎉</p>
            </div>
          {/if}
          {#each groupData.posts || [] as post (post.id)}
            <div class="post-card">
              <div class="post-header">
                <div class="user-info">
                  <div class="user-avatar">👤</div>
                  <div>
                    <h4>{post.user_name}</h4>
                    <span class="post-time">{new Date(post.timestamp).toLocaleString()}</span>
                  </div>
                </div>
                {#if post.user_id === userId}
                  <button class="delete-btn" on:click={() => deletePost(post.id)}>🗑️</button>
                {/if}
              </div>

              <div class="post-content">
                <p>{post.content}</p>
              </div>

              <div class="post-actions">
                <button 
                  class="action-btn" 
                  class:liked={post.likedBy?.includes(userId)}
                  on:click={() => likePost(post.id)}
                >
                  {post.likedBy?.includes(userId) ? "❤️" : "🤍"} {post.likes || 0}
                </button>
                <button class="action-btn" on:click={() => toggleComments(post.id)}>
                  💬 {post.comments?.length || 0} Comments
                </button>
              </div>

              {#if post.showComments}
                <div class="comments-section">
                  <h5>Comments:</h5>
                  
                  {#if post.comments?.length > 0}
                    {#each post.comments as comment (comment.id)}
                      <div class="comment">
                        <div class="comment-avatar">👤</div>
                        <div class="comment-content">
                          <strong>{comment.user_name}</strong>
                          <p>{comment.text}</p>
                          <span class="comment-time">{comment.timestamp}</span>
                        </div>
                      </div>
                    {/each}
                  {:else}
                    <p class="no-comments">Abhi koi comment nahi hai</p>
                  {/if}

                  <div class="comment-input">
                    <input 
                      type="text" 
                      bind:value={commentInputs[post.id]}
                      placeholder="Comment likhein..."
                      on:keydown={(e) => e.key === 'Enter' && addComment(post.id)}
                    />
                    <button on:click={() => addComment(post.id)}>📤</button>
                  </div>
                </div>
              {/if}
            </div>
          {/each}
        </div>
      </div>
    {/if}

    <!-- Notes Tab -->
    {#if activeTab === "notes"}
      <div class="notes-section">
        <div class="create-note">
          <textarea 
            bind:value={newNoteText} 
            placeholder="Note likhein..."
          ></textarea>
          <div class="note-controls">
            <input type="color" bind:value={noteColor} />
            <button class="note-btn" on:click={addGroupNote}>📝 Add Note</button>
          </div>
        </div>

        <div class="notes-grid">
          {#if groupData.notes?.length === 0}
            <div class="empty-state">
              <p>Abhi koi note nahi hai. Pehla note add karein! 📝</p>
            </div>
          {/if}
          {#each groupData.notes || [] as note (note.id)}
            <div class="note-card" style="background: {note.color}">
              <div class="note-header">
                <span class="note-user">👤 {note.user_name}</span>
                {#if note.user_id === userId}
                  <button class="delete-btn-small" on:click={() => deleteNote(note.id)}>✕</button>
                {/if}
              </div>
              <p>{note.text}</p>
              <span class="note-time">{new Date(note.created_at).toLocaleString()}</span>
            </div>
          {/each}
        </div>
      </div>
    {/if}

    <!-- Members Tab -->
    {#if activeTab === "members"}
      <div class="members-section">
        <h3>Group Members</h3>
        <div class="members-list">
          <div class="member-card current-user">
            <div class="member-avatar">👤</div>
            <div>
              <span>{userName}</span>
              <small>(You)</small>
            </div>
          </div>
          {#each groupData.members || [] as member}
            {#if member !== userId}
              <div class="member-card">
                <div class="member-avatar">👤</div>
                <span>{member}</span>
              </div>
            {/if}
          {/each}
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }
  
  .group-page {
    min-height: 100vh;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    position: relative;
    transition: all 0.3s ease;
  }

  .group-page.dark {
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  }

  /* Theme Toggle */
  .theme-toggle {
    position: fixed;
    top: 20px;
    right: 20px;
    width: 50px;
    height: 50px;
    border-radius: 50%;
    background: rgba(255,255,255,0.2);
    backdrop-filter: blur(10px);
    border: 2px solid rgba(255,255,255,0.3);
    color: white;
    font-size: 24px;
    cursor: pointer;
    z-index: 1001;
    transition: all 0.3s ease;
  }

  .theme-toggle:hover {
    transform: scale(1.1) rotate(20deg);
  }

  /* AI Assistant Button */
  .ai-assistant-btn {
    position: fixed;
    bottom: 30px;
    right: 30px;
    width: 70px;
    height: 70px;
    border-radius: 50%;
    background: linear-gradient(135deg, #667eea, #764ba2);
    border: none;
    box-shadow: 0 8px 24px rgba(0,0,0,0.3);
    cursor: pointer;
    z-index: 1000;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    transition: all 0.3s ease;
  }

  .ai-assistant-btn:hover {
    transform: scale(1.1);
    box-shadow: 0 12px 32px rgba(0,0,0,0.4);
  }

  .ai-icon {
    font-size: 28px;
    animation: float 3s ease-in-out infinite;
  }

  .ai-label {
    font-size: 10px;
    color: white;
    font-weight: bold;
    margin-top: 2px;
  }

  @keyframes float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-5px); }
  }

  /* AI Chat Sidebar */
  .ai-chat-sidebar {
    position: fixed;
    right: 0;
    top: 0;
    width: 400px;
    height: 100vh;
    background: white;
    box-shadow: -4px 0 20px rgba(0,0,0,0.2);
    z-index: 999;
    display: flex;
    flex-direction: column;
    animation: slideIn 0.3s ease;
  }

  .dark .ai-chat-sidebar {
    background: #1a1a2e;
  }

  @keyframes slideIn {
    from { transform: translateX(100%); }
    to { transform: translateX(0); }
  }

  .ai-header {
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
    padding: 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .close-btn {
    background: rgba(255,255,255,0.2);
    border: none;
    color: white;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    cursor: pointer;
    font-size: 18px;
  }

  .ai-messages {
    flex: 1;
    overflow-y: auto;
    padding: 20px;
    background: #f8f9fa;
  }

  .dark .ai-messages {
    background: #0f0f1e;
  }

  .ai-welcome {
    text-align: center;
    padding: 20px;
  }

  .dark .ai-welcome p {
    color: #fff;
  }

  .suggestions {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 20px;
  }

  .suggestions button {
    background: white;
    border: 2px solid #667eea;
    padding: 12px;
    border-radius: 12px;
    cursor: pointer;
    transition: all 0.3s;
  }

  .dark .suggestions button {
    background: #16213e;
    color: white;
  }

  .suggestions button:hover {
    background: #667eea;
    color: white;
  }

  .ai-message {
    display: flex;
    gap: 10px;
    margin-bottom: 15px;
  }

  .msg-avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    flex-shrink: 0;
  }

  .user-avatar {
    background: #667eea;
  }

  .ai-avatar {
    background: #764ba2;
  }

  .msg-content {
    background: white;
    padding: 12px;
    border-radius: 12px;
    flex: 1;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  }

  .dark .msg-content {
    background: #16213e;
  }

  .msg-name {
    font-weight: bold;
    color: #667eea;
    font-size: 12px;
  }

  .msg-content p {
    margin: 5px 0;
    line-height: 1.5;
  }

  .dark .msg-content p {
    color: #fff;
  }

  .msg-time {
    font-size: 10px;
    color: #999;
  }

  .ai-input-box {
    padding: 15px;
    background: white;
    border-top: 1px solid #e0e0e0;
    display: flex;
    gap: 10px;
  }

  .dark .ai-input-box {
    background: #1a1a2e;
    border-top-color: #333;
  }

  .ai-input-box textarea {
    flex: 1;
    padding: 12px;
    border: 2px solid #e0e0e0;
    border-radius: 12px;
    resize: none;
    font-family: inherit;
  }

  .dark .ai-input-box textarea {
    background: #16213e;
    border-color: #333;
    color: white;
  }

  .ai-input-box button {
    background: linear-gradient(135deg, #667eea, #764ba2);
    border: none;
    color: white;
    width: 50px;
    border-radius: 12px;
    cursor: pointer;
    font-size: 20px;
  }

  /* Main Content */
  .main-content {
    max-width: 1200px;
    margin: 0 auto;
    padding: 80px 20px 20px 20px;
    transition: margin-right 0.3s ease;
  }

  .main-content.shifted {
    margin-right: 400px;
  }

  .group-header {
    background: white;
    padding: 25px;
    border-radius: 16px;
    margin-bottom: 20px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.1);
    display: flex;
    align-items: center;
    gap: 20px;
  }

  .dark .group-header {
    background: #1a1a2e;
  }

  .back-btn {
    background: #f0f0f0;
    border: none;
    padding: 10px 20px;
    border-radius: 8px;
    cursor: pointer;
    font-weight: bold;
    transition: all 0.3s;
  }

  .dark .back-btn {
    background: #16213e;
    color: white;
  }

  .back-btn:hover {
    background: #e0e0e0;
  }

  .dark .back-btn:hover {
    background: #0f3460;
  }

  .group-info h1 {
    color: #333;
    margin-bottom: 5px;
  }

  .dark .group-info h1 {
    color: #fff;
  }

  .group-info p {
    color: #666;
  }

  .dark .group-info p {
    color: #aaa;
  }

  /* Tabs */
  .tabs {
    display: flex;
    gap: 10px;
    margin-bottom: 20px;
  }

  .tab {
    flex: 1;
    padding: 15px;
    background: white;
    border: none;
    border-radius: 12px;
    cursor: pointer;
    font-weight: bold;
    transition: all 0.3s;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  }

  .dark .tab {
    background: #1a1a2e;
    color: white;
  }

  .tab.active {
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
  }

  /* Posts Section */
  .create-post {
    background: white;
    padding: 20px;
    border-radius: 12px;
    margin-bottom: 20px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.1);
  }

  .dark .create-post {
    background: #1a1a2e;
  }

  .create-post textarea {
    width: 100%;
    padding: 15px;
    border: 2px solid #e0e0e0;
    border-radius: 12px;
    resize: none;
    font-family: inherit;
    margin-bottom: 10px;
    min-height: 100px;
  }

  .dark .create-post textarea {
    background: #16213e;
    border-color: #333;
    color: white;
  }

  .post-btn {
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
    border: none;
    padding: 12px 30px;
    border-radius: 12px;
    cursor: pointer;
    font-weight: bold;
    float: right;
  }

  .post-card {
    background: white;
    padding: 20px;
    border-radius: 12px;
    margin-bottom: 15px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.1);
  }

  .dark .post-card {
    background: #1a1a2e;
  }

  .post-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15px;
  }

  .user-info {
    display: flex;
    gap: 12px;
    align-items: center;
  }

  .user-avatar {
    width: 45px;
    height: 45px;
    background: linear-gradient(135deg, #667eea, #764ba2);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
  }

  .user-info h4 {
    color: #333;
    margin-bottom: 3px;
  }

  .dark .user-info h4 {
    color: #fff;
  }

  .post-time {
    font-size: 12px;
    color: #999;
  }

  .delete-btn {
    background: #ff4444;
    border: none;
    color: white;
    padding: 8px 12px;
    border-radius: 8px;
    cursor: pointer;
  }

  .delete-btn-small {
    background: rgba(255,68,68,0.8);
    border: none;
    color: white;
    width: 25px;
    height: 25px;
    border-radius: 50%;
    cursor: pointer;
    font-size: 14px;
  }

  .post-content p {
    color: #333;
    line-height: 1.6;
    margin-bottom: 15px;
  }

  .dark .post-content p {
    color: #fff;
  }

  .post-actions {
    display: flex;
    gap: 15px;
    padding-top: 15px;
    border-top: 1px solid #e0e0e0;
  }

  .dark .post-actions {
    border-top-color: #333;
  }

  .action-btn {
    background: #f0f0f0;
    border: none;
    padding: 10px 20px;
    border-radius: 20px;
    cursor: pointer;
    font-weight: bold;
    transition: all 0.3s;
  }

  .dark .action-btn {
    background: #16213e;
    color: white;
  }

  .action-btn:hover {
    background: #e0e0e0;
  }

  .dark .action-btn:hover {
    background: #0f3460;
  }

  .action-btn.liked {
    background: #ffe0e0;
    color: #ff4444;
  }

  /* Comments */
  .comments-section {
    margin-top: 15px;
    padding-top: 15px;
    border-top: 1px solid #e0e0e0;
  }

  .dark .comments-section {
    border-top-color: #333;
  }

  .comments-section h5 {
    margin-bottom: 10px;
    color: #666;
  }

  .dark .comments-section h5 {
    color: #aaa;
  }

  .no-comments {
    color: #999;
    font-style: italic;
    padding: 10px;
  }

  .comment {
    display: flex;
    gap: 10px;
    margin-bottom: 10px;
  }

  .comment-avatar {
    width: 35px;
    height: 35px;
    background: #f0f0f0;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .dark .comment-avatar {
    background: #16213e;
  }

  .comment-content {
    flex: 1;
    background: #f8f9fa;
    padding: 10px;
    border-radius: 8px;
  }

  .dark .comment-content {
    background: #16213e;
  }

  .comment-content strong {
    color: #667eea;
    font-size: 13px;
  }

  .comment-content p {
    margin: 5px 0;
    color: #333;
  }

  .dark .comment-content p {
    color: #fff;
  }

  .comment-time {
    font-size: 11px;
    color: #999;
  }

  .comment-input {
    display: flex;
    gap: 10px;
    margin-top: 15px;
  }

  .comment-input input {
    flex: 1;
    padding: 10px 15px;
    border: 2px solid #e0e0e0;
    border-radius: 20px;
    font-family: inherit;
  }

  .dark .comment-input input {
    background: #16213e;
    border-color: #333;
    color: white;
  }

  .comment-input button {
    background: linear-gradient(135deg, #667eea, #764ba2);
    border: none;
    color: white;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    cursor: pointer;
    font-size: 16px;
  }

  /* Notes Section */
  .create-note {
    background: white;
    padding: 20px;
    border-radius: 12px;
    margin-bottom: 20px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.1);
  }

  .dark .create-note {
    background: #1a1a2e;
  }

  .create-note textarea {
    width: 100%;
    padding: 15px;
    border: 2px solid #e0e0e0;
    border-radius: 12px;
    resize: none;
    font-family: inherit;
    margin-bottom: 10px;
    min-height: 100px;
  }

  .dark .create-note textarea {
    background: #16213e;
    border-color: #333;
    color: white;
  }

  .note-controls {
    display: flex;
    gap: 10px;
    align-items: center;
  }

  .note-controls input[type="color"] {
    width: 50px;
    height: 40px;
    border: none;
    border-radius: 8px;
    cursor: pointer;
  }

  .note-btn {
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
    border: none;
    padding: 12px 30px;
    border-radius: 12px;
    cursor: pointer;
    font-weight: bold;
  }

  .notes-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 15px;
  }

  .note-card {
    padding: 20px;
    border-radius: 12px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.2);
    position: relative;
  }

  .note-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
  }

  .note-user {
    font-weight: bold;
    font-size: 12px;
  }

  .note-card p {
    color: #333;
    line-height: 1.5;
    margin-bottom: 10px;
  }

  .note-time {
    font-size: 11px;
    color: #666;
  }

  /* Members Section */
  .members-section {
    background: white;
    padding: 25px;
    border-radius: 12px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.1);
  }

  .dark .members-section {
    background: #1a1a2e;
  }

  .members-section h3 {
    margin-bottom: 20px;
    color: #333;
  }

  .dark .members-section h3 {
    color: #fff;
  }

  .members-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 15px;
  }

  .member-card {
    background: #f8f9fa;
    padding: 15px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .dark .member-card {
    background: #16213e;
    color: white;
  }

  .member-card.current-user {
    background: linear-gradient(135deg, rgba(102, 126, 234, 0.2), rgba(118, 75, 162, 0.2));
    border: 2px solid #667eea;
  }

  .member-card small {
    color: #667eea;
    font-weight: bold;
  }

  .member-avatar {
    width: 40px;
    height: 40px;
    background: linear-gradient(135deg, #667eea, #764ba2);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
  }

  .empty-state {
    background: white;
    padding: 40px;
    border-radius: 12px;
    text-align: center;
    color: #666;
    font-style: italic;
  }

  .dark .empty-state {
    background: #1a1a2e;
    color: #aaa;
  }

  @media (max-width: 768px) {
    .ai-chat-sidebar {
      width: 100%;
    }

    .main-content.shifted {
      margin-right: 0;
    }

    .notes-grid {
      grid-template-columns: 1fr;
    }

    .theme-toggle {
      top: 10px;
      right: 10px;
      width: 45px;
      height: 45px;
    }

    .main-content {
      padding: 70px 15px 20px 15px;
    }
  }
  .delete-group-btn, .leave-group-btn {
  background-color: #ff4d4f;
  color: white;
  border: none;
  padding: 8px 12px;
  border-radius: 4px;
  cursor: pointer;
  margin-left: 10px;
  transition: background-color 0.2s;
}
.delete-group-btn:hover, .leave-group-btn:hover {
  background-color: #d9363e;
}
.group-actions {
  margin-left: auto;
}
.delete-group-btn, .leave-group-btn {
  background-color: #ff4d4f;
  color: white;
  border: none;
  padding: 8px 12px;
  border-radius: 4px;
  cursor: pointer;
  margin-left: 10px;
  transition: background-color 0.2s;
}
.delete-group-btn:hover, .leave-group-btn:hover {
  background-color: #d9363e;
}
.group-actions {
  margin-left: auto;
}
</style>