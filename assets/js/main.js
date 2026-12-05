const screens = [
  ["login", "Login", "A refined entry point to the PATNEX workspace.", "login.html"],
  ["dashboard", "Dashboard", "Your creative workspace at a glance.", "dashboard.html"],
  ["my-projects", "My Projects", "Browse and manage your pattern collection.", "my-projects.html"],
  ["new-project", "New Project", "Start a garment from scratch or a template.", "new-project.html"],
  ["pattern-editor", "Pattern Editor", "Draft, refine and annotate garment pieces.", "pattern-editor.html"],
  ["measurements", "Measurements", "Build a reliable measurement specification.", "measurements.html"],
  ["size-grading", "Size Grading", "Grade a base pattern across your size range.", "size-grading.html"],
  ["preview-3d", "3D Preview", "Review the garment design and material choices.", "preview-3d.html"],
  ["ai-assistant", "AI Assistant", "Explore a sample assisted design workflow.", "ai-assistant.html"],
  ["pattern-check", "Pattern Check", "Review fit, construction and file readiness.", "pattern-check.html"],
  ["export-print", "Export & Print", "Prepare pattern sheets for production.", "export-print.html"],
  ["templates", "Templates", "Explore a curated library of starting patterns.", "templates.html"],
  ["settings", "Settings", "Manage your workspace preferences.", "settings.html"],
  ["project-details", "Project Details", "Project information, files and activity.", "project-details.html"],
  ["profile", "Profile", "Your PATNEX account and creative activity.", "profile.html"]
];
const PATNEX_AUTH_KEY = "patnex.auth.user.v1";
const PATNEX_USERS_KEY = "patnex.auth.users.v1";

function authRead(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function currentUser() {
  return authRead(PATNEX_AUTH_KEY, null);
}

function authRedirect() {
  const params = new URLSearchParams(location.search);
  const next = params.get("next");
  return next && /^[a-z0-9-]+\.html$/i.test(next) ? next : "dashboard.html";
}

function authMessage(text, kind = "error") {
  const message = document.querySelector("[data-auth-message]");
  if (!message) return;
  message.textContent = text;
  message.dataset.kind = kind;
  message.hidden = false;
}

function renderAuthMode(mode) {
  const form = document.querySelector("[data-auth-form]");
  const title = document.querySelector("[data-auth-title]");
  const subtitle = document.querySelector("[data-auth-subtitle]");
  const nameField = document.querySelector("[data-auth-name]");
  const submit = document.querySelector("[data-auth-submit]");
  const toggle = document.querySelector("[data-auth-toggle]");
  if (!form || !title || !subtitle || !submit || !toggle) return;
  const signup = mode === "signup";
  form.dataset.mode = mode;
  title.textContent = signup ? "Create your account" : "Welcome Back";
  subtitle.textContent = signup ? "Set up your PATNEX studio access." : "Sign in to your account.";
  if (nameField) nameField.hidden = !signup;
  submit.textContent = signup ? "Create account →" : "Sign in →";
  toggle.textContent = signup ? "Already have an account? Sign in" : "New to PATNEX? Create an account";
  const password = form.querySelector('[name="password"]');
  password.autocomplete = signup ? "new-password" : "current-password";
  password.minLength = signup ? 8 : 1;
  const message = document.querySelector("[data-auth-message]");
  if (message) message.hidden = true;
}

function handleAuthSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const email = String(data.get("email") || "").trim().toLowerCase();
  const password = String(data.get("password") || "");
  const signup = form.dataset.mode === "signup";
  const users = authRead(PATNEX_USERS_KEY, []);
  if (signup) {
    const name = String(data.get("name") || "").trim();
    if (!name) return authMessage("Enter your name to create an account.");
    if (password.length < 8) return authMessage("Use a password with at least 8 characters.");
    if (users.some(user => user.email === email)) return authMessage("An account already exists for this email. Sign in instead.");
    const user = { name, email };
    users.push({ ...user, password });
    localStorage.setItem(PATNEX_USERS_KEY, JSON.stringify(users));
    localStorage.setItem(PATNEX_AUTH_KEY, JSON.stringify(user));
    location.href = authRedirect();
    return;
  }
  const user = users.find(item => item.email === email && item.password === password);
  if (!user) return authMessage("Email or password is incorrect. Check your details or create an account.");
  localStorage.setItem(PATNEX_AUTH_KEY, JSON.stringify({ name: user.name, email: user.email }));
  location.href = authRedirect();
}

function signOut() {
  localStorage.removeItem(PATNEX_AUTH_KEY);
  location.href = "login.html";
}
const navIcons = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  "my-projects": '<path d="M3 7h18v13H3z"/><path d="M3 7l2-4h6l2 4m-5 4v5m-2-2h4"/>',
  "new-project": '<path d="M12 5v14m-7-7h14"/><circle cx="12" cy="12" r="9"/>',
  "pattern-editor": '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="M14 17h6m-3-3v6"/>',
  measurements: '<path d="M4 18 18 4l3 3L7 21z"/><path d="m14 8 2 2m-5 1 2 2m-5 1 2 2"/>',
  "size-grading": '<path d="M4 7h16M4 12h16M4 17h16"/><path d="m8 4-4 3 4 3m8 2 4 3-4 3"/>',
  "preview-3d": '<path d="m12 3 9 5v8l-9 5-9-5V8z"/><path d="m3 8 9 5 9-5m-9 5v8"/>',
  "ai-assistant": '<path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9z"/>',
  "pattern-check": '<path d="m5 12 4 4L19 6"/><circle cx="12" cy="12" r="9"/>',
  "export-print": '<path d="M12 16V3m-5 5 5-5 5 5"/><path d="M5 13v7h14v-7"/>',
  templates: '<path d="M4 4h7v7H4zM14 4h6v7h-6zM4 14h7v6H4zM14 14h6v6h-6z"/>',
  "project-details": '<path d="M4 4h16v16H4z"/><path d="M8 8h8m-8 4h8m-8 4h5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.6 2.8-.2-.1a1.7 1.7 0 0 0-1.9.3l-.1.1h-3.2l-.1-.2a1.7 1.7 0 0 0-1.5-1l-.2.1-2.8-1.6.1-.2a1.7 1.7 0 0 0-.3-1.9l-.1-.1v-3.2l.2-.1a1.7 1.7 0 0 0 1-1.5l-.1-.2 1.6-2.8.2.1a1.7 1.7 0 0 0 1.9-.3l.1-.1h3.2l.1.2a1.7 1.7 0 0 0 1.5 1l.2-.1 2.8 1.6-.1.2a1.7 1.7 0 0 0 .3 1.9l.1.1v3.2z"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
};
const navigationIds = ["dashboard","my-projects","new-project","pattern-editor","measurements","size-grading","preview-3d","ai-assistant","pattern-check","export-print","templates","project-details","settings","profile"];

function navigationIcon(id) {
  return `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${navIcons[id]}</svg>`;
}

function jacketSvg(extra = "") {
  return `<svg viewBox="0 0 250 300" role="img" aria-label="Illustrated olive field jacket">
    <defs><linearGradient id="cloth" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#857052"/><stop offset=".5" stop-color="#554b38"/><stop offset="1" stop-color="#302c24"/></linearGradient><linearGradient id="sleeve" x1="0" x2="1"><stop stop-color="#665b43"/><stop offset="1" stop-color="#39342a"/></linearGradient></defs>
    <path d="M79 35 102 23h46l23 12 28 22 28 23-22 37-19-13-2 156H66l-2-156-19 13-22-37 28-23z" fill="url(#cloth)" stroke="#b3a27d" stroke-width="2"/>
    <path d="m78 38-26 24-19 20 15 24 20-15 2 146-20 10 4 17h38l5-173 28 26 28-26 5 173 4-173 20 15 15-24-19-20-26-24-23-9-24 25-24-25z" fill="url(#sleeve)" stroke="#9c8c6b" stroke-width="1.3"/>
    <path d="m101 26 24 24 24-24-9 45-15 12-15-12z" fill="#3a3428" stroke="#c0ad82" stroke-width="1.4"/>
    <path d="M125 50v210M110 77l15 16 15-16M103 99l22 9 22-9" fill="none" stroke="#b2a17b" stroke-width="1.4"/>
    <path d="m74 108 37 6-4 49-34-5zM139 114l37-6 1 50-34 5z" fill="#514936" stroke="#b2a17b" stroke-width="1.5"/>
    <path d="m77 114 15 12 15-12m32 0 15 12 15-12M72 214h106M65 248h120" fill="none" stroke="#a59570" stroke-width="1.4"/>
    <g fill="#d4bb75" stroke="#544832" stroke-width="1"><circle cx="125" cy="112" r="3.6"/><circle cx="125" cy="137" r="3.6"/><circle cx="125" cy="162" r="3.6"/><circle cx="125" cy="187" r="3.6"/><circle cx="125" cy="212" r="3.6"/></g>
    <path d="M62 77h-9m144 0h-9M66 258h-7m134 0h-7" stroke="#d0c09a" stroke-width="2"/>
    ${extra}
  </svg>`;
}
function patternSvg() {
  return `<svg viewBox="0 0 760 470" role="img" aria-label="Technical pattern pieces on a drafting grid">
    <g fill="none" stroke="#ded8d2" stroke-width="2">
      <path d="M91 62Q142 39 193 62l27 25-13 92-6 94-26 31H99l-26-31-5-94-13-92z"/>
      <path d="M258 60q49-22 98 0l26 25-10 93-3 95-25 32h-76l-25-32-4-95-10-93z"/>
      <path d="M443 74q-31 15-38 55l-26 119 18 11 51-90 15-61z"/>
      <path d="M520 74q31 15 38 55l26 119-18 11-51-90-15-61z"/>
      <path d="M627 57l60 3-8 45-53-1-20-17z"/>
      <path d="M91 283h76l20 31-4 94H83l-3-94zM222 284h76l22 30-4 94h-99l-3-94z"/>
      <path d="M329 337h79v68h-79zM430 337h77v68h-77z"/>
    </g>
    <g fill="none" stroke="#e77958" stroke-width="1.4" stroke-dasharray="5 4">
      <path d="M81 69Q142 47 203 69M251 68q56-20 111 0M82 278h108M214 278h111"/>
    </g>
    <g fill="#e77958" stroke="#171416" stroke-width="1">
      <circle cx="73" cy="87" r="4"/><circle cx="207" cy="87" r="4"/><circle cx="70" cy="250" r="4"/><circle cx="201" cy="250" r="4"/>
      <circle cx="244" cy="86" r="4"/><circle cx="379" cy="86" r="4"/><circle cx="405" cy="245" r="4"/><circle cx="569" cy="245" r="4"/>
    </g>
    <g fill="#aaa39e" font-family="Arial" font-size="11"><text x="115" y="54">FRONT BODICE</text><text x="274" y="53">BACK BODICE</text><text x="445" y="60">SLEEVE</text><text x="630" y="48">COLLAR</text><text x="104" y="426">FRONT PANEL</text><text x="242" y="426">BACK PANEL</text></g>
    <g stroke="#a49c97" stroke-width="1"><path d="M54 73v181m-4-181h8m-8 181h8M232 70v181m-4-181h8m-8 181h8"/></g>
  </svg>`;
}
function bodySvg() {
  return `<svg viewBox="0 0 280 420" role="img" aria-label="Body measurement diagram">
    <g fill="#c4aea0" stroke="#dfcbbb" stroke-width="1.5">
      <circle cx="140" cy="39" r="24"/><path d="M119 68q21-12 42 0l25 30-11 95-10 39 19 104h-28l-16-78-16 78H96l20-104-10-39-11-95z"/>
      <path d="m102 85-30 19-36 105 18 9 48-81 12-32zm76 0 30 19 36 105-18 9-48-81-12-32z"/>
    </g>
    <g fill="none" stroke="#e77958" stroke-width="1.5" stroke-dasharray="4 3">
      <path d="M108 104q32 18 64 0M104 125q36 19 72 0M99 156h82M105 185h70M103 215h74"/>
      <path d="M83 113 61 177M197 113l22 64M140 91v126"/>
    </g>
    <g fill="#ff9874"><circle cx="107" cy="104" r="3"/><circle cx="173" cy="104" r="3"/><circle cx="99" cy="156" r="3"/><circle cx="181" cy="156" r="3"/></g>
    <g fill="#c8bdb6" font-family="Arial" font-size="9"><text x="191" y="107">CHEST</text><text x="191" y="159">WAIST</text><text x="191" y="188">HIP</text><text x="22" y="143">SLEEVE</text><text x="124" y="235">TORSO</text></g>
  </svg>`;
}
function projectCard(name, type, date, badge = "In progress", art = jacketSvg()) {
  return `<a class="project-card" href="project-details.html"><div class="project-art">${art}</div><div class="project-meta"><div class="space-between"><strong>${name}</strong><span class="badge ${badge === "Ready" ? "good" : "coral"}">${badge}</span></div><small>${type} · Updated ${date}</small><div class="project-footer"><span class="tiny muted">v1.4 · 6 pieces</span><span class="tiny" style="color:var(--accent)">Open project ↗</span></div></div></a>`;
}
function pageHead(kicker, title, subtitle, action = "") {
  return `<div class="page-heading"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p class="subtitle">${subtitle}</p></div>${action}</div>`;
}
const pages = {
  dashboard: () => `${pageHead("Workspace overview","Good evening, Ruba","Design. Develop. Perfect.",'<a class="button primary" href="new-project.html">＋ New Project</a>')}
    <div class="stats" style="margin-bottom:13px"><div class="card stat-card"><i class="stat-icon">▦</i><strong>12</strong><span>Active projects</span></div><div class="card stat-card"><i class="stat-icon">✓</i><strong>08</strong><span>Ready to export</span></div><div class="card stat-card"><i class="stat-icon">◷</i><strong>24h</strong><span>Design time this week</span></div><div class="card stat-card"><i class="stat-icon">▤</i><strong>16</strong><span>Saved templates</span></div></div>
    <div class="two-col"><section class="card"><div class="card-head"><div><h2>Quick actions</h2><span class="tiny muted">Pick up where your creativity leads</span></div></div><div class="card-body three-col"><a class="card" href="new-project.html"><div class="card-body"><span class="stat-icon">＋</span><h3 style="margin-top:10px">Start a project</h3><p class="tiny muted">Create a new garment pattern</p></div></a><a class="card" href="templates.html"><div class="card-body"><span class="stat-icon">▤</span><h3 style="margin-top:10px">Browse templates</h3><p class="tiny muted">Explore design foundations</p></div></a><a class="card" href="ai-assistant.html"><div class="card-body"><span class="stat-icon">✧</span><h3 style="margin-top:10px">Ask the assistant</h3><p class="tiny muted">Shape a new design brief</p></div></a></div></section>
    <section class="card"><div class="card-head"><h2>Design activity</h2><span class="badge good">This week +18%</span></div><div class="card-body"><div class="space-between small"><span class="muted">Hours in workspace</span><b>12.5 hrs</b></div><div style="height:112px;display:flex;align-items:end;gap:9px;padding:12px 5px 0">${[35,55,42,78,50,91,62].map((x,i)=>`<div style="height:${x}%;flex:1;border-radius:3px 3px 0 0;background:linear-gradient(#e77958,${i===5?"#e77958":"#754431"});opacity:${i===5?1:.7}"></div>`).join("")}</div><div class="space-between tiny muted"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span></div></div></section></div>
    <section class="card" style="margin-top:13px"><div class="card-head"><div><h2>Recent projects</h2><span class="tiny muted">Continue working on your latest designs</span></div><a class="tiny" style="color:var(--accent)" href="my-projects.html">View all →</a></div><div class="card-body project-grid">${projectCard("Military Jacket","Outerwear","today","In progress")}${projectCard("Trousers Pattern","Bottoms","yesterday","Ready")}${projectCard("Spirit Parka","Outerwear","2 days ago","In progress")}</div></section>`,
  "my-projects": () => `${pageHead("Your workspace","My Projects","A library of patterns, prototypes and production-ready files.",'<a class="button primary" href="new-project.html">＋ New Project</a>')}<div class="stats" style="margin-bottom:13px"><div class="card stat-card"><strong>12</strong><span>All projects</span></div><div class="card stat-card"><strong>06</strong><span>In progress</span></div><div class="card stat-card"><strong>04</strong><span>Completed</span></div><div class="card stat-card"><strong>02</strong><span>Shared with team</span></div></div><div class="search-filter"><input class="input" placeholder="Search projects…" data-filter-input><span class="chip active">All projects</span><span class="chip">In progress</span><span class="chip">Completed</span><span class="chip">Shared</span><span class="chip">Outerwear</span><select class="select" style="width:auto;margin-left:auto"><option>Recently updated</option><option>Name</option><option>Created date</option></select></div><div class="project-grid" data-filter-list>${projectCard("Military Jacket","Outerwear · Military","today","In progress")}${projectCard("Trousers Pattern","Bottoms · Utility","yesterday","Ready")}${projectCard("Spirit Parka","Outerwear · Winter","2 days ago","In progress")}${projectCard("Tactical Vest","Equipment · Field","4 days ago","Ready")}${projectCard("Field Shirt","Tops · Uniform","1 week ago","In progress")}${projectCard("Cargo Trousers","Bottoms · Utility","2 weeks ago","Ready")}</div>`,
  "new-project": () => `${pageHead("Create","New Project","Choose a starting point for your next pattern.")}<div class="two-col"><div class="grid"><div class="card"><div class="card-head"><h2>Choose your starting point</h2></div><div class="card-body three-col"><button class="card" style="text-align:left;cursor:pointer"><div class="card-body"><span class="stat-icon">＋</span><h3 style="margin-top:12px">Start from scratch</h3><p class="tiny muted">A clean canvas for your original idea.</p></div></button><a class="card" href="templates.html"><div class="card-body"><span class="stat-icon">▤</span><h3 style="margin-top:12px">Use a template</h3><p class="tiny muted">Build on a professional pattern base.</p></div></a><a class="card" href="ai-assistant.html"><div class="card-body"><span class="stat-icon">✧</span><h3 style="margin-top:12px">AI concept brief</h3><p class="tiny muted">Explore a sample guided concept.</p></div></a></div></div><div class="card"><div class="card-head"><h2>Recently used templates</h2><a class="tiny" href="templates.html" style="color:var(--accent)">Browse library →</a></div><div class="card-body project-grid">${projectCard("Military Jacket","Outerwear","Updated recently","Ready")}${projectCard("Field Shirt","Tops","Updated recently","Ready")}</div></div></div><div class="card"><div class="card-head"><h2>Project details</h2><span class="tiny muted">These details can be edited later</span></div><div class="card-body grid"><div class="field"><label>Project name</label><input class="input" value="Military Jacket"></div><div class="two-col"><div class="field"><label>Category</label><select class="select"><option>Outerwear</option><option>Shirts & tops</option><option>Trousers</option><option>Equipment</option></select></div><div class="field"><label>Base size</label><select class="select"><option>Medium (M)</option><option>Small (S)</option><option>Large (L)</option></select></div></div><div class="field"><label>Description</label><textarea class="textarea">A modern field jacket with utility pockets, structured collar and adjustable cuffs.</textarea></div><div class="space-between"><span class="tiny muted">Prototype interface · no project is saved</span><a class="button primary" href="pattern-editor.html">Create Project →</a></div></div></div></div>`,
  "pattern-editor": () => `${pageHead("Pattern workspace","Military Jacket","Drafting view · Base size M",'<a class="button sm" href="measurements.html">Measurements</a><a class="button primary sm" href="export-print.html">Export pattern</a>')}<div class="editor-layout"><div class="tool-rail"><button class="tool active" title="Select">↖</button><button class="tool" title="Point">•</button><button class="tool" title="Line">／</button><button class="tool" title="Curve">⌒</button><button class="tool" title="Measure">↔</button><button class="tool" title="Notch">⌁</button><button class="tool" title="Text">T</button><hr style="width:70%;border-color:var(--line)"><button class="tool" title="Pan">✥</button><button class="tool" title="Layers">▤</button></div><div class="editor-main"><div class="editor-toolbar"><span class="tiny muted">Military Jacket /</span><b class="tiny">Front & back panels</b><span style="flex:1"></span><button class="button sm">−</button><span class="tiny">100%</span><button class="button sm">＋</button><button class="button sm">2D</button><button class="button sm">3D</button><button class="button sm">↶</button></div><div class="editor-canvas">${patternSvg()}</div></div><aside class="properties"><div class="property-section"><div class="space-between"><h3>Piece properties</h3><span class="tiny muted">•••</span></div><div class="prop-row"><span>Selected piece</span><b>Front bodice</b></div><div class="prop-row"><span>Piece ID</span><b>MJ-FR-01</b></div><div class="prop-row"><span>Base size</span><b>M · US 38</b></div></div><div class="property-section"><h3>Measurements</h3><div class="field" style="margin-top:10px"><label>Chest width</label><input class="input" value="54.0 cm"></div><div class="field" style="margin-top:9px"><label>Body length</label><input class="input" value="72.5 cm"></div><div class="field" style="margin-top:9px"><label>Shoulder</label><input class="input" value="46.0 cm"></div></div><div class="property-section"><h3>Construction</h3><label class="check-row"><input type="checkbox" checked> Seam allowance <span style="margin-left:auto">1.0 cm</span></label><label class="check-row"><input type="checkbox" checked> Grain line</label><label class="check-row"><input type="checkbox"> Show notches</label><label class="check-row"><input type="checkbox" checked> Piece labels</label></div><div class="property-section"><div class="space-between"><h3>Layers</h3><span class="tiny" style="color:var(--accent)">＋</span></div><div class="prop-row"><span>◉ Outer shell</span><b>Visible</b></div><div class="prop-row"><span>◉ Seam allowance</span><b>Visible</b></div></div></aside></div>`,
  measurements: () => `${pageHead("Fit & sizing","Measurements","Reference measurements for the Military Jacket.",'<button class="button">＋ Add measurement</button><button class="button primary">Save measurements</button>')}<div class="two-col"><section class="card"><div class="card-head"><div><h2>Measurement reference</h2><span class="tiny muted">Base body · Size M</span></div><select class="select" style="width:auto"><option>Centimeters (cm)</option><option>Inches (in)</option></select></div><div class="measurement-art">${bodySvg()}</div><div class="card-body space-between"><span class="tiny muted">Reference figure · not to scale</span><span class="badge coral">6 measurements</span></div></section><div class="grid"><section class="card"><div class="card-head"><h2>Body measurements</h2><span class="tiny muted">Size M · cm</span></div><div class="table-wrap"><table><thead><tr><th>Measurement</th><th>Body</th><th>Garment</th><th>Ease</th></tr></thead><tbody>${[["Chest","96.0","108.0","+12.0"],["Waist","82.0","100.0","+18.0"],["Hip","98.0","106.0","+8.0"],["Shoulder","44.0","46.0","+2.0"],["Sleeve length","62.0","64.0","+2.0"],["Body length","—","72.5","—"]].map(r=>`<tr>${r.map((x,i)=>`<td>${i===1||i===2?`<input class="input" style="width:66px;padding:6px" value="${x}">`:x}</td>`).join("")}</tr>`).join("")}</tbody></table></div><div class="card-body"><div class="notice">Measurements are sample values for this academic prototype.</div></div></section><section class="card"><div class="card-head"><h2>Fit notes</h2><span class="badge good">Updated today</span></div><div class="card-body"><textarea class="textarea">Relaxed fit through chest and waist. Allow room for a mid-layer. Shoulder seam aligned to natural shoulder point.</textarea><div class="row" style="margin-top:10px"><span class="badge">Relaxed fit</span><span class="badge">Layering ease</span><span class="badge">Regular length</span></div></div></section></div></div>`,
  "size-grading": () => `${pageHead("Pattern development","Size Grading","Grade your base pattern using a consistent rule set.",'<button class="button">＋ Add size</button><button class="button primary">Apply grading</button>')}<div class="stats" style="margin-bottom:12px"><div class="card stat-card"><span>Base size</span><strong>M</strong><span>US 38 · EU 48</span></div><div class="card stat-card"><span>Size range</span><strong>XS — XXL</strong><span>7 graded sizes</span></div><div class="card stat-card"><span>Grading rule</span><strong>Standard</strong><span>Balanced increments</span></div><div class="card stat-card"><span>Pattern pieces</span><strong>08</strong><span>All pieces included</span></div></div><div class="two-col"><section class="card"><div class="card-head"><h2>Grading table · Jacket body</h2><select class="select" style="width:auto"><option>Centimeters (cm)</option></select></div><div class="table-wrap"><table><thead><tr><th>Point of measure</th><th>XS</th><th>S</th><th>M · Base</th><th>L</th><th>XL</th></tr></thead><tbody>${[["Chest circumference","96","102","108","114","120"],["Body length","68.5","70.5","72.5","74.5","76.5"],["Shoulder width","42","44","46","48","50"],["Sleeve length","60","62","64","66","68"],["Hem circumference","100","106","112","118","124"]].map(r=>`<tr>${r.map((x,i)=>`<td>${i===0?x:`<input class="input" style="width:58px;padding:6px" value="${x}">`}</td>`).join("")}</tr>`).join("")}</tbody></table></div><div class="card-body"><div class="notice">Grading values shown are sample prototype data. Review fit before production.</div></div></section><section class="card"><div class="card-head"><div><h2>Nested pattern preview</h2><span class="tiny muted">Front bodice · graded sizes</span></div><span class="badge good">7 sizes</span></div><div class="editor-canvas" style="height:335px;min-height:250px">${patternSvg()}</div><div class="card-body row"><span class="badge">XS</span><span class="badge">S</span><span class="badge coral">M</span><span class="badge">L</span><span class="badge">XL</span><span class="badge">XXL</span></div></section></div>`,
  "preview-3d": () => `${pageHead("Design review","3D Preview","Visual concept review · simulation is not implemented.",'<button class="button">♡ Save view</button><a class="button primary" href="project-details.html">Project details →</a>')}<div class="two-col"><section class="card"><div class="jacket-stage">${jacketSvg()}</div><div class="card-body space-between"><div class="row"><button class="button sm active">Front</button><button class="button sm">Back</button><button class="button sm">Side</button></div><span class="tiny muted">Static garment illustration · design concept</span></div></section><div class="grid"><section class="card"><div class="card-head"><h2>Garment details</h2><span class="badge">Military Jacket</span></div><div class="card-body"><div class="field"><label>Fabric</label><select class="select"><option>Heavy cotton twill</option><option>Canvas</option><option>Wool blend</option></select></div><div class="field" style="margin-top:13px"><label>Colorway</label><div class="swatches"><i class="swatch active" style="background:#514a36"></i><i class="swatch" style="background:#282a29"></i><i class="swatch" style="background:#8b6f56"></i><i class="swatch" style="background:#a08b78"></i><span class="tiny muted">Olive field · 04</span></div></div><hr class="divider"><div class="field"><label>Material finish</label><div class="row"><span class="chip active">Matte</span><span class="chip">Washed</span><span class="chip">Waxed</span></div></div><div class="prop-row"><span>Weight</span><b>320 gsm</b></div><div class="prop-row"><span>Texture</span><b>Diagonal twill</b></div><div class="prop-row"><span>Hardware</span><b>Antique brass</b></div></div></section><section class="card"><div class="card-head"><h2>Design features</h2></div><div class="card-body grid">${["Structured stand collar","Four utility patch pockets","Adjustable button cuffs","Center front button closure"].map(x=>`<div class="row small"><span style="color:var(--green)">✓</span>${x}</div>`).join("")}</div></section></div></div>`,
  "ai-assistant": () => `${pageHead("Concept workspace","AI Assistant","A sample design conversation · generated content is illustrative.",'<span class="badge warn">Prototype responses</span>')}<div class="two-col"><section class="card"><div class="card-head"><div><h2>Design conversation</h2><span class="tiny muted">Military jacket concept · Sample session</span></div><button class="button sm">＋ New chat</button></div><div class="card-body grid" style="min-height:290px"><div class="chat-bubble user">Create a modern field jacket pattern with a relaxed fit, four utility pockets, and an adjustable hem.</div><div class="chat-bubble"><b style="color:var(--accent)">PATNEX assistant · sample</b><br>Here is a concept direction for your field jacket:<ul><li>Relaxed body with a slightly dropped shoulder</li><li>Two chest and two lower patch pockets</li><li>Stand collar and button-front closure</li><li>Adjustable cuff tabs and drawcord hem</li></ul>Suggested starting point: Military Jacket base template, size M.</div><div class="row"><input class="input" placeholder="Describe your design idea…"><button class="button primary">Send ↗</button></div><span class="tiny muted">Prototype only · no AI model or pattern generation is connected.</span></div></section><div class="grid"><section class="card"><div class="card-head"><h2>Design brief</h2><span class="badge coral">Concept</span></div><div class="card-body grid"><div class="field"><label>Garment type</label><input class="input" value="Field jacket"></div><div class="field"><label>Fit preference</label><select class="select"><option>Relaxed / layering</option></select></div><div class="field"><label>Key details</label><div class="row"><span class="badge">Utility pockets</span><span class="badge">Stand collar</span><span class="badge">Adjustable hem</span></div></div></div></section><section class="card"><div class="card-head"><h2>Suggested modifications</h2><a class="tiny" style="color:var(--accent)">View all</a></div><div class="card-body grid">${["Add 2 cm chest ease for layering","Reinforce lower pocket corners","Consider a two-piece sleeve"].map(x=>`<div class="row small"><span style="color:var(--accent)">✧</span>${x}<span style="margin-left:auto;color:var(--muted)">＋</span></div>`).join("")}</div></section><section class="card"><div class="card-head"><h2>Sample outputs</h2></div><div class="card-body grid">${["Concept sketch · PNG","Military Jacket base · PAT","Design brief · PDF"].map((x,i)=>`<div class="space-between"><span class="small">${["▧","⌘","▤"][i]} &nbsp;${x}</span><span class="tiny muted">Sample ↗</span></div>`).join("")}</div></section></div></div>`,
  "pattern-check": () => `${pageHead("Quality review","Pattern Check","Review the construction and consistency of your pattern.",'<button class="button">Run check again</button><a class="button primary" href="export-print.html">Continue to export →</a>')}<div class="stats" style="margin-bottom:12px"><div class="card stat-card"><span>Overall status</span><strong style="color:var(--green)">Ready</strong><span>6 checks passed · 2 suggestions</span></div><div class="card stat-card"><span>Pattern pieces</span><strong>08 / 08</strong><span>All required pieces present</span></div><div class="card stat-card"><span>Seam allowances</span><strong>100%</strong><span>Consistent across pieces</span></div><div class="card stat-card"><span>File readiness</span><strong>92%</strong><span>2 suggestions to review</span></div></div><div class="two-col"><section class="card"><div class="card-head"><div><h2>Pattern layout preview</h2><span class="tiny muted">Military Jacket · Size M</span></div><span class="badge good">Passed checks</span></div><div class="editor-canvas" style="height:400px;min-height:330px">${patternSvg()}</div><div class="card-body row"><span class="badge">8 pieces</span><span class="badge">Scale 1:1</span><span class="badge">Seam allowance 1 cm</span></div></section><div class="grid"><section class="card"><div class="card-head"><h2>Validation checklist</h2><span class="badge good">6 passed</span></div><div class="card-body">${[["good","✓","All pattern pieces have labels"],["good","✓","Grain lines are defined"],["good","✓","Seam allowance is consistent"],["good","✓","No open contour endpoints"],["good","✓","Notches are paired correctly"],["good","✓","Base size measurements present"],["warn","!","Pocket placement is close to seam"],["warn","!","Add fabric direction note"]].map(x=>`<div class="check-item"><span class="check-dot ${x[0]}">${x[1]}</span><div><b class="small">${x[2]}</b><div class="tiny muted" style="margin-top:3px">${x[0]==="good"?"No action required":"Review suggested before export"}</div></div><span style="margin-left:auto;color:var(--muted)">›</span></div>`).join("")}</div></section><section class="card"><div class="card-head"><h2>Issue details</h2><span class="badge warn">2 suggestions</span></div><div class="card-body"><div class="notice">Pocket placement: lower pocket is 1.2 cm from side seam. Review desired seam clearance before production.</div><div class="row" style="margin-top:10px"><button class="button sm">Zoom to issue</button><button class="button sm">Open editor</button></div></div></section></div></div>`,
  "export-print": () => `${pageHead("Production preparation","Export & Print","Set up your pattern sheets and review the page layout.",'<span class="badge">Prototype · no file is generated</span>')}<div class="two-col"><section class="card"><div class="card-head"><h2>Export options</h2><span class="tiny muted">Military Jacket · Size M</span></div><div class="tabs"><a class="tab active">PDF file</a><a class="tab">DXF file</a><a class="tab">SVG file</a><a class="tab">Tech pack</a></div><div class="card-body grid"><div class="field"><label>File name</label><input class="input" value="Military_Jacket_Size-M_v1-4"></div><div class="two-col"><div class="field"><label>Page size</label><select class="select"><option>A0 · 841 × 1189 mm</option><option>A1</option><option>US Letter</option></select></div><div class="field"><label>Scale</label><select class="select"><option>100% · Actual size</option><option>50%</option></select></div></div><div class="field"><label>Orientation</label><div class="row"><button class="button sm active">▯ Portrait</button><button class="button sm">▭ Landscape</button></div></div><div class="field"><label>Included pattern details</label>${["Pattern pieces","Seam allowance (1.0 cm)","Notches and match marks","Grain lines","Labels and piece information"].map(x=>`<label class="check-row" style="margin-top:5px"><input type="checkbox" checked>${x}</label>`).join("")}</div><div class="row"><button class="button primary">Export files →</button><button class="button">Print settings</button></div></div></section><section class="card"><div class="card-head"><div><h2>Layout preview</h2><span class="tiny muted">A0 · 1:1 scale</span></div><span class="badge good">8 pieces · 2 sheets</span></div><div class="paper-preview"><div class="paper-sheet">${patternSvg()}</div></div><div class="card-body space-between"><span class="tiny muted">Preview is illustrative, not a print-ready file.</span><span class="tiny">Sheet 1 of 2</span></div></section></div>`,
  templates: () => `${pageHead("Design library","Templates","Pattern foundations for your next garment.",'<span class="badge">16 curated templates</span>')}<div class="search-filter"><input class="input" placeholder="Search templates…" data-filter-input><span class="chip active">All</span><span class="chip">Outerwear</span><span class="chip">Tops</span><span class="chip">Trousers</span><span class="chip">Equipment</span><span class="chip">Details</span></div><div class="template-grid" data-filter-list>${[["Military Jacket","Outerwear"],["Field Shirt","Tops"],["Cargo Trousers","Trousers"],["Tactical Vest","Equipment"],["Baseball Cap","Accessories"],["Stand Collar","Details"],["Utility Pocket","Details"],["Field Jacket","Outerwear"]].map((x,i)=>`<a href="new-project.html" class="template-card"><div class="project-art">${i%2?patternSvg():jacketSvg()}</div><div class="space-between"><b class="small">${x[0]}</b><span class="badge">${x[1]}</span></div><p class="tiny muted" style="margin:6px 0">Base size M · ${i%2?6:8} pieces</p><span class="tiny" style="color:var(--accent)">Use template →</span></a>`).join("")}</div>`,
  settings: () => `${pageHead("Preferences","Settings","Manage your account and workspace defaults.")}<div class="two-col"><nav class="card settings-nav" style="padding:9px"><a class="active">◉ &nbsp;Account information</a><a>◈ &nbsp;Appearance</a><a>◉ &nbsp;Units & standards</a><a>▤ &nbsp;File settings</a><a>♧ &nbsp;Notifications</a><a>◈ &nbsp;Privacy</a></nav><div class="grid"><section class="card"><div class="card-head"><div><h2>Account information</h2><span class="tiny muted">Update your profile details</span></div><span class="badge good">Up to date</span></div><div class="card-body two-col"><div class="field"><label>Full name</label><input class="input" value="Ruba Aljahed"></div><div class="field"><label>Email address</label><input class="input" value="ruba.aljahed@example.com"></div><div class="field"><label>Workspace</label><input class="input" value="PATNEX Studio"></div><div class="field"><label>Role</label><input class="input" value="Pattern Designer" disabled></div><div class="row" style="grid-column:1/-1"><button class="button primary">Save changes</button><span class="tiny muted">Prototype form · settings are not persisted</span></div></div></section><section class="card"><div class="card-head"><h2>Workspace preferences</h2></div><div class="card-body grid"><div class="space-between"><div><b class="small">Appearance</b><div class="tiny muted">Dark workspace theme</div></div><span class="badge coral">Dark</span></div><div class="space-between"><div><b class="small">Measurement units</b><div class="tiny muted">Default units for new projects</div></div><select class="select" style="width:120px"><option>Centimeters</option><option>Inches</option></select></div><div class="space-between"><div><b class="small">Design updates</b><div class="tiny muted">Occasional product news</div></div><i class="toggle on"></i></div></div></section></div></div>`,
  "project-details": () => `${pageHead("Project library","Military Jacket","A modern utility field jacket · Last edited today at 2:14 PM.",'<a class="button" href="pattern-editor.html">Open editor ↗</a><button class="button primary">Share project</button>')}<div class="two-col"><section class="card"><div class="jacket-stage" style="min-height:370px">${jacketSvg()}</div><div class="card-body row"><span class="badge">Outerwear</span><span class="badge">Base size M</span><span class="badge good">In progress</span></div></section><div class="grid"><section class="card"><div class="card-head"><h2>Project information</h2><button class="button sm">Edit details</button></div><div class="card-body"><div class="prop-row"><span>Category</span><b>Military / Field jacket</b></div><div class="prop-row"><span>Created</span><b>Oct 08, 2026</b></div><div class="prop-row"><span>Last modified</span><b>Today, 2:14 PM</b></div><div class="prop-row"><span>Pattern pieces</span><b>8 pieces</b></div><div class="prop-row"><span>Current version</span><b>v1.4</b></div><div class="prop-row"><span>Owner</span><b>Ruba Aljahed</b></div></div></section><section class="card"><div class="card-head"><h2>Project files</h2><button class="button sm">＋ Add file</button></div><div class="card-body grid">${[["⌘","Military_Jacket_v1-4.pat","Updated today · 248 KB"],["▧","Jacket_concept.png","Oct 21 · 1.8 MB"],["▤","Tech_notes.pdf","Oct 18 · 420 KB"]].map(x=>`<div class="space-between"><div class="row"><span style="color:var(--accent)">${x[0]}</span><div><b class="small">${x[1]}</b><div class="tiny muted">${x[2]}</div></div></div><span class="tiny muted">•••</span></div>`).join("")}</div></section><section class="card"><div class="card-head"><h2>Notes & version history</h2><a class="tiny" style="color:var(--accent)">View all</a></div><div class="card-body"><p class="small muted">Relaxed field jacket with four utility pockets. Check pocket clearance before final export.</p><div class="activity"><span class="activity-mark">↻</span><div><b class="small">Version 1.4</b><div class="tiny muted">Updated sleeve shape · Today</div></div></div><div class="activity"><span class="activity-mark">＋</span><div><b class="small">Version 1.3</b><div class="tiny muted">Added lower pockets · Oct 21</div></div></div></div></section></div></div>`,
  profile: () => `${pageHead("Your account","Profile","Your design work and recent activity in PATNEX.",'<button class="button">Edit profile</button>')}<section class="card" style="margin-bottom:13px"><div class="card-body row"><div class="avatar" style="width:56px;height:56px;font-size:20px">R</div><div style="flex:1"><h2 style="font-size:16px">Ruba Aljahed</h2><p class="tiny muted" style="margin:4px 0">Pattern Designer · PATNEX Studio</p><span class="badge coral">Member since October 2025</span></div><button class="button">⚙ Account settings</button></div></section><div class="stats" style="margin-bottom:13px"><div class="card stat-card"><span>Total projects</span><strong>24</strong><span>Across 6 categories</span></div><div class="card stat-card"><span>Completed</span><strong>16</strong><span>Designs ready to export</span></div><div class="card stat-card"><span>Shared</span><strong>08</strong><span>Collaborative projects</span></div><div class="card stat-card"><span>Templates used</span><strong>12</strong><span>Across your designs</span></div></div><div class="two-col"><section class="card"><div class="card-head"><h2>Recent activity</h2><a class="tiny" style="color:var(--accent)">View history</a></div><div class="card-body">${[["⌘","Updated Military Jacket pattern","Today · 2:14 PM"],["⇧","Exported Cargo Trousers tech pack","Yesterday · 4:32 PM"],["＋","Created Field Shirt project","Oct 21 · 10:05 AM"],["✓","Completed Tactical Vest grading","Oct 19 · 3:18 PM"]].map(x=>`<div class="activity"><span class="activity-mark">${x[0]}</span><div><b class="small">${x[1]}</b><div class="tiny muted">${x[2]}</div></div></div>`).join("")}</div></section><section class="card"><div class="card-head"><h2>Recent projects</h2><a class="tiny" href="my-projects.html" style="color:var(--accent)">View all →</a></div><div class="card-body project-grid">${projectCard("Military Jacket","Outerwear","today","In progress")}${projectCard("Trousers Pattern","Bottoms","yesterday","Ready")}</div></section></div>`
};

function sidebar(current) {
  const user = currentUser();
  const initial = (user?.name || "P").trim().charAt(0).toUpperCase();
  return `<aside class="sidebar"><a class="brand" href="../index.html" aria-label="PATNEX screen gallery"><span class="brand-mark"><i></i><i></i><i></i></span><span class="brand-word">Patnex</span><span class="brand-caption">PATTERN<br>DESIGN<br>MADE<br>POSSIBLE</span></a><div class="nav-label">Workspace</div><nav class="nav-list" aria-label="Main navigation">${navigationIds.map(id=>{const item=screens.find(s=>s[0]===id);return `<a class="nav-link ${current===id?"active":""}" aria-label="${item[1]}" title="${item[1]}" ${current===id?'aria-current="page"':""} href="${item[3]}"><span class="nav-icon">${navigationIcon(id)}</span><span>${item[1]}</span></a>`}).join("")}</nav><div class="sidebar-bottom"><div class="workspace-tag">PATNEX STUDIO · PROTOTYPE</div><a class="sidebar-user" href="profile.html" aria-label="${user.name} profile"><span class="avatar">${initial}</span><span class="user-lines"><strong>${user.name}</strong><small>${user.email}</small></span></a><button class="button sm" type="button" data-signout style="width:100%;margin-top:8px">Sign out ↗</button></div></aside>`;
}
function topbar(title) {
  const user = currentUser();
  const initial = (user?.name || "P").trim().charAt(0).toUpperCase();
  return `<header class="topbar"><div class="crumb">PATNEX <span style="color:var(--dim)">/</span> <b>${title}</b></div><label class="top-search"><input placeholder="Search projects, templates…"></label><button class="icon-button" title="Notifications">♧</button><a class="top-profile" href="profile.html"><span class="avatar">${initial}</span><span>${user?.name || "Designer"}</span><span>⌄</span></a><button class="button sm" type="button" data-signout>Sign out</button></header>`;
}
function renderLogin() {
  return `<main class="login-page"><section class="login-visual"><a class="brand" href="../index.html"><span class="brand-mark"><i></i><i></i><i></i></span><span class="brand-word">Patnex</span></a><div class="login-slogan">TURN YOUR IDEAS INTO <span>INNOVATIVE</span> PATTERNS</div><div class="login-note">DESIGN · DEVELOP · PERFECT</div></section><section style="display:grid;place-items:center"><form class="login-box" data-auth-form data-mode="signin"><div class="brand"><span class="brand-mark"><i></i><i></i><i></i></span><span class="brand-word">Patnex</span></div><h1 data-auth-title>Welcome Back</h1><p class="subtitle" data-auth-subtitle>Sign in to your account</p><div class="field" data-auth-name hidden><label for="auth-name">Full name</label><input class="input" id="auth-name" name="name" autocomplete="name" placeholder="Your name"></div><div class="field"><label for="auth-email">Email</label><input class="input" id="auth-email" name="email" type="email" autocomplete="email" placeholder="name@example.com" required></div><div class="field"><label for="auth-password">Password</label><input class="input" id="auth-password" name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required minlength="1"></div><div class="login-helper"><label><input type="checkbox" name="remember" checked> Remember me</label></div><p class="auth-message" data-auth-message role="alert" aria-live="polite" hidden></p><button class="button primary" data-auth-submit type="submit">Sign in →</button><div class="login-foot"><button class="button sm" type="button" disabled title="Social sign-in is not connected">◎ Google</button> &nbsp; <button class="button sm" type="button" disabled title="Social sign-in is not connected">● Apple</button><div style="margin-top:20px"><button class="auth-toggle" data-auth-toggle type="button">New to PATNEX? Create an account</button></div><div class="auth-local-note">Demo accounts are stored in this browser only.</div></div></form></section></main>`;
}
function renderGallery() {
  const descriptions = ["Securely enter your design workspace.","A creative workspace at a glance.","Manage your pattern collection.","Start a garment design.","Draft and refine garment pieces.","Record fit measurements.","Grade patterns across sizes.","Review garment materials and details.","Explore a sample guided design flow.","Check pattern quality and readiness.","Prepare print and export layouts.","Find professional pattern foundations.","Set your workspace preferences.","Review project files and history.","See your design activity and profile."];
  return `<main class="main" style="margin-left:0;max-width:1500px;margin-inline:auto;padding:22px 28px"><header class="space-between" style="border-bottom:1px solid var(--line-soft);padding-bottom:18px"><a class="brand" href="#"><span class="brand-mark"><i></i><i></i><i></i></span><span class="brand-word">Patnex</span><span class="brand-caption">PATTERN<br>DESIGN<br>MADE<br>POSSIBLE</span></a><span class="badge">ACADEMIC PROJECT · UI PROTOTYPE</span></header><section class="gallery-hero"><div class="eyebrow">Pattern design made possible</div><h1 style="font-size:30px;margin-top:9px">A complete platform for fashion pattern design</h1><p class="subtitle" style="font-size:11px;max-width:620px;margin-top:9px">Explore the PATNEX design system. Each screen is a distinct view of the pattern-making journey, from first idea to production-ready layout.</p><div class="row" style="margin-top:15px"><span class="badge coral">15 screens</span><span class="badge">Dark fashion-tech interface</span><span class="badge">Static prototype</span><a class="button primary sm" href="compare.html">Compare design versions ↗</a><a class="button sm" href="version-c/index.html">Explore Version C ↗</a></div></section><div class="space-between" style="margin-bottom:10px"><h2>Screen gallery</h2><span class="tiny muted">Select a screen to open the full interface ↗</span></div><section class="gallery-grid">${screens.map((s,i)=>`<a class="gallery-item" href="pages/${s[3]}"><div class="gallery-thumb"><span class="gallery-num">${String(i+1).padStart(2,"0")}.</span>${i===4||i===6||i===9||i===10?patternSvg():i===5?bodySvg():jacketSvg()}</div><h2>${s[1]}</h2><p>${descriptions[i]}</p></a>`).join("")}</section><footer class="tiny muted" style="text-align:center;padding:22px">PATNEX · Fashion Pattern Design Platform · Academic UI Prototype</footer></main>`;
}
document.addEventListener("DOMContentLoaded", () => {
  const app = document.querySelector("[data-page]");
  if (!app) return;
  const current = app.dataset.page;
  if (current === "gallery") {
    app.innerHTML = renderGallery();
  } else if (current === "login") {
    app.innerHTML = renderLogin();
    renderAuthMode("signin");
    app.querySelector("[data-auth-form]").addEventListener("submit", handleAuthSubmit);
    app.querySelector("[data-auth-toggle]").addEventListener("click", () => renderAuthMode(app.querySelector("[data-auth-form]").dataset.mode === "signup" ? "signin" : "signup"));
    if (currentUser()) location.replace(authRedirect());
  } else {
    if (!currentUser()) {
      location.replace(`login.html?next=${encodeURIComponent(`${screens.find(item => item[0] === current)?.[3] || "dashboard.html"}${location.search}`)}`);
      return;
    }
    const screen = screens.find(item => item[0] === current);
    if (!screen || !pages[current]) {
      app.innerHTML = `<main class="main"><div class="notice">Unable to load this screen.</div></main>`;
      return;
    }
    app.innerHTML = `<div class="app-shell">${sidebar(current)}<main class="main">${topbar(screen[1])}<div class="page">${pages[current]()}</div></main></div>`;
  }
  document.addEventListener("click", event => {
    if (event.target.closest("[data-signout]")) signOut();
    const chip = event.target.closest(".chip");
    if (chip) {
      const group = chip.parentElement;
      group.querySelectorAll(".chip").forEach(item => item.classList.remove("active"));
      chip.classList.add("active");
    }
    const tool = event.target.closest(".tool");
    if (tool) {
      tool.parentElement.querySelectorAll(".tool").forEach(item => item.classList.remove("active"));
      tool.classList.add("active");
    }
  });
  document.addEventListener("input", event => {
    if (!event.target.matches("[data-filter-input]")) return;
    const container = document.querySelector("[data-filter-list]");
    if (!container) return;
    const term = event.target.value.trim().toLowerCase();
    container.querySelectorAll(".project-card,.template-card").forEach(card => {
      card.hidden = !card.textContent.toLowerCase().includes(term);
    });
  });
});
