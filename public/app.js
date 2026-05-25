'use strict';

// ── State ─────────────────────────────────────────────────────────────────────

const state = {
  token: localStorage.getItem('hpt_token') || null,
  userName: localStorage.getItem('hpt_name') || null,
  categories: [],
  projects: [],
  ticklers: [],
  view: 'dashboard',         // dashboard | category | project | history | all | settings
  viewParam: null,           // categoryId or projectId
  expandedCats: new Set(),   // sidebar category expansion
  sortAllByPriority: false,
  dragSrcId: null            // task drag-and-drop
};

// ── API ───────────────────────────────────────────────────────────────────────

const api = {
  h() { return { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + state.token }; },
  async get(path) {
    const r = await fetch('/api' + path, { headers: this.h() });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  async post(path, body) {
    const r = await fetch('/api' + path, { method: 'POST', headers: this.h(), body: JSON.stringify(body) });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  async put(path, body) {
    const r = await fetch('/api' + path, { method: 'PUT', headers: this.h(), body: JSON.stringify(body) });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  async del(path) {
    const r = await fetch('/api' + path, { method: 'DELETE', headers: this.h() });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  }
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function catIcon(icon) { return icon || 'folder'; }

function statusBadge(status) {
  return `<span class="badge badge-${esc(status)}">${esc(statusLabel(status))}</span>`;
}

function statusLabel(s) {
  return { active: 'Active', waiting: 'Waiting', backburner: 'Backburner', complete: 'Complete', blocked: 'Blocked', not_started: 'Not started' }[s] || s;
}

function taskStatusIcon(s) {
  const map = { complete: 'circle-check', working: 'circle-dot', waiting: 'clock', blocked: 'circle-x', not_started: 'circle' };
  return `<i class="ti ti-${map[s] || 'circle'} task-status-icon s-${esc(s)}" title="${esc(statusLabel(s))}"></i>`;
}

function relDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = Math.floor((Date.now() - d) / 864e5);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return diff + ' days ago';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function pip(status) {
  return `<div class="status-pip pip-${esc(status)}"></div>`;
}

function getCat(id) { return state.categories.find(c => c.id === id) || { name: 'Uncategorized', icon: 'folder' }; }
function getProj(id) { return state.projects.find(p => p.id === id); }

function priorityProjects() {
  return state.projects.filter(p => p.isPriority).sort((a, b) => a.priorityOrder - b.priorityOrder);
}

// ── Data loading ──────────────────────────────────────────────────────────────

async function loadData() {
  const [cats, projs, ticks] = await Promise.all([
    api.get('/categories'),
    api.get('/projects'),
    api.get('/ticklers')
  ]);
  state.categories = cats;
  state.projects = projs;
  state.ticklers = ticks;
}

// ── Navigation ────────────────────────────────────────────────────────────────

function navigate(view, param) {
  state.view = view;
  state.viewParam = param || null;
  renderContent();
  renderSidebar();
}

// ── Render: login ─────────────────────────────────────────────────────────────

function renderLogin(errMsg) {
  document.getElementById('app').innerHTML = `
    <div class="login-wrap">
      <div class="login-card">
        <div class="login-logo">
          <i class="ti ti-layout-dashboard" aria-hidden="true"></i>
          <h1>Herston Project Tracker</h1>
        </div>
        <label for="login-user">Username</label>
        <input id="login-user" type="text" autocomplete="username" placeholder="jonathan" />
        <label for="login-pass">Password</label>
        <input id="login-pass" type="password" autocomplete="current-password" placeholder="••••••••" />
        ${errMsg ? `<div class="login-error">${esc(errMsg)}</div>` : ''}
        <button class="btn-primary" id="login-btn">Sign in</button>
      </div>
    </div>`;

  document.getElementById('login-btn').addEventListener('click', doLogin);
  document.getElementById('login-pass').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  document.getElementById('login-user').focus();
}

async function doLogin() {
  const username = document.getElementById('login-user').value.trim();
  const password = document.getElementById('login-pass').value;
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!res.ok) { renderLogin('Invalid username or password.'); return; }
    const data = await res.json();
    state.token = data.token;
    state.userName = data.name;
    localStorage.setItem('hpt_token', data.token);
    localStorage.setItem('hpt_name', data.name);
    await init();
  } catch {
    renderLogin('Could not reach server. Please try again.');
  }
}

// ── Render: app shell ─────────────────────────────────────────────────────────

function renderApp() {
  document.getElementById('app').innerHTML = `
    <div class="mobile-overlay" id="mobile-overlay"></div>
    <div class="app-wrap">
      <aside class="sidebar" id="sidebar" role="navigation" aria-label="Project navigation">
        <div id="sidebar-inner"></div>
      </aside>
      <main class="main" id="main" role="main">
        <div class="main-header" id="main-header"></div>
        <div class="main-body" id="main-body"></div>
      </main>
    </div>`;

  document.getElementById('mobile-overlay').addEventListener('click', closeMobileSidebar);
  renderSidebar();
  renderContent();
}

// ── Render: sidebar ───────────────────────────────────────────────────────────

function renderSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;

  const priorities = priorityProjects();
  const collapsed = sidebar.classList.contains('collapsed');

  let html = `
    <div class="sidebar-header">
      <div class="sidebar-brand">
        <i class="ti ti-layout-dashboard" aria-hidden="true"></i>
        <span>Herston Tracker</span>
      </div>
      <button class="sidebar-toggle" id="sidebar-toggle-btn" aria-label="Toggle sidebar">
        <i class="ti ti-layout-sidebar-left-collapse" id="toggle-icon"></i>
      </button>
    </div>
    <div class="sidebar-body">`;

  if (priorities.length) {
    html += `<div class="sidebar-label">Top priorities</div>`;
    priorities.forEach(p => {
      const active = state.view === 'project' && state.viewParam === p.id;
      html += `
        <div class="sidebar-item ${active ? 'active' : ''}" data-action="nav-project" data-id="${esc(p.id)}">
          ${pip(p.status)}
          <div class="si-text">
            <div class="si-name">${esc(p.name)}</div>
            <div class="si-sub">${esc(statusLabel(p.status))}${p.waitingOn && p.waitingOn.length ? ' · waiting' : ''}</div>
          </div>
        </div>`;
    });
    html += `<div class="sidebar-divider"></div>`;
  }

  html += `<div class="sidebar-label">Categories</div>`;
  state.categories.forEach(cat => {
    const catProjs = state.projects.filter(p => p.categoryId === cat.id);
    const isExpanded = state.expandedCats.has(cat.id);
    const isCatActive = state.view === 'category' && state.viewParam === cat.id;

    html += `
      <div class="cat-row ${isExpanded ? 'expanded' : ''}" data-action="toggle-cat" data-id="${esc(cat.id)}">
        <i class="ti ti-${esc(catIcon(cat.icon))} cr-icon" aria-hidden="true"></i>
        <span class="cr-name">${esc(cat.name)}</span>
        <span class="cr-badge ${isCatActive ? 'active' : ''}" data-action="nav-category" data-id="${esc(cat.id)}">${catProjs.length}</span>
        <i class="ti ti-chevron-right cr-chevron" aria-hidden="true"></i>
      </div>`;

    if (isExpanded && catProjs.length) {
      html += `<div class="cat-subs">`;
      catProjs.slice(0, 5).forEach(p => {
        const isActive = state.view === 'project' && state.viewParam === p.id;
        html += `
          <div class="cat-sub-item ${isActive ? 'active' : ''}" data-action="nav-project" data-id="${esc(p.id)}">
            ${pip(p.status)}
            <span class="cs-name">${esc(p.name)}</span>
          </div>`;
      });
      if (catProjs.length > 5) {
        html += `<div class="cat-sub-item" data-action="nav-category" data-id="${esc(cat.id)}" style="color:var(--tx2);font-size:11px;">
          +${catProjs.length - 5} more…</div>`;
      }
      html += `</div>`;
    }
  });

  html += `</div>`;

  html += `
    <div class="sidebar-footer">
      <button class="see-all-btn" data-action="nav-all">
        <i class="ti ti-layout-list" aria-hidden="true"></i>
        <span>See all projects</span>
        ${state.ticklers.length ? `<span class="badge badge-waiting badge-count" style="margin-left:auto;">${state.ticklers.length}</span>` : ''}
      </button>
    </div>`;

  document.getElementById('sidebar-inner').innerHTML = html;

  if (!collapsed) {
    const ti = document.getElementById('toggle-icon');
    if (ti) ti.className = 'ti ti-layout-sidebar-left-collapse';
  }

  document.getElementById('sidebar-toggle-btn').addEventListener('click', toggleSidebar);
  document.getElementById('sidebar-inner').addEventListener('click', handleSidebarClick);
}

function handleSidebarClick(e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const id = el.dataset.id;

  if (action === 'toggle-cat') {
    if (e.target.closest('[data-action="nav-category"]')) return;
    if (state.expandedCats.has(id)) state.expandedCats.delete(id);
    else state.expandedCats.add(id);
    renderSidebar();
  } else if (action === 'nav-category') {
    e.stopPropagation();
    navigate('category', id);
    closeMobileSidebar();
  } else if (action === 'nav-project') {
    navigate('project', id);
    closeMobileSidebar();
  } else if (action === 'nav-all') {
    navigate('all');
    closeMobileSidebar();
  }
}

function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  if (!sb) return;
  sb.classList.toggle('collapsed');
  const icon = document.getElementById('toggle-icon');
  if (icon) {
    icon.className = sb.classList.contains('collapsed')
      ? 'ti ti-layout-sidebar-left-expand'
      : 'ti ti-layout-sidebar-left-collapse';
  }
}

function openMobileSidebar() {
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('mobile-overlay');
  sb && sb.classList.add('mobile-open');
  ov && ov.classList.add('visible');
}

function closeMobileSidebar() {
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('mobile-overlay');
  sb && sb.classList.remove('mobile-open');
  ov && ov.classList.remove('visible');
}

// ── Render: content area ──────────────────────────────────────────────────────

function renderContent() {
  const { view, viewParam } = state;
  if (view === 'dashboard') renderDashboard();
  else if (view === 'category') renderCategory(viewParam);
  else if (view === 'project') renderProject(viewParam);
  else if (view === 'history') renderHistory(viewParam);
  else if (view === 'all') renderAll();
  else if (view === 'settings') renderSettings();
}


// ── Render: dashboard ─────────────────────────────────────────────────────────

function renderDashboard() {
  const name = state.userName || 'Jonathan';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const priorities = priorityProjects();
  const ticks = state.ticklers;

  document.getElementById('main-header').innerHTML = `
    <h2>
      <button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Open menu">
        <i class="ti ti-menu-2"></i>
      </button>
      ${greeting}, ${esc(name)}
    </h2>
    <div class="header-actions">
      ${ticks.length ? `<button class="btn-sm tickler-badge" data-action="scroll-ticklers">
        <i class="ti ti-bell" aria-hidden="true"></i> ${ticks.length} reminder${ticks.length > 1 ? 's' : ''}
      </button>` : ''}
      <button class="btn-sm accent" data-action="add-project">
        <i class="ti ti-plus" aria-hidden="true"></i> Add project
      </button>
      <button class="btn-sm" data-action="nav-settings" title="Settings">
        <i class="ti ti-settings" aria-hidden="true"></i>
      </button>
    </div>`;

  let body = '';
  if (ticks.length) {
    body += `<div id="tickler-section" class="tickler-bar">
      <i class="ti ti-clock" aria-hidden="true"></i>
      <div class="tickler-bar-content">
        <div class="tickler-bar-title">Reminders due</div>
        ${ticks.map(t => `
          <div class="tickler-item">
            <span class="tickler-item-text">${esc(t.description)} <span style="color:var(--amber);font-weight:500;">— ${esc(t.projectName)}</span></span>
            <button class="tickler-dismiss-btn" data-action="dismiss-tickler" data-pid="${esc(t.projectId)}" data-tid="${esc(t.id)}">Dismiss</button>
          </div>`).join('')}
      </div>
    </div>`;
  }

  if (priorities.length) {
    body += `<div class="section-head"><div class="section-title">Priority projects</div></div>
      <div class="priority-grid">`;
    priorities.forEach(p => { body += projectCard(p, true); });
    body += `</div>`;
  }

  const catHighlights = state.categories.map(cat => {
    const projs = state.projects.filter(p => p.categoryId === cat.id && !p.isPriority);
    return { cat, projs };
  }).filter(({ projs }) => projs.length > 0);

  if (catHighlights.length) {
    body += `<div class="section-head" style="margin-top:8px;"><div class="section-title">By category</div></div>`;
    catHighlights.forEach(({ cat, projs }) => {
      const top = projs.slice(0, 2);
      body += `<div class="cat-highlight">
        <div class="cat-highlight-header">
          <div class="cat-hl-name">
            <i class="ti ti-${esc(catIcon(cat.icon))}" aria-hidden="true"></i>
            ${esc(cat.name)}
          </div>
          <span class="cat-hl-link" data-action="nav-category" data-id="${esc(cat.id)}">View all ${projs.length} →</span>
        </div>`;
      top.forEach(p => {
        body += `<div class="proj-list-item" data-action="nav-project" data-id="${esc(p.id)}">
          ${pip(p.status)}
          <span class="pli-name">${esc(p.name)}</span>
          <span class="pli-sub">${esc(p.nextAction || '')}</span>
          ${statusBadge(p.status)}
        </div>`;
      });
      body += `</div>`;
    });
  }

  if (!priorities.length && !catHighlights.length) {
    body += `<div class="empty-state">
      <i class="ti ti-folder-open" aria-hidden="true"></i>
      <p>No projects yet. Add your first project to get started.</p>
    </div>`;
  }

  document.getElementById('main-body').innerHTML = body;
  bindDashboardEvents();
}

function projectCard(p, isPrioritySection) {
  const waitingList = (p.waitingOn || []).map(w => `${w.name} (${w.item})`).join(', ');
  return `
    <div class="proj-card ${isPrioritySection ? 'priority' : ''}" data-action="nav-project" data-id="${esc(p.id)}">
      <div class="proj-card-top">
        <div class="proj-card-name">${esc(p.name)}</div>
        ${statusBadge(p.status)}
      </div>
      ${p.nextAction ? `<div class="proj-card-next"><strong>Next:</strong> ${esc(p.nextAction)}</div>` : ''}
      ${waitingList ? `<div class="proj-card-waiting"><i class="ti ti-clock" style="font-size:12px;vertical-align:-1px"></i> Waiting on: ${esc(waitingList)}</div>` : ''}
      <div class="proj-card-meta">
        <span class="meta-item"><i class="ti ti-clock" aria-hidden="true"></i> ${esc(relDate(p.updatedAt))}</span>
        ${p.tasks && p.tasks.length ? `<span class="meta-item"><i class="ti ti-checklist" aria-hidden="true"></i> ${p.tasks.filter(t=>t.status==='complete').length}/${p.tasks.length}</span>` : ''}
      </div>
    </div>`;
}

function bindDashboardEvents() {
  const mb = document.getElementById('main-body');
  const mh = document.getElementById('main-header');
  mb && mb.addEventListener('click', handleContentClick);
  mh && mh.addEventListener('click', handleHeaderClick);
  const mmb = document.getElementById('mobile-menu-btn');
  mmb && mmb.addEventListener('click', openMobileSidebar);
}

// ── Render: category view ─────────────────────────────────────────────────────

function renderCategory(catId) {
  const cat = getCat(catId);
  const projs = state.projects.filter(p => p.categoryId === catId);

  document.getElementById('main-header').innerHTML = `
    <h2>
      <button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Open menu">
        <i class="ti ti-menu-2"></i>
      </button>
      <span class="breadcrumb-link" data-action="nav-dashboard">Dashboard</span>
      <span class="breadcrumb-sep">›</span>
      <i class="ti ti-${esc(catIcon(cat.icon))}" aria-hidden="true"></i>
      ${esc(cat.name)}
    </h2>
    <div class="header-actions">
      <button class="btn-sm accent" data-action="add-project" data-cat="${esc(catId)}">
        <i class="ti ti-plus" aria-hidden="true"></i> Add project
      </button>
    </div>`;

  let body = `<div class="section-head">
    <div class="section-title">${projs.length} project${projs.length !== 1 ? 's' : ''}</div>
  </div>
  <div class="category-proj-grid">`;

  if (projs.length) {
    projs.forEach(p => { body += projectCard(p, false); });
  } else {
    body += `<div class="empty-state" style="grid-column:1/-1;">
      <i class="ti ti-folder-open" aria-hidden="true"></i>
      <p>No projects in this category yet.</p>
    </div>`;
  }

  body += `</div>`;
  document.getElementById('main-body').innerHTML = body;
  bindContentEvents();
}

// ── Render: project detail ────────────────────────────────────────────────────

function renderProject(projId) {
  const p = getProj(projId);
  if (!p) { navigate('dashboard'); return; }
  const cat = getCat(p.categoryId);

  document.getElementById('main-header').innerHTML = `
    <h2 style="overflow:hidden;min-width:0;">
      <button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Open menu">
        <i class="ti ti-menu-2"></i>
      </button>
      <span class="breadcrumb-link" data-action="nav-dashboard">Dashboard</span>
      <span class="breadcrumb-sep">›</span>
      <span class="breadcrumb-link" data-action="nav-category" data-id="${esc(p.categoryId)}">${esc(cat.name)}</span>
      <span class="breadcrumb-sep">›</span>
      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.name)}</span>
    </h2>
    <div class="header-actions">
      <button class="btn-sm" data-action="toggle-priority" data-id="${esc(projId)}" title="${p.isPriority ? 'Remove from priorities' : 'Add to priorities'}">
        <i class="ti ti-star${p.isPriority ? '-filled' : ''}" style="color:${p.isPriority ? 'var(--amber)' : ''}" aria-hidden="true"></i>
      </button>
      <button class="btn-sm" data-action="edit-project" data-id="${esc(projId)}">
        <i class="ti ti-edit" aria-hidden="true"></i> Edit
      </button>
      <button class="btn-sm" data-action="log-session" data-id="${esc(projId)}">
        <i class="ti ti-notebook" aria-hidden="true"></i> Log session
      </button>
    </div>`;

  const waitingOn = p.waitingOn || [];
  const tasks = (p.tasks || []).slice().sort((a, b) => a.order - b.order);

  let body = `<div class="proj-detail-meta">
    <div class="proj-detail-badges">
      ${statusBadge(p.status)}
      <span class="badge badge-backburner" style="cursor:default;">${esc(cat.name)}</span>
      <span class="badge badge-backburner" style="cursor:default;">Updated ${esc(relDate(p.updatedAt))}</span>
    </div>
    ${p.description ? `<div class="proj-detail-desc">${esc(p.description)}</div>` : ''}
    ${waitingOn.length ? `<div class="proj-waiting-list">
      ${waitingOn.map(w => `<div class="waiting-chip"><i class="ti ti-user-clock" aria-hidden="true"></i> ${esc(w.name)}: ${esc(w.item)}</div>`).join('')}
    </div>` : ''}
    ${p.nextAction ? `<div style="font-size:12.5px;color:var(--tx1);margin-bottom:10px;"><strong style="color:var(--tx0);">Next:</strong> ${esc(p.nextAction)}</div>` : ''}

    <div class="last-session-box">
      <div class="ls-header">
        <div class="ls-label"><i class="ti ti-notebook" aria-hidden="true"></i> Last session</div>
        <button class="ls-history-link" data-action="nav-history" data-id="${esc(projId)}">View full history →</button>
      </div>
      ${p.lastSession
        ? `<div class="ls-text">${esc(p.lastSession)}</div>`
        : `<div class="no-session">No session notes yet. Use "Log session" to add one.</div>`}
    </div>
  </div>`;

  body += `<div class="tasks-section">
    <div class="tasks-header">
      <h3>Tasks ${tasks.length ? `<span style="color:var(--tx2);font-weight:400;">(${tasks.filter(t=>t.status==='complete').length}/${tasks.length} done)</span>` : ''}</h3>
      <button class="btn-sm accent" data-action="add-task" data-id="${esc(projId)}">
        <i class="ti ti-plus" aria-hidden="true"></i> Add task
      </button>
    </div>`;

  if (tasks.length) {
    tasks.forEach(t => { body += taskRow(t, projId); });
  } else {
    body += `<div class="empty-state">
      <i class="ti ti-checklist" aria-hidden="true"></i>
      <p>No tasks yet. Add the first step.</p>
    </div>`;
  }

  body += `</div>`;

  const projTicklers = (p.ticklers || []).filter(t => !t.dismissed);
  if (projTicklers.length) {
    body += `<div class="tickler-bar" style="margin-top:16px;">
      <i class="ti ti-clock" aria-hidden="true"></i>
      <div class="tickler-bar-content">
        <div class="tickler-bar-title">Reminders</div>
        ${projTicklers.map(t => `
          <div class="tickler-item">
            <span class="tickler-item-text">${esc(t.description)} <span style="font-size:10px;color:var(--amber-tx);">(due ${esc(t.dueDate)})</span></span>
            <button class="tickler-dismiss-btn" data-action="dismiss-tickler" data-pid="${esc(projId)}" data-tid="${esc(t.id)}">Dismiss</button>
          </div>`).join('')}
      </div>
    </div>`;
  }

  body += `<div style="margin-top:12px;">
    <button class="btn-sm" data-action="add-tickler" data-id="${esc(projId)}">
      <i class="ti ti-clock" aria-hidden="true"></i> Add reminder
    </button>
    <button class="btn-sm" data-action="delete-project" data-id="${esc(projId)}" style="margin-left:8px;color:var(--red);">
      <i class="ti ti-trash" aria-hidden="true"></i> Delete project
    </button>
  </div>`;

  document.getElementById('main-body').innerHTML = body;
  bindContentEvents();
  bindTaskDrag(projId);
}

function taskRow(t, projId) {
  const isWaiting = t.assignee === 'other' || t.status === 'waiting';
  return `
    <div class="task-item" draggable="true" data-task-id="${esc(t.id)}" data-proj-id="${esc(projId)}">
      <i class="ti ti-grip-vertical task-drag" aria-hidden="true"></i>
      ${taskStatusIcon(t.status)}
      <div class="task-body">
        <div class="task-title ${t.status === 'complete' ? 'done' : ''}">${esc(t.title)}</div>
        ${t.notes ? `<div class="task-notes">${esc(t.notes)}</div>` : ''}
        <div class="task-assignee ${isWaiting ? 'waiting-on' : ''}">
          <i class="ti ti-${isWaiting ? 'user-clock' : 'user'}" aria-hidden="true"></i>
          ${isWaiting && t.waitingOnName ? `Waiting on: ${esc(t.waitingOnName)}` : esc(t.assigneeName || 'Jonathan')}
        </div>
      </div>
      <div class="task-actions">
        <button class="task-btn" data-action="edit-task" data-pid="${esc(projId)}" data-tid="${esc(t.id)}" title="Edit task">
          <i class="ti ti-edit" aria-hidden="true"></i>
        </button>
        <button class="task-btn danger" data-action="delete-task" data-pid="${esc(projId)}" data-tid="${esc(t.id)}" title="Delete task">
          <i class="ti ti-trash" aria-hidden="true"></i>
        </button>
      </div>
    </div>`;
}

// ── Task drag and drop ────────────────────────────────────────────────────────

function bindTaskDrag(projId) {
  const items = document.querySelectorAll('.task-item[draggable]');
  items.forEach(item => {
    item.addEventListener('dragstart', e => {
      state.dragSrcId = item.dataset.taskId;
      e.dataTransfer.effectAllowed = 'move';
      setTimeout(() => item.classList.add('dragging'), 0);
    });
    item.addEventListener('dragend', () => {
      item.classList.remove('dragging');
      document.querySelectorAll('.task-item').forEach(i => i.classList.remove('drag-over'));
    });
    item.addEventListener('dragover', e => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      document.querySelectorAll('.task-item').forEach(i => i.classList.remove('drag-over'));
      item.classList.add('drag-over');
    });
    item.addEventListener('drop', async e => {
      e.preventDefault();
      const srcId = state.dragSrcId;
      const dstId = item.dataset.taskId;
      if (srcId === dstId) return;

      const allItems = [...document.querySelectorAll('.task-item')];
      const ids = allItems.map(i => i.dataset.taskId);
      const srcIdx = ids.indexOf(srcId);
      const dstIdx = ids.indexOf(dstId);

      ids.splice(srcIdx, 1);
      ids.splice(dstIdx, 0, srcId);

      try {
        await api.put(`/projects/${projId}/task-order`, { order: ids });
        const proj = await api.get(`/projects/${projId}`);
        const idx = state.projects.findIndex(p => p.id === projId);
        if (idx >= 0) state.projects[idx] = proj;
        renderProject(projId);
      } catch (err) { console.error(err); }
    });
  });
}

// ── Render: history ───────────────────────────────────────────────────────────

function renderHistory(projId) {
  const p = getProj(projId);
  if (!p) { navigate('dashboard'); return; }
  const logs = (p.logs || []).slice();

  document.getElementById('main-header').innerHTML = `
    <h2>
      <button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Open menu">
        <i class="ti ti-menu-2"></i>
      </button>
      <span class="breadcrumb-link" data-action="nav-project" data-id="${esc(projId)}">← ${esc(p.name)}</span>
      <span class="breadcrumb-sep">›</span>
      Session History
    </h2>
    <div class="header-actions">
      <button class="btn-sm accent" data-action="log-session" data-id="${esc(projId)}">
        <i class="ti ti-plus" aria-hidden="true"></i> Add entry
      </button>
    </div>`;

  let body = '';
  if (logs.length) {
    logs.forEach(log => {
      body += `<div class="log-entry">
        <div class="log-meta">
          <span class="log-date">${new Date(log.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
          <span class="log-source ${esc(log.source)}">${esc(log.source)}</span>
        </div>
        <div class="log-content">${esc(log.content)}</div>
      </div>`;
    });
  } else {
    body = `<div class="empty-state">
      <i class="ti ti-notebook" aria-hidden="true"></i>
      <p>No session history yet. Log a session from the project page.</p>
    </div>`;
  }

  document.getElementById('main-body').innerHTML = body;
  bindContentEvents();
}


// ── Render: all projects ──────────────────────────────────────────────────────

function renderAll() {
  document.getElementById('main-header').innerHTML = `
    <h2>
      <button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Open menu">
        <i class="ti ti-menu-2"></i>
      </button>
      All projects
    </h2>
    <div class="header-actions">
      <button class="btn-sm accent" data-action="add-project">
        <i class="ti ti-plus" aria-hidden="true"></i> Add project
      </button>
    </div>`;

  let body = `<div class="sort-toggle-row">
    <span class="sort-option ${!state.sortAllByPriority ? 'active' : ''}" data-action="sort-category">By category</span>
    <span class="sort-option ${state.sortAllByPriority ? 'active' : ''}" data-action="sort-priority">By priority</span>
  </div>`;

  if (state.sortAllByPriority) {
    const sorted = [...state.projects].sort((a, b) => {
      if (a.isPriority && !b.isPriority) return -1;
      if (!a.isPriority && b.isPriority) return 1;
      if (a.isPriority && b.isPriority) return a.priorityOrder - b.priorityOrder;
      return a.name.localeCompare(b.name);
    });
    sorted.forEach(p => {
      const cat = getCat(p.categoryId);
      body += `<div class="proj-list-item" data-action="nav-project" data-id="${esc(p.id)}">
        ${pip(p.status)}
        <span class="pli-name">${esc(p.name)}</span>
        <span class="pli-sub" style="min-width:80px;">${esc(cat.name)}</span>
        ${statusBadge(p.status)}
        ${p.isPriority ? `<i class="ti ti-star-filled" style="color:var(--amber);font-size:13px;" aria-hidden="true"></i>` : ''}
      </div>`;
    });
  } else {
    state.categories.forEach(cat => {
      const projs = state.projects.filter(p => p.categoryId === cat.id);
      if (!projs.length) return;
      body += `<div class="all-projects-cat">
        <div class="all-cat-header">
          <div class="ach-name">
            <i class="ti ti-${esc(catIcon(cat.icon))}" aria-hidden="true"></i>
            ${esc(cat.name)}
          </div>
          <span class="all-cat-count">${projs.length} project${projs.length !== 1 ? 's' : ''}</span>
        </div>`;
      projs.forEach(p => {
        body += `<div class="proj-list-item" data-action="nav-project" data-id="${esc(p.id)}">
          ${pip(p.status)}
          <span class="pli-name">${esc(p.name)}</span>
          <span class="pli-sub">${esc(p.nextAction || '')}</span>
          ${statusBadge(p.status)}
          ${p.isPriority ? `<i class="ti ti-star-filled" style="color:var(--amber);font-size:13px;" aria-hidden="true"></i>` : ''}
        </div>`;
      });
      body += `</div>`;
    });
  }

  document.getElementById('main-body').innerHTML = body;
  bindContentEvents();
}

// ── Render: settings ──────────────────────────────────────────────────────────

function renderSettings() {
  document.getElementById('main-header').innerHTML = `
    <h2>
      <button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Open menu"><i class="ti ti-menu-2"></i></button>
      Settings
    </h2>`;

  const host = window.location.origin;

  let body = `
  <div class="settings-section">
    <h3>Change password</h3>
    <div class="form-group">
      <label class="form-label">Current password</label>
      <input class="form-input" id="cp-current" type="password">
    </div>
    <div class="form-group">
      <label class="form-label">New password</label>
      <input class="form-input" id="cp-new" type="password">
    </div>
    <div class="form-group">
      <label class="form-label">Confirm new password</label>
      <input class="form-input" id="cp-confirm" type="password">
    </div>
    <div id="cp-msg" style="font-size:12px;margin-bottom:8px;"></div>
    <button class="btn-sm accent" id="cp-save-btn">Save new password</button>
  </div>

  <div class="settings-section">
    <h3>Manage categories</h3>
    ${state.categories.map(cat => `
      <div class="proj-list-item" style="margin-bottom:5px;">
        <i class="ti ti-${esc(catIcon(cat.icon))}" style="font-size:16px;color:var(--tx2);" aria-hidden="true"></i>
        <span class="pli-name">${esc(cat.name)}</span>
        <button class="task-btn danger" data-action="delete-cat" data-id="${esc(cat.id)}"><i class="ti ti-trash"></i></button>
      </div>`).join('')}
    <button class="btn-sm accent" style="margin-top:10px;" data-action="add-cat">
      <i class="ti ti-plus" aria-hidden="true"></i> Add category
    </button>
  </div>

  <div class="api-info">
    <h3>AI integration — API reference</h3>
    <p style="font-size:12px;color:var(--tx1);margin-bottom:10px;line-height:1.6;">
      Use these endpoints to brief an AI on your projects or let an AI update them.
    </p>
    <div style="font-size:11.5px;font-weight:500;color:var(--tx1);margin-bottom:4px;">Fetch full project context (JSON):</div>
    <div class="code-block">curl -H "Authorization: Bearer YOUR_TOKEN" \\
  ${esc(host)}/api/context</div>
    <div style="font-size:11.5px;font-weight:500;color:var(--tx1);margin:10px 0 4px;">Fetch narrative text brief:</div>
    <div class="code-block">curl -H "Authorization: Bearer YOUR_TOKEN" \\
  ${esc(host)}/api/context/text</div>
    <div style="font-size:11.5px;font-weight:500;color:var(--tx1);margin:10px 0 4px;">Log a session update:</div>
    <div class="code-block">curl -X POST -H "Authorization: Bearer YOUR_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"content":"Notes","source":"claude","nextAction":"Next step"}' \\
  ${esc(host)}/api/projects/PROJECT_ID/logs</div>
    <div style="font-size:11.5px;font-weight:500;color:var(--tx1);margin:10px 0 4px;">Update project fields:</div>
    <div class="code-block">curl -X PUT -H "Authorization: Bearer YOUR_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"status":"waiting","nextAction":"..."}' \\
  ${esc(host)}/api/projects/PROJECT_ID</div>
  </div>

  <button class="btn-sm" style="color:var(--red);" id="logout-btn">
    <i class="ti ti-logout" aria-hidden="true"></i> Sign out
  </button>`;

  document.getElementById('main-body').innerHTML = body;
  bindContentEvents();

  document.getElementById('cp-save-btn').addEventListener('click', async () => {
    const cur = document.getElementById('cp-current').value;
    const nw = document.getElementById('cp-new').value;
    const cf = document.getElementById('cp-confirm').value;
    const msg = document.getElementById('cp-msg');
    if (nw !== cf) { msg.style.color = 'var(--red)'; msg.textContent = 'New passwords do not match.'; return; }
    try {
      await api.post('/auth/change-password', { currentPassword: cur, newPassword: nw });
      msg.style.color = 'var(--green)'; msg.textContent = 'Password updated successfully.';
    } catch { msg.style.color = 'var(--red)'; msg.textContent = 'Incorrect current password.'; }
  });

  document.getElementById('logout-btn').addEventListener('click', logout);
}

// ── Event handling ────────────────────────────────────────────────────────────

function bindContentEvents() {
  const mb = document.getElementById('main-body');
  const mh = document.getElementById('main-header');
  mb && mb.removeEventListener('click', handleContentClick);
  mh && mh.removeEventListener('click', handleHeaderClick);
  mb && mb.addEventListener('click', handleContentClick);
  mh && mh.addEventListener('click', handleHeaderClick);
  document.getElementById('mobile-menu-btn')?.addEventListener('click', openMobileSidebar);
}

function handleHeaderClick(e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  handleAction(el.dataset.action, el.dataset.id || el.dataset.cat, el);
}

function handleContentClick(e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  handleAction(el.dataset.action, el.dataset.id || el.dataset.cat, el);
}

async function handleAction(action, id, el) {
  if (action === 'nav-dashboard') navigate('dashboard');
  else if (action === 'nav-project') navigate('project', id);
  else if (action === 'nav-category') navigate('category', id);
  else if (action === 'nav-history') navigate('history', id);
  else if (action === 'nav-all') navigate('all');
  else if (action === 'nav-settings') navigate('settings');
  else if (action === 'sort-category') { state.sortAllByPriority = false; renderAll(); }
  else if (action === 'sort-priority') { state.sortAllByPriority = true; renderAll(); }
  else if (action === 'add-project') showAddProjectModal(id || null);
  else if (action === 'edit-project') showEditProjectModal(id);
  else if (action === 'delete-project') deleteProject(id);
  else if (action === 'toggle-priority') togglePriority(id);
  else if (action === 'add-task') showAddTaskModal(id);
  else if (action === 'edit-task') showEditTaskModal(el.dataset.pid, el.dataset.tid);
  else if (action === 'delete-task') deleteTask(el.dataset.pid, el.dataset.tid);
  else if (action === 'log-session') showLogSessionModal(id);
  else if (action === 'add-tickler') showAddTicklerModal(id);
  else if (action === 'dismiss-tickler') dismissTickler(el.dataset.pid, el.dataset.tid);
  else if (action === 'add-cat') showAddCategoryModal();
  else if (action === 'delete-cat') deleteCat(id);
  else if (action === 'scroll-ticklers') document.getElementById('tickler-section')?.scrollIntoView({ behavior: 'smooth' });
}

// ── Modal system ──────────────────────────────────────────────────────────────

function showModal(title, bodyHtml, onSave) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-overlay" id="modal-overlay">
      <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-header">
          <h3>${esc(title)}</h3>
          <button class="modal-close" id="modal-close-btn" aria-label="Close"><i class="ti ti-x"></i></button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        <div class="modal-footer">
          <button class="btn-cancel" id="modal-cancel-btn">Cancel</button>
          <button class="btn-save" id="modal-save-btn">Save</button>
        </div>
      </div>
    </div>`;

  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', e => { if (e.target.id === 'modal-overlay') closeModal(); });
  document.getElementById('modal-save-btn').addEventListener('click', async () => { await onSave(); });
}

function closeModal() {
  document.getElementById('modal-root').innerHTML = '';
}

// ── Project modals ────────────────────────────────────────────────────────────

function statusOptions(selected) {
  return ['active','waiting','backburner','complete','blocked','not_started'].map(s =>
    `<option value="${s}" ${s === selected ? 'selected' : ''}>${statusLabel(s)}</option>`
  ).join('');
}

function categoryOptions(selectedCatId) {
  return state.categories.map(c =>
    `<option value="${esc(c.id)}" ${c.id === selectedCatId ? 'selected' : ''}>${esc(c.name)}</option>`
  ).join('');
}

function showAddProjectModal(defaultCatId) {
  showModal('Add project', `
    <div class="form-group"><label class="form-label">Project name</label><input class="form-input" id="pm-name" placeholder="e.g. PSY200 Session 4"></div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Category</label>
        <select class="form-select" id="pm-cat">${categoryOptions(defaultCatId)}</select>
      </div>
      <div class="form-group"><label class="form-label">Status</label>
        <select class="form-select" id="pm-status">${statusOptions('not_started')}</select>
      </div>
    </div>
    <div class="form-group"><label class="form-label">Description</label><textarea class="form-textarea" id="pm-desc" placeholder="What is this project?"></textarea></div>
    <div class="form-group"><label class="form-label">Next action</label><input class="form-input" id="pm-next" placeholder="The very next step"></div>
    <div class="form-group" style="display:flex;align-items:center;gap:8px;">
      <input type="checkbox" id="pm-priority">
      <label class="form-label" for="pm-priority" style="margin:0;cursor:pointer;">Mark as top priority</label>
    </div>`, async () => {
    const name = document.getElementById('pm-name').value.trim();
    if (!name) return;
    const proj = await api.post('/projects', {
      name,
      categoryId: document.getElementById('pm-cat').value,
      status: document.getElementById('pm-status').value,
      description: document.getElementById('pm-desc').value,
      nextAction: document.getElementById('pm-next').value,
      isPriority: document.getElementById('pm-priority').checked,
      priorityOrder: document.getElementById('pm-priority').checked ? priorityProjects().length + 1 : 999
    });
    state.projects.push(proj);
    closeModal();
    navigate('project', proj.id);
  });
  document.getElementById('pm-name').focus();
}

function showEditProjectModal(projId) {
  const p = getProj(projId);
  if (!p) return;
  const waitingStr = (p.waitingOn || []).map(w => `${w.name}: ${w.item}`).join('\n');
  showModal('Edit project', `
    <div class="form-group"><label class="form-label">Project name</label><input class="form-input" id="pm-name" value="${esc(p.name)}"></div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Category</label>
        <select class="form-select" id="pm-cat">${categoryOptions(p.categoryId)}</select>
      </div>
      <div class="form-group"><label class="form-label">Status</label>
        <select class="form-select" id="pm-status">${statusOptions(p.status)}</select>
      </div>
    </div>
    <div class="form-group"><label class="form-label">Description</label><textarea class="form-textarea" id="pm-desc">${esc(p.description)}</textarea></div>
    <div class="form-group"><label class="form-label">Next action</label><input class="form-input" id="pm-next" value="${esc(p.nextAction)}"></div>
    <div class="form-group"><label class="form-label">Waiting on <span style="font-weight:400;color:var(--tx2);">(one per line: Name: Item)</span></label>
      <textarea class="form-textarea" id="pm-waiting" style="min-height:60px;">${esc(waitingStr)}</textarea>
    </div>`, async () => {
    const waitingRaw = document.getElementById('pm-waiting').value;
    const waitingOn = waitingRaw.split('\n').filter(l => l.includes(':'))
      .map(l => { const [name, ...rest] = l.split(':'); return { name: name.trim(), item: rest.join(':').trim() }; });
    const updates = {
      name: document.getElementById('pm-name').value.trim(),
      categoryId: document.getElementById('pm-cat').value,
      status: document.getElementById('pm-status').value,
      description: document.getElementById('pm-desc').value,
      nextAction: document.getElementById('pm-next').value,
      waitingOn
    };
    const updated = await api.put(`/projects/${projId}`, updates);
    const idx = state.projects.findIndex(p => p.id === projId);
    if (idx >= 0) state.projects[idx] = { ...state.projects[idx], ...updated };
    closeModal();
    navigate('project', projId);
  });
}

async function deleteProject(projId) {
  const p = getProj(projId);
  if (!p) return;
  if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
  await api.del(`/projects/${projId}`);
  state.projects = state.projects.filter(p => p.id !== projId);
  navigate('dashboard');
}

async function togglePriority(projId) {
  const p = getProj(projId);
  if (!p) return;
  const isPriority = !p.isPriority;
  const priorityOrder = isPriority ? priorityProjects().length + 1 : 999;
  const updated = await api.put(`/projects/${projId}`, { isPriority, priorityOrder });
  const idx = state.projects.findIndex(q => q.id === projId);
  if (idx >= 0) state.projects[idx] = { ...state.projects[idx], ...updated };
  renderProject(projId);
  renderSidebar();
}


// ── Task modals ───────────────────────────────────────────────────────────────

function taskStatusOptions(selected) {
  return ['not_started','working','waiting','blocked','complete'].map(s =>
    `<option value="${s}" ${s === selected ? 'selected' : ''}>${statusLabel(s)}</option>`
  ).join('');
}

function showAddTaskModal(projId) {
  showModal('Add task', `
    <div class="form-group"><label class="form-label">Task title</label><input class="form-input" id="tm-title" placeholder="Describe the step"></div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Status</label>
        <select class="form-select" id="tm-status">${taskStatusOptions('not_started')}</select>
      </div>
      <div class="form-group"><label class="form-label">Assignee</label>
        <select class="form-select" id="tm-assignee">
          <option value="self">Jonathan (me)</option>
          <option value="other">Waiting on someone else</option>
        </select>
      </div>
    </div>
    <div class="form-group" id="tm-waiting-group" style="display:none;">
      <label class="form-label">Waiting on (name)</label>
      <input class="form-input" id="tm-waiting-name" placeholder="e.g. Luanne Barber">
    </div>
    <div class="form-group"><label class="form-label">Notes</label><textarea class="form-textarea" id="tm-notes" style="min-height:60px;" placeholder="Any additional context"></textarea></div>`,
  async () => {
    const title = document.getElementById('tm-title').value.trim();
    if (!title) return;
    const assignee = document.getElementById('tm-assignee').value;
    const task = await api.post(`/projects/${projId}/tasks`, {
      title,
      status: document.getElementById('tm-status').value,
      assignee,
      assigneeName: assignee === 'other' ? (document.getElementById('tm-waiting-name').value || 'Someone') : 'Jonathan',
      waitingOnName: assignee === 'other' ? document.getElementById('tm-waiting-name').value : null,
      notes: document.getElementById('tm-notes').value
    });
    const proj = state.projects.find(p => p.id === projId);
    if (proj) proj.tasks.push(task);
    closeModal();
    renderProject(projId);
  });

  document.getElementById('tm-title').focus();
  document.getElementById('tm-assignee').addEventListener('change', e => {
    document.getElementById('tm-waiting-group').style.display = e.target.value === 'other' ? 'block' : 'none';
    if (e.target.value === 'other') document.getElementById('tm-status').value = 'waiting';
  });
}

function showEditTaskModal(projId, taskId) {
  const proj = state.projects.find(p => p.id === projId);
  if (!proj) return;
  const t = proj.tasks.find(t => t.id === taskId);
  if (!t) return;

  showModal('Edit task', `
    <div class="form-group"><label class="form-label">Task title</label><input class="form-input" id="tm-title" value="${esc(t.title)}"></div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Status</label>
        <select class="form-select" id="tm-status">${taskStatusOptions(t.status)}</select>
      </div>
      <div class="form-group"><label class="form-label">Assignee</label>
        <select class="form-select" id="tm-assignee">
          <option value="self" ${t.assignee !== 'other' ? 'selected' : ''}>Jonathan (me)</option>
          <option value="other" ${t.assignee === 'other' ? 'selected' : ''}>Waiting on someone else</option>
        </select>
      </div>
    </div>
    <div class="form-group" id="tm-waiting-group" style="display:${t.assignee === 'other' ? 'block' : 'none'};">
      <label class="form-label">Waiting on (name)</label>
      <input class="form-input" id="tm-waiting-name" value="${esc(t.waitingOnName || '')}">
    </div>
    <div class="form-group"><label class="form-label">Notes</label><textarea class="form-textarea" id="tm-notes" style="min-height:60px;">${esc(t.notes)}</textarea></div>`,
  async () => {
    const assignee = document.getElementById('tm-assignee').value;
    const updates = {
      title: document.getElementById('tm-title').value.trim(),
      status: document.getElementById('tm-status').value,
      assignee,
      assigneeName: assignee === 'other' ? (document.getElementById('tm-waiting-name').value || 'Someone') : 'Jonathan',
      waitingOnName: assignee === 'other' ? document.getElementById('tm-waiting-name').value : null,
      notes: document.getElementById('tm-notes').value
    };
    const updated = await api.put(`/projects/${projId}/tasks/${taskId}`, updates);
    const ti = proj.tasks.findIndex(t => t.id === taskId);
    if (ti >= 0) proj.tasks[ti] = { ...proj.tasks[ti], ...updated };
    closeModal();
    renderProject(projId);
  });

  document.getElementById('tm-assignee').addEventListener('change', e => {
    document.getElementById('tm-waiting-group').style.display = e.target.value === 'other' ? 'block' : 'none';
  });
}

async function deleteTask(projId, taskId) {
  if (!confirm('Delete this task?')) return;
  await api.del(`/projects/${projId}/tasks/${taskId}`);
  const proj = state.projects.find(p => p.id === projId);
  if (proj) proj.tasks = proj.tasks.filter(t => t.id !== taskId);
  renderProject(projId);
}

// ── Session log modal ─────────────────────────────────────────────────────────

function showLogSessionModal(projId) {
  const p = getProj(projId);
  showModal('Log session', `
    <p style="font-size:12px;color:var(--tx1);margin-bottom:12px;">
      Summarize what happened in this session. This becomes the "last session" entry and is added to the project history.
    </p>
    <div class="form-group"><label class="form-label">Session notes</label>
      <textarea class="form-textarea" id="ls-content" style="min-height:120px;" placeholder="What did you work on? What was decided? What changed?"></textarea>
    </div>
    <div class="form-group"><label class="form-label">Next action (optional update)</label>
      <input class="form-input" id="ls-next" value="${esc(p ? p.nextAction : '')}" placeholder="Updated next step">
    </div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Status (optional update)</label>
        <select class="form-select" id="ls-status">
          <option value="">— no change —</option>
          ${statusOptions(p ? p.status : 'active')}
        </select>
      </div>
      <div class="form-group"><label class="form-label">Source</label>
        <select class="form-select" id="ls-source">
          <option value="manual">Manual</option>
          <option value="claude">Claude</option>
          <option value="gemini">Gemini</option>
          <option value="chatgpt">ChatGPT</option>
        </select>
      </div>
    </div>`,
  async () => {
    const content = document.getElementById('ls-content').value.trim();
    if (!content) return;
    const nextAction = document.getElementById('ls-next').value;
    const statusVal = document.getElementById('ls-status').value;
    await api.post(`/projects/${projId}/logs`, {
      content,
      source: document.getElementById('ls-source').value,
      updateLastSession: true,
      nextAction: nextAction || undefined,
      status: statusVal || undefined
    });
    const updated = await api.get(`/projects/${projId}`);
    const idx = state.projects.findIndex(p => p.id === projId);
    if (idx >= 0) state.projects[idx] = updated;
    closeModal();
    navigate('project', projId);
  });
  document.getElementById('ls-content').focus();
}

// ── Tickler modals ────────────────────────────────────────────────────────────

function showAddTicklerModal(projId) {
  const today = new Date().toISOString().split('T')[0];
  showModal('Add reminder', `
    <div class="form-group"><label class="form-label">Reminder</label>
      <input class="form-input" id="tick-desc" placeholder="e.g. Follow up with Luanne re: attendance numbers">
    </div>
    <div class="form-group"><label class="form-label">Due date</label>
      <input class="form-input" id="tick-date" type="date" value="${today}">
    </div>`,
  async () => {
    const desc = document.getElementById('tick-desc').value.trim();
    const dueDate = document.getElementById('tick-date').value;
    if (!desc || !dueDate) return;
    const tick = await api.post(`/projects/${projId}/ticklers`, { description: desc, dueDate });
    const proj = state.projects.find(p => p.id === projId);
    if (proj) { proj.ticklers = proj.ticklers || []; proj.ticklers.push(tick); }
    closeModal();
    state.ticklers = await api.get('/ticklers');
    renderProject(projId);
  });
  document.getElementById('tick-desc').focus();
}

async function dismissTickler(projId, ticklerId) {
  await api.put(`/projects/${projId}/ticklers/${ticklerId}`, { dismissed: true });
  const proj = state.projects.find(p => p.id === projId);
  if (proj) {
    const t = (proj.ticklers || []).find(t => t.id === ticklerId);
    if (t) t.dismissed = true;
  }
  state.ticklers = await api.get('/ticklers');
  renderContent();
  renderSidebar();
}

// ── Category management ───────────────────────────────────────────────────────

function showAddCategoryModal() {
  const icons = ['school','building-church','home','pencil','server','briefcase','heart','star','book','tool'];
  showModal('Add category', `
    <div class="form-group"><label class="form-label">Category name</label>
      <input class="form-input" id="cat-name" placeholder="e.g. Nonprofit Work">
    </div>
    <div class="form-group"><label class="form-label">Icon</label>
      <select class="form-select" id="cat-icon">
        ${icons.map(i => `<option value="${i}">${i}</option>`).join('')}
      </select>
    </div>`,
  async () => {
    const name = document.getElementById('cat-name').value.trim();
    if (!name) return;
    const cat = await api.post('/categories', { name, icon: document.getElementById('cat-icon').value });
    state.categories.push(cat);
    closeModal();
    renderSettings();
    renderSidebar();
  });
}

async function deleteCat(catId) {
  const cat = getCat(catId);
  const count = state.projects.filter(p => p.categoryId === catId).length;
  if (!confirm(`Delete category "${cat.name}"? It has ${count} project(s). Projects will remain but become uncategorized.`)) return;
  await api.del(`/categories/${catId}`);
  state.categories = state.categories.filter(c => c.id !== catId);
  renderSettings();
  renderSidebar();
}

// ── Auth ──────────────────────────────────────────────────────────────────────

function logout() {
  localStorage.removeItem('hpt_token');
  localStorage.removeItem('hpt_name');
  state.token = null;
  state.userName = null;
  state.categories = [];
  state.projects = [];
  state.ticklers = [];
  renderLogin();
}

// ── Init ──────────────────────────────────────────────────────────────────────

async function init() {
  if (!state.token) { renderLogin(); return; }
  try {
    await loadData();
    renderApp();
  } catch (err) {
    if (err.message && err.message.includes('401')) {
      logout();
    } else {
      renderLogin('Could not load project data. Please try again.');
    }
  }
}

init();

