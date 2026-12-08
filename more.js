import { pickPhoto, choosePhoto } from "./photo.js";
import { LANGS, getLang, setLang } from "./i18n.js";
import { pushState, enablePush, disablePush } from "./push.js";
import { collection, doc, onSnapshot, setDoc, addDoc, updateDoc, deleteDoc, getDocs, serverTimestamp, arrayUnion, arrayRemove } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { signOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { auth, db, PEOPLE, myKey, $, esc, meta, icon, today, iso, parse, dayLabel, openSheet, closeSheet, confirmBox, toast, gestures, field, chips, chipValue, getTheme, setTheme } from "./core.js";

const ncol = collection(db, "notes"), bcol = collection(db, "bucket"), rcol = collection(db, "recipes"), ccol = collection(db, "bucketCats"), ecol = collection(db, "events"), carecol = collection(db, "care");
let sub = "", lead = 3, notes = [], bucket = [], bcats = [], recipes = [], events = [], care = [], photos = { akmal: "", mawa: "" };
const fail = () => toast("Could not save. Check your connection.");
const svg = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const P = {
  note: '<path d="M6 3.5h8.5L18.5 7.5v13H6z"/><path d="M14 3.5v4.5h4.5M9 12.5h6.5M9 16h4.5"/>', star: '<path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/>',
  cup: '<path d="M4.5 9h12v4.5a6 6 0 01-6 6 6 6 0 01-6-6z"/><path d="M16.5 10.5h1.5a2.2 2.2 0 010 4.5h-1.6M8.5 3.5v3M12.5 3.5v3"/>', heart: '<path d="M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0112 7.2a4.2 4.2 0 017.5 2.5C19.5 15.4 12 20 12 20z"/>',
  cake: '<path d="M4 20.5h16v-7.5H4z"/><path d="M4 16.2c1.6 1 3.4 1 5 0s3.4-1 5 0 3.4 1 5 0"/><path d="M12 13V9.5"/><path d="M12 7.2c-.9-.8-.9-1.9 0-3 .9 1.1.9 2.2 0 3z"/>', link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>', house: '<path d="M3.5 10.5L12 3.5l8.5 7"/><path d="M5.5 9v11h13V9"/><path d="M10 20v-5.5h4V20"/>', shield: '<path d="M12 3.5l7.5 2.8v5.6c0 4.6-3.2 7.8-7.5 8.8-4.3-1-7.5-4.2-7.5-8.8V6.3z"/>', plane: '<path d="M10.5 13.5L4 11.5l.8-1.6 7.2.7 4-4.6c.9-1 2.6-1.3 3.1-.6s.1 2.1-.9 3l-4.4 4.1.8 7.1-1.6.9-2.6-6z"/>', laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 18.5h18"/>', gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5"/><path d="M12 8C10.5 4.5 7 4.5 7 6.5S10 8 12 8zM12 8c1.5-3.5 5-3.5 5-1.5S14 8 12 8z"/>', cam: '<path d="M3.5 8.5h3.5l1.8-2.8h6.4l1.8 2.8h3.5V19h-17z"/><circle cx="12" cy="13.2" r="3.4"/>'
};
const cms = (t) => (t && t.toMillis ? t.toMillis() : 1e15);

if (!document.getElementById("more-css")) {
  const s = document.createElement("style"); s.id = "more-css";
  s.textContent = `.mrow{display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--hl)}.mrow:last-child{border:0}.mrow .t{flex:1;min-width:0}.mrow b{display:block;font-weight:700}
.mtap{cursor:pointer}.mhead{display:flex;align-items:center;gap:10px;margin:6px 0 14px}.mhead h1{margin:0}
select.in{padding-right:38px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;background-size:18px}
.thumb{width:44px;height:44px;border-radius:50%;object-fit:cover;flex:none;border:2px solid var(--cb)}.in.tall{height:170px;padding:12px 14px;line-height:1.4;resize:none}
.pill.ok{background:var(--ok);border-color:var(--ok);color:#fff}
.bcat{padding-bottom:6px}.icpick{display:flex;gap:8px}.icpick button{flex:1;height:48px;border-radius:14px;border:0;background:var(--tint);color:var(--ac);display:grid;place-items:center}.icpick button.on{background:var(--ac);color:#fff}.icpick svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}.bbar{height:6px;border-radius:3px;background:var(--hl);overflow:hidden;margin:10px 0 4px}.bbar i{display:block;height:100%;background:var(--ac)}
.bp{font-size:13px;font-weight:600;white-space:nowrap;margin-right:6px}.bchip{display:inline-block;border-radius:999px;padding:3px 10px;font-size:12px;white-space:nowrap}.bchip.dec{background:#fdeccf;color:#7a4a05}.bchip.pk{background:var(--tint);color:var(--ac)}.bchip.bt{background:#dff3e8;color:#1f7a55}.bchip.no{background:var(--hl);color:var(--mu)}
.bopt{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--hl)}.bph{flex:none;width:52px;height:52px;border-radius:10px;background:var(--tint);color:var(--ac);display:grid;place-items:center;overflow:hidden}.bph img{width:100%;height:100%;object-fit:cover}.bph svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round}
.badd{width:100%;margin:8px 0 4px;padding:10px;border:1px dashed var(--hl);border-radius:12px;background:none;color:var(--mu);font:inherit}
.rdet{padding:0 0 12px 56px;font-size:14px;line-height:1.5}.rlink{display:inline-flex;align-items:center;gap:6px;background:var(--tint);color:var(--ac);padding:5px 11px;border-radius:999px;font-size:13px;text-decoration:none;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.rlink svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;flex:none}.rh{font-size:12px;color:var(--mu);margin:14px 0 6px;letter-spacing:.04em}.ring{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px}.ring div{display:flex;gap:8px;align-items:center}.ring i{width:6px;height:6px;border-radius:50%;background:var(--ac);flex:none}
.icpick.w{flex-wrap:wrap}.icpick.w button{flex:none;width:46px}.cc{padding:12px 14px}.cbar{display:flex;align-items:center;gap:6px;flex:none}.cx{flex:none;width:34px;height:34px;border:0;border-radius:50%;background:none;color:var(--mu);display:grid;place-items:center}.cx svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s}.cx.o svg{transform:rotate(180deg)}
.cpill{border-radius:999px;padding:3px 10px;font-size:12px;white-space:nowrap}.cpill.ok{background:#dff3e8;color:#1f7a55}.cpill.warn{background:#fdeccf;color:#7a4a05}.cpill.bad{background:#fbe1e1;color:#a32d2d}
.cstat{display:flex;justify-content:space-between;margin-top:10px}.cstat b{display:block;font:600 26px Fraunces,serif;line-height:1}.cstat b.w{color:#a86a0a}.cstat span{font-size:12px;color:var(--mu)}
.ctl{position:relative;margin:10px 0 0 6px;padding-left:22px}.ctl:before{content:"";position:absolute;left:5px;top:10px;bottom:10px;width:2px;background:var(--hl)}.cev{position:relative;display:flex;align-items:center;gap:8px;padding:6px 0}.cev:before{content:"";position:absolute;left:-22px;top:50%;margin-top:-6px;width:12px;height:12px;border-radius:50%;background:var(--ac)}.cev .t{flex:1;min-width:0}
.rst{display:flex;gap:10px;margin-bottom:8px}.rst b{flex:none;width:22px;height:22px;border-radius:50%;background:var(--ac);color:#fff;font-size:12px;display:grid;place-items:center;font-weight:600}.chev{margin-left:auto;color:var(--mu);transition:transform .2s}.chev.up{transform:rotate(180deg)}`;
  document.head.appendChild(s);
}

async function backup() {
  try {
    const out = {};
    for (const c of ["tasks", "bills", "payments", "spending", "savings", "work", "events", "activities", "notes", "bucket", "bucketCats", "recipes", "care"]) { const s = await getDocs(collection(db, c)); out[c] = s.docs.map((d) => ({ id: d.id, ...d.data() })); }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: "application/json" }));
    a.download = "kita-planner-backup-" + today() + ".json"; document.body.appendChild(a); a.click(); a.remove(); toast("Backup saved");
  } catch (e) { toast("Could not make the backup"); }
}

/* ---- main page ---- */
function mainHtml() {
  const me = myKey(), email = (auth.currentUser && auth.currentUser.email) || "", th = getTheme();
  const li = (k, ic, t, m) => `<div class="mrow mtap" data-sub="${k}"><div class="ico">${svg(P[ic])}</div><div class="t"><b>${t}</b><div class="meta">${esc(m)}</div></div></div>`;
  const done = bucket.filter((b) => b.done).length;
  return `<h1>More</h1><div class="card">${li("Notes", "note", "Notes", notes.length ? notes.length + " saved" : "Shared with Mawa")}${li("Bucketlist", "star", "Bucketlist", bucket.length + " wishes · " + done + " done")}${li("Recipes", "cup", "Recipes", recipes.length + " saved")}${li("Care & Renewals", "shield", "Care & Renewals", careMeta())}${li("Special days", "heart", "Special days", "Birthdays and anniversary")}</div>
  <h2>Settings</h2><div class="card">
  <div class="mrow"><div class="t"><b>Signed in with Google</b><div class="meta">${esc(email)}</div></div></div>
  <div class="mrow"><div class="t"><b>Theme</b></div>${[["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]].map(([v, l]) => `<button class="pill ${th === v ? "on" : ""}" data-theme="${v}">${l}</button>`).join("")}</div>
  <div class="mrow"><div class="t"><b>Language</b></div><select class="in" style="width:150px" data-langsel data-nt>${LANGS.map(([v, l]) => `<option value="${v}" ${getLang() === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
  <div class="mrow"><div class="t"><b>Push notifications</b><div class="meta" data-pmeta>Reminders and nudges on this phone</div></div><button class="pill" data-push>Turn on</button></div>
  <div class="mrow"><div class="t"><b>Remind me before bills</b></div><select class="in" style="width:120px" data-lead>${[1, 3, 7].map((n) => `<option value="${n}" ${lead === n ? "selected" : ""}>${n} day${n > 1 ? "s" : ""}</option>`).join("")}</select></div>
  <div class="mrow"><div class="ico">${svg(P.cam)}</div><div class="t"><b>Profile pictures</b><div class="meta">Everyone can upload</div></div><button class="pill" data-pp>Change</button></div>
  <div class="mrow"><div class="ico">${svg(P.cam)}</div><div class="t"><b>Wedding photo</b><div class="meta">Everyone can upload</div></div><button class="pill" data-wp>Change</button></div>
  <div class="mrow"><div class="t"><b>Back up our data</b></div><button class="pill" data-backup>Export</button></div></div>
  <div class="card"><button class="btn ghost" data-out>Sign out ${esc(PEOPLE[me] ? PEOPLE[me].name : "")}</button></div>`;
}
function ppSheet() {
  const row = (k) => `<div class="mrow"><div style="width:44px;height:44px;display:grid;place-items:center">${photos[k] ? `<img class="thumb" alt="" src="${photos[k]}">` : `<div class="ico">${svg(P.cam)}</div>`}</div><div class="t"><b>${PEOPLE[k].name}</b></div><button class="pill" data-pk="${k}">Change</button></div>`;
  openSheet(`<h3>Profile pictures</h3>${row("akmal")}${row("mawa")}<div class="acts"><button class="btn ghost" data-close>Close</button></div>`);
  $("sheet").querySelectorAll("[data-pk]").forEach((b) => (b.onclick = () => pickPhoto(b.dataset.pk)));
}

/* ---- sub pages ---- */
function head(t) { return `<div class="mhead"><button class="pill" data-back aria-label="Back">‹</button><h1>${esc(t)}</h1></div>`; }
const openN = new Set();
const fdate = (t) => { const d = new Date(cms(t) > 1e14 ? Date.now() : cms(t)); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
const ftime = (t) => new Date(cms(t) > 1e14 ? Date.now() : cms(t)).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
function notesHtml() {
  const L = notes.slice().sort((a, b) => cms(b.updatedAt || b.createdAt) - cms(a.updatedAt || a.createdAt));
  const card = (n) => {
    const open = openN.has(n.id), who = PEOPLE[n.by] ? PEOPLE[n.by].name : "", ps = lines(n.body);
    const edited = n.updatedAt && n.editedBy && PEOPLE[n.editedBy] ? `<div class="rh" style="margin-top:12px">Last edited by ${esc(PEOPLE[n.editedBy].name)} · ${fdate(n.updatedAt)}, ${ftime(n.updatedAt)}</div>` : "";
    const det = open ? `<div class="rdet">${ps.length ? ps.map((x) => `<p style="margin:0 0 8px">${esc(x)}</p>`).join("") : '<div class="muted">Double tap to add something.</div>'}${edited}</div>` : "";
    return `<div class="swc" data-id="${esc(n.id)}"><div class="row mtap" data-open><div class="ico">${svg(P.note)}</div><div class="t"><b>${esc(n.title || "Untitled")}</b>${meta(who, n.createdAt ? fdate(n.createdAt) : "", open ? "" : (n.body || "").split("\n")[0].slice(0, 30))}</div>${CH.replace('class="chev"', 'class="chev' + (open ? " up" : "") + '"')}</div>${det}</div>`;
  };
  return head("Notes") + (L.length ? `<div class="card">${L.map(card).join("")}<div class="hint">Tap to open · Double tap to edit · Swipe left to remove</div></div>` : '<div class="card"><p class="muted">No notes yet. Tap the + button to write one for both of you.</p></div>');
}
function noteForm(n) {
  const e = n || {};
  openSheet(`<h3>${n ? "Note" : "New note"}</h3>${field("Title", `<input class="in" id="n_t" maxlength="80" value="${esc(e.title || "")}">`)}${field("Note", `<textarea class="in tall" id="n_b" maxlength="3000">${esc(e.body || "")}</textarea>`)}<div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="n_s">Save</button></div>`);
  $("n_s").onclick = () => {
    const title = $("n_t").value.trim(), body = $("n_b").value.trim(); if (!title && !body) { toast("Write something first"); return; }
    closeSheet();
    if (n) updateDoc(doc(db, "notes", n.id), { title, body, editedBy: myKey(), updatedAt: serverTimestamp() }).then(() => toast("Note saved")).catch(fail);
    else addDoc(ncol, { title, body, by: myKey(), createdAt: serverTimestamp() }).then(() => toast("Note saved")).catch(fail);
  };
}
/* ---- bucketlist: categories, items, shop options ---- */
const closedC = new Set();
let itemTimer = 0;
const CATI = { house: "Future house", plane: "Travel", laptop: "Gadgets", gift: "Gifts", star: "Other" };
const money = (n) => "RM " + Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 0 });
const uid = () => Math.random().toString(36).slice(2, 9);
const dshort = (iso) => { try { return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }); } catch (e) { return ""; } };
const isItem = (b) => b.kind === "item";
const optP = (o) => Number(o && o.price) || 0;
function info(b) {
  const opts = b.opts || [], pk = opts.find((o) => o.id === b.pick), pr = opts.map(optP).filter((x) => x > 0), low = pr.length ? Math.min(...pr) : 0;
  const st = b.done ? "bought" : pk ? "picked" : opts.length > 1 ? "deciding" : "idea";
  const val = b.done ? (b.boughtPrice != null ? Number(b.boughtPrice) : pk ? optP(pk) : Number(b.price) || 0) : pk ? optP(pk) : low || Number(b.price) || 0;
  const photo = (pk && pk.photo) || (opts.find((o) => o.photo) || {}).photo || b.photo || "";
  const sub = st === "bought" ? (PEOPLE[b.doneBy] ? "Bought by " + PEOPLE[b.doneBy].name : "Bought") : st === "picked" ? pk.shop || "Picked" : st === "deciding" ? opts.length + " shops to compare" : opts.length === 1 ? opts[0].shop || "1 option" : "Tap to add shops";
  return { opts, pk, st, val, photo, sub, low };
}
const CHIP = { bought: ["bt", "Bought"], picked: ["pk", "Picked"], deciding: ["dec", "Deciding"], idea: ["no", "Idea"] };
function itemRow(b, ic) {
  const i = info(b), c = CHIP[i.st];
  const th = i.photo ? `<img class="thumb" style="border-radius:8px" alt="" src="${i.photo}">` : `<div class="ico" style="width:36px;height:36px">${svg(P[ic] || P.star)}</div>`;
  return `<div class="swc" data-id="${esc(b.id)}"><div class="row mtap" data-item>${th}<div class="t"><b style="${i.st === "bought" ? "text-decoration:line-through;opacity:.7" : ""}">${esc(b.title)}</b>${meta(i.sub)}</div>${i.val ? `<span class="bp">${i.st === "deciding" ? "from " : i.st === "idea" ? "~" : ""}${money(i.val)}</span>` : ""}<span class="bchip ${c[0]}">${c[1]}</span></div></div>`;
}
function bucketHtml() {
  const items = bucket.filter(isItem), legacy = bucket.filter((b) => !isItem(b));
  const byCreated = (a, b) => cms(a.createdAt) - cms(b.createdAt);
  const cats = bcats.slice().sort(byCreated);
  if (!bucket.length && !cats.length) return head("Bucketlist") + '<div class="card"><p class="muted">No wishes yet. Tap the + button to add a category or your first wish.</p></div>';
  const catCard = (c) => {
    const L = items.filter((b) => b.cat === c.id).sort(byCreated), open = !closedC.has(c.id);
    const bt = L.filter((b) => b.done), pk = L.filter((b) => !b.done && info(b).pk), dc = L.length - bt.length - pk.length;
    const plan = L.filter((b) => !b.done).reduce((s, b) => s + info(b).val, 0), spent = bt.reduce((s, b) => s + info(b).val, 0);
    const sum = L.length ? [L.length + (L.length > 1 ? " items" : " item"), bt.length ? bt.length + " bought" : "", pk.length ? pk.length + " picked" : "", dc ? dc + " deciding" : ""].filter(Boolean).join(" · ") : "No items yet";
    return `<div class="card bcat"><div class="swc" data-id="cat:${esc(c.id)}"><div class="row mtap" data-cat><div class="ico">${svg(P[c.icon] || P.star)}</div><div class="t"><b>${esc(c.name)}</b>${meta(c.desc || "", sum)}</div>${CH.replace('class="chev"', 'class="chev' + (open ? " up" : "") + '"')}</div></div>${open ? `${L.length ? `<div class="bbar"><i style="width:${Math.round((bt.length / L.length) * 100)}%"></i></div><div class="meta" style="margin-bottom:4px">${plan ? "Planned about " + money(plan) : ""}${plan && spent ? " · " : ""}${spent ? "bought " + money(spent) : ""}</div>` : ""}${L.map((b) => itemRow(b, c.icon)).join("")}<div class="row mtap" data-additem="${esc(c.id)}"><div class="ico" style="width:36px;height:36px">${icon("plus")}</div><div class="t"><span class="muted">Add item to ${esc(c.name)}</span></div></div>` : ""}</div>`;
  };
  const other = items.filter((b) => !b.cat || !cats.some((c) => c.id === b.cat));
  const legOpen = legacy.filter((b) => !b.done).sort(byCreated), legDone = legacy.filter((b) => b.done).sort((a, b) => cms(b.doneAt) - cms(a.doneAt));
  const lrow = (b) => `<div class="swc" data-id="${esc(b.id)}"><div class="row ${b.done ? "done-t" : ""}"><button class="chk ${b.done ? "done" : ""}" data-tick aria-label="Done">${icon("tick")}</button><div class="t"><b>${esc(b.title)}</b>${b.done && PEOPLE[b.doneBy] ? meta("Done by " + PEOPLE[b.doneBy].name) : ""}</div></div></div>`;
  const oth = other.length || legOpen.length ? `<h2>Other wishes</h2><div class="card">${other.map((b) => itemRow(b, "star")).join("")}${legOpen.map(lrow).join("")}</div>` : "";
  const dn = legDone.length ? `<h2>Done</h2><div class="card">${legDone.map(lrow).join("")}</div>` : "";
  return head("Bucketlist") + cats.map(catCard).join("") + oth + dn + '<div class="hint">Tap to open · Double tap to edit · Swipe left to remove</div>';
}
function addChooser() {
  openSheet(`<h3>Add to bucketlist</h3><div class="acts" style="flex-direction:column;align-items:stretch;gap:10px"><button class="btn" id="a_i">New item</button><button class="btn ghost" id="a_c">New category</button><button class="btn ghost" data-close>Cancel</button></div>`);
  $("a_i").onclick = () => itemForm(null, "");
  $("a_c").onclick = () => catForm(null);
}
const CATIC = ["house", "plane", "laptop", "gift", "heart"];
function catForm(c) {
  const sel = c && CATIC.includes(c.icon) ? c.icon : "house";
  openSheet(`<h3>${c ? "Edit category" : "New category"}</h3>${field("Name", `<input class="in" id="c_n" maxlength="60" value="${esc(c ? c.name : "")}">`)}${field("Icon", `<div class="icpick" id="c_i">${CATIC.map((k) => `<button type="button" class="${k === sel ? "on" : ""}" data-k="${k}" aria-label="${k}">${svg(P[k])}</button>`).join("")}</div>`)}${field("Short description (optional)", `<input class="in" id="c_d" maxlength="80" value="${esc(c ? c.desc || "" : "")}">`)}<div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="c_s">Save</button></div>`);
  $("c_i").onclick = (ev) => { const k = ev.target.closest("button"); if (!k) return; [...$("c_i").children].forEach((x) => x.classList.remove("on")); k.classList.add("on"); };
  $("c_s").onclick = () => {
    const name = $("c_n").value.trim(); if (!name) { toast("Add a name first"); return; }
    const on = $("c_i").querySelector(".on"), data = { name, icon: on ? on.dataset.k : "house", desc: $("c_d").value.trim() };
    closeSheet();
    if (c) updateDoc(doc(db, "bucketCats", c.id), data).then(() => toast("Saved")).catch(fail);
    else addDoc(ccol, { ...data, by: myKey(), createdAt: serverTimestamp() }).then(() => toast("Category added")).catch(fail);
  };
}
function itemForm(b, cat) {
  const e = b || {}, sel = b ? b.cat || "" : cat || "";
  openSheet(`<h3>${b ? "Edit item" : "New item"}</h3>${field("Item", `<input class="in" id="i_t" maxlength="120" value="${esc(e.title || "")}">`)}${field("Category", `<select class="in" id="i_c"><option value="">No category</option>${bcats.map((c) => `<option value="${esc(c.id)}" ${c.id === sel ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>`)}${field("Estimated price (optional)", `<input class="in" id="i_p" type="number" inputmode="decimal" min="0" value="${e.price != null && e.price !== "" ? esc(e.price) : ""}">`)}<div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="i_s">Save</button></div>`);
  $("i_s").onclick = () => {
    const title = $("i_t").value.trim(); if (!title) { toast("Add a name first"); return; }
    const p = $("i_p").value.trim(), data = { title, cat: $("i_c").value || null, price: p === "" ? null : Number(p) };
    closeSheet();
    if (b) updateDoc(doc(db, "bucket", b.id), data).then(() => toast("Wish updated")).catch(fail);
    else addDoc(bcol, { ...data, kind: "item", opts: [], pick: null, done: false, by: myKey(), createdAt: serverTimestamp() }).then(() => toast("Wish added")).catch(fail);
  };
}
function itemSheet(b) {
  const i = info(b), c = CHIP[i.st];
  const rows = i.opts.map((o) => {
    const det = [o.delivery && "Delivery " + o.delivery, o.size, o.colour].filter(Boolean).map(esc).join(" · ");
    return `<div class="bopt" data-o="${esc(o.id)}"><div class="bph" data-pic>${o.photo ? `<img alt="" src="${o.photo}">` : svg(P.cam)}</div><div class="t" style="flex:1;min-width:0"><b>${esc(o.shop || "Option")}</b>${det ? `<div class="meta">${det}</div>` : ""}${o.checked ? `<div class="meta">Price checked ${esc(dshort(o.checked))}</div>` : ""}${o.link ? `<a class="rlink" style="margin-top:4px" href="${esc(o.link)}" target="_blank" rel="noopener noreferrer">${svg(P.link)}${esc(hostOf(o.link))}</a>` : ""}${o.note ? `<div class="meta">${esc(o.note)}</div>` : ""}</div><div style="text-align:right;flex:none"><div class="bp">${optP(o) ? "~" + money(optP(o)) : "No price"}</div>${b.done ? "" : `<button class="pill ${b.pick === o.id ? "on" : ""}" data-pick>${b.pick === o.id ? "Picked" : "Pick"}</button>`}<div style="margin-top:4px"><button class="pill" data-oedit aria-label="Edit option">Edit</button></div></div></div>`;
  }).join("");
  openSheet(`<h3>${esc(b.title)}</h3><div class="meta" style="margin:-4px 0 8px"><span class="bchip ${c[0]}">${c[1]}</span>${i.val ? " about " + money(i.val) : ""}</div>${rows || '<p class="muted">No shops yet. Add the places you are comparing.</p>'}<button class="badd" id="o_add">+ Add option</button><div class="acts"><button class="btn ghost" data-close>Close</button><button class="btn" id="o_buy">${b.done ? "Not bought" : "Mark as bought"}</button></div>`);
  const sh = $("sheet"), save = (patch) => { const nb = { ...b, ...patch }; updateDoc(doc(db, "bucket", b.id), patch).catch(fail); itemSheet(nb); };
  $("o_add").onclick = () => optForm(b, null);
  $("o_buy").onclick = () => {
    if (b.done) { save({ done: false, doneBy: null, doneAt: null, boughtPrice: null }); return; }
    if (i.opts.length > 1 && !i.pk) { toast("Pick one option first"); return; }
    closeSheet(); updateDoc(doc(db, "bucket", b.id), { done: true, doneBy: myKey(), doneAt: serverTimestamp(), boughtPrice: i.pk ? optP(i.pk) : Number(b.price) || 0 }).then(() => toast("Marked as bought")).catch(fail);
  };
  sh.querySelectorAll(".bopt").forEach((r) => {
    const id = r.dataset.o, o = i.opts.find((x) => x.id === id);
    r.querySelector("[data-oedit]").onclick = () => optForm(b, o);
    const pk = r.querySelector("[data-pick]"); if (pk) pk.onclick = () => save({ pick: b.pick === id ? null : id });
    r.querySelector("[data-pic]").onclick = () => { if (o.photo) { openSheet(`<img alt="" src="${o.photo}" style="width:100%;border-radius:14px"><div class="acts"><button class="btn ghost" id="o_back">Back</button></div>`); $("o_back").onclick = () => itemSheet(b); } };
  });
}
function optForm(b, o) {
  const e = o || {}; let photo = e.photo || "";
  const tf = (id, label, v, ph, extra) => field(label, `<input class="in" id="${id}" maxlength="200" ${extra || ""} value="${esc(v || "")}">`);
  openSheet(`<h3>${o ? "Edit option" : "New option"}</h3>${tf("o_s", "Shop or store", e.shop, "Like IKEA")}${tf("o_p", "Price (RM)", e.price, "", 'type="number" inputmode="decimal" min="0"')}${tf("o_l", "Link (optional)", e.link, "Paste the product link", 'type="url" inputmode="url"')}${tf("o_d", "Delivery (optional)", e.delivery, "Free, RM 80, collect")}${tf("o_z", "Size (optional)", e.size, "")}${tf("o_c", "Colour (optional)", e.colour, "")}${tf("o_n", "Note (optional)", e.note, "")}${field("Photo (optional)", `<div class="row" style="gap:10px"><div class="bph" id="o_ph" style="width:64px;height:64px">${photo ? `<img alt="" src="${photo}">` : svg(P.cam)}</div><button class="pill" id="o_pb">${photo ? "Change photo" : "Add photo"}</button>${photo ? '<button class="pill" id="o_px">Remove</button>' : ""}</div>`)}<div class="acts"><button class="btn ghost" id="o_x">Cancel</button><button class="btn" id="o_ok">Save</button></div>`);
  $("o_x").onclick = () => itemSheet(b);
  $("o_pb").onclick = async () => { const d = await choosePhoto(240); if (d) { photo = d; $("o_ph").innerHTML = `<img alt="" src="${d}">`; $("o_pb").textContent = "Change photo"; } };
  const px = $("o_px"); if (px) px.onclick = () => { photo = ""; $("o_ph").innerHTML = svg(P.cam); px.remove(); $("o_pb").textContent = "Add photo"; };
  $("o_ok").onclick = () => {
    const shop = $("o_s").value.trim(); if (!shop) { toast("Add a shop first"); return; }
    let link = $("o_l").value.trim(); if (link && !/^https?:\/\//i.test(link)) link = "https://" + link;
    const price = $("o_p").value.trim() === "" ? "" : Number($("o_p").value);
    const op = { id: e.id || uid(), shop, price, link, delivery: $("o_d").value.trim(), size: $("o_z").value.trim(), colour: $("o_c").value.trim(), note: $("o_n").value.trim(), photo, checked: !o || String(e.price) !== String(price) ? today() : e.checked || today() };
    const opts = (b.opts || []).filter((x) => x.id !== op.id); const idx = (b.opts || []).findIndex((x) => x.id === op.id);
    if (idx >= 0) opts.splice(idx, 0, op); else opts.push(op);
    if (opts.length > 8) { toast("Up to 8 options per item"); return; }
    const nb = { ...b, opts }; updateDoc(doc(db, "bucket", b.id), { opts }).catch(fail); itemSheet(nb);
  };
}
function bucketForm(b) {
  openSheet(`<h3>${b ? "Edit wish" : "New wish"}</h3>${field("Wish", `<input class="in" id="b_t" maxlength="120" value="${esc(b ? b.title : "")}">`)}<div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="b_s">Save</button></div>`);
  $("b_s").onclick = () => {
    const title = $("b_t").value.trim(); if (!title) { toast("Add a wish first"); return; }
    closeSheet();
    if (b) updateDoc(doc(db, "bucket", b.id), { title }).then(() => toast("Wish updated")).catch(fail);
    else addDoc(bcol, { title, done: false, by: myKey(), createdAt: serverTimestamp() }).then(() => toast("Wish added")).catch(fail);
  };
}
const openR = new Set();
const CH = '<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const lines = (t) => String(t || "").split("\n").map((x) => x.trim()).filter(Boolean);
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return u; } };
function recipesHtml() {
  const L = recipes.slice().sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  const card = (r) => {
    const ing = lines(r.ingredients), st = lines(r.steps), open = openR.has(r.id);
    const sum = [ing.length ? ing.length + (ing.length > 1 ? " ingredients" : " ingredient") : "", st.length ? st.length + (st.length > 1 ? " steps" : " step") : "", r.link && !open ? "link" : ""].filter(Boolean).join(" · ");
    const det = open ? `<div class="rdet">${r.link ? `<a class="rlink" href="${esc(r.link)}" target="_blank" rel="noopener noreferrer">${svg(P.link || "")}${esc(hostOf(r.link))}</a>` : ""}${ing.length ? `<div class="rh">Ingredients</div><div class="ring">${ing.map((x) => `<div><i></i>${esc(x)}</div>`).join("")}</div>` : ""}${st.length ? `<div class="rh">Steps</div>${st.map((x, i) => `<div class="rst"><b>${i + 1}</b><span>${esc(x)}</span></div>`).join("")}` : ""}${!ing.length && !st.length && !r.link ? '<div class="muted">Double tap to add ingredients and steps.</div>' : ""}</div>` : "";
    return `<div class="swc" data-id="${esc(r.id)}"><div class="row mtap" data-open><div class="ico">${svg(P.cup)}</div><div class="t"><b>${esc(r.name)}</b>${meta(sum)}</div>${CH.replace('class="chev"', 'class="chev' + (open ? " up" : "") + '"')}</div>${det}</div>`;
  };
  return head("Recipes") + (L.length ? `<div class="card">${L.map(card).join("")}<div class="hint">Tap to open · Double tap to edit · Swipe left to remove</div></div>` : '<div class="card"><p class="muted">No recipes yet. Tap the + button to save one.</p></div>');
}
function recipeForm(r) {
  const e = r || {};
  openSheet(`<h3>${r ? "Recipe" : "New recipe"}</h3>${field("Name", `<input class="in" id="r_n" maxlength="80" value="${esc(e.name || "")}">`)}${field("Ingredients", `<textarea class="in tall" id="r_i" maxlength="2000" style="height:120px">${esc(e.ingredients || "")}</textarea>`)}${field("Steps", `<textarea class="in tall" id="r_s" maxlength="3000">${esc(e.steps || "")}</textarea>`)}${field("Reference link (optional)", `<input class="in" id="r_l" type="url" inputmode="url" maxlength="400" value="${esc(e.link || "")}">`)}<div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="r_save">Save</button></div>`);
  $("r_save").onclick = () => {
    const name = $("r_n").value.trim(); if (!name) { toast("Add a name first"); return; }
    let link = $("r_l").value.trim(); if (link && !/^https?:\/\//i.test(link)) link = "https://" + link;
    const data = { name, ingredients: $("r_i").value.trim(), steps: $("r_s").value.trim(), link };
    closeSheet();
    if (r) updateDoc(doc(db, "recipes", r.id), data).then(() => toast("Recipe saved")).catch(fail);
    else addDoc(rcol, { ...data, by: myKey(), createdAt: serverTimestamp() }).then(() => toast("Recipe saved")).catch(fail);
  };
}
/* ---- Care & Renewals ---- */
const CP = {
  car: '<path d="M4.5 16.5v-5L6.7 6h10.6l2.2 5.5v5"/><path d="M3.5 16.5h17M7 19.5v-3M17 19.5v-3M4.5 11.5h15"/><circle cx="8" cy="14" r=".6"/><circle cx="16" cy="14" r=".6"/>', home: P.house, shield: P.shield,
  air: '<circle cx="12" cy="12" r="1.6"/><path d="M12 10.4C12 6 13.5 3.5 16 4.2s1 4.6-2.6 6.4M13.6 12c4.4 0 6.9 1.5 6.2 4s-4.6 1-6.4-2.6M12 13.6c0 4.4-1.5 6.9-4 6.2s-1-4.6 2.6-6.4M10.4 12C6 12 3.5 10.5 4.2 8s4.6-1 6.4 2.6"/>', health: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.8" cy="11" r="2"/><path d="M5.8 16.2a3.3 3.3 0 016 0M14 9.5h4M14 13h4"/>',
  paw: '<circle cx="7" cy="9" r="1.7"/><circle cx="11" cy="6" r="1.7"/><circle cx="15.5" cy="7" r="1.7"/><circle cx="18" cy="11" r="1.7"/><path d="M8 17.5c0-3 2-5.5 4.5-5.5s4 2.3 4 4.5-1.5 3-3 2.5-2.2-.6-3.2 0S8 19.5 8 17.5z"/>', star: P.star,
  plus: '<path d="M12 5v14M5 12h14"/>', gauge: '<path d="M4.5 17a8.5 8.5 0 1115 0"/><path d="M12 13l3.5-3.5"/><circle cx="12" cy="13" r="1"/>', chev: '<path d="M5.5 9.5L12 16l6.5-6.5"/>', trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/><path d="M10.5 11v5.5M13.5 11v5.5"/>', dots: '<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>'
};
const CKEYS = ["car", "home", "shield", "air", "health", "id", "paw", "star"];
const CLAB = { car: "Car", home: "Home", shield: "Insurance", air: "Aircond", health: "Health", id: "ID", paw: "Pet", star: "Other" };
const CSPEND = { car: "Transport", home: "Household", air: "Household", shield: "Bills", health: "Care" };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fd = (s) => `${Number(s.slice(8, 10))} ${MON[Number(s.slice(5, 7)) - 1]}`;
const fdy = (s) => `${fd(s)} ${s.slice(0, 4)}`;
const t12 = (hm) => { const [h, m] = hm.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
const nm = (n) => Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
const rm = (n) => "RM " + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
const dd = (a, b) => Math.round((parse(a) - parse(b)) / 864e5);
const addMo = (s, n) => { const [y, m, d] = s.split("-").map(Number), dt = new Date(y, m - 1 + n, 1), last = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate(); dt.setDate(Math.min(d, last)); return iso(dt); };
const EVERY = [[0, "No repeat"], [3, "Every 3 months"], [6, "Every 6 months"], [12, "Every year"], [24, "Every 2 years"], [60, "Every 5 years"]];
const everyLab = (n) => (EVERY.find((x) => x[0] === Number(n)) || [0, ""])[1];
const csvg = (k) => svg(CP[k] || CP.star);
const openC = new Set();
function careState(c) {
  const days = c.due ? dd(c.due, today()) : null, left = c.track && Number(c.nextKm) > 0 ? Number(c.nextKm) - Number(c.km || 0) : null;
  const late = (days != null && days < 0) || (left != null && left < 0), soon = !late && ((days != null && days <= 30) || (left != null && left <= 1500));
  return { days, left, late, soon };
}
function careMeta() {
  const n = care.filter((c) => { const s = careState(c); return s.late || s.soon; }).length;
  return n ? n + " coming up" : care.length ? care.length + " items" : "Car, road tax, check-ups";
}
function careRow(c) {
  const s = careState(c), cls = s.late ? "bad" : s.soon ? "warn" : "ok";
  const lab = s.late ? "Overdue" : s.days != null ? (s.days === 0 ? "Today" : s.days + " day" + (s.days > 1 ? "s" : "")) : s.left != null ? nm(s.left) + " km" : "";
  const log = (c.log || []).slice().sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : a.k < b.k ? 1 : -1));
  const sub = c.due ? "Due " + fd(c.due) + (Number(c.every) ? " · " + everyLab(c.every).toLowerCase() : "") : "No due date";
  let h = `<div class="card cc"><div class="swc" data-id="${esc(c.id)}"><div class="ch" style="padding:2px 0"><div style="display:flex;align-items:center;gap:12px;min-width:0"><div class="ico">${csvg(c.icon)}</div><div class="t" style="min-width:0"><b>${esc(c.name)}</b>${meta(sub)}</div></div>
  <span class="cbar">${lab ? `<span class="cpill ${cls}">${esc(lab)}</span>` : ""}<button class="cx" data-cdone aria-label="Mark done">${svg(CP.plus)}</button>${c.track ? `<button class="cx" data-ckm aria-label="Mileage">${svg(CP.gauge)}</button>` : ""}<button class="cx ${openC.has(c.id) ? "o" : ""}" data-copen aria-label="History">${svg(CP.chev)}</button></span></div>`;
  if (c.track) {
    const km = Number(c.km || 0), nk = Number(c.nextKm || 0), ev = Number(c.kmEvery || 0), pc = nk > 0 && ev > 0 ? Math.max(0, Math.min(100, ((km - (nk - ev)) / ev) * 100)) : 0;
    h += `<div class="cstat"><div><b>${nm(km)}</b><span>km now</span></div>${nk > 0 ? `<div style="text-align:right"><b class="${cls === "ok" ? "" : "w"}">${nm(Math.max(0, nk - km))}</b><span>km to next service</span></div>` : ""}</div>${nk > 0 ? `<div class="bar"><i style="width:${pc}%"></i></div>` : ""}${meta(nk > 0 ? "Next service at " + nm(nk) + " km" + (c.due ? " or " + fd(c.due) + ", whichever comes first" : "") : "", c.kmAt ? "Mileage updated " + fd(c.kmAt) : "")}`;
  }
  if (c.appt) h += `<div style="margin-top:6px"><span class="cpill warn">Booked ${esc(fd(c.appt.slice(0, 10)))}${c.appt.length > 10 ? ", " + esc(t12(c.appt.slice(11, 16))) : ""}</span></div>`;
  h += "</div>";
  if (openC.has(c.id)) h += `<div class="ctl" data-id="${esc(c.id)}">${log.length ? log.map((x) => `<div class="cev"><div class="t"><b>${esc(x.t || c.name)}</b>${meta(fdy(x.d), Number(x.km) > 0 ? nm(x.km) + " km" : "", Number(x.cost) > 0 ? rm(x.cost) : "", PEOPLE[x.by] ? PEOPLE[x.by].name : "")}</div><button class="cx" data-cundo="${esc(x.k)}" aria-label="Remove">${svg(CP.trash)}</button></div>`).join("") : '<p class="muted">Nothing yet.</p>'}</div>`;
  return h + "</div>";
}
function careHtml() {
  const L = care.slice().sort((a, b) => ((a.due || "9999") < (b.due || "9999") ? -1 : 1));
  return head("Care & Renewals") + (L.length ? L.map(careRow).join("") + '<div class="hint">Tap the arrow for history · Double tap to edit · Swipe left to remove</div>' : '<div class="card"><p class="muted">Nothing here yet. Tap the + button to add a car service, road tax or check-up.</p></div>');
}
function careForm(c) {
  const e = c || {}, edit = !!c, ic = e.icon || "car";
  openSheet(`<h3>${edit ? "Edit" : "New"}</h3>
  <div class="f"><div class="icpick w" id="c_i">${CKEYS.map((k) => `<button type="button" data-k="${k}" class="${k === ic ? "on" : ""}" aria-label="${CLAB[k]}">${csvg(k)}</button>`).join("")}</div></div>
  ${field("Name", `<input class="in" id="c_n" maxlength="60" value="${esc(e.name || "")}">`)}
  ${field("Next due date", `<input class="in" id="c_d" type="date" value="${esc(e.due || "")}">`)}
  ${field("Repeat", `<select class="in" id="c_e">${EVERY.map(([v, l]) => `<option value="${v}" ${Number(e.every || 0) === v ? "selected" : ""}>${l}</option>`).join("")}</select>`)}
  ${field("Track mileage", chips("c_t", [["n", "No"], ["y", "Yes"]], e.track ? "y" : "n"))}
  <div id="c_kw"><div class="two">${field("Mileage now (km)", `<input class="in" id="c_k" type="number" inputmode="numeric" min="0" value="${e.km != null ? e.km : ""}">`)}${field("Next service at (km)", `<input class="in" id="c_nk" type="number" inputmode="numeric" min="0" value="${e.nextKm ? e.nextKm : ""}">`)}</div></div>
  ${field("Appointment (optional)", `<input class="in" id="c_a" type="datetime-local" value="${esc(e.appt || "")}">`)}
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="c_save">Save</button></div>`);
  $("c_i").onclick = (ev) => { const b = ev.target.closest("button"); if (!b) return; [...$("c_i").children].forEach((x) => x.classList.remove("on")); b.classList.add("on"); };
  const sync = () => { $("c_kw").style.display = chipValue("c_t") === "y" ? "" : "none"; };
  sync(); $("c_t").addEventListener("click", () => setTimeout(sync, 0));
  $("c_save").onclick = () => {
    const name = $("c_n").value.trim(); if (!name) { toast("Add a name first"); return; }
    const track = chipValue("c_t") === "y", km = parseFloat($("c_k").value) || 0, nk = parseFloat($("c_nk").value) || 0;
    const data = { name, icon: ($("c_i").querySelector(".on") || { dataset: { k: "star" } }).dataset.k, due: $("c_d").value, every: parseInt($("c_e").value, 10) || 0, track, appt: $("c_a").value };
    if (track) {
      data.km = km; data.nextKm = nk;
      data.kmEvery = nk > km ? nk - km : Number(e.kmEvery || 0);
      if (!edit || Number(e.km || 0) !== km) data.kmAt = today();
    }
    closeSheet();
    if (edit) updateDoc(doc(db, "care", c.id), data).then(() => toast("Saved")).catch(fail);
    else addDoc(carecol, { ...data, log: [], createdBy: myKey(), createdAt: serverTimestamp() }).then(() => toast("Saved")).catch(fail);
  };
}
function careDone(c) {
  openSheet(`<h3>${esc(c.name)} done</h3>
  ${field("Date", `<input class="in" id="d_d" type="date" value="${today()}">`)}
  ${c.track ? field("Mileage (km)", `<input class="in" id="d_k" type="number" inputmode="numeric" min="0" value="${c.km ? c.km : ""}">`) : ""}
  ${field("What was done (optional)", '<input class="in" id="d_t" maxlength="80">')}
  ${field("Cost (RM)", '<input class="in" id="d_c" type="number" inputmode="decimal" step="0.01" min="0">')}
  ${field("Paid by", chips("d_w", [["akmal", "Akmal"], ["mawa", "Mawa"]], myKey()))}
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="d_save">Save</button></div>`);
  $("d_save").onclick = () => {
    const d = $("d_d").value || today(), km = c.track ? parseFloat($("d_k").value) || 0 : 0, cost = parseFloat($("d_c").value) || 0, by = chipValue("d_w") || myKey(), t = $("d_t").value.trim(), k = Date.now().toString(36);
    const cat = CSPEND[c.icon] || "Care";
    const upd = { log: arrayUnion({ k, d, km, cost, by, t }), appt: "" };
    const every = Number(c.every || 0);
    if (every > 0) { let nd = c.due || d; do { nd = addMo(nd, every); } while (nd <= d); upd.due = nd; } else if (c.due) upd.due = "";
    if (c.track && km > 0) { upd.km = km; upd.kmAt = d; if (Number(c.kmEvery) > 0) upd.nextKm = km + Number(c.kmEvery); }
    closeSheet();
    const ops = [updateDoc(doc(db, "care", c.id), upd)];
    if (cost > 0) ops.push(setDoc(doc(db, "spending", "care_" + c.id + "_" + k), { name: c.name, amount: cost, category: cat, paidBy: by, detail: t, date: d, src: "care", createdBy: myKey(), createdAt: serverTimestamp() }));
    Promise.all(ops).then(() => toast("Saved")).catch(fail);
  };
}
function kmForm(c) {
  openSheet(`<h3>${esc(c.name)}</h3>${field("Mileage now (km)", `<input class="in" id="k_k" type="number" inputmode="numeric" min="0" value="${c.km ? c.km : ""}">`)}
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="k_save">Save</button></div>`);
  $("k_save").onclick = () => { const km = parseFloat($("k_k").value); if (!(km >= 0)) { toast("Add the mileage"); return; } closeSheet(); updateDoc(doc(db, "care", c.id), { km, kmAt: today() }).then(() => toast("Saved")).catch(fail); };
}
async function careUndo(c, k) {
  const x = (c.log || []).find((l) => l.k === k); if (!x) return;
  if (await confirmBox({ title: "Remove this record?", msg: `“${x.t || c.name}” on ${fdy(x.d)} will be removed${Number(x.cost) > 0 ? ", with its spending" : ""}.`, ok: "Yes, remove", cancel: "Keep it" }))
    Promise.all([updateDoc(doc(db, "care", c.id), { log: arrayRemove(x) }), deleteDoc(doc(db, "spending", "care_" + c.id + "_" + x.k))]).then(() => toast("Removed")).catch(fail);
}

function specialHtml() {
  const td = parse(today()), NM = { akmal: "Akmal", mawa: "Mawa", both: "Both" };
  const L = events.filter((e) => e.yr && e.date).map((e) => { let d = parse(e.date); d = new Date(td.getFullYear(), d.getMonth(), d.getDate()); if (d < td) d = new Date(td.getFullYear() + 1, d.getMonth(), d.getDate()); return { e, d, n: Math.round((d - td) / 864e5) }; }).sort((a, b) => a.d - b.d);
  return head("Special days") + (L.length ? `<div class="card">${L.map(({ e, d, n }) => `<div class="mrow mtap" data-day="${esc(iso(d))}"><div class="ico">${svg(e.icon === "cake" ? P.cake : P.heart)}</div><div class="t"><b>${esc(e.title)}</b>${meta(dayLabel(iso(d)), NM[e.who], n === 0 ? "Today" : "in " + n + " day" + (n > 1 ? "s" : ""))}</div></div>`).join("")}</div>` : '<div class="card"><p class="muted">Nothing here yet. In Calendar, add an event and choose “Every year”. Birthdays and your anniversary will show here.</p></div>');
}

/* ---- the tab ---- */
const SUBS = { Notes: notesHtml, Bucketlist: bucketHtml, Recipes: recipesHtml, "Care & Renewals": careHtml, "Special days": specialHtml };
const fabRun = () => (sub === "Notes" ? noteForm() : sub === "Bucketlist" ? addChooser() : sub === "Recipes" ? recipeForm() : sub === "Care & Renewals" ? careForm() : null);
const hasFab = () => sub === "Notes" || sub === "Bucketlist" || sub === "Recipes" || sub === "Care & Renewals";
function draw(root) {
  root.innerHTML = sub ? SUBS[sub]() : mainHtml();
  const w = $("fabwrap");
  w.innerHTML = hasFab() ? `<button class="btn fab" aria-label="Add">${icon("plus")}</button>` : "";
  if (hasFab()) w.firstChild.onclick = fabRun;
  $("app").classList.toggle("has-fab", hasFab());
  const pb = root.querySelector("[data-push]");
  if (pb) pushState().then((st) => {
    const on = st === "on"; pb.dataset.on = on ? "1" : ""; pb.textContent = on ? "Turn off" : "Turn on"; pb.classList.toggle("on", on);
    const pm = root.querySelector("[data-pmeta]");
    if (pm) pm.textContent = on ? "Notifications are on" : st === "needinstall" ? "Add the app to your Home Screen first" : st === "unconfigured" ? "Push is not set up yet" : st === "unsupported" ? "This phone cannot receive notifications" : st === "denied" ? "Allow notifications to turn this on" : "Reminders and nudges on this phone";
  });
}
function render(view) {
  sub = ""; try { sub = sessionStorage.getItem("moreSub") || ""; sessionStorage.removeItem("moreSub"); } catch (e) { sub = ""; }
  if (sub && !SUBS[sub]) sub = "";
  view.innerHTML = '<div id="mw"></div>';
  const root = $("mw"), redraw = () => draw(root);
  const offs = [
    onSnapshot(ncol, (s) => { notes = s.docs.map((d) => ({ id: d.id, ...d.data() })); redraw(); }, () => {}),
    onSnapshot(bcol, (s) => { bucket = s.docs.map((d) => ({ id: d.id, ...d.data() })); redraw(); }, () => {}),
    onSnapshot(ccol, (s) => { bcats = s.docs.map((d) => ({ id: d.id, ...d.data() })); if (sub === "Bucketlist") redraw(); }, () => {}),
    onSnapshot(carecol, (s) => { care = s.docs.map((d) => ({ id: d.id, ...d.data() })); redraw(); }, () => {}),
    onSnapshot(rcol, (s) => { recipes = s.docs.map((d) => ({ id: d.id, ...d.data() })); redraw(); }, () => {}),
    onSnapshot(ecol, (s) => { events = s.docs.map((d) => ({ id: d.id, ...d.data() })); if (sub === "Special days") redraw(); }, () => {}),
    onSnapshot(doc(db, "settings", "app"), (s) => { lead = (s.exists() && s.data().lead) || 3; if (!sub && !document.activeElement.matches("select")) redraw(); }, () => {}),
    onSnapshot(doc(db, "photos", "akmal"), (s) => { photos.akmal = s.exists() ? s.data().data || "" : ""; }, () => {}),
    onSnapshot(doc(db, "photos", "mawa"), (s) => { photos.mawa = s.exists() ? s.data().data || "" : ""; }, () => {})
  ];
  redraw();
  root.addEventListener("click", async (e) => {
    const t = e.target;
    const sb = t.closest("[data-sub]"); if (sb) { sub = sb.dataset.sub; draw(root); window.scrollTo(0, 0); return; }
    if (t.closest("[data-back]")) { sub = ""; draw(root); return; }
        const pu = t.closest("button[data-push]"); if (pu) { pu.disabled = true; (pu.dataset.on ? disablePush() : enablePush()).then((msg) => { toast(msg); draw(root); }); return; }
    const th = t.closest("button[data-theme]"); if (th) { setTheme(th.dataset.theme); draw(root); toast("Theme changed"); return; }
    if (t.closest("[data-pp]")) { ppSheet(); return; }
    if (t.closest("[data-wp]")) { pickPhoto("wedding"); return; }
    if (t.closest("[data-backup]")) { backup(); return; }
    if (t.closest("[data-out]")) { signOut(auth); return; }
    const dy = t.closest("[data-day]"); if (dy) { window.dispatchEvent(new CustomEvent("nav", { detail: { tab: "plans", seg: "Calendar", day: dy.dataset.day } })); return; }
    if (sub === "Bucketlist") {
      const ad = t.closest("[data-additem]"); if (ad) { itemForm(null, ad.dataset.additem); return; }
      const ct = t.closest("[data-cat]"), it = t.closest("[data-item]"), sw = t.closest("[data-id]");
      if (ct && sw) { const cid = sw.dataset.id.slice(4); if (closedC.has(cid)) closedC.delete(cid); else closedC.add(cid); draw(root); return; }
      if (it && sw) { const bid = sw.dataset.id; clearTimeout(itemTimer); itemTimer = setTimeout(() => { const b = bucket.find((x) => x.id === bid); if (b) itemSheet(b); }, 300); return; }
    }
    const row = t.closest("[data-id]"); if (!row) return;
    const id = row.dataset.id;
    if (sub === "Care & Renewals") {
      const c = care.find((x) => x.id === id); if (!c) return;
      if (t.closest("[data-cdone]")) { careDone(c); return; }
      if (t.closest("[data-ckm]")) { kmForm(c); return; }
      if (t.closest("[data-copen]")) { if (openC.has(id)) openC.delete(id); else openC.add(id); draw(root); return; }
      const cu = t.closest("[data-cundo]"); if (cu) { careUndo(c, cu.dataset.cundo); return; }
    }
    if (sub === "Bucketlist" && t.closest("[data-tick]")) {
      const b = bucket.find((x) => x.id === id); if (!b) return;
      updateDoc(doc(db, "bucket", id), b.done ? { done: false, doneBy: null, doneAt: null } : { done: true, doneBy: myKey(), doneAt: serverTimestamp() }).catch(fail); return;
    }
    if (t.closest("button")) return;
    if (sub === "Notes" && t.closest("[data-open]")) { if (openN.has(id)) openN.delete(id); else openN.add(id); draw(root); }
    if (sub === "Recipes" && t.closest("[data-open]")) { if (openR.has(id)) openR.delete(id); else openR.add(id); draw(root); }
  });
  root.addEventListener("change", (e) => { const ls = e.target.closest("[data-langsel]"); if (ls) { setLang(ls.value); return; } const s = e.target.closest("[data-lead]"); if (s) setDoc(doc(db, "settings", "app"), { lead: Number(s.value) }, { merge: true }).then(() => toast("Reminder saved")).catch(fail); });
  gestures(root, {
    del: async (id) => {
      if (sub === "Bucketlist" && id.startsWith("cat:")) {
        const cid = id.slice(4), c = bcats.find((x) => x.id === cid); if (!c) return;
        if (await confirmBox({ title: "Remove this category?", msg: `“${c.name}” will be removed. Its items stay in Other wishes.` })) {
          bucket.filter((b) => b.cat === cid).forEach((b) => updateDoc(doc(db, "bucket", b.id), { cat: null }).catch(() => {}));
          deleteDoc(doc(db, "bucketCats", cid)).then(() => toast("Removed")).catch(fail);
        }
        return;
      }
      const map = { Notes: ["notes", notes, "title", "Remove this note?"], Bucketlist: ["bucket", bucket, "title", "Remove this wish?"], Recipes: ["recipes", recipes, "name", "Remove this recipe?"], "Care & Renewals": ["care", care, "name", "Remove this item?"] }[sub]; if (!map) return;
      const it = map[1].find((x) => x.id === id); if (!it) return;
      if (await confirmBox({ title: map[3], msg: `“${it[map[2]] || "Untitled"}” will be removed for both of you.` })) deleteDoc(doc(db, map[0], id)).then(() => toast("Removed")).catch(fail);
    },
    edit: (id) => { clearTimeout(itemTimer); if (sub === "Bucketlist") { if (id.startsWith("cat:")) { const c = bcats.find((x) => x.id === id.slice(4)); if (c) catForm(c); return; } const b = bucket.find((x) => x.id === id); if (b) { if (isItem(b)) itemForm(b, ""); else bucketForm(b); } } else if (sub === "Care & Renewals") { const c = care.find((x) => x.id === id); if (c) careForm(c); } else if (sub === "Notes") { const n = notes.find((x) => x.id === id); if (n) noteForm(n); } else if (sub === "Recipes") { const r = recipes.find((x) => x.id === id); if (r) recipeForm(r); } }
  });
  return () => offs.forEach((f) => f && f());
}

export default { render, get fab() { return hasFab() ? { label: "Add", run: fabRun } : null; } };
