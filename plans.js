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
    document.querySelectorAll('.av[data-p="' + k + '"]').forEach((e) => { e.style.background = avBg(k, k === "akmal" ? "var(--hb)" : "var(--wf)"); e.textContent = pics[k] ? "" : k === "akmal" ? "A" : "M"; });
  }, () => {}));
}
watchPics();
const fail = () => toast("Could not save. Check your connection.");
const pad = (n) => String(n).padStart(2, "0");
const OC = { akmal: "var(--hb)", mawa: "var(--wf)", both: "var(--bo)" };
const NAMES = { akmal: "Akmal", mawa: "Mawa", both: "Both" };
const BASE = ["Office", "WFH", "Outstation", "Court"];
const isOut = (s) => !!s && s !== "Office" && s !== "WFH" && s !== "Off day";
const SI = { Office: "office", WFH: "home", Outstation: "plane", Court: "court", Others: "star", "Off day": "moon" };
const IDEAS = ["Sunset picnic", "Cook a new recipe together", "Movie night at home", "Try a new cafe", "Morning walk in the park", "Board game night", "Stargazing", "Visit a museum", "Bake something sweet together", "Take a short day trip", "Breakfast date at a new place", "Visit a bookstore", "Plan a mini staycation", "Go cycling together", "Try a new dessert place", "Write each other a short letter"];

const IC = {
  court: '<path d="M12 3.5v16.5M5 6.5h14M8 20h8"/><path d="M5 6.5L2.5 13h5zM19 6.5L16.5 13h5z"/>', moon: '<path d="M19.5 14.5A7.5 7.5 0 019.5 4.5a7.5 7.5 0 1010 10z"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0112 7.2a4.2 4.2 0 017.5 2.5C19.5 15.4 12 20 12 20z"/>',
  work: '<rect x="3.5" y="7" width="17" height="13" rx="2.5"/><path d="M9 7V5.2c0-.7.5-1.2 1.2-1.2h3.6c.7 0 1.2.5 1.2 1.2V7M3.5 12.5h17M11 12.5v1.5h2v-1.5"/>',
  cake: '<path d="M4 20.5h16v-7.5H4z"/><path d="M4 16.2c1.6 1 3.4 1 5 0s3.4-1 5 0 3.4 1 5 0"/><path d="M12 13V9.5"/><path d="M12 7.2c-.9-.8-.9-1.9 0-3 .9 1.1.9 2.2 0 3z"/>',
  plane: '<path d="M10.5 13.5L4 11.5l.8-1.6 7.2.7 4-4.6c.9-1 2.6-1.3 3.1-.6s.1 2.1-.9 3l-4.4 4.1.8 7.1-1.6.9-2.6-6z"/>',
  star: '<path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/>',
  home: '<path d="M3.5 10.5L12 3.5l8.5 7"/><path d="M5.5 9v11h13V9"/><path d="M10 20v-5.5h4V20"/>',
  cup: '<path d="M4.5 9h12v4.5a6 6 0 01-6 6 6 6 0 01-6-6z"/><path d="M16.5 10.5h1.5a2.2 2.2 0 010 4.5h-1.6M8.5 3.5v3M12.5 3.5v3"/>',
  car: '<path d="M4.5 16.5v-5L6.7 6h10.6l2.2 5.5v5"/><path d="M3.5 16.5h17M7 19.5v-3M17 19.5v-3M4.5 11.5h15"/><circle cx="8" cy="14" r=".6"/><circle cx="16" cy="14" r=".6"/>',
  spark: '<path d="M12 3.5l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8zM18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  office: '<rect x="5" y="3.5" width="14" height="17" rx="1.5"/><path d="M9 7.5h1.5M13.5 7.5H15M9 11h1.5M13.5 11H15M10 20.5v-4h4v4"/>',
  note: '<path d="M6 3.5h8.5L18.5 7.5v13H6z"/><path d="M14 3.5v4.5h4.5M9 12.5h6.5M9 16h4.5"/>',
  plans: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  edit: '<path d="M4 20h4.5L19.5 9l-4.5-4.5L4 15.5z"/><path d="M13 6.5l4.5 4.5"/>'
};
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC.star}</svg>`;
const EICONS = [["plans", "Appointment"], ["office", "Meeting"], ["plane", "Trip"], ["home", "Family"], ["cake", "Birthday"], ["heart", "Date"], ["cup", "Food"], ["star", "Other"]];

if (!document.getElementById("plans-css")) {
  const s = document.createElement("style"); s.id = "plans-css";
  s.textContent = `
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
.hw .wts{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-top:12px}.hw .wt{border-radius:20px;padding:16px 10px;text-align:center;min-width:0}
.wpw{position:relative;display:inline-block;width:64px;height:64px;margin:0 auto 10px;border-radius:50%}.wpw.akmal{--rc:var(--ca)}.wpw.mawa{--rc:var(--cm)}
.av.wph{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;color:#fff;font:700 22px 'DM Sans',sans-serif;border:0;box-shadow:0 0 0 2.5px var(--rc),0 6px 14px -6px var(--rc);background-size:cover!important;background-position:center!important}
.wst{position:absolute;right:-3px;bottom:-3px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--bg);color:var(--tx);box-shadow:0 0 0 2px var(--bg),0 2px 6px rgba(0,0,0,.15)}.wst svg{width:15px;height:15px;stroke-width:1.5}
.hw .who{font-size:13px;color:var(--mu)}.hw .wsn{font:600 22px/1.15 Fraunces,Georgia,serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hw .tA .wsn{color:color-mix(in srgb,var(--ca) 70%,#16323a)}.hw .tM .wsn{color:color-mix(in srgb,var(--cm) 75%,#16323a)}
:root[data-theme=dark] .hw .tA .wsn{color:color-mix(in srgb,var(--ca) 80%,#fff)}:root[data-theme=dark] .hw .tM .wsn{color:color-mix(in srgb,var(--cm) 80%,#fff)}
.hw .wt.tA{background:linear-gradient(160deg,rgba(255,255,255,.5),transparent 55%),color-mix(in srgb,var(--g1) 38%,transparent);box-shadow:var(--in)}.hw .wt.tM{background:linear-gradient(160deg,rgba(255,255,255,.5),transparent 55%),color-mix(in srgb,var(--g3) 45%,transparent);box-shadow:var(--in)}
:root[data-theme=dark] .hw .wt.tA{background:linear-gradient(160deg,rgba(255,255,255,.12),transparent 55%),color-mix(in srgb,var(--ca) 20%,transparent)}:root[data-theme=dark] .hw .wt.tM{background:linear-gradient(160deg,rgba(255,255,255,.12),transparent 55%),color-mix(in srgb,var(--cm) 20%,transparent)}.hw .wt .meta{font-size:12px;margin-top:2px;overflow-wrap:anywhere}
.duo{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}.duo>div{display:contents}.duo .card{margin:0;padding:14px;min-width:0;display:flex;flex-direction:column;justify-content:space-between}
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}
.cal .dn{font-size:12px;color:var(--mu);padding:4px 0}
.cd{border:0;background:none;border-radius:12px;min-height:52px;display:flex;flex-direction:column;align-items:center;padding:5px 0;gap:1px;color:var(--tx);font:500 14px 'DM Sans',sans-serif}
.cd.td{box-shadow:inset 0 0 0 2px var(--nv);font-weight:700}.cd.sel{background:var(--tint)}
.cd em{display:flex}.cd em svg{width:12px;height:12px}
.lines{display:flex;flex-direction:column;gap:2px;width:78%;margin-top:2px}.lines i{display:block;height:3px;border-radius:2px}.lines i.a{background:var(--hb)}.lines i.m{background:var(--wf)}
.lk{display:inline-block;width:18px;height:3px;border-radius:2px;margin-inline-end:6px;vertical-align:middle}
#pw,:root{--ca:#1fa5b8;--ca2:#7fe0e6;--cm:#e0708a;--cm2:#ffc2b0;--cbv:#7a68f0;--cb2:#c3b5ff}:root[data-theme=dark],:root[data-theme=dark] #pw{--ca:#5fd6e3;--ca2:#2a8f9e;--cm:#ff9fb2;--cm2:#b85a6e;--cbv:#a99cff;--cb2:#5a4bc4}
.cw{position:relative;aspect-ratio:1;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:500 14px 'DM Sans',sans-serif;color:var(--tx);background:linear-gradient(160deg,var(--gl),rgba(255,255,255,.06));box-shadow:var(--in);margin:1px}
.cw span{line-height:1.1}.cw .ci{line-height:0;opacity:.8}.cw .ci svg{width:13px;height:13px;stroke-width:1.4}
.cw.td{font-weight:800;color:var(--nv)}.cw.td::after{content:"";position:absolute;top:5px;left:50%;width:14px;height:3px;margin-left:-7px;border-radius:3px;background:var(--nv)}
.pA{background:linear-gradient(145deg,color-mix(in srgb,var(--ca2) 55%,#fff),color-mix(in srgb,var(--ca) 30%,#fff))!important;box-shadow:inset 0 1px 0 #fff!important}
.pM{background:linear-gradient(145deg,color-mix(in srgb,var(--cm2) 55%,#fff),color-mix(in srgb,var(--cm) 30%,#fff))!important;box-shadow:inset 0 1px 0 #fff!important}
.pB{background:linear-gradient(145deg,color-mix(in srgb,var(--ca2) 55%,#fff),color-mix(in srgb,var(--cb2) 55%,#fff),color-mix(in srgb,var(--cm2) 55%,#fff))!important;box-shadow:inset 0 1px 0 #fff!important}
:root[data-theme=dark] .pA{background:linear-gradient(145deg,color-mix(in srgb,var(--ca) 45%,transparent),color-mix(in srgb,var(--ca2) 40%,transparent))!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.25)!important}
:root[data-theme=dark] .pM{background:linear-gradient(145deg,color-mix(in srgb,var(--cm) 45%,transparent),color-mix(in srgb,var(--cm2) 40%,transparent))!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.25)!important}
:root[data-theme=dark] .pB{background:linear-gradient(145deg,color-mix(in srgb,var(--ca) 40%,transparent),color-mix(in srgb,var(--cbv) 40%,transparent),color-mix(in srgb,var(--cm) 40%,transparent))!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.25)!important}
.lgd{display:flex;gap:16px;justify-content:center;flex-wrap:wrap;margin-top:14px;font-size:13px;font-weight:700}.lgd span{display:flex;align-items:center;gap:7px}.lgd i{width:20px;height:20px;border-radius:7px}
.mi2{display:flex;gap:12px;align-items:center;padding:12px 0}.mi2.past{opacity:.5}.mi2 .t{flex:1;min-width:0}.mi2 .t b{display:block;font-size:15.5px}
.dbx{position:relative;width:48px;height:52px;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;flex:none;color:var(--tx)}.dbx b{font:600 20px Fraunces,Georgia,serif}.dbx small{font-size:10.5px;font-weight:700;color:var(--mu);margin-top:3px}
.bdg{position:absolute;right:-7px;top:-7px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--bg);box-shadow:0 2px 6px rgba(0,0,0,.12),inset 0 0 0 1px var(--cb);color:var(--tx)}.bdg svg{width:12px;height:12px;stroke-width:1.5}
.wn{font-size:12px;font-weight:700;white-space:nowrap;color:var(--mu)}
.cd5{position:relative;overflow:hidden;aspect-ratio:1;border-radius:12px;background:var(--hl);display:grid;place-items:center;font:500 14px 'DM Sans',sans-serif;color:var(--tx);margin:1px}.cd5 .h{position:absolute;left:0;right:0;height:50%}.cd5 .h.a{top:0;background:color-mix(in srgb,var(--hb) 45%,transparent)}.cd5 .h.m{bottom:0;background:color-mix(in srgb,var(--wf) 45%,transparent)}.cd5 span{position:relative}.cd5.td{outline:2px solid var(--nv);outline-offset:1px;font-weight:700}.cd5 em{position:absolute;right:2px;top:2px;display:flex}.cd5 em svg{width:11px;height:11px}
.whol{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.whot{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent);border-radius:99px;padding:2px 9px 2px 3px;white-space:nowrap}.whot .mi{width:18px;height:18px;border-radius:50%;background:var(--c);color:#fff;display:grid;place-items:center;font-size:10px}.whot.b .mi+.mi{margin-inline-start:-8px;box-shadow:0 0 0 2px var(--card)}
#pw .dts{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none;margin:0 -16px;padding:2px 16px 6px;scroll-padding-inline:16px}#pw .dts::-webkit-scrollbar{display:none}#pw .dc{flex:0 0 140px;margin:0;padding:12px;scroll-snap-align:start;cursor:pointer;display:flex;flex-direction:column}#pw .dtl{width:50px;height:54px;border-radius:14px;background:var(--tint);display:grid;place-content:center;text-align:center;line-height:1;margin-bottom:8px}#pw .dtl b{font:600 21px Fraunces,Georgia,serif;display:block}#pw .dtl small{font-size:10.5px;font-weight:700;margin-top:2px;display:block}#pw .dc .dn{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;line-height:1.3;margin-bottom:2px;padding:0;color:var(--tx)}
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
    const tile = (p) => { const s = statusOn(p, td), x = s ? (s.auto ? meta("Weekend") : wMeta(s)) : ""; return `<div class="wt ${p === "akmal" ? "tA" : "tM"}"><span class="wpw ${p}"><span class="av wph" data-p="${p}" style="background:${avBg(p, p === "akmal" ? "var(--ca)" : "var(--cm)")}">${pics[p] ? "" : p === "akmal" ? "A" : "M"}</span><span class="wst">${svg(SI[s ? s.status : ""] || "star")}</span></span><div class="who">${NAMES[p]}</div><div class="wsn">${esc(s ? s.status : "Not set")}</div>${x}</div>`; };
    return `<div class="card hw"><div class="ch"><b>Work today</b><button class="ico" style="width:32px;height:32px" data-upd aria-label="Update work status">${svg("edit")}</button></div><div class="meta">${esc(dayLabel(td))}</div><div class="wts">${tile("akmal")}${tile("mawa")}</div></div>`;
  }
  return `<div class="card ${wide ? "wide" : ""}"><div class="ch"><b>Work today</b><button class="ico" style="width:32px;height:32px" data-upd aria-label="Update work status">${svg("edit")}</button></div>${wide ? `<div class="meta">${esc(dayLabel(td))}</div>` : ""}<div class="pw">${blk("akmal")}${blk("mawa")}</div></div>`;
}
function mountWork(el) {
  el.onclick = (e) => { if (e.target.closest("[data-upd]")) updateToday(); };
  return watch(() => { el.innerHTML = todayCard(false); });
}
const MS3 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], WD3 = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dBox = (D, c) => `<span class="dtl" style="color:${c}"><b>${Number(D.slice(8))}</b><small>${MS3[Number(D.slice(5, 7)) - 1]}</small></span>`;
const whoTag = (w) => w === "both" || !w ? `<span class="whot b" style="--c:var(--bo)"><span class="mi" style="background:var(--hb)">A</span><span class="mi" style="background:var(--wf)">M</span>Both</span>` : `<span class="whot" style="--c:${OC[w]}"><span class="mi">${w === "akmal" ? "A" : "M"}</span>${NAMES[w]}</span>`;
function itemSheet(id, title, sub) {
  openSheet(`<h3>${esc(title)}</h3><p class="meta" style="margin:-4px 0 16px">${esc(sub)}</p><div class="acts" style="justify-content:space-between"><button class="btn ghost" id="is_del">Remove</button><button class="btn" id="is_edit">Edit</button></div>`);
  $("is_edit").onclick = () => { closeSheet(); setTimeout(() => editItem(id), 260); };
  $("is_del").onclick = () => { closeSheet(); setTimeout(() => delItem(id), 260); };
}
const delItem = (id) => (events.some((x) => x.id === id) ? delEvent(id) : work.some((x) => x.id === id) ? delWork(id) : delAct(id));
function editItem(id) {
  const v = events.find((x) => x.id === id); if (v) { eventForm(v); return; }
  const w = work.find((x) => x.id === id); if (w) { workForm(true, w); return; }
  const a = acts.find((x) => x.id === id); if (a) actForm(a);
}
function workHtml() {
  const td = today(), up = work.filter((w) => w.from > td).sort((a, b) => (a.from < b.from ? -1 : 1));
  let h = todayCard(false) + "<h2>Upcoming work</h2>";
  if (!up.length) return h + '<div class="card"><p class="muted">No plans yet. Tap + to add a trip or seminar.</p></div>';
  return h + `<div class="card" style="padding:4px 16px">${up.map((w) => { const D = new Date(w.from + "T00:00:00"), wd = WD3[D.getDay()]; return `<div class="swc" data-id="${esc(w.id)}"><div class="mi2"><span class="dbx ${wCls(w.who)}"><b>${D.getDate()}</b><small>${wd.toUpperCase()}</small><i class="bdg">${svg(SI[w.status] || "star")}</i></span><div class="t"><b>${esc(w.status + (w.place ? " · " + w.place : ""))}</b><span class="meta">${esc([wd + ", " + short(w.from) + (w.until && w.until !== w.from ? " – " + short(w.until) : ""), w.time, w.detail].filter(Boolean).join(" · "))}</span></div><span class="wn">${esc(NAMES[w.who] || "Both")}</span></div></div>`; }).join("")}</div><div class="hint">Double tap to edit · Swipe left to remove</div>`;
}

/* ---- calendar ---- */
const monthName = (M) => { const [y, m] = M.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleString("en", { month: "long" }) + " " + y; };
const addM = (ym, n) => { const [y, m] = ym.split("-").map(Number), d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
function marks(D) {
  let a = false, m = false, bd = null, ic = "";
  events.forEach((e) => { if (occurs(e, D)) { if (e.who !== "mawa") a = true; if (e.who !== "akmal") m = true; if (e.icon === "cake") bd = e; if (!ic) ic = e.icon || "plans"; } });
  ["akmal", "mawa"].forEach((p) => { const s = statusOn(p, D); if (s && isOut(s.status)) { if (p === "akmal") a = true; else m = true; if (!ic) ic = SI[s.status] || "star"; } });
  return { a, m, bd, ic };
}
const pCls = (a, m) => (a && m ? "pB" : a ? "pA" : m ? "pM" : "");
const wCls = (w) => (w === "akmal" ? "pA" : w === "mawa" ? "pM" : "pB");
const MS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (D) => Number(D.slice(8)) + " " + MS[Number(D.slice(5, 7)) - 1];
function calHtml() {
  const [y, m] = calM.split("-").map(Number), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, n = new Date(y, m, 0).getDate(), td = today();
  let cells = ["M", "T", "W", "T", "F", "S", "S"].map((d) => `<div class="dn">${d}</div>`).join("") + "<span></span>".repeat(lead);
  for (let d = 1; d <= n; d++) {
    const D = `${calM}-${pad(d)}`, k = marks(D);
    cells += `<div class="cw ${pCls(k.a, k.m)} ${D === td ? "td" : ""}" ${k.bd ? `data-bday="${esc(k.bd.id)}" style="cursor:pointer"` : ""}><span>${d}</span>${k.ic ? `<i class="ci">${svg(k.ic)}</i>` : ""}</div>`;
  }
  return `<div class="card" data-nav><div class="ch" style="margin-bottom:8px"><button class="pill" data-m="-1" aria-label="Earlier month">‹</button><b>${esc(monthName(calM))}</b><button class="pill" data-m="1" aria-label="Later month">›</button></div><div class="cal">${cells}</div><div class="lgd"><span><i class="pA"></i>Akmal</span><span><i class="pM"></i>Mawa</span><span><i class="pB"></i>Both</span></div></div>${monthList()}`;
}
function monthList() {
  const first = calM + "-01", last = calM + "-" + pad(new Date(Number(calM.slice(0, 4)), Number(calM.slice(5)), 0).getDate()), items = [];
  events.forEach((e) => {
    if (!e.date) return;
    const d2 = e.date.slice(0, 7) === calM ? e.date : e.yr && calM.slice(5) === e.date.slice(5, 7) && calM + "-" + e.date.slice(8) > e.date ? calM + "-" + e.date.slice(8) : null;
    if (d2) items.push({ d: d2, end: d2, t: e.time || "", id: e.id, ic: e.icon || "plans", who: e.who, title: e.title, sub: [e.time, e.place].filter(Boolean).join(" · ") });
  });
  work.filter((w) => isOut(w.status) && w.from <= last && (w.until || w.from) >= first).forEach((w) => {
    const d2 = w.from < first ? first : w.from;
    items.push({ d: d2, end: w.until || w.from, t: w.time || "", id: w.id, ic: SI[w.status] || "star", who: w.who, title: w.status + (w.place ? " · " + w.place : ""), sub: [w.until && w.until !== w.from ? "until " + short(w.until) : "", w.time].filter(Boolean).join(" · ") || "Work plan" });
  });
  items.sort((a, b) => (a.d + a.t < b.d + b.t ? -1 : 1));
  if (!items.length) return '<h2>This month</h2><div class="card"><p class="muted">Nothing planned this month.</p></div>';
  const td = today();
  return `<h2>This month</h2><div class="card" style="padding:4px 16px">${items.map((i) => { const D = new Date(i.d + "T00:00:00"), wd = WD3[D.getDay()]; return `<div class="swc" data-id="${esc(i.id)}"><div class="mi2 ${i.end < td ? "past" : ""}"><span class="dbx ${wCls(i.who)}"><b>${D.getDate()}</b><small>${wd.toUpperCase()}</small><i class="bdg">${svg(i.ic)}</i></span><div class="t"><b>${esc(i.title)}</b><span class="meta">${esc([wd + ", " + short(i.d), i.sub].filter(Boolean).join(" · "))}</span></div><span class="wn">${esc(NAMES[i.who] || "Both")}</span></div></div>`; }).join("")}</div><div class="hint">Double tap to edit · Swipe left to remove</div>`;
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
    const it = t.closest("[data-item]"); if (it) { itemSheet(it.dataset.item, it.dataset.t, it.dataset.s); return; }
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
