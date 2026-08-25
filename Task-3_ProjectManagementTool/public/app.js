let token = localStorage.getItem('pm_token') || null;
let currentUser = JSON.parse(localStorage.getItem('pm_user') || 'null');
let currentProjects = [];
let activeProjectId = null;
let currentTasks = [];
let selectedTaskId = null;
let draggedTaskId = null;

// Toast Notification
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  const bg = type === 'success' ? 'bg-emerald-500 text-slate-950' : type === 'error' ? 'bg-rose-500 text-white' : 'bg-cyan-500 text-slate-950';
  
  toast.className = `${bg} px-4 py-3 rounded-xl shadow-2xl text-xs font-black flex items-center gap-2 transform translate-y-2 opacity-0 transition duration-300 pointer-events-auto`;
  toast.innerHTML = `<i class="fa-solid ${type === 'success' ? 'fa-check' : 'fa-info-circle'}"></i> <span>${message}</span>`;
  
  container.appendChild(toast);
  setTimeout(() => toast.classList.remove('translate-y-2', 'opacity-0'), 10);
  setTimeout(() => {
    toast.classList.add('opacity-0');
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

function toggleModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle('hidden');
}

// Authentication
async function register() {
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-pass').value.trim();

  if (!name || !email || !password) return showToast('Please enter all fields', 'error');

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    if (res.ok) {
      showToast('Account registered! Please sign in.', 'success');
      toggleModal('register-modal');
      toggleModal('login-modal');
    } else {
      const data = await res.json();
      showToast(data.error || 'Registration failed', 'error');
    }
  } catch (err) {
    showToast('Registration server error', 'error');
  }
}

async function login() {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-pass').value.trim();

  if (!email || !password) return showToast('Enter email and password', 'error');

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (res.ok && data.token) {
      token = data.token;
      currentUser = data.user;
      localStorage.setItem('pm_token', token);
      localStorage.setItem('pm_user', JSON.stringify(currentUser));
      toggleModal('login-modal');
      showToast('Authenticated successfully!', 'success');
      initDashboard();
    } else {
      showToast(data.message || 'Login failed', 'error');
    }
  } catch (err) {
    showToast('Failed to connect to server', 'error');
  }
}

function logout() {
  token = null;
  currentUser = null;
  localStorage.removeItem('pm_token');
  localStorage.removeItem('pm_user');
  showToast('Logged out', 'info');
  initDashboard();
}

function renderAuthHeader() {
  const container = document.getElementById('auth-header');
  if (token && currentUser) {
    container.innerHTML = `
      <div class="flex items-center gap-3">
        <span class="text-xs font-bold text-slate-300"><i class="fa-solid fa-circle-user text-cyan-400"></i> ${currentUser.name}</span>
        <button onclick="logout()" class="px-3 py-1.5 text-xs font-bold bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 border border-slate-700 rounded-lg transition">Sign Out</button>
      </div>
    `;
  } else {
    container.innerHTML = `
      <button onclick="toggleModal('login-modal')" class="px-4 py-2 text-sm font-bold text-slate-300 hover:text-white transition">Sign In</button>
      <button onclick="toggleModal('register-modal')" class="px-4 py-2 text-sm font-black bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl shadow-lg shadow-cyan-500/20 transition">Sign Up</button>
    `;
  }
}

// Project Boards
async function loadProjects() {
  try {
    const res = await fetch('/api/projects', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    currentProjects = await res.json();

    const selector = document.getElementById('project-selector');
    if (currentProjects.length === 0) {
      selector.innerHTML = '<option value="">No boards available</option>';
      activeProjectId = null;
      renderKanban([]);
      return;
    }

    selector.innerHTML = currentProjects.map(p => `<option value="${p._id}">${p.title}</option>`).join('');

    if (!activeProjectId || !currentProjects.some(p => p._id === activeProjectId)) {
      activeProjectId = currentProjects[0]._id;
    }
    selector.value = activeProjectId;
    loadTasks(activeProjectId);
  } catch (err) {
    showToast('Failed to load boards', 'error');
  }
}

function handleSelectProject(id) {
  activeProjectId = id;
  loadTasks(id);
}

async function createProject() {
  const title = document.getElementById('proj-title').value.trim();
  const description = document.getElementById('proj-desc').value.trim();

  if (!title) return showToast('Please enter a board title', 'error');

  try {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ title, description })
    });
    const newProj = await res.json();
    if (res.ok) {
      showToast('Project board created!', 'success');
      toggleModal('new-project-modal');
      document.getElementById('proj-title').value = '';
      document.getElementById('proj-desc').value = '';
      activeProjectId = newProj._id;
      loadProjects();
    }
  } catch (err) {
    showToast('Error creating project board', 'error');
  }
}

async function deleteCurrentProject() {
  if (!activeProjectId) return;
  if (!confirm('Are you sure you want to delete this board and its task cards?')) return;

  try {
    const res = await fetch(`/api/projects/${activeProjectId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      showToast('Board deleted', 'info');
      activeProjectId = null;
      loadProjects();
    }
  } catch (err) {
    showToast('Failed to delete board', 'error');
  }
}

// Tasks & Native Drag-and-Drop
async function loadTasks(projectId) {
  if (!projectId) return;
  try {
    const res = await fetch(`/api/projects/${projectId}/tasks`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    currentTasks = await res.json();
    filterBoard();
  } catch (err) {
    showToast('Failed to load tasks', 'error');
  }
}

function filterBoard() {
  const query = (document.getElementById('task-search')?.value || '').toLowerCase();
  const priority = document.getElementById('priority-filter')?.value || 'All';

  let filtered = currentTasks.filter(t => {
    const matchQuery = t.title.toLowerCase().includes(query) || (t.description || '').toLowerCase().includes(query) || (t.assignee || '').toLowerCase().includes(query);
    const matchPriority = priority === 'All' || t.priority === priority;
    return matchQuery && matchPriority;
  });

  renderKanban(filtered);
  updateSprintMetrics(currentTasks);
}

function updateSprintMetrics(tasks) {
  const total = tasks.length;
  const done = tasks.filter(t => t.status === 'done').length;
  const active = total - done;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  document.getElementById('stat-total').innerText = total;
  document.getElementById('stat-active').innerText = active;
  document.getElementById('stat-done').innerText = done;
  document.getElementById('stat-percent').innerText = `${percent}%`;
  document.getElementById('progress-bar').style.width = `${percent}%`;
}

function renderKanban(tasks) {
  const cols = {
    todo: document.getElementById('col-todo'),
    in_progress: document.getElementById('col-in_progress'),
    done: document.getElementById('col-done')
  };

  const counts = {
    todo: document.getElementById('count-todo'),
    in_progress: document.getElementById('count-in_progress'),
    done: document.getElementById('count-done')
  };

  Object.values(cols).forEach(c => c.innerHTML = '');
  const categorized = { todo: 0, in_progress: 0, done: 0 };

  tasks.forEach(task => {
    categorized[task.status] = (categorized[task.status] || 0) + 1;

    const priorityBadge = task.priority === 'High' 
      ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' 
      : task.priority === 'Medium' 
      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' 
      : 'bg-slate-800 text-slate-300 border-slate-700';

    const card = document.createElement('div');
    card.id = `task-${task._id}`;
    card.draggable = true;
    card.ondragstart = (e) => handleDragStart(e, task._id);
    card.ondragend = handleDragEnd;
    card.className = 'bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-sm hover:shadow-cyan-500/10 hover:border-slate-700 transition cursor-grab active:cursor-grabbing space-y-2.5 group';
    card.onclick = () => openTaskDetails(task._id);

    card.innerHTML = `
      <div class="flex justify-between items-start">
        <span class="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${priorityBadge}">${task.priority}</span>
        <button onclick="event.stopPropagation(); deleteTask('${task._id}')" class="text-slate-600 hover:text-rose-400 transition" title="Delete Card">
          <i class="fa-solid fa-trash-can text-xs"></i>
        </button>
      </div>
      <h4 class="font-bold text-white text-sm leading-snug group-hover:text-cyan-400 transition">${task.title}</h4>
      <p class="text-xs text-slate-400 line-clamp-2 leading-relaxed">${task.description || 'No additional instructions.'}</p>
      
      <div class="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
        <span class="flex items-center gap-1.5"><i class="fa-regular fa-user text-cyan-400"></i> ${task.assignee}</span>
        <span class="flex items-center gap-1"><i class="fa-regular fa-comment text-slate-500"></i> ${task.comments.length}</span>
      </div>

      <div class="pt-1.5 flex justify-end gap-1" onclick="event.stopPropagation()">
        ${task.status !== 'todo' ? `<button onclick="updateTaskStatus('${task._id}', 'todo')" class="px-2 py-0.5 text-[9px] font-bold bg-slate-800 hover:bg-slate-700 rounded text-slate-300 border border-slate-700">← To Do</button>` : ''}
        ${task.status !== 'in_progress' ? `<button onclick="updateTaskStatus('${task._id}', 'in_progress')" class="px-2 py-0.5 text-[9px] font-bold bg-cyan-950/60 hover:bg-cyan-900/80 rounded text-cyan-300 border border-cyan-800/60">⚡ Progress</button>` : ''}
        ${task.status !== 'done' ? `<button onclick="updateTaskStatus('${task._id}', 'done')" class="px-2 py-0.5 text-[9px] font-bold bg-emerald-950/60 hover:bg-emerald-900/80 rounded text-emerald-300 border border-emerald-800/60">Done →</button>` : ''}
      </div>
    `;

    if (cols[task.status]) {
      cols[task.status].appendChild(card);
    }
  });

  counts.todo.innerText = categorized.todo;
  counts.in_progress.innerText = categorized.in_progress;
  counts.done.innerText = categorized.done;
}

// Drag and Drop Handlers
function handleDragStart(e, taskId) {
  draggedTaskId = taskId;
  e.dataTransfer.setData('text/plain', taskId);
  e.currentTarget.classList.add('dragging');
}

function handleDragEnd(e) {
  e.currentTarget.classList.remove('dragging');
}

function handleDragOver(e) {
  e.preventDefault();
  e.currentTarget.classList.add('drag-over');
}

function handleDragLeave(e) {
  e.currentTarget.classList.remove('drag-over');
}

async function handleDrop(e, targetStatus) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  if (!draggedTaskId) return;

  await updateTaskStatus(draggedTaskId, targetStatus);
  draggedTaskId = null;
}

function openNewTaskModal() {
  if (!activeProjectId) return showToast('Select or create a project board first', 'error');
  toggleModal('new-task-modal');
}

async function createTask() {
  const title = document.getElementById('task-title').value.trim();
  const description = document.getElementById('task-desc').value.trim();
  const priority = document.getElementById('task-priority').value;
  const dueDate = document.getElementById('task-duedate').value;
  const assignee = document.getElementById('task-assignee').value.trim();

  if (!title) return showToast('Card title is required', 'error');

  try {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        projectId: activeProjectId,
        title,
        description,
        priority,
        dueDate,
        assignee: assignee || (currentUser ? currentUser.name : 'Unassigned')
      })
    });

    if (res.ok) {
      showToast('Task card published!', 'success');
      toggleModal('new-task-modal');
      document.getElementById('task-title').value = '';
      document.getElementById('task-desc').value = '';
      loadTasks(activeProjectId);
    }
  } catch (err) {
    showToast('Failed to create card', 'error');
  }
}

async function updateTaskStatus(taskId, status) {
  try {
    const res = await fetch(`/api/tasks/${taskId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ status })
    });
    if (res.ok) {
      loadTasks(activeProjectId);
    }
  } catch (err) {
    showToast('Failed to update card status', 'error');
  }
}

async function deleteTask(taskId) {
  try {
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      showToast('Task removed', 'info');
      loadTasks(activeProjectId);
    }
  } catch (err) {
    showToast('Failed to delete task', 'error');
  }
}

// Card Details & Comments
function openTaskDetails(taskId) {
  const task = currentTasks.find(t => t._id === taskId);
  if (!task) return;
  selectedTaskId = taskId;

  document.getElementById('detail-task-title').innerText = task.title;
  document.getElementById('detail-task-desc').innerText = task.description || 'No detailed instructions provided for this task.';
  
  const priorityEl = document.getElementById('detail-task-priority');
  priorityEl.innerText = `${task.priority} Priority`;
  priorityEl.className = `text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
    task.priority === 'High' ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' : task.priority === 'Medium' ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' : 'bg-slate-800 text-slate-300 border-slate-700'
  }`;

  renderComments(task.comments);
  toggleModal('task-detail-modal');
}

function renderComments(comments) {
  const container = document.getElementById('detail-comments-list');
  if (!comments || comments.length === 0) {
    container.innerHTML = '<p class="text-slate-500 text-center py-6 text-xs">No comments yet. Start the sprint discussion below.</p>';
    return;
  }

  container.innerHTML = comments.map(c => `
    <div class="bg-slate-950 p-3 rounded-xl border border-slate-800">
      <div class="flex justify-between items-center mb-1">
        <span class="font-bold text-cyan-400">${c.author}</span>
        <span class="text-[10px] text-slate-500">${new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <p class="text-slate-300 leading-relaxed">${c.text}</p>
    </div>
  `).join('');
}

async function addCommentToTask() {
  const input = document.getElementById('detail-comment-input');
  const text = input.value.trim();
  if (!text || !selectedTaskId) return;

  try {
    const res = await fetch(`/api/tasks/${selectedTaskId}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ text })
    });
    const updated = await res.json();
    if (res.ok) {
      input.value = '';
      renderComments(updated.comments);
      loadTasks(activeProjectId);
    }
  } catch (err) {
    showToast('Failed to post comment', 'error');
  }
}

// App Initialization
function initDashboard() {
  renderAuthHeader();
  const unauthView = document.getElementById('unauth-view');
  const authDash = document.getElementById('auth-dashboard');

  if (token && currentUser) {
    unauthView.classList.add('hidden');
    authDash.classList.remove('hidden');
    loadProjects();
  } else {
    unauthView.classList.remove('hidden');
    authDash.classList.add('hidden');
  }
}

initDashboard();