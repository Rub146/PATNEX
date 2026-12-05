const screens = [
  ["home", "Home", "Your PATNEX pattern-design workspace.", "../index.html"],
  ["login", "Login", "A considered entry to your pattern studio.", "login.html"],
  ["dashboard", "Dashboard", "Project status, studio activity and the next step.", "dashboard.html"],
  ["my-projects", "My Projects", "A working library of patterns and garment studies.", "my-projects.html"],
  ["new-project", "New Project", "Create a pattern from a base, template or concept.", "new-project.html"],
  ["pattern-editor", "Pattern Editor", "Draft pieces with exacting technical detail.", "pattern-editor.html"],
  ["measurements", "Measurements", "Body specifications and garment ease.", "measurements.html"],
  ["size-grading", "Size Grading", "A controlled grade across the selected size range.", "size-grading.html"],
  ["preview-3d", "3D Preview", "Inspect individual garment concepts and material appearance.", "preview-3d.html"],
  ["ai-assistant", "AI Assistant", "Project-aware pattern analysis and review suggestions.", "ai-assistant.html"],
  ["pattern-check", "Pattern Check", "Construction checks and export readiness.", "pattern-check.html"],
  ["export-print", "Export & Print", "Arrange the pattern for technical output.", "export-print.html"],
  ["templates", "Templates", "Curated foundations for pattern development.", "templates.html"],
  ["settings", "Settings", "Your profile, units and studio preferences.", "settings.html"],
  ["project-details", "Project Details", "Military Jacket files, notes and revisions.", "project-details.html"],
  ["profile", "Profile", "Your project record and recent studio activity.", "profile.html"]
];
const PATNEX_AUTH_KEY = "patnex.auth.user.v1";
const PATNEX_USERS_KEY = "patnex.auth.users.v1";
function authRead(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function currentUser(){return authRead(PATNEX_AUTH_KEY,null);}
function authRedirect(){const next=new URLSearchParams(location.search).get("next");return next&&/^[a-z0-9-]+\.html$/i.test(next)?next:"dashboard.html";}
function authMessage(text){const message=document.querySelector("[data-auth-message]");if(message){message.textContent=text;message.hidden=false;}}
function renderAuthMode(mode){const form=document.querySelector("[data-auth-form]");if(!form)return;const signup=mode==="signup";form.dataset.mode=mode;form.querySelector("[data-auth-title]").textContent=signup?"Create your account":"Welcome Back";form.querySelector("[data-auth-subtitle]").textContent=signup?"Set up your PATNEX studio access.":"Sign in to your account.";form.querySelector("[data-auth-name]").hidden=!signup;form.querySelector("[data-auth-submit]").textContent=signup?"Create account →":"Sign in →";form.querySelector("[data-auth-toggle]").textContent=signup?"Already have an account? Sign in":"New to PATNEX? Create an account";form.querySelector('[name="password"]').minLength=signup?8:1;form.querySelector('[name="password"]').autocomplete=signup?"new-password":"current-password";form.querySelector("[data-auth-message]").hidden=true;}
function handleAuthSubmit(event){event.preventDefault();const form=event.currentTarget,data=new FormData(form),email=String(data.get("email")||"").trim().toLowerCase(),password=String(data.get("password")||""),users=authRead(PATNEX_USERS_KEY,[]);if(form.dataset.mode==="signup"){const name=String(data.get("name")||"").trim();if(!name)return authMessage("Enter your name to create an account.");if(password.length<8)return authMessage("Use a password with at least 8 characters.");if(users.some(user=>user.email===email))return authMessage("An account already exists for this email. Sign in instead.");const user={name,email};users.push({...user,password});localStorage.setItem(PATNEX_USERS_KEY,JSON.stringify(users));localStorage.setItem(PATNEX_AUTH_KEY,JSON.stringify(user));location.href=authRedirect();return;}const user=users.find(item=>item.email===email&&item.password===password);if(!user)return authMessage("Email or password is incorrect. Check your details or create an account.");localStorage.setItem(PATNEX_AUTH_KEY,JSON.stringify({name:user.name,email:user.email}));location.href=authRedirect();}
function signOut(){localStorage.removeItem(PATNEX_AUTH_KEY);location.href="login.html";}
const navGroups = [
  ["Workspace", ["home", "dashboard"]],
  ["Projects", ["my-projects", "new-project", "project-details", "templates"]],
  ["Pattern tools", ["pattern-editor", "measurements", "size-grading", "preview-3d", "pattern-check", "export-print", "ai-assistant"]],
  ["Account", ["profile", "settings", "login"]]
];
const navShapes = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  login: '<path d="M10 17l5-5-5-5m5 5H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>',
  dashboard: '<rect x="3" y="3" width="8" height="8"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="11" width="7" height="10"/><rect x="3" y="14" width="8" height="7"/>',
  "my-projects": '<path d="M3 7h18v14H3zM3 7l2-4h7l2 4"/><path d="M8 11v6m-3-3h6"/>',
  "new-project": '<circle cx="12" cy="12" r="9"/><path d="M12 7v10m-5-5h10"/>',
  "pattern-editor": '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="M14 17h6"/>',
  measurements: '<path d="m4 18 14-14 3 3L7 21z"/><path d="m14 8 2 2m-5 1 2 2m-5 1 2 2"/>',
  "size-grading": '<path d="M4 6h16M4 12h16M4 18h16"/><path d="m8 3-4 3 4 3m8 0 4 3-4 3"/>',
  "preview-3d": '<path d="m12 3 9 5v8l-9 5-9-5V8z"/><path d="m3 8 9 5 9-5m-9 5v8"/>',
  "ai-assistant": '<path d="m12 3 2 6 6 2-6 2-2 7-2-7-6-2 6-2z"/>',
  "pattern-check": '<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>',
  "export-print": '<path d="M12 16V3m-5 5 5-5 5 5"/><path d="M5 13v7h14v-7"/>',
  templates: '<path d="M4 4h7v7H4zM14 4h6v7h-6zM4 14h7v6H4zM14 14h6v6h-6z"/>',
  "project-details": '<path d="M4 3h16v18H4zM8 8h8m-8 4h8m-8 4h5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19 13.5a7 7 0 0 0 0-3l2-1.3-2-3.4-2.3.9a7 7 0 0 0-2.5-1.4L14 3h-4l-.4 2.3a7 7 0 0 0-2.5 1.4l-2.3-.9-2 3.4 2 1.3a7 7 0 0 0 0 3l-2 1.3 2 3.4 2.3-.9a7 7 0 0 0 2.5 1.4L10 21h4l.4-2.3a7 7 0 0 0 2.5-1.4l2.3.9 2-3.4z"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>'
};
const icon = id => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${navShapes[id]||""}</svg>`;
const jacket = () => `<svg viewBox="0 0 250 300" role="img" aria-label="Olive military field jacket illustration"><defs><linearGradient id="bcloth" x1="0" x2="1"><stop stop-color="#827354"/><stop offset=".55" stop-color="#625940"/><stop offset="1" stop-color="#464333"/></linearGradient><linearGradient id="bsleeve"><stop stop-color="#71674a"/><stop offset="1" stop-color="#4c4937"/></linearGradient></defs><path d="m80 36 22-12h46l22 12 29 22 26 22-22 36-18-12-1 155H66L65 104l-18 12-22-36 26-22z" fill="url(#bcloth)" stroke="#72654b" stroke-width="2"/><path d="m78 40-26 24-19 18 15 25 20-15 1 146-19 11 4 16h36l5-169 30 26 30-26 5 169 4-16-19-11 1-146 20 15 15-25-19-18-26-24-23-8-23 25-23-25z" fill="url(#bsleeve)" stroke="#8c7e5d" stroke-width="1.5"/><path d="m102 28 23 23 23-23-9 43-14 12-14-12z" fill="#454131" stroke="#a3926d" stroke-width="1.5"/><path d="M125 51v208M110 78l15 16 15-16M102 99l23 10 23-10" fill="none" stroke="#a99870" stroke-width="1.5"/><path d="m75 109 36 5-4 49-33-5zm64 5 36-5 1 49-34 5z" fill="#5e563d" stroke="#a99870" stroke-width="1.5"/><path d="m78 115 15 12 14-12m33 0 15 12 15-12M71 214h108M65 248h120" fill="none" stroke="#ad9d75" stroke-width="1.4"/><g fill="#ceb876" stroke="#575039"><circle cx="125" cy="112" r="3.5"/><circle cx="125" cy="137" r="3.5"/><circle cx="125" cy="162" r="3.5"/><circle cx="125" cy="187" r="3.5"/><circle cx="125" cy="212" r="3.5"/></g><path d="M63 78h-10m144 0h-10" stroke="#c3b48e" stroke-width="2"/></svg>`;
const patterns = () => `<svg viewBox="0 0 760 470" role="img" aria-label="Technical pattern pieces on a precise drafting grid"><g fill="#f5f2ef" fill-opacity=".035" stroke="#d2cdca" stroke-width="2"><path d="M91 62Q142 39 193 62l27 25-13 92-6 94-26 31H99l-26-31-5-94-13-92z"/><path d="M258 60q49-22 98 0l26 25-10 93-3 95-25 32h-76l-25-32-4-95-10-93z"/><path d="M443 74q-31 15-38 55l-26 119 18 11 51-90 15-61z"/><path d="M520 74q31 15 38 55l26 119-18 11-51-90-15-61z"/><path d="M627 57l60 3-8 45-53-1-20-17z"/><path d="M91 283h76l20 31-4 94H83l-3-94zM222 284h76l22 30-4 94h-99l-3-94z"/><path d="M329 337h79v68h-79zM430 337h77v68h-77z"/></g><g fill="none" stroke="#e77958" stroke-width="1.5" stroke-dasharray="5 4"><path d="M81 69Q142 47 203 69M251 68q56-20 111 0M82 278h108M214 278h111"/></g><g fill="#e77958"><circle cx="73" cy="87" r="4"/><circle cx="207" cy="87" r="4"/><circle cx="70" cy="250" r="4"/><circle cx="201" cy="250" r="4"/><circle cx="244" cy="86" r="4"/><circle cx="379" cy="86" r="4"/></g><g fill="#a6a2a0" font-family="Arial" font-size="11"><text x="115" y="54">FRONT BODICE</text><text x="274" y="53">BACK BODICE</text><text x="445" y="60">SLEEVE</text><text x="630" y="48">COLLAR</text><text x="104" y="426">FRONT PANEL</text><text x="242" y="426">BACK PANEL</text></g><g fill="none" stroke="#a6a2a0"><path d="M54 73v181m-4-181h8m-8 181h8M232 70v181m-4-181h8m-8 181h8"/></g></svg>`;
const bodyFigure = () => `<svg viewBox="0 0 280 420" role="img" aria-label="Body measurement figure with labeled measurement lines"><g fill="#c8bfb2" stroke="#8d8579" stroke-width="1.5"><circle cx="140" cy="39" r="24"/><path d="M119 68q21-12 42 0l25 30-11 95-10 39 19 104h-28l-16-78-16 78H96l20-104-10-39-11-95z"/><path d="m102 85-30 19-36 105 18 9 48-81 12-32zm76 0 30 19 36 105-18 9-48-81-12-32z"/></g><g fill="none" stroke="#e77958" stroke-width="1.5" stroke-dasharray="4 3"><path d="M108 104q32 18 64 0M104 125q36 19 72 0M99 156h82M105 185h70M103 215h74M83 113 61 177M197 113l22 64"/></g><g fill="#9e4d38" font-family="Arial" font-size="9"><text x="193" y="107">CHEST</text><text x="191" y="159">WAIST</text><text x="191" y="188">HIP</text><text x="20" y="143">SLEEVE</text><text x="124" y="235">TORSO</text></g></svg>`;
const piece = title => `<div class="art">${title.includes("Pattern")||title.includes("Collar")?patterns():jacket()}</div>`;
const project = (name,category,date,state="In progress") => `<a class="project-card" href="project-details.html">${piece(name)}<div class="project-info"><div class="between"><strong>${name}</strong><span class="badge ${state==="Ready"?"good":"coral"}">${state}</span></div><small>${category} · Updated ${date}</small><div class="project-meta"><span class="tiny muted">Project · ${category.match(/(\d+)\s+pieces/)?.[1] || "6"} pattern pieces</span><span class="tiny" style="color:var(--coral)">Open →</span></div></div></a>`;
const head = (kicker,title,subtitle,actions="") => `<div class="pagehead"><div><div class="kicker">${kicker}</div><h1>${title}</h1><p class="subhead">${subtitle}</p></div><div class="row">${actions}</div></div>`;
const stat = (label,value,note) => `<div class="stat"><span>${label}</span><strong>${value}</strong><em>${note}</em></div>`;
const table = (headers,rows) => `<div class="table-scroll"><table><thead><tr>${headers.map(x=>`<th>${x}</th>`).join("")}</tr></thead><tbody>${typeof rows==="string"?rows:rows.map(row=>typeof row==="string"?row:`<tr>${row.map(x=>`<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const pages = {
  dashboard: () => `${head("PATNEX / Studio overview","Good evening, Ruba","Design. Develop. Perfect.",'<a class="btn primary" href="new-project.html">＋ New project</a>')}<div class="stats">${stat("Active projects","12","06 in progress")}${stat("Ready to export","08","All checks passed")}${stat("Studio time","24h","This week")}${stat("Saved templates","16","Across 6 categories")}</div><div class="two"><section class="panel"><div class="panel-hd"><h2>Continue in studio</h2><span class="eyebrow">QUICK ACCESS</span></div><div class="panel-bd three"><a class="panel panel-bd" href="pattern-editor.html"><span class="kicker">01 / DRAFT</span><h3 style="margin-top:10px">Open pattern editor</h3><p class="tiny muted">Military Jacket · edited today</p></a><a class="panel panel-bd" href="templates.html"><span class="kicker">02 / START</span><h3 style="margin-top:10px">Browse templates</h3><p class="tiny muted">Professional base patterns</p></a><a class="panel panel-bd" href="ai-assistant.html"><span class="kicker">03 / CONCEPT</span><h3 style="margin-top:10px">Concept assistant</h3><p class="tiny muted">Sample design workflow</p></a></div></section><section class="panel"><div class="panel-hd"><h2>Studio hours</h2><span class="badge coral">+18% this week</span></div><div class="panel-bd"><div class="between small"><span class="muted">12.5 h recorded</span><b>Weekly focus</b></div><div style="display:flex;align-items:end;gap:8px;height:105px;padding:12px 5px 0">${[35,55,42,78,50,91,62].map((v,i)=>`<i style="height:${v}%;flex:1;background:${i===5?"var(--coral)":"#b8b0a4"}"></i>`).join("")}</div><div class="between tiny muted"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span></div></div></section></div><section class="panel" style="margin-top:12px"><div class="panel-hd"><div><h2>Recent projects</h2><span class="eyebrow">YOUR LATEST PATTERN WORK</span></div><a class="tiny" style="color:var(--coral-dark)" href="my-projects.html">View project library →</a></div><div class="panel-bd project-grid">${project("Military Jacket","Outerwear","today")}${project("Trousers Pattern","Bottoms","yesterday","Ready")}${project("Spirit Parka","Outerwear","2 days ago")}</div></section>`,
  "my-projects": () => {
    const actions='<a class="btn primary" href="new-project.html">＋ Create project</a><button class="btn" type="button" data-import-project>Import JSON</button><input type="file" accept="application/json,.json" data-import-file hidden>';
    return `${head("Library / Patterns","My Projects","Manage PATNEX projects and open independent pattern workspaces.",actions)}<div class="chip-row"><input class="control" style="max-width:235px" placeholder="Search projects…" data-project-search><select class="control" data-project-sort style="width:auto;margin-left:auto"><option value="modified">Recently modified</option><option value="name">Project name</option><option value="created">Created date</option></select></div><div class="project-grid" data-project-list></div><div class="empty-state" data-project-empty hidden>No projects match the current view. Create or import a project.</div>`;
  },
  "new-project": () => `${head("Studio / Create","New Project","Create an independent PATNEX pattern project.")}<section class="panel project-create-panel"><div class="panel-hd"><h2>Project specification</h2><span class="badge">Saved locally</span></div><form class="panel-bd grid" data-create-project-form><div class="field"><label for="project-name">Project name *</label><input id="project-name" class="control" name="name" required placeholder="Military Field Shirt"></div><div class="field"><label for="project-description">Description</label><textarea id="project-description" class="control" name="description" placeholder="Garment category, intended use, and construction notes."></textarea></div><div class="two"><div class="field"><label for="project-category">Garment category</label><select id="project-category" class="control" name="category"><option>Military field shirt</option><option>Tactical trousers</option><option>Military jacket</option><option>Uniform vest</option><option>Field uniform</option><option>Utility coverall</option></select></div><div class="field"><label for="project-base-size">Base size</label><select id="project-base-size" class="control" name="baseSize"><option>S</option><option selected>M</option><option>L</option><option>XL</option></select></div></div><p class="form-feedback" data-create-project-feedback role="status" hidden></p><div class="between"><span class="tiny muted">New projects are isolated and saved locally.</span><button type="submit" class="btn primary">Create & open project →</button></div></form></section>`,
  "pattern-editor": () => `${head("Drafting / Military Jacket","Military Jacket","Pattern development · Base size M · Version 1.4",'<a class="btn sm" href="measurements.html">Measurements</a><a class="btn primary sm" href="export-print.html">Export pattern</a>')}<div class="tool-layout"><aside class="tool-rail" aria-label="Drafting tools">${["↖","•","／","⌒","↔","⌁","T","✥","▤"].map((x,i)=>`<button class="tool ${i===0?"active":""}" aria-label="${["Select","Point","Line","Curve","Measure","Notch","Text","Pan","Layers"][i]}" title="${["Select","Point","Line","Curve","Measure","Notch","Text","Pan","Layers"][i]}">${x}</button>`).join("")}</aside><section class="workarea"><div class="workbar"><span class="tiny muted">PATTERN / MJ-01</span><b class="small">FRONT + BACK PANELS</b><span style="flex:1"></span><button class="btn sm">−</button><span class="tiny">100%</span><button class="btn sm">＋</button><button class="btn sm">2D</button><button class="btn sm">3D</button><button class="btn sm">↶</button></div><div class="drafting">${patterns()}</div></section><aside class="properties"><div class="prop-group"><div class="between"><h3>Piece properties</h3><span class="badge coral">Selected</span></div><div class="prop-row"><span>Piece name</span><b>Front bodice</b></div><div class="prop-row"><span>Piece ID</span><b>MJ-FR-01</b></div><div class="prop-row"><span>Base size</span><b>M · US 38</b></div></div><div class="prop-group"><h3>Measurements · cm</h3><div class="field" style="margin-top:10px"><label>Chest width</label><input class="control" value="54.0 cm"></div><div class="field" style="margin-top:9px"><label>Body length</label><input class="control" value="72.5 cm"></div><div class="field" style="margin-top:9px"><label>Shoulder</label><input class="control" value="46.0 cm"></div></div><div class="prop-group"><h3>Construction settings</h3><label class="checkline"><input type="checkbox" checked> Seam allowance <span style="margin-left:auto">1.0 cm</span></label><label class="checkline"><input type="checkbox" checked> Grain line</label><label class="checkline"><input type="checkbox"> Show notches</label><label class="checkline"><input type="checkbox" checked> Piece labels</label></div><div class="prop-group"><h3>Layers</h3><div class="prop-row"><span>◉ Outer shell</span><b>Visible</b></div><div class="prop-row"><span>◉ Seam allowance</span><b>Visible</b></div></div></aside></div>`,
  measurements: () => `${head("Fit / Spec sheet","Measurements","Garment specification · Base body size M",'<button class="btn">＋ Add measurement</button><button class="btn primary">Save measurements</button>')}<div class="two"><section class="panel"><div class="panel-hd"><div><h2>Body reference</h2><span class="eyebrow">BASE BODY · M</span></div><select class="control" style="width:auto"><option>Centimeters (cm)</option><option>Inches (in)</option></select></div><div class="measure-stage">${bodyFigure()}</div><div class="panel-bd between"><span class="tiny muted">Reference figure · not to scale</span><span class="badge coral">6 measurements</span></div></section><div class="grid"><section class="panel"><div class="panel-hd"><h2>Point-of-measure table</h2><span class="eyebrow">GARMENT EASE INCLUDED</span></div>${table(["Measurement","Body (cm)","Garment (cm)","Ease"],[["Chest",'96.0','108.0','+12.0'],["Waist",'82.0','100.0','+18.0'],["Hip",'98.0','106.0','+8.0'],["Shoulder",'44.0','46.0','+2.0'],["Sleeve length",'62.0','64.0','+2.0'],["Body length",'—','72.5','—']])}<div class="panel-bd"><div class="note">Sample values for the academic prototype. Confirm measurements against the fit model.</div></div></section><section class="panel"><div class="panel-hd"><h2>Fit notes</h2><span class="badge good">Updated today</span></div><div class="panel-bd"><textarea class="control">Relaxed fit through chest and waist. Allow room for a mid-layer. Shoulder seam aligned to natural shoulder point.</textarea><div class="row" style="margin-top:9px"><span class="badge">Relaxed fit</span><span class="badge">Layering ease</span><span class="badge">Regular length</span></div></div></section></div></div>`,
  "size-grading": () => `${head("Grading / Size range","Size Grading","Standard increments · Base size M",'<button class="btn">＋ Add size</button><button class="btn primary">Apply grading</button>')}<div class="stats">${stat("Base size","M","US 38 · EU 48")}${stat("Size range","XS—XXL","7 graded sizes")}${stat("Rule set","Standard","Balanced grade")}${stat("Pattern pieces","08","All pieces included")}</div><div class="two"><section class="panel"><div class="panel-hd"><h2>Grading increment matrix</h2><span class="eyebrow">JACKET BODY · CM</span></div>${table(["Point of measure","XS","S","M · BASE","L","XL"],[["Chest circumference","96","102","108","114","120"],["Body length","68.5","70.5","72.5","74.5","76.5"],["Shoulder width","42","44","46","48","50"],["Sleeve length","60","62","64","66","68"],["Hem circumference","100","106","112","118","124"]])}<div class="panel-bd"><div class="note">Grade values shown are prototype data. Review fit and construction before production.</div></div></section><section class="panel"><div class="panel-hd"><div><h2>Nested piece view</h2><span class="eyebrow">FRONT BODICE · 7 SIZES</span></div><span class="badge good">Aligned</span></div><div class="drafting" style="height:350px;min-height:280px">${patterns()}</div><div class="panel-bd row">${["XS","S","M","L","XL","XXL"].map(x=>`<span class="badge ${x==="M"?"coral":""}">${x}</span>`).join("")}</div></section></div>`,
  "preview-3d": () => `${head("Design review / Garment inspection","3D Garment Preview","Explore individual Saudi-inspired military garment concepts. Illustrative geometry only; not official specifications.",'<span class="badge warn" data-3d-project-badge>Concept preview</span><a class="btn primary" href="project-details.html">Project details →</a>')}<div class="garment-3d-layout"><section class="panel garment-3d-panel"><div class="garment-selector" role="group" aria-label="Select a garment"><button type="button" class="garment-choice active" data-3d-garment="shirt" aria-pressed="true">Shirt</button><button type="button" class="garment-choice" data-3d-garment="trousers" aria-pressed="false">Trousers</button><button type="button" class="garment-choice" data-3d-garment="vest" aria-pressed="false">Vest</button></div><div class="panel-hd garment-view-hd"><div><h2 data-3d-garment-title>Field shirt</h2><span class="eyebrow" data-3d-project-name>Concept garment · isolated view</span></div><div class="row"><button type="button" class="btn sm" data-camera-view="front">Front</button><button type="button" class="btn sm" data-camera-view="back">Back</button><button type="button" class="btn sm" data-camera-view="side">Side</button><button type="button" class="btn sm" data-camera-reset>Reset</button></div></div><div class="garment-3d-stage" data-garment-3d-stage><canvas data-garment-3d-canvas aria-label="Interactive isolated 3D military shirt concept"></canvas><div class="garment-3d-loading" data-garment-3d-loading>Preparing garment concept…</div><div class="garment-3d-error" data-garment-3d-error hidden></div></div><div class="panel-bd between garment-view-note"><span class="tiny muted">Drag to rotate · wheel or pinch to zoom</span><span class="tiny muted">Procedural concept mesh · not a production garment asset</span></div></section><div class="grid garment-3d-specs"><section class="panel"><div class="panel-hd"><h2>Material specification</h2><span class="badge" data-3d-material-badge>Heavy cotton twill</span></div><div class="panel-bd grid"><div class="field"><label for="3d-fabric">Fabric</label><select id="3d-fabric" class="control" data-3d-fabric><option value="cotton">Cotton twill</option><option value="ripstop">Ripstop weave</option><option value="canvas">Canvas</option><option value="wool">Wool blend</option></select></div><div class="field"><label>Colorway</label><div class="row garment-colors"><button type="button" class="garment-swatch active" data-3d-color="#514a36" aria-label="Olive field"></button><button type="button" class="garment-swatch" data-3d-color="#292b2a" aria-label="Black olive"></button><button type="button" class="garment-swatch" data-3d-color="#8b6f56" aria-label="Desert tan"></button><button type="button" class="garment-swatch" data-3d-color="#6d7862" aria-label="Sage"></button><span class="small muted" data-3d-color-name>Olive field · 04</span></div></div><div class="field"><label>Camouflage</label><button type="button" class="chip" data-3d-camo aria-pressed="false">Saudi-inspired desert pattern</button></div><div class="field"><label>Finish</label><div class="row garment-finishes"><button type="button" class="chip active" data-3d-finish="matte">Matte</button><button type="button" class="chip" data-3d-finish="washed">Washed</button><button type="button" class="chip" data-3d-finish="waxed">Waxed</button></div></div><hr style="width:100%;border:0;border-top:1px solid var(--line)"><div class="between small"><span class="muted">Weight</span><b data-3d-weight>320 gsm</b></div><div class="between small"><span class="muted">Texture</span><b data-3d-texture>Diagonal twill</b></div><div class="between small"><span class="muted">Color</span><b data-3d-color-spec>Olive field · 04</b></div><div class="between small"><span class="muted">Finish</span><b data-3d-finish-spec>Matte</b></div></div></section><section class="panel"><div class="panel-hd"><h2>Garment details</h2><span class="eyebrow" data-3d-details-title>FIELD SHIRT</span></div><div class="panel-bd grid garment-detail-list" data-3d-details><div class="row small"><span class="garment-detail-mark">01</span>Stand collar and front placket</div><div class="row small"><span class="garment-detail-mark">02</span>Chest and sleeve utility pockets</div><div class="row small"><span class="garment-detail-mark">03</span>Shoulder tabs and reinforced seams</div><div class="row small"><span class="garment-detail-mark">04</span>Insignia attachment areas</div></div></section></div></div>`,
  "ai-assistant": () => `${head("Concept / Sample workflow","AI Assistant","Sample design conversation · no AI service is connected.",'<span class="badge warn">Illustrative responses</span>')}<div class="two"><section class="panel"><div class="panel-hd"><div><h2>Design conversation</h2><span class="eyebrow">MILITARY JACKET · SAMPLE SESSION</span></div><button class="btn sm">＋ New chat</button></div><div class="panel-bd conversation"><div class="bubble user">Create a modern field jacket pattern with a relaxed fit, four utility pockets, and an adjustable hem.</div><div class="bubble"><b style="color:var(--coral-dark)">PATNEX assistant / sample</b><br>Concept direction for the field jacket:<ul><li>Relaxed body with a slightly dropped shoulder</li><li>Two chest and two lower patch pockets</li><li>Stand collar and button-front closure</li><li>Adjustable cuff tabs and drawcord hem</li></ul>Suggested foundation: Military Jacket base template, size M.</div><div class="row"><input class="control" placeholder="Describe a garment or feature…"><button class="btn primary">Send ↗</button></div><span class="tiny muted">Prototype only · generated content is sample text.</span></div></section><div class="grid"><section class="panel"><div class="panel-hd"><h2>Design brief</h2><span class="badge coral">Concept v1</span></div><div class="panel-bd grid"><div class="field"><label>Garment type</label><input class="control" value="Field jacket"></div><div class="field"><label>Fit</label><select class="control"><option>Relaxed / layering</option></select></div><div class="field"><label>Design details</label><div class="row"><span class="badge">Utility pockets</span><span class="badge">Stand collar</span><span class="badge">Adjustable hem</span></div></div></div></section><section class="panel"><div class="panel-hd"><h2>Suggested refinements</h2><span class="eyebrow">SAMPLE</span></div><div class="panel-bd grid">${["Add 2 cm chest ease for layering","Reinforce lower pocket corners","Consider a two-piece sleeve"].map(x=>`<div class="between small"><span>✧ &nbsp;${x}</span><button class="btn sm">＋ Add</button></div>`).join("")}</div></section><section class="panel"><div class="panel-hd"><h2>Sample files</h2></div><div class="panel-bd grid">${["Concept sketch · PNG","Military Jacket base · PAT","Design brief · PDF"].map(x=>`<div class="between small"><span>▧ &nbsp;${x}</span><span class="muted">Sample ↗</span></div>`).join("")}</div></section></div></div>`,
  "pattern-check": () => `${head("Quality / Validation","Pattern Check","Construction review for Military Jacket · Size M",'<button class="btn">Run checks again</button><a class="btn primary" href="export-print.html">Continue to export →</a>')}<div class="stats">${stat("Overall status","Ready","6 checks passed")}${stat("Pattern pieces","08 / 08","All pieces present")}${stat("Seam allowance","100%","Consistent coverage")}${stat("File readiness","92%","2 suggestions")}</div><div class="two"><section class="panel"><div class="panel-hd"><div><h2>Pattern layout</h2><span class="eyebrow">MILITARY JACKET / SIZE M</span></div><span class="badge good">Checks passed</span></div><div class="drafting" style="height:380px;min-height:330px">${patterns()}</div><div class="panel-bd row"><span class="badge">8 pieces</span><span class="badge">Scale 1:1</span><span class="badge">Seam allowance 1 cm</span></div></section><div class="grid"><section class="panel"><div class="panel-hd"><h2>Validation checklist</h2><span class="badge good">6 passed · 2 notes</span></div><div class="panel-bd">${[["good","All pattern pieces have labels"],["good","Grain lines are defined"],["good","Seam allowance is consistent"],["good","No open contour endpoints"],["good","Notches are paired correctly"],["good","Base size measurements present"],["warn","Pocket placement is close to seam"],["warn","Add fabric direction note"]].map(x=>`<div class="checkrow"><span class="checkmark ${x[0]==="warn"?"warn":""}">${x[0]==="warn"?"!":"✓"}</span><div><b class="small">${x[1]}</b><div class="tiny muted" style="margin-top:4px">${x[0]==="warn"?"Review suggested before export":"No action required"}</div></div></div>`).join("")}</div></section><section class="panel"><div class="panel-hd"><h2>Issue detail</h2><span class="badge warn">Suggestion</span></div><div class="panel-bd"><div class="note">Lower pocket sits 1.2 cm from the side seam. Confirm seam clearance before production.</div><div class="row" style="margin-top:10px"><a class="btn sm" href="pattern-editor.html">Zoom in editor</a><a class="btn sm" href="pattern-editor.html">Open editor</a></div></div></section></div></div>`,
  "export-print": () => `${head("Production / Output","Export & Print","Prepare physical-scale SVG and printable tiled layouts.",'<button class="btn sm" type="button" data-export-json>Download project JSON</button><span class="badge warn" data-export-calibration-badge>Calibration check required</span>')}<div class="export-layout"><section class="panel export-config"><div class="panel-hd"><h2>Export specification</h2><label class="field export-project-picker"><span class="sr-only">Project to export</span><select class="control" data-export-project-select aria-label="Project to export"></select></label></div><div class="panel-bd export-config-grid">
      <div class="two"><div class="field"><label for="export-format">Format</label><select id="export-format" class="control" data-export-format><option value="svg">SVG</option><option value="pdf">PDF / browser print</option><option value="json">JSON project</option></select></div><div class="field"><label for="export-piece-range">Pieces</label><select id="export-piece-range" class="control" data-export-piece-range><option value="all">All pieces</option><option value="selected">Selected piece</option></select></div></div>
      <div class="field"><label for="export-selected-piece">Selected piece</label><select id="export-selected-piece" class="control" data-export-selected-piece></select></div>
      <div class="two"><div class="field"><label for="export-size">Size</label><select id="export-size" class="control" data-export-size></select></div><div class="field"><label for="export-scale">Print scale</label><select id="export-scale" class="control" data-export-scale><option value="100">100% · true scale</option><option value="50">50% · preview only</option></select></div></div>
      <div class="two"><div class="field"><label for="export-paper">Paper size</label><select id="export-paper" class="control" data-export-paper><option value="a4">A4 · 210 × 297 mm</option><option value="letter">US Letter · 8.5 × 11 in</option><option value="a3">A3 · 297 × 420 mm</option></select></div><div class="field"><label for="export-overlap">Tile overlap (mm)</label><input id="export-overlap" class="control" type="number" min="0" max="50" step="5" value="10" data-export-overlap></div></div>
      <label class="checkline"><input type="checkbox" checked data-export-tiled> Tile pieces larger than one page</label>
      <div class="export-options">${[["seam","Seam allowance"],["features","Pattern features"],["labels","Labels"],["measurements","Measurements"],["annotations","Annotations"]].map(x=>`<label class="checkline"><input type="checkbox" checked data-export-${x[0]}> ${x[1]}</label>`).join("")}</div>
      <div class="row export-actions"><button class="btn primary" type="button" data-export-run>Export SVG</button><button class="btn" type="button" data-print-calibration>Print 100 mm test square</button></div>
      <div class="export-validation" data-export-validation><b>Validation</b><div data-export-warnings>Checking project readiness…</div></div>
    </div></section>
    <section class="panel export-preview-panel"><div class="panel-hd"><div><h2>Export preview</h2><span class="eyebrow" data-export-preview-meta>PHYSICAL DIMENSIONS</span></div><span class="badge good" data-export-page-count>0 pages</span></div><div class="export-preview" data-export-preview></div><div class="panel-bd between"><span class="tiny muted" data-export-preview-size>Awaiting preview</span><span class="tiny" data-export-preview-scale>Scale 100%</span></div></section></div>`,
  templates: () => `${head("Library / Foundations","Templates","Curated pattern foundations ready for adaptation.",'<span class="badge">16 curated templates</span>')}<div class="chip-row"><input class="control" style="max-width:235px" placeholder="Search pattern library…" data-filter><button class="chip active">All</button><button class="chip">Outerwear</button><button class="chip">Tops</button><button class="chip">Trousers</button><button class="chip">Equipment</button><button class="chip">Details</button></div><div class="template-grid" data-filter-list>${[["Military Jacket","Outerwear"],["Field Shirt","Tops"],["Cargo Trousers","Trousers"],["Tactical Vest","Equipment"],["Baseball Cap","Accessories"],["Stand Collar","Details"],["Utility Pocket","Details"],["Field Jacket","Outerwear"]].map((x,i)=>`<a class="template-card" href="new-project.html">${piece(x[0])}<div class="between"><b class="small">${x[0]}</b><span class="badge">${x[1]}</span></div><p class="tiny muted" style="margin:6px 0">Base size M · ${i%2?6:8} pieces</p><span class="tiny" style="color:var(--coral-dark)">Use as foundation →</span></a>`).join("")}</div>`,
  settings: () => `${head("Studio / Preferences","Settings","Account details and design defaults for your workspace.")}<div class="two"><nav class="settings-tabs"><a class="active">01 &nbsp; Account information</a><a>02 &nbsp; Appearance</a><a>03 &nbsp; Units & standards</a><a>04 &nbsp; File settings</a><a>05 &nbsp; Notifications</a><a>06 &nbsp; Privacy</a></nav><div class="grid"><section class="panel"><div class="panel-hd"><div><h2>Account information</h2><span class="eyebrow">PROFILE DETAILS</span></div><span class="badge good">Up to date</span></div><div class="panel-bd two"><div class="field"><label>Full name</label><input class="control" value="Ruba Aljahed"></div><div class="field"><label>Email address</label><input class="control" value="ruba.aljahed@example.com"></div><div class="field"><label>Workspace</label><input class="control" value="PATNEX Studio"></div><div class="field"><label>Role</label><input class="control" value="Pattern Designer" disabled></div><div class="row" style="grid-column:1/-1"><button class="btn primary">Save changes</button><span class="tiny muted">Prototype form · settings are not persisted</span></div></div></section><section class="panel"><div class="panel-hd"><h2>Workspace defaults</h2></div><div class="panel-bd grid"><div class="between"><div><b class="small">Appearance</b><div class="tiny muted">Refined Technical Studio</div></div><span class="badge coral">Stone</span></div><div class="between"><div><b class="small">Measurement units</b><div class="tiny muted">New project default</div></div><select class="control" style="width:130px"><option>Centimeters</option><option>Inches</option></select></div><div class="between"><div><b class="small">Design updates</b><div class="tiny muted">Product and studio news</div></div><input type="checkbox" checked aria-label="Design updates enabled"></div></div></section></div></div>`,
  "project-details": () => `${head("Library / Project record","Military Jacket","Modern utility field jacket · Last edited today at 2:14 PM.",'<a class="btn" href="pattern-editor.html">Open pattern editor ↗</a><button class="btn primary">Share project</button>')}<div class="two"><section class="panel"><div class="garment-stage" style="min-height:370px">${jacket()}</div><div class="panel-bd row"><span class="badge">Outerwear</span><span class="badge">Base size M</span><span class="badge coral">In progress</span></div></section><div class="grid"><section class="panel"><div class="panel-hd"><h2>Project specification</h2><button class="btn sm">Edit details</button></div><div class="panel-bd"><div class="prop-row"><span>Category</span><b>Military / Field jacket</b></div><div class="prop-row"><span>Created</span><b>Oct 08, 2026</b></div><div class="prop-row"><span>Last modified</span><b>Today, 2:14 PM</b></div><div class="prop-row"><span>Pattern pieces</span><b>8 pieces</b></div><div class="prop-row"><span>Current version</span><b>v1.4</b></div><div class="prop-row"><span>Owner</span><b>Ruba Aljahed</b></div></div></section><section class="panel"><div class="panel-hd"><h2>Associated files</h2><button class="btn sm">＋ Add file</button></div><div class="panel-bd grid">${[["⌘","Military_Jacket_v1-4.pat","Updated today · 248 KB"],["▧","Jacket_concept.png","Oct 21 · 1.8 MB"],["▤","Tech_notes.pdf","Oct 18 · 420 KB"]].map(x=>`<div class="between"><div class="row"><span style="color:var(--coral-dark)">${x[0]}</span><div><b class="small">${x[1]}</b><div class="tiny muted">${x[2]}</div></div></div><span class="tiny muted">•••</span></div>`).join("")}</div></section><section class="panel"><div class="panel-hd"><h2>Notes & revision history</h2><a class="tiny">All revisions →</a></div><div class="panel-bd"><p class="small muted">Relaxed field jacket with four utility pockets. Check pocket clearance before final export.</p><div class="activity"><span class="activity-icon">↻</span><div><b class="small">Version 1.4</b><div class="tiny muted">Updated sleeve shape · Today</div></div></div><div class="activity"><span class="activity-icon">＋</span><div><b class="small">Version 1.3</b><div class="tiny muted">Added lower pockets · Oct 21</div></div></div></div></section></div></div>`,
  profile: () => `${head("Account / Designer","Profile","Your design work and recent activity in PATNEX.",'<button class="btn">Edit profile</button>')}<section class="panel" style="margin-bottom:12px"><div class="panel-bd row"><div class="avatar" style="width:52px;height:52px;font-size:18px">R</div><div style="flex:1"><h2 style="font-size:16px">Ruba Aljahed</h2><p class="tiny muted" style="margin:4px 0">Pattern Designer · PATNEX Studio</p><span class="badge coral">Member since October 2025</span></div><a class="btn" href="settings.html">⚙ Account settings</a></div></section><div class="stats">${stat("Total projects","24","6 categories")}${stat("Completed","16","Ready to export")}${stat("Shared","08","Collaborative designs")}${stat("Templates used","12","In active projects")}</div><div class="two"><section class="panel"><div class="panel-hd"><h2>Recent studio activity</h2><a class="tiny">Activity log →</a></div><div class="panel-bd">${[["⌘","Updated Military Jacket pattern","Today · 2:14 PM"],["⇧","Exported Cargo Trousers tech pack","Yesterday · 4:32 PM"],["＋","Created Field Shirt project","Oct 21 · 10:05 AM"],["✓","Completed Tactical Vest grading","Oct 19 · 3:18 PM"]].map(x=>`<div class="activity"><span class="activity-icon">${x[0]}</span><div><b class="small">${x[1]}</b><div class="tiny muted">${x[2]}</div></div></div>`).join("")}</div></section><section class="panel"><div class="panel-hd"><h2>Recent projects</h2><a class="tiny" href="my-projects.html">View library →</a></div><div class="panel-bd project-grid">${project("Military Jacket","Outerwear","today")}${project("Trousers Pattern","Bottoms","yesterday","Ready")}</div></section></div>`
};
function escapeStudioHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}
function getStudioProjects() {
  if (!window.PATNEX_PROJECTS) return [];
  return [...(window.PATNEX_PROJECTS.loadRegistry().projects || [])]
    .sort((a,b) => new Date(b.lastModified || b.createdAt) - new Date(a.lastModified || a.createdAt));
}
function projectPatternPieceCount(project) {
  const pieces=project?.data?.["patnex-version-b-geometry-v1"]?.pieces;
  return Array.isArray(pieces)?pieces.filter(piece=>Array.isArray(piece?.vertices)&&piece.vertices.filter(vertex=>vertex?.kind!=="control").length>=2).length:0;
}
function projectArtwork(project, homePreview = false) {
  const pieces=project?.data?.["patnex-version-b-geometry-v1"]?.pieces;
  const outlines=Array.isArray(pieces)?pieces.slice(0,6).map(piece=>{
    const vertices=(Array.isArray(piece?.vertices)?piece.vertices:[]).filter(point=>point?.kind!=="control"&&Number.isFinite(Number(point?.x))&&Number.isFinite(Number(point?.y)));
    if(vertices.length<2)return null;
    return{piece,vertices};
  }).filter(Boolean):[];
  if(!outlines.length){
    if(!homePreview){
      const projectDescription=[project?.name,project?.category,project?.description].filter(Boolean).join(" ");
      if(/military|uniform|jacket/i.test(projectDescription)){
        return `<div class="project-art-fallback has-reference" role="img" aria-label="Illustrative uniform reference artwork; no saved pattern geometry"><img src="../assets/images/home-uniform-hero.png" alt=""><span class="reference-art-tag">REFERENCE ART</span><small>No saved pattern geometry</small></div>`;
      }
    }
    return `<div class="project-art-fallback" role="img" aria-label="No saved pattern geometry"><span>${icon("pattern-editor")}</span><small>No saved geometry</small></div>`;
  }
  const points=outlines.flatMap(outline=>outline.vertices);
  const xs=points.map(point=>Number(point.x)),ys=points.map(point=>Number(point.y));
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const margin=Math.max(maxX-minX,maxY-minY,1)*.08;
  const width=Math.max(maxX-minX+margin*2,1),height=Math.max(maxY-minY+margin*2,1);
  const paths=outlines.map(({piece,vertices},index)=>{
    const d=vertices.map((point,pointIndex)=>`${pointIndex?"L":"M"} ${Number(point.x)} ${Number(point.y)}`).join(" ")+(piece?.closed===false?"":" Z");
    return `<path class="pattern-preview-piece piece-${index%3}" d="${d}"/>`;
  }).join("");
  return `<svg class="pattern-preview-svg" viewBox="${minX-margin} ${minY-margin} ${width} ${height}" role="img" aria-label="Saved pattern geometry for ${escapeStudioHtml(project.name||"project")}"><title>Saved pattern geometry</title>${paths}</svg>`;
}
function homeProjectCards(projects) {
  if (!projects.length) {
    return '<div class="home-project-empty"><span class="home-empty-mark">＋</span><div><b>No projects yet</b><p>Create a project to begin your pattern work. Your projects remain saved in this browser.</p></div><a class="btn primary sm" href="new-project.html">Create project</a></div>';
  }
  return projects.map(project => {
    const name=escapeStudioHtml(project.name || "Untitled project");
    const category=escapeStudioHtml(project.category || "Pattern project");
    const status=escapeStudioHtml(project.status || "Draft");
    const id=escapeStudioHtml(project.id);
    const modified=new Date(project.lastModified || project.createdAt);
    const date=Number.isNaN(modified.getTime()) ? "Date unavailable" : modified.toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
    const pieceCount=projectPatternPieceCount(project);
    const statusClass=/ready|complete/i.test(status) ? "good" : /review|warning/i.test(status) ? "warn" : "coral";
    const pieceLabel=pieceCount===1?"pattern piece":"pattern pieces";
    const details=pieceCount?`${pieceCount} ${pieceLabel} · Updated ${escapeStudioHtml(date)}`:`${category} · Updated ${escapeStudioHtml(date)}`;
    return `<article class="home-project-card"><div class="home-project-art">${projectArtwork(project,true)}<span class="badge ${statusClass} home-project-status">${status}</span></div><div class="home-project-copy"><div class="between"><strong>${name}</strong><button class="home-project-open" type="button" aria-label="Open ${name} in editor" data-home-open-project="${id}">•••</button></div><p>${details}</p></div></article>`;
  }).join("");
}
function projectDateLabel(value) {
  const date=new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
}
function homePage() {
  const projects=getStudioProjects();
  const ready=projects.filter(project=>/ready|complete/i.test(project.status||"")).length;
  const drafts=projects.filter(project=>/draft/i.test(project.status||"")).length;
  const inProgress=Math.max(0,projects.length-ready-drafts);
  const pieceCount=projects.reduce((total,project)=>total+projectPatternPieceCount(project),0);
  const recentProjects=projects.slice(0,4);
  const recentLayout=recentProjects.length===1?"is-single":recentProjects.length===0?"is-empty":"";
  const summaryLayout=recentProjects.length===1?"is-single-project":"";
  const stats=[
    ["Projects",projects.length,"my-projects"],
    ["In Progress",inProgress,"pattern-editor"],
    ["Completed",ready,"pattern-check"],
    ["Pattern Pieces",pieceCount,"pattern-editor"]
  ].map(([label,value,id])=>`<div class="home-studio-stat"><span class="home-studio-stat-icon">${icon(id)}</span><strong>${value}</strong><small>${label}</small></div>`).join("");
  return `<div class="home-page home-studio">
    <section class="home-studio-hero">
      <div class="home-studio-copy"><span class="kicker">PATNEX · MILITARY UNIFORM DESIGN</span><h1>Military Uniform<br>Pattern Design<br>Platform</h1><p>Design, edit, grade, and manage military-uniform patterns with precision and efficiency.</p><div class="home-hero-actions"><a class="btn primary" href="new-project.html">＋ New Project</a><a class="btn" href="templates.html">${icon("templates")} Explore Templates</a></div></div>
      <div class="home-studio-art" aria-hidden="true">
        <picture class="home-studio-picture"><img class="home-studio-image" src="../assets/images/home-uniform-hero-scene.png" alt=""></picture>
      </div>
    </section>
    <section class="home-studio-summary ${summaryLayout}" aria-label="Workspace summary">
      <section class="home-studio-workspace"><div class="home-studio-section-heading"><h2>Workspace Overview</h2><a href="dashboard.html">Dashboard <span aria-hidden="true">→</span></a></div><div class="home-studio-stats">${stats}</div></section>
      <section class="home-studio-projects"><div class="home-studio-section-heading"><h2>Recent Projects</h2><a href="my-projects.html">View All <span aria-hidden="true">→</span></a></div><div class="home-project-grid ${recentLayout}">${homeProjectCards(recentProjects)}</div></section>
    </section>
  </div>`;
}
function dashboardPage() {
  const projects=getStudioProjects();
  const ready=projects.filter(project=>/ready|complete/i.test(project.status||"")).length;
  const drafts=projects.filter(project=>/draft/i.test(project.status||"")).length;
  const active=Math.max(0,projects.length-ready-drafts);
  const counts=[drafts,active,ready],total=projects.length;
  let cursor=0;
  const segments=counts.map((count,index)=>{
    const start=cursor;cursor+=total?count/total*100:0;
    return `${["#e77958","#83b6bd","#75b4a2"][index]} ${start}% ${cursor}%`;
  });
  const donut=total?`conic-gradient(${segments.join(",")})`:"conic-gradient(#e8e1db 0 100%)";
  const actions=[
    ["new-project","New Project","new-project.html"],
    ["my-projects","Open Project","my-projects.html"],
    ["templates","Use Template","templates.html"],
    ["ai-assistant","AI Assistant","ai-assistant.html"]
  ].map(([id,title,path])=>`<a class="fabric-action" href="${path}"><span class="fabric-action-icon">${icon(id)}</span><span><b>${title}</b></span></a>`).join("");
  const activity=projects.slice(0,4).map(project=>{
    const name=escapeStudioHtml(project.name||"Untitled project");
    const category=escapeStudioHtml(project.category||"Pattern project");
    const id=escapeStudioHtml(project.id);
    const modified=projectDateLabel(project.lastModified||project.createdAt);
    return `<li class="fabric-activity-item"><span class="fabric-activity-icon">${icon("pattern-editor")}</span><span class="fabric-activity-copy"><b>${name}</b><small>${category} · Updated ${escapeStudioHtml(modified)}</small></span><button type="button" aria-label="Open ${name}" data-home-open-project="${id}">↗</button></li>`;
  }).join("");
  const activityContent=activity?`<ul class="fabric-activity-list">${activity}</ul>`:'<div class="fabric-empty">No project activity is recorded yet. Create a project to begin.</div>';
  return `<div class="dashboard-page elegant-dashboard">
    <section class="fabric-welcome"><div class="fabric-welcome-copy"><h1>Welcome, Ruba</h1><p>Continue your design journey with Patnex.</p></div><div class="fabric-welcome-art" aria-hidden="true"><img src="../assets/images/dashboard-textile-hero.png?v=1" alt=""></div></section>
    <section class="fabric-actions" aria-label="Quick actions">${actions}</section>
    <div class="fabric-dashboard-grid">
      <section class="fabric-panel fabric-project-overview"><div class="fabric-panel-heading"><div><h2>Projects Overview</h2></div><a href="my-projects.html">View All →</a></div><div class="fabric-overview-body"><div class="fabric-donut" role="img" aria-label="${total} saved projects by status" style="--donut:${donut}"><span><strong>${total}</strong><small>Total</small></span></div><ul class="fabric-legend"><li><i class="legend-draft"></i><span>Draft</span><b>${drafts}</b></li><li><i class="legend-active"></i><span>In Progress</span><b>${active}</b></li><li><i class="legend-ready"></i><span>Completed</span><b>${ready}</b></li></ul></div></section>
      <section class="fabric-panel fabric-recent-activity"><div class="fabric-panel-heading"><div><h2>Recent Activity</h2></div><a href="my-projects.html">View All →</a></div>${activityContent}</section>
    </div>
  </div>`;
}
function projectLibraryPage() {
  return `<div class="project-library-page">
    <section class="library-hero"><div class="library-hero-copy"><span class="kicker">PATNEX / PROJECT LIBRARY</span><h1>My Projects</h1><p>Manage, edit, and track your pattern designs.</p></div><div class="library-hero-art" aria-hidden="true">${patterns()}</div><div class="library-hero-actions"><a class="btn primary" href="new-project.html">＋ Create Project</a><button class="btn" type="button" data-import-project>Import JSON</button><input type="file" accept="application/json,.json" data-import-file hidden></div></section>
    <section class="library-toolbar"><div class="library-filters" data-project-filters aria-label="Filter projects"></div><label class="library-sort"><span>Sort by</span><select class="control" data-project-sort aria-label="Sort projects"><option value="modified">Recently Updated</option><option value="name">Project Name</option><option value="created">Created Date</option></select></label></section>
    <label class="library-search"><span>${icon("my-projects")}</span><input class="control" type="search" placeholder="Search projects…" aria-label="Search projects" data-project-search></label>
    <div class="project-grid library-project-grid" data-project-list></div><div class="empty-state" data-project-empty hidden>No projects match these filters. Create or import a project.</div>
  </div>`;
}
function profilePage() {
  const projects=getStudioProjects();
  const ready=projects.filter(project=>/ready|complete/i.test(project.status||"")).length;
  const categories=new Set(projects.map(project=>project.category).filter(Boolean)).size;
  return `${head("Account / Designer","Profile","Your local studio profile and saved project overview.",'<a class="btn" href="settings.html">Profile settings →</a>')}<section class="panel profile-banner"><div class="panel-bd row"><div class="avatar profile-avatar">R</div><div class="profile-banner-copy"><h2>Ruba Aljahed</h2><p class="tiny muted">Pattern Designer · PATNEX Studio</p><span class="badge">Local studio profile</span></div></div></section><section class="stats">${stat("Saved projects",projects.length,"Stored in this browser")}${stat("Ready",ready,"Completed project records")}${stat("Categories",categories,"Distinct saved categories")}${stat("Drafts",projects.filter(project=>/draft/i.test(project.status||"")).length,"Work in progress")}</section><div class="two profile-content"><section class="panel"><div class="panel-hd"><div><h2>Recent projects</h2><span class="eyebrow">LOCAL PROJECT RECORDS</span></div><a class="tiny" href="my-projects.html">View library →</a></div><div class="panel-bd home-project-grid">${homeProjectCards(projects.slice(0,3))}</div></section><section class="panel"><div class="panel-hd"><div><h2>Studio activity</h2><span class="eyebrow">ACTIVITY LOG</span></div></div><div class="panel-bd"><div class="empty-state">No activity log is recorded for these local project records.</div></div></section></div>`;
}
function projectDetailsPage() {
  const project=window.PATNEX_PROJECTS?.activeProject();
  if(!project){
    return `${head("Library / Project record","Project Details","Open a project from your library to view its saved details.")}<div class="empty-state project-details-empty"><p>No active project is selected.</p><div class="row"><a class="btn primary" href="my-projects.html">Open project library</a><a class="btn" href="new-project.html">Create project</a></div></div>`;
  }
  const name=escapeStudioHtml(project.name||"Untitled project");
  const category=escapeStudioHtml(project.category||"Pattern project");
  const baseSize=escapeStudioHtml(project.baseSize||"M");
  const description=escapeStudioHtml(project.description||"No project description has been saved.");
  const status=escapeStudioHtml(project.status||"Draft");
  return `${head("Library / Project record",name,"Project details from the selected local project.",`<a class="btn" href="my-projects.html">All projects</a><button class="btn" type="button" data-download-active-project="${escapeStudioHtml(project.id)}">Download project</button><a class="btn primary" href="pattern-editor.html">Open pattern editor →</a>`)}<div class="project-detail-layout"><section class="panel project-detail-summary"><div class="project-detail-mark">${icon("pattern-editor")}</div><div><span class="kicker">PATNEX PROJECT</span><h2>${name}</h2><p>${description}</p><span class="badge coral">${status}</span></div></section><section class="panel"><div class="panel-hd"><div><h2>Project specification</h2><span class="eyebrow">SAVED PROJECT RECORD</span></div></div><div class="panel-bd project-detail-fields"><div><span>Category</span><b>${category}</b></div><div><span>Base size</span><b>${baseSize}</b></div><div><span>Created</span><b>${escapeStudioHtml(projectDateLabel(project.createdAt))}</b></div><div><span>Last modified</span><b>${escapeStudioHtml(projectDateLabel(project.lastModified))}</b></div></div></section><section class="panel project-detail-next"><div class="panel-hd"><h2>Continue working</h2></div><div class="panel-bd grid"><a class="action-tile" href="pattern-editor.html"><b>Pattern editor</b><small>Open this project in the drafting workspace.</small></a><a class="action-tile" href="measurements.html"><b>Measurements</b><small>Review the measurement workspace.</small></a><a class="action-tile" href="export-print.html"><b>Export & print</b><small>Prepare a project export.</small></a></div></section></div>`;
}
const pageLayouts={home:homePage,dashboard:dashboardPage,"my-projects":projectLibraryPage,profile:profilePage,"project-details":projectDetailsPage};
function brand() {
  const logoSrc="../assets/brand/patnex-logo-transparent.png";
  return `<img class="brand-logo" src="${logoSrc}" alt="PATNEX"><span class="brand-note">PATTERN<br>DESIGN<br>STUDIO</span>`;
}
function setCustomValidityAndReturn(input,message){
  input.setCustomValidity(message);
  input.reportValidity();
  input.addEventListener("input",()=>input.setCustomValidity(""),{once:true});
}
function renderProjectRegistry(root){
  if(!window.PATNEX_PROJECTS)return;
  const list=root.querySelector("[data-project-list]");
  const empty=root.querySelector("[data-project-empty]");
  const search=root.querySelector("[data-project-search]");
  const sort=root.querySelector("[data-project-sort]");
  const filters=root.querySelector("[data-project-filters]");
  if(!list)return;
  let activeFilter=root.dataset.projectRegistryFilter||"all";
  const draw=()=>{
    const all=window.PATNEX_PROJECTS.loadRegistry().projects||[];
    const statuses=[...new Set(all.map(project=>String(project.status||"Draft")))].sort((a,b)=>a.localeCompare(b));
    if(activeFilter!=="all"&&!statuses.some(status=>status.toLowerCase()===activeFilter))activeFilter=root.dataset.projectRegistryFilter="all";
    if(filters){
      filters.innerHTML=`<button type="button" class="chip ${activeFilter==="all"?"active":""}" data-project-filter="all">All Projects <span>${all.length}</span></button>`+
        statuses.map(status=>{
          const key=status.toLowerCase();
          const count=all.filter(project=>String(project.status||"Draft").toLowerCase()===key).length;
          return `<button type="button" class="chip ${activeFilter===key?"active":""}" data-project-filter="${escapeStudioHtml(key)}">${escapeStudioHtml(status)} <span>${count}</span></button>`;
        }).join("");
    }
    let filtered=all.filter(project=>{
      const term=(search?.value||"").trim().toLowerCase();
      const matchesTerm=!term||`${project.name||""} ${project.description||""} ${project.category||""}`.toLowerCase().includes(term);
      return matchesTerm&&(activeFilter==="all"||String(project.status||"Draft").toLowerCase()===activeFilter);
    });
    if(sort?.value==="name")filtered.sort((a,b)=>(a.name||"").localeCompare(b.name||""));
    else if(sort?.value==="created")filtered.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
    else filtered.sort((a,b)=>new Date(b.lastModified)-new Date(a.lastModified));
    list.innerHTML=filtered.map(project=>{
      const id=escapeStudioHtml(project.id);
      const name=escapeStudioHtml(project.name||"Untitled project");
      const category=escapeStudioHtml(project.category||"Pattern project");
      const baseSize=escapeStudioHtml(project.baseSize||"M");
      const status=escapeStudioHtml(project.status||"Draft");
      const created=new Date(project.createdAt);
      const modified=new Date(project.lastModified);
      const createdLabel=Number.isNaN(created.getTime())?"Unknown":created.toLocaleDateString();
      const modifiedLabel=Number.isNaN(modified.getTime())?"Unknown":modified.toLocaleDateString();
      const statusClass=/ready|complete/i.test(status)?"good":/review|warning/i.test(status)?"warn":"coral";
      return `<article class="project-card project-registry-card" data-project-id="${id}">
        <div class="project-card-visual">${projectArtwork(project)}<span class="badge ${statusClass} project-card-status">${status}</span><span class="project-card-size">BASE ${baseSize}</span></div>
        <div class="project-card-body">
          <div class="project-card-heading"><button type="button" class="project-card-title" data-project-details="${id}">${name}</button><details class="project-card-menu"><summary aria-label="Actions for ${name}">•••</summary><div class="project-menu-items"><button type="button" data-rename-project="${id}">Rename</button><button type="button" data-duplicate-project="${id}">Duplicate</button><button type="button" data-export-project="${id}">Export JSON</button><button type="button" class="danger" data-delete-project="${id}">Delete</button></div></details></div>
          <p class="project-card-category">${category}</p>
          <div class="project-card-meta"><span>Created ${escapeStudioHtml(createdLabel)}</span><span>Updated ${escapeStudioHtml(modifiedLabel)}</span></div>
          <div class="project-card-footer"><span>${projectPatternPieceCount(project)} pattern pieces</span><button type="button" class="btn primary sm" data-open-project="${id}">Open project <span aria-hidden="true">→</span></button></div>
        </div>
      </article>`;
    }).join("")+`<a class="project-new-card" href="new-project.html"><span class="project-new-mark" aria-hidden="true">+</span><b>New Project</b><small>Start a new pattern workspace</small></a>`;
    if(empty)empty.hidden=filtered.length>0;
    if(empty)empty.textContent=all.length?"No projects match these filters. Create or import a project.":"Your project library is empty. Create or import a project to get started.";
  };
  draw();
  if(root.dataset.projectRegistryBound)return;
  root.dataset.projectRegistryBound="true";
  root.addEventListener("input",event=>{if(event.target.matches("[data-project-search]"))draw();});
  root.addEventListener("change",event=>{if(event.target.matches("[data-project-sort]"))draw();});
  root.addEventListener("click",event=>{
    const filter=event.target.closest("[data-project-filter]");
    if(filter){activeFilter=root.dataset.projectRegistryFilter=filter.dataset.projectFilter||"all";draw();return;}
    const details=event.target.closest("[data-project-details]");
    if(details&&window.PATNEX_PROJECTS.openProject(details.dataset.projectDetails)){window.location.href="project-details.html";return;}
    const open=event.target.closest("[data-open-project]");
    if(open){window.PATNEX_PROJECTS.openProject(open.dataset.openProject);window.location.href="pattern-editor.html";return;}
    const rename=event.target.closest("[data-rename-project]");
    if(rename){const project=(window.PATNEX_PROJECTS.loadRegistry().projects||[]).find(item=>item.id===rename.dataset.renameProject);if(!project)return;const name=prompt("Rename project",project.name||"");if(name?.trim()&&window.PATNEX_PROJECTS.renameProject(project.id,name))draw();return;}
    const duplicate=event.target.closest("[data-duplicate-project]");
    if(duplicate){const copy=window.PATNEX_PROJECTS.duplicateProject(duplicate.dataset.duplicateProject);if(copy)draw();return;}
    const remove=event.target.closest("[data-delete-project]");
    if(remove){const project=(window.PATNEX_PROJECTS.loadRegistry().projects||[]).find(item=>item.id===remove.dataset.deleteProject);if(project&&confirm(`Delete ${project.name}?`)){window.PATNEX_PROJECTS.deleteProject(project.id);draw();}return;}
    const exportButton=event.target.closest("[data-export-project]");
    if(exportButton){const backup=window.PATNEX_PROJECTS.exportProject(exportButton.dataset.exportProject);if(!backup)return;const blob=new Blob([JSON.stringify(backup,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=`${backup.project.name.replace(/[^a-z0-9]+/gi,"-").toLowerCase()}.patnex.json`;link.click();URL.revokeObjectURL(url);return;}
  });
}
function sidebar(current) {
  const user=currentUser(),initial=(user?.name||"P").trim().charAt(0).toUpperCase();
  const groups=navGroups.map(([label,ids])=>`<section class="nav-group"><h2 class="nav-group-title">${label}</h2><div class="nav-list">${ids.map(id=>{const item=screens.find(screen=>screen[0]===id);return `<a class="nav-link ${id===current?"active":""}" href="${item[3]}" aria-label="${item[1]}" title="${item[1]}" ${id===current?'aria-current="page"':""}>${icon(id)}<span>${item[1]}</span></a>`}).join("")}</div></section>`).join("");
  return `<aside class="sidebar"><a class="brand" href="../index.html" aria-label="PATNEX home">${brand()}</a><div class="side-caption">Studio navigation</div><nav class="nav-groups" aria-label="Main navigation">${groups}</nav><div class="side-bottom"><div class="workspace-label">PATNEX STUDIO · VERSION B_2</div><a class="side-user" href="profile.html" aria-label="${user.name} profile"><span class="avatar">${initial}</span><span class="user-copy"><b>${user.name}</b><small>${user.email}</small></span></a><button class="btn sm" type="button" data-signout style="width:100%;margin-top:8px">Sign out ↗</button></div></aside>`;
}
function topbar(title) {
  const user=currentUser(),initial=(user?.name||"P").trim().charAt(0).toUpperCase();
  return `<header class="topbar"><button class="sidebar-toggle" type="button" data-sidebar-toggle aria-label="Open navigation" aria-expanded="false">${icon("menu")}</button><div class="crumb">PATNEX / <b>${title}</b></div><label class="search"><input type="search" placeholder="Search pages and projects…" aria-label="Search pages and projects" autocomplete="off" data-studio-search><div class="search-results" data-studio-search-results role="listbox" hidden></div></label><a class="top-user" href="profile.html"><span class="avatar">${initial}</span>${user?.name||"Designer"}</a><button class="btn sm" type="button" data-signout>Sign out</button></header>`;
}
function addEditorGarmentReference(root) {
  const layout=root.querySelector(".editor-layout");
  const inspector=layout?.querySelector(".editor-inspector");
  if(!layout||!inspector)return;
  inspector.insertAdjacentHTML("beforebegin",`<aside class="editor-garment-reference" aria-label="Garment reference">
    <div class="editor-reference-heading"><b>Garment study</b><span class="badge">Reference</span></div>
    <div class="editor-reference-image"><img src="../assets/images/home-uniform-reference.png" alt="Tan military uniform reference artwork"></div>
    <div class="editor-reference-foot"><span>Image study only; not a live 3D render.</span><a href="preview-3d.html">Open 3D Preview →</a></div>
  </aside>`);
}
function bindStudioSearch(root) {
  const input=root.querySelector("[data-studio-search]");
  const results=root.querySelector("[data-studio-search-results]");
  if(!input||!results)return;
  const close=()=>{results.hidden=true;results.replaceChildren();};
  input.addEventListener("input",()=>{
    const term=input.value.trim().toLowerCase();
    if(!term){close();return;}
    const pageResults=screens.filter(([id,title,description])=>
      `${title} ${description}`.toLowerCase().includes(term)
    ).slice(0,5).map(([id,title,description,path])=>
      `<a class="search-option" role="option" href="${path}"><span class="search-option-mark">${icon(id)}</span><span><b>${escapeStudioHtml(title)}</b><small>Studio area · ${escapeStudioHtml(description)}</small></span><span class="home-area-arrow" aria-hidden="true">↗</span></a>`
    );
    const projectResults=getStudioProjects().filter(project=>
      `${project.name} ${project.description||""} ${project.category||""}`.toLowerCase().includes(term)
    ).slice(0,5).map(project=>
      `<button class="search-option" role="option" type="button" data-search-open-project="${escapeStudioHtml(project.id)}"><span class="search-option-mark">${icon("my-projects")}</span><span><b>${escapeStudioHtml(project.name||"Untitled project")}</b><small>Project · ${escapeStudioHtml(project.category||"Pattern project")}</small></span><span class="home-area-arrow" aria-hidden="true">↗</span></button>`
    );
    const options=[...pageResults,...projectResults];
    results.innerHTML=options.length?options.join(""):'<div class="search-empty">No matching pages or projects.</div>';
    results.hidden=false;
  });
  input.addEventListener("keydown",event=>{
    if(event.key==="Escape"){close();input.blur();return;}
    if(event.key==="Enter"&&!results.hidden){
      const first=results.querySelector("a,button");
      if(first){event.preventDefault();first.click();}
    }
  });
  root.addEventListener("click",event=>{
    const project=event.target.closest("[data-search-open-project]");
    if(project&&window.PATNEX_PROJECTS?.openProject(project.dataset.searchOpenProject)){
      window.location.href="pattern-editor.html";
      return;
    }
    if(!event.target.closest(".search"))close();
  });
}
function login() {
  return `<div class="login-layout"><section class="login-art"><a class="brand" href="../index.html">${brand()}</a><div class="login-title">Pattern thinking.<br><em>Studio precision.</em></div><div class="login-strap">DESIGN · DEVELOP · PERFECT &nbsp; / &nbsp; PATNEX VERSION B_2</div></section><section style="display:grid;place-items:center"><form class="login-card" data-auth-form data-mode="signin"><a class="brand" href="../index.html">${brand()}</a><div class="kicker">PATNEX STUDIO · SIGN IN</div><h1 data-auth-title>Welcome Back</h1><p class="subhead" data-auth-subtitle>Sign in to your account</p><div class="field" data-auth-name hidden><label for="auth-name">Full name</label><input id="auth-name" class="control" name="name" autocomplete="name" placeholder="Your name"></div><div class="field"><label for="email">Email</label><input id="email" class="control" name="email" type="email" autocomplete="email" placeholder="name@example.com" required></div><div class="field"><label for="password">Password</label><input id="password" class="control" name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required minlength="1"></div><div class="login-helper"><label><input type="checkbox" name="remember" checked> Remember me</label></div><p class="auth-message" data-auth-message role="alert" aria-live="polite" hidden></p><button class="btn primary" data-auth-submit type="submit">Sign in →</button><div class="login-foot"><button class="btn sm" type="button" disabled title="Social sign-in is not connected">Google</button> &nbsp; <button class="btn sm" type="button" disabled title="Social sign-in is not connected">Apple</button><p style="margin-top:18px"><button class="auth-toggle" data-auth-toggle type="button">New to PATNEX? Create an account</button></p><span class="tiny auth-local-note">Demo accounts are stored in this browser only.</span></div></form></section></div>`;
}
const galleryDescriptions = ["A considered entry point to the pattern studio.","Project status, studio activity and quick access.","Manage patterns across active and completed work.","Choose a base, template or concept brief.","Precise technical drafting workspace.","Body specifications, garment ease and fit notes.","Grading matrix with nested piece preview.","Review the jacket, material and construction details.","Sample design brief and guided suggestions.","Construction validation and readiness review.","Print layout settings and technical sheet.","Curated foundations for pattern development.","Account and studio preference controls.","Project files, notes and revision history.","Designer profile, stats and recent activity."];
function gallery() {
  return `<main class="gallery-wrap"><header class="gallery-head"><a class="brand" style="padding:0">${brand()}</a><span class="badge">VERSION B_2 · LIGHT PATTERN STUDIO</span></header><section class="gallery-hero"><div class="kicker">PATNEX / DESIGN EXPLORATION</div><h1>Light Pattern Studio</h1><p class="subhead" style="max-width:650px">A modern, light PATNEX workspace with precise technical grids, clear project cards and focused pattern development. Explore all 15 screens below.</p><div class="row" style="margin-top:13px"><span class="badge coral">15 screens</span><span class="badge">Light technical workspace</span><span class="badge">Independent copy</span><a class="btn primary" href="../compare.html">Open PATNEX comparison</a></div></section><div class="between" style="margin-bottom:10px"><h2>Screen index</h2><span class="tiny muted">Select a study to open that screen →</span></div><div class="gallery-grid">${screens.map((s,i)=>`<a class="gallery-item" href="pages/${s[3]}"><div class="thumb"><span class="thumb-num">${String(i+1).padStart(2,"0")} / 15</span>${i===4||i===6||i===9||i===10?patterns():i===5?bodyFigure():jacket()}</div><h2>${s[1]}</h2><p>${galleryDescriptions[i]}</p></a>`).join("")}</div><footer class="tiny muted" style="padding:20px;text-align:center">PATNEX · Version B_2 · Academic UI Prototype</footer></main>`;
}
pages.dashboard = () => `${head("PATNEX / Pattern workflow","Pattern Studio","A focused workspace for military garment pattern development.",'<a class="btn primary" href="new-project.html">＋ Create pattern</a>')}<div class="stats">${stat("Active projects","06","Pattern development")}${stat("Draft patterns","03","Continue editing")}${stat("Needs review","02","Run a pattern check")}${stat("Ready to export","01","Validation reviewed")}</div><section class="panel"><div class="panel-hd"><div><h2>Start a task</h2><span class="eyebrow">PATTERN DEVELOPMENT WORKFLOW</span></div><span class="badge">Prototype workspace</span></div><div class="panel-bd dashboard-actions"><a class="action-tile" href="new-project.html"><span class="kicker">01 / PROJECT</span><b>Create New Pattern</b><small>Define garment type, size and starting method</small></a><a class="action-tile" href="pattern-editor.html"><span class="kicker">02 / DRAFT</span><b>Open Pattern Editor</b><small>Review the Military Field Shirt pattern</small></a><a class="action-tile" href="measurements.html"><span class="kicker">03 / MEASURE</span><b>Enter Measurements</b><small>Update body and garment specifications</small></a><a class="action-tile" href="pattern-check.html"><span class="kicker">04 / VALIDATE</span><b>Run Pattern Check</b><small>Review the prototype validation checklist</small></a><a class="action-tile" href="templates.html"><span class="kicker">05 / TEMPLATE</span><b>Explore Templates</b><small>Start from a military garment foundation</small></a><a class="action-tile" href="ai-assistant.html"><span class="kicker">06 / CONCEPT</span><b>AI Pattern Generation</b><small>Explore the simulated generation workflow</small></a></div></section><section class="panel" style="margin-top:12px"><div class="panel-hd"><div><h2>Recent pattern projects</h2><span class="eyebrow">LATEST WORK</span></div><a class="tiny" style="color:var(--coral)" href="my-projects.html">Open project library →</a></div><div class="panel-bd project-grid">${project("Military Field Shirt","Uniform · 6 pieces","today","In progress")}${project("Tactical Trousers","Utility · 8 pieces","yesterday","Review")}${project("Military Jacket","Outerwear · 8 pieces","Nov 21","Ready")}</div></section>`;
pages["my-projects"] = () => `${head("Library / Patterns","My Projects","Find and continue military garment pattern projects.",'<a class="btn primary" href="new-project.html">＋ Create project</a>')}<div class="chip-row project-filters"><input class="control" style="max-width:260px" placeholder="Search projects…" aria-label="Search projects" data-filter><button class="chip active" data-project-filter="all">All projects</button><button class="chip" data-project-filter="Draft">Draft</button><button class="chip" data-project-filter="In progress">In progress</button><button class="chip" data-project-filter="Review">Needs review</button><button class="chip" data-project-filter="Ready">Ready</button><select class="control" style="width:auto;margin-left:auto" aria-label="Sort projects"><option value="recent">Recently modified</option><option value="name">Project name</option><option value="category">Garment category</option></select></div><div class="project-grid" data-filter-list>${[["Military Field Shirt","Shirt · Uniform","today","In progress","M","6"],["Tactical Trousers","Trousers · Utility","yesterday","Review","M","8"],["Military Jacket","Jacket · Outerwear","Nov 21","Ready","M","8"],["Uniform Vest","Vest · Equipment","Nov 18","Draft","S","5"],["Field Uniform","Shirt + trousers","Nov 15","In progress","M","12"],["Utility Coverall","Coverall · Utility","Nov 10","Draft","L","9"]].map(x=>`<article class="project-card project-record" data-name="${x[0].toLowerCase()}" data-category="${x[1].toLowerCase()}" data-status="${x[3]}"><a href="project-details.html">${piece(x[0])}<div class="project-info"><div class="between"><strong>${x[0]}</strong><span class="badge ${x[3]==="Ready"?"good":x[3]==="Review"?"warn":"coral"}">${x[3]}</span></div><small>${x[1]} · Modified ${x[2]}</small><div class="project-meta"><span class="tiny muted">Base ${x[4]} · ${x[5]} pattern pieces</span><span class="tiny" style="color:var(--coral)">Open →</span></div></div></a></article>`).join("")}</div><p class="empty-state" data-empty-projects hidden>No projects match these filters. Adjust your search or status.</p>`;
pages["new-project"] = () => `${head("Studio / Create","New Pattern Project","Set up a military garment pattern draft. This prototype does not save to a server.")}<form class="project-setup" data-project-form><section class="panel"><div class="panel-hd"><h2>Project definition</h2><span class="badge">Required fields marked *</span></div><div class="panel-bd grid"><div class="two"><div class="field"><label for="project-name">Project name *</label><input id="project-name" name="name" class="control" placeholder="e.g. Field Uniform" required maxlength="80"></div><div class="field"><label for="garment-type">Garment category *</label><select class="control" id="garment-type" name="category" required><option value="">Select category</option><option>Military field shirt</option><option>Tactical trousers</option><option>Military jacket</option><option>Uniform vest</option><option>Field uniform</option><option>Utility coverall</option></select></div></div><div class="three"><div class="field"><label for="base-size">Base size *</label><select class="control" id="base-size" name="size" required><option value="">Select base size</option><option>XS</option><option>S</option><option selected>M</option><option>L</option><option>XL</option><option>XXL</option></select></div><div class="field"><label for="unit-system">Measurement system</label><select class="control" id="unit-system" name="units"><option value="cm">Metric · cm</option><option value="in">Imperial · in</option></select></div><div class="field"><label for="start-method">Starting method *</label><select class="control" id="start-method" name="method" required><option value="blank">Blank pattern</option><option value="template">Existing template</option><option value="concept">AI-assisted concept · simulated</option></select></div></div><div class="field"><label for="project-description">Project description</label><textarea class="control" id="project-description" name="description" placeholder="Construction details, intended layering, or design constraints…" maxlength="500"></textarea></div><div class="between"><span class="tiny muted">Sample project setup · not persisted</span><button class="btn primary" type="submit">Review project setup →</button></div><p class="form-feedback" data-project-feedback role="status" hidden></p></div></section><aside class="panel"><div class="panel-hd"><h2>Choose a foundation</h2><span class="eyebrow">STARTING OPTIONS</span></div><div class="panel-bd foundation-list"><a href="pattern-editor.html"><b>Blank pattern</b><small>Open a clean drafting workspace</small></a><a href="templates.html"><b>Template library</b><small>Military garment base patterns</small></a><a href="ai-assistant.html"><b>AI-assisted concept</b><small>Simulated generation workflow</small></a></div><div class="panel-bd"><div class="note">Pattern geometry, project records and generation are illustrative prototype data only.</div></div></aside></form>`;
pages["pattern-editor"] = () => `${head("Drafting / Pattern workspace","Military Field Shirt","Pattern draft · Base size M · Illustrative geometry · Unsaved prototype",'<a class="btn sm" href="measurements.html">Measurements</a><a class="btn primary sm" href="export-print.html">Export & print</a>')}<div class="editor-status"><span><i class="status-dot"></i> Prototype draft · changes are not saved</span><span>FIELD SHIRT / FS-01</span><a href="pattern-check.html">Review checklist →</a></div><div class="tool-layout editor-layout"><aside class="tool-rail" aria-label="Pattern drafting tools">${[["Select","↖"],["Point","•"],["Line","／"],["Curve","⌒"],["Measure","↔"],["Notch","⌁"],["Label","T"],["Pan","✥"]].map((x,i)=>`<button class="tool ${i===0?"active":""}" data-editor-tool="${x[0]}" aria-label="${x[0]}" title="${x[0]}">${x[1]}</button>`).join("")}</aside><section class="workarea"><div class="workbar"><span class="tiny muted">PATTERN / FS-01</span><span class="small">FRONT SHIRT PANEL</span><span class="workbar-spacer"></span><button class="btn sm" data-zoom="out" aria-label="Zoom out">−</button><output class="tiny" data-zoom-value>100%</output><button class="btn sm" data-zoom="in" aria-label="Zoom in">＋</button><button class="btn sm" data-history="undo" aria-label="Undo">↶ Undo</button><button class="btn sm" data-history="redo" aria-label="Redo">↷ Redo</button></div><div class="drafting editor-canvas" data-editor-canvas><svg viewBox="0 0 900 600" role="img" aria-label="Illustrative field shirt pattern piece with construction marks"><defs><pattern id="editor-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#e7e2dc" stroke-width="1"/><path d="M100 0H0V100" fill="none" stroke="#d8d3cc" stroke-width="1"/></pattern></defs><rect width="900" height="600" fill="url(#editor-grid)"/><g class="pattern-piece is-selected" data-piece="Front shirt panel" tabindex="0"><path class="piece-outline" d="M285 108 385 70h130l100 38-25 100-18 280H328l-18-280z"/><path class="seam-outline" d="M301 125 391 91h118l90 34-20 82-17 255H344l-17-255z"/><path class="grain-line" d="M450 142v300m-8-12 8 12 8-12"/><path class="construction-line" d="M385 70q65 64 130 0M450 134v300M335 250h230M340 340h220"/><g class="control-points"><circle cx="285" cy="108" r="5"/><circle cx="385" cy="70" r="5"/><circle cx="515" cy="70" r="5"/><circle cx="615" cy="108" r="5"/><circle cx="590" cy="208" r="5"/><circle cx="572" cy="488" r="5"/><circle cx="328" cy="488" r="5"/><circle cx="310" cy="208" r="5"/></g><text class="piece-label" x="450" y="286" text-anchor="middle">FRONT SHIRT PANEL</text><text class="piece-meta" x="450" y="307" text-anchor="middle">FS-FR-01 · SIZE M</text><text class="annotation" x="468" y="176">GRAINLINE</text><text class="annotation" x="608" y="276">1 cm SEAM ALLOWANCE</text></g><g class="ruler ruler-top"><path d="M160 46h580m-580-5v10m58-10v10m58-10v10m58-10v10m58-10v10m58-10v10m58-10v10m58-10v10m58-10v10m58-10v10"/><text x="155" y="34">0</text><text x="265" y="34">10</text><text x="380" y="34">20</text><text x="495" y="34">30</text><text x="610" y="34">40 cm</text></g></svg></div><div class="canvas-footer"><span data-tool-status>Tool: Select · prototype interaction</span><span>Grid 1 cm · view only</span></div></section><aside class="properties editor-inspector"><div class="prop-group"><div class="between"><h3>Pattern pieces</h3><span class="eyebrow">4 PIECES</span></div><div class="piece-list"><button class="piece-option active" data-piece-select="Front shirt panel">01 <span>Front shirt panel</span></button><button class="piece-option" data-piece-select="Back shirt panel">02 <span>Back shirt panel</span></button><button class="piece-option" data-piece-select="Two-piece sleeve">03 <span>Two-piece sleeve</span></button><button class="piece-option" data-piece-select="Pocket + collar set">04 <span>Pocket + collar set</span></button></div></div><div class="prop-group"><div class="between"><h3>Selected piece</h3><span class="badge coral" data-piece-name>Front</span></div><div class="prop-row"><span>Piece ID</span><b data-piece-id>FS-FR-01</b></div><div class="prop-row"><span>Base size</span><b>M</b></div><label class="checkline"><input type="checkbox" checked data-layer="seam"> Seam allowance</label><label class="checkline"><input type="checkbox" checked data-layer="grain"> Grainline</label><label class="checkline"><input type="checkbox" checked data-layer="points"> Control points</label><label class="checkline"><input type="checkbox" checked data-layer="labels"> Piece labels</label></div><div class="prop-group"><h3>Measurement reference · cm</h3><div class="prop-row"><span>Chest width</span><b>54.0</b></div><div class="prop-row"><span>Body length</span><b>72.5</b></div><div class="prop-row"><span>Shoulder width</span><b>46.0</b></div><a class="btn sm" style="margin-top:10px" href="measurements.html">Edit measurement profile</a></div></aside></div>`;
const measurementEntryKey = "patnex-version-b-measurement-entry-v1";
const defaultMeasurementRows = [
  {name:"Chest circumference",category:"Body",body:96,garment:108},
  {name:"Waist circumference",category:"Body",body:82,garment:100},
  {name:"Hip circumference",category:"Body",body:98,garment:106},
  {name:"Shoulder width",category:"Body",body:44,garment:46},
  {name:"Neck circumference",category:"Body",body:38,garment:41},
  {name:"Sleeve length",category:"Body",body:62,garment:64},
  {name:"Inseam",category:"Body",body:80,garment:null},
  {name:"Garment length",category:"Garment",body:null,garment:72.5}
];
function loadMeasurementEntry() {
  try { return JSON.parse(localStorage.getItem(measurementEntryKey)||"null")||{unit:"cm",rows:defaultMeasurementRows,notes:"Allow mid-layering ease through chest and waist. Check sleeve length against cuff construction."}; }
  catch (_) { return {unit:"cm",rows:defaultMeasurementRows,notes:""}; }
}
pages.measurements = () => {
  const saved=loadMeasurementEntry(), unit=saved.unit==="in"?"in":"cm", factor=unit==="in"?1/2.54:1;
  const rows=defaultMeasurementRows.map(base=>{
    const stored=(saved.rows||[]).find(item=>item.name===base.name)||base;
    const body=stored.body==null?null:Number(stored.body), garment=stored.garment==null?null:Number(stored.garment);
    const ease=body!=null&&garment!=null?garment-body:null;
    const field=(value,label,max)=>`<input class="control measurement-value" inputmode="decimal" aria-label="${label}" value="${value==null?"":(value*factor).toFixed(1)}" ${value==null?"disabled":""} min="1" max="${max}" step="0.1">`;
    return `<tr><td>${base.name}</td><td>${base.category}</td><td>${field(body,`${base.name} body reference`,250)}</td><td>${field(garment,`${base.name} garment specification`,300)}</td><td class="measurement-ease">${ease==null?"—":`${ease>=0?"+":""}${(ease*factor).toFixed(1)}`}</td></tr>`;
  });
  return `${head("Fit / Measurement profile","Measurements","Body references and garment specifications · Field Shirt · Size M",'<a class="btn sm" href="project-details.html">Project details</a><button class="btn primary sm" type="button" data-save-measurements>Validate & save</button>')}<section class="panel"><div class="panel-hd"><div><h2>Measurement profile</h2><span class="eyebrow">BODY VALUES AND GARMENT EASE ARE KEPT DISTINCT</span></div><div class="row"><label class="small muted" for="measurement-units">Units</label><select class="control" id="measurement-units" style="width:auto" data-units data-current-unit="${unit}"><option value="cm" ${unit==="cm"?"selected":""}>Centimeters · cm</option><option value="in" ${unit==="in"?"selected":""}>Inches · in</option></select></div></div>${table(["Measurement point","Category",`Body reference (${unit})`,`Garment spec (${unit})`,`Ease / difference (${unit})`],rows)}<div class="panel-bd between"><span class="tiny muted">Measurements save with the active project and update pattern geometry.</span><span class="badge coral">Associated project: Field Shirt / M</span></div></section><div class="two measurement-lower"><section class="panel"><div class="panel-hd"><div><h2>Measurement reference</h2><span class="eyebrow">ILLUSTRATIVE · NOT TO SCALE</span></div><span class="badge">Body profile</span></div><div class="measure-stage">${bodyFigure()}</div></section><section class="panel"><div class="panel-hd"><h2>Fit notes</h2><span class="eyebrow">PROJECT NOTES</span></div><div class="panel-bd grid"><div class="note">Verify all body references with the intended fit model. Garment specifications include design ease and should not be treated as body measurements.</div><textarea class="control" aria-label="Fit notes" data-measurement-notes>${escapeStudioHtml(saved.notes||"")}</textarea><p class="form-feedback" data-measurement-feedback role="status">Saved measurements are loaded from this project.</p></div></section></div>`;
};
pages["ai-assistant"] = () => `${head("Concept / Assisted drafting","AI Pattern Generation","Define a garment brief and review a simulated pattern concept.",'<span class="badge warn">Prototype simulation · no AI model connected</span>')}<div class="generation-layout"><section class="panel"><div class="panel-hd"><div><h2>Generation brief</h2><span class="eyebrow">STEP 1 · GARMENT REQUIREMENTS</span></div><span class="badge">1 / 3</span></div><form class="panel-bd grid" data-generation-form><div class="field"><label for="gen-category">Garment category *</label><select class="control" id="gen-category" required><option value="">Choose garment type</option><option>Military field shirt</option><option>Tactical trousers</option><option>Military jacket</option><option>Uniform vest</option><option>Utility coverall</option></select></div><div class="field"><label for="gen-requirements">Design requirements *</label><textarea class="control" id="gen-requirements" required maxlength="500" placeholder="Construction details, pockets, closures, intended layering…"></textarea></div><div class="two"><div class="field"><label for="gen-size">Base size</label><select class="control" id="gen-size"><option>S</option><option selected>M</option><option>L</option><option>XL</option></select></div><div class="field"><label for="gen-units">Measurement units</label><select class="control" id="gen-units"><option>Centimeters (cm)</option><option>Inches (in)</option></select></div></div><div class="field"><label>Starting basis</label><div class="row"><label class="checkline"><input type="radio" name="generation-basis" checked> Measurements</label><label class="checkline"><input type="radio" name="generation-basis"> Template</label></div></div><div class="note">This control reveals a fixed illustrative preview only. It does not call an AI model or create pattern geometry.</div><button class="btn primary" type="submit">Preview simulated concept →</button></form></section><section class="panel generation-preview"><div class="panel-hd"><div><h2>Concept review</h2><span class="eyebrow">STEP 2 · REVIEW BEFORE TRANSFER</span></div><span class="badge">Illustrative output</span></div><div class="panel-bd generation-empty" data-generation-empty><span class="generation-mark">PATNEX / CONCEPT</span><h3>Pattern concept preview</h3><p class="small muted">Complete a brief to reveal the sample result and available pattern-piece outline.</p></div><div class="generation-result" data-generation-result hidden><div class="generation-preview-art">${patterns()}</div><div class="panel-bd"><div class="between"><b data-generation-title>Proposed pattern concept</b><span class="badge warn">Simulated</span></div><p class="small muted" data-generation-summary>Fixed sample response for demonstration; requires expert review.</p><div class="piece-list"><span>01 · Front and back panels</span><span>02 · Sleeve set</span><span>03 · Collar and utility pockets</span></div><a class="btn primary" style="margin-top:12px" href="pattern-editor.html">Open editor with sample project →</a></div></div></section></div>`;
pages["size-grading"] = () => `${head("Grading / Size range","Size Grading","Review a sample grading table across garment sizes.",'<a class="btn sm" href="pattern-editor.html">Pattern editor</a><button class="btn primary sm" type="button" data-grade-review>Review grading</button>')}<div class="two"><section class="panel"><div class="panel-hd"><div><h2>Field shirt measurement increments</h2><span class="eyebrow">SAMPLE VALUES · CM · BASE SIZE M</span></div><label class="small muted">Base size <select class="control" style="width:auto"><option>S</option><option selected>M</option><option>L</option></select></label></div>${table(["Point of measure","XS","S","M · BASE","L","XL"],[["Chest circumference","88","92","96","100","104"],["Waist circumference","74","78","82","86","90"],["Garment length","68","70","72","74","76"],["Shoulder width","40","42","44","46","48"],["Sleeve length","58","60","62","64","66"]])}<div class="panel-bd"><div class="note">Illustrative grade increments only. Review size rules against the intended population and construction before use.</div><p class="form-feedback" data-grade-feedback role="status" style="margin-top:9px">No grading has been applied to pattern geometry.</p></div></section><section class="panel"><div class="panel-hd"><div><h2>Nested piece comparison</h2><span class="eyebrow">FRONT SHIRT PANEL · SCHEMATIC</span></div><span class="badge">XS–XL</span></div><div class="drafting grade-preview">${patterns()}</div><div class="panel-bd grade-legend"><span>XS <i></i></span><span>S <i></i></span><span>M <i></i></span><span>L <i></i></span><span>XL <i></i></span></div><div class="panel-bd tiny muted">Nested outline is illustrative; no grade rules are applied to geometry.</div></section></div>`;
pages["pattern-check"] = () => `${head("Quality / Manual review","Pattern Check","Review project completeness with a clearly labeled prototype checklist.",'<button class="btn" type="button" data-run-checks>Refresh checklist</button><a class="btn primary" href="export-print.html">Continue to export →</a>')}<div class="note" style="margin-bottom:12px">Prototype checklist only: geometric integrity, seam joins and pattern fit are not automatically analyzed.</div><div class="stats">${stat("Checklist","6 / 8","2 items need review")}${stat("Project pieces","4 listed","Confirm completeness")}${stat("Measurements","Profile linked","Manual review required")}${stat("Export status","Not verified","Review before printing")}</div><div class="two"><section class="panel"><div class="panel-hd"><div><h2>Pattern information checklist</h2><span class="eyebrow">FIELD SHIRT / SIZE M</span></div><span class="badge warn" data-check-status>Manual review</span></div><div class="panel-bd">${[["good","Pattern-piece list is present","Confirm all intended garment pieces are included."],["good","Piece labels are shown","Check labels and piece identifiers manually."],["good","Base-size reference is selected","Confirm the associated measurement profile."],["good","Grainline indicators are shown","Verify orientation for each fabric piece."],["good","Seam allowance option is selected","No geometry-level seam check is performed."],["good","Export scale is set to actual size","Verify scale in the print dialog."],["warn","Pocket placement requires review","Check pocket position and seam clearance in the editor."],["warn","Pattern contours are not analyzed","Manually inspect line continuity and joins."]].map(x=>`<div class="checkrow"><span class="checkmark ${x[0]==="warn"?"warn":""}">${x[0]==="warn"?"!":"✓"}</span><div><b class="small">${x[1]}</b><div class="tiny muted" style="margin-top:4px">${x[2]}</div></div></div>`).join("")}</div></section><section class="panel"><div class="panel-hd"><h2>Review path</h2><span class="badge">Manual</span></div><div class="panel-bd grid"><a class="action-tile" href="pattern-editor.html"><b>Inspect pattern pieces</b><small>Review piece outlines, labels and construction marks</small></a><a class="action-tile" href="measurements.html"><b>Check measurements</b><small>Verify body profile and garment specification</small></a><a class="action-tile" href="export-print.html"><b>Review print scale</b><small>Confirm 1:1 scale and page arrangement</small></a><p class="form-feedback" data-check-feedback role="status">No geometry validation has been run.</p></div></section></div>`;
pages.templates = () => `${head("Library / Military foundations","Pattern Templates","Browse illustrative starting points for military garment patterns.",'<span class="badge">6 sample templates</span>')}<div class="chip-row"><input class="control" style="max-width:260px" placeholder="Search templates…" aria-label="Search templates" data-filter><button class="chip active" data-template-filter="all">All templates</button><button class="chip" data-template-filter="uniform">Uniform</button><button class="chip" data-template-filter="outerwear">Outerwear</button><button class="chip" data-template-filter="trousers">Trousers</button><button class="chip" data-template-filter="equipment">Equipment</button></div><div class="template-grid" data-filter-list>${[["Military Field Shirt","Uniform","M","6"],["Tactical Trousers","Trousers","M","8"],["Military Jacket","Outerwear","M","8"],["Uniform Vest","Equipment","S","5"],["Field Uniform","Uniform","M","12"],["Utility Coverall","Equipment","L","9"]].map(x=>`<a class="template-card" data-template-category="${x[1].toLowerCase()}" href="new-project.html">${piece(x[0])}<div class="between"><b class="small">${x[0]}</b><span class="badge">${x[1]}</span></div><p class="tiny muted" style="margin:6px 0">Base size ${x[2]} · ${x[3]} listed pieces</p><span class="tiny" style="color:var(--coral)">Select as foundation →</span></a>`).join("")}</div><p class="tiny muted" style="margin-top:12px">Template drawings and piece counts are sample prototype content.</p>`;

pages["pattern-editor"] = () => `${head("Drafting / Pattern workspace","Military Field Shirt","Front panel study · Base size M · Illustrative geometry · Not saved",'<a class="btn sm" href="measurements.html">Measurements</a><a class="btn primary sm" href="export-print.html">Export & print</a>')}<div class="editor-status"><span><i class="status-dot"></i> Prototype draft · geometry is illustrative</span><span>FIELD SHIRT / FS-01 / SIZE M</span><a href="pattern-check.html">Review checklist →</a></div><div class="tool-layout editor-layout"><aside class="editor-pieces" aria-label="Pattern pieces and layers"><div class="prop-group"><div class="between"><h3>Pattern pieces</h3><span class="eyebrow">4</span></div><div class="piece-list"><button type="button" class="piece-option active" data-piece-select="Front shirt panel" data-piece-id="FS-FR-01" data-width="36.0" data-height="62.0"><span class="piece-index">01</span><span>Front panel</span></button><button type="button" class="piece-option" data-piece-select="Back shirt panel" data-piece-id="FS-BK-01" data-width="38.0" data-height="64.0"><span class="piece-index">02</span><span>Back panel</span></button><button type="button" class="piece-option" data-piece-select="Two-piece sleeve" data-piece-id="FS-SL-01" data-width="28.0" data-height="60.0"><span class="piece-index">03</span><span>Sleeve</span></button><button type="button" class="piece-option" data-piece-select="Pocket + collar set" data-piece-id="FS-AC-01" data-width="24.0" data-height="32.0"><span class="piece-index">04</span><span>Pocket / collar</span></button></div></div><div class="prop-group"><h3>Layers</h3><label class="checkline"><input type="checkbox" checked data-layer="seam"> Seam allowance</label><label class="checkline"><input type="checkbox" checked data-layer="grain"> Grainline</label><label class="checkline"><input type="checkbox" checked data-layer="points"> Reference points</label><label class="checkline"><input type="checkbox" checked data-layer="labels"> Labels</label></div></aside><aside class="tool-rail" aria-label="Pattern drafting tools">${[["Select","↖"],["Point","•"],["Line","／"],["Curve","⌒"],["Measure","↔"],["Notch","⌁"],["Label","T"],["Pan","✥"]].map((x,i)=>`<button type="button" class="tool ${i===0?"active":""}" data-editor-tool="${x[0]}" aria-label="${x[0]} tool" title="${x[0]} tool">${x[1]}</button>`).join("")}</aside><section class="workarea"><div class="workbar"><span class="tiny muted">PATTERN / FS-01</span><b class="small" data-canvas-piece-title>FRONT PANEL</b><span class="workbar-spacer"></span><button type="button" class="btn sm" data-zoom="out" aria-label="Zoom out">−</button><output class="tiny" data-zoom-value aria-live="polite">100%</output><button type="button" class="btn sm" data-zoom="in" aria-label="Zoom in">＋</button><button type="button" class="btn sm" data-view-reset>Fit view</button><button type="button" class="btn sm" data-history="undo" aria-label="Undo">↶ Undo</button><button type="button" class="btn sm" data-history="redo" aria-label="Redo">↷ Redo</button></div><div class="drafting editor-canvas" data-editor-canvas><svg viewBox="0 0 1000 680" role="img" aria-label="Illustrative military field shirt front-panel pattern with grid, rulers, grainline and seam allowance"><defs><pattern id="editor-grid-minor" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#e7e2dc" stroke-width="1"/></pattern><pattern id="editor-grid-major" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="none" stroke="#d8d3cc" stroke-width="1"/></pattern></defs><rect width="1000" height="680" fill="#fbfaf7"/><rect width="1000" height="680" fill="url(#editor-grid-minor)"/><rect width="1000" height="680" fill="url(#editor-grid-major)"/><g class="ruler ruler-top" aria-label="Horizontal reference ruler"><path d="M250 82H750M250 74v16m100-16v16m100-16v16m100-16v16m100-16v16m100-16v16"/><text x="246" y="66">0</text><text x="339" y="66">10</text><text x="439" y="66">20</text><text x="539" y="66">30</text><text x="639" y="66">40</text><text x="708" y="66">cm*</text></g><g class="ruler ruler-side" aria-label="Vertical reference ruler"><path d="M220 130V570m-8 0h16m-16-110h16m-16-110h16m-16-110h16m-16-110h16"/><text x="190" y="574">0</text><text x="190" y="464">10</text><text x="190" y="354">20</text><text x="190" y="244">30</text><text x="190" y="134">40 cm*</text></g><g class="pattern-piece is-selected" data-piece="Front shirt panel"><path class="piece-outline selectable-geometry" data-select-element="Front panel outline" d="M320 168 405 128H595l85 40-30 105-18 280H368l-18-280z"/><path class="seam-outline selectable-geometry" data-select-element="Seam allowance outline" d="M337 181 411 145H589l74 36-25 86-17 248H379l-17-248z"/><path class="construction-line selectable-geometry" data-select-element="Placket construction line" d="M500 143v409M382 325h236M382 404h236"/><path class="pocket-line selectable-geometry" data-select-element="Chest pocket placement" d="m397 265 76 0 0 65-76 0zm130 0h76v65h-76zM397 265l38 20 38-20m54 0 38 20 38-20"/><path class="grain-line selectable-geometry" data-select-element="Grainline" d="M500 185v285m-9-15 9 15 9-15"/><g class="control-points" aria-label="Reference control points"><circle class="control-point selectable-geometry" data-select-element="Shoulder point" cx="405" cy="128" r="6" tabindex="0"/><circle class="control-point selectable-geometry" data-select-element="Neck point" cx="500" cy="143" r="6" tabindex="0"/><circle class="control-point selectable-geometry" data-select-element="Armhole point" cx="680" cy="168" r="6" tabindex="0"/><circle class="control-point selectable-geometry" data-select-element="Hem point" cx="368" cy="553" r="6" tabindex="0"/></g><text class="piece-label" x="500" y="376" text-anchor="middle">FRONT PANEL</text><text class="piece-meta" x="500" y="398" text-anchor="middle">FS-FR-01 · BASE M</text><text class="annotation" x="512" y="205">GRAINLINE</text><text class="annotation" x="616" y="468">1 cm SA*</text></g><g class="prototype-marks" data-prototype-marks aria-label="Temporary prototype drawing marks"></g></svg></div><div class="canvas-footer"><span data-tool-status role="status" aria-live="polite">Select a line or point to inspect it. Tools add temporary SVG marks only.</span><span>*Rulers and sample dimensions are illustrative.</span></div></section><aside class="properties editor-inspector" aria-label="Pattern piece properties"><div class="prop-group"><div class="between"><h3>Properties</h3><span class="badge coral" data-piece-name>Front panel</span></div><div class="prop-row"><span>Piece ID</span><b data-piece-id>FS-FR-01</b></div><div class="prop-row"><span>Selected element</span><b data-selected-element>Piece outline</b></div><div class="prop-row"><span>Width · sample</span><b data-piece-width>36.0 cm</b></div><div class="prop-row"><span>Height · sample</span><b data-piece-height>62.0 cm</b></div><div class="prop-row"><span>Base size</span><b>M</b></div><div class="prop-row"><span>Seam allowance</span><b>1.0 cm · sample</b></div><p class="tiny muted" data-element-note>Illustrative reference dimensions only; no geometry calculations are performed.</p></div><div class="prop-group"><h3>Measurement references</h3><div class="prop-row"><span>Chest width</span><b>54.0 cm</b></div><div class="prop-row"><span>Body length</span><b>72.5 cm</b></div><div class="prop-row"><span>Shoulder width</span><b>46.0 cm</b></div><a class="btn sm" style="margin-top:9px" href="measurements.html">Open measurements</a></div></aside></div>`;

pages["pattern-editor"] = () => `${head("Drafting / Pattern workspace","Military Field Shirt","Model-driven pattern geometry · Base size M · Browser prototype",'<a class="btn sm" href="measurements.html">Measurements</a><button type="button" class="btn primary sm" data-save-geometry>Save geometry</button>')}<div class="editor-status"><span><i class="status-dot"></i> <span data-save-status>Geometry loaded from prototype model</span></span><span>FIELD SHIRT / FS-01 / SIZE M</span><a href="pattern-check.html">Validate →</a></div><div class="tool-layout editor-layout"><aside class="editor-pieces" aria-label="Pattern pieces and layers"><div class="prop-group"><div class="between"><h3>Pattern pieces</h3><span class="eyebrow">4</span></div><div class="piece-list"><button type="button" class="piece-option active" data-piece-select="Front shirt panel" data-piece-id="FS-FR-01" data-width="36.0" data-height="62.0"><span class="piece-index">01</span><span>Front panel</span></button><button type="button" class="piece-option" data-piece-select="Back shirt panel" data-piece-id="FS-BK-01" data-width="38.0" data-height="64.0"><span class="piece-index">02</span><span>Back panel</span></button><button type="button" class="piece-option" data-piece-select="Two-piece sleeve" data-piece-id="FS-SL-01" data-width="28.0" data-height="60.0"><span class="piece-index">03</span><span>Sleeve</span></button><button type="button" class="piece-option" data-piece-select="Pocket + collar set" data-piece-id="FS-AC-01" data-width="24.0" data-height="32.0"><span class="piece-index">04</span><span>Pocket / collar</span></button></div></div><div class="prop-group"><h3>Layers</h3><label class="checkline"><input type="checkbox" checked data-layer="seam"> Seam allowance</label><label class="checkline"><input type="checkbox" checked data-layer="grain"> Grainline</label><label class="checkline"><input type="checkbox" checked data-layer="points"> Vertices</label><label class="checkline"><input type="checkbox" checked data-layer="labels"> Labels</label></div></aside><aside class="tool-rail" aria-label="Geometry drafting tools">${[["Select","↖"],["Point","•"],["Line","／"],["Polygon","⬡"],["Curve","⌒"],["Measure","↔"],["Pan","✥"]].map((x,i)=>`<button type="button" class="tool ${i===0?"active":""}" data-geometry-tool="${x[0]}" aria-label="${x[0]} tool" title="${x[0]} tool">${x[1]}</button>`).join("")}</aside><section class="workarea"><div class="workbar"><span class="tiny muted">GEOMETRY / FS-01</span><b class="small" data-canvas-piece-title>FRONT PANEL</b><span class="workbar-spacer"></span><button type="button" class="btn sm" data-polygon-cancel>Cancel polygon</button><button type="button" class="btn sm" data-polygon-close>Close boundary</button><button type="button" class="btn sm" data-zoom="out" aria-label="Zoom out">−</button><output class="tiny" data-zoom-value aria-live="polite">100%</output><button type="button" class="btn sm" data-zoom="in" aria-label="Zoom in">＋</button><button type="button" class="btn sm" data-view-reset>Fit view</button></div><div class="drafting editor-canvas" data-editor-canvas><svg viewBox="0 0 1000 680" role="img" aria-label="Model-driven military field shirt pattern geometry"><defs><pattern id="geometry-grid-minor" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#e7e2dc" stroke-width="1"/></pattern><pattern id="geometry-grid-major" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#d8d3cc" stroke-width="1"/></pattern></defs><rect width="1000" height="680" fill="#fbfaf7"/><rect width="1000" height="680" fill="url(#geometry-grid-minor)"/><rect width="1000" height="680" fill="url(#geometry-grid-major)"/><g class="ruler ruler-top"><path d="M250 82H750M250 74v16m100-16v16m100-16v16m100-16v16m100-16v16m100-16v16"/><text x="246" y="66">0</text><text x="339" y="66">10</text><text x="439" y="66">20</text><text x="539" y="66">30</text><text x="639" y="66">40</text><text x="708" y="66">reference</text></g><g class="ruler ruler-side"><path d="M220 130V570m-8 0h16m-16-110h16m-16-110h16m-16-110h16m-16-110h16"/><text x="190" y="574">0</text><text x="190" y="464">10</text><text x="190" y="354">20</text><text x="190" y="244">30</text><text x="190" y="134">40</text></g><g data-geometry-layer></g><g data-prototype-marks></g></svg></div><div class="canvas-footer"><span data-tool-status role="status" aria-live="polite">Select tool · select or drag model vertices.</span><span>SVG is a renderer; geometry is stored separately.</span></div></section><aside class="properties editor-inspector" aria-label="Pattern geometry properties"><div class="prop-group"><div class="between"><h3>Properties</h3><span class="badge coral" data-piece-name>Front panel</span></div><div class="prop-row"><span>Piece ID</span><b data-piece-id>FS-FR-01</b></div><div class="prop-row"><span>Selected element</span><b data-selected-element>Pattern piece</b></div><div class="prop-row"><span>Vertices</span><b data-piece-vertices>8</b></div><div class="prop-row"><span>Edges</span><b data-piece-edges>8</b></div><div class="prop-row"><span>Boundary</span><b data-piece-closed>Closed</b></div><div class="prop-row"><span>Curves</span><b data-piece-curves>0</b></div><p class="tiny muted" data-element-note>Model coordinates are SVG prototype units.</p></div><div class="prop-group"><h3>Geometry validation</h3><p class="tiny muted" data-geometry-validation>No validation issues.</p><button type="button" class="btn sm" data-reset-geometry>Reset piece geometry</button></div></aside></div>`;

function initializeGeometryEditor(root) {
  root.querySelectorAll("[data-piece-select][data-piece-id]").forEach(item => {
    item.dataset.pieceCode = item.dataset.pieceId;
    item.removeAttribute("data-piece-id");
  });
  const canvas = root.querySelector("[data-editor-canvas]");
  const svg = canvas?.querySelector("svg");
  if (!canvas || !svg) return;

  const status = root.querySelector("[data-tool-status]");
  const selectedElement = root.querySelector("[data-selected-element]");
  const marks = svg.querySelector("[data-prototype-marks]");
  const svgNamespace = "http://www.w3.org/2000/svg";
  let pendingPoints = [];
  let panDrag = null;

  const activeTool = () => root.querySelector("[data-editor-tool].active")?.dataset.editorTool || "Select";
  const setStatus = message => { if (status) status.textContent = message; };
  const setSelectedElement = (name, note) => {
    if (selectedElement) selectedElement.textContent = name;
    const elementNote = root.querySelector("[data-element-note]");
    if (elementNote) elementNote.textContent = note;
  };
  const svgPosition = event => {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  };
  const appendMark = tag => {
    const mark = document.createElementNS(svgNamespace, tag);
    mark.classList.add("prototype-mark", "selectable-geometry");
    mark.setAttribute("data-select-element", "Temporary drawing mark");
    marks.appendChild(mark);
    return mark;
  };
  const renderTransform = () => {
    const zoom = Number(root.querySelector("[data-zoom-value]")?.textContent.replace("%", "")) || 100;
    const x = Number(svg.dataset.panX) || 0;
    const y = Number(svg.dataset.panY) || 0;
    svg.style.transform = `translate(${x}px, ${y}px) scale(${zoom / 100})`;
  };

  root.addEventListener("click", event => {
    const piece = event.target.closest("[data-piece-select]");
    if (piece) {
      root.querySelectorAll("[data-piece-select]").forEach(item => item.classList.toggle("active", item === piece));
      root.querySelectorAll(".pattern-piece").forEach(item => item.classList.toggle("is-selected", item.dataset.piece === piece.dataset.pieceSelect));
      root.querySelector("[data-piece-name]").textContent = piece.dataset.pieceSelect;
      root.querySelector("[data-piece-id]").textContent = piece.dataset.pieceCode;
      root.querySelector("[data-piece-width]").textContent = `${piece.dataset.width} cm`;
      root.querySelector("[data-piece-height]").textContent = `${piece.dataset.height} cm`;
      const title = root.querySelector("[data-canvas-piece-title]");
      if (title) title.textContent = piece.dataset.pieceSelect.toUpperCase();
      setSelectedElement("Piece outline", "Sample dimensions only. Canvas remains an illustrative front-panel study.");
      setStatus(`Selected ${piece.dataset.pieceSelect}. Canvas outline is illustrative and not changed to scale.`);
    }

    if (event.target.closest("[data-view-reset]")) {
      const zoom = root.querySelector("[data-zoom-value]");
      if (zoom) {
        zoom.value = "100%";
        zoom.textContent = "100%";
      }
      svg.dataset.panX = "0";
      svg.dataset.panY = "0";
      canvas.scrollLeft = 0;
      canvas.scrollTop = 0;
      renderTransform();
      setStatus("View fitted to the sample canvas · 100%.");
    }

    const selectable = event.target.closest("[data-select-element]");
    if (selectable && activeTool() === "Select") {
      svg.querySelectorAll(".selected-element").forEach(item => item.classList.remove("selected-element"));
      selectable.classList.add("selected-element");
      const label = selectable.dataset.selectElement;
      setSelectedElement(label, "Selected canvas element · geometry is not edited by selection.");
      setStatus(`Selected ${label}. Use drafting tools for temporary prototype marks.`);
    }
  });

  root.addEventListener("click", event => {
    const toolButton = event.target.closest("[data-editor-tool]");
    if (toolButton) {
      pendingPoints = [];
      root.querySelectorAll("[data-editor-tool]").forEach(button => button.classList.toggle("active", button === toolButton));
      canvas.classList.toggle("tool-pan", toolButton.dataset.editorTool === "Pan");
      const messages = {
        Select: "Select a pattern piece or drawing element.",
        Point: "Click the canvas to place a temporary drafting point.",
        Line: "Choose two canvas points to add a temporary line.",
        Curve: "Choose three canvas points to add a temporary quadratic curve.",
        Measure: "Choose two canvas points to add an SVG-unit measurement reference.",
        Notch: "Notch placement is not implemented; this tool is UI-only.",
        Label: "Piece labeling is not implemented; existing labels remain visible.",
        Pan: "Drag the canvas to pan the temporary viewport."
      };
      setStatus(`${toolButton.dataset.editorTool} tool: ${messages[toolButton.dataset.editorTool]}`);
    }
    const zoomButton = event.target.closest("[data-zoom]");
    if (zoomButton) {
      const zoom = root.querySelector("[data-zoom-value]");
      const current = Number(zoom?.textContent.replace("%", "")) || 100;
      const next = Math.max(50, Math.min(200, current + (zoomButton.dataset.zoom === "in" ? 10 : -10)));
      if (zoom) {
        zoom.value = `${next}%`;
        zoom.textContent = `${next}%`;
      }
      renderTransform();
      setStatus(`Canvas zoom: ${next}% · zoom is limited to 50–200%.`);
    }
    if (event.target.closest("[data-history]")) {
      setStatus("Undo/redo is a UI prototype control; geometry history is not stored.");
    }
  });
  root.addEventListener("change", event => {
    if (!event.target.matches("[data-layer]")) return;
    const layer = event.target.dataset.layer;
    const selectors = {
      seam: ".seam-outline",
      grain: ".grain-line",
      points: ".control-points",
      labels: ".piece-label, .piece-meta, .annotation"
    };
    svg.querySelectorAll(selectors[layer]).forEach(item => item.classList.toggle("layer-hidden", !event.target.checked));
    setStatus(`${layer === "seam" ? "Seam allowance" : layer === "grain" ? "Grainline" : layer === "points" ? "Reference points" : "Labels"} layer ${event.target.checked ? "shown" : "hidden"}.`);
  });

  svg.addEventListener("click", event => {
    const tool = activeTool();
    if (tool === "Select" || tool === "Pan" || !["Point", "Line", "Curve", "Measure"].includes(tool)) return;
    const point = svgPosition(event);
    if (tool === "Point") {
      const marker = appendMark("circle");
      marker.setAttribute("cx", point.x.toFixed(1));
      marker.setAttribute("cy", point.y.toFixed(1));
      marker.setAttribute("r", "5");
      marker.classList.add("prototype-point");
      setSelectedElement("Temporary reference point", "Added as an SVG marker; it is not a constrained or editable CAD point.");
      setStatus(`Temporary point placed at ${point.x.toFixed(0)}, ${point.y.toFixed(0)} SVG units.`);
      return;
    }

    pendingPoints.push(point);
    const requiredPoints = tool === "Curve" ? 3 : 2;
    if (pendingPoints.length < requiredPoints) {
      setStatus(`${tool}: choose point ${pendingPoints.length + 1} of ${requiredPoints}.`);
      return;
    }

    const [start, middle, end] = pendingPoints;
    if (tool === "Line") {
      const line = appendMark("line");
      line.setAttribute("x1", start.x.toFixed(1));
      line.setAttribute("y1", start.y.toFixed(1));
      line.setAttribute("x2", middle.x.toFixed(1));
      line.setAttribute("y2", middle.y.toFixed(1));
      setSelectedElement("Temporary line", "SVG line mark · length and endpoint constraints are not calculated.");
      setStatus("Temporary line added · no geometric constraints are applied.");
    } else if (tool === "Curve") {
      const curve = appendMark("path");
      curve.setAttribute("d", `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${middle.x.toFixed(1)} ${middle.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`);
      setSelectedElement("Temporary curve", "SVG quadratic curve mark · control handles are not editable.");
      setStatus("Temporary three-point curve added · sample geometry only.");
    } else {
      const distance = Math.hypot(middle.x - start.x, middle.y - start.y);
      const line = appendMark("line");
      line.setAttribute("x1", start.x.toFixed(1));
      line.setAttribute("y1", start.y.toFixed(1));
      line.setAttribute("x2", middle.x.toFixed(1));
      line.setAttribute("y2", middle.y.toFixed(1));
      line.classList.add("prototype-measure");
      const label = appendMark("text");
      label.setAttribute("x", ((start.x + middle.x) / 2).toFixed(1));
      label.setAttribute("y", ((start.y + middle.y) / 2 - 8).toFixed(1));
      label.dataset.selectElement = "Measurement annotation";
      label.classList.add("prototype-label");
      label.textContent = `${distance.toFixed(1)} SVG units`;
      setSelectedElement("Temporary measurement", "Distance is in SVG units, not centimeters; this is not a physical pattern measurement.");
      setStatus(`Temporary distance: ${distance.toFixed(1)} SVG units · not a physical measurement.`);
    }
    pendingPoints = [];
  });

  svg.addEventListener("pointerdown", event => {
    if (activeTool() !== "Pan") return;
    panDrag = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      panX: Number(svg.dataset.panX) || 0,
      panY: Number(svg.dataset.panY) || 0
    };
    canvas.classList.add("is-panning");
    event.preventDefault();
  });
  window.addEventListener("pointermove", event => {
    if (!panDrag || event.pointerId !== panDrag.pointerId) return;
    svg.dataset.panX = String(panDrag.panX + event.clientX - panDrag.x);
    svg.dataset.panY = String(panDrag.panY + event.clientY - panDrag.y);
    renderTransform();
  });
  const finishPan = event => {
    if (!panDrag || event.pointerId !== panDrag.pointerId) return;
    panDrag = null;
    canvas.classList.remove("is-panning");
    setStatus("Canvas panned · view position is temporary.");
  };
  window.addEventListener("pointerup", finishPan);
  window.addEventListener("pointercancel", finishPan);
}

/*
function initializeGeometryEditorPhase2(root) {
  const storageKey = "patnex-version-b-geometry-v1";
  const canvas = root.querySelector("[data-editor-canvas]");
  const svg = canvas?.querySelector("svg");
  const geometryLayer = svg?.querySelector("[data-geometry-layer]");
  if (!canvas || !svg || !geometryLayer) return;

  const ns = "http://www.w3.org/2000/svg";
  let sequence = 100;
  let activePieceId = "FS-FR-01";
  let activeTool = "Select";
  let selected = { type:"piece", id:activePieceId };
  let pending = null;
  let drag = null;
  let dragSnapshot = null;
  let pan = null;
  let pendingPolygon = [];
  const undoHistory = [];
  const redoHistory = [];

  const defaultModel = () => {
    const makePiece = (id,name,coordinates,metadata) => {
      const vertices = coordinates.map((p,i)=>({id:`V-${id}-${i+1}`,x:p[0],y:p[1],kind:"boundary"}));
      const edges = vertices.map((v,i)=>({id:`E-${id}-${i+1}`,from:v.id,to:vertices[(i+1)%vertices.length].id,type:"line"}));
      return {id,name,vertices,edges,closed:true,curves:[],measurements:[],metadata};
    };
    return {version:2,pieces:[
      makePiece("FS-FR-01","Front panel",[[320,168],[405,128],[595,128],[680,168],[650,273],[632,553],[368,553],[350,273]],{baseSize:"M",sampleWidth:36,sampleHeight:62}),
      makePiece("FS-BK-01","Back panel",[[325,168],[410,128],[590,128],[675,168],[645,273],[628,553],[372,553],[355,273]],{baseSize:"M",sampleWidth:38,sampleHeight:64}),
      makePiece("FS-SL-01","Two-piece sleeve",[[390,220],[540,220],[610,510],[470,550],[350,500]],{baseSize:"M",sampleWidth:28,sampleHeight:60}),
      makePiece("FS-AC-01","Pocket / collar set",[[420,300],[520,300],[520,390],[420,390]],{baseSize:"M",sampleWidth:24,sampleHeight:32})
    ]};
  };

  let model = defaultModel();
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.pieces?.every(piece=>Array.isArray(piece.vertices)&&Array.isArray(piece.edges))) model = parsed;
      model.version = 2;
      model.pieces.forEach(piece => {
        piece.curves ||= [];
        piece.measurements ||= [];
        piece.metadata ||= {};
        piece.edges.forEach(edge => edge.type ||= "line");
      });
    }
  } catch (_) {
    model = defaultModel();
  }

  const clone = value => JSON.parse(JSON.stringify(value));
  const activePiece = () => model.pieces.find(piece=>piece.id===activePieceId);
  const getVertex = (piece,id) => piece.vertices.find(vertex=>vertex.id===id);
  const status = root.querySelector("[data-tool-status]");
  const setStatus = message => { if (status) status.textContent = message; };
  const setSelectedElement = (name,note) => {
    const output = root.querySelector("[data-selected-element]");
    const noteOutput = root.querySelector("[data-element-note]");
    if (output) output.textContent = name;
    if (noteOutput) noteOutput.textContent = note;
  };
  const persist = () => {
    localStorage.setItem(storageKey,JSON.stringify(model));
    const saveStatus = root.querySelector("[data-save-status]");
    if (saveStatus) saveStatus.textContent = "Geometry saved in this browser";
  };
  const validation = piece => {
    const issues = [];
    const ids = new Set(model.pieces.map(p=>p.id));
    if (!ids.has(piece.id)) issues.push("Piece ID is not registered.");
    const vertexIds = new Set(piece.vertices.map(v=>v.id));
    if (vertexIds.size!==piece.vertices.length) issues.push("Duplicate vertex IDs detected.");
    if (piece.closed && piece.vertices.length<3) issues.push("A closed boundary needs at least 3 vertices.");
    piece.edges.forEach(edge=>{
      if (!vertexIds.has(edge.from)||!vertexIds.has(edge.to)) issues.push(`Edge ${edge.id} has a missing vertex reference.`);
      if (edge.from===edge.to) issues.push(`Edge ${edge.id} is a self connection.`);
    });
    const edgeKeys = piece.edges.map(e=>[e.from,e.to].sort().join(":"));
    if (new Set(edgeKeys).size!==edgeKeys.length) issues.push("Duplicate edge connections detected.");
    piece.curves.forEach(curve=>{
      if (!vertexIds.has(curve.startVertexId)||!vertexIds.has(curve.controlVertexId)||!vertexIds.has(curve.endVertexId)) issues.push(`Curve ${curve.id} has a missing vertex reference.`);
    });
    return issues;
  };
  const pushHistory = (before,label) => {
    undoHistory.push({model:clone(before),label});
    if (undoHistory.length>60) undoHistory.shift();
    redoHistory.length = 0;
  };
  const commit = (label,operation) => {
    const before = clone(model);
    operation();
    pushHistory(before,label);
    persist();
    render();
  };

  const createSvg = (tag,attributes={}) => {
    const element = document.createElementNS(ns,tag);
    Object.entries(attributes).forEach(([key,value])=>element.setAttribute(key,String(value)));
    return element;
  };
  const svgPosition = event => {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  };
  const renderTransform = () => {
    const zoom = Number(root.querySelector("[data-zoom-value]")?.textContent.replace("%",""))||100;
    svg.style.transform = `translate(${Number(svg.dataset.panX)||0}px, ${Number(svg.dataset.panY)||0}px) scale(${zoom/100})`;
  };

  const injectControls = () => {
    const toolRail = root.querySelector(".tool-rail");
    toolRail?.insertAdjacentHTML("beforeend",`
      <span class="tool-divider"></span>
      <button type="button" class="tool" data-edit-tool="Add Vertex" aria-label="Add vertex" title="Add vertex to an edge">＋V</button>
      <button type="button" class="tool" data-edit-tool="Delete Vertex" aria-label="Delete selected vertex" title="Delete selected vertex">−V</button>
      <button type="button" class="tool" data-edit-tool="Split Edge" aria-label="Split selected edge" title="Split selected edge">÷E</button>
      <button type="button" class="tool" data-edit-tool="Delete Edge" aria-label="Delete selected edge" title="Delete selected edge">−E</button>
      <button type="button" class="tool" data-edit-tool="Connect" aria-label="Connect vertices" title="Connect two vertices">V/V</button>
    `);
    const workbar = root.querySelector(".workbar");
    workbar?.insertAdjacentHTML("beforeend",`
      <button type="button" class="btn sm" data-piece-action="duplicate" title="Duplicate selected piece">Duplicate</button>
      <button type="button" class="btn sm" data-piece-action="rename" title="Rename selected piece">Rename</button>
      <button type="button" class="btn sm" data-piece-action="delete" title="Delete selected piece">Delete</button>
      <button type="button" class="btn sm" data-undo title="Undo (Ctrl+Z)">↶ Undo</button>
      <button type="button" class="btn sm" data-redo title="Redo (Ctrl+Y)">↷ Redo</button>
    `);
    const inspector = root.querySelector(".properties");
    inspector?.insertAdjacentHTML("beforeend",`
      <div class="prop-group geometry-selection-details" data-selection-details></div>
      <div class="prop-group"><h3>Boundary</h3>
        <div class="row geometry-boundary-actions">
          <button type="button" class="btn sm" data-boundary="close">Close</button>
          <button type="button" class="btn sm" data-boundary="open">Open</button>
        </div>
        <label class="field" style="margin-top:8px"><span class="tiny muted">Rename piece</span><input class="control" data-piece-name-input value=""></label>
        <button type="button" class="btn sm" style="margin-top:7px" data-piece-action="rename-inline">Apply name</button>
      </div>
    `);
  };
  injectControls();

  const storageKey = "patnex-version-b-geometry-v1";
  const canvas = root.querySelector("[data-editor-canvas]");
  const svg = canvas?.querySelector("svg");
  const geometryLayer = svg?.querySelector("[data-geometry-layer]");
  if (!canvas || !svg || !geometryLayer) return;

  const namespace = "http://www.w3.org/2000/svg";
  let nextId = 1;
  let activeTool = "Select";
  let activePieceId = "FS-FR-01";
  let selected = { type: "piece", id: activePieceId };
  let drag = null;
  let panDrag = null;
  let pendingPolygon = [];
  let pendingLine = null;
  let pendingCurve = null;
  let suppressCanvasClick = false;
  const currentTool = () => root.querySelector("[data-geometry-tool].active")?.dataset.geometryTool || activeTool;

  const makeVertices = coordinates => coordinates.map((point, index) => ({
    id: `V-${nextId++}`,
    x: point[0],
    y: point[1],
    kind: "boundary"
  }));
  const makeEdges = vertices => vertices.map((vertex, index) => ({
    id: `E-${nextId++}`,
    from: vertex.id,
    to: vertices[(index + 1) % vertices.length].id
  }));

  const createDefaultModel = () => {
    nextId = 1;
    const frontVertices = makeVertices([[320,168],[405,128],[595,128],[680,168],[650,273],[632,553],[368,553],[350,273]]);
    const backVertices = makeVertices([[325,168],[410,128],[590,128],[675,168],[645,273],[628,553],[372,553],[355,273]]);
    const sleeveVertices = makeVertices([[390,220],[540,220],[610,510],[470,550],[350,500]]);
    const accessoryVertices = makeVertices([[420,300],[520,300],[520,390],[420,390]]);
    const pieces = [
      { id:"FS-FR-01", name:"Front panel", vertices:frontVertices, edges:makeEdges(frontVertices), closed:true, curves:[], measurements:[], metadata:{baseSize:"M",sampleWidth:36,sampleHeight:62} },
      { id:"FS-BK-01", name:"Back panel", vertices:backVertices, edges:makeEdges(backVertices), closed:true, curves:[], measurements:[], metadata:{baseSize:"M",sampleWidth:38,sampleHeight:64} },
      { id:"FS-SL-01", name:"Two-piece sleeve", vertices:sleeveVertices, edges:makeEdges(sleeveVertices), closed:true, curves:[], measurements:[], metadata:{baseSize:"M",sampleWidth:28,sampleHeight:60} },
      { id:"FS-AC-01", name:"Pocket / collar set", vertices:accessoryVertices, edges:makeEdges(accessoryVertices), closed:true, curves:[], measurements:[], metadata:{baseSize:"M",sampleWidth:24,sampleHeight:32} }
    ];
    return { version:1, pieces };
  };

  let model;
  try {
    const saved = localStorage.getItem(storageKey);
    model = saved ? JSON.parse(saved) : createDefaultModel();
  } catch (error) {
    model = createDefaultModel();
  }

  const activePiece = () => model.pieces.find(piece => piece.id === activePieceId);
  const getVertex = (piece, id) => piece.vertices.find(vertex => vertex.id === id);
  const status = root.querySelector("[data-tool-status]");
  const setStatus = message => { if (status) status.textContent = message; };
  const setElementProperties = (name, note) => {
    const nameOutput = root.querySelector("[data-selected-element]");
    const noteOutput = root.querySelector("[data-element-note]");
    if (nameOutput) nameOutput.textContent = name;
    if (noteOutput) noteOutput.textContent = note;
  };
  const svgPosition = event => {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  };
  const createSvg = (tag, attributes={}) => {
    const element = document.createElementNS(namespace, tag);
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, String(value)));
    return element;
  };
  const validatePiece = piece => {
    const issues = [];
    if (piece.closed && piece.vertices.length < 3) issues.push("A closed boundary needs at least 3 vertices.");
    if (!piece.closed && piece.vertices.length > 0) issues.push("Boundary is open.");
    const vertexIds = new Set(piece.vertices.map(vertex => vertex.id));
    if (vertexIds.size !== piece.vertices.length) issues.push("Duplicate vertex IDs detected.");
    piece.edges.forEach(edge => {
      if (!vertexIds.has(edge.from) || !vertexIds.has(edge.to)) issues.push(`Edge ${edge.id} references a missing vertex.`);
      if (edge.from === edge.to) issues.push(`Edge ${edge.id} is self-connected.`);
    });
    return issues;
  };

  const updatePropertyPanel = () => {
    const piece = activePiece();
    root.querySelector("[data-piece-name]").textContent = piece.name.replace(" shirt","").replace("Two-piece ","");
    root.querySelector(".editor-inspector [data-piece-id]").textContent = piece.id;
    root.querySelector("[data-piece-vertices]").textContent = String(piece.vertices.length);
    root.querySelector("[data-piece-edges]").textContent = String(piece.edges.length);
    root.querySelector("[data-piece-closed]").textContent = piece.closed ? "Closed" : "Open";
    root.querySelector("[data-piece-curves]").textContent = String(piece.curves.length);
    const issues = validatePiece(piece);
    root.querySelector("[data-geometry-validation]").textContent = issues.length ? issues.join(" ") : "No validation issues.";
  };

  const renderTransform = () => {
    const zoom = Number(root.querySelector("[data-zoom-value]")?.textContent.replace("%", "")) || 100;
    const x = Number(svg.dataset.panX) || 0;
    const y = Number(svg.dataset.panY) || 0;
    svg.style.transform = `translate(${x}px, ${y}px) scale(${zoom / 100})`;
  };

  const renderGeometry = () => {
    geometryLayer.replaceChildren();
    const piece = activePiece();
    updatePropertyPanel();

    const boundaryVertices = piece.vertices.filter(vertex => vertex.kind !== "control");
    if (boundaryVertices.length >= 2) {
      const points = boundaryVertices.map(vertex => `${vertex.x},${vertex.y}`).join(" ");
      const outline = piece.closed
        ? createSvg("path", { d:`M ${boundaryVertices.map(vertex=>`${vertex.x} ${vertex.y}`).join(" L ")} Z`, class:"geometry-outline" })
        : createSvg("polyline", { points, class:"geometry-outline geometry-open" });
      outline.dataset.geometryType = "piece";
      outline.dataset.pieceId = piece.id;
      geometryLayer.appendChild(outline);

      const xs = boundaryVertices.map(vertex=>vertex.x);
      const ys = boundaryVertices.map(vertex=>vertex.y);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const centerX = (minX+maxX)/2;
      const seam = createSvg("path",{d:`M ${minX-8} ${minY-8} L ${maxX+8} ${minY-8} L ${maxX+8} ${maxY+8} L ${minX-8} ${maxY+8} Z`,class:"geometry-seam", "data-seam-layer":"true"});
      geometryLayer.appendChild(seam);
      const grain = createSvg("line",{x1:centerX,y1:minY,x2:centerX,y2:maxY,class:"geometry-grain","data-grain-layer":"true"});
      geometryLayer.appendChild(grain);
      const label = createSvg("text",{x:centerX,y:(minY+maxY)/2,class:"geometry-piece-label","data-label-layer":"true","text-anchor":"middle"});
      label.textContent = `${piece.name.toUpperCase()} · ${piece.id}`;
      geometryLayer.appendChild(label);
    }

    piece.edges.forEach(edge => {
      const from = getVertex(piece, edge.from);
      const to = getVertex(piece, edge.to);
      if (!from || !to) return;
      const line = createSvg("line", {
        x1:from.x, y1:from.y, x2:to.x, y2:to.y,
        class:`geometry-edge${selected.type==="edge" && selected.id===edge.id?" is-selected":""}`
      });
      line.dataset.edgeId = edge.id;
      line.addEventListener("pointerdown", event => {
        if (currentTool() !== "Select") return;
        event.stopPropagation();
        selected = { type:"edge", id:edge.id };
        setElementProperties(`Edge ${edge.id}`, "Connected model edge; moving an endpoint updates this edge.");
        setStatus(`Selected edge ${edge.id}.`);
        renderGeometry();
      });
      geometryLayer.appendChild(line);
    });

    piece.curves.forEach(curve => {
      const start = getVertex(piece, curve.startVertexId);
      const control = getVertex(piece, curve.controlVertexId);
      const end = getVertex(piece, curve.endVertexId);
      if (!start || !control || !end) return;
      geometryLayer.appendChild(createSvg("line",{x1:start.x,y1:start.y,x2:control.x,y2:control.y,class:"curve-handle"}));
      geometryLayer.appendChild(createSvg("line",{x1:control.x,y1:control.y,x2:end.x,y2:end.y,class:"curve-handle"}));
      const path = createSvg("path",{d:`M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`,class:`geometry-curves${selected.type==="curve" && selected.id===curve.id?" is-selected":""}`});
      path.dataset.curveId = curve.id;
      path.addEventListener("pointerdown", event => {
        event.stopPropagation();
        selected = { type:"curve", id:curve.id };
        setElementProperties(`Quadratic curve ${curve.id}`, "Three model vertices define this curve.");
        setStatus(`Selected curve ${curve.id}.`);
        renderGeometry();
      });
      geometryLayer.appendChild(path);
    });

    piece.measurements.forEach(measurement => {
      const from = getVertex(piece, measurement.from);
      const to = getVertex(piece, measurement.to);
      if (!from || !to) return;
      const distance = Math.hypot(to.x-from.x,to.y-from.y);
      geometryLayer.appendChild(createSvg("line",{x1:from.x,y1:from.y,x2:to.x,y2:to.y,class:"geometry-measurement"}));
      const label = createSvg("text",{x:(from.x+to.x)/2,y:(from.y+to.y)/2-8,class:"geometry-measurement-label"});
      label.textContent = `${distance.toFixed(1)} SVG units`;
      geometryLayer.appendChild(label);
    });

    piece.vertices.forEach(vertex => {
      const circle = createSvg("circle", {
        cx:vertex.x, cy:vertex.y, r:vertex.kind==="control"?6:7,
        class:`geometry-vertex ${vertex.kind==="control"?"geometry-control":""}${selected.type==="vertex" && selected.id===vertex.id?" is-selected":""}`,
        tabindex:"0","data-vertex-id":vertex.id
      });
      circle.addEventListener("pointerdown", event => {
        event.stopPropagation();
        event.preventTargetDrag = true;
        if (currentTool() === "Select") {
          selected = { type:"vertex", id:vertex.id };
          setElementProperties(`${vertex.kind==="control"?"Control":"Drafting"} vertex ${vertex.id}`, `Model coordinates: ${vertex.x.toFixed(1)}, ${vertex.y.toFixed(1)} SVG units.`);
          setStatus(`Selected vertex ${vertex.id}. Dragging is available in Select tool.`);
          renderGeometry();
        }
        if (currentTool() === "Select") {
          drag = { pointerId:event.pointerId, vertexId:vertex.id };
          svg.setPointerCapture?.(event.pointerId);
          event.preventDefault();
        }
      });
      geometryLayer.appendChild(circle);
    });

    if (pendingPolygon.length >= 1) {
      const pointString = pendingPolygon.map(point=>`${point.x},${point.y}`).join(" ");
      geometryLayer.appendChild(createSvg("polyline",{points:pointString,class:"geometry-polygon-preview"}));
    }
  };

  const saveGeometry = () => {
    localStorage.setItem(storageKey, JSON.stringify(model));
    const saveStatus = root.querySelector("[data-save-status]");
    if (saveStatus) saveStatus.textContent = "Geometry saved in this browser";
  };

  root.querySelectorAll("[data-piece-select]").forEach(button => {
    button.addEventListener("click", () => {
      activePieceId = button.dataset.pieceId;
      pendingPolygon = [];
      pendingLine = null;
      pendingCurve = null;
      selected = { type:"piece", id:activePieceId };
      root.querySelectorAll("[data-piece-select]").forEach(item => item.classList.toggle("active",item===button));
      root.querySelector("[data-canvas-piece-title]").textContent = button.dataset.pieceSelect.toUpperCase();
      setElementProperties("Pattern piece", "Model coordinates are SVG prototype units.");
      setStatus(`Selected ${button.dataset.pieceSelect}.`);
      renderGeometry();
    });
  });

  root.querySelectorAll("[data-geometry-tool]").forEach(button => {
    button.addEventListener("click", () => {
      activeTool = button.dataset.geometryTool;
      pendingLine = null;
      pendingCurve = null;
      root.querySelectorAll("[data-geometry-tool]").forEach(item => item.classList.toggle("active",item===button));
      canvas.classList.toggle("tool-pan",activeTool==="Pan");
      const message = {
        Select:"Select tool · select or drag model vertices.",
        Point:"Point tool · click the canvas to add a model vertex.",
        Line:"Line tool · select two existing vertices.",
        Polygon:"Polygon tool · click the canvas for vertices; close with 3 or more vertices.",
        Curve:"Curve tool · select start vertex, then control position, then end vertex.",
        Measure:"Measure tool · select two existing vertices.",
        Pan:"Pan tool · drag the canvas."
      };
      setStatus(message[activeTool]);
    });
  });

  root.querySelector("[data-save-geometry]").addEventListener("click", saveGeometry);
  root.querySelector("[data-reset-geometry]").addEventListener("click", () => {
    model = createDefaultModel();
    localStorage.removeItem(storageKey);
    pendingPolygon = [];
    pendingLine = null;
    pendingCurve = null;
    selected = { type:"piece", id:activePieceId };
    setStatus("Piece geometry reset to the original prototype model.");
    renderGeometry();
  });

  root.querySelector("[data-polygon-cancel]").addEventListener("click", () => {
    pendingPolygon = [];
    setStatus("Polygon draft cancelled.");
    renderGeometry();
  });
  root.querySelector("[data-polygon-close]").addEventListener("click", () => {
    const piece = activePiece();
    if (pendingPolygon.length < 3) {
      setStatus("A closed boundary needs at least 3 vertices.");
      return;
    }
    const newVertices = pendingPolygon.map(point => ({id:`V-${nextId++}`,x:point.x,y:point.y,kind:"boundary"}));
    piece.vertices = newVertices;
    piece.edges = newVertices.map((vertex,index)=>({id:`E-${nextId++}`,from:vertex.id,to:newVertices[(index+1)%newVertices.length].id}));
    piece.closed = true;
    pendingPolygon = [];
    saveGeometry();
    setStatus("Polygon closed and added to the active piece model.");
    renderGeometry();
  });

  root.querySelector("[data-view-reset]").addEventListener("click", () => {
    svg.dataset.panX = "0";
    svg.dataset.panY = "0";
    root.querySelector("[data-zoom-value]").textContent = "100%";
    renderTransform();
    setStatus("View fitted to 100%.");
  });
  root.querySelectorAll("[data-zoom]").forEach(button => button.addEventListener("click", () => {
    const output = root.querySelector("[data-zoom-value]");
    const current = Number(output.textContent.replace("%","")) || 100;
    const next = Math.max(50,Math.min(200,current+(button.dataset.zoom==="in"?10:-10)));
    output.textContent = `${next}%`;
    renderTransform();
    setStatus(`Canvas zoom ${next}%.`);
  }));

  root.querySelectorAll("[data-layer]").forEach(input => input.addEventListener("change", () => {
    const selectors = {seam:"[data-seam-layer]",grain:"[data-grain-layer]",points:"[data-vertex-layer]",labels:"[data-label-layer]"};
    if (input.dataset.layer==="points") {
      geometryLayer.querySelectorAll(".geometry-vertex").forEach(element=>element.classList.toggle("layer-hidden",!input.checked));
    } else if (input.dataset.layer==="seam") {
      geometryLayer.querySelectorAll("[data-seam-layer]").forEach(element=>element.classList.toggle("layer-hidden",!input.checked));
    } else if (input.dataset.layer==="grain") {
      geometryLayer.querySelectorAll("[data-grain-layer]").forEach(element=>element.classList.toggle("layer-hidden",!input.checked));
    } else if (input.dataset.layer==="labels") {
      geometryLayer.querySelectorAll("[data-label-layer]").forEach(element=>element.classList.toggle("layer-hidden",!input.checked));
    }
  }));

  svg.addEventListener("click", event => {
    if (suppressCanvasClick) {
      suppressCanvasClick = false;
      return;
    }
    if (drag) return;
    if (["Pan","Select"].includes(currentTool())) return;
    const piece = activePiece();
    const point = svgPosition(event);
    if (currentTool()==="Point") {
      if (piece.vertices.some(vertex=>Math.hypot(vertex.x-point.x,vertex.y-point.y)<12)) {
        setStatus("A vertex already exists near that position.");
        return;
      }
      piece.vertices.push({id:`V-${nextId++}`,x:point.x,y:point.y,kind:"boundary"});
      selected = { type:"vertex", id:piece.vertices[piece.vertices.length-1].id };
      setStatus("Model vertex added.");
      renderGeometry();
      return;
    }
    if (currentTool()==="Polygon") {
      pendingPolygon.push({x:point.x,y:point.y});
      setStatus(`Polygon draft: ${pendingPolygon.length} vertex${pendingPolygon.length===1?"":"es"}; close with 3 or more.`);
      renderGeometry();
      return;
    }
    if (currentTool()==="Line") {
      const target = event.target.closest?.("[data-vertex-id]");
      if (!target) {
        setStatus("Line tool requires an existing vertex.");
        return;
      }
      const vertexId = target.dataset.vertexId;
      if (!pendingLine) {
        pendingLine = vertexId;
        setStatus("First vertex selected. Select a second vertex.");
        return;
      }
      if (pendingLine===vertexId) {
        setStatus("An edge cannot connect a vertex to itself.");
        return;
      }
      const duplicate = piece.edges.some(edge=>(edge.from===pendingLine&&edge.to===vertexId)||(edge.to===pendingLine&&edge.from===vertexId));
      if (!duplicate) piece.edges.push({id:`E-${nextId++}`,from:pendingLine,to:vertexId});
      piece.closed = piece.vertices.length>=3 && piece.edges.length>=3;
      pendingLine = null;
      setStatus(duplicate?"Edge already exists.":"Connected edge added.");
      renderGeometry();
      return;
    }
    if (currentTool()==="Curve") {
      const target = event.target.closest?.("[data-vertex-id]");
      if (!pendingCurve) {
        if (!target) { setStatus("Select an existing start vertex."); return; }
        pendingCurve = {startVertexId:target.dataset.vertexId};
        setStatus("Curve start selected. Choose a control position.");
        return;
      }
      if (!pendingCurve.controlVertexId) {
        const control = {id:`V-${nextId++}`,x:point.x,y:point.y,kind:"control"};
        piece.vertices.push(control);
        pendingCurve.controlVertexId = control.id;
        setStatus("Control point placed. Select an existing end vertex.");
        renderGeometry();
        return;
      }
      if (!target) { setStatus("Select an existing end vertex."); return; }
      pendingCurve.endVertexId = target.dataset.vertexId;
      if (pendingCurve.startVertexId===pendingCurve.endVertexId) {
        setStatus("Curve start and end vertices must differ.");
        pendingCurve = null;
        return;
      }
      piece.curves.push({id:`C-${nextId++}`,...pendingCurve});
      pendingCurve = null;
      setStatus("Quadratic curve added to the geometry model.");
      renderGeometry();
      return;
    }
    if (currentTool()==="Measure") {
      const target = event.target.closest?.("[data-vertex-id]");
      if (!pendingLine) {
        if (!target) { setStatus("Select an existing first vertex."); return; }
        pendingLine = target.dataset.vertexId;
        setStatus("First measurement vertex selected.");
        return;
      }
      if (!target) { setStatus("Select an existing second vertex."); return; }
      if (pendingLine!==target.dataset.vertexId) {
        piece.measurements.push({id:`M-${nextId++}`,from:pendingLine,to:target.dataset.vertexId});
        setStatus("Prototype SVG-unit measurement reference added.");
      }
      pendingLine = null;
      renderGeometry();
    }
  });

  svg.addEventListener("pointerdown", event => {
    const vertexElement = event.target.closest?.("[data-vertex-id]");
    if (vertexElement && currentTool()=="Select") {
      const vertex = getVertex(activePiece(),vertexElement.dataset.vertexId);
      if (!vertex) return;
      selected = { type:"vertex", id:vertex.id };
      setElementProperties(`${vertex.kind==="control"?"Control":"Drafting"} vertex ${vertex.id}`, `Model coordinates: ${vertex.x.toFixed(1)}, ${vertex.y.toFixed(1)} SVG units.`);
      drag = {pointerId:event.pointerId,vertexId:vertex.id};
      svg.setPointerCapture?.(event.pointerId);
      event.preventDefault();
      return;
    }
    if (currentTool()=="Pan") {
      panDrag = {pointerId:event.pointerId,x:event.clientX,y:event.clientY,panX:Number(svg.dataset.panX)||0,panY:Number(svg.dataset.panY)||0};
      canvas.classList.add("is-panning");
      event.preventDefault();
    }
  });
  window.addEventListener("pointermove", event => {
    if (drag && event.pointerId===drag.pointerId) {
      const point = svgPosition(event);
      const piece = activePiece();
      const vertex = getVertex(piece,drag.vertexId);
      if (vertex) {
        vertex.x = Math.max(0,Math.min(1000,point.x));
        vertex.y = Math.max(0,Math.min(680,point.y));
        setElementProperties(`${vertex.kind==="control"?"Control":"Drafting"} vertex ${vertex.id}`, `Model coordinates: ${vertex.x.toFixed(1)}, ${vertex.y.toFixed(1)} SVG units.`);
        renderGeometry();
      }
    }
    if (panDrag && event.pointerId===panDrag.pointerId) {
      svg.dataset.panX = String(panDrag.panX+event.clientX-panDrag.x);
      svg.dataset.panY = String(panDrag.panY+event.clientY-panDrag.y);
      renderTransform();
    }
  });
  const finishInteraction = event => {
    if (drag && event.pointerId===drag.pointerId) {
      drag = null;
      setStatus("Vertex moved in the geometry model.");
    }
    if (panDrag && event.pointerId===panDrag.pointerId) {
      panDrag = null;
      canvas.classList.remove("is-panning");
      setStatus("Canvas panned.");
    }
  };
  window.addEventListener("pointerup",finishInteraction);
  window.addEventListener("pointercancel",finishInteraction);

  svg.addEventListener("keydown", event => {
    if (event.key==="Escape") {
      pendingPolygon = [];
      pendingLine = null;
      pendingCurve = null;
      setStatus("Incomplete geometry operation cancelled.");
      renderGeometry();
    }
  });

  renderGeometry();
}

*/
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector("[data-screen]");
  if (!root) return;
  const current = root.dataset.screen;
  if(current==="login"){root.innerHTML=login();renderAuthMode("signin");root.querySelector("[data-auth-form]").addEventListener("submit",handleAuthSubmit);root.querySelector("[data-auth-toggle]").addEventListener("click",()=>renderAuthMode(root.querySelector("[data-auth-form]").dataset.mode==="signup"?"signin":"signup"));if(currentUser())location.replace(authRedirect());return;}
  if(current!=="gallery"&&!currentUser()){location.replace(`login.html?next=${encodeURIComponent(`${screens.find(item=>item[0]===current)?.[3]||"dashboard.html"}${location.search}`)}`);return;}
  const isPatternEditor = current === "pattern-editor";
  if (current === "gallery") {
    root.innerHTML = gallery();
    return;
  }
  const screen = screens.find(item => item[0] === current);
  const renderPage=current==="login"?login:pageLayouts[current]||pages[current];
  if (!screen || !renderPage) {
    root.innerHTML = '<main class="main"><div class="note">This studio screen could not be loaded.</div></main>';
    return;
  }
  const mainClass=current==="home"?"main home-main":isPatternEditor?"main editor-main":"main";
  const contentClass=current==="home"?"content home-content":isPatternEditor?"content editor-content":"content";
  root.innerHTML=`<div class="frame">${sidebar(current)}<main class="${mainClass}">${topbar(screen[1])}<div class="${contentClass}">${renderPage()}</div></main></div>`;
  if(isPatternEditor)addEditorGarmentReference(root);
  bindStudioSearch(root);
  if(window.PATNEX_PROJECTS&&current==="pattern-editor"){
    const active=window.PATNEX_PROJECTS.activeProject();
    if(active){
      const headElement=root.querySelector(".pagehead h1");
      if(headElement)headElement.textContent=active.name;
      const context=document.createElement("div");
      context.className="active-project-context";
      context.innerHTML=`<span class="status-dot"></span><b>${escapeStudioHtml(active.name)}</b><button type="button" class="btn sm" data-back-projects>Projects</button>`;
      root.querySelector(".pagehead")?.prepend(context);
    }
  }
  if(window.PATNEX_PROJECTS&&current==="my-projects")renderProjectRegistry(root);
  root.addEventListener("click",event=>{
    if(event.target.closest("[data-signout]")){signOut();return;}
    const frame=root.querySelector(".frame");
    const menuToggle=event.target.closest("[data-sidebar-toggle]");
    if(menuToggle){
      const open=frame.classList.toggle("sidebar-open");
      menuToggle.setAttribute("aria-expanded",String(open));
      menuToggle.setAttribute("aria-label",open?"Close navigation":"Open navigation");
      return;
    }
    if(frame.classList.contains("sidebar-open")&&!event.target.closest(".sidebar")){
      frame.classList.remove("sidebar-open");
      const toggle=root.querySelector("[data-sidebar-toggle]");
      toggle?.setAttribute("aria-expanded","false");
      toggle?.setAttribute("aria-label","Open navigation");
    }
    const downloadActive=event.target.closest("[data-download-active-project]");
    if(downloadActive){
      const payload=window.PATNEX_PROJECTS?.exportProject(downloadActive.dataset.downloadActiveProject);
      if(payload){const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=`${(payload.project.name||"PATNEX").replace(/[^a-z0-9_-]+/gi,"_")}.patnex.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
      return;
    }
    if(event.target.closest("[data-back-projects]")){
      window.PATNEX_PROJECTS?.saveActiveProject();
      window.location.href="my-projects.html";
      return;
    }
    if(event.target.closest("[data-import-project]")){
      root.querySelector("[data-import-file]")?.click();
      return;
    }
    const homeOpen=event.target.closest("[data-home-open-project]");
    if(homeOpen&&window.PATNEX_PROJECTS?.openProject(homeOpen.dataset.homeOpenProject)){
      window.location.href="pattern-editor.html";
    }
  });
  root.querySelector("[data-import-file]")?.addEventListener("change",event=>{
    const file=event.target.files?.[0];
    if(!file)return;
    const reader=new FileReader();
    reader.onload=()=>{
      let payload;
      try{payload=JSON.parse(reader.result);}
      catch(_){alert("The selected file is not valid PATNEX JSON.");return;}
      if(payload.format!=="PATNEX_PROJECT"||!payload.project?.name||!payload.project?.id){
        alert("This is not a valid PATNEX project export.");
        return;
      }
      const imported=window.PATNEX_PROJECTS.importProject(payload,`${payload.project.name} Imported`);
      if(imported)renderProjectRegistry(root);
      else alert("The selected PATNEX project could not be imported.");
    };
    reader.onerror=()=>alert("The selected project file could not be read.");
    reader.readAsText(file);
  });
  root.querySelectorAll(".measurement-value").forEach(field => { if (!field.disabled) field.type = "number"; });
  if(isPatternEditor&&window.PATNEX_PROJECTS){
    setInterval(()=>{window.PATNEX_PROJECTS.saveActiveProject();},5000);
  }
  document.addEventListener("click", event => {
    const tool = event.target.closest(".tool");
    if (tool && !isPatternEditor) {
      tool.parentElement.querySelectorAll(".tool").forEach(button => button.classList.remove("active"));
      tool.classList.add("active");
    }
    const chip = event.target.closest(".chip");
    if (chip && chip.parentElement) {
      chip.parentElement.querySelectorAll(".chip").forEach(button => button.classList.remove("active"));
      chip.classList.add("active");
    }
  });
  const filterCards = () => {
    const list = document.querySelector("[data-filter-list]");
    if (!list) return;
    const term = (document.querySelector("[data-filter]")?.value || "").trim().toLowerCase();
    const activeProject = document.querySelector("[data-project-filter].active")?.dataset.projectFilter || "all";
    const activeTemplate = document.querySelector("[data-template-filter].active")?.dataset.templateFilter || "all";
    let visible = 0;
    list.querySelectorAll(".project-card,.template-card").forEach(card => {
      const matchesSearch = card.textContent.toLowerCase().includes(term);
      const matchesProject = activeProject === "all" || card.dataset.status === activeProject;
      const matchesTemplate = activeTemplate === "all" || card.dataset.templateCategory === activeTemplate.toLowerCase();
      card.hidden = !(matchesSearch && matchesProject && matchesTemplate);
      if (!card.hidden) visible++;
    });
    const empty = document.querySelector("[data-empty-projects]");
    if (empty) empty.hidden = visible > 0;
  };
  document.addEventListener("input", event => {
    if (event.target.matches("[data-filter]")) filterCards();
    if (event.target.matches(".measurement-value")) {
      const row = event.target.closest("tr");
      const values = Array.from(row.querySelectorAll(".measurement-value")).map(input => Number(input.value));
      const easeCell = row.querySelector(".measurement-ease");
      if (easeCell && values.length === 2 && values.every(Number.isFinite)) {
        const fields=row.querySelectorAll(".measurement-value");
        if(event.target===fields[0]){
          const priorEase=Number.parseFloat(easeCell.textContent.replace(",","."));
          if(Number.isFinite(priorEase))fields[1].value=(values[0]+priorEase).toFixed(1);
        }
        const updated=Array.from(fields).map(input=>Number(input.value));
        easeCell.textContent = `${updated[1] >= updated[0] ? "+" : ""}${(updated[1] - updated[0]).toFixed(1)}`;
      }
    }
  });
  document.addEventListener("change", event => {
    if (event.target.matches("[data-project-filter],[data-template-filter]")) filterCards();
    if (event.target.matches("[aria-label='Sort projects']")) {
      const list = document.querySelector("[data-filter-list]");
      if (!list) return;
      const cards = Array.from(list.children);
      const key = event.target.value === "name" ? "name" : event.target.value === "category" ? "category" : null;
      if (key) cards.sort((a,b) => a.dataset[key].localeCompare(b.dataset[key]));
      else cards.sort((a,b) => ["today","yesterday","Nov 21","Nov 18","Nov 15","Nov 10"].indexOf(a.textContent.match(/Modified ([^·]+)/)?.[1]?.trim()) - ["today","yesterday","Nov 21","Nov 18","Nov 15","Nov 10"].indexOf(b.textContent.match(/Modified ([^·]+)/)?.[1]?.trim()));
      cards.forEach(card => list.appendChild(card));
    }
    if (event.target.matches("[data-units]")) {
      const inputs = document.querySelectorAll(".measurement-value:not(:disabled)");
      const current = event.target.dataset.currentUnit || "cm";
      const next = event.target.value;
      if (current !== next) {
        const factor = next === "in" ? 1 / 2.54 : 2.54;
        inputs.forEach(input => { input.value = (Number(input.value) * factor).toFixed(1); });
        document.querySelectorAll(".measurement-ease").forEach(cell => {
          const values = Array.from(cell.closest("tr").querySelectorAll(".measurement-value:not(:disabled)")).map(input => Number(input.value));
          if (values.length === 2 && values.every(Number.isFinite)) cell.textContent = `${values[1] >= values[0] ? "+" : ""}${(values[1] - values[0]).toFixed(1)}`;
        });
        document.querySelectorAll(".table-scroll th").forEach(th => { th.textContent = th.textContent.replace(/\(cm\)|\(in\)/g, `(${next})`); });
        event.target.dataset.currentUnit = next;
      }
    }
    if (!isPatternEditor && event.target.matches("[data-layer]")) {
      const layer = event.target.dataset.layer === "labels" ? ".piece-label, .piece-meta, .annotation" : event.target.dataset.layer === "seam" ? ".seam-outline" : event.target.dataset.layer === "grain" ? ".grain-line" : ".control-points";
      document.querySelectorAll(`.editor-canvas ${layer}`).forEach(item => item.classList.toggle("layer-hidden", !event.target.checked));
    }
  });
  document.addEventListener("click", event => {
    const projectFilter = event.target.closest("[data-project-filter],[data-template-filter]");
    if (projectFilter) filterCards();
    if (event.target.closest("[data-save-geometry]") && window.PATNEX_PROJECTS) {
      window.PATNEX_PROJECTS.saveActiveProject();
    }
    const tool = event.target.closest("[data-editor-tool]");
    if (tool && !isPatternEditor) {
      document.querySelectorAll("[data-editor-tool]").forEach(button => button.classList.toggle("active", button === tool));
      const status = document.querySelector("[data-tool-status]");
      if (status) status.textContent = `Tool: ${tool.dataset.editorTool} · prototype interaction`;
    }
    const zoom = event.target.closest("[data-zoom]");
    if (zoom && !isPatternEditor) {
      const output = document.querySelector("[data-zoom-value]");
      const canvas = document.querySelector(".editor-canvas svg");
      if (output && canvas) {
        const current = Number(output.value.replace("%","")) || 100;
        const next = Math.max(50, Math.min(200, current + (zoom.dataset.zoom === "in" ? 10 : -10)));
        output.value = `${next}%`;
        output.textContent = `${next}%`;
        const panX = Number(canvas.dataset.panX) || 0;
        const panY = Number(canvas.dataset.panY) || 0;
        canvas.style.transform = `translate(${panX}px, ${panY}px) scale(${next / 100})`;
      }
    }
    const piece = event.target.closest("[data-piece-select]");
    if (piece && !isPatternEditor) {
      document.querySelectorAll("[data-piece-select]").forEach(button => button.classList.toggle("active", button === piece));
      const name = piece.dataset.pieceSelect;
      const nameLabel = document.querySelector("[data-piece-name]");
      const idLabel = document.querySelector("[data-piece-id]");
      const status = document.querySelector("[data-tool-status]");
      if (nameLabel) nameLabel.textContent = name;
      if (idLabel) idLabel.textContent = piece.dataset.pieceCode || `FS-${piece.textContent.trim().slice(0,2)}-01`;
      if (status) status.textContent = `Selected ${name} · outline shown is illustrative`;
    }
    if (event.target.closest("[data-history]")) {
      const status = document.querySelector("[data-tool-status]");
      if (status) status.textContent = "Undo/redo is a visual prototype control; no geometry history is stored.";
    }
    if (event.target.closest("[data-save-measurements]")) {
      const fields = Array.from(document.querySelectorAll(".measurement-value:not(:disabled)"));
      const invalid = fields.find(input => !input.value || !Number.isFinite(Number(input.value)) || Number(input.value) < 1 || Number(input.value) > Number(input.max));
      const feedback = document.querySelector("[data-measurement-feedback]");
      if (invalid) {
        invalid.focus();
        invalid.setCustomValidity("Enter a measurement within the indicated range.");
        invalid.reportValidity();
        invalid.addEventListener("input", () => invalid.setCustomValidity(""), { once: true });
        if (feedback) feedback.textContent = "Correct the highlighted measurement before review.";
      } else {
        const unit=document.querySelector("[data-units]")?.value||"cm", toCm=unit==="in"?2.54:1;
        const rows=Array.from(document.querySelectorAll(".table-scroll tbody tr")).map(row=>{
          const values=Array.from(row.querySelectorAll(".measurement-value"));
          return {name:row.cells[0]?.textContent.trim(),body:values[0]?.disabled?null:Number(values[0]?.value)*toCm,garment:values[1]?.disabled?null:Number(values[1]?.value)*toCm};
        });
        const previous=loadMeasurementEntry();
        const entry={version:1,unit,rows,notes:document.querySelector("[data-measurement-notes]")?.value||"",geometryScale:previous.geometryScale||{x:1,y:1},savedAt:new Date().toISOString()};
        const geometryKey="patnex-version-b-geometry-v1";
        const chest=rows.find(row=>row.name==="Chest circumference")?.garment, length=rows.find(row=>row.name==="Garment length")?.garment;
        const nextScale={x:chest?chest/108:entry.geometryScale.x,y:length?length/72.5:entry.geometryScale.y};
        try {
          const model=JSON.parse(localStorage.getItem(geometryKey)||"null"), ratioX=nextScale.x/entry.geometryScale.x, ratioY=nextScale.y/entry.geometryScale.y;
          if(model?.pieces&&Number.isFinite(ratioX)&&Number.isFinite(ratioY)&&(Math.abs(ratioX-1)>0.000001||Math.abs(ratioY-1)>0.000001)){
            model.pieces.forEach(piece=>{
              const boundary=piece.vertices.filter(vertex=>vertex.kind!=="control"); if(!boundary.length)return;
              const centerX=boundary.reduce((sum,vertex)=>sum+Number(vertex.x),0)/boundary.length, centerY=boundary.reduce((sum,vertex)=>sum+Number(vertex.y),0)/boundary.length;
              piece.vertices.forEach(vertex=>{vertex.x=centerX+(Number(vertex.x)-centerX)*ratioX;vertex.y=centerY+(Number(vertex.y)-centerY)*ratioY;});
            });
            localStorage.setItem(geometryKey,JSON.stringify(model));
          }
          entry.geometryScale=nextScale; localStorage.setItem(measurementEntryKey,JSON.stringify(entry)); window.PATNEX_PROJECTS?.saveActiveProject();
          if(feedback)feedback.textContent="Measurements saved to this project. Garment chest and length changes update the pattern geometry.";
        } catch (_) { if(feedback)feedback.textContent="Could not save measurements. Check available browser storage and try again."; }
      }
    }
    if (event.target.closest("[data-run-checks]")) {
      const feedback = document.querySelector("[data-check-feedback]");
      if (feedback) feedback.textContent = "Checklist refreshed. Geometry and fit checks still require manual review.";
    }
    if (event.target.closest("[data-grade-review]")) {
      const feedback = document.querySelector("[data-grade-feedback]");
      if (feedback) feedback.textContent = "Sample size increments reviewed. The schematic does not apply grading to pattern geometry.";
    }
    if (event.target.closest("[data-export-preview],[data-print-preview]")) {
      const feedback = document.querySelector("[data-export-feedback]");
      if (feedback) feedback.textContent = event.target.closest("[data-print-preview]") ? "Print preview settings reviewed; this prototype does not open a print dialog." : "Export setup reviewed; no file has been generated.";
    }
  });
  document.addEventListener("change", event => {
    if (event.target.matches("#print-scale")) {
      const scale = document.querySelector("[data-preview-scale]");
      const warning = document.querySelector("[data-scale-warning]");
      if (scale) scale.textContent = `Scale ${event.target.value}%`;
      if (warning) warning.textContent = event.target.value === "100" ? "Scale output to 100% and verify a printed test measurement before cutting fabric." : "50% is a review preview only. Do not use reduced-scale output to cut fabric.";
    }
  });
  document.addEventListener("submit", event => {
    if (event.target.matches("[data-create-project-form]") && window.PATNEX_PROJECTS) {
      event.preventDefault();
      const name=(event.target.elements.name?.value||event.target.querySelector("#project-name")?.value||"").trim();
      if(!name){setCustomValidityAndReturn(event.target.elements.name||event.target.querySelector("#project-name"),"Enter a project name.");return;}
      const project=window.PATNEX_PROJECTS.createProject(
        name,
        (event.target.elements.description?.value||event.target.querySelector("#project-description")?.value||"").trim(),
        event.target.elements.category?.value||event.target.querySelector("#garment-type")?.value||"Military pattern",
        event.target.elements.baseSize?.value||event.target.querySelector("#base-size")?.value||"M"
      );
      const feedback=event.target.querySelector("[data-create-project-feedback]");
      if(feedback){feedback.hidden=false;feedback.textContent=`Created ${project.name}. Opening editor…`;}
      setTimeout(()=>{window.location.href="pattern-editor.html";},150);
      return;
    }
    if (event.target.matches("[data-create-project-form]")) {
      event.preventDefault();
      const form=event.target;
      const name=form.elements.name.value.trim();
      if(!name){setCustomValidityAndReturn(form.elements.name,"Enter a project name.");return;}
      if(!window.PATNEX_PROJECTS)return;
      const project=window.PATNEX_PROJECTS.createProject(
        name,
        form.elements.description.value.trim(),
        form.elements.category.value,
        form.elements.baseSize.value
      );
      const feedback=form.querySelector("[data-create-project-feedback]");
      if(feedback){feedback.textContent=`Created ${project.name}. Opening editor…`;feedback.hidden=false;}
      setTimeout(()=>{window.location.href="pattern-editor.html";},150);
      return;
    }
    if (event.target.matches("[data-project-form]")) {
      event.preventDefault();
      if(window.PATNEX_PROJECTS){
        const name=(event.target.elements.name?.value||"").trim();
        if(!name){setCustomValidityAndReturn(event.target.elements.name,"Enter a project name.");return;}
        const project=window.PATNEX_PROJECTS.createProject(
          name,
          event.target.elements.description?.value.trim()||"",
          event.target.elements.category?.value||"Military pattern",
          event.target.elements.size?.value||"M"
        );
        const feedback=event.target.querySelector("[data-project-feedback]");
        if(feedback){feedback.hidden=false;feedback.textContent=`Created ${project.name}. Opening editor…`;}
        setTimeout(()=>{window.location.href="pattern-editor.html";},150);
      }
    }
    if (event.target.matches("[data-generation-form]")) {
      event.preventDefault();
      const category = event.target.querySelector("#gen-category").value;
      const empty = document.querySelector("[data-generation-empty]");
      const result = document.querySelector("[data-generation-result]");
      const title = document.querySelector("[data-generation-title]");
      const summary = document.querySelector("[data-generation-summary]");
      if (title) title.textContent = `${category} · simulated concept`;
      if (summary) summary.textContent = "Fixed sample preview only; validate every measurement and construction detail before use.";
      if (empty) empty.hidden = true;
      if (result) result.hidden = false;
    }
  });
});
