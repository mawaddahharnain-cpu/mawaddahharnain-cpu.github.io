import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, PEOPLE, myKey, esc, meta, icon, today, addDays, addMonths, dayLabel, openSheet, closeSheet, confirmBox, toast, gestures, field, chips, chipValue, $ } from "./core.js";

const col = collection(db, "tasks");
let items = [], unsub = null;
const listeners = new Set();
const openState = { over: true, today: true, soon: true, done: false };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fail = () => toast("Could not save. Check your connection.");

function watch(fn) {
  if (!unsub) unsub = onSnapshot(col, (snap) => { items = snap.docs.map((d) => ({ id: d.id, ...d.data() })); listeners.forEach((f) => f()); }, () => toast("Could not load tasks. Check your connection."));
  listeners.add(fn); fn();
  return () => listeners.delete(fn);
}

const ms = (t) => (t && t.toMillis ? t.toMillis() : Date.now());
function sectionOf(t, td) { if (t.done) return "done"; if (!t.due || t.due === td) return "today"; return t.due < td ? "over" : "soon"; }
function nextDue(from, rep) { return rep === "daily" ? addDays(from, 1) : rep === "weekly" ? addDays(from, 7) : addMonths(from, 1); }

function rowHtml(t, td) {
  const done = !!t.done, rep = t.rep && t.rep !== "once";
  const who = PEOPLE[t.who] ? PEOPLE[t.who].name : "";
  const due = t.due ? (t.due === td ? "Today" : dayLabel(t.due)) : "";
  const by = done && PEOPLE[t.doneBy] ? "Done by " + PEOPLE[t.doneBy].name : "";
  return `<div class="swc" data-id="${esc(t.id)}"><div class="row ${done ? "done-t" : ""}"><button class="chk ${rep ? "rep" : ""} ${done ? "done" : ""}" data-tick aria-label="${done ? "Mark as not done" : "Mark as done"}">${icon("tick")}</button><div class="t"><b>${esc(t.t)}</b>${meta(who, due, rep ? cap(t.rep) : "", by)}${t.note ? `<div class="meta note">${esc(t.note)}</div>` : ""}</div></div></div>`;
}

function groups() {
  const td = today(), cut = Date.now() - 14 * 864e5;
  const by = { over: [], today: [], soon: [], done: [] };
  items.forEach((t) => { const s = sectionOf(t, td); if (s === "done" && ms(t.doneAt) < cut) return; by[s].push(t); });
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
  root.addEventListener("click", (e) => { const b = e.target.closest("[data-tick]"); if (!b) return; const r = b.closest(".swc"); if (r) tick(r.dataset.id); });
  root.addEventListener("toggle", (e) => { const g = e.target.dataset && e.target.dataset.g; if (g) openState[g] = e.target.open; }, true);
  gestures(root, { del: remove, edit: (id) => { const t = items.find((x) => x.id === id); if (t) form(t); } });
}

function tick(id) {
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
  const t = items.find((x) => x.id === id); if (!t) return;
  if (await confirmBox({ title: "Remove this task?", msg: `“${t.t}” will be removed for both of you.` })) deleteDoc(doc(db, "tasks", id)).then(() => toast("Removed")).catch(fail);
}

function form(t) {
  const e = t || {};
  openSheet(`<h3>${t ? "Edit task" : "New task"}</h3>
  ${field("Task", `<input class="in" id="f_t" maxlength="120" placeholder="What needs doing?" value="${esc(e.t || "")}">`)}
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
