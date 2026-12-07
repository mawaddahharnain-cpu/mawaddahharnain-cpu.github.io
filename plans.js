import { collection, addDoc, updateDoc, setDoc, deleteDoc, doc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, PEOPLE, myKey, esc, meta, icon, today, addDays, dayLabel, parse, openSheet, closeSheet, confirmBox, toast, gestures, field, chips, chipValue, $ } from "./core.js";

const wcol = collection(db, "work"), ecol = collection(db, "events"), acol = collection(db, "activities");
let work = [], events = [], acts = [], unsubs = null, seg = "Work";
let calM = today().slice(0, 7), shown = [0, 1, 2, 3];
const listeners = new Set();
const pics = { akmal: "", mawa: "" };
const avBg = (p, c) => (pics[p] ? `url(${pics[p]}) center/cover` : c);
let picsOn = false;
function watchPics() {
  if (picsOn) return; picsOn = true;
  ["akmal", "mawa"].forEach((k) => onSnapshot(doc(db, "photos", k), (sn) => {
    pics[k] = sn.exists() ? sn.data().data || "" : "";
    document.querySelectorAll('.av[data-p="' + k + '"]').forEach((e) => { e.style.background = avBg(k, k === "akmal" ? "var(--hb)" : "var(--ac)"); e.textContent = pics[k] ? "" : k === "akmal" ? "A" : "M"; });
  }, () => {}));
}
watchPics();
const fail = () => toast("Could not save. Check your connection.");
const pad = (n) => String(n).padStart(2, "0");
const OC = { akmal: "var(--hb)", mawa: "var(--ac)", both: "var(--bo)" };
const NAMES = { akmal: "Akmal", mawa: "Mawa", both: "Both" };
const BASE = ["Office", "WFH", "Outstation", "Court"];
const isOut = (s) => !!s && s !== "Office" && s !== "WFH" && s !== "Off day";
const SI = { Office: "office", WFH: "home", Outstation: "plane", Court: "note", Others: "star", "Off day": "cup" };
const IDEAS = ["Sunset picnic", "Cook a new recipe together", "Movie night at home", "Try a new cafe", "Morning walk in the park", "Board game night", "Stargazing", "Visit a museum", "Bake something sweet together", "Take a short day trip", "Breakfast date at a new place", "Visit a bookstore", "Plan a mini staycation", "Go cycling together", "Try a new dessert place", "Write each other a short letter"];

const IC = {
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-3 4.5 4.5 0 018 3c0 6-8 11-8 11z"/>',
  work: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18"/>',
  cake: '<path d="M4 20h16v-6H4zM6 14v-3h12v3M12 11V8M12 5v1"/>',
  plane: '<path d="M3 12l18-8-6 16-3-7z"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  cup: '<path d="M5 8h12v6a5 5 0 01-5 5h-2a5 5 0 01-5-5zM17 10h2a2 2 0 010 4h-2"/>',
  car: '<path d="M4 15l1.5-5A2 2 0 017.4 8.5h9.2a2 2 0 011.9 1.5L20 15v4h-3v-2H7v2H4z"/><circle cx="8" cy="13" r="1"/><circle cx="16" cy="13" r="1"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  office: '<path d="M5 21V4h9v17M14 9h5v12M8 8h3M8 12h3M8 16h3M3 21h18"/>',
  note: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h5"/>',
  plans: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>'
};
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC.star}</svg>`;
const EICONS = [["plans", "Appointment"], ["office", "Meeting"], ["plane", "Trip"], ["home", "Family"], ["cake", "Birthday"], ["heart", "Date"], ["cup", "Food"], ["star", "Other"]];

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
.av{width:26px;height:26px;border-radius:50%;border:1px solid #fff;display:inline-grid;place-items:center;font-weight:700;font-size:12px;color:#fff;flex:none}
.wn{display:flex;align-items:center;gap:8px;margin-bottom:6px}.wn b{font-size:14px}.wp{margin-top:12px}.wp .meta{margin-top:6px}
.st{display:inline-flex;align-items:center;gap:6px;font-weight:700;color:var(--c);background:var(--card);padding:6px 12px;border-radius:999px;font-size:14px}.st svg{width:16px;height:16px}
.wide .pw{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.hw{background:linear-gradient(120deg,color-mix(in srgb,var(--hb) 16%,var(--card)),color-mix(in srgb,var(--ac) 16%,var(--card)))}.hw .halves{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:6px;margin-top:12px}.hw .hf{text-align:center;min-width:0}.hw .hf .av{display:grid;margin:0 auto 6px;width:44px;height:44px;font-size:16px;background-size:cover;background-position:center}.hw .hf b{display:block;font-size:13px;color:var(--mu);font-weight:500}.hw .sn{font:600 20px Fraunces,Georgia,serif;color:var(--c);display:flex;align-items:center;justify-content:center;gap:5px;min-width:0}.hw .sn svg{width:18px;height:18px;flex:none}.hw .sn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hw .hf .meta{font-size:12px;margin-top:2px;overflow-wrap:anywhere}.hw .ht{width:30px;height:30px;border-radius:50%;background:var(--card);display:grid;place-items:center;color:var(--ac)}.hw .ht svg{width:16px;height:16px;fill:currentColor}
.duo{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}.duo>div{display:contents}.duo .card{margin:0;padding:14px;min-width:0;display:flex;flex-direction:column;justify-content:space-between}
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}
.cal .dn{font-size:12px;color:var(--mu);padding:4px 0}
.cd{border:0;background:none;border-radius:12px;min-height:52px;display:flex;flex-direction:column;align-items:center;padding:5px 0;gap:1px;color:var(--tx);font:500 14px 'DM Sans',sans-serif}
.cd.td{box-shadow:inset 0 0 0 2px var(--nv);font-weight:700}.cd.sel{background:var(--tint)}
.cd em{display:flex}.cd em svg{width:12px;height:12px}
.lines{display:flex;flex-direction:column;gap:2px;width:78%;margin-top:2px}.lines i{display:block;height:3px;border-radius:2px}.lines i.a{background:var(--hb)}.lines i.m{background:var(--ac)}
.lk{display:inline-block;width:18px;height:3px;border-radius:2px;margin-inline-end:6px;vertical-align:middle}
.sbar{display:flex;gap:10px;flex-wrap:wrap}.ph{cursor:pointer}`;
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
const occurs = (e, D) => !!e.date && (e.date === D || (!!e.yr && D > e.date && e.date.slice(5) === D.slice(5)));
const range = (w) => (!w.until || w.until === w.from ? dayLabel(w.from) : dayLabel(w.from) + " to " + dayLabel(w.until));
const wMeta = (w) => meta(w.place, w.time, w.detail);

/* ---- work status ---- */
function workForm(plan, entry) {
  const td = today(), me = myKey(), edit = !!entry, e = entry || {};
  const other = !!e.status && !BASE.includes(e.status), showDates = plan || edit;
  openSheet(`<h3>${edit ? "Edit plan" : plan ? "Plan ahead" : "Update today’s status"}</h3>
  ${field("Who", chips("w_who", edit ? [["akmal", "Akmal"], ["mawa", "Mawa"]] : [["akmal", "Akmal"], ["mawa", "Mawa"], ["both", "Both"]], e.who || me))}
  ${field("Status", chips("w_s", [...BASE, "Others"].map((x) => [x, x]), e.status ? (other ? "Others" : e.status) : "Office") + `<input class="in" id="w_o" maxlength="40" value="${esc(other ? e.status : "")}" style="display:${other ? "block" : "none"};margin-top:10px">`)}
  ${edit ? "" : field("When", chips("w_when", [["today", "Today"], ["plan", "Plan ahead"]], plan ? "plan" : "today"))}
  <div id="w_dates" style="display:${showDates ? "block" : "none"}"><div class="two">${field("From date", `<input class="in" id="w_f" type="date" value="${esc(e.from || addDays(td, 1))}">`)}${field("Until date (optional)", `<input class="in" id="w_u" type="date" value="${esc(e.until && e.until !== e.from ? e.until : "")}">`)}</div></div>
  <div class="two">${field("Place (optional)", `<input class="in" id="w_p" maxlength="80" value="${esc(e.place || "")}">`)}${field("Time (optional)", `<input class="in" id="w_t" type="time" value="${esc(e.time || "")}">`)}</div>
  ${field("Detail (optional)", `<textarea class="in ta" id="w_d" maxlength="160">${esc(e.detail || "")}</textarea>`)}
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="w_save">Save</button></div>`);
  $("sheet").onclick = (ev) => {
    const b = ev.target.closest(".chips .pill"); if (!b) return;
    const g = b.parentNode.id;
    if (g === "w_s") $("w_o").style.display = b.dataset.v === "Others" ? "block" : "none";
    if (g === "w_when") $("w_dates").style.display = b.dataset.v === "plan" ? "block" : "none";
  };
  $("w_save").onclick = () => {
    const isPlan = edit || chipValue("w_when") === "plan";
    const from = isPlan ? $("w_f").value : td, until = (isPlan && $("w_u").value) || from;
    if (!from) { toast("Pick the from date"); return; }
    if (until < from) { toast("Until date is before the start"); return; }
    let st = chipValue("w_s"); if (st === "Others") st = $("w_o").value.trim() || "Others";
    const who = chipValue("w_who"), people = who === "both" ? ["akmal", "mawa"] : [who];
    const base = { status: st, from, until, place: $("w_p").value.trim(), time: $("w_t").value, detail: $("w_d").value.trim() };
    closeSheet();
    if (edit) updateDoc(doc(db, "work", entry.id), { ...base, who }).then(() => toast("Plan updated")).catch(fail);
    else if (isPlan) people.forEach((p) => addDoc(wcol, { ...base, who: p, createdBy: me, createdAt: serverTimestamp() }).then(() => toast("Work plan saved")).catch(fail));
    else people.forEach((p) => setDoc(doc(db, "work", p + "_" + td), { ...base, who: p, createdBy: me, createdAt: serverTimestamp() }).then(() => toast("Status updated")).catch(fail));
  };
}
const updateToday = () => workForm(false);
async function delWork(id) {
  const w = work.find((x) => x.id === id); if (!w) return;
  if (await confirmBox({ title: "Remove this plan?", msg: `“${w.status}” on ${range(w)} will be removed for both of you.` })) deleteDoc(doc(db, "work", id)).then(() => toast("Removed")).catch(fail);
}
function todayCard(wide) {
  const td = today();
  const blk = (p) => {
    const s = statusOn(p, td), c = OC[p];
    return `<div class="wp"><div class="wn"><span class="av" data-p="${p}" style="background:${avBg(p, c)}">${pics[p] ? "" : p === "akmal" ? "A" : "M"}</span><b>${NAMES[p]}</b></div><span class="st" style="--c:${c}">${svg(SI[s ? s.status : ""] || "star")}${esc(s ? s.status : "Not set")}</span>${s ? (s.auto ? meta("Weekend") : wMeta(s)) : ""}</div>`;
  };
  if (!wide) {
    const half = (p) => { const s = statusOn(p, td), c = OC[p], x = s ? (s.auto ? meta("Weekend") : wMeta(s)) : ""; return `<div class="hf" style="--c:${c}"><span class="av" data-p="${p}" style="background:${avBg(p, c)}">${pics[p] ? "" : p === "akmal" ? "A" : "M"}</span><b>${NAMES[p]}</b><div class="sn">${svg(SI[s ? s.status : ""] || "star")}<span>${esc(s ? s.status : "Not set")}</span></div>${x}</div>`; };
    return `<div class="card hw"><div class="ch"><b>Work today</b><button class="ico" style="width:32px;height:32px" data-upd aria-label="Update work status">${svg("edit")}</button></div><div class="meta">${esc(dayLabel(td))}</div><div class="halves">${half("akmal")}<span class="ht">${svg("heart")}</span>${half("mawa")}</div></div>`;
  }
  return `<div class="card ${wide ? "wide" : ""}"><div class="ch"><b>Work today</b><button class="ico" style="width:32px;height:32px" data-upd aria-label="Update work status">${svg("edit")}</button></div>${wide ? `<div class="meta">${esc(dayLabel(td))}</div>` : ""}<div class="pw">${blk("akmal")}${blk("mawa")}</div></div>`;
}
function mountWork(el) {
  el.onclick = (e) => { if (e.target.closest("[data-upd]")) updateToday(); };
  return watch(() => { el.innerHTML = todayCard(false); });
}
function workHtml() {
  const td = today(), up = work.filter((w) => w.from > td).sort((a, b) => (a.from < b.from ? -1 : 1));
  let h = todayCard(true) + "<h2>Upcoming work</h2>";
  if (!up.length) return h + '<div class="card"><p class="muted">No plans yet. Tap + to add a trip or seminar.</p></div>';
  return h + `<div class="card">${up.map((w) => `<div class="swc" data-id="${esc(w.id)}"><div class="row"><div class="ico" style="color:${OC[w.who] || OC.both}">${svg(SI[w.status] || "star")}</div><div class="t"><b>${esc(w.status)}${w.place ? " · " + esc(w.place) : ""}</b>${meta(range(w), NAMES[w.who], w.time, w.detail)}</div></div></div>`).join("")}<div class="hint">Swipe left to remove · Double tap to edit</div></div>`;
}

/* ---- calendar ---- */
const monthName = (M) => { const [y, m] = M.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleString("en", { month: "long" }) + " " + y; };
const addM = (ym, n) => { const [y, m] = ym.split("-").map(Number), d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
function marks(D) {
  let a = false, m = false, bd = null;
  events.forEach((e) => { if (occurs(e, D)) { if (e.who !== "mawa") a = true; if (e.who !== "akmal") m = true; if (e.icon === "cake") bd = e; } });
  ["akmal", "mawa"].forEach((p) => { const s = statusOn(p, D); if (s && isOut(s.status)) { if (p === "akmal") a = true; else m = true; } });
  return { a, m, bd };
}
const MS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (D) => Number(D.slice(8)) + " " + MS[Number(D.slice(5, 7)) - 1];
function calHtml() {
  const [y, m] = calM.split("-").map(Number), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, n = new Date(y, m, 0).getDate(), td = today();
  let cells = ["M", "T", "W", "T", "F", "S", "S"].map((d) => `<div class="dn">${d}</div>`).join("") + "<span></span>".repeat(lead);
  for (let d = 1; d <= n; d++) {
    const D = `${calM}-${pad(d)}`, k = marks(D);
    cells += `<div class="cd ${D === td ? "td" : ""}" ${k.bd ? `data-bday="${esc(k.bd.id)}" style="cursor:pointer"` : ""}><span>${d}</span>${k.bd ? `<em style="color:${OC[k.bd.who] || OC.both}">${svg("cake")}</em>` : ""}<span class="lines">${k.a ? '<i class="a"></i>' : ""}${k.m ? '<i class="m"></i>' : ""}</span></div>`;
  }
  return `<div class="card" data-nav><div class="ch" style="margin-bottom:8px"><button class="pill" data-m="-1" aria-label="Earlier month">‹</button><b>${esc(monthName(calM))}</b><button class="pill" data-m="1" aria-label="Later month">›</button></div><div class="cal">${cells}</div><div class="meta" style="margin-top:8px"><span><i class="lk" style="background:var(--hb)"></i>Akmal</span> <span><i class="lk" style="background:var(--ac)"></i>Mawa</span> <span>· Swipe to change month</span></div></div>${monthList()}`;
}
function monthList() {
  const first = calM + "-01", last = calM + "-" + pad(new Date(Number(calM.slice(0, 4)), Number(calM.slice(5)), 0).getDate()), items = [];
  events.forEach((e) => {
    if (!e.date) return;
    const d2 = e.date.slice(0, 7) === calM ? e.date : e.yr && calM.slice(5) === e.date.slice(5, 7) && calM + "-" + e.date.slice(8) > e.date ? calM + "-" + e.date.slice(8) : null;
    if (d2) items.push({ d: d2, t: e.time || "", id: e.id, ic: e.icon, who: e.who, title: e.title, m: [short(d2), NAMES[e.who], e.time, e.place, e.detail] });
  });
  work.filter((w) => isOut(w.status) && w.from <= last && (w.until || w.from) >= first).forEach((w) => {
    const d2 = w.from < first ? first : w.from;
    items.push({ d: d2, t: w.time || "", id: w.id, ic: SI[w.status] || "star", who: w.who, title: w.status + (w.place ? " · " + w.place : ""), m: [short(d2), NAMES[w.who], "Work plan", w.time, w.detail] });
  });
  items.sort((a, b) => (a.d + a.t < b.d + b.t ? -1 : 1));
  return `<div class="card">${items.length ? items.map((i) => `<div class="swc" data-id="${esc(i.id)}"><div class="row"><div class="ico" style="color:${OC[i.who] || OC.both}">${svg(i.ic)}</div><div class="t"><b>${esc(i.title)}</b>${meta(...i.m)}</div></div></div>`).join("") + '<div class="hint">Swipe left to remove · Double tap to edit</div>' : '<p class="muted">Nothing planned this month.</p>'}</div>`;
}
function eventForm(ev) {
  const e = ev || {}, edit = !!ev;
  openSheet(`<h3>${edit ? "Edit event" : "New event"}</h3>
  ${field("Who", chips("e_w", [["akmal", "Akmal"], ["mawa", "Mawa"], ["both", "Both"]], e.who || "both"))}
  ${field("Event or appointment name", `<input class="in" id="e_n" maxlength="80" value="${esc(e.title || "")}">`)}
  ${field("Date", `<input class="in" id="e_d" type="date" value="${esc(e.date || (calM === today().slice(0, 7) ? today() : calM + "-01"))}">`)}
  <div class="two">${field("Place (optional)", `<input class="in" id="e_p" maxlength="80" value="${esc(e.place || "")}">`)}${field("Time (optional)", `<input class="in" id="e_t" type="time" value="${esc(e.time || "")}">`)}</div>
  ${field("Detail (optional)", `<input class="in" id="e_x" maxlength="160" value="${esc(e.detail || "")}">`)}
  ${field("Repeat", chips("e_r", [["no", "Once"], ["yes", "Every year"]], e.yr ? "yes" : "no"))}
  ${field("Icon", `<div class="igrid" id="e_i">${EICONS.map(([k, l]) => `<button type="button" class="ig ${k === (e.icon || "plans") ? "on" : ""}" data-k="${k}">${svg(k)}${l}</button>`).join("")}</div>`)}
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="e_save">Save</button></div>`);
  $("e_i").onclick = (x) => { const k = x.target.closest(".ig"); if (!k) return; [...$("e_i").children].forEach((c) => c.classList.remove("on")); k.classList.add("on"); };
  $("e_save").onclick = () => {
    const title = $("e_n").value.trim(), date = $("e_d").value;
    if (!title) { toast("Add a name first"); return; }
    if (!date) { toast("Pick the date"); return; }
    const on = $("e_i").querySelector(".on"), data = { title, who: chipValue("e_w"), date, time: $("e_t").value, place: $("e_p").value.trim(), detail: $("e_x").value.trim(), yr: chipValue("e_r") === "yes", icon: on ? on.dataset.k : "star" };
    closeSheet(); calM = date.slice(0, 7);
    if (edit) updateDoc(doc(db, "events", ev.id), data).then(() => toast("Event updated")).catch(fail);
    else addDoc(ecol, { ...data, createdBy: myKey(), createdAt: serverTimestamp() }).then(() => toast("Event added")).catch(fail);
  };
}
async function delEvent(id) {
  const e = events.find((x) => x.id === id); if (!e) return;
  if (await confirmBox({ title: "Remove this event?", msg: `“${e.title}” will be removed for both of you.` })) deleteDoc(doc(db, "events", id)).then(() => toast("Removed")).catch(fail);
}
function birthday(e) {
  openSheet(`<div style="text-align:center;padding:10px 0"><div class="ph" style="margin:0 auto 12px;width:96px;height:96px;border-radius:50%;display:grid;place-items:center;background:var(--phb);color:var(--phc);border:3px solid var(--cb)">${svg("cake")}</div><h3>Happy Birthday!</h3><p class="meta">${esc(e.title)}</p><button class="btn" data-close>Close</button></div>`);
}

/* ---- activities ---- */
function actsHtml() {
  let h = `<div class="card"><div class="ch"><b>Ideas for us</b><button class="pill on" data-shuffle>Shuffle</button></div>${shown.map((i) => `<div class="row"><div class="ico">${svg("star")}</div><div class="t"><b>${esc(IDEAS[i])}</b></div><button class="pill" data-addidea="${i}">Add to our list</button></div>`).join("")}</div>`;
  if (!acts.length) return h;
  const sorted = acts.slice().sort((a, b) => ((a.date || "9999") < (b.date || "9999") ? -1 : (a.date || "9999") > (b.date || "9999") ? 1 : cms(a.createdAt) - cms(b.createdAt)));
  return h + `<h2>Our list</h2><div class="card">${sorted.map((a) => { const m = [a.date ? dayLabel(a.date) : "", a.time, a.place].filter(Boolean); return `<div class="swc" data-id="${esc(a.id)}"><div class="row"><div class="ico">${svg("heart")}</div><div class="t"><b>${esc(a.title)}</b>${meta(...(m.length ? m : ["Double tap to add date, time or place"]))}</div></div></div>`; }).join("")}<div class="hint">Swipe left to remove · Double tap to edit</div></div>`;
}
function actForm(a) {
  const e = a || {}, edit = !!a;
  openSheet(`<h3>${edit ? "Edit activity" : "New activity"}</h3>
  ${field("Activity", `<input class="in" id="a_n" maxlength="100" value="${esc(e.title || "")}">`)}
  ${field("Place (optional)", `<input class="in" id="a_p" maxlength="80" value="${esc(e.place || "")}">`)}
  <div class="two">${field("Date (optional)", `<input class="in" id="a_d" type="date" value="${esc(e.date || "")}">`)}${field("Time (optional)", `<input class="in" id="a_t" type="time" value="${esc(e.time || "")}">`)}</div>
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="a_save">Save</button></div>`);
  $("a_save").onclick = () => {
    const title = $("a_n").value.trim(); if (!title) { toast("Add a name first"); return; }
    const data = { title, place: $("a_p").value.trim(), date: $("a_d").value, time: $("a_t").value };
    closeSheet();
    if (edit) updateDoc(doc(db, "activities", a.id), data).then(() => toast("Activity updated")).catch(fail);
    else addDoc(acol, { ...data, createdBy: myKey(), createdAt: serverTimestamp() }).then(() => toast("Added to our list")).catch(fail);
  };
}
async function delAct(id) {
  const a = acts.find((x) => x.id === id); if (!a) return;
  if (await confirmBox({ title: "Remove this activity?", msg: `“${a.title}” will be removed from your list for both of you.` })) deleteDoc(doc(db, "activities", id)).then(() => toast("Removed")).catch(fail);
}

/* ---- the tab ---- */
const fabRun = () => (seg === "Work" ? workForm(true) : seg === "Calendar" ? eventForm() : actForm());
function draw(root) {
  root.innerHTML = `<h1>${seg === "Work" ? "Work status" : seg}</h1><div class="seg">${["Work", "Activities", "Calendar"].map((s) => `<button data-seg="${s}" class="${s === seg ? "on" : ""}">${s}</button>`).join("")}</div>` + (seg === "Work" ? workHtml() : seg === "Calendar" ? calHtml() : actsHtml());
  const w = $("fabwrap"), lab = seg === "Work" ? "Plan ahead" : seg === "Calendar" ? "New event" : "New activity";
  w.innerHTML = `<button class="btn fab" aria-label="${lab}">${icon("plus")}</button>`;
  w.firstChild.onclick = fabRun; $("app").classList.add("has-fab");
}
function jump(s, d) { if (s) seg = s; if (d && d.day) calM = d.day.slice(0, 7); }
function render(view) {
  view.innerHTML = '<div id="pw"></div>';
  const root = $("pw"); let sx = 0;
  const off = watch(() => draw(root));
  const gotoMonth = (n) => { calM = addM(calM, n); draw(root); };
  root.addEventListener("click", (e) => {
    const t = e.target;
    const sg = t.closest("[data-seg]"); if (sg) { seg = sg.dataset.seg; draw(root); return; }
    if (t.closest("[data-upd]")) { updateToday(); return; }
    const mb = t.closest("[data-m]"); if (mb) { gotoMonth(parseInt(mb.dataset.m, 10)); return; }
    const bd = t.closest("[data-bday]");
    if (bd) { const b = events.find((x) => x.id === bd.dataset.bday); if (b) birthday(b); return; }
    if (t.closest("[data-shuffle]")) { shown = IDEAS.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 4); draw(root); return; }
    const ai = t.closest("[data-addidea]");
    if (ai) { const title = IDEAS[Number(ai.dataset.addidea)]; if (acts.some((x) => x.title === title)) { toast("Already on your list"); return; } addDoc(acol, { title, place: "", date: "", time: "", createdBy: myKey(), createdAt: serverTimestamp() }).then(() => toast("Added to our list")).catch(fail); }
  });
  root.addEventListener("touchstart", (e) => { if (e.target.closest("[data-nav]")) sx = e.touches[0].clientX; }, { passive: true });
  root.addEventListener("touchend", (e) => {
    if (seg !== "Calendar" || !e.target.closest("[data-nav]")) return;
    const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) < 60) return;
    gotoMonth(d < 0 ? 1 : -1);
  });
  gestures(root, {
    del: (id) => (events.some((x) => x.id === id) ? delEvent(id) : work.some((x) => x.id === id) ? delWork(id) : delAct(id)),
    edit: (id) => {
      const v = events.find((x) => x.id === id); if (v) { eventForm(v); return; }
      const w = work.find((x) => x.id === id); if (w) { workForm(true, w); return; }
      const a = acts.find((x) => x.id === id); if (a) actForm(a);
    }
  });
  return off;
}

export default { render, mountWork, jump, fab: { label: "Add", run: () => fabRun() } };
