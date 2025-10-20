// place files you want to import through the `$lib` alias in this folder.









// copy main.app ka code 


{/* <script>
  import { onMount } from "svelte";
  import "./page.css";
  import { goto } from '$app/navigation';

  // State Management
  let notebooks = [];
  let activeNotebookId = null;
  let selectedTopicId = null;
  let showNewNotebookModal = false;
  let newNotebookTitle = "";
  let chatInput = "";
  let loading = false;
  let chatContainer;
  let editingNoteId = null;
  let editingNoteText = "";
  let isDark = true;

  // Group Study State
  let groups = [];
  let activeGroupId = null;
  let showGroupStudy = true;
  let groupPostInput = "";
  let showGroupActionModal = false;
  let groupActionType = null; // 'create' or 'join'
  let newGroupName = "";
  let joinGroupCode = "";
  let aiPostSuggestion = "";
  let aiLoading = false;
  let groupChatInput = "";
  let groupLoading = false;
  let groupChatMessages = [];
  let groupNotes = [];
  let newGroupNote = "";
  let editingGroupNoteId = null;
  let editingGroupNoteText = "";
  let groupActiveTab = "chat"; // Default tab for group detail

  // Sticky Notes Drag State
  let draggedNote = null;
  let notePositions = {};

  // User and Quota State
  let userId = null;
  let subscriptionType = "free"; // "free" or "premium"
  let quotaInfo = {
    gpt4o_remaining: 0,
    groq_remaining: 0,
    reset_in: "0h 0m",
    current_model: "groq",
  };
  let showQuotaModal = false;
  let showSubscriptionModal = false;

  const BACKEND_URL = "http://localhost:8000";

  // Reactive Computations
  $: activeNotebook = notebooks.find((nb) => nb.id === activeNotebookId);
  $: selectedTopic = activeNotebook?.topics.find((t) => t.id === selectedTopicId);
  $: activeGroup = groups.find((g) => g.id === activeGroupId);

  // Utility Functions
  function saveToLocalStorage(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error(`Save failed for ${key}:`, e);
    }
  }

  function loadFromLocalStorage(key) {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.error(`Load failed for ${key}:`, e);
      return null;
    }
  }

  // Note Position Handlers
  function loadNotePositions() {
    notePositions = loadFromLocalStorage("note_positions") || {};
  }

  function saveNotePositions() {
    saveToLocalStorage("note_positions", notePositions);
  }

  function handleDragStart(event, noteId) {
    draggedNote = noteId;
    event.target.classList.add("dragging");
  }

  function handleDragEnd(event) {
    event.target.classList.remove("dragging");
    draggedNote = null;
  }

  function handleDrag(event, noteId) {
    if (!draggedNote) return;
    const container = event.target.closest(".notes-container");
    const rect = container.getBoundingClientRect();
    notePositions[noteId] = {
      x: event.clientX - rect.left - 90,
      y: event.clientY - rect.top - 70,
    };
    saveNotePositions();
  }

  // User Initialization
  function initializeUser() {
    userId = localStorage.getItem("softbook_user_id") || `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem("softbook_user_id", userId);
    subscriptionType = localStorage.getItem("softbook_subscription") || "free";
    console.log("✅ User initialized:", userId, subscriptionType);
    fetchQuotaInfo();
  }

  // Quota Management
  async function fetchQuotaInfo() {
    try {
      const response = await fetch(`${BACKEND_URL}/user/quota/${userId}?subscription_type=${subscriptionType}`);
      if (response.ok) {
        const data = await response.json();
        quotaInfo = {
          gpt4o_remaining: data.gpt4o_remaining,
          groq_remaining: data.groq_remaining,
          reset_in: data.reset_time,
          current_model: data.current_model,
        };
        console.log("📊 Quota info loaded:", quotaInfo);
      }
    } catch (error) {
      console.error("❌ Quota fetch error:", error);
    }
  }

  function upgradeToPremium() {
    if (
      confirm(
        "🌟 Premium mein upgrade karein!\n\n" +
          "Benefits:\n" +
          "✅ GPT-4o access (30 prompts)\n" +
          "✅ Groq access (70 prompts)\n" +
          "✅ Total 100 prompts every 4 hours\n\n" +
          "Demo ke liye YES karein!"
      )
    ) {
      subscriptionType = "premium";
      localStorage.setItem("softbook_subscription", "premium");
      fetchQuotaInfo();
      showSubscriptionModal = false;
      alert("🎉 Congratulations! Aap ab Premium user hain!");
    }
  }

  function downgradeToFree() {
    if (confirm("Free plan par wapas jaana chahte hain?")) {
      subscriptionType = "free";
      localStorage.setItem("softbook_subscription", "free");
      fetchQuotaInfo();
      showSubscriptionModal = false;
      alert("✅ Free plan par switch ho gaye!");
    }
  }

  // Theme Toggle
  function toggleTheme() {
    isDark = !isDark;
    document.body.classList.toggle("light-mode", !isDark);
    localStorage.setItem("theme", isDark ? "dark" : "light");
  }

  // Scroll to Bottom
  function scrollToBottom(container) {
    setTimeout(() => {
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }, 100);
  }

  // Notebook Functions
  function createNotebook() {
    if (!newNotebookTitle.trim()) return;
    const newNotebook = {
      id: Date.now(),
      title: newNotebookTitle,
      topics: [],
      notes: [],
      todos: [],
      createdAt: new Date().toLocaleString(),
    };
    notebooks = [...notebooks, newNotebook];
    activeNotebookId = newNotebook.id;
    newNotebookTitle = "";
    showNewNotebookModal = false;
    saveToLocalStorage("notebooks", notebooks);
  }

  function deleteNotebook(id) {
    if (confirm("Kya aap is notebook ko delete karna chahte hain?")) {
      notebooks = notebooks.filter((nb) => nb.id !== id);
      if (activeNotebookId === id) {
        activeNotebookId = null;
        selectedTopicId = null;
      }
      saveToLocalStorage("notebooks", notebooks);
    }
  }

  // Note Functions
  function addNote() {
    if (!activeNotebookId) return;
    const text = prompt("Note likho:");
    if (!text?.trim()) return;
    const colors = ["yellow", "blue", "pink", "green"];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    const newNote = {
      id: Date.now(),
      text,
      color: randomColor,
      createdAt: new Date().toLocaleTimeString(),
    };
    notebooks = notebooks.map((nb) =>
      nb.id === activeNotebookId ? { ...nb, notes: [...(nb.notes || []), newNote] } : nb
    );
    saveToLocalStorage("notebooks", notebooks);
  }

  function editNote(id) {
    const note = activeNotebook?.notes.find((n) => n.id === id);
    if (!note) return;
    editingNoteId = id;
    editingNoteText = note.text;
  }

  function saveNoteEdit() {
    if (!editingNoteText.trim()) return;
    notebooks = notebooks.map((nb) =>
      nb.id === activeNotebookId
        ? {
            ...nb,
            notes: nb.notes.map((n) => (n.id === editingNoteId ? { ...n, text: editingNoteText } : n)),
          }
        : nb
    );
    editingNoteId = null;
    editingNoteText = "";
    saveToLocalStorage("notebooks", notebooks);
  }

  function cancelNoteEdit() {
    editingNoteId = null;
    editingNoteText = "";
  }

  function deleteNote(id) {
    notebooks = notebooks.map((nb) =>
      nb.id === activeNotebookId ? { ...nb, notes: nb.notes.filter((n) => n.id !== id) } : nb
    );
    saveToLocalStorage("notebooks", notebooks);
  }

  // Todo Functions
  function addTodo() {
    if (!activeNotebookId) return;
    const text = prompt("Todo likho:");
    if (!text?.trim()) return;
    const newTodo = {
      id: Date.now(),
      text,
      completed: false,
      createdAt: new Date().toLocaleTimeString(),
    };
    notebooks = notebooks.map((nb) =>
      nb.id === activeNotebookId ? { ...nb, todos: [...(nb.todos || []), newTodo] } : nb
    );
    saveToLocalStorage("notebooks", notebooks);
  }

  function toggleTodo(id) {
    notebooks = notebooks.map((nb) =>
      nb.id === activeNotebookId
        ? {
            ...nb,
            todos: nb.todos.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
          }
        : nb
    );
    saveToLocalStorage("notebooks", notebooks);
  }

  function editTodo(id) {
    const todo = activeNotebook?.todos.find((t) => t.id === id);
    if (!todo) return;
    const newText = prompt("Todo edit karo:", todo.text);
    if (!newText?.trim()) return;
    notebooks = notebooks.map((nb) =>
      nb.id === activeNotebookId
        ? {
            ...nb,
            todos: nb.todos.map((t) => (t.id === id ? { ...t, text: newText } : t)),
          }
        : nb
    );
    saveToLocalStorage("notebooks", notebooks);
  }

  function deleteTodo(id) {
    notebooks = notebooks.map((nb) =>
      nb.id === activeNotebookId ? { ...nb, todos: nb.todos.filter((t) => t.id !== id) } : nb
    );
    saveToLocalStorage("notebooks", notebooks);
  }

  async function askAIForTodos() {
    if (!activeNotebookId || loading) return;
    const query = prompt("AI se kya puchna hai todos ke liye? (e.g., 'study plan banao')");
    if (!query?.trim()) return;
    loading = true;
    try {
      const response = await fetch(`${BACKEND_URL}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `Generate a list of todos for: ${query}. Return only the todo items as a simple numbered list.`,
          user_id: userId,
          subscription_type: subscriptionType,
          temperature: 0.7,
          max_tokens: 500,
        }),
      });
      const data = await response.json();
      if (data.status === "quota_exceeded") {
        quotaInfo = data.quota_info;
        showQuotaModal = true;
        loading = false;
        return;
      }
      if (data.quota_info) quotaInfo = data.quota_info;
      const todoLines = data.content.split("\n").filter((line) => line.trim());
      const newTodos = todoLines
        .map((line, index) => ({
          id: Date.now() + index,
          text: line.replace(/^\d+\.\s*/, "").trim(),
          completed: false,
          createdAt: new Date().toLocaleTimeString(),
        }))
        .filter((todo) => todo.text);
      notebooks = notebooks.map((nb) =>
        nb.id === activeNotebookId ? { ...nb, todos: [...(nb.todos || []), ...newTodos] } : nb
      );
      saveToLocalStorage("notebooks", notebooks);
      alert("AI se todos add ho gaye!");
    } catch (error) {
      console.error("Error:", error);
      alert("Backend se connect nahi ho paya!");
    } finally {
      loading = false;
    }
  }

  // Topic Functions
  function addTopic() {
    if (!activeNotebookId) return;
    const topicTitle = prompt("Topic ka naam enter karein:");
    if (!topicTitle?.trim()) return;
    const newTopic = {
      id: Date.now(),
      title: topicTitle,
      content: "",
      discussion: [],
      expanded: true,
    };
    notebooks = notebooks.map((nb) =>
      nb.id === activeNotebookId ? { ...nb, topics: [...nb.topics, newTopic] } : nb
    );
    saveToLocalStorage("notebooks", notebooks);
  }

  function deleteTopic(topicId) {
    if (confirm("Kya aap is topic ko delete karna chahte hain?")) {
      notebooks = notebooks.map((nb) =>
        nb.id === activeNotebookId ? { ...nb, topics: nb.topics.filter((t) => t.id !== topicId) } : nb
      );
      if (selectedTopicId === topicId) selectedTopicId = null;
      saveToLocalStorage("notebooks", notebooks);
    }
  }

  function toggleTopicExpansion(topicId) {
    notebooks = notebooks.map((nb) =>
      nb.id === activeNotebookId
        ? {
            ...nb,
            topics: nb.topics.map((t) => (t.id === topicId ? { ...t, expanded: !t.expanded } : t)),
          }
        : nb
    );
  }

  function updateTopicContent(topicId, newContent) {
    notebooks = notebooks.map((nb) =>
      nb.id === activeNotebookId
        ? {
            ...nb,
            topics: nb.topics.map((t) => (t.id === topicId ? { ...t, content: newContent } : t)),
          }
        : nb
    );
    saveToLocalStorage("notebooks", notebooks);
  }

  async function sendMessage() {
    if (!chatInput.trim() || !selectedTopic || loading) return;
    const userMessage = {
      role: "user",
      content: chatInput,
      timestamp: new Date().toLocaleTimeString(),
    };
    notebooks = notebooks.map((nb) =>
      nb.id === activeNotebookId
        ? {
            ...nb,
            topics: nb.topics.map((topic) =>
              topic.id === selectedTopicId
                ? { ...topic, discussion: [...topic.discussion, userMessage] }
                : topic
            ),
          }
        : nb
    );
    const currentPrompt = chatInput;
    chatInput = "";
    loading = true;
    scrollToBottom(chatContainer);
    try {
      const conversationHistory = selectedTopic.discussion.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));
      const response = await fetch(`${BACKEND_URL}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: currentPrompt,
          user_id: userId,
          subscription_type: subscriptionType,
          conversation_history: conversationHistory,
          book_context: `Topic: ${selectedTopic.title}\nCurrent Content: ${selectedTopic.content}`,
          temperature: 0.7,
          max_tokens: 2000,
        }),
      });
      const data = await response.json();
      if (data.status === "quota_exceeded") {
        quotaInfo = data.quota_info;
        showQuotaModal = true;
        notebooks = notebooks.map((nb) =>
          nb.id === activeNotebookId
            ? {
                ...nb,
                topics: nb.topics.map((topic) =>
                  topic.id === selectedTopicId
                    ? { ...topic, discussion: topic.discussion.slice(0, -1) }
                    : topic
                ),
              }
            : nb
        );
        loading = false;
        return;
      }
      if (data.quota_info) quotaInfo = data.quota_info;
      const assistantMessage = {
        role: "assistant",
        content: data.content,
        timestamp: new Date().toLocaleTimeString(),
        model: data.model_used,
      };
      notebooks = notebooks.map((nb) =>
        nb.id === activeNotebookId
          ? {
              ...nb,
              topics: nb.topics.map((topic) =>
                topic.id === selectedTopicId
                  ? { ...topic, discussion: [...topic.discussion, assistantMessage] }
                  : topic
              ),
            }
          : nb
      );
      saveToLocalStorage("notebooks", notebooks);
      scrollToBottom(chatContainer);
    } catch (error) {
      console.error("Error:", error);
      alert("Backend se connect nahi ho paya!");
    } finally {
      loading = false;
    }
  }

  function addDiscussionToContent(topicId) {
    const topic = activeNotebook?.topics.find((t) => t.id === topicId);
    if (!topic) return;
    const discussionContent = topic.discussion
      .filter((msg) => msg.role === "assistant")
      .map((msg) => msg.content)
      .join("\n\n---\n\n");
    notebooks = notebooks.map((nb) =>
      nb.id === activeNotebookId
        ? {
            ...nb,
            topics: nb.topics.map((t) =>
              t.id === topicId
                ? {
                    ...t,
                    content: t.content ? `${t.content}\n\n${discussionContent}` : discussionContent,
                    discussion: [],
                  }
                : t
            ),
          }
        : nb
    );
    selectedTopicId = null;
    saveToLocalStorage("notebooks", notebooks);
    alert("Discussion content topic mein add ho gaya!");
  }

  function exportNotebook() {
    if (!activeNotebook) return;
    let content = `# ${activeNotebook.title}\n\n`;
    activeNotebook.topics.forEach((topic) => {
      content += `## ${topic.title}\n\n${topic.content}\n\n`;
    });
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeNotebook.title}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Group Study Functions
  async function fetchGroups() {
    try {
      const response = await fetch(`${BACKEND_URL}/groups`);
      if (response.ok) {
        const data = await response.json();
        groups = data.groups || [];
        groups.forEach((group) => {
          group.notes = loadFromLocalStorage(`group_notes_${group.id}`) || [];
        });
      }
    } catch (error) {
      console.error("Error fetching groups:", error);
    }
  }

  function openGroupAction(type) {
    groupActionType = type;
    showGroupActionModal = true;
  }

  async function handleGroupAction() {
  if (groupActionType === "create") {
    if (!newGroupName.trim()) {
      alert("Group name enter karein!");
      return;
    }
    try {
      const response = await fetch(`${BACKEND_URL}/group/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newGroupName, admin_id: userId }),
      });
      if (response.ok) {
        const data = await response.json();
        groups = [...groups, { ...data.group, notes: [] }];
        saveToLocalStorage(`group_notes_${data.group.id}`, []);
        alert(`✅ Group "${newGroupName}" created! Invite Code: ${data.group.id}`);
        newGroupName = "";
        activeGroupId = data.group.id;
        goto(`/group/${data.group.id}`);
      } else {
        console.error("Group creation failed:", response.status);
        alert("Group create nahi ho paya!");
      }
    } catch (error) {
      console.error("Error creating group:", error);
      alert(`Group create nahi ho paya! Error: ${error.message}`);
    }
  } else if (groupActionType === "join") {
    if (!joinGroupCode.trim()) {
      alert("Join code enter karein!");
      return;
    }
    try {
      const response = await fetch(`${BACKEND_URL}/group/${joinGroupCode}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          let updatedGroups = groups.map((g) => (g.id === parseInt(joinGroupCode) ? data.group : g));
          if (!updatedGroups.find((g) => g.id === parseInt(joinGroupCode))) {
            updatedGroups.push({ ...data.group, notes: [] });
          }
          groups = updatedGroups;
          const groupNotes = loadFromLocalStorage(`group_notes_${parseInt(joinGroupCode)}`) || [];
          const groupIndex = groups.findIndex((g) => g.id === parseInt(joinGroupCode));
          if (groupIndex !== -1) {
            groups[groupIndex].notes = groupNotes;
            saveToLocalStorage(`group_notes_${parseInt(joinGroupCode)}`, groupNotes);
          }
          activeGroupId = parseInt(joinGroupCode);
          alert("✅ Successfully joined the group!");
          goto(`/group/${joinGroupCode}`);
        } else {
          alert(data.message || "Join failed!");
        }
        joinGroupCode = "";
      } else {
        console.error("Join failed:", response.status);
        alert("Invalid code ya error!");
      }
    } catch (error) {
      console.error("Error joining group:", error);
      alert(`Invalid code ya error! ${error.message}`);
    }
  }
  showGroupActionModal = false;
  groupActionType = null;
}

  async function joinGroup(groupId) {
    try {
      const response = await fetch(`${BACKEND_URL}/group/${groupId}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId }),
      });
      const data = await response.json();
      if (data.success) {
        alert("✅ Joined!");
        fetchGroups();
        activeGroupId = groupId;
      } else {
        alert(data.message);
      }
    } catch (error) {
      alert("Join error!");
    }
  }

  async function generateAIPostSuggestion() {
    if (aiLoading || !activeGroupId) return;
    const promptText = prompt("AI se group post suggestion ke liye kya puchna hai?");
    if (!promptText?.trim()) return;
    aiLoading = true;
    try {
      const response = await fetch(`${BACKEND_URL}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `Generate a helpful group study post for: ${promptText}. Keep it short and engaging.`,
          user_id: userId,
          subscription_type: subscriptionType,
          temperature: 0.7,
          max_tokens: 300,
        }),
      });
      const data = await response.json();
      if (data.status === "quota_exceeded") {
        quotaInfo = data.quota_info;
        showQuotaModal = true;
      } else {
        aiPostSuggestion = data.content;
        groupPostInput = aiPostSuggestion;
      }
    } catch (error) {
      console.error("AI error:", error);
      alert("AI suggestion nahi aa paya!");
    } finally {
      aiLoading = false;
    }
  }

  function postToGroup() {
    if (!groupPostInput.trim() || !activeGroupId) return;
    const activeGroupCopy = { ...activeGroup, posts: [...(activeGroup.posts || []), {
      id: Date.now(),
      user_id: userId,
      content: groupPostInput,
      timestamp: new Date().toLocaleString(),
      likes: 0,
    }]};
    groups = groups.map((g) => (g.id === activeGroupId ? activeGroupCopy : g));
    groupPostInput = "";
    alert("✅ Post added!");
  }

  // Group Chat Functions
  async function sendGroupMessage() {
    if (!groupChatInput.trim() || !activeGroupId || groupLoading) return;
    const userMessage = {
      role: "user",
      content: groupChatInput,
      timestamp: new Date().toLocaleTimeString(),
      user_id: userId,
    };
    groupChatMessages = [...groupChatMessages, userMessage];
    const currentPrompt = groupChatInput;
    groupChatInput = "";
    groupLoading = true;
    scrollToBottom(groupChatContainer);
    try {
      const conversationHistory = groupChatMessages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));
      const response = await fetch(`${BACKEND_URL}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: currentPrompt,
          user_id: userId,
          subscription_type: subscriptionType,
          conversation_history: conversationHistory,
          book_context: `Group: ${activeGroup.name} - Group Study Chat`,
          temperature: 0.7,
          max_tokens: 1500,
        }),
      });
      const data = await response.json();
      if (data.status === "quota_exceeded") {
        quotaInfo = data.quota_info;
        showQuotaModal = true;
        groupChatMessages = groupChatMessages.slice(0, -1);
        groupLoading = false;
        return;
      }
      if (data.quota_info) quotaInfo = data.quota_info;
      const assistantMessage = {
        role: "assistant",
        content: data.content,
        timestamp: new Date().toLocaleTimeString(),
        model: data.model_used,
      };
      groupChatMessages = [...groupChatMessages, assistantMessage];
    } catch (error) {
      console.error("Group chat error:", error);
      alert("Group AI se connect nahi ho paya!");
      groupChatMessages = groupChatMessages.slice(0, -1);
    } finally {
      groupLoading = false;
    }
  }

  function handleKeyPress(event, callback) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      callback();
    }
  }

  // Group Note Functions
  function addGroupNote() {
    if (!newGroupNote.trim() || !activeGroupId) return;
    const colors = ["yellow", "blue", "pink", "green"];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    const newNote = {
      id: Date.now(),
      text: newGroupNote,
      color: randomColor,
      createdAt: new Date().toLocaleTimeString(),
      user_id: userId,
    };
    const updatedGroup = { ...activeGroup, notes: [...(activeGroup.notes || []), newNote] };
    groups = groups.map((g) => (g.id === activeGroupId ? updatedGroup : g));
    saveToLocalStorage(`group_notes_${activeGroupId}`, updatedGroup.notes);
    newGroupNote = "";
  }

  function editGroupNote(id) {
    const note = activeGroup?.notes.find((n) => n.id === id);
    if (!note) return;
    editingGroupNoteId = id;
    editingGroupNoteText = note.text;
  }

  function saveGroupNoteEdit() {
    if (!editingGroupNoteText.trim()) return;
    const updatedGroup = {
      ...activeGroup,
      notes: activeGroup.notes.map((n) =>
        n.id === editingGroupNoteId ? { ...n, text: editingGroupNoteText } : n
      ),
    };
    groups = groups.map((g) => (g.id === activeGroupId ? updatedGroup : g));
    saveToLocalStorage(`group_notes_${activeGroupId}`, updatedGroup.notes);
    editingGroupNoteId = null;
    editingGroupNoteText = "";
  }

  function cancelGroupNoteEdit() {
    editingGroupNoteId = null;
    editingGroupNoteText = "";
  }

  function deleteGroupNote(id) {
    const updatedGroup = { ...activeGroup, notes: activeGroup.notes.filter((n) => n.id !== id) };
    groups = groups.map((g) => (g.id === activeGroupId ? updatedGroup : g));
    saveToLocalStorage(`group_notes_${activeGroupId}`, updatedGroup.notes);
  }

  let groupChatContainer;

  onMount(() => {
    loadFromLocalStorage("notebooks") && (notebooks = loadFromLocalStorage("notebooks"));
    loadNotePositions();
    initializeUser();
    fetchGroups();
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme) {
      isDark = savedTheme === "dark";
      document.body.classList.toggle("light-mode", !isDark);
    }
    const interval = setInterval(fetchGroups, 30000);
    return () => clearInterval(interval);





  });




















</script>

<svelte:head>
  <style>
    :global(body) {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background-color: #0a0e1a;
      transition: background-color 0.3s ease, color 0.3s ease;
    }
    :global(body.light-mode) {
      background-color: #f8fafc;
      color: #1e293b;
    }
  </style>
</svelte:head>

<main class="notebook-app">








  <aside class="sidebar">
  <header class="sidebar-header">
    <div class="logo">
      <span class="logo-icon">📚</span>
      <h1>AI Notebook</h1>
    </div>

    <div class="quota-display">
      <div class="quota-header">
        <span class="quota-badge {subscriptionType}">
          {subscriptionType === "premium" ? "⭐ Premium" : "🆓 Free"}
        </span>
        <button class="btn-quota-info" on:click={() => (showQuotaModal = true)}>ℹ️</button>
      </div>

      {#if subscriptionType === "premium"}
        <div class="quota-stats">
          <div class="quota-item">
            <span class="quota-label">GPT-4o:</span>
            <span class="quota-value">{quotaInfo.gpt4o_remaining}/30</span>
          </div>
          <div class="quota-item">
            <span class="quota-label">Groq:</span>
            <span class="quota-value">{quotaInfo.groq_remaining}/70</span>
          </div>
        </div>
      {:else}
        <div class="quota-stats">
          <div class="quota-item">
            <span class="quota-label">Groq:</span>
            <span class="quota-value">{quotaInfo.groq_remaining}/50</span>
          </div>
        </div>
      {/if}

      <div class="quota-reset">
        <span>🔄 Reset: {quotaInfo.reset_in}</span>
      </div>

      {#if subscriptionType === "free"}
        <button class="btn-upgrade" on:click={() => (showSubscriptionModal = true)}>⭐ Upgrade to Premium</button>
      {:else}
        <button class="btn-manage" on:click={() => (showSubscriptionModal = true)}>⚙️ Manage Plan</button>
      {/if}
    </div>

    <button class="btn-theme-toggle" on:click={toggleTheme} title={isDark ? "Switch to Day Mode" : "Switch to Dark Mode"}>
      {isDark ? "☀️" : "🌙"}
    </button>

    <button class="btn-new-notebook" on:click={() => (showNewNotebookModal = true)}>➕ New Notebook</button>
  </header>

  <section class="notebooks-list">
    {#if notebooks.length === 0}
      <p class="empty-message">Koi notebook nahi hai</p>
    {:else}
      {#each notebooks as notebook (notebook.id)}
        <div
          class="notebook-item"
          class:active={activeNotebookId === notebook.id}
          on:click={() => {
            activeNotebookId = notebook.id;
            selectedTopicId = null;
          }}
        >
          <div class="notebook-info">
            <h3>{notebook.title}</h3>
            <p>{notebook.topics.length} topics</p>
          </div>
          <button class="btn-delete-small" on:click|stopPropagation={() => deleteNotebook(notebook.id)}>🗑️</button>
        </div>
      {/each}
    {/if}
  </section>

  {#if showGroupStudy}
    <section class="group-study-section">
      <header class="group-study-header">
        <h3>👥 Group Study</h3>
        <button class="btn-create-group advanced-btn" on:click={() => openGroupAction("create")}>🚀 Join/Create</button>
      </header>

      {#if !activeGroupId}
        <div class="groups-list-container">
          {#if groups.length === 0}
            <div class="empty-groups">
              <p>Koi group nahi mila. Create ya join karein!</p>
            </div>
          {:else}
            {#each groups as group (group.id)}
                              <div class="group-card advanced-card" on:click={() => window.location.href = `/group/${group.id}`}>
                  <div class="group-card-header">
                    <span class="group-name">{group.name}</span>
                    {#if group.admin_user_id === userId}
                      <span class="admin-badge">👑 ADMIN</span>
                    {/if}
                  </div>
                <div class="group-meta">
                  <div class="members-info">
                    <span class="members-count">👥 {group.members.length}/{group.max_members}</span>
                    <div class="progress-bar">
                      <div class="progress-fill" style="width: {(group.members.length / group.max_members) * 100}%"></div>
                    </div>
                  </div>
                  <div class="posts-count">
                    💬 {group.posts?.length || 0} posts • 📝 {group.notes?.length || 0} notes
                  </div>
                </div>

                {#if !group.members.includes(userId)}
                  <button
                    class="btn-join-group advanced-join-btn"
                    on:click|stopPropagation={() => joinGroup(group.id)}
                    disabled={group.members.length >= group.max_members}
                  >
                    {group.members.length >= group.max_members ? "🔒 Full" : "✅ Join Group"}
                  </button>
                {:else}
                  <span class="member-status">✅ Member</span>
                {/if}

                {#if group.admin_user_id === userId}
                  <div class="admin-actions">
                    <button
                      class="btn-share-code"
                      on:click|stopPropagation={() => {
                        navigator.clipboard.writeText(group.id.toString());
                        alert(`Invite Code copied: ${group.id}`);
                      }}
                    >
                      📋 Copy Invite Code
                    </button>
                  </div>
                {/if}
              </div>
            {/each}
          {/if}
        </div>
      {:else}
        <!-- Active Group Detail Section -->
        <div class="group-detail advanced-detail">
          <!-- Active group detail code yahan rahega -->
        </div>
      {/if}
    </section>
  {/if}
</aside>












  <section class="main-content">
    {#if activeNotebook}
      <header class="content-header">
        <h2>{activeNotebook.title}</h2>
        <div class="header-actions">
          <button class="btn-action" on:click={addTopic}>➕ Add Topic</button>
          <button class="btn-action btn-export" on:click={exportNotebook}>💾 Export</button>
        </div>
      </header>
      <div class="content-body">
        <section class="glow-section notes-section">
          <h3>📌 Sticky Notes</h3>
          <button class="btn-add-note" on:click={addNote}>➕ Add Note</button>
          <div class="notes-container">
            {#each activeNotebook.notes || [] as note (note.id)}
              <div
                class="sticky-note {note.color}"
                style="left: {notePositions[note.id]?.x || 0}px; top: {notePositions[note.id]?.y || 0}px;"
                draggable="true"
                on:dragstart={(e) => handleDragStart(e, note.id)}
                on:dragend={handleDragEnd}
                on:drag={(e) => handleDrag(e, note.id)}
              >
                {#if editingNoteId === note.id}
                  <div class="note-edit-mode">
                    <textarea bind:value={editingNoteText} rows="4"></textarea>
                    <div class="note-edit-actions">
                      <button class="btn-save-note" on:click={saveNoteEdit}>💾</button>
                      <button class="btn-cancel-note" on:click={cancelNoteEdit}>❌</button>
                    </div>
                  </div>
                {:else}
                  <p>{note.text}</p>
                  <span class="note-time">{note.createdAt}</span>
                  <div class="note-buttons">
                    <button class="btn-edit-note" on:click={() => editNote(note.id)}>✏️</button>
                    <button class="btn-delete-note" on:click={() => deleteNote(note.id)}>🗑️</button>
                  </div>
                {/if}
              </div>
            {/each}
          </div>
        </section>
        <section class="todos-section glow-section">
          <h3>✅ Todos</h3>
          <div class="todos-actions">
            <button class="btn-add-todo" on:click={addTodo}>➕ Add Todo</button>
            <button class="btn-ai-todo" on:click={askAIForTodos} disabled={loading}>
              {loading ? "⏳ Loading..." : "🤖 Ask AI for Todos"}
            </button>
          </div>
          <div class="todos-container">
            {#each activeNotebook.todos || [] as todo (todo.id)}
              <div class="todo-item" class:completed={todo.completed}>
                <input
                  type="checkbox"
                  checked={todo.completed}
                  on:change={() => toggleTodo(todo.id)}
                  class="todo-checkbox"
                />
                <span class="todo-text">{todo.text}</span>
                <div class="todo-actions">
                  <button class="btn-edit-todo" on:click={() => editTodo(todo.id)}>✏️</button>
                  <button class="btn-delete-todo" on:click={() => deleteTodo(todo.id)}>🗑️</button>
                </div>
              </div>
            {/each}
          </div>
        </section>
        {#if activeNotebook.topics.length === 0}
          <div class="empty-state">
            <span class="empty-icon">📝</span>
            <h3>Koi topic nahi hai</h3>
            <p>Pehla topic add karein</p>
            <button class="btn-add-first" on:click={addTopic}>➕ Add Topic</button>
          </div>
        {:else}
          {#each activeNotebook.topics as topic (topic.id)}
            <div class="topic-card">
              <header class="topic-header">
                <div class="topic-title-row">
                  <button class="btn-expand" on:click={() => toggleTopicExpansion(topic.id)}>
                    {topic.expanded ? "🔽" : "▶️"}
                  </button>
                  <h3>{topic.title}</h3>
                </div>
                <div class="topic-actions">
                  {#if topic.discussion.length > 0}
                    <button
                      class="btn-topic-action"
                      on:click={() => addDiscussionToContent(topic.id)}
                      title="Discussion ko content mein add karein"
                    >
                      ✅ Save Discussion
                    </button>
                  {/if}
                  <button
                    class="btn-topic-action"
                    on:click={() => (selectedTopicId = topic.id)}
                    title="AI se discuss karein"
                  >
                    💬 Discuss
                  </button>
                  <button class="btn-topic-action btn-danger" on:click={() => deleteTopic(topic.id)}>🗑️</button>
                </div>
              </header>
              {#if topic.expanded}
                <div class="topic-content">
                  <textarea
                    value={topic.content}
                    on:input={(e) => updateTopicContent(topic.id, e.target.value)}
                    placeholder="Yahan content likhein ya AI se discuss karke generate karein..."
                    rows="10"
                  />
                </div>
              {/if}
            </div>
          {/each}
        {/if}
      </div>
    {:else}
      <div class="welcome-screen">
        <span class="welcome-icon">👋</span>
        <h2>AI Notebook mein Aapka Swagat hai!</h2>
        <p>Ek notebook select karein ya nayi banayein</p>
      </div>
    {/if}
  </section>
  {#if selectedTopic}
    <aside class="chat-panel">
      <header class="chat-header">
        <div>
          <h3>💬 Discussion: {selectedTopic.title}</h3>
          <p class="chat-subtitle">AI se baat karein</p>
          <span class="model-indicator">Model: {quotaInfo.current_model === "gpt-4o" ? "🤖 GPT-4o" : "🤖 Groq"}</span>
        </div>
        <button class="btn-close-chat" on:click={() => (selectedTopicId = null)}>✕</button>
      </header>
      <div class="chat-messages" bind:this={chatContainer}>
        {#if selectedTopic.discussion.length === 0}
          <div class="chat-empty">
            <p>👋 Kuch poochein! Main aapki madad karunga.</p>
            <div class="suggestions">
              <button
                class="suggestion-btn"
                on:click={() => (chatInput = `${selectedTopic.title} ke important points batao`)}
              >
                📝 Key points batao
              </button>
              <button
                class="suggestion-btn"
                on:click={() => (chatInput = `${selectedTopic.title} ke examples do`)}
              >
                💡 Examples chahiye
              </button>
            </div>
          </div>
        {:else}
          {#each selectedTopic.discussion as message (message.timestamp)}
            <div class="chat-message {message.role}">
              <div class="message-avatar">{message.role === "user" ? "👤" : "🤖"}</div>
              <div class="message-content">
                <div class="message-text">{@html message.content.replace(/\n/g, "<br>")}</div>
                <span class="message-time">{message.timestamp}</span>
                {#if message.role === "assistant" && message.model}
                  <span class="message-model">via {message.model}</span>
                {/if}
              </div>
            </div>
          {/each}
          {#if loading}
            <div class="premium-thinking">
              <div class="thinking-text">Thinking...</div>
              <div class="premium-dots"><span></span><span></span></div>
            </div>
          {/if}
        {/if}
      </div>
      <div class="chat-input-container">
        <textarea
          bind:value={chatInput}
          on:keypress={(e) => handleKeyPress(e, sendMessage)}
          placeholder="Apna sawal yahan likhen..."
          disabled={loading}
          rows="2"
        />
        <button class="btn-send" on:click={sendMessage} disabled={loading || !chatInput.trim()}>
          {loading ? "⏳" : "📤"}
        </button>
      </div>
    </aside>
  {/if}
  {#if showNewNotebookModal}
    <div class="modal-overlay" on:click={() => (showNewNotebookModal = false)}>
      <div class="modal" on:click|stopPropagation>
        <h2>📚 Nayi Notebook Banayein</h2>
        <input
          type="text"
          bind:value={newNotebookTitle}
          placeholder="Notebook ka naam..."
          on:keypress={(e) => e.key === "Enter" && createNotebook()}
        />
        <div class="modal-actions">
          <button class="btn-cancel" on:click={() => (showNewNotebookModal = false)}>Cancel</button>
          <button class="btn-create" on:click={createNotebook}>Create</button>
        </div>
      </div>
    </div>
  {/if}
  {#if showQuotaModal}
    <div class="modal-overlay" on:click={() => (showQuotaModal = false)}>
      <div class="modal quota-modal" on:click|stopPropagation>
        <h2>⏳ Quota Information</h2>
        <div class="quota-modal-content">
          <div class="quota-status">
            <h3>Current Status:</h3>
            <div class="status-badge {subscriptionType}">
              {subscriptionType === "premium" ? "⭐ Premium User" : "🆓 Free User"}
            </div>
          </div>
          {#if subscriptionType === "premium"}
            <div class="quota-details">
              <div class="quota-row">
                <span>🤖 GPT-4o Remaining:</span>
                <strong>{quotaInfo.gpt4o_remaining} / 30</strong>
              </div>
              <div class="quota-row">
                <span>🤖 Groq Remaining:</span>
                <strong>{quotaInfo.groq_remaining} / 70</strong>
              </div>
              <div class="quota-row highlight">
                <span>🔄 Reset Time:</span>
                <strong>{quotaInfo.reset_in}</strong>
              </div>
            </div>
            {#if quotaInfo.gpt4o_remaining === 0 && quotaInfo.groq_remaining === 0}
              <div class="quota-warning">
                <p>⚠️ Aapka quota khatam ho gaya hai!</p>
                <p>🕐 <strong>{quotaInfo.reset_in}</strong> mein reset hoga.</p>
              </div>
            {:else if quotaInfo.gpt4o_remaining === 0}
              <div class="quota-info-box">
                <p>✅ GPT-4o quota khatam, ab Groq use ho raha hai</p>
                <p>📊 Groq remaining: <strong>{quotaInfo.groq_remaining}</strong></p>
              </div>
            {/if}
          {:else}
            <div class="quota-details">
              <div class="quota-row">
                <span>🤖 Groq Remaining:</span>
                <strong>{quotaInfo.groq_remaining} / 50</strong>
              </div>
              <div class="quota-row highlight">
                <span>🔄 Reset Time:</span>
                <strong>{quotaInfo.reset_in}</strong>
              </div>
            </div>
            {#if quotaInfo.groq_remaining === 0}
              <div class="quota-warning">
                <p>⚠️ Aapka quota khatam ho gaya hai!</p>
                <p>🕐 <strong>{quotaInfo.reset_in}</strong> mein reset hoga.</p>
                <p style="margin-top: 15px;">Ya Premium upgrade karein!</p>
              </div>
            {/if}
            <div class="upgrade-box">
              <h4>⭐ Premium Benefits:</h4>
              <ul>
                <li>✅ GPT-4o access (30 prompts)</li>
                <li>✅ Groq access (70 prompts)</li>
                <li>✅ Total 100 prompts every 4 hours</li>
                <li>✅ Better AI responses</li>
              </ul>
              <button class="btn-upgrade-modal" on:click={upgradeToPremium}>⭐ Upgrade Now</button>
            </div>
          {/if}
        </div>
        <button class="btn-close-modal" on:click={() => (showQuotaModal = false)}>Close</button>
      </div>
    </div>
  {/if}
  {#if showSubscriptionModal}
    <div class="modal-overlay" on:click={() => (showSubscriptionModal = false)}>
      <div class="modal subscription-modal" on:click|stopPropagation>
        <h2>📊 Subscription Management</h2>
        <div class="subscription-content">
          <div class="current-plan">
            <h3>Current Plan:</h3>
            <div class="plan-badge {subscriptionType}">{subscriptionType === "premium" ? "⭐ Premium" : "🆓 Free"}</div>
          </div>
          <div class="plans-comparison">
            <div class="plan-card free" class:active={subscriptionType === "free"}>
              <h3>🆓 Free Plan</h3>
              <div class="plan-price">$0/month</div>
              <ul class="plan-features">
                <li>✅ 50 Groq prompts</li>
                <li>✅ Reset every 4 hours</li>
                <li>✅ Basic AI features</li>
                <li>❌ No GPT-4o access</li>
              </ul>
              {#if subscriptionType === "premium"}
                <button class="btn-plan-select" on:click={downgradeToFree}>Switch to Free</button>
              {:else}
                <button class="btn-plan-current" disabled>Current Plan</button>
              {/if}
            </div>
            <div class="plan-card premium" class:active={subscriptionType === "premium"}>
              <div class="popular-badge">🌟 Popular</div>
              <h3>⭐ Premium Plan</h3>
              <div class="plan-price">Demo (Free)</div>
              <ul class="plan-features">
                <li>✅ 30 GPT-4o prompts</li>
                <li>✅ 70 Groq prompts</li>
                <li>✅ Total 100 prompts</li>
                <li>✅ Reset every 4 hours</li>
                <li>✅ Advanced AI features</li>
                <li>✅ Priority support</li>
              </ul>
              {#if subscriptionType === "free"}
                <button class="btn-plan-select premium" on:click={upgradeToPremium}>⭐ Upgrade Now</button>
              {:else}
                <button class="btn-plan-current" disabled>Current Plan</button>
              {/if}
            </div>
          </div>
          <div class="subscription-info">
            <p><strong>User ID:</strong> {userId}</p>
            <p><strong>Reset Time:</strong> {quotaInfo.reset_in}</p>
          </div>
        </div>
        <button class="btn-close-modal" on:click={() => (showSubscriptionModal = false)}>Close</button>
      </div>
    </div>
  {/if}
  {#if showGroupActionModal}
    <div class="modal-overlay" on:click={() => (showGroupActionModal = false)}>
      <div class="modal group-action-modal" on:click|stopPropagation>
        <h2>{groupActionType === "create" ? "🚀 Create Group" : "🔗 Join Group"}</h2>
        <nav class="group-action-tabs">
          <button class="tab-btn" class:active={groupActionType === "create"} on:click={() => (groupActionType = "create")}>
            Create New
          </button>
          <button class="tab-btn" class:active={groupActionType === "join"} on:click={() => (groupActionType = "join")}>
            Join with Code
          </button>
        </nav>
        {#if groupActionType === "create"}
          <input type="text" bind:value={newGroupName} placeholder="Group name (e.g., Math Study Circle)" />
          <p class="modal-note">Max 15 members. You'll be admin!</p>
        {:else}
          <input type="text" bind:value={joinGroupCode} placeholder="Enter Invite Code (Group ID)" />
          <p class="modal-note">Group ID share kiya gaya hoga admin se.</p>
        {/if}
        <div class="modal-actions">
          <button
            class="btn-cancel"
            on:click={() => {
              showGroupActionModal = false;
              groupActionType = null;
            }}
          >
            Cancel
          </button>
          <button
            class="btn-create advanced-create-btn"
            on:click={handleGroupAction}
            disabled={!(groupActionType === "create" ? newGroupName.trim() : joinGroupCode.trim())}
          >
            {groupActionType === "create" ? "Create & Get Code" : "Join"}
          </button>
        </div>
      </div>
    </div>
  {/if}
</main> */}
