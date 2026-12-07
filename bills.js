import { collection, addDoc, updateDoc, setDoc, deleteDoc, doc, onSnapshot, serverTimestamp, increment } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, myKey, esc, meta, icon, today, openSheet, closeSheet, confirmBox, toast, gestures, field, chips, chipValue, $ } from "./core.js";

const bcol = collection(db, "bills"), pcol = collection(db, "payments"), scol = collection(db, "spending"), gcol = collection(db, "savings");
let lead = 3, bills = [], pays = {}, spend = [], goals = [], seg = "Bills", month = today().slice(0, 7);
const fail = () => toast("Could not save. Check your connection.");
const MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n) => String(n).padStart(2, "0");
const curYM = () => today().slice(0, 7);
const addM = (ym, n) => { const [y, m] = ym.split("-").map(Number), d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const monthsBetween = (a, b) => { const [y1, m1] = a.split("-").map(Number), [y2, m2] = b.split("-").map(Number); return (y2 - y1) * 12 + (m2 - m1); };
const monthName = (M) => { const [y, m] = M.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleString("en", { month: "long" }) + " " + y; };
const dim = (M) => { const [y, m] = M.split("-").map(Number); return new Date(y, m, 0).getDate(); };
const dueISO = (b, M) => `${M}-${pad(Math.min(b.day || 1, dim(M)))}`;
const dueLabel = (iso) => `${Number(iso.slice(8))} ${MN[Number(iso.slice(5, 7)) - 1]}`;
const money = (n) => "RM " + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
const OC = { akmal: "var(--hb)", mawa: "var(--ac)", both: "var(--bo)" };
const OW = { akmal: "Akmal’s", mawa: "Mawa’s", both: "Shared" };
const OWN = { akmal: "Akmal", mawa: "Mawa", both: "Both" };
const REP = { monthly: "Monthly", yearly: "Yearly", once: "Once" };
const CATS = [["Food", "#e0608f"], ["Household", "#6b7bea"], ["Bills", "#f7b2e6"], ["Transport", "#cdb8ff"]];
const CASH = '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5C10 8.5 14 8.3 14.5 10s-5 2.3-5 4 4.5 1.7 5-.2"/>';
const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

const IC = {
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  car: '<path d="M4 15l1.5-5A2 2 0 017.4 8.5h9.2a2 2 0 011.9 1.5L20 15v4h-3v-2H7v2H4z"/><circle cx="8" cy="13" r="1"/><circle cx="16" cy="13" r="1"/>',
  wifi: '<path d="M2 9a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0"/><circle cx="12" cy="19" r=".8"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
  loan: '<rect x="2" y="6" width="20" height="13" rx="3"/><path d="M2 11h20"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  food: '<path d="M7 3v7M10 3v7M7 10a1.5 1.5 0 003 0M8.5 10v11M17 3c-2 2-3 5-3 8h3v10"/>',
  cart: '<path d="M3 4h2l2.5 11h10L20 7H6.5"/><circle cx="9" cy="19" r="1"/><circle cx="17" cy="19" r="1"/>',
  plane: '<path d="M21 3L3 11l6 2 2 6z"/><path d="M9 13L21 3"/>',
  gift: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 13h18M12 8c-3-5-7-2-4 0M12 8c3-5 7-2 4 0"/>'
};
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC.star}</svg>`;
const ICONS = [["home", "Home"], ["car", "Car"], ["wifi", "Internet"], ["shield", "Insurance"], ["bolt", "Electric"], ["phone", "Phone"], ["loan", "Loan"], ["star", "Other"]];
const GICONS = [["plane", "Travel"], ["home", "House"], ["car", "Car"], ["gift", "Gift"], ["shield", "Safety"], ["star", "Other"]];

if (!document.getElementById("bills-css2")) {
  const s2 = document.createElement("style"); s2.id = "bills-css2";
  s2.textContent = `.donut{display:flex;align-items:center;gap:16px}.donut>svg{width:120px;height:120px;flex:none;transform:rotate(-90deg);stroke-width:6}
.lg{font-size:13px;color:var(--mu)}.lg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-inline-end:6px}
.add{display:inline-flex;align-items:center;gap:4px;border:0;background:var(--tint);color:var(--ac);border-radius:999px;padding:8px;font:700 13px 'DM Sans',sans-serif;flex:none;width:34px;height:34px;justify-content:center}.add svg{width:18px;height:18px;stroke-width:2.2}.bar.po i{background:#6b7bea}.pnum{flex:none;width:22px;height:22px;border-radius:50%;background:var(--hl);color:var(--mu);font-size:12px;font-weight:700;display:inline-grid;place-items:center;margin-right:8px}.pnum.n1{background:var(--ac);color:#fff}
.swc .ch{gap:8px}`;
  document.head.appendChild(s2);
}
if (!document.getElementById("bills-css")) {
  const s = document.createElement("style"); s.id = "bills-css";
  s.textContent = `:root{--bo:#8a63d2}:root[data-theme=dark]{--bo:#b69cff}
.pill.ok{background:var(--ok);border-color:var(--ok);color:#fff;font-weight:700}.pill:disabled{opacity:.35}
.ch{display:flex;justify-content:space-between;align-items:center}.mnav{padding:10px 12px}.mnav .pill{padding:7px 18px}
.seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;border-radius:999px;background:var(--card);border:1px solid var(--cb);margin-bottom:14px;box-shadow:var(--sh)}
.seg button{border:0;border-radius:999px;padding:10px 0;background:none;color:var(--mu);font:500 14px 'DM Sans',sans-serif}.seg button.on{background:var(--nv);color:#fff;font-weight:700}
.gh{display:flex;justify-content:space-between;align-items:center;margin-bottom:2px}.gh b{font-size:15px}
.sr{border-bottom:1px solid var(--hl)}.sr:last-child{border:0}
.bar{height:9px;border-radius:9px;background:var(--hl);overflow:hidden;margin:8px 0 4px}.bar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#ff9ec3,var(--nv))}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
select.in{padding-right:38px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;background-size:18px}
.igrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.ig{border:1px solid var(--hl);background:var(--card);color:var(--mu);border-radius:16px;padding:8px 0;display:flex;flex-direction:column;align-items:center;gap:2px;font:500 11px 'DM Sans',sans-serif}.ig.on{border-color:var(--ac);background:var(--tint);color:var(--ac);font-weight:700}
.btn.sm{padding:10px 12px;font-size:14px}.bigmoney{font:600 38px/1 Fraunces,serif;margin:6px 0}
.amt{font-weight:700;white-space:nowrap}.catr{margin:10px 0 0}.catr .gh{margin:0}.catr .bar{margin:5px 0 0}.gbar{padding:0 2px 12px 56px}.gbar .bar{margin:0}`;
  document.head.appendChild(s);
}

/* ---- which bills count in which month ---- */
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
const payOf = (b, M) => pays[b.id + "_" + M];
function rowsFor(M) { return bills.filter((b) => activeIn(b, M)).map((b) => { const p = payOf(b, M); return { b, paid: !!p, amt: p && p.amount != null ? p.amount : amountIn(b, M) }; }); }

/* ---- drawing: bills ---- */
function rowHtml(r, M, cur) {
  const { b } = r, d = dueISO(b, M);
  const right = cur ? (r.paid ? '<button class="pill ok" data-act="undo">Paid ✓</button>' : '<button class="pill on" data-act="pay">Pay</button>') : `<span class="pill ${r.paid ? "ok" : ""}">${r.paid ? "Paid" : "Unpaid"}</span>`;
  return `<div class="${cur ? "swc" : "sr"}" data-id="${esc(b.id)}"><div class="row"><div class="ico" style="color:${OC[b.owner] || OC.both}">${svg(b.icon)}</div><div class="t"><b>${esc(b.name)}</b>${meta(money(r.amt), "Due " + dueLabel(d), REP[b.repeat] || "Monthly")}</div>${right}</div></div>`;
}

function navHtml(cur) {
  return `<div class="card mnav" data-nav><div class="ch"><button class="pill" data-m="-1" aria-label="Earlier month">‹</button><b>${esc(monthName(month))}</b><button class="pill" data-m="1" ${cur ? "disabled" : ""} aria-label="Later month">›</button></div></div>`;
}

function groupsHtml(rows, M, cur) {
  return ["both", "akmal", "mawa"].map((o) => {
    const g = rows.filter((r) => (r.b.owner || "both") === o); if (!g.length) return "";
    const left = g.filter((r) => !r.paid).reduce((s, r) => s + r.amt, 0);
    const note = cur ? (left ? money(left) + " to pay" : "All paid") : "";
    return `<div class="card"><div class="gh"><b>${OW[o]}</b><span class="meta">${note}</span></div>${g.map((r) => rowHtml(r, M, cur)).join("")}</div>`;
  }).join("");
}

function billsHtml() {
  const cur = month === curYM(), rows = rowsFor(month);
  let h = navHtml(cur);
  if (!bills.length) return h + '<div class="card"><p class="muted">No commitments yet. Tap the + button to add your first bill.</p></div>';
  if (cur) {
    const left = rows.filter((r) => !r.paid);
    h += `<div class="card"><div class="meta">To pay this month</div><div class="bigmoney">${money(left.reduce((s, r) => s + r.amt, 0))}</div>${meta(left.length + " bills left")}</div>`;
    h += groupsHtml(rows, month, true) || '<div class="card"><p class="muted">No bills are due this month.</p></div>';
    h += `<div class="hint">Tap a bill for history · Swipe left to stop · Double tap to edit</div><div class="hint" style="padding-top:2px">Unpaid bills show up in Tasks ${lead} days before they are due</div>`;
    const stopped = bills.filter((b) => b.stoppedFrom && b.stoppedFrom <= curYM());
    if (stopped.length) h += `<details class="card grp" style="margin-top:10px"><summary><span>Stopped bills</span><span class="meta">${stopped.length} <span class="chev">${icon("chev")}</span></span></summary>${stopped.map((b) => `<div class="row"><div class="ico" style="color:${OC[b.owner] || OC.both}">${svg(b.icon)}</div><div class="t"><b>${esc(b.name)}</b>${meta(OW[b.owner] || "", "Stopped")}</div><button class="pill" data-restore="${esc(b.id)}">Restore</button></div>`).join("")}</details>`;
  } else {
    if (!rows.length) return h + '<div class="card"><p class="muted">No records for this month.</p></div><div class="hint">Past month, view only</div>';
    const paid = rows.filter((r) => r.paid), pa = paid.reduce((s, r) => s + r.amt, 0), tot = rows.reduce((s, r) => s + r.amt, 0);
    h += `<div class="card"><div class="meta">Paid this month</div><div class="bigmoney">${money(pa)}</div><div class="bar"><i style="width:${tot ? (pa / tot) * 100 : 0}%"></i></div>${meta(paid.length + " of " + rows.length + " bills paid", tot - pa > 0 ? money(tot - pa) + " unpaid" : "All paid")}</div>`;
    h += groupsHtml(rows, month, false) + '<div class="hint">Past month, view only</div>';
  }
  return h;
}

/* ---- drawing: spending ---- */
function spendingHtml() {
  const cur = month === curYM();
  const rows = spend.filter((s) => (s.date || "").slice(0, 7) === month).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  let h = navHtml(cur);
  if (!rows.length) return h + `<div class="card"><p class="muted">${cur ? "No spending logged yet this month. Tap the + button to add one." : "No spending recorded for this month."}</p></div>${cur ? "" : '<div class="hint">Past month, view only</div>'}`;
  const total = rows.reduce((s, r) => s + Number(r.amount || 0), 0);
  const sums = CATS.map(([c]) => rows.filter((r) => r.category === c).reduce((s, r) => s + Number(r.amount || 0), 0));
  const by = (n) => rows.filter((r) => r.paidBy === n).reduce((s, r) => s + Number(r.amount || 0), 0);
  let off = 0;
  const arcs = CATS.map((c, i) => { const pc = total ? (sums[i] / total) * 100 : 0, a = `<circle cx="21" cy="21" r="15.9" fill="none" stroke="${c[1]}" stroke-width="6" stroke-dasharray="${pc} ${100 - pc}" stroke-dashoffset="${-off}"/>`; off += pc; return a; }).join("");
  h += `<div class="card donut"><svg viewBox="0 0 42 42" aria-hidden="true">${arcs}</svg><div><b style="font:600 24px Fraunces,serif">${money(total)}</b>${meta("Akmal " + money(by("akmal")), "Mawa " + money(by("mawa")))}${CATS.map((c, i) => `<div class="lg"><i style="background:${c[1]}"></i>${esc(c[0])} ${total ? Math.round((sums[i] / total) * 100) : 0}%</div>`).join("")}</div></div>`;
  h += `<div class="card">${rows.map((r) => `<div class="swc" data-id="${esc(r.id)}"><div class="row"><div class="ico"><svg viewBox="0 0 24 24" aria-hidden="true">${CASH}</svg></div><div class="t"><b>${esc(r.name || r.category)}</b>${meta(r.category, "Paid by " + (OWN[r.paidBy] || ""), r.detail)}</div><b class="amt">${money(r.amount)}</b></div></div>`).join("")}</div>`;
  h += `<div class="hint">${cur ? "Swipe left to delete · Double tap to edit" : "Past month, view only"}</div>`;
  return h;
}

/* ---- drawing: savings ---- */
function savingsHtml() {
  if (!goals.length) return '<div class="card"><p class="muted">No savings goals yet. Tap the + button to start one.</p></div>';
  const AB = `<button class="add" data-add aria-label="Add money">${PLUS}</button>`;
  const byName = (a, b) => (a.name || "").localeCompare(b.name || "");
  const byAdded = (a, b) => (a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 1e15) - (b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 1e15);
  const row = (g) => {
    const sv = Number(g.saved || 0), tg = Number(g.target || 0), done = tg > 0 && sv >= tg, pc = tg ? Math.min(100, (sv / tg) * 100) : 0;
    const when = g.tdate ? MN[Number(g.tdate.slice(5, 7)) - 1] + " " + g.tdate.slice(0, 4) : "";
    return `<div class="swc" data-id="${esc(g.id)}"><div style="padding:10px 0"><div class="ch"><b>${esc(g.name)}${done ? ' <span class="pill ok" style="padding:2px 9px;font-size:12px">Goal reached!</span>' : ""}</b>${AB}</div><div class="bar"><i style="width:${pc}%"></i></div>${meta(money(sv) + " saved", "Goal " + money(tg), when)}</div></div>`;
  };
  let n = 0;
  const prow = (g) => {
    const sv = Number(g.saved || 0), tg = Number(g.target || 0), done = tg > 0 && sv >= tg, pc = tg ? Math.min(100, (sv / tg) * 100) : 0;
    const num = done ? "" : `<span class="pnum ${n === 0 ? "n1" : ""}">${++n}</span>`;
    return `<div class="swc" data-id="${esc(g.id)}"><div style="padding:10px 0"><div class="ch"><b style="display:flex;align-items:center">${num}${esc(g.name)}${done ? ' <span class="pill ok" style="padding:2px 9px;font-size:12px;margin-left:8px">Paid off</span>' : ""}</b>${AB}</div><div class="bar po"><i style="width:${pc}%"></i></div>${meta("Paid " + money(sv) + " of " + money(tg), done ? "" : money(Math.max(0, tg - sv)) + " left", "No date yet")}</div></div>`;
  };
  const sv = goals.filter((x) => x.kind !== "p").sort(byName), po = goals.filter((x) => x.kind === "p").sort(byAdded);
  const open = po.filter((g) => !(Number(g.target) > 0 && Number(g.saved || 0) >= Number(g.target))), fin = po.filter((g) => !open.includes(g));
  return (sv.length ? `<h2>Saving up</h2><div class="card">${sv.map(row).join("")}</div>` : "") + (po.length ? `<h2>To pay off</h2><div class="card">${open.concat(fin).map(prow).join("")}</div>` : "") + '<div class="hint">Swipe left to remove · Double tap to edit</div>';
}

function draw(root) {
  root.innerHTML = `<h1>${esc(seg)}</h1><div class="seg">${["Bills", "Spending", "Savings"].map((s) => `<button data-seg="${s}" class="${s === seg ? "on" : ""}">${s}</button>`).join("")}</div>` +
    (seg === "Bills" ? billsHtml() : seg === "Spending" ? spendingHtml() : savingsHtml());
  syncFab();
}
const fabRun = () => (seg === "Bills" ? billForm() : seg === "Spending" ? spendForm() : goalForm());
function syncFab() {
  const w = $("fabwrap"), hide = seg === "Spending" && month !== curYM();
  w.innerHTML = hide ? "" : `<button class="btn fab" aria-label="${seg === "Bills" ? "New commitment" : seg === "Spending" ? "Log spending" : "New goal"}">${icon("plus")}</button>`;
  if (!hide) w.firstChild.onclick = fabRun;
  $("app").classList.toggle("has-fab", !hide);
}

/* ---- actions: bills ---- */
const find = (id) => bills.find((b) => b.id === id);
function pay(id) {
  const b = find(id); if (!b) return;
  setDoc(doc(db, "payments", id + "_" + month), { billId: id, month, amount: amountIn(b, month), paidAt: serverTimestamp(), paidBy: myKey() }).then(() => toast("Marked as paid")).catch(fail);
}
async function undo(id) {
  const b = find(id); if (!b) return;
  if (await confirmBox({ title: "Undo paid?", msg: `“${b.name}” will go back to unpaid.`, ok: "Yes, undo", cancel: "Keep paid" })) deleteDoc(doc(db, "payments", id + "_" + month)).catch(fail);
}
async function stop(id) {
  const b = find(id); if (!b || month !== curYM()) return;
  const from = payOf(b, month) ? addM(month, 1) : month;
  if (await confirmBox({ title: "Stop this bill?", msg: `“${b.name}” will no longer be due from ${monthName(from)}. Past payments stay in your history.`, ok: "Yes, stop it" })) updateDoc(doc(db, "bills", id), { stoppedFrom: from }).then(() => toast("Bill stopped")).catch(fail);
}
function restore(id) { updateDoc(doc(db, "bills", id), { stoppedFrom: "" }).then(() => toast("Bill restored")).catch(fail); }

function history(id) {
  const b = find(id); if (!b) return;
  const ms = []; for (let m = curYM(); m >= b.start && ms.length < 24; m = addM(m, -1)) if (activeIn(b, m) || payOf(b, m)) ms.push(m);
  openSheet(`<h3>${esc(b.name)}</h3><div class="meta">${esc(OW[b.owner] || "")} · ${money(amountIn(b, curYM()))} a month${b.stoppedFrom ? " · Stopped" : ""}</div>
  <div style="margin:8px 0 12px">${ms.map((m) => { const p = payOf(b, m); return `<div class="row"><div class="t"><b>${esc(monthName(m))}</b>${meta(money(p && p.amount != null ? p.amount : amountIn(b, m)))}</div><span class="pill ${p ? "ok" : ""}">${p ? "Paid" : "Unpaid"}</span></div>`; }).join("") || '<p class="muted">No months yet.</p>'}</div>
  <div class="acts" style="justify-content:space-between">${b.stoppedFrom ? "<span></span>" : '<button class="btn ghost sm" data-stop>Stop this bill</button>'}<button class="btn" data-edit>Edit bill</button></div>`);
  const sh = $("sheet");
  const s = sh.querySelector("[data-stop]"); if (s) s.onclick = () => { closeSheet(); stop(id); };
  sh.querySelector("[data-edit]").onclick = () => { closeSheet(); billForm(find(id)); };
}

function billForm(b) {
  const e = b || {}, edit = !!b, paidNow = edit && !!payOf(b, curYM());
  const dayOpts = Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${e.day === i + 1 ? "selected" : ""}>${i + 1}</option>`).join("");
  openSheet(`<h3>${edit ? "Edit bill" : "New commitment"}</h3>
  ${field("Name", `<input class="in" id="b_n" maxlength="60" value="${esc(e.name || "")}">`)}
  <div class="two">${field("Amount (RM)", `<input class="in" id="b_a" type="number" inputmode="decimal" step="0.01" min="0" value="${edit ? amountIn(b, curYM()) : ""}">`)}
  ${edit ? field("Due on day", `<select class="in" id="b_day">${dayOpts}</select>`) : field("First due date", '<input class="in" id="b_d" type="date">')}</div>
  ${edit ? field("New amount starts", chips("b_when", [["this", "This month"], ["next", "Next month"]], paidNow ? "next" : "this")) : ""}
  ${field("Whose is it?", chips("b_o", [["akmal", "Akmal"], ["mawa", "Mawa"], ["both", "Both"]], e.owner || "both"))}
  ${field("Icon", `<div class="igrid" id="b_i">${ICONS.map(([k, l]) => `<button type="button" class="ig ${k === (e.icon || "home") ? "on" : ""}" data-k="${k}">${svg(k)}${l}</button>`).join("")}</div>`)}
  ${edit ? "" : field("Repeat", chips("b_r", [["once", "Once"], ["monthly", "Monthly"], ["yearly", "Yearly"]], "monthly")) + field("Repeat for", '<select class="in" id="b_e"><option value="0">No end</option><option value="3">3 months</option><option value="6">6 months</option><option value="12">12 months</option><option value="24">24 months</option></select>')}
  ${field("Note (optional)", `<textarea class="in ta" id="b_note" maxlength="300">${esc(e.note || "")}</textarea>`)}
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="b_save">Save</button></div>`);
  $("b_i").onclick = (ev) => { const k = ev.target.closest(".ig"); if (!k) return; [...$("b_i").children].forEach((x) => x.classList.remove("on")); k.classList.add("on"); };
  $("b_save").onclick = () => {
    const name = $("b_n").value.trim(), amount = parseFloat($("b_a").value);
    if (!name) { toast("Add a name first"); return; }
    if (!(amount > 0) || amount > 1e7) { toast("Add the amount"); return; }
    const icn = ($("b_i").querySelector(".on") || {}).dataset ? $("b_i").querySelector(".on").dataset.k : "star";
    const base = { name, owner: chipValue("b_o"), icon: icn, note: $("b_note").value.trim() };
    if (edit) {
      const cur = curYM(), old = amountIn(b, cur), data = { ...base, day: parseInt($("b_day").value, 10) };
      if (amount !== old) {
        const eff = payOf(b, cur) || chipValue("b_when") === "next" ? addM(cur, 1) : cur;
        const hist = (b.amounts || []).filter((x) => x.from !== eff);
        if (eff > cur && !hist.some((x) => x.from <= cur)) hist.push({ from: b.start, amount: old });
        hist.push({ from: eff, amount }); hist.sort((p, q) => (p.from < q.from ? -1 : 1));
        data.amounts = hist;
      }
      closeSheet(); updateDoc(doc(db, "bills", b.id), data).then(() => toast("Bill updated")).catch(fail);
    } else {
      const first = $("b_d").value; if (!first) { toast("Pick the first due date"); return; }
      const start = first.slice(0, 7), n = parseInt($("b_e").value, 10);
      closeSheet();
      addDoc(bcol, { ...base, repeat: chipValue("b_r"), start, day: parseInt(first.slice(8), 10), end: n ? addM(start, n - 1) : "", stoppedFrom: "", amounts: [{ from: start, amount }], createdBy: myKey(), createdAt: serverTimestamp() }).then(() => toast("Commitment saved")).catch(fail);
    }
  };
}

/* ---- actions: spending ---- */
function spendForm(s) {
  const e = s || {}, edit = !!s;
  openSheet(`<h3>${edit ? "Edit spending" : "Log spending"}</h3>
  ${field("Amount (RM)", `<input class="in" id="s_a" type="number" inputmode="decimal" step="0.01" min="0" value="${e.amount != null ? e.amount : ""}">`)}
  ${field("Category", chips("s_c", CATS.map(([c]) => [c, c]), e.category || "Food"))}
  ${field("Spending name", `<input class="in" id="s_n" maxlength="60" value="${esc(e.name || "")}">`)}
  ${field("Detail (optional)", `<input class="in" id="s_t" maxlength="120" value="${esc(e.detail || "")}">`)}
  ${field("Paid by", chips("s_p", [["akmal", "Akmal"], ["mawa", "Mawa"]], e.paidBy || myKey()))}
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="s_save">Save</button></div>`);
  $("s_save").onclick = () => {
    const amount = parseFloat($("s_a").value), category = chipValue("s_c"), name = $("s_n").value.trim() || category;
    if (!(amount > 0) || amount > 1e7) { toast("Add the amount"); return; }
    const data = { name, amount, category, paidBy: chipValue("s_p"), detail: $("s_t").value.trim() };
    closeSheet();
    if (edit) updateDoc(doc(db, "spending", s.id), data).then(() => toast("Spending updated")).catch(fail);
    else addDoc(scol, { ...data, date: today(), createdBy: myKey(), createdAt: serverTimestamp() }).then(() => toast("Saved")).catch(fail);
  };
}
async function delSpend(id) {
  const s = spend.find((x) => x.id === id); if (!s) return;
  if (await confirmBox({ title: "Delete this spending?", msg: `“${s.name || s.category}” (${money(s.amount)}) will be removed.` })) deleteDoc(doc(db, "spending", id)).then(() => toast("Deleted")).catch(fail);
}

/* ---- actions: savings ---- */
function goalForm(g) {
  const e = g || {}, edit = !!g;
  openSheet(`<h3>${edit ? "Edit goal" : "New goal"}</h3>
  ${field("Type", chips("g_k", [["g", "Save up"], ["p", "Pay off"]], e.kind === "p" ? "p" : "g"))}
  ${field("Name", `<input class="in" id="g_n" maxlength="60" value="${esc(e.name || "")}">`)}
  <div class="two">${field("Amount (RM)", `<input class="in" id="g_t" type="number" inputmode="decimal" step="0.01" min="0" value="${e.target != null ? e.target : ""}">`)}
  ${field("So far (RM)", `<input class="in" id="g_s" type="number" inputmode="decimal" step="0.01" min="0" value="${e.saved != null ? e.saved : ""}">`)}</div>
  ${field("Date (optional)", `<input class="in" id="g_d" type="date" value="${esc(e.tdate || "")}">`)}
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="g_save">Save</button></div>`);
  $("g_save").onclick = () => {
    const name = $("g_n").value.trim(), target = parseFloat($("g_t").value), saved = parseFloat($("g_s").value) || 0, date = $("g_d").value, pay = chipValue("g_k") === "p";
    if (!name) { toast("Add a name first"); return; }
    if (!(target > 0) || target > 1e9) { toast("Add the amount"); return; }
    if (pay && date) {
      const left = target - saved; if (!(left > 0)) { toast("Already paid off"); return; }
      const start = date.slice(0, 7);
      closeSheet();
      addDoc(bcol, { name, owner: "both", icon: "star", note: "", repeat: "once", start, day: parseInt(date.slice(8), 10), end: "", stoppedFrom: "", amounts: [{ from: start, amount: left }], createdBy: myKey(), createdAt: serverTimestamp() })
        .then(() => (edit ? deleteDoc(doc(db, "savings", g.id)) : null)).then(() => toast("Moved to Bills")).catch(fail);
      return;
    }
    const kind = pay ? "p" : e.kind && e.kind !== "p" ? e.kind : "g";
    const data = { name, target, saved, tdate: pay ? "" : date, kind };
    closeSheet();
    if (edit) updateDoc(doc(db, "savings", g.id), data).then(() => toast("Goal updated")).catch(fail);
    else addDoc(gcol, { ...data, createdBy: myKey(), createdAt: serverTimestamp() }).then(() => toast("Goal added")).catch(fail);
  };
}
function addMoney(id) {
  const g = goals.find((x) => x.id === id); if (!g) return;
  openSheet(`<h3>${g.kind === "p" ? "Add payment" : "Add to savings"}</h3><div class="meta">${esc(g.name)}</div>
  <div style="margin-top:12px">${field("Amount (RM)", '<input class="in" id="m_a" type="number" inputmode="decimal" step="0.01" min="0">')}</div>
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="m_save">Add</button></div>`);
  $("m_save").onclick = () => {
    const a = parseFloat($("m_a").value);
    if (!(a > 0) || a > 1e9) { toast("Add the amount"); return; }
    const reached = Number(g.saved || 0) < Number(g.target) && Number(g.saved || 0) + a >= Number(g.target);
    closeSheet();
    updateDoc(doc(db, "savings", id), { saved: increment(a) }).then(() => toast(reached ? (g.kind === "p" ? "Paid off" : "Goal reached!") : "Money added")).catch(fail);
  };
}
async function delGoal(id) {
  const g = goals.find((x) => x.id === id); if (!g) return;
  if (await confirmBox({ title: "Delete this goal?", msg: `“${g.name}” and its saved amount will be removed.` })) deleteDoc(doc(db, "savings", id)).then(() => toast("Deleted")).catch(fail);
}

/* ---- the tab ---- */
function render(view) {
  view.innerHTML = '<div id="bw"></div>';
  const root = $("bw");
  let tapTimer = null, lastEdit = 0, sx = 0;
  const redraw = () => draw(root);
  const u1 = onSnapshot(bcol, (s) => { bills = s.docs.map((d) => ({ id: d.id, ...d.data() })); redraw(); }, () => toast("Could not load bills. Check your connection."));
  const u2 = onSnapshot(pcol, (s) => { pays = {}; s.docs.forEach((d) => { pays[d.id] = d.data(); }); redraw(); }, () => {});
  const u3 = onSnapshot(scol, (s) => { spend = s.docs.map((d) => ({ id: d.id, ...d.data() })); redraw(); }, () => toast("Could not load spending. Check your connection."));
  const u5 = onSnapshot(doc(db, "settings", "app"), (s) => { lead = (s.exists() && s.data().lead) || 3; redraw(); }, () => {});
  const u4 = onSnapshot(gcol, (s) => { goals = s.docs.map((d) => ({ id: d.id, ...d.data() })); redraw(); }, () => toast("Could not load savings. Check your connection."));
  redraw();
  root.addEventListener("click", (e) => {
    const t = e.target, row = t.closest("[data-id]");
    const sg = t.closest("[data-seg]"); if (sg) { seg = sg.dataset.seg; redraw(); return; }
    const mb = t.closest("[data-m]"); if (mb) { if (!mb.disabled) { month = addM(month, parseInt(mb.dataset.m, 10)); if (month > curYM()) month = curYM(); redraw(); } return; }
    const rs = t.closest("[data-restore]"); if (rs) { restore(rs.dataset.restore); return; }
    if (t.closest("[data-add]") && row) { addMoney(row.dataset.id); return; }
    const act = t.closest("[data-act]"); if (act && row) { if (act.dataset.act === "pay") pay(row.dataset.id); else undo(row.dataset.id); return; }
    if (seg !== "Bills" || !row || t.closest("button")) return;
    if (Date.now() - lastEdit < 500) return;
    clearTimeout(tapTimer); tapTimer = setTimeout(() => history(row.dataset.id), 320);
  });
  root.addEventListener("touchstart", (e) => { if (e.target.closest("[data-nav]")) sx = e.touches[0].clientX; }, { passive: true });
  root.addEventListener("touchend", (e) => {
    if (!e.target.closest("[data-nav]")) return;
    const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) < 50) return;
    month = addM(month, d < 0 ? 1 : -1); if (month > curYM()) month = curYM(); redraw();
  });
  gestures(root, {
    del: (id) => (seg === "Bills" ? stop(id) : seg === "Spending" ? delSpend(id) : delGoal(id)),
    edit: (id) => {
      clearTimeout(tapTimer); lastEdit = Date.now();
      if (seg === "Bills") { const b = find(id); if (b && month === curYM()) billForm(b); }
      else if (seg === "Spending") { const s = spend.find((x) => x.id === id); if (s) spendForm(s); }
      else { const g = goals.find((x) => x.id === id); if (g) goalForm(g); }
    }
  });
  return () => { u1(); u2(); u3(); u4(); u5(); clearTimeout(tapTimer); };
}

function jump(s, d) { if (s) seg = s; month = d && d.month ? d.month : curYM(); }

export default { render, jump, fab: { label: "Add", run: () => fabRun() } };
