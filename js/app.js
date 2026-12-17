// STATE
const ACTIVE_PROJECT_KEY = 'transpark_active_project_v1';
const NAV_OPEN_KEY = 'transpark_nav_open_v1';
const COMPASS_VISIBLE_KEY = 'transpark_compass_visible_v1';
const PERMANENT_APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwQ3wIFYeNJA8LxXNYl1_QJ2zFNt0ZwTUdm8DbzQtNI7uD8DcgfuvbEj05syyZgXAk-Vw/exec';
const IS_ADMIN_ROUTE = window.DASHBOARD_MODE === 'admin' || /\/admintranspark(\/|$)/i.test(window.location.pathname);
const ADMIN_AUTH_KEY = 'transpark_admin_auth_v1';
const ADMIN_ID = 'admin';
const ADMIN_PW = 'transpark';

let isInitialized = false;

let currentProjectId = 'lampung';
let isNavOpen = true;
let isCompassVisible = true;
let compassDeg = 0;
let units = [];
let selectedUnitId = '11A';
let activeStatusFilter = 'ALL';
let hiddenStatuses = new Set();
let searchQuery = '';
let logs = [];

// Pan & Zoom State
let scale = 1, translateX = 0, translateY = 0;
let isPanning = false, startPanX = 0, startPanY = 0;

function getProject() {
  return PROJECTS[currentProjectId] || PROJECTS.lampung;
}

function getProjectStatuses() {
  const proj = getProject();
  return proj.statuses || Object.keys(STATUS_CONFIG);
}

function isAdminAuthenticated() {
  return sessionStorage.getItem(ADMIN_AUTH_KEY) === '1';
}

function isAdminActive() {
  return IS_ADMIN_ROUTE && isAdminAuthenticated();
}

function applyRoleUI() {
  const adminActive = isAdminActive();
  document.querySelectorAll('.admin-only').forEach(el => {
    if (adminActive) el.classList.remove('hidden');
    else el.classList.add('hidden');
  });
  document.querySelectorAll('.viewer-only').forEach(el => {
    if (adminActive) el.classList.add('hidden');
    else el.classList.remove('hidden');
  });

  const subtitleEl = document.getElementById('stockTableSubtitle');
  if (subtitleEl) {
    subtitleEl.textContent = adminActive
      ? 'Click any row to highlight & edit on the masterplan map'
      : 'Click any row to highlight on the masterplan map';
  }
}

function showAdminLoginOverlay() {
  const overlay = document.getElementById('adminLoginOverlay');
  if (overlay) overlay.classList.remove('hidden');
  const idInput = document.getElementById('adminLoginId');
  if (idInput) setTimeout(() => idInput.focus(), 50);
}

function hideAdminLoginOverlay() {
  const overlay = document.getElementById('adminLoginOverlay');
  if (overlay) overlay.classList.add('hidden');
}

function handleAdminLogin(e) {
  e.preventDefault();
  const idVal = document.getElementById('adminLoginId').value.trim();
  const pwVal = document.getElementById('adminLoginPw').value;
  const errEl = document.getElementById('adminLoginError');

  if (idVal === ADMIN_ID && pwVal === ADMIN_PW) {
    sessionStorage.setItem(ADMIN_AUTH_KEY, '1');
    if (errEl) errEl.classList.add('hidden');
    hideAdminLoginOverlay();
    startDashboard();
  } else {
    if (errEl) errEl.classList.remove('hidden');
  }
}

function logoutAdmin() {
  sessionStorage.removeItem(ADMIN_AUTH_KEY);
  applyRoleUI();
  const pwEl = document.getElementById('adminLoginPw');
  if (pwEl) pwEl.value = '';
  showAdminLoginOverlay();
}

function startDashboard() {
  applyRoleUI();

  const savedNav = localStorage.getItem(NAV_OPEN_KEY);
  isNavOpen = savedNav === null ? true : savedNav === 'true';
  applyNavVisibility();

  const savedCompassVis = localStorage.getItem(COMPASS_VISIBLE_KEY);
  isCompassVisible = savedCompassVis === null ? true : savedCompassVis === 'true';

  const savedProj = localStorage.getItem(ACTIVE_PROJECT_KEY);
  currentProjectId = (savedProj && PROJECTS[savedProj]) ? savedProj : 'lampung';

  loadProject(currentProjectId);
  if (!isInitialized) {
    setupPanZoom();
    isInitialized = true;
  }
}

function init() {
  if (IS_ADMIN_ROUTE && !isAdminAuthenticated()) {
    applyRoleUI();
    showAdminLoginOverlay();
    return;
  }
  hideAdminLoginOverlay();
  startDashboard();
}

function loadProject(projectId) {
  currentProjectId = PROJECTS[projectId] ? projectId : 'lampung';
  localStorage.setItem(ACTIVE_PROJECT_KEY, currentProjectId);
  const proj = getProject();

  const saved = localStorage.getItem(proj.storageKey);
  units = saved ? JSON.parse(saved) : proj.buildUnits();
  const savedLogs = localStorage.getItem(proj.logKey);
  logs = savedLogs ? JSON.parse(savedLogs) : [
    { text: `Loaded ${proj.name} masterplan (${units.length} units)`, time: 'Just now' }
  ];

  activeStatusFilter = 'ALL';
  hiddenStatuses.clear();
  searchQuery = '';
  const searchEl = document.getElementById('globalSearch');
  if (searchEl) searchEl.value = '';
  const filterPill = document.getElementById('activeFilterPill');
  if (filterPill) {
    filterPill.classList.add('hidden');
    filterPill.classList.remove('inline-flex');
  }

  // Update Header & Sheet Link
  document.title = `${proj.name} — Masterplan Stock Dashboard`;
  document.getElementById('headerLogo').src = proj.logo;
  document.getElementById('headerLogo').alt = proj.name;
  document.getElementById('dashboardTitle').textContent = `${proj.name.toUpperCase()} — MASTERPLAN STOCK DASHBOARD`;

  const sheetLink = document.getElementById('openSheetLink');
  if (proj.sheetUrl && isAdminActive()) {
    sheetLink.href = proj.sheetUrl;
    sheetLink.classList.remove('hidden');
    sheetLink.classList.add('inline-flex');
  } else {
    sheetLink.classList.add('hidden');
    sheetLink.classList.remove('inline-flex');
  }

  // Update Sync Config Inputs
  const syncCfg = JSON.parse(localStorage.getItem(proj.syncKey) || '{}');
  document.getElementById('csvUrlInput').value = syncCfg.csvUrl || '';
  document.getElementById('appsScriptUrlInput').value = PERMANENT_APPS_SCRIPT_URL;
  document.getElementById('syncStatusText').textContent = isAdminActive()
    ? 'Two-Way Apps Script Linked'
    : 'View Only • Live Stock';

  // Update Map SVG & Layers
  const svg = document.getElementById('masterplanSvg');
  svg.setAttribute('viewBox', proj.viewBox);
  document.getElementById('mapViewport').style.aspectRatio = `${proj.width} / ${proj.height}`;

  const baseImgEl = document.getElementById('baseMapImage');
  baseImgEl.setAttribute('href', proj.baseImage);
  baseImgEl.setAttribute('width', proj.width);
  baseImgEl.setAttribute('height', proj.height);

  const topImgEl = document.getElementById('topMapImage');
  if (proj.topImage) {
    topImgEl.setAttribute('href', proj.topImage.href);
    topImgEl.setAttribute('x', proj.topImage.x);
    topImgEl.setAttribute('y', proj.topImage.y);
    topImgEl.setAttribute('width', proj.topImage.width);
    topImgEl.setAttribute('height', proj.topImage.height);
    topImgEl.removeAttribute('display');
  } else {
    topImgEl.setAttribute('display', 'none');
  }

  document.getElementById('stockTableTitle').textContent = `Complete Masterplan Stock Table (${units.length} Units)`;

  const savedDeg = localStorage.getItem(`transpark_compass_deg_v2_${proj.id}`);
  compassDeg = savedDeg !== null ? Number(savedDeg) : (proj.compassDeg || 0);
  renderCompass();

  resetZoom();
  populateUnitDropdown();
  populateStatusDropdown();
  renderMapLegendStrip();
  renderProjectNav();
  renderAll();
  selectUnit(units.some(u => u.id === proj.defaultUnitId) ? proj.defaultUnitId : units[0].id);
  syncFromAppsScript(true);
}

function populateStatusDropdown() {
  const sel = document.getElementById('editStatusSelect');
  if (!sel) return;
  sel.innerHTML = getProjectStatuses().map(status => {
    const cfg = STATUS_CONFIG[status];
    return `<option value="${status}">${cfg ? cfg.optionLabel : status}</option>`;
  }).join('');
}

function renderMapLegendStrip() {
  const el = document.getElementById('mapLegendItems');
  if (!el) return;
  el.innerHTML = getProjectStatuses().map(status => {
    const cfg = STATUS_CONFIG[status];
    return `<span class="inline-flex items-center gap-1.5 font-semibold text-slate-700"><span class="w-3 h-3 rounded-xs inline-block" style="background:${cfg.color}"></span>${cfg.label}</span>`;
  }).join('');
}

function switchProject(projectId) {
  if (projectId === currentProjectId) return;
  loadProject(projectId);
}

function toggleProjectNav() {
  isNavOpen = !isNavOpen;
  localStorage.setItem(NAV_OPEN_KEY, String(isNavOpen));
  applyNavVisibility();
}

function applyNavVisibility() {
  const pane = document.getElementById('projectNavPane');
  if (!pane) return;
  if (isNavOpen) {
    pane.classList.remove('hidden');
  } else {
    pane.classList.add('hidden');
  }
}

function renderProjectNav() {
  const container = document.getElementById('projectNavList');
  if (!container) return;

  container.innerHTML = Object.values(PROJECTS).map(proj => {
    const isActive = proj.id === currentProjectId;
    const saved = localStorage.getItem(proj.storageKey);
    const projUnits = saved ? JSON.parse(saved) : proj.buildUnits();
    const availCount = projUnits.filter(u => u.status === 'AVAILABLE').length;

    return `
      <button onclick="switchProject('${proj.id}')" class="w-full text-left p-2.5 rounded-xl border transition cursor-pointer flex items-center gap-3 ${isActive ? 'bg-blue-50/80 border-blue-500 ring-1 ring-blue-500/30 shadow-2xs' : 'bg-white border-slate-200 hover:bg-slate-50'}">
        <div class="w-12 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-1 shrink-0 overflow-hidden">
          <img src="${proj.logo}" alt="${proj.name}" class="max-w-full max-h-full object-contain" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-xs font-extrabold ${isActive ? 'text-blue-900' : 'text-slate-800'} truncate">${proj.shortName}</div>
          <div class="flex items-center gap-1.5 mt-0.5 text-[10px] font-semibold">
            <span class="text-slate-500">${projUnits.length} Units</span>
            <span class="text-slate-300">•</span>
            <span class="text-sky-600">${availCount} Avail</span>
          </div>
        </div>
      </button>
    `;
  }).join('');
}

function saveState() {
  const proj = getProject();
  localStorage.setItem(proj.storageKey, JSON.stringify(units));
  localStorage.setItem(proj.logKey, JSON.stringify(logs.slice(0, 30)));
  renderProjectNav();
}

function addLog(text) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  logs.unshift({ text, time: timeStr });
  saveState();
  renderLogs();
}

function renderAll() {
  renderKPIs();
  renderMapUnits();
  renderLegendToggles();
  renderTable();
  renderLogs();
}

function renderKPIs() {
  const total = units.length;
  const projectStatuses = getProjectStatuses();
  const counts = {};
  projectStatuses.forEach(s => { counts[s] = 0; });
  units.forEach(u => {
    if (counts[u.status] !== undefined) counts[u.status]++;
  });

  const container = document.getElementById('kpiGrid');
  container.innerHTML = projectStatuses.map(status => {
    const cfg = STATUS_CONFIG[status];
    const count = counts[status] || 0;
    const pct = total ? ((count / total) * 100).toFixed(1) : '0.0';
    const isActive = activeStatusFilter === status;
    return `
      <button onclick="setStatusFilter('${status}')" class="kpi-card text-left bg-white rounded-xl border ${isActive ? 'border-blue-600 ring-2 ring-blue-500/30' : 'border-slate-200'} p-3 shadow-2xs cursor-pointer">
        <div class="flex items-center justify-between gap-1">
          <span class="text-[10px] font-bold tracking-wide text-slate-500 truncate">${cfg.label}</span>
          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${cfg.color}"></span>
        </div>
        <div class="mt-1.5 flex items-baseline justify-between gap-1">
          <span class="text-xl font-extrabold" style="color:${cfg.color}">${count} <span class="text-xs font-semibold text-slate-500">Units</span></span>
          <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${cfg.kpiBg}">${pct}%</span>
        </div>
      </button>
    `;
  }).join('') + `
    <button onclick="setStatusFilter('ALL')" class="kpi-card text-left bg-slate-900 text-white rounded-xl border border-slate-800 p-3 shadow-2xs cursor-pointer">
      <div class="text-[10px] font-bold tracking-wide text-slate-400">TOTAL MASTERPLAN</div>
      <div class="mt-1.5 flex items-baseline justify-between">
        <span class="text-xl font-extrabold">${total} <span class="text-xs font-semibold text-slate-300">Units</span></span>
        <span class="text-[10px] font-semibold text-emerald-400">100%</span>
      </div>
    </button>
  `;
}

function renderMapUnits() {
  const layer = document.getElementById('unitsLayer');
  const svgNS = 'http://www.w3.org/2000/svg';
  layer.innerHTML = '';

  units.forEach(u => {
    const cfg = STATUS_CONFIG[u.status] || STATUS_CONFIG['AVAILABLE'];
    const isHidden = hiddenStatuses.has(u.status);
    const matchesFilter = activeStatusFilter === 'ALL' || u.status === activeStatusFilter;
    const matchesSearch = !searchQuery || u.id.toLowerCase().includes(searchQuery) || (u.tenant && u.tenant.toLowerCase().includes(searchQuery));
    const dimmed = !matchesFilter || !matchesSearch;

    const g = document.createElementNS(svgNS, 'g');
    if (isHidden) g.setAttribute('display', 'none');

    const shape = document.createElementNS(svgNS, u.points ? 'polygon' : 'rect');
    if (u.points) {
      shape.setAttribute('points', u.points);
    } else {
      shape.setAttribute('x', u.x);
      shape.setAttribute('y', u.y);
      shape.setAttribute('width', u.w);
      shape.setAttribute('height', u.h);
      shape.setAttribute('rx', '1');
    }
    shape.setAttribute('fill', cfg.color);
    shape.setAttribute('stroke', '#1e293b');
    shape.setAttribute('stroke-width', u.id === selectedUnitId ? '2' : '0.6');
    shape.classList.add('unit-rect');
    if (u.id === selectedUnitId) shape.classList.add('unit-selected');
    if (dimmed) shape.classList.add('unit-dimmed');

    shape.addEventListener('click', (e) => {
      e.stopPropagation();
      selectUnit(u.id, true);
    });
    shape.addEventListener('mouseenter', (e) => showTooltip(e, u));
    shape.addEventListener('mousemove', (e) => moveTooltip(e));
    shape.addEventListener('mouseleave', hideTooltip);

    g.appendChild(shape);

    if (u.id === 'EVENT SPACE') {
      const t1 = document.createElementNS(svgNS, 'text');
      t1.setAttribute('x', u.x + u.w / 2);
      t1.setAttribute('y', u.y + u.h / 2 - 10);
      t1.setAttribute('font-size', '15');
      t1.classList.add('unit-label');
      if (dimmed) t1.classList.add('unit-dimmed');
      t1.textContent = 'EVENT';

      const t2 = document.createElementNS(svgNS, 'text');
      t2.setAttribute('x', u.x + u.w / 2);
      t2.setAttribute('y', u.y + u.h / 2 + 10);
      t2.setAttribute('font-size', '15');
      t2.classList.add('unit-label');
      if (dimmed) t2.classList.add('unit-dimmed');
      t2.textContent = 'SPACE';

      g.appendChild(t1);
      g.appendChild(t2);
    } else {
      const text = document.createElementNS(svgNS, 'text');
      text.setAttribute('x', u.x + u.w / 2);
      text.setAttribute('y', u.y + u.h / 2);
      text.setAttribute('font-size', u.fontSize || 7.5);
      text.classList.add('unit-label');
      if (dimmed) text.classList.add('unit-dimmed');
      text.textContent = u.id;
      g.appendChild(text);
    }

    layer.appendChild(g);
  });
}

function renderLegendToggles() {
  const container = document.getElementById('legendToggleList');
  container.innerHTML = getProjectStatuses().map(status => {
    const cfg = STATUS_CONFIG[status];
    const count = units.filter(u => u.status === status).length;
    const checked = !hiddenStatuses.has(status);
    return `
      <label class="flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200">
        <span class="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <span class="w-3 h-3 rounded-xs shrink-0" style="background:${cfg.color}"></span>
          ${cfg.label}
        </span>
        <span class="flex items-center gap-2">
          <span class="text-xs font-bold text-slate-500">${count}</span>
          <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleStatusVisibility('${status}')" class="rounded accent-blue-600 cursor-pointer" />
        </span>
      </label>
    `;
  }).join('');
}

function renderTable() {
  const tbody = document.getElementById('stockTableBody');
  const filtered = units.filter(u => {
    const matchesFilter = activeStatusFilter === 'ALL' || u.status === activeStatusFilter;
    const matchesSearch = !searchQuery || u.id.toLowerCase().includes(searchQuery) || (u.tenant && u.tenant.toLowerCase().includes(searchQuery)) || u.zone.toLowerCase().includes(searchQuery);
    return matchesFilter && matchesSearch;
  });

  tbody.innerHTML = filtered.map(u => {
    const cfg = STATUS_CONFIG[u.status] || STATUS_CONFIG['AVAILABLE'];
    const isSelected = u.id === selectedUnitId;
    return `
      <tr onclick="selectUnit('${u.id}', true)" class="hover:bg-blue-50/50 cursor-pointer ${isSelected ? 'bg-blue-50/80' : ''}">
        <td class="py-2 px-4 font-extrabold text-slate-900">${u.id}</td>
        <td class="py-2 px-4 text-slate-600">${u.zone}</td>
        <td class="py-2 px-4">
          <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold border ${cfg.badgeBg}">
            <span class="w-1.5 h-1.5 rounded-full" style="background:${cfg.color}"></span>
            ${u.status}
          </span>
        </td>
        <td class="py-2 px-4 font-medium text-slate-800">${u.tenant || '<span class="text-slate-400 italic">—</span>'}</td>
        <td class="py-2 px-4 text-slate-500">${u.notes || '—'}</td>
        ${isAdminActive() ? `<td class="py-2 px-4 text-right"><button class="text-blue-600 font-semibold hover:underline">Edit</button></td>` : ''}
      </tr>
    `;
  }).join('');
}

function renderLogs() {
  const ul = document.getElementById('activityLog');
  ul.innerHTML = logs.map(l => `
    <li class="flex items-start justify-between gap-2 border-b border-slate-100 pb-1.5 last:border-none">
      <span class="text-slate-700">${l.text}</span>
      <span class="text-[10px] text-slate-400 whitespace-nowrap">${l.time}</span>
    </li>
  `).join('');
}

function populateUnitDropdown() {
  const sel = document.getElementById('editUnitSelect');
  sel.innerHTML = units.map(u => `<option value="${u.id}">Unit ${u.id} (${u.zone})</option>`).join('');
}

function deselectUnit() {
  selectedUnitId = null;

  const eBadge = document.getElementById('editorUnitBadge');
  if (eBadge) eBadge.textContent = 'No Unit';
  const eSel = document.getElementById('editUnitSelect');
  if (eSel) eSel.value = '';
  const eTenant = document.getElementById('editTenantInput');
  if (eTenant) eTenant.value = '';
  const eZone = document.getElementById('editZoneInput');
  if (eZone) eZone.value = '';
  const eNotes = document.getElementById('editNotesInput');
  if (eNotes) eNotes.value = '';

  const dEditorBtn = document.getElementById('deselectEditorBtn');
  if (dEditorBtn) dEditorBtn.classList.add('hidden');
  const dViewerBtn = document.getElementById('deselectViewerBtn');
  if (dViewerBtn) dViewerBtn.classList.add('hidden');

  const vBadge = document.getElementById('viewerUnitBadge');
  if (vBadge) vBadge.textContent = 'No Unit';
  const vStatus = document.getElementById('viewerStatusBadge');
  if (vStatus) {
    vStatus.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border bg-slate-100 text-slate-500 border-slate-200';
    vStatus.textContent = '—';
  }
  const vZone = document.getElementById('viewerZoneText');
  if (vZone) vZone.textContent = 'Select a unit on the map or table';
  const vTenant = document.getElementById('viewerTenantText');
  if (vTenant) vTenant.textContent = '—';
  const vNotes = document.getElementById('viewerNotesText');
  if (vNotes) vNotes.textContent = '—';

  renderMapUnits();
  renderTable();
}

function selectUnit(id, toggleIfSame = false) {
  if (toggleIfSame && selectedUnitId === id) {
    deselectUnit();
    return;
  }
  const u = units.find(item => item.id === id);
  if (!u) return;
  selectedUnitId = id;
  const label = id === 'EVENT SPACE' ? 'EVENT SPACE' : `Unit ${id}`;

  const dEditorBtn = document.getElementById('deselectEditorBtn');
  if (dEditorBtn) dEditorBtn.classList.remove('hidden');
  const dViewerBtn = document.getElementById('deselectViewerBtn');
  if (dViewerBtn) dViewerBtn.classList.remove('hidden');

  document.getElementById('editorUnitBadge').textContent = label;
  document.getElementById('editUnitSelect').value = id;
  document.getElementById('editStatusSelect').value = u.status;
  document.getElementById('editTenantInput').value = u.tenant || '';
  document.getElementById('editZoneInput').value = u.zone || '';
  document.getElementById('editNotesInput').value = u.notes || '';

  // Populate read-only Viewer details card
  const cfg = STATUS_CONFIG[u.status] || STATUS_CONFIG['AVAILABLE'];
  const vBadge = document.getElementById('viewerUnitBadge');
  if (vBadge) vBadge.textContent = label;
  const vStatus = document.getElementById('viewerStatusBadge');
  if (vStatus) {
    vStatus.className = `inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${cfg.badgeBg}`;
    vStatus.innerHTML = `<span class="w-1.5 h-1.5 rounded-full" style="background:${cfg.color}"></span>${u.status}`;
  }
  const vZone = document.getElementById('viewerZoneText');
  if (vZone) vZone.textContent = u.zone || '—';
  const vTenant = document.getElementById('viewerTenantText');
  if (vTenant) vTenant.textContent = u.tenant || '—';
  const vNotes = document.getElementById('viewerNotesText');
  if (vNotes) vNotes.textContent = u.notes || '—';

  renderMapUnits();
  renderTable();
}

async function saveUnitEdit(e) {
  e.preventDefault();
  if (!isAdminActive()) return;
  const id = document.getElementById('editUnitSelect').value;
  const u = units.find(item => item.id === id);
  if (!u) return;

  u.status = document.getElementById('editStatusSelect').value;
  u.tenant = document.getElementById('editTenantInput').value.trim();
  u.notes = document.getElementById('editNotesInput').value.trim();

  saveState();
  renderAll();
  addLog(`Unit <b>${u.id}</b> set to <b>${u.status}</b>${u.tenant ? ` (${u.tenant})` : ''}`);

  // Push to permanent Google Apps Script Web App URL
  const proj = getProject();
  try {
    document.getElementById('syncStatusText').textContent = 'Syncing to Sheet...';
    await fetch(PERMANENT_APPS_SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        id: u.id,
        zone: u.zone,
        status: u.status,
        tenant: u.tenant,
        notes: u.notes,
        sheetName: proj.sheetName
      })
    });
    document.getElementById('syncStatusText').textContent = 'Synced to Google Sheet';
  } catch (err) {
    document.getElementById('syncStatusText').textContent = 'Saved Locally (Offline)';
  }
}

function updateOverlayOpacity(val) {
  document.getElementById('unitsLayer').setAttribute('opacity', val);
  document.getElementById('opacityValue').textContent = `${Math.round(val * 100)}%`;
}

function setStatusFilter(status) {
  activeStatusFilter = (activeStatusFilter === status && status !== 'ALL') ? 'ALL' : status;
  const pill = document.getElementById('activeFilterPill');
  if (activeStatusFilter === 'ALL') {
    pill.classList.add('hidden');
    pill.classList.remove('inline-flex');
  } else {
    document.getElementById('activeFilterLabel').textContent = `Filter: ${activeStatusFilter}`;
    pill.classList.remove('hidden');
    pill.classList.add('inline-flex');
  }
  renderKPIs();
  renderMapUnits();
  renderTable();
}

function toggleStatusVisibility(status) {
  if (hiddenStatuses.has(status)) hiddenStatuses.delete(status);
  else hiddenStatuses.add(status);
  renderMapUnits();
}

function resetVisibility() {
  hiddenStatuses.clear();
  renderLegendToggles();
  renderMapUnits();
}

function handleSearch(q) {
  searchQuery = q.trim().toLowerCase();
  renderMapUnits();
  renderTable();
}

// Tooltip
function showTooltip(e, u) {
  const tt = document.getElementById('mapTooltip');
  const cfg = STATUS_CONFIG[u.status] || STATUS_CONFIG['AVAILABLE'];
  document.getElementById('ttUnit').textContent = u.id === 'EVENT SPACE' ? 'EVENT SPACE' : `Unit ${u.id}`;
  const badge = document.getElementById('ttStatus');
  badge.textContent = u.status;
  badge.style.backgroundColor = cfg.color;
  document.getElementById('ttZone').textContent = u.zone;
  document.getElementById('ttTenant').textContent = u.tenant ? `Tenant: ${u.tenant}` : 'No tenant assigned';
  document.getElementById('ttMeta').textContent = u.notes || '';
  tt.classList.remove('hidden');
  moveTooltip(e);
}

function moveTooltip(e) {
  const tt = document.getElementById('mapTooltip');
  tt.style.left = `${e.clientX + 14}px`;
  tt.style.top = `${e.clientY + 14}px`;
}

function hideTooltip() {
  document.getElementById('mapTooltip').classList.add('hidden');
}

// Pan & Zoom
function updateTransform() {
  document.getElementById('panZoomGroup').setAttribute('transform', `translate(${translateX},${translateY}) scale(${scale})`);
}

function adjustZoom(delta) {
  scale = Math.min(3.5, Math.max(0.8, +(scale + delta).toFixed(2)));
  updateTransform();
}

function resetZoom() {
  scale = 1; translateX = 0; translateY = 0;
  updateTransform();
}

function toggleCompass() {
  isCompassVisible = !isCompassVisible;
  localStorage.setItem(COMPASS_VISIBLE_KEY, String(isCompassVisible));
  renderCompass();
}

function rotateCompass(delta = 45) {
  compassDeg = ((compassDeg + delta) % 360 + 360) % 360;
  localStorage.setItem(`transpark_compass_deg_v2_${getProject().id}`, String(compassDeg));
  renderCompass();
}

function renderCompass() {
  const widget = document.getElementById('mapCompass');
  const btn = document.getElementById('compassToggleBtn');
  const rose = document.getElementById('compassRoseSvg');
  const label = document.getElementById('compassDegLabel');

  if (widget) {
    widget.classList.toggle('hidden', !isCompassVisible);
  }
  if (btn) {
    btn.className = isCompassVisible
      ? 'inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition cursor-pointer'
      : 'inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition cursor-pointer';
  }
  if (rose) {
    rose.style.transform = `rotate(${compassDeg}deg)`;
  }
  if (label) {
    label.textContent = `N ${compassDeg}°`;
  }
}

function drawCompassOnCanvas(ctx, cx, cy, radius, deg = 0) {
  ctx.save();
  const boxSize = radius * 2.55;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cx - boxSize / 2, cy - boxSize / 2, boxSize, boxSize + 18, 12);
  ctx.fill();
  ctx.stroke();

  ctx.translate(cx, cy);
  ctx.rotate((deg * Math.PI) / 180);

  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.76, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.72);
  ctx.lineTo(radius * 0.18, 0);
  ctx.lineTo(0, -radius * 0.16);
  ctx.lineTo(-radius * 0.18, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(0, radius * 0.72);
  ctx.lineTo(radius * 0.18, 0);
  ctx.lineTo(0, radius * 0.16);
  ctx.lineTo(-radius * 0.18, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.09, 0, Math.PI * 2);
  ctx.fill();

  const fontPx = Math.max(10, Math.round(radius * 0.28));
  ctx.font = `800 ${fontPx}px Inter, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#dc2626';
  ctx.fillText('N', 0, -radius * 0.88);
  ctx.fillStyle = '#475569';
  ctx.fillText('E', radius * 0.88, 0);
  ctx.fillText('S', 0, radius * 0.88);
  ctx.fillText('W', -radius * 0.88, 0);

  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#334155';
  ctx.font = `700 ${Math.max(10, Math.round(radius * 0.26))}px Inter, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`COMPASS • N ${deg}°`, cx, cy + boxSize / 2 + 4);
  ctx.restore();
}

function setupPanZoom() {
  const viewport = document.getElementById('mapViewport');
  let downX = 0, downY = 0;

  viewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    adjustZoom(e.deltaY < 0 ? 0.12 : -0.12);
  }, { passive: false });

  viewport.addEventListener('mousedown', (e) => {
    if (e.target.closest('.unit-rect') || e.target.closest('#mapCompass')) return;
    isPanning = true;
    downX = e.clientX;
    downY = e.clientY;
    startPanX = e.clientX - translateX;
    startPanY = e.clientY - translateY;
    viewport.style.cursor = 'grabbing';
  });

  window.addEventListener('mousemove', (e) => {
    if (!isPanning) return;
    translateX = e.clientX - startPanX;
    translateY = e.clientY - startPanY;
    updateTransform();
  });

  window.addEventListener('mouseup', (e) => {
    if (isPanning) {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved < 4 && !e.target.closest('.unit-rect') && !e.target.closest('#mapCompass')) {
        deselectUnit();
      }
    }
    isPanning = false;
    viewport.style.cursor = 'default';
  });
}

function loadImageAsset(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function buildOverlayBlobUrl() {
  const svg = document.getElementById('masterplanSvg');
  const clone = svg.cloneNode(true);
  clone.querySelector('#panZoomGroup').setAttribute('transform', 'translate(0,0) scale(1)');
  const baseImgEl = clone.querySelector('#baseMapImage');
  if (baseImgEl) baseImgEl.remove();
  const topImgEl = clone.querySelector('#topMapImage');
  if (topImgEl) topImgEl.remove();

  const svgNS = 'http://www.w3.org/2000/svg';
  const styleEl = document.createElementNS(svgNS, 'style');
  styleEl.textContent = `
    .unit-label { font-family: Inter, -apple-system, sans-serif; font-weight: 700; fill: #ffffff; text-anchor: middle; dominant-baseline: central; }
    .unit-dimmed { opacity: 0.15; }
    .unit-selected { stroke: #0f172a; stroke-width: 2.2px; }
  `;
  clone.insertBefore(styleEl, clone.firstChild);

  const svgStr = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  return URL.createObjectURL(svgBlob);
}

function closeExportMenus() {
  document.querySelectorAll('.export-menu').forEach(el => el.classList.add('hidden'));
}

function toggleExportMenu(menuId, event) {
  event.stopPropagation();
  const menu = document.getElementById(menuId);
  if (!menu) return;
  const wasHidden = menu.classList.contains('hidden');
  closeExportMenus();
  if (wasHidden) menu.classList.remove('hidden');
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-export-dropdown]')) {
    closeExportMenus();
  }
});

function showToast(message) {
  let toast = document.getElementById('appToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'appToast';
    toast.className = 'fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg border border-slate-700 transition-opacity duration-200 pointer-events-none opacity-0';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.remove('opacity-0');
  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => toast.classList.add('opacity-0'), 2400);
}

function deliverCanvasImage(canvas, filename, label, mode = 'download', mimeType = 'image/png', quality = 0.95) {
  if (mode === 'clipboard') {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      alert('Clipboard image copy is not supported in this browser context. Please use Download instead.');
      return;
    }
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showToast(`Copied ${label} to clipboard`);
        addLog(`Copied ${label} to clipboard`);
      } catch (err) {
        alert('Could not copy image to clipboard. Check browser clipboard permissions or use HTTPS/localhost.');
      }
    }, 'image/png');
    return;
  }

  const a = document.createElement('a');
  a.download = filename;
  a.href = mimeType === 'image/jpeg' ? canvas.toDataURL('image/jpeg', quality) : canvas.toDataURL('image/png');
  a.click();
  addLog(`Exported ${label}`);
}

function renderMasterplanExportCanvas(transparentBg = true) {
  const proj = getProject();
  const overlayUrl = buildOverlayBlobUrl();
  const scaleFactor = proj.width <= 700 ? 3 : 2;
  const tasks = [loadImageAsset(proj.baseImage), loadImageAsset(overlayUrl)];
  if (proj.topImage) tasks.push(loadImageAsset(proj.topImage.href));

  return Promise.all(tasks)
    .then(([baseImg, overlayImg, topImg]) => {
      const canvas = document.createElement('canvas');
      canvas.width = proj.width * scaleFactor;
      canvas.height = proj.height * scaleFactor;
      const ctx = canvas.getContext('2d');
      if (transparentBg) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);
      ctx.drawImage(overlayImg, 0, 0, canvas.width, canvas.height);
      if (topImg && proj.topImage) {
        ctx.drawImage(
          topImg,
          proj.topImage.x * scaleFactor,
          proj.topImage.y * scaleFactor,
          proj.topImage.width * scaleFactor,
          proj.topImage.height * scaleFactor
        );
      }
      URL.revokeObjectURL(overlayUrl);
      return { canvas, proj };
    })
    .catch((err) => {
      URL.revokeObjectURL(overlayUrl);
      throw err;
    });
}

// Export High-Res Slide PNG (Transparent Background)
function exportSlidePNG(mode = 'download') {
  renderMasterplanExportCanvas(true)
    .then(({ canvas, proj }) => {
      deliverCanvasImage(
        canvas,
        `Trans_Park_${proj.shortName}_Masterplan_${new Date().toISOString().slice(0, 10)}.png`,
        `transparent Slide PNG (${proj.shortName})`,
        mode,
        'image/png'
      );
    })
    .catch(() => {
      alert('PNG export requires serving the project over HTTP (e.g. "python3 -m http.server") due to browser canvas security restrictions on file:// URLs.');
    });
}

// Export High-Res Slide JPG (White Background, Without Legend, With Compass)
function exportSlideJPG(mode = 'download') {
  renderMasterplanExportCanvas(false)
    .then(({ canvas, proj }) => {
      if (isCompassVisible) {
        const ctx = canvas.getContext('2d');
        const radius = Math.round(Math.min(canvas.width, canvas.height) * 0.042);
        drawCompassOnCanvas(ctx, canvas.width - radius * 1.75, radius * 1.65, radius, compassDeg);
      }
      deliverCanvasImage(
        canvas,
        `Trans_Park_${proj.shortName}_Slide_${new Date().toISOString().slice(0, 10)}.jpg`,
        `Slide JPG (${proj.shortName})`,
        mode,
        'image/jpeg',
        0.95
      );
    })
    .catch(() => {
      alert('JPG export requires serving the project over HTTP (e.g. "python3 -m http.server") due to browser canvas security restrictions on file:// URLs.');
    });
}

// Export Presentation Slide PNG (White Background, 1920 x 1080 with Project Logo & Map Legends)
function exportPresentationSlidePNG(mode = 'download') {
  const proj = getProject();
  const overlayUrl = buildOverlayBlobUrl();
  const tasks = [loadImageAsset(proj.baseImage), loadImageAsset(overlayUrl), loadImageAsset(proj.logo)];
  if (proj.topImage) tasks.push(loadImageAsset(proj.topImage.href));

  Promise.all(tasks)
    .then(([baseImg, overlayImg, logoImg, topImg]) => {
      const canvas = document.createElement('canvas');
      canvas.width = 1920;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d');

      // White background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw masterplan fitted inside left 1200 x 992 region
      const maxMapW = 1200;
      const maxMapH = 992;
      const mapScale = Math.min(maxMapW / proj.width, maxMapH / proj.height);
      const mapW = proj.width * mapScale;
      const mapH = proj.height * mapScale;
      const mapX = 48 + (maxMapW - mapW) / 2;
      const mapY = (canvas.height - mapH) / 2;

      ctx.drawImage(baseImg, mapX, mapY, mapW, mapH);
      ctx.drawImage(overlayImg, mapX, mapY, mapW, mapH);
      if (topImg && proj.topImage) {
        ctx.drawImage(
          topImg,
          mapX + proj.topImage.x * mapScale,
          mapY + proj.topImage.y * mapScale,
          proj.topImage.width * mapScale,
          proj.topImage.height * mapScale
        );
      }
      URL.revokeObjectURL(overlayUrl);

      // Right sidebar: Logo + Map Legends
      const panelX = 1280;
      const panelW = 576;

      // Project Logo at top-right
      const logoW = 340;
      const logoH = (logoImg.height / logoImg.width) * logoW;
      ctx.drawImage(logoImg, panelX + (panelW - logoW) / 2, 72, logoW, logoH);

      // Divider
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(panelX + 24, 310);
      ctx.lineTo(panelX + panelW - 24, 310);
      ctx.stroke();

      // Legend Title
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 22px Inter, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('MASTERPLAN STOCK LEGEND', panelX + 24, 362);

      const counts = {};
      units.forEach(u => { counts[u.status] = (counts[u.status] || 0) + 1; });

      const activeStatuses = getProjectStatuses();
      const legendItems = [
        ...activeStatuses
          .filter(s => s !== 'AVAILABLE')
          .map(s => ({ key: s, label: STATUS_CONFIG[s].label, color: STATUS_CONFIG[s].color })),
        { key: 'AVAILABLE', label: 'AVAILABLE', color: STATUS_CONFIG['AVAILABLE'].color, featured: true }
      ];

      let curY = 415;
      legendItems.forEach((item) => {
        const count = counts[item.key] || 0;
        if (item.featured) {
          curY += 16;
          const cardX = panelX + 20;
          const cardW = panelW - 40;
          const cardH = 104;

          ctx.save();
          ctx.shadowColor = 'rgba(2, 132, 199, 0.22)';
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 6;
          ctx.fillStyle = '#eff6ff';
          ctx.beginPath();
          ctx.roundRect(cardX, curY, cardW, cardH, 16);
          ctx.fill();
          ctx.restore();

          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(cardX, curY, cardW, cardH, 16);
          ctx.stroke();

          ctx.fillStyle = item.color;
          ctx.beginPath();
          ctx.roundRect(cardX + 22, curY + 26, 68, 52, 10);
          ctx.fill();

          ctx.fillStyle = '#0369a1';
          ctx.font = '800 28px Inter, -apple-system, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.label, cardX + 110, curY + 40);

          ctx.fillStyle = '#0284c7';
          ctx.font = '600 17px Inter, -apple-system, sans-serif';
          ctx.fillText('Ready for Lease / Purchase', cardX + 110, curY + 72);

          const pillText = `${count} Units`;
          ctx.font = '800 20px Inter, -apple-system, sans-serif';
          const pillW = Math.max(108, ctx.measureText(pillText).width + 32);
          const pillX = cardX + cardW - pillW - 20;
          ctx.fillStyle = '#0284c7';
          ctx.beginPath();
          ctx.roundRect(pillX, curY + 32, pillW, 40, 20);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText(pillText, pillX + pillW / 2, curY + 53);
          curY += cardH + 16;
        } else {
          const rowX = panelX + 24;
          const rowW = panelW - 48;
          ctx.fillStyle = item.color;
          ctx.beginPath();
          ctx.roundRect(rowX, curY, 64, 40, 6);
          ctx.fill();

          ctx.fillStyle = '#1e293b';
          ctx.font = '700 24px Inter, -apple-system, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(`:  ${item.label}`, rowX + 82, curY + 21);

          ctx.fillStyle = '#64748b';
          ctx.font = '600 19px Inter, -apple-system, sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText(`${count} Units`, rowX + rowW, curY + 21);
          curY += 66;
        }
      });

      if (isCompassVisible) {
        drawCompassOnCanvas(ctx, panelX + panelW - 110, Math.max(curY + 95, 895), 54, compassDeg);
      }

      deliverCanvasImage(
        canvas,
        `Trans_Park_${proj.shortName}_Slide_Legend_${new Date().toISOString().slice(0, 10)}.png`,
        `Presentation Slide PNG (${proj.shortName})`,
        mode,
        'image/png'
      );
    })
    .catch(() => {
      URL.revokeObjectURL(overlayUrl);
      alert('PNG export requires serving the project over HTTP (e.g. "python3 -m http.server") due to browser canvas security restrictions on file:// URLs.');
    });
}

// CSV Export & Import
async function exportCSV(mode = 'download') {
  const proj = getProject();
  const headers = ['Unit_ID', 'Zone', 'Status', 'Tenant', 'Notes'];
  const rows = units.map(u => [u.id, u.zone, u.status, u.tenant, u.notes]
    .map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(','));
  const csv = [headers.join(','), ...rows].join('\n');

  if (mode === 'clipboard') {
    try {
      await navigator.clipboard.writeText(csv);
      showToast(`Copied CSV (${proj.shortName}) to clipboard`);
      addLog(`Copied CSV stock sheet (${proj.shortName}) to clipboard`);
    } catch (err) {
      alert('Could not copy CSV to clipboard. Check browser clipboard permissions.');
    }
    return;
  }

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Trans_Park_${proj.shortName}_Masterplan_Stock.csv`;
  a.click();
  addLog(`Exported CSV stock sheet (${proj.shortName})`);
}

function importCSV(event) {
  if (!isAdminActive()) return;
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => applyCsvText(e.target.result);
  reader.readAsText(file);
}

function applyCsvText(csvText) {
  const lines = csvText.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return;
  let updatedCount = 0;
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g) || [];
    const clean = cols.map(c => c.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
    const [id, , status, tenant] = clean;
    const notes = clean.length >= 6 ? clean[5] : clean[4];
    const u = units.find(item => String(item.id).toUpperCase() === String(id || '').toUpperCase());
    if (u && status && STATUS_CONFIG[status.toUpperCase()]) {
      u.status = status.toUpperCase();
      if (tenant !== undefined) u.tenant = tenant;
      if (notes !== undefined) u.notes = notes;
      updatedCount++;
    }
  }
  saveState();
  renderAll();
  selectUnit(selectedUnitId);
  addLog(`Synced <b>${updatedCount}</b> units from CSV`);
}

// Google Sheets Sync Modal
function openSyncModal() {
  if (!isAdminActive()) return;
  document.getElementById('syncModal').classList.remove('hidden');
}
function closeSyncModal() { document.getElementById('syncModal').classList.add('hidden'); }

function saveSyncSettings() {
  const csvUrl = document.getElementById('csvUrlInput').value.trim();
  localStorage.setItem(getProject().syncKey, JSON.stringify({ csvUrl }));
  document.getElementById('syncStatusText').textContent = 'Two-Way Apps Script Linked';
  closeSyncModal();
  addLog('Updated Google Sheets CSV sync settings');
}

async function syncFromAppsScript(silent = false) {
  const proj = getProject();
  if (!proj.sheetName) return;
  try {
    document.getElementById('syncStatusText').textContent = 'Pulling from Sheet...';
    const url = `${PERMANENT_APPS_SCRIPT_URL}?sheet=${encodeURIComponent(proj.sheetName)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();
    if (proj.id !== currentProjectId || !Array.isArray(rows)) return;

    let updatedCount = 0;
    for (const row of rows) {
      const rowId = String(row.Unit_ID ?? row.id ?? '').trim().toUpperCase();
      const rowStatus = String(row.Status ?? row.status ?? '').trim().toUpperCase();
      if (!rowId || !STATUS_CONFIG[rowStatus]) continue;

      const u = units.find(item => String(item.id).trim().toUpperCase() === rowId);
      if (u) {
        u.status = rowStatus;
        if (row.Zone !== undefined || row.zone !== undefined) {
          const z = String(row.Zone ?? row.zone ?? '').trim();
          if (z) u.zone = z;
        }
        if (row.Tenant !== undefined || row.tenant !== undefined) {
          u.tenant = String(row.Tenant ?? row.tenant ?? '').trim();
        }
        if (row.Notes !== undefined || row.notes !== undefined) {
          u.notes = String(row.Notes ?? row.notes ?? '').trim();
        }
        updatedCount++;
      }
    }

    saveState();
    renderAll();
    selectUnit(selectedUnitId);
    document.getElementById('syncStatusText').textContent = isAdminActive()
      ? 'Two-Way Apps Script Linked'
      : 'View Only • Live Stock';
    addLog(`Pulled <b>${updatedCount}</b> units from Google Sheet (${proj.shortName})`);
    if (!silent) closeSyncModal();
  } catch (err) {
    document.getElementById('syncStatusText').textContent = isAdminActive()
      ? 'Two-Way Apps Script Linked'
      : 'View Only • Live Stock';
    if (!silent) {
      alert('Could not pull from Google Apps Script. Make sure the updated Apps Script code is deployed as a Web App.');
    }
  }
}

async function syncFromGoogleSheetCsv() {
  const csvUrl = document.getElementById('csvUrlInput').value.trim();
  if (!csvUrl) return alert('Please paste a published Google Sheet CSV URL first.');
  saveSyncSettings();
  try {
    document.getElementById('syncStatusText').textContent = 'Pulling from Sheet...';
    const res = await fetch(csvUrl);
    const text = await res.text();
    applyCsvText(text);
    document.getElementById('syncStatusText').textContent = 'Synced from Google Sheets';
    closeSyncModal();
  } catch (err) {
    alert('Could not fetch CSV directly (check if the sheet is Published to Web or hosted online).');
    document.getElementById('syncStatusText').textContent = 'Sync Failed';
  }
}

function copyAppsScript() {
  const code = document.getElementById('appsScriptCode').textContent;
  navigator.clipboard.writeText(code);
  alert('Google Apps Script copied to clipboard!');
}

function resetDemoData() {
  if (!isAdminActive()) return;
  const proj = getProject();
  if (!confirm(`Reset all ${units.length} units in ${proj.name} back to default initial stock?`)) return;
  units = proj.buildUnits();
  logs = [{ text: `Reset ${proj.name} stock to default`, time: 'Just now' }];
  saveState();
  renderAll();
  selectUnit(units.some(u => u.id === proj.defaultUnitId) ? proj.defaultUnitId : units[0].id);
  syncFromAppsScript(true);
}

window.addEventListener('DOMContentLoaded', init);
