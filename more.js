import { pickPhoto, choosePhoto } from "./photo.js";
import { LANGS, getLang, setLang } from "./i18n.js";
import { pushState, enablePush, disablePush } from "./push.js";
import { collection, doc, onSnapshot, setDoc, addDoc, updateDoc, deleteDoc, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { signOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { auth, db, PEOPLE, myKey, $, esc, meta, icon, today, iso, parse, dayLabel, openSheet, closeSheet, confirmBox, toast, gestures, field, chips, chipValue, getTheme, setTheme } from "./core.js";

const ncol = collection(db, "notes"), bcol = collection(db, "bucket"), rcol = collection(db, "recipes"), ccol = collection(db, "bucketCats"), ecol = collection(db, "events");
let sub = "", lead = 3, notes = [], bucket = [], bcats = [], recipes = [], events = [], photos = { akmal: "", mawa: "" };
const fail = () => toast("Could not save. Check your connection.");
const svg = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const P = {
  note: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h5"/>', star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  cup: '<path d="M5 8h12v6a5 5 0 01-5 5h-2a5 5 0 01-5-5zM17 10h2a2 2 0 010 4h-2"/>', heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-3 4.5 4.5 0 018 3c0 6-8 11-8 11z"/>',
  cake: '<path d="M4 20h16v-6H4zM6 14v-3h12v3M12 11V8M12 5v1"/>', link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>', house: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>', plane: '<path d="M3 12l18-8-5 16-4-7zM12 13l9-9"/>', laptop: '<path d="M5 6h14v9H5zM3 18h18"/>', gift: '<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-4 0M12 7c2-4 6-3 4 0"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'
};
const cms = (t) => (t && t.toMillis ? t.toMillis() : 1e15);

if (!document.getElementById("more-css")) {
  const s = document.createElement("style"); s.id = "more-css";
  s.textContent = `.mrow{display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--hl)}.mrow:last-child{border:0}.mrow .t{flex:1;min-width:0}.mrow b{display:block;font-weight:700}
.mtap{cursor:pointer}.mhead{display:flex;align-items:center;gap:10px;margin:6px 0 14px}.mhead h1{margin:0}
select.in{padding-right:38px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;background-size:18px}
.thumb{width:44px;height:44px;border-radius:50%;object-fit:cover;flex:none;border:2px solid var(--cb)}.in.tall{height:170px;padding:12px 14px;line-height:1.4;resize:none}
.pill.ok{background:var(--ok);border-color:var(--ok);color:#fff}
.bcat{padding-bottom:6px}.icpick{display:flex;gap:8px}.icpick button{flex:1;height:48px;border-radius:14px;border:0;background:var(--tint);color:var(--ac);display:grid;place-items:center}.icpick button.on{background:var(--ac);color:#fff}.icpick svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.bbar{height:6px;border-radius:3px;background:var(--hl);overflow:hidden;margin:10px 0 4px}.bbar i{display:block;height:100%;background:var(--ac)}
.bp{font-size:13px;font-weight:600;white-space:nowrap;margin-right:6px}.bchip{display:inline-block;border-radius:999px;padding:3px 10px;font-size:12px;white-space:nowrap}.bchip.dec{background:#fdeccf;color:#7a4a05}.bchip.pk{background:var(--tint);color:var(--ac)}.bchip.bt{background:#dff3e8;color:#1f7a55}.bchip.no{background:var(--hl);color:var(--mu)}
.bopt{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--hl)}.bph{flex:none;width:52px;height:52px;border-radius:10px;background:var(--tint);color:var(--ac);display:grid;place-items:center;overflow:hidden}.bph img{width:100%;height:100%;object-fit:cover}.bph svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
.badd{width:100%;margin:8px 0 4px;padding:10px;border:1px dashed var(--hl);border-radius:12px;background:none;color:var(--mu);font:inherit}
.rdet{padding:0 0 12px 56px;font-size:14px;line-height:1.5}.rlink{display:inline-flex;align-items:center;gap:6px;background:var(--tint);color:var(--ac);padding:5px 11px;border-radius:999px;font-size:13px;text-decoration:none;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.rlink svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;flex:none}.rh{font-size:12px;color:var(--mu);margin:14px 0 6px;letter-spacing:.04em}.ring{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px}.ring div{display:flex;gap:8px;align-items:center}.ring i{width:6px;height:6px;border-radius:50%;background:var(--ac);flex:none}
.rst{display:flex;gap:10px;margin-bottom:8px}.rst b{flex:none;width:22px;height:22px;border-radius:50%;background:var(--ac);color:#fff;font-size:12px;display:grid;place-items:center;font-weight:600}.chev{margin-left:auto;color:var(--mu);transition:transform .2s}.chev.up{transform:rotate(180deg)}`;
  document.head.appendChild(s);
}

async function backup() {
  try {
    const out = {};
    for (const c of ["tasks", "bills", "payments", "spending", "savings", "work", "events", "activities", "notes", "bucket", "bucketCats", "recipes"]) { const s = await getDocs(collection(db, c)); out[c] = s.docs.map((d) => ({ id: d.id, ...d.data() })); }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: "application/json" }));
    a.download = "kita-planner-backup-" + today() + ".json"; document.body.appendChild(a); a.click(); a.remove(); toast("Backup saved");
  } catch (e) { toast("Could not make the backup"); }
}

/* ---- main page ---- */
function mainHtml() {
  const me = myKey(), email = (auth.currentUser && auth.currentUser.email) || "", th = getTheme();
  const li = (k, ic, t, m) => `<div class="mrow mtap" data-sub="${k}"><div class="ico">${svg(P[ic])}</div><div class="t"><b>${t}</b><div class="meta">${esc(m)}</div></div></div>`;
  const done = bucket.filter((b) => b.done).length;
  return `<h1>More</h1><div class="card">${li("Notes", "note", "Notes", notes.length ? notes.length + " saved" : "Shared with Mawa")}${li("Bucketlist", "star", "Bucketlist", bucket.length + " wishes · " + done + " done")}${li("Recipes", "cup", "Recipes", recipes.length + " saved")}${li("Special days", "heart", "Special days", "Birthdays and anniversary")}</div>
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
const CH = '<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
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
function specialHtml() {
  const td = parse(today()), NM = { akmal: "Akmal", mawa: "Mawa", both: "Both" };
  const L = events.filter((e) => e.yr && e.date).map((e) => { let d = parse(e.date); d = new Date(td.getFullYear(), d.getMonth(), d.getDate()); if (d < td) d = new Date(td.getFullYear() + 1, d.getMonth(), d.getDate()); return { e, d, n: Math.round((d - td) / 864e5) }; }).sort((a, b) => a.d - b.d);
  return head("Special days") + (L.length ? `<div class="card">${L.map(({ e, d, n }) => `<div class="mrow mtap" data-day="${esc(iso(d))}"><div class="ico">${svg(e.icon === "cake" ? P.cake : P.heart)}</div><div class="t"><b>${esc(e.title)}</b>${meta(dayLabel(iso(d)), NM[e.who], n === 0 ? "Today" : "in " + n + " day" + (n > 1 ? "s" : ""))}</div></div>`).join("")}</div>` : '<div class="card"><p class="muted">Nothing here yet. In Calendar, add an event and choose “Every year”. Birthdays and your anniversary will show here.</p></div>');
}

/* ---- the tab ---- */
const SUBS = { Notes: notesHtml, Bucketlist: bucketHtml, Recipes: recipesHtml, "Special days": specialHtml };
const fabRun = () => (sub === "Notes" ? noteForm() : sub === "Bucketlist" ? addChooser() : sub === "Recipes" ? recipeForm() : null);
const hasFab = () => sub === "Notes" || sub === "Bucketlist" || sub === "Recipes";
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
  sub = "";
  view.innerHTML = '<div id="mw"></div>';
  const root = $("mw"), redraw = () => draw(root);
  const offs = [
    onSnapshot(ncol, (s) => { notes = s.docs.map((d) => ({ id: d.id, ...d.data() })); redraw(); }, () => {}),
    onSnapshot(bcol, (s) => { bucket = s.docs.map((d) => ({ id: d.id, ...d.data() })); redraw(); }, () => {}),
    onSnapshot(ccol, (s) => { bcats = s.docs.map((d) => ({ id: d.id, ...d.data() })); if (sub === "Bucketlist") redraw(); }, () => {}),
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
      const map = { Notes: ["notes", notes, "title", "Remove this note?"], Bucketlist: ["bucket", bucket, "title", "Remove this wish?"], Recipes: ["recipes", recipes, "name", "Remove this recipe?"] }[sub]; if (!map) return;
      const it = map[1].find((x) => x.id === id); if (!it) return;
      if (await confirmBox({ title: map[3], msg: `“${it[map[2]] || "Untitled"}” will be removed for both of you.` })) deleteDoc(doc(db, map[0], id)).then(() => toast("Removed")).catch(fail);
    },
    edit: (id) => { clearTimeout(itemTimer); if (sub === "Bucketlist") { if (id.startsWith("cat:")) { const c = bcats.find((x) => x.id === id.slice(4)); if (c) catForm(c); return; } const b = bucket.find((x) => x.id === id); if (b) { if (isItem(b)) itemForm(b, ""); else bucketForm(b); } } else if (sub === "Notes") { const n = notes.find((x) => x.id === id); if (n) noteForm(n); } else if (sub === "Recipes") { const r = recipes.find((x) => x.id === id); if (r) recipeForm(r); } }
  });
  return () => offs.forEach((f) => f && f());
}

export default { render, get fab() { return hasFab() ? { label: "Add", run: fabRun } : null; } };
