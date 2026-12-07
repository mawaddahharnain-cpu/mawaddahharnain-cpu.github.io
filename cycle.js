import { doc, onSnapshot, setDoc } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, myKey, $, esc, meta, today, parse, iso, openSheet, closeSheet, confirmBox, toast, field } from "./core.js";

const ref = doc(db, "cycle", "mawa");
const MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], DN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SYM = ["Cramps", "Headache", "Bloating", "Fatigue", "Mood swings", "Nausea", "Lower back pain", "Spotting"];
const DEF = () => ({ last: "", hist: [], sym: [], sh: [1, 0, 1], skip: 0, preg: null });
let C = DEF();
const fail = () => toast("Could not save. Check your connection.");
const save = () => setDoc(ref, C).catch(fail);
const pad = (n) => String(n).padStart(2, "0");
const dd2 = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const add2 = (x, n) => { const d = parse(x); d.setDate(d.getDate() + n); return iso(d); };
const sd = (x) => { const d = parse(x); return d.getDate() + " " + MN[d.getMonth()]; };
const fmt = (x) => { const d = parse(x); return DN[d.getDay()] + " " + d.getDate() + " " + MN[d.getMonth()]; };
const avg = () => (C.hist.length ? Math.round(C.hist.reduce((a, b) => a + b, 0) / C.hist.length) : 28);
const svg = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const EDIT = svg('<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>'), HEART = svg('<path d="M12 20s-8-5-8-11a4.500 4.500 0 018-3 4.500 4.500 0 018 3c0 6-8 11-8 11z"/>'), CAL = svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>');

if (!document.getElementById("cyc-css")) {
  const s = document.createElement("style"); s.id = "cyc-css";
  s.textContent = `.cyc{background:linear-gradient(135deg,var(--c1),var(--c2))}.cyc .big{font-size:40px;margin:8px 0 2px}.cyc .meta{color:var(--tx);opacity:.85}
:root{--c1:rgba(255,170,205,.42);--c2:rgba(255,232,243,.5)}:root[data-theme=dark]{--c1:rgba(255,127,174,.3);--c2:rgba(150,100,200,.22)}
.cbtn{width:100%;margin-top:10px;padding:9px 8px;font-size:13px}.btn.sm{padding:10px 12px;font-size:14px}
.sw{width:46px;height:28px;border-radius:999px;background:var(--hl);position:relative;border:0;flex:none}.sw::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:.2s;box-shadow:var(--sh)}.sw.on{background:var(--ok)}.sw.on::after{left:21px}
.symw{display:flex;flex-wrap:wrap;gap:8px}.symw .pill{padding:9px 14px}
.srow{display:flex;align-items:center;gap:12px;padding:10px 0}.srow .t{flex:1}`;
  document.head.appendChild(s);
}

/* ---- the numbers ---- */
function cyS() {
  if (!C.last) return null;
  const td = today(), a = avg(), nx = add2(C.last, a * (1 + (C.skip || 0))), pd = dd2(C.last, td), n = dd2(td, nx);
  let x = nx, ov = add2(x, -14);
  if (add2(ov, 1) < td) { x = add2(nx, a); ov = add2(x, -14); }
  return { a, nx, pd, n, k: pd >= 0 && pd <= 4 && !(C.skip || 0) ? "on" : n < 0 ? "late" : "wait", fw: sd(add2(ov, -5)) + " to " + sd(add2(ov, 1)) };
}
function pgS() {
  const g = C.preg; if (!g) return null;
  const t = dd2(g.lmp, today()), w = Math.floor(t / 7);
  return { w, d: t % 7, left: dd2(today(), g.due), mo: Math.floor(t / 30.4375) + 1, tri: w < 14 ? "1st trimester" : w < 28 ? "2nd trimester" : "3rd trimester" };
}
function setStart(x) {
  if (C.last && x > C.last) { const L = dd2(C.last, x); if (L >= 15 && L <= 60) C.hist.push(L); if (C.hist.length > 6) C.hist.shift(); }
  C.last = x; C.skip = 0;
}

/* ---- the card on Home ---- */
const iconBtn = (a) => `<button class="ico" style="width:32px;height:32px" data-edit aria-label="${a}">${EDIT}</button>`;
function cardPregnancy(p, edit) {
  const g = C.preg;
  return `<div class="card cyc"><div class="ch"><b>Mawa’s pregnancy</b>${edit ? iconBtn("Update pregnancy") : ""}</div><div><div class="big">${p.w}</div><div style="font-weight:700;font-size:14px">weeks · Month ${p.mo}</div>${meta(p.tri)}${meta(p.left >= 0 ? "Due " + sd(g.due) + " · " + p.left + " days" : "Past due date")}</div>${edit ? '<button class="btn cbtn" data-edit>Pregnancy details</button>' : ""}</div>`;
}
function cardCycle(c, edit, fertile) {
  let big, lab, m;
  if (!c) { big = "–"; lab = edit ? "Add your last period day" : "No dates yet"; m = ""; }
  else if (c.k === "on") { big = "Day " + (c.pd + 1); lab = "of her period"; m = meta("Next " + sd(c.nx)); }
  else if (c.k === "late") { big = -c.n; lab = "days late"; m = meta("Expected " + sd(c.nx)); }
  else { big = c.n; lab = "days until next period"; m = meta("Expected " + sd(c.nx)) + (fertile ? meta("Fertile " + c.fw) : ""); }
  return `<div class="card cyc"><div class="ch"><b>Mawa’s cycle</b>${edit ? iconBtn("Update cycle") : ""}</div><div><div class="big">${big}</div><div style="font-weight:700;font-size:14px">${lab}</div>${m}</div>${edit ? '<button class="btn cbtn" data-start>Period started today</button>' : ""}</div>`;
}
function cardHtml() {
  const mine = myKey() === "mawa";
  if (mine) { const p = pgS(); return p ? cardPregnancy(p, true) : cardCycle(cyS(), true, true); }
  const priv = '<div class="card cyc"><div class="ch"><b>Mawa’s cycle</b></div><div class="meta" style="margin-top:8px">Mawa keeps this private.</div></div>';
  const p = pgS(); if (p) return C.preg.share ? cardPregnancy(p, false) : priv;
  return C.sh[0] ? cardCycle(cyS(), false, !!C.sh[1]) : priv;
}

/* ---- little yes/no popup in the app's own style ---- */
function ask({ title, msg, ok, cancel }) {
  return new Promise((resolve) => {
    const d = $("dlg");
    d.innerHTML = `<div class="dbox"><div class="ico" style="margin:0 auto 10px">${HEART}</div><h3>${esc(title)}</h3><p class="muted" style="margin:0 0 16px">${esc(msg)}</p><div class="acts" style="justify-content:center"><button class="btn ghost" data-no>${esc(cancel)}</button><button class="btn" data-yes>${esc(ok)}</button></div></div>`;
    d.classList.add("on");
    const done = (v) => { d.classList.remove("on"); d.innerHTML = ""; resolve(v); };
    d.querySelector("[data-no]").onclick = () => done(false);
    d.querySelector("[data-yes]").onclick = () => done(true);
  });
}
async function askStart() {
  const a = avg(), L = C.last ? dd2(C.last, today()) : 0;
  if (await ask({ title: "Period started today?", msg: `Today, ${fmt(today())}, becomes day 1.${C.last && L >= 15 ? " Your last cycle was " + L + " days." : ""} Your next dates update automatically.`, ok: "Yes, started", cancel: "Not yet" })) { setStart(today()); save(); toast("Period start saved"); }
}
async function askSkip() {
  const a = avg();
  if (await ask({ title: "Period didn’t come?", msg: `The next expected date moves forward by ${a} days. You can fix it anytime by logging a start day.`, ok: "Yes, skip", cancel: "Cancel" })) { C.skip = (C.skip || 0) + 1; save(); toast("Next date moved forward"); }
}
async function deleteAll() {
  if (await confirmBox({ title: "Delete all cycle data?", msg: "Your period dates, symptoms and pregnancy details will be deleted. This can’t be undone.", ok: "Yes, delete" })) { closeSheet(); C = DEF(); save(); toast("Removed"); }
}

/* ---- sheets ---- */
function shareRows() {
  return ["Period dates", "Fertile window", "Symptoms"].map((x, i) => `<div class="srow"><div class="t">${x}</div><button class="sw ${C.sh[i] ? "on" : ""}" data-sw aria-label="${x}"></button></div>`).join("");
}
function wireSheet(sh) { sh.querySelectorAll("[data-sw]").forEach((b) => (b.onclick = () => b.classList.toggle("on"))); }
function cycSheet() {
  if (C.preg) return pgEdit();
  const c = cyS();
  openSheet(`<h3>Mawa’s cycle</h3><div class="meta" style="margin:-8px 0 12px">${c ? `Last period started ${fmt(C.last)} · Average cycle ${avg()} days` : "No period dates yet"}</div>
  <button class="btn" style="width:100%" data-start>Period started today</button><div class="meta" style="text-align:center;margin:8px 0 14px">Or choose a different start day</div>
  ${field("Period started on (optional)", '<input class="in" id="cd" type="date">')}
  ${field("Symptoms today", `<div class="symw">${SYM.map((x) => `<button type="button" class="pill ${C.sym.includes(x) ? "on" : ""}" data-sym>${x}</button>`).join("")}</div>`)}
  <div class="fl">Share with Akmal</div>${shareRows()}
  ${c && c.k === "late" && -c.n >= 7 ? '<div class="meta" style="margin-top:8px">Cycles can run late for many reasons. If this is unusual for you, a doctor can help.</div>' : ""}
  <div class="srow"><div class="t"><b>Pregnancy mode</b><div class="meta">Optional. Tracks weeks and due date</div></div><button class="sw" data-preg aria-label="Pregnancy mode"></button></div>
  <div class="acts" style="justify-content:space-between;margin:10px 0 0">${c ? '<button class="btn ghost sm" data-skip>Period didn’t come</button>' : "<span></span>"}<button class="btn ghost sm" data-del>Delete all data</button></div>
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" data-save>Save</button></div>`);
  const sh = $("sheet"); wireSheet(sh);
  sh.querySelectorAll("[data-sym]").forEach((b) => (b.onclick = () => b.classList.toggle("on")));
  sh.querySelector("[data-start]").onclick = () => { closeSheet(); askStart(); };
  sh.querySelector("[data-preg]").onclick = () => { closeSheet(); pregSheet(); };
  const sk = sh.querySelector("[data-skip]"); if (sk) sk.onclick = () => { closeSheet(); askSkip(); };
  sh.querySelector("[data-del]").onclick = deleteAll;
  sh.querySelector("[data-save]").onclick = () => {
    const d = $("cd").value;
    if (d && d > today()) { toast("Pick today or an earlier day"); return; }
    C.sym = [...sh.querySelectorAll("[data-sym].on")].map((x) => x.textContent);
    C.sh = [...sh.querySelectorAll("[data-sw]")].map((x) => (x.classList.contains("on") ? 1 : 0));
    if (d) setStart(d);
    closeSheet(); save(); toast(d ? "Period start saved" : "Cycle updated");
  };
}
function pregSheet() {
  openSheet(`<h3>Pregnancy mode</h3><div class="meta" style="margin:-8px 0 12px">Optional. Enter one of the two dates. If your clinic gave you a due date, use that one.</div>
  ${field("First day of last period", '<input class="in" id="pgl" type="date">')}${field("Due date from clinic (optional)", '<input class="in" id="pgd" type="date">')}
  <div class="srow"><div class="t"><b>Share with Akmal</b><div class="meta">Private to you unless you turn this on</div></div><button class="sw" data-sw aria-label="Share pregnancy with Akmal"></button></div>
  <div class="meta" style="margin-top:6px">Dates are estimates. Cycle tracking pauses while this is on.</div>
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" data-save>Save</button></div>`);
  const sh = $("sheet"); wireSheet(sh);
  sh.querySelector("[data-save]").onclick = () => {
    const l = $("pgl").value, d = $("pgd").value;
    if (!l && !d) { toast("Add one of the two dates"); return; }
    const lmp = d ? add2(d, -280) : l, due = d || add2(l, 280), t = dd2(lmp, today());
    if (t < 0 || t > 300) { toast("Please check the date"); return; }
    C.preg = { lmp, due, share: sh.querySelector("[data-sw]").classList.contains("on") };
    closeSheet(); save(); toast("Pregnancy mode is on");
  };
}
function pgEdit() {
  const g = C.preg, p = pgS();
  openSheet(`<h3>Mawa’s pregnancy</h3><div class="meta" style="margin:-8px 0 12px">${p.w} weeks ${p.d} days · Month ${p.mo} · ${p.tri}<br>${p.left >= 0 ? "Due " + fmt(g.due) + " · " + p.left + " days to go" : "Past the due date by " + -p.left + " days"}</div>
  ${field("First day of last period", `<input class="in" id="pgl" type="date" value="${esc(g.lmp)}">`)}${field("Due date", `<input class="in" id="pgd" type="date" value="${esc(g.due)}">`)}
  <div class="meta" style="margin:-6px 0 14px">If your doctor gave a due date after a scan, use that. Dates are estimates.</div>
  <div class="srow"><div class="t"><b>Share with Akmal</b><div class="meta">Private to you unless this is on</div></div><button class="sw ${g.share ? "on" : ""}" data-sw aria-label="Share pregnancy with Akmal"></button></div>
  <div class="acts" style="justify-content:space-between;flex-wrap:wrap;margin:10px 0 0"><button class="btn ghost sm" data-off>Turn off pregnancy mode</button><button class="btn ghost sm" data-del>Delete all data</button></div>
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" data-save>Save</button></div>`);
  const sh = $("sheet"); wireSheet(sh);
  sh.querySelector("[data-del]").onclick = deleteAll;
  sh.querySelector("[data-off]").onclick = async () => {
    closeSheet();
    if (await ask({ title: "Turn off pregnancy mode?", msg: "Cycle tracking starts again. You can add the first day of your next period afterwards.", ok: "Yes, turn off", cancel: "Keep it on" })) { C.preg = null; C.last = ""; save(); toast("Pregnancy mode is off"); }
  };
  sh.querySelector("[data-save]").onclick = () => {
    const l = $("pgl").value, d = $("pgd").value; let lmp = g.lmp, due = g.due;
    if (d && d !== g.due) { lmp = add2(d, -280); due = d; } else if (l && l !== g.lmp) { lmp = l; due = add2(l, 280); }
    const t = dd2(lmp, today()); if (t < 0 || t > 300) { toast("Please check the date"); return; }
    C.preg = { lmp, due, share: sh.querySelector("[data-sw]").classList.contains("on") };
    closeSheet(); save(); toast("Pregnancy details saved");
  };
}

export function mountCycle(el) {
  const draw = () => { el.innerHTML = cardHtml(); };
  el.onclick = (e) => { if (myKey() !== "mawa") return; if (e.target.closest("[data-start]")) askStart(); else if (e.target.closest("[data-edit]")) cycSheet(); };
  draw();
  return onSnapshot(ref, (s) => { C = s.exists() ? { ...DEF(), ...s.data() } : DEF(); if (!Array.isArray(C.sh)) C.sh = [1, 0, 1]; draw(); }, () => {});
}
