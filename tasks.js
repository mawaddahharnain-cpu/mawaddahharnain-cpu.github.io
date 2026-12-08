import { collection, addDoc, updateDoc, setDoc, deleteDoc, doc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, PEOPLE, myKey, esc, meta, icon, today, addDays, addMonths, dayLabel, openSheet, closeSheet, confirmBox, toast, gestures, field, chips, chipValue, $ } from "./core.js";

const col = collection(db, "tasks");
const bcol = collection(db, "bills"), pcol = collection(db, "payments");
let BILL_DAYS = 3; // set in More: bills show in Tasks this many days before they are due
let items = [], bills = [], pays = {}, unsubs = null;
const listeners = new Set();
const openState = { over: true, today: true, soon: true, done: false };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fail = () => toast("Could not save. Check your connection.");

function watch(fn) {
  if (!unsubs) {
    const ping = () => listeners.forEach((f) => f());
    unsubs = [
      onSnapshot(col, (snap) => { items = snap.docs.map((d) => ({ id: d.id, ...d.data() })); ping(); }, () => toast("Could not load tasks. Check your connection.")),
      onSnapshot(bcol, (snap) => { bills = snap.docs.map((d) => ({ id: d.id, ...d.data() })); ping(); }, () => {}),
      onSnapshot(pcol, (snap) => { pays = {}; snap.docs.forEach((d) => { pays[d.id] = d.data(); }); ping(); }, () => {}),
      onSnapshot(doc(db, "settings", "app"), (snap) => { BILL_DAYS = (snap.exists() && snap.data().lead) || 3; ping(); }, () => {})
    ];
  }
  listeners.add(fn); fn();
  return () => listeners.delete(fn);
}

/* ---- bills shown as tasks (amounts and details are edited in Bills only) ---- */
const pad2 = (n) => String(n).padStart(2, "0");
const addM = (ym, n) => { const [y, m] = ym.split("-").map(Number), d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`; };
const monthsBetween = (a, b) => { const [y1, m1] = a.split("-").map(Number), [y2, m2] = b.split("-").map(Number); return (y2 - y1) * 12 + (m2 - m1); };
const dim = (M) => { const [y, m] = M.split("-").map(Number); return new Date(y, m, 0).getDate(); };
const dueISO = (b, M) => `${M}-${pad2(Math.min(b.day || 1, dim(M)))}`;
const money = (n) => "RM " + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
function activeIn(b, M) {
  if (M < b.start) return false;
  if (b.end && M > b.end) return false;
  if (b.stoppedFrom && M >= b.stoppedFrom) return false;
  if (b.repeat === "once") return M === b.start;
  if (b.repeat === "yearly") return monthsBetween(b.start, M) % 12 === 0;
  return true;
}
function amountIn(b, M) {
  const h = (b.amounts || []).slice().sort((p, q) => (p.from < q.from ? -1 : 1));
  let a = h.length ? h[0].amount : 0;
  h.forEach((x) => { if (x.from <= M) a = x.amount; });
  return a;
}
function billTasks() {
  const td = today(), cur = td.slice(0, 7), cut = Date.now() - 14 * 864e5, out = [];
  bills.forEach((b) => {
    [addM(cur, -1), cur, addM(cur, 1)].forEach((M) => {
      if (!activeIn(b, M)) return;
      const due = dueISO(b, M), p = pays[b.id + "_" + M];
      const base = { id: "bill|" + b.id + "|" + M, isBill: true, billId: b.id, ym: M, t: b.name, due, who: b.owner, amount: p && p.amount != null ? p.amount : amountIn(b, M) };
      if (p) { if (ms(p.paidAt) >= cut) out.push({ ...base, done: true, doneBy: p.paidBy, doneAt: p.paidAt }); }
      else if (td >= addDays(due, -BILL_DAYS)) out.push({ ...base, done: false });
    });
  });
  return out;
}
const all = () => items.concat(billTasks());

const ms = (t) => (t && t.toMillis ? t.toMillis() : Date.now());
function sectionOf(t, td) { if (t.done) return "done"; if (!t.due || t.due === td) return "today"; return t.due < td ? "over" : "soon"; }
function nextDue(from, rep) { return rep === "daily" ? addDays(from, 1) : rep === "weekly" ? addDays(from, 7) : addMonths(from, 1); }

const WAVE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12V6.5a1.6 1.6 0 013.2 0V11M11.2 11V5a1.6 1.6 0 013.2 0v6M14.4 11V7a1.6 1.6 0 013.2 0v6.5a6.5 6.5 0 01-6.5 6.5h-.6a5.6 5.6 0 01-4.8-2.7l-2.1-3.6a1.6 1.6 0 012.6-1.8L8 13.5"/></svg>';
function rowHtml(t, td) {
  const done = !!t.done, rep = t.rep && t.rep !== "once";
  const who = PEOPLE[t.who] ? PEOPLE[t.who].name : "";
  const due = t.due ? (t.due === td ? "Today" : dayLabel(t.due)) : "";
  const by = done && PEOPLE[t.doneBy] ? "Done by " + PEOPLE[t.doneBy].name : "";
  const bill = t.isBill ? "Bill · " + money(t.amount) : "";
  return `<div class="swc" data-id="${esc(t.id)}"><div class="row ${done ? "done-t" : ""}"><button class="chk ${rep ? "rep" : ""} ${done ? "done" : ""}" data-tick aria-label="${done ? "Mark as not done" : "Mark as done"}">${icon("tick")}</button><div class="t"><b>${esc(t.t)}</b>${meta(who, due, bill, rep ? cap(t.rep) : "", by.replace("Done by", t.isBill ? "Paid by" : "Done by"))}${t.note ? `<div class="meta note">${esc(t.note)}</div>` : ""}</div>${t.isBill ? '<button class="pill" style="padding:5px 12px;font-size:12px" data-gobill>Bills ›</button>' : done ? "" : `<button class="ico" data-nudge aria-label="Nudge">${WAVE}</button>`}</div></div>`;
}

function groups() {
  const td = today(), cut = Date.now() - 14 * 864e5;
  const by = { over: [], today: [], soon: [], done: [] };
  all().forEach((t) => { const s = sectionOf(t, td); if (s === "done" && ms(t.doneAt) < cut) return; by[s].push(t); });
  by.over.sort((a, b) => (a.due < b.due ? -1 : 1));
  by.soon.sort((a, b) => (a.due < b.due ? -1 : 1));
  by.today.sort((a, b) => ms(a.createdAt) - ms(b.createdAt));
  by.done.sort((a, b) => ms(b.doneAt) - ms(a.doneAt));
  return { td, by };
}

function draw(el) {
  const { td, by } = groups();
  const defs = [["over", "Overdue"], ["today", "Today"], ["soon", "Coming up"], ["done", "Done"]];
  const html = defs.filter(([k]) => by[k].length).map(([k, l]) => `<details class="card grp" data-g="${k}" ${openState[k] ? "open" : ""}><summary><span>${l}</span><span class="meta">${by[k].length} <span class="chev">${icon("chev")}</span></span></summary>${by[k].map((t) => rowHtml(t, td)).join("")}</details>`).join("");
  el.innerHTML = html || '<div class="card"><p class="muted">No tasks yet. Tap the + button to add one.</p></div>';
}

function bind(root) {
  if (root.dataset.bound) return; root.dataset.bound = "1";
  root.addEventListener("click", (e) => {
    if (e.target.closest("[data-gobill]")) { window.dispatchEvent(new CustomEvent("nav", { detail: { tab: "bills", seg: "Bills" } })); return; }
    const nb = e.target.closest("[data-nudge]");
    if (nb) { const r = nb.closest(".swc"), t = r && items.find((x) => x.id === r.dataset.id); if (t) addDoc(collection(db, "nudges"), { taskId: t.id, task: t.t, from: myKey(), to: myKey() === "akmal" ? "mawa" : "akmal", at: serverTimestamp() }).then(() => toast("Nudge sent")).catch(fail); return; }
    const b = e.target.closest("[data-tick]"); if (!b) return; const r = b.closest(".swc"); if (r) tick(r.dataset.id);
  });
  root.addEventListener("toggle", (e) => { const g = e.target.dataset && e.target.dataset.g; if (g) openState[g] = e.target.open; }, true);
  gestures(root, { del: remove, edit: (id) => { if (id.startsWith("bill|")) { toast("Edit amount and details in Bills"); return; } const t = items.find((x) => x.id === id); if (t) form(t); } });
}

async function tickBill(t) {
  const ref = doc(db, "payments", t.billId + "_" + t.ym);
  if (!t.done) setDoc(ref, { billId: t.billId, month: t.ym, amount: t.amount, paidAt: serverTimestamp(), paidBy: myKey() }).then(() => toast("Bill marked as paid")).catch(fail);
  else if (await confirmBox({ title: "Undo paid?", msg: `“${t.t}” will go back to unpaid.`, ok: "Yes, undo", cancel: "Keep paid" })) deleteDoc(ref).catch(fail);
}

function tick(id) {
  if (id.startsWith("bill|")) { const b = all().find((x) => x.id === id); if (b) tickBill(b); return; }
  const t = items.find((x) => x.id === id); if (!t) return;
  const ref = doc(db, "tasks", id);
  if (!t.done) {
    updateDoc(ref, { done: true, doneBy: myKey(), doneAt: serverTimestamp() }).catch(fail);
    if (t.rep && t.rep !== "once") {
      addDoc(col, { t: t.t, note: t.note || "", who: t.who, due: nextDue(t.due || today(), t.rep), rep: t.rep, done: false, createdBy: myKey(), createdAt: serverTimestamp() }).catch(fail);
      toast("Done. The next one is added.");
    }
  } else updateDoc(ref, { done: false, doneBy: null, doneAt: null }).catch(fail);
}

async function remove(id) {
  if (id.startsWith("bill|")) { toast("Bills are removed or stopped in Bills"); return; }
  const t = items.find((x) => x.id === id); if (!t) return;
  if (await confirmBox({ title: "Remove this task?", msg: `“${t.t}” will be removed for both of you.` })) deleteDoc(doc(db, "tasks", id)).then(() => toast("Removed")).catch(fail);
}

function form(t) {
  const e = t || {};
  openSheet(`<h3>${t ? "Edit task" : "New task"}</h3>
  ${field("Task", `<input class="in" id="f_t" maxlength="120" value="${esc(e.t || "")}">`)}
  ${field("Note (optional)", `<textarea class="in ta" id="f_n" maxlength="300">${esc(e.note || "")}</textarea>`)}
  ${field("Assign to", chips("f_who", [["akmal", "Akmal"], ["mawa", "Mawa"]], e.who || myKey()))}
  ${field("Due date", `<input class="in" id="f_d" type="date" value="${esc(e.due || "")}">`)}
  ${field("Repeat", chips("f_rep", [["once", "Once"], ["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"]], e.rep || "once"))}
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="f_save">Save</button></div>`);
  $("f_save").onclick = () => {
    const title = $("f_t").value.trim();
    if (!title) { toast("Add a task first"); return; }
    const data = { t: title, note: $("f_n").value.trim(), who: chipValue("f_who"), due: $("f_d").value, rep: chipValue("f_rep") };
    closeSheet();
    if (t) updateDoc(doc(db, "tasks", t.id), data).then(() => toast("Task updated")).catch(fail);
    else addDoc(col, { ...data, done: false, createdBy: myKey(), createdAt: serverTimestamp() }).then(() => toast("Task saved")).catch(fail);
  };
}

function mountToday(el) {
  bind(el);
  return watch(() => {
    const { td, by } = groups();
    const list = [...by.over, ...by.today];
    el.innerHTML = list.map((t) => rowHtml(t, td)).join("") || '<p class="muted">Nothing for today.</p>';
  });
}

export default {
  mountToday,
  fab: { label: "New task", run: () => form() },
  render(view) {
    view.innerHTML = '<h1>Tasks</h1><div id="tl"></div><div class="hint">Swipe left to remove · Double tap to edit</div>';
    const el = $("tl"); bind(el);
    return watch(() => draw(el));
  }
};
