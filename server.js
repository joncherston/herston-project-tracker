'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
const DATA_FILE = path.join(__dirname, 'data', 'data.json');
const SEED_FILE = path.join(__dirname, 'data', 'data.seed.json');
const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production-herston2026';
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── First-run: copy seed data if data.json doesn't exist ─────────────────────
if (!fs.existsSync(DATA_FILE) && fs.existsSync(SEED_FILE)) {
  fs.copyFileSync(SEED_FILE, DATA_FILE);
  console.log('First run: initialized data.json from seed.');
}

function readData() { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
function writeData(data) {
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}
function now() { return new Date().toISOString(); }
function uid(prefix) { return prefix + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7); }

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { res.status(401).json({ error: 'Invalid or expired token' }); }
}

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
  const data = readData();
  const user = data.users.find(u => u.username === username);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, username: user.username, name: user.name }, JWT_SECRET, { expiresIn: '30d' });
  res.json({ token, name: user.name });
});

app.post('/api/auth/change-password', auth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both passwords required' });
  const data = readData();
  const idx = data.users.findIndex(u => u.id === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });
  const valid = await bcrypt.compare(currentPassword, data.users[idx].passwordHash);
  if (!valid) return res.status(401).json({ error: 'Current password incorrect' });
  data.users[idx].passwordHash = await bcrypt.hash(newPassword, 10);
  writeData(data); res.json({ ok: true });
});

app.get('/api/categories', auth, (req, res) => {
  const data = readData();
  res.json(data.categories.sort((a, b) => a.order - b.order));
});
app.post('/api/categories', auth, (req, res) => {
  const data = readData();
  const cat = { id: uid('cat'), name: req.body.name, icon: req.body.icon || 'folder', order: data.categories.length + 1 };
  data.categories.push(cat); writeData(data); res.json(cat);
});
app.put('/api/categories/:id', auth, (req, res) => {
  const data = readData();
  const idx = data.categories.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Category not found' });
  data.categories[idx] = { ...data.categories[idx], ...req.body, id: req.params.id };
  writeData(data); res.json(data.categories[idx]);
});
app.delete('/api/categories/:id', auth, (req, res) => {
  const data = readData();
  data.categories = data.categories.filter(c => c.id !== req.params.id);
  writeData(data); res.json({ ok: true });
});

app.get('/api/projects', auth, (req, res) => {
  const data = readData();
  const catId = req.query.categoryId;
  res.json(catId ? data.projects.filter(p => p.categoryId === catId) : data.projects);
});
app.get('/api/projects/:id', auth, (req, res) => {
  const data = readData();
  const project = data.projects.find(p => p.id === req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  res.json(project);
});
app.post('/api/projects', auth, (req, res) => {
  const data = readData();
  const project = {
    id: uid('proj'), categoryId: req.body.categoryId, name: req.body.name,
    description: req.body.description || '', status: req.body.status || 'not_started',
    isPriority: req.body.isPriority || false, priorityOrder: req.body.priorityOrder || 999,
    nextAction: req.body.nextAction || '', blockedReason: req.body.blockedReason || null,
    waitingOn: req.body.waitingOn || [], lastSession: req.body.lastSession || '',
    createdAt: now(), updatedAt: now(), tasks: [], logs: [], ticklers: []
  };
  data.projects.push(project); writeData(data); res.json(project);
});
app.put('/api/projects/:id', auth, (req, res) => {
  const data = readData();
  const idx = data.projects.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Project not found' });
  const { tasks, logs, ticklers, id, createdAt, ...updates } = req.body;
  data.projects[idx] = { ...data.projects[idx], ...updates, updatedAt: now() };
  writeData(data); res.json(data.projects[idx]);
});
app.delete('/api/projects/:id', auth, (req, res) => {
  const data = readData();
  data.projects = data.projects.filter(p => p.id !== req.params.id);
  writeData(data); res.json({ ok: true });
});

app.post('/api/projects/:id/tasks', auth, (req, res) => {
  const data = readData();
  const proj = data.projects.find(p => p.id === req.params.id);
  if (!proj) return res.status(404).json({ error: 'Project not found' });
  const task = { id: uid('task'), title: req.body.title, status: req.body.status || 'not_started',
    assignee: req.body.assignee || 'self', assigneeName: req.body.assigneeName || 'Jonathan',
    waitingOnName: req.body.waitingOnName || null, notes: req.body.notes || '', order: proj.tasks.length };
  proj.tasks.push(task); proj.updatedAt = now(); writeData(data); res.json(task);
});
app.put('/api/projects/:id/tasks/:taskId', auth, (req, res) => {
  const data = readData();
  const proj = data.projects.find(p => p.id === req.params.id);
  if (!proj) return res.status(404).json({ error: 'Project not found' });
  const idx = proj.tasks.findIndex(t => t.id === req.params.taskId);
  if (idx === -1) return res.status(404).json({ error: 'Task not found' });
  proj.tasks[idx] = { ...proj.tasks[idx], ...req.body, id: req.params.taskId };
  proj.updatedAt = now(); writeData(data); res.json(proj.tasks[idx]);
});
app.delete('/api/projects/:id/tasks/:taskId', auth, (req, res) => {
  const data = readData();
  const proj = data.projects.find(p => p.id === req.params.id);
  if (!proj) return res.status(404).json({ error: 'Project not found' });
  proj.tasks = proj.tasks.filter(t => t.id !== req.params.taskId);
  proj.tasks.forEach((t, i) => t.order = i); proj.updatedAt = now();
  writeData(data); res.json({ ok: true });
});
app.put('/api/projects/:id/task-order', auth, (req, res) => {
  const data = readData();
  const proj = data.projects.find(p => p.id === req.params.id);
  if (!proj) return res.status(404).json({ error: 'Project not found' });
  const map = {}; (req.body.order || []).forEach((id, i) => { map[id] = i; });
  proj.tasks.sort((a, b) => (map[a.id] ?? 999) - (map[b.id] ?? 999));
  proj.tasks.forEach((t, i) => { t.order = i; }); proj.updatedAt = now();
  writeData(data); res.json({ ok: true });
});

app.get('/api/projects/:id/logs', auth, (req, res) => {
  const data = readData();
  const proj = data.projects.find(p => p.id === req.params.id);
  if (!proj) return res.status(404).json({ error: 'Project not found' });
  res.json(proj.logs || []);
});
app.post('/api/projects/:id/logs', auth, (req, res) => {
  const data = readData();
  const proj = data.projects.find(p => p.id === req.params.id);
  if (!proj) return res.status(404).json({ error: 'Project not found' });
  const entry = { id: uid('log'), date: now(), source: req.body.source || 'manual', content: req.body.content };
  proj.logs = proj.logs || []; proj.logs.unshift(entry);
  if (req.body.updateLastSession !== false) proj.lastSession = req.body.content;
  if (req.body.nextAction) proj.nextAction = req.body.nextAction;
  if (req.body.status) proj.status = req.body.status;
  proj.updatedAt = now(); writeData(data); res.json(entry);
});

app.get('/api/ticklers', auth, (req, res) => {
  const data = readData();
  const today = new Date().toISOString().split('T')[0];
  const active = [];
  data.projects.forEach(proj => {
    (proj.ticklers || []).forEach(t => {
      if (!t.dismissed && t.dueDate <= today) active.push({ ...t, projectId: proj.id, projectName: proj.name });
    });
  });
  res.json(active);
});
app.post('/api/projects/:id/ticklers', auth, (req, res) => {
  const data = readData();
  const proj = data.projects.find(p => p.id === req.params.id);
  if (!proj) return res.status(404).json({ error: 'Project not found' });
  const tickler = { id: uid('tick'), description: req.body.description, dueDate: req.body.dueDate, dismissed: false };
  proj.ticklers = proj.ticklers || []; proj.ticklers.push(tickler);
  writeData(data); res.json(tickler);
});
app.put('/api/projects/:id/ticklers/:ticklerId', auth, (req, res) => {
  const data = readData();
  const proj = data.projects.find(p => p.id === req.params.id);
  if (!proj) return res.status(404).json({ error: 'Project not found' });
  const idx = (proj.ticklers || []).findIndex(t => t.id === req.params.ticklerId);
  if (idx === -1) return res.status(404).json({ error: 'Tickler not found' });
  proj.ticklers[idx] = { ...proj.ticklers[idx], ...req.body };
  writeData(data); res.json(proj.ticklers[idx]);
});

app.get('/api/context', auth, (req, res) => {
  const data = readData();
  const cats = data.categories.sort((a, b) => a.order - b.order);
  const catMap = {}; cats.forEach(c => { catMap[c.id] = c.name; });
  const projects = data.projects.map(p => ({
    id: p.id, name: p.name, category: catMap[p.categoryId] || 'Uncategorized',
    status: p.status, isPriority: p.isPriority, priorityOrder: p.priorityOrder,
    description: p.description, nextAction: p.nextAction, blockedReason: p.blockedReason,
    waitingOn: p.waitingOn, lastSession: p.lastSession, updatedAt: p.updatedAt,
    tasks: (p.tasks || []).map(t => ({ id: t.id, title: t.title, status: t.status,
      assignee: t.assigneeName, waitingOn: t.waitingOnName, notes: t.notes }))
  }));
  res.json({
    asOf: new Date().toISOString(),
    summary: { totalProjects: projects.length,
      activeProjects: projects.filter(p => p.status === 'active').length,
      waitingProjects: projects.filter(p => p.status === 'waiting').length,
      priorityCount: projects.filter(p => p.isPriority).length },
    priorities: projects.filter(p => p.isPriority).sort((a, b) => a.priorityOrder - b.priorityOrder),
    byCategory: cats.map(cat => ({ category: cat.name, projects: projects.filter(p => p.category === cat.name) }))
  });
});

app.get('/api/context/text', auth, (req, res) => {
  const data = readData();
  const cats = data.categories.sort((a, b) => a.order - b.order);
  const catMap = {}; cats.forEach(c => { catMap[c.id] = c.name; });
  let out = `HERSTON PROJECT TRACKER — Context Brief\nGenerated: ${new Date().toLocaleString()}\n\n`;
  const priorities = data.projects.filter(p => p.isPriority).sort((a, b) => a.priorityOrder - b.priorityOrder);
  out += `=== TOP PRIORITIES ===\n`;
  priorities.forEach(p => {
    out += `\n▶ ${p.name} [${p.status.toUpperCase()}]\n  Next: ${p.nextAction || 'Not defined'}\n`;
    if (p.waitingOn && p.waitingOn.length) out += `  Waiting on: ${p.waitingOn.map(w => `${w.name} (${w.item})`).join(', ')}\n`;
    if (p.lastSession) out += `  Last session: ${p.lastSession}\n`;
  });
  out += `\n\n=== ALL PROJECTS BY CATEGORY ===\n`;
  cats.forEach(cat => {
    const catProjects = data.projects.filter(p => p.categoryId === cat.id);
    if (!catProjects.length) return;
    out += `\n── ${cat.name} ──\n`;
    catProjects.forEach(p => {
      out += `  • ${p.name} [${p.status}]${p.nextAction ? ` → ${p.nextAction}` : ''}\n`;
      if (p.tasks && p.tasks.length) {
        p.tasks.filter(t => t.status !== 'complete').forEach(t => {
          out += `      - [${t.status}] ${t.title}${t.waitingOnName ? ` (waiting: ${t.waitingOnName})` : ''}\n`;
        });
      }
    });
  });
  res.type('text/plain').send(out);
});

app.get('*', (req, res) => { res.sendFile(path.join(__dirname, 'public', 'index.html')); });

app.listen(PORT, () => { console.log(`Herston Project Tracker running on http://localhost:${PORT}`); });

