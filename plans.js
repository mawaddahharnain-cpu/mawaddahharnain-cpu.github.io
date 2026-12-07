import { collection, addDoc, updateDoc, setDoc, deleteDoc, doc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, PEOPLE, myKey, esc, meta, icon, today, addDays, dayLabel, parse, openSheet, closeSheet, confirmBox, toast, gestures, field, chips, chipValue, $ } from "./core.js";

const wcol = collection(db, "work"), ecol = collection(db, "events"), acol = collection(db, "activities");
let work = [], events = [], acts = [], unsubs = null, seg = "Work";
let calM = today().slice(0, 7), selDay = today(), idea = Math.floor(Math.random() * 1000);
const listeners = new Set();
const fail = () => toast("Could not save. Check your connection.");
const pad = (n) => String(n).padStart(2, "0");
const OC = { akmal: "var(--hb)", mawa: "var(--ac)", both: "var(--bo)" };
const NAMES = { akmal: "Akmal", mawa: "Mawa", both: "Both" };
const STAT = ["Office", "WFH", "Outstation", "Court", "Others"];
const OUT = new Set(["Outstation", "Court", "Others"]);
const IDEAS = ["Picnic at a nearby park", "Cook a new recipe together", "Sunset walk after Maghrib", "Try a new cafe", "Movie night at home", "Visit a night market", "Bake something sweet together", "Take a short day trip", "Board game or card game night", "Breakfast date at a new place", "Visit a bookstore and pick a book for each other", "Plan a mini staycation", "Go cycling or jogging together", "Cook dinner for the family", "Visit a museum or gallery", "Stargazing or a night drive", "Try a new dessert place", "Learn something new together", "Plant something for the home", "Write each other a short letter"];

const IC = {
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.600-7 10-7 10z"/>',
  work: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18"/>',
  cake: '<path d="M4 20h16v-7H4zM4 15c2 1.500 4 1.500 8 0s6-1.500 8 0M12 13V9M12 9c-1-1.500 0-3 0-3s1 1.500 0 3z"/>',
  plane: '<path d="M21 3L3 11l6 2 2 6z"/><path d="M9 13L21 3"/>',
  star: '<path d="M12 3l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.9z"/>',
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  food: '<path d="M7 3v7M10 3v7M7 10a1.500 1.500 0 003 0M8.500 10v11M17 3c-2 2-3 5-3 8h3v10"/>',
  car: '<path d="M4 15l1.500-5A2 2 0 017.400 8.500h9.200a2 2 0 011.900 1.500L20 15v4h-3v-2H7v2H4z"/><circle cx="8" cy="13" r="1"/><circle cx="16" cy="13" r="1"/>',
  spark: '<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800z"/>'
};
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC.star}</svg>`;
const EICONS = [["heart", "Love"], ["work", "Work"], ["cake", "Birthday"], ["plane", "Trip"], ["food", "Food"], ["home", "Home"], ["car", "Drive"], ["star", "Other"]];

if (!document.getElementById("plans-css")) {
  const s = document.createElement("style"); s.id = "plans-css";
  s.textContent = `:root{--bo:#8a63d2}:root[data-theme=dark]{--bo:#b69cff}
.seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;border-radius:999px;background:var(--card);border:1px solid var(--cb);margin-bottom:14px;box-shadow:var(--sh)}
.seg button{border:0;border-radius:999px;padding:10px 0;background:none;color:var(--mu);font:500 14px 'DM Sans',sans-serif}.seg button.on{background:var(--nv);color:#fff;font-weight:700}
.gh{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.gh b{font-size:15px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.igrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.ig{border:1px solid var(--hl);background:var(--card);color:var(--mu);border-radius:16px;padding:8px 0;display:flex;flex-direction:column;align-items:center;gap:2px;font:500 11px 'DM Sans',sans-serif}.ig.on{border-color:var(--ac);background:var(--tint);color:var(--ac);font-weight:700}
.ch{display:flex;justify-content:space-between;align-items:center}.mnav{padding:10px 12px}.mnav .pill{padding:7px 18px}
.wcols{display:grid;grid-template-columns:1fr 1fr;gap:12px}.wcols b{font-size:17px}.wcol{padding:10px 12px;border-radius:16px;background:var(--tint)}
.wcol .who{font-size:12px;font-weight:700;margin-bottom:2px}
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}
.cal .dn{font-size:11px;color:var(--mu);padding:4px 0}
.cd{border:0;background:none;border-radius:14px;height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:var(--tx);font:500 14px 'DM Sans',sans-serif;padding:0}
.cd.td{box-shadow:inset 0 0 0 1.500px var(--ac)}.cd.sel{background:var(--tint);font-weight:700}
.lines{display:flex;flex-direction:column;gap:2px;width:58%;height:8px;justify-content:center}.lines i{display:block;height:3px;border-radius:2px}.lines i.a{background:var(--hb)}.lines i.m{background:var(--ac)}
.idea{font:600 24px/1.25 Fraunces,serif;margin:6px 0 14px}
.sbar{display:flex;gap:10px;flex-wrap:wrap}`.replace(/(\d)\.(\d)00/g, "$1.$2");
  document.head.appendChild(s);
}

/* ---- data ---- */
function watch(fn) {
  if (!unsubs) {
    const ping = () => listeners.forEach((f) => f());
    unsubs = [
      onSnapshot(wcol, (s) => { work = s.docs.map((d) => ({ id: d.id, ...d.data() })); ping(); }, () => toast("Could not load plans. Check your connection.")),
      onSnapshot(ecol, (s) => { events = s.docs.map((d) => ({ id: d.id, ...d.data() })); ping(); }, () => {}),
      onSnapshot(acol, (s) => { acts = s.docs.map((d) => ({ id: d.id, ...d.data() })); ping(); }, () => {})
    ];
  }
  listeners.add(fn); fn();
  return () => listeners.delete(fn);
}
const cms = (t) => (t && t.toMillis ? t.toMillis() : 1e15);
function statusOn(who, D) {
  const c = work.filter((w) => w.who === who && w.from <= D && D <= (w.until || w.from)).sort((a, b) => cms(b.createdAt) - cms(a.createdAt));
  if (c[0]) return c[0];
  const d = parse(D).getDay();
  return d === 0 || d === 6 ? { status: "Off day", auto: true } : null;
}
const range = (w) => (!w.until || w.until === w.from ? dayLabel(w.from) : dayLabel(w.from) + " to " + dayLabel(w.until));
const wMeta = (w) => meta(w.place, w.time, w.detail);

/* ---- work status ---- */
function workForm(mode, entry) {
  const td = today(), me = myKey(), plan = mode === "plan", e = entry || {};
  openSheet(`<h3>${plan ? (entry ? "Edit work plan" : "Plan upcoming work") : "Update today"}</h3>
  ${plan ? field("Who", chips("w_who", [["akmal", "Akmal"], ["mawa", "Mawa"]], e.who || me)) : ""}
  ${field("Status", chips("w_s", STAT.map((x) => [x, x]), e.status || "Office"))}
  ${plan ? `<div class="two">${field("From", `<input class="in" id="w_f" type="date" value="${esc(e.from || addDays(td, 1))}">`)}${field("Until (optional)", `<input class="in" id="w_u" type="date" value="${esc(e.until && e.until !== e.from ? e.until : "")}">`)}</div>` : field("Until (optional, for seminars)", `<input class="in" id="w_u" type="date" value="${esc(e.until && e.until !== e.from ? e.until : "")}">`)}
  <div class="two">${field("Place (optional)", `<input class="in" id="w_p" maxlength="80" value="${esc(e.place || "")}">`)}${field("Time (optional)", `<input class="in" id="w_t" type="time" value="${esc(e.time || "")}">`)}</div>
  ${field("Detail (optional)", `<input class="in" id="w_d" maxlength="120" value="${esc(e.detail || "")}">`)}
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="w_save">Save</button></div>`);
  $("w_save").onclick = () => {
    const from = plan ? $("w_f").value : td, until = $("w_u").value || from;
    if (!from) { toast("Pick the start date"); return; }
    if (until < from) { toast("Until date is before the start"); return; }
    const data = { who: plan ? chipValue("w_who") : me, status: chipValue("w_s"), from, until, place: $("w_p").value.trim(), time: $("w_t").value, detail: $("w_d").value.trim() };
    closeSheet();
    if (plan && entry) updateDoc(doc(db, "work", entry.id), data).then(() => toast("Plan updated")).catch(fail);
    else if (plan) addDoc(wcol, { ...data, createdBy: me, createdAt: serverTimestamp() }).then(() => toast("Work plan saved")).catch(fail);
    else setDoc(doc(db, "work", me + "_" + td), { ...data, createdBy: me, createdAt: serverTimestamp() }).then(() => toast("Status updated")).catch(fail);
  };
}
const updateToday = () => { const s = statusOn(myKey(), today()); workForm("today", s && !s.auto ? s : null); };
async function delWork(id) {
  const w = work.find((x) => x.id === id); if (!w) return;
  if (await confirmBox({ title: "Remove this plan?", msg: `${w.status} on ${range(w)} will be removed.` })) deleteDoc(doc(db, "work", id)).then(() => toast("Removed")).catch(fail);
}
function todayCard() {
  const td = today();
  const col = (p) => { const s = statusOn(p, td); return `<div class="wcol"><div class="who" style="color:${OC[p]}">${esc(PEOPLE[p].name)}</div><b>${s ? esc(s.status) : "Not set"}</b>${s && !s.auto ? wMeta(s) : ""}</div>`; };
  return `<div class="card"><div class="gh"><b>Work today</b><button class="pill on" data-upd>Update</button></div><div class="wcols">${col("akmal")}${col("mawa")}</div></div>`;
}
function mountWork(el) {
  el.onclick = (e) => { if (e.target.closest("[data-upd]")) updateToday(); };
  return watch(() => { el.innerHTML = todayCard(); });
}

function workHtml() {
  const td = today(), up = work.filter((w) => w.from > td).sort((a, b) => (a.from < b.from ? -1 : 1));
  let h = todayCard() + "<h2>Upcoming work</h2>";
  if (!up.length) return h + '<div class="card"><p class="muted">Nothing planned. Tap the + button to add a seminar or trip. It will update your status by itself on those days.</p></div>';
  h += `<div class="card">${up.map((w) => `<div class="swc" data-id="${esc(w.id)}"><div class="row"><div class="ico" style="color:${OC[w.who] || OC.both}">${svg("work")}</div><div class="t"><b>${esc(w.status)} · ${esc(PEOPLE[w.who] ? PEOPLE[w.who].name : "")}</b>${meta(range(w), w.place, w.time, w.detail)}</div></div></div>`).join("")}</div><div class="hint">Swipe left to remove · Double tap to edit</div>`;
  return h;
}

/* ---- calendar ---- */
const monthName = (M) => { const [y, m] = M.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleString("en", { month: "long" }) + " " + y; };
const addM = (ym, n) => { const [y, m] = ym.split("-").map(Number), d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
function marks(D) {
  let a = false, m = false;
  events.forEach((e) => { if (e.date === D) { if (e.who !== "mawa") a = true; if (e.who !== "akmal") m = true; } });
  ["akmal", "mawa"].forEach((p) => { const s = statusOn(p, D); if (s && OUT.has(s.status)) { if (p === "akmal") a = true; else m = true; } });
  return { a, m };
}
function calHtml() {
  const [y, m] = calM.split("-").map(Number), lead = new Date(y, m - 1, 1).getDay(), n = new Date(y, m, 0).getDate(), td = today();
  let cells = ["S", "M", "T", "W", "T", "F", "S"].map((d) => `<div class="dn">${d}</div>`).join("") + '<span></span>'.repeat(lead);
  for (let d = 1; d <= n; d++) {
    const D = `${calM}-${pad(d)}`, k = marks(D);
    cells += `<button class="cd ${D === td ? "td" : ""} ${D === selDay ? "sel" : ""}" data-day="${D}">${d}<span class="lines">${k.a ? '<i class="a"></i>' : ""}${k.m ? '<i class="m"></i>' : ""}</span></button>`;
  }
  const evs = events.filter((e) => e.date === selDay).sort((a, b) => (a.time || "99") < (b.time || "99") ? -1 : 1);
  const outs = ["akmal", "mawa"].map((p) => [p, statusOn(p, selDay)]).filter(([, s]) => s && OUT.has(s.status));
  let list = evs.map((e) => `<div class="swc" data-id="${esc(e.id)}"><div class="row"><div class="ico" style="color:${OC[e.who] || OC.both}">${svg(e.icon)}</div><div class="t"><b>${esc(e.title)}</b>${meta(NAMES[e.who], e.time, e.place, e.detail)}</div></div></div>`).join("");
  list += outs.map(([p, s]) => `<div class="row"><div class="ico" style="color:${OC[p]}">${svg("work")}</div><div class="t"><b>${esc(PEOPLE[p].name)} · ${esc(s.status)}</b>${wMeta(s)}</div></div>`).join("");
  return `<div class="card mnav" data-nav><div class="ch"><button class="pill" data-m="-1" aria-label="Earlier month">‹</button><b>${esc(monthName(calM))}</b><button class="pill" data-m="1" aria-label="Later month">›</button></div></div>
  <div class="card" data-nav><div class="cal">${cells}</div></div>
  <h2>${esc(dayLabel(selDay))}</h2><div class="card">${list || '<p class="muted">Nothing on this day. Tap the + button to add an event.</p>'}</div>${evs.length ? '<div class="hint">Swipe left to delete · Double tap to edit</div>' : ""}${monthSummary()}`;
}
function monthSummary() {
  const first = calM + "-01", last = calM + "-" + pad(new Date(Number(calM.slice(0, 4)), Number(calM.slice(5)), 0).getDate());
  const items = events.filter((e) => e.date && e.date.slice(0, 7) === calM).map((e) => ({ d: e.date, t: e.time || "", ic: e.icon, who: e.who, title: e.title, sub: [NAMES[e.who], e.time, e.place].filter(Boolean).join(" · ") }));
  work.filter((w) => OUT.has(w.status) && w.from <= last && (w.until || w.from) >= first).forEach((w) => items.push({ d: w.from < first ? first : w.from, t: "", ic: "work", who: w.who, title: (PEOPLE[w.who] ? PEOPLE[w.who].name : "") + " · " + w.status, sub: [range(w), w.place].filter(Boolean).join(" · ") }));
  items.sort((a, b) => (a.d + a.t < b.d + b.t ? -1 : 1));
  return `<h2>All in ${esc(monthName(calM))}</h2><div class="card">${items.length ? items.map((i) => `<div class="row" data-day="${esc(i.d)}" style="cursor:pointer"><div class="ico" style="color:${OC[i.who] || OC.both}">${svg(i.ic)}</div><div class="t"><b>${esc(i.title)}</b>${meta(dayLabel(i.d), i.sub)}</div></div>`).join("") : '<p class="muted">No events this month.</p>'}</div>`;
}
function eventForm(ev) {
  const e = ev || {}, edit = !!ev;
  openSheet(`<h3>${edit ? "Edit event" : "New event"}</h3>
  ${field("Event name", `<input class="in" id="e_n" maxlength="80" placeholder="Like Dinner with family" value="${esc(e.title || "")}">`)}
  ${field("Who", chips("e_w", [["akmal", "Akmal"], ["mawa", "Mawa"], ["both", "Both"]], e.who || "both"))}
  <div class="two">${field("Date", `<input class="in" id="e_d" type="date" value="${esc(e.date || selDay)}">`)}${field("Time (optional)", `<input class="in" id="e_t" type="time" value="${esc(e.time || "")}">`)}</div>
  ${field("Place (optional)", `<input class="in" id="e_p" maxlength="80" value="${esc(e.place || "")}">`)}
  ${field("Detail (optional)", `<input class="in" id="e_x" maxlength="160" value="${esc(e.detail || "")}">`)}
  ${field("Icon", `<div class="igrid" id="e_i">${EICONS.map(([k, l]) => `<button type="button" class="ig ${k === (e.icon || "heart") ? "on" : ""}" data-k="${k}">${svg(k)}${l}</button>`).join("")}</div>`)}
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="e_save">Save</button></div>`);
  $("e_i").onclick = (x) => { const k = x.target.closest(".ig"); if (!k) return; [...$("e_i").children].forEach((c) => c.classList.remove("on")); k.classList.add("on"); };
  $("e_save").onclick = () => {
    const title = $("e_n").value.trim(), date = $("e_d").value;
    if (!title) { toast("Add an event name"); return; }
    if (!date) { toast("Pick the date"); return; }
    const on = $("e_i").querySelector(".on"), data = { title, who: chipValue("e_w"), date, time: $("e_t").value, place: $("e_p").value.trim(), detail: $("e_x").value.trim(), icon: on ? on.dataset.k : "star" };
    closeSheet();
    if (date.slice(0, 7) !== calM) calM = date.slice(0, 7);
    selDay = date;
    if (edit) updateDoc(doc(db, "events", ev.id), data).then(() => toast("Event updated")).catch(fail);
    else addDoc(ecol, { ...data, createdBy: myKey(), createdAt: serverTimestamp() }).then(() => toast("Event saved")).catch(fail);
  };
}
async function delEvent(id) {
  const e = events.find((x) => x.id === id); if (!e) return;
  if (await confirmBox({ title: "Delete this event?", msg: `“${e.title}” will be removed for both of you.` })) deleteDoc(doc(db, "events", id)).then(() => toast("Deleted")).catch(fail);
}

/* ---- activities ---- */
function actsHtml() {
  const cur = IDEAS[idea % IDEAS.length];
  let h = `<div class="card"><div class="meta">An idea for the two of you</div><div class="idea">${esc(cur)}</div><div class="sbar"><button class="pill" data-shuffle>Shuffle</button><button class="btn" data-addidea>Add to our list</button></div></div><h2>Our list</h2>`;
  if (!acts.length) return h + '<div class="card"><p class="muted">Nothing here yet. Add an idea above, or tap the + button for your own.</p></div>';
  const sorted = acts.slice().sort((a, b) => (a.date || "9999") < (b.date || "9999") ? -1 : (a.date || "9999") > (b.date || "9999") ? 1 : cms(a.createdAt) - cms(b.createdAt));
  h += `<div class="card">${sorted.map((a) => `<div class="swc" data-id="${esc(a.id)}"><div class="row"><div class="ico">${svg("spark")}</div><div class="t"><b>${esc(a.title)}</b>${meta(a.place, a.date ? dayLabel(a.date) : "", a.time)}</div></div></div>`).join("")}</div><div class="hint">Swipe left to delete · Double tap to edit</div>`;
  return h;
}
function actForm(a) {
  const e = a || {}, edit = !!a;
  openSheet(`<h3>${edit ? "Edit activity" : "New activity"}</h3>
  ${field("Activity", `<input class="in" id="a_n" maxlength="100" placeholder="What shall we do?" value="${esc(e.title || "")}">`)}
  ${field("Place (optional)", `<input class="in" id="a_p" maxlength="80" value="${esc(e.place || "")}">`)}
  <div class="two">${field("Date (optional)", `<input class="in" id="a_d" type="date" value="${esc(e.date || "")}">`)}${field("Time (optional)", `<input class="in" id="a_t" type="time" value="${esc(e.time || "")}">`)}</div>
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="a_save">Save</button></div>`);
  $("a_save").onclick = () => {
    const title = $("a_n").value.trim(); if (!title) { toast("Add an activity"); return; }
    const data = { title, place: $("a_p").value.trim(), date: $("a_d").value, time: $("a_t").value };
    closeSheet();
    if (edit) updateDoc(doc(db, "activities", a.id), data).then(() => toast("Activity updated")).catch(fail);
    else addDoc(acol, { ...data, createdBy: myKey(), createdAt: serverTimestamp() }).then(() => toast("Added to our list")).catch(fail);
  };
}
async function delAct(id) {
  const a = acts.find((x) => x.id === id); if (!a) return;
  if (await confirmBox({ title: "Remove this activity?", msg: `“${a.title}” will be removed from your list.` })) deleteDoc(doc(db, "activities", id)).then(() => toast("Removed")).catch(fail);
}

/* ---- the tab ---- */
const fabRun = () => (seg === "Work" ? workForm("plan") : seg === "Calendar" ? eventForm() : actForm());
function draw(root) {
  root.innerHTML = `<h1>Plans</h1><div class="seg">${["Work", "Activities", "Calendar"].map((s) => `<button data-seg="${s}" class="${s === seg ? "on" : ""}">${s}</button>`).join("")}</div>` + (seg === "Work" ? workHtml() : seg === "Calendar" ? calHtml() : actsHtml());
  const w = $("fabwrap");
  w.innerHTML = `<button class="btn fab" aria-label="${seg === "Work" ? "Plan upcoming work" : seg === "Calendar" ? "New event" : "New activity"}">${icon("plus")}</button>`;
  w.firstChild.onclick = fabRun; $("app").classList.add("has-fab");
}
function render(view) {
  view.innerHTML = '<div id="pw"></div>';
  const root = $("pw"); let sx = 0;
  const off = watch(() => draw(root));
  root.addEventListener("click", (e) => {
    const t = e.target;
    const sg = t.closest("[data-seg]"); if (sg) { seg = sg.dataset.seg; draw(root); return; }
    if (t.closest("[data-upd]")) { updateToday(); return; }
    const mb = t.closest("[data-m]"); if (mb) { calM = addM(calM, parseInt(mb.dataset.m, 10)); selDay = calM === today().slice(0, 7) ? today() : calM + "-01"; draw(root); return; }
    const dy = t.closest("[data-day]"); if (dy) { selDay = dy.dataset.day; draw(root); return; }
    if (t.closest("[data-shuffle]")) { idea += 1 + Math.floor(Math.random() * (IDEAS.length - 1)); draw(root); return; }
    if (t.closest("[data-addidea]")) { addDoc(acol, { title: IDEAS[idea % IDEAS.length], place: "", date: "", time: "", createdBy: myKey(), createdAt: serverTimestamp() }).then(() => toast("Added to our list")).catch(fail); }
  });
  root.addEventListener("touchstart", (e) => { if (e.target.closest("[data-nav]")) sx = e.touches[0].clientX; }, { passive: true });
  root.addEventListener("touchend", (e) => {
    if (seg !== "Calendar" || !e.target.closest("[data-nav]")) return;
    const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) < 60) return;
    calM = addM(calM, d < 0 ? 1 : -1); selDay = calM === today().slice(0, 7) ? today() : calM + "-01"; draw(root);
  });
  gestures(root, {
    del: (id) => (seg === "Work" ? delWork(id) : seg === "Calendar" ? delEvent(id) : delAct(id)),
    edit: (id) => {
      if (seg === "Work") { const w = work.find((x) => x.id === id); if (w) workForm("plan", w); }
      else if (seg === "Calendar") { const v = events.find((x) => x.id === id); if (v) eventForm(v); }
      else { const a = acts.find((x) => x.id === id); if (a) actForm(a); }
    }
  });
  return off;
}

export default { render, mountWork, fab: { label: "Add", run: () => fabRun() } };
