import { collection, addDoc, updateDoc, setDoc, deleteDoc, doc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, myKey, esc, meta, icon, today, openSheet, closeSheet, confirmBox, toast, gestures, field, chips, chipValue, $ } from "./core.js";

const bcol = collection(db, "bills"), pcol = collection(db, "payments");
let bills = [], pays = {}, seg = "Bills", month = today().slice(0, 7);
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

const IC = {
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  car: '<path d="M4 15l1.5-5A2 2 0 017.4 8.5h9.2a2 2 0 011.9 1.5L20 15v4h-3v-2H7v2H4z"/><circle cx="8" cy="13" r="1"/><circle cx="16" cy="13" r="1"/>',
  wifi: '<path d="M2 9a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0"/><circle cx="12" cy="19" r=".8"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
  loan: '<rect x="2" y="6" width="20" height="13" rx="3"/><path d="M2 11h20"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'
};
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC.star}</svg>`;
const ICONS = [["home", "Home"], ["car", "Car"], ["wifi", "Internet"], ["shield", "Insurance"], ["bolt", "Electric"], ["phone", "Phone"], ["loan", "Loan"], ["star", "Other"]];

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
.btn.sm{padding:10px 12px;font-size:14px}.bigmoney{font:600 38px/1 Fraunces,serif;margin:6px 0}`;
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

/* ---- drawing ---- */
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
    h += '<div class="hint">Tap a bill for history · Swipe left to stop · Double tap to edit</div>';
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

function draw(root) {
  root.innerHTML = `<h1>${esc(seg)}</h1><div class="seg">${["Bills", "Spending", "Savings"].map((s) => `<button data-seg="${s}" class="${s === seg ? "on" : ""}">${s}</button>`).join("")}</div>` +
    (seg === "Bills" ? billsHtml() : `<div class="card"><p class="muted">${esc(seg)} is coming next.</p></div>`);
  syncFab();
}
function syncFab() {
  const w = $("fabwrap"), on = seg === "Bills";
  w.innerHTML = on ? `<button class="btn fab" aria-label="New commitment">${icon("plus")}</button>` : "";
  if (on && w.firstChild) w.firstChild.onclick = () => billForm();
  $("app").classList.toggle("has-fab", on);
}

/* ---- actions ---- */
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
  ${field("Name", `<input class="in" id="b_n" maxlength="60" placeholder="Like Wifi or Car loan" value="${esc(e.name || "")}">`)}
  <div class="two">${field("Amount (RM)", `<input class="in" id="b_a" type="number" inputmode="decimal" step="0.01" min="0" placeholder="0" value="${edit ? amountIn(b, curYM()) : ""}">`)}
  ${edit ? field("Due on day", `<select class="in" id="b_day">${dayOpts}</select>`) : field("First due date", '<input class="in" id="b_d" type="date">')}</div>
  ${edit ? field("New amount starts", chips("b_when", [["this", "This month"], ["next", "Next month"]], paidNow ? "next" : "this")) + `<div class="meta" style="margin:-6px 0 14px">${paidNow ? "Already paid this month, so a new amount starts next month. " : ""}Past months keep the amount you paid then.</div>` : ""}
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

/* ---- the tab ---- */
function render(view) {
  view.innerHTML = '<div id="bw"></div>';
  const root = $("bw");
  let tapTimer = null, lastEdit = 0, sx = 0;
  const redraw = () => draw(root);
  const u1 = onSnapshot(bcol, (s) => { bills = s.docs.map((d) => ({ id: d.id, ...d.data() })); redraw(); }, () => toast("Could not load bills. Check your connection."));
  const u2 = onSnapshot(pcol, (s) => { pays = {}; s.docs.forEach((d) => { pays[d.id] = d.data(); }); redraw(); }, () => {});
  redraw();
  root.addEventListener("click", (e) => {
    const t = e.target, row = t.closest("[data-id]");
    const sg = t.closest("[data-seg]"); if (sg) { seg = sg.dataset.seg; redraw(); return; }
    const mb = t.closest("[data-m]"); if (mb) { if (!mb.disabled) { month = addM(month, parseInt(mb.dataset.m, 10)); if (month > curYM()) month = curYM(); redraw(); } return; }
    const rs = t.closest("[data-restore]"); if (rs) { restore(rs.dataset.restore); return; }
    const act = t.closest("[data-act]"); if (act && row) { if (act.dataset.act === "pay") pay(row.dataset.id); else undo(row.dataset.id); return; }
    if (!row || t.closest("button")) return;
    if (Date.now() - lastEdit < 500) return;
    clearTimeout(tapTimer); tapTimer = setTimeout(() => history(row.dataset.id), 320);
  });
  root.addEventListener("touchstart", (e) => { if (e.target.closest("[data-nav]")) sx = e.touches[0].clientX; }, { passive: true });
  root.addEventListener("touchend", (e) => {
    if (!e.target.closest("[data-nav]")) return;
    const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) < 50) return;
    month = addM(month, d < 0 ? 1 : -1); if (month > curYM()) month = curYM(); redraw();
  });
  gestures(root, { del: stop, edit: (id) => { clearTimeout(tapTimer); lastEdit = Date.now(); const b = find(id); if (b && month === curYM()) billForm(b); } });
  return () => { u1(); u2(); clearTimeout(tapTimer); };
}

export default { render, fab: { label: "New commitment", run: () => billForm() } };
