import { collection, addDoc, updateDoc, setDoc, deleteDoc, doc, onSnapshot, serverTimestamp, increment, arrayUnion, arrayRemove } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, myKey, esc, meta, icon, today, openSheet, closeSheet, confirmBox, toast, gestures, field, chips, chipValue, $ } from "./core.js";

const bcol = collection(db, "bills"), pcol = collection(db, "payments"), scol = collection(db, "spending"), gcol = collection(db, "savings");
const openG = new Set();
let redrawNow = null;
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
const OC = { akmal: "var(--hb)", mawa: "var(--wf)", both: "var(--bo)" };
const OW = { akmal: "Akmal’s", mawa: "Mawa’s", both: "Shared" };
const OWN = { akmal: "Akmal", mawa: "Mawa", both: "Both" };
const REP = { monthly: "Monthly", yearly: "Yearly", once: "Once" };
const BCOL = { home: "#6b7bea", car: "#cdb8ff", wifi: "#7fb6e6", shield: "#7fd1b9", bolt: "#f0b45a", phone: "#f7b2e6", loan: "#e58f8f", star: "#c9b2bf" };
const CATS = [["Food", "#e0608f"], ["Household", "#6b7bea"], ["Bills", "#f7b2e6"], ["Transport", "#cdb8ff"], ["Care", "#7fd1b9"]];
const CASH = '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.5h18"/><path d="M16 15h2"/>';
const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

const IC = {
  home: '<path d="M3.5 10.5L12 3.5l8.5 7"/><path d="M5.5 9v11h13V9"/><path d="M10 20v-5.5h4V20"/>',
  car: '<path d="M4.5 16.5v-5L6.7 6h10.6l2.2 5.5v5"/><path d="M3.5 16.5h17M7 19.5v-3M17 19.5v-3M4.5 11.5h15"/><circle cx="8" cy="14" r=".6"/><circle cx="16" cy="14" r=".6"/>',
  wifi: '<path d="M2.5 9.5a14 14 0 0119 0M5.5 13a9.5 9.5 0 0113 0M8.7 16.4a5 5 0 016.6 0"/><circle cx="12" cy="19.5" r=".6"/>',
  shield: '<path d="M12 3.5l7.5 2.8v5.6c0 4.6-3.2 7.8-7.5 8.8-4.3-1-7.5-4.2-7.5-8.8V6.3z"/>',
  bolt: '<path d="M13.5 3L5 13.5h6.5L10.5 21 19 10.5h-6.5z"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  loan: '<ellipse cx="12" cy="6.5" rx="6.5" ry="2.5"/><path d="M5.5 6.5v5c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-5M5.5 11.5v5c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-5"/>',
  star: '<path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/>',
  food: '<path d="M6 3.5V10a2.5 2.5 0 005 0V3.5M8.5 3.5v17"/><path d="M17.5 20.5V3.5c-2 0-3 2.7-3 6s1 4.5 3 4.5"/>',
  cart: '<path d="M3 4h2.5l2.2 11h10.8l2-8H6.4"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
  plane: '<path d="M10.5 13.5L4 11.5l.8-1.6 7.2.7 4-4.6c.9-1 2.6-1.3 3.1-.6s.1 2.1-.9 3l-4.4 4.1.8 7.1-1.6.9-2.6-6z"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5"/><path d="M12 8C10.5 4.5 7 4.5 7 6.5S10 8 12 8zM12 8c1.5-3.5 5-3.5 5-1.5S14 8 12 8z"/>',
  bed: '<path d="M3 19.5v-12M3 15.5h18v4M21 15.5v-3a3 3 0 00-3-3h-7v6"/><circle cx="7" cy="12" r="2"/>',
  train: '<rect x="5.5" y="3" width="13" height="14" rx="3"/><path d="M5.5 10.5h13M9 13.5h.01M15 13.5h.01M8.5 21l1.5-4M15.5 21L14 17"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  map: '<path d="M9 4.5l-5.5 2v13l5.5-2 6 2 5.5-2v-13l-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/>',
  chev: '<path d="M5.5 9.5L12 16l6.5-6.5"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0112 7.2a4.2 4.2 0 017.5 2.5C19.5 15.4 12 20 12 20z"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/><path d="M10.5 11v5.5M13.5 11v5.5"/>'
};
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC.star}</svg>`;
const ICONS = [["home", "Home"], ["car", "Car"], ["wifi", "Internet"], ["shield", "Insurance"], ["bolt", "Electric"], ["phone", "Phone"], ["loan", "Loan"], ["star", "Other"]];
const GICONS = [["plane", "Travel"], ["home", "House"], ["car", "Car"], ["gift", "Gift"], ["shield", "Safety"], ["star", "Other"]];

if (!document.getElementById("bills-css2")) {
  const s2 = document.createElement("style"); s2.id = "bills-css2";
  s2.textContent = `.cfr{color:color-mix(in srgb,var(--c) 55%,#3b2432)}:root[data-theme=dark] .cfr{color:color-mix(in srgb,var(--c) 75%,#fff)}
.bh2{background:linear-gradient(120deg,color-mix(in srgb,var(--hb) 16%,var(--card)),color-mix(in srgb,var(--ac) 16%,var(--card)))}.bh2 .tt{text-align:center}.bh2 .stot{font:600 30px/1.1 Fraunces,Georgia,serif}.bh2 .hv{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;margin-top:12px}.bh2 .hf{text-align:center;min-width:0}.bh2 .hf small{display:block;font-size:12px;color:var(--mu)}.bh2 .hf b{font:600 20px Fraunces,Georgia,serif;white-space:nowrap;color:var(--c)}.bh2 .ht{width:28px;height:28px;border-radius:50%;background:var(--card);display:grid;place-items:center;color:var(--ac)}.bh2 .ht svg{width:14px;height:14px;fill:currentColor}
.sp2{background:linear-gradient(120deg,color-mix(in srgb,var(--hb) 16%,var(--card)),color-mix(in srgb,var(--ac) 16%,var(--card)))}.sp2 .tt{text-align:center}.sp2 .stot{font:600 30px/1.1 Fraunces,Georgia,serif}.sp2 .hv{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;margin-top:12px}.sp2 .hf{text-align:center;min-width:0}.av2{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:700;margin:0 auto 5px}.sp2 .hf small{display:block;font-size:12px;color:var(--mu)}.sp2 .hf b{font:600 20px Fraunces,Georgia,serif;white-space:nowrap}.sp2 .ht{width:28px;height:28px;border-radius:50%;background:var(--card);display:grid;place-items:center;color:var(--ac)}.sp2 .ht svg{width:14px;height:14px;fill:currentColor}.sp2 .stk{display:flex;height:12px;border-radius:99px;overflow:hidden;gap:2px;margin:16px 0 8px}.sp2 .stk i{display:block;height:100%;min-width:3px}.schips{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:12px;color:var(--mu)}.schips i{display:inline-block;width:8px;height:8px;border-radius:3px;margin-inline-end:5px}
.sdh{display:flex;justify-content:space-between;font-size:12.5px;color:var(--mu);font-weight:700;margin:14px 2px 4px}.sci{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;flex:none;color:#fff}.sci svg{width:19px;height:19px}.pd{width:9px;height:9px;border-radius:50%;flex:none}
.sp2.tw{background:linear-gradient(160deg,var(--gl),transparent 55%),var(--card)}.tw .tt{text-align:center}.tw .stot{display:block;font:600 38px/1.1 Fraunces,Georgia,serif}.twg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-top:14px}
.twt{border-radius:18px;padding:12px;min-width:0;background:linear-gradient(160deg,var(--gl),color-mix(in srgb,var(--c) 14%,transparent));box-shadow:var(--in)}.twt .th{display:flex;justify-content:space-between;align-items:center}
.twt .av3{width:26px;height:26px;border-radius:50%;color:#fff;font-size:11.5px;font-weight:700;display:grid;place-items:center;background:var(--c);box-shadow:inset 0 1px 0 rgba(255,255,255,.45)}.twt .pc{font-size:12px;font-weight:700;color:var(--c)}
.twt small{display:block;font-size:12px;color:var(--mu);margin-top:8px}.twt b{font:600 20px Fraunces,Georgia,serif;white-space:nowrap}.tw .schips{justify-content:center}
.amtb{font-weight:700;white-space:nowrap;flex:none;padding:6px 12px;border-radius:12px;background:linear-gradient(160deg,var(--gl),transparent),var(--card);box-shadow:var(--in)}
.donut{display:flex;align-items:center;gap:16px}.donut>svg{width:120px;height:120px;flex:none;transform:rotate(-90deg);stroke-width:6}
.lg{font-size:13px;color:var(--mu)}.lg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-inline-end:6px}
.add{display:inline-flex;align-items:center;gap:4px;border:0;background:var(--tint);color:var(--ac);border-radius:999px;padding:8px;font:700 13px 'DM Sans',sans-serif;flex:none;width:34px;height:34px;justify-content:center}.add svg{width:18px;height:18px;stroke-width:1.4}.bar.po i{background:#6b7bea}.pnum{flex:none;width:22px;height:22px;border-radius:50%;background:var(--hl);color:var(--mu);font-size:12px;font-weight:700;display:inline-grid;place-items:center;margin-right:8px}.pnum.n1{background:var(--ac);color:#fff}
.swc .ch{gap:8px}
.tiles9{display:grid;gap:10px}.swc.t9w{border:0;border-radius:20px}.t9{border-radius:20px;padding:14px;background:var(--tint);border:1px solid var(--cb)}.t9 .ch{gap:8px}.t9 .ch b{font-weight:700;min-width:0}.t9 .gl{text-align:center;margin:6px 0 10px}.t9 .gl small{display:block;font-size:12px;color:var(--mu)}.t9 .gl b{font:600 28px Fraunces,Georgia,serif}
.bar.b7{display:flex;height:8px;margin:0 0 10px}.bar.b7 i{flex:none;border-radius:0}.bar.b7 i.u{background:#eab3c7}
.t9 .two9{display:grid;grid-template-columns:1fr 1fr;gap:8px}.t9 .two9 div{background:var(--card);border-radius:14px;padding:8px 10px;text-align:center}.t9 .two9 small{display:block;font-size:11.5px;color:var(--mu)}.t9 .two9 b{font-size:15px;white-space:nowrap}.t9 .two9 .bl b{color:var(--ac)}.t9 .two9 .bl b.neg{color:#c4416f}
.opr{width:100%;border:0;background:none;padding:0;text-align:start;display:flex;align-items:center;gap:10px;font:inherit;color:var(--tx);cursor:pointer}.opr .t{flex:1;min-width:0}.opr .t b{display:block;font-weight:700}.opr .oam{font:600 19px Fraunces,Georgia,serif;white-space:nowrap}.opr>svg{width:18px;height:18px;color:var(--mu);transition:.2s;flex:none}.opr[aria-expanded=true]>svg{transform:rotate(180deg)}
.odt{display:none;margin-top:10px;background:var(--tint);border-radius:14px;padding:6px 12px}.odt.on{display:block}.odt .dl{display:flex;justify-content:space-between;gap:8px;font-size:13.5px;padding:6px 0;border-bottom:1px solid var(--hl)}.odt .dl:nth-last-child(2){border:0;font-weight:700}.odt .dl span:last-child{white-space:nowrap}.oac{display:flex;justify-content:flex-end;padding:6px 0}
.ch .acts2{display:flex;gap:8px;align-items:center}.add.ghost{background:var(--hl);color:var(--mu)}
.shb{display:flex;align-items:center;justify-content:space-between;width:100%;border:0;background:none;padding:2px 0;color:var(--mu);font:500 14px 'DM Sans',sans-serif}
.shb svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s}.shb.o svg{transform:rotate(180deg)}
.rbal{display:flex;align-items:baseline;gap:8px;margin-top:2px}.rbal b{font:600 22px Fraunces,Georgia,serif}.rbal span{font-size:12px;color:var(--mu)}
.bar.two{display:flex}.bar.two i{flex:none;border-radius:0}.bar.two i.u{background:#e8a9c0}.tsw{width:46px;height:28px;border-radius:999px;background:var(--hl);position:relative;border:0;flex:none}.tsw::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:.2s;box-shadow:var(--sh)}.tsw.on{background:var(--ok)}.tsw.on::after{left:21px}.srow2{display:flex;align-items:center;gap:12px;padding:12px 0}.srow2 .t{flex:1;font-weight:600}
.fold{display:none}.fold.on{display:block}
.hrow{display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--hl)}.hrow .t{flex:1;min-width:0}
.xb{flex:none;width:30px;height:30px;border:0;border-radius:50%;background:none;color:var(--mu);display:grid;place-items:center}.xb svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.tcard{border:1px solid var(--cb);border-radius:16px;padding:10px 12px;margin:10px 0}
.trh{display:flex;align-items:center;gap:12px}.trh .t{flex:1;min-width:0}
.tic,.bi{flex:none;width:36px;height:36px;border-radius:50%;background:var(--tint);color:var(--ac);display:grid;place-items:center}.bi{width:30px;height:30px}
.tic svg,.bi svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}.bi svg{width:16px;height:16px}
.tleft{text-align:right;color:var(--ac)}.tleft b{display:block;font:600 26px Fraunces,serif;line-height:1}.tleft span{font-size:12px;color:var(--mu)}
.dtabs{display:flex;gap:6px;overflow-x:auto;margin-bottom:6px}.dtabs button{flex:none;border:1px solid var(--cb);background:none;color:var(--tx);border-radius:12px;padding:8px 14px;font:500 13px 'DM Sans',sans-serif}.dtabs button.on{background:var(--ac);border-color:var(--ac);color:#fff}
.stp{display:flex;gap:12px;align-items:center;padding:9px 0;border-top:1px solid var(--hl)}.stp .tm{flex:none;width:62px;font-size:12px;color:var(--mu)}.stp .t{flex:1;min-width:0}
.tpick{display:flex;gap:8px;flex-wrap:wrap}.tpick button{width:42px;height:42px;border-radius:50%;border:0;background:var(--hl);color:var(--mu);display:grid;place-items:center}.tpick button.on{background:var(--tint);color:var(--ac);outline:2px solid var(--ac)}.tpick svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}`;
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

const tile = (p, label, v, tot) => `<div class="twt" style="--c:${OC[p]}"><div class="th"><span class="av3">${p === "akmal" ? "A" : "M"}</span><span class="pc">${tot > 0 ? Math.round((v / tot) * 100) : 0}%</span></div><small>${label}</small><b>${money(Math.round(v * 100) / 100)}</b></div>`;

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
  return `<div class="${cur ? "swc" : "sr"}" data-id="${esc(b.id)}"><div class="row"><div class="ico cfr" style="--c:${BCOL[b.icon] || BCOL.star}">${svg(b.icon)}</div><div class="t"><b>${esc(b.name)}</b>${meta(money(r.amt), "Due " + dueLabel(d), OWN[b.owner] || "Both")}</div>${right}</div></div>`;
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
    const share = (p) => left.reduce((s, r) => { const o = r.b.owner || "both"; return s + (o === p ? r.amt : o === "both" ? r.amt / 2 : 0); }, 0);
    const lt = left.reduce((s, r) => s + r.amt, 0);
    h += `<div class="card tw"><div class="tt"><div class="meta">To pay this month</div><b class="stot">${money(lt)}</b><div class="meta">${left.length ? left.length + (left.length === 1 ? " bill left" : " bills left") : "All paid"}</div></div><div class="twg">${tile("akmal", "Akmal’s share", share("akmal"), lt)}${tile("mawa", "Mawa’s share", share("mawa"), lt)}</div><div class="meta" style="text-align:center;margin-top:10px;font-size:12px">Shared bills are split half each</div></div>`;
    if (!rows.length) h += '<div class="card"><p class="muted">No bills are due this month.</p></div>';
    const byDue = (a, b) => (a.b.day || 1) - (b.b.day || 1), lim = (() => { const d = new Date(today() + "T00:00:00"); d.setDate(d.getDate() + 7); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; })();
    const soon = left.filter((r) => dueISO(r.b, month) <= lim).sort(byDue), later = left.filter((r) => dueISO(r.b, month) > lim).sort(byDue), paid = rows.filter((r) => r.paid).sort(byDue);
    const grp = (t, L) => (L.length ? `<h2>${t}</h2><div class="card">${L.map((r) => rowHtml(r, month, true)).join("")}</div>` : "");
    h += grp("Due soon", soon) + grp("Later this month", later) + grp("Paid", paid);
    h += `<div class="hint">Tap a bill for history · Swipe left to stop · Double tap to edit</div><div class="hint" style="padding-top:2px">Unpaid bills show up in Tasks ${lead} days before they are due</div>`;
    const stopped = bills.filter((b) => b.stoppedFrom && b.stoppedFrom <= curYM());
    if (stopped.length) h += `<details class="card grp" style="margin-top:10px"><summary><span>Stopped bills</span><span class="meta">${stopped.length} <span class="chev">${icon("chev")}</span></span></summary>${stopped.map((b) => `<div class="row"><div class="ico cfr" style="--c:${BCOL[b.icon] || BCOL.star}">${svg(b.icon)}</div><div class="t"><b>${esc(b.name)}</b>${meta(OW[b.owner] || "", "Stopped")}</div><button class="pill" data-restore="${esc(b.id)}">Restore</button></div>`).join("")}</details>`;
  } else {
    if (!rows.length) return h + '<div class="card"><p class="muted">No records for this month.</p></div><div class="hint">Past month, view only</div>';
    const paid = rows.filter((r) => r.paid), pa = paid.reduce((s, r) => s + r.amt, 0), tot = rows.reduce((s, r) => s + r.amt, 0);
    h += `<div class="card"><div class="meta">Paid this month</div><div class="bigmoney">${money(pa)}</div><div class="bar"><i style="width:${tot ? (pa / tot) * 100 : 0}%"></i></div>${meta(paid.length + " of " + rows.length + " bills paid", tot - pa > 0 ? money(tot - pa) + " unpaid" : "All paid")}</div>`;
    h += groupsHtml(rows, month, false) + '<div class="hint">Past month, view only</div>';
  }
  return h;
}

/* ---- drawing: spending ---- */
const CI = { Food: '<path d="M6 3.5V10a2.5 2.5 0 005 0V3.5M8.5 3.5v17"/><path d="M17.5 20.5V3.5c-2 0-3 2.7-3 6s1 4.5 3 4.5"/>', Household: '<path d="M3 4h2.5l2.2 11h10.8l2-8H6.4"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>', Bills: '<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>', Transport: '<path d="M4.5 16.5v-5L6.7 6h10.6l2.2 5.5v5"/><path d="M3.5 16.5h17M7 19.5v-3M17 19.5v-3M4.5 11.5h15"/><circle cx="8" cy="14" r=".6"/><circle cx="16" cy="14" r=".6"/>', Care: '<path d="M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0112 7.2a4.2 4.2 0 017.5 2.5C19.5 15.4 12 20 12 20z"/>' };
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function dayHead(iso) {
  const t = today(), y = new Date(t + "T00:00:00"); y.setDate(y.getDate() - 1);
  const yi = `${y.getFullYear()}-${pad(y.getMonth() + 1)}-${pad(y.getDate())}`;
  if (iso === t) return "Today"; if (iso === yi) return "Yesterday";
  const d = new Date(iso + "T00:00:00"); return isNaN(d) ? "No date" : `${WD[d.getDay()]}, ${d.getDate()} ${MN[d.getMonth()]}`;
}
function spendingHtml() {
  const cur = month === curYM();
  const rows = spend.filter((s) => (s.date || "").slice(0, 7) === month).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  let h = navHtml(cur);
  if (!rows.length) return h + `<div class="card"><p class="muted">${cur ? "No spending logged yet this month. Tap the + button to add one." : "No spending recorded for this month."}</p></div>${cur ? "" : '<div class="hint">Past month, view only</div>'}`;
  const amt = (r) => Number(r.amount || 0), sum = (L) => L.reduce((s, r) => s + amt(r), 0);
  const total = sum(rows), by = (n) => sum(rows.filter((r) => r.paidBy === n));
  const col = (c) => (CATS.find((x) => x[0] === c) || [c, "#b9a3b0"])[1];
  const cats = [...new Set(rows.map((r) => r.category || "Other"))].map((c) => ({ c, v: sum(rows.filter((r) => (r.category || "Other") === c)) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  h += `<div class="card sp2 tw"><div class="tt"><div class="meta">Spent together</div><b class="stot">${money(total)}</b><div class="meta">${rows.length} ${rows.length === 1 ? "spending" : "spendings"} this month</div></div><div class="twg">${tile("akmal", "Akmal paid", by("akmal"), total)}${tile("mawa", "Mawa paid", by("mawa"), total)}</div>${total > 0 ? `<div class="stk">${cats.map((x) => `<i style="width:${(x.v / total) * 100}%;background:${col(x.c)}"></i>`).join("")}</div><div class="schips">${cats.map((x) => `<span><i style="background:${col(x.c)}"></i>${esc(x.c)} ${Math.round((x.v / total) * 100)}%</span>`).join("")}</div>` : ""}</div>`;
  const days = [...new Set(rows.map((r) => r.date || ""))];
  h += days.map((d) => {
    const L = rows.filter((r) => (r.date || "") === d);
    return `<div class="sdh"><span>${esc(dayHead(d))}</span><span>${money(sum(L))}</span></div><div class="card" style="padding:4px 16px">${L.map((r) => `<div class="${cur ? "swc" : "sr"}" data-id="${esc(r.id)}"><div class="row"><span class="ico cfr" style="--c:${col(r.category)}"><svg viewBox="0 0 24 24" aria-hidden="true">${CI[r.category] || CASH}</svg></span><div class="t"><b>${esc(r.name || r.category)}</b>${meta(r.category, r.detail, OWN[r.paidBy] ? OWN[r.paidBy] + " paid" : "")}</div><b class="amtb">${money(r.amount)}</b></div></div>`).join("")}</div>`;
  }).join("");
  h += `<div class="hint">${cur ? "Swipe left to delete · Double tap to edit" : "Past month, view only"}</div>`;
  return h;
}

/* ---- drawing: savings ---- */
function savingsHtml() {
  if (!goals.length) return '<div class="card"><p class="muted">No savings goals yet. Tap the + button to start one.</p></div>';
  const AB0 = `<button class="add" data-add aria-label="Add money">${PLUS}</button>`;
  const AB = (g) => (g.kind === "t" ? `<span class="acts2"><button class="add ghost" data-trip aria-label="Itinerary">${svg("map")}</button>${AB0}</span>` : AB0);
  const byName = (a, b) => (a.name || "").localeCompare(b.name || "");
  const byAdded = (a, b) => (a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 1e15) - (b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 1e15);
  const row = (g) => {
    const sv = Number(g.saved || 0), us = Number(g.used || 0), tg = Number(g.target || 0), done = tg > 0 && sv + us >= tg;
    const when = g.tdate ? MN[Number(g.tdate.slice(5, 7)) - 1] + " " + g.tdate.slice(0, 4) : "";
    const w = (v) => (tg > 0 ? Math.max(0, Math.min(100, (v / tg) * 100)) : 0);
    return `<div class="swc t9w" data-id="${esc(g.id)}"><div class="t9"><div class="ch"><b>${esc(g.name)}${done ? ' <span class="pill ok" style="padding:2px 9px;font-size:12px">Goal reached!</span>' : ""}</b>${AB(g)}</div><div class="gl"><small>Goal${when ? " · " + when : ""}</small><b>${money(tg)}</b></div><div class="bar b7"><i class="a" style="width:${w(sv)}%"></i><i class="u" style="width:${w(us)}%"></i></div><div class="two9"><div class="bl"><small>Balance</small><b class="${sv < 0 ? "neg" : ""}">${money(sv)}</b></div><div><small>Used</small><b>${us > 0 ? money(us) : "–"}</b></div></div></div></div>`;
  };
  let n = 0;
  const prow = (g) => {
    const sv = Number(g.saved || 0), tg = Number(g.target || 0), done = tg > 0 && sv >= tg, pc = tg ? Math.min(100, (sv / tg) * 100) : 0;
    const num = done ? "" : `<span class="pnum ${n === 0 ? "n1" : ""}">${++n}</span>`;
    return `<div class="swc" data-id="${esc(g.id)}"><div style="padding:10px 0"><div class="ch"><b style="display:flex;align-items:center">${num}${esc(g.name)}${done ? ' <span class="pill ok" style="padding:2px 9px;font-size:12px;margin-left:8px">Paid off</span>' : ""}</b>${AB(g)}</div><div class="bar po"><i style="width:${pc}%"></i></div>${meta("Paid " + money(sv) + " of " + money(tg), done ? "" : money(Math.max(0, tg - sv)) + " left", "No date yet")}</div></div>`;
  };
  const sv = goals.filter((x) => x.kind !== "p").sort(byName), po = goals.filter((x) => x.kind === "p").sort(byAdded);
  const open = po.filter((g) => !(Number(g.target) > 0 && Number(g.saved || 0) >= Number(g.target))), fin = po.filter((g) => !open.includes(g));
  return (sv.length ? `<h2>Reserve</h2><div class="tiles9">${sv.map(row).join("")}</div>` : "") + (po.length ? `<h2>Debt</h2><div class="card">${open.concat(fin).map(prow).join("")}</div>` : "") + '<div class="hint">Swipe left to remove · Double tap to edit</div>';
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
  const e = g || {}, edit = !!g, k0 = e.kind === "p" ? "p" : "g";
  openSheet(`<h3>${edit ? "Edit goal" : "New goal"}</h3>
  ${field("Type", chips("g_k", [["g", "Reserve"], ["p", "Debt"]], k0))}
  ${field("Name", `<input class="in" id="g_n" maxlength="60" value="${esc(e.name || "")}">`)}
  <div class="two">${field("Amount (RM)", `<input class="in" id="g_t" type="number" inputmode="decimal" step="0.01" min="0" value="${e.target != null ? e.target : ""}">`)}
  ${field("So far (RM)", `<input class="in" id="g_s" type="number" inputmode="decimal" step="0.01" min="0" value="${e.saved != null ? e.saved : ""}">`)}</div>
  ${field("Date (optional)", `<input class="in" id="g_d" type="date" value="${esc(e.tdate || "")}">`)}
  <div id="g_trw" class="srow2"><span class="t">Itinerary</span><button type="button" class="tsw ${e.kind === "t" ? "on" : ""}" id="g_tsw" aria-label="Itinerary"></button></div>
  <div id="g_endw">${field("End date (optional)", `<input class="in" id="g_e" type="date" value="${esc(e.tend || "")}">`)}</div>
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="g_save">Save</button></div>`);
  const sync = () => { const p = chipValue("g_k") === "p", on = $("g_tsw").classList.contains("on"); $("g_trw").style.display = p ? "none" : "flex"; $("g_endw").style.display = !p && on ? "" : "none"; };
  $("g_tsw").onclick = () => { $("g_tsw").classList.toggle("on"); sync(); };
  sync(); $("g_k").addEventListener("click", () => setTimeout(sync, 0));
  $("g_save").onclick = () => {
    const name = $("g_n").value.trim(), target = parseFloat($("g_t").value), saved = parseFloat($("g_s").value) || 0, date = $("g_d").value, pay = chipValue("g_k") === "p", trip = !pay && $("g_tsw").classList.contains("on");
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
    const kind = pay ? "p" : trip ? "t" : e.kind && e.kind !== "p" && e.kind !== "t" ? e.kind : "g";
    let tend = trip ? $("g_e").value : "";
    if (tend && date && tend < date) tend = date;
    const data = { name, target, saved, tdate: pay ? "" : date, tend, kind };
    closeSheet();
    if (edit) updateDoc(doc(db, "savings", g.id), data).then(() => toast("Goal updated")).catch(fail);
    else addDoc(gcol, { ...data, createdBy: myKey(), createdAt: serverTimestamp() }).then(() => toast("Goal added")).catch(fail);
  };
}
const longDate = (iso) => `${dueLabel(iso)} ${iso.slice(0, 4)}`;
function addMoney(id) {
  const g = goals.find((x) => x.id === id); if (!g) return;
  const po = g.kind === "p", sv = Number(g.saved || 0);
  const log = (g.log || []).slice().sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : a.k < b.k ? 1 : -1));
  const early = Math.round((sv - log.reduce((s, x) => s + Number(x.a || 0), 0)) * 100) / 100;
  const hist = log.map((x) => `<div class="hrow"><div class="t"><b>${esc(OWN[x.by] || "")}</b>${meta(longDate(x.d))}</div><b>${money(x.a)}</b><button class="xb" data-undo="${esc(x.k)}" aria-label="Undo">${svg("trash")}</button></div>`).join("") +
    (early > 0 ? `<div class="hrow"><div class="t"><b>Earlier</b></div><b>${money(early)}</b></div>` : "");
  openSheet(`<h3>${po ? "Add payment" : "Add to savings"}</h3><div class="meta">${esc(g.name)}</div>
  <div style="margin-top:12px">${field("Amount (RM)", '<input class="in" id="m_a" type="number" inputmode="decimal" step="0.01" min="0">')}
  <div class="two">${field("Date", `<input class="in" id="m_d" type="date" value="${today()}">`)}${field("Who", chips("m_w", [["akmal", "Akmal"], ["mawa", "Mawa"]], myKey()))}</div></div>
  <div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="m_save">Add</button></div>
  <div class="tcard"><button class="shb" id="m_h" aria-label="Payments"><b style="color:var(--tx)">${money(sv)} ${po ? "paid" : "saved"}</b>${svg("chev")}</button><div class="fold" id="m_hl">${hist || '<p class="muted">Nothing yet.</p>'}</div></div>`);
  $("m_h").onclick = () => { $("m_h").classList.toggle("o"); $("m_hl").classList.toggle("on"); };
  $("m_save").onclick = () => {
    const a = parseFloat($("m_a").value), d = $("m_d").value || today(), by = chipValue("m_w") || myKey();
    if (!(a > 0) || a > 1e9) { toast("Add the amount"); return; }
    const k = Date.now().toString(36), reached = sv < Number(g.target) && sv + a >= Number(g.target);
    closeSheet();
    const ops = [updateDoc(doc(db, "savings", id), { saved: increment(a), log: arrayUnion({ k, d, by, a }) })];
    if (po) ops.push(setDoc(doc(db, "spending", "pay_" + id + "_" + k), { name: g.name, amount: a, category: "Bills", paidBy: by, detail: "Payment", date: d, src: "pay", createdBy: myKey(), createdAt: serverTimestamp() }));
    Promise.all(ops).then(() => toast(reached ? (po ? "Paid off" : "Goal reached!") : "Money added")).catch(fail);
  };
  $("sheet").querySelectorAll("[data-undo]").forEach((b) => {
    b.onclick = async () => {
      const x = (g.log || []).find((l) => l.k === b.dataset.undo); if (!x) return;
      if (await confirmBox({ title: "Undo this payment?", msg: `${money(x.a)} on ${longDate(x.d)} will be removed.`, ok: "Yes, undo", cancel: "Keep it" })) {
        closeSheet();
        Promise.all([updateDoc(doc(db, "savings", id), { saved: increment(-Number(x.a)), log: arrayRemove(x) }), deleteDoc(doc(db, "spending", "pay_" + id + "_" + x.k))]).then(() => toast("Removed")).catch(fail);
      }
    };
  });
}

/* ---- trip itinerary (a Trip goal) ---- */
const TI = { go: ["plane", "Flight"], ret: ["plane", "Return"], hotel: ["bed", "Hotel"], card: ["train", "Travel card"], other: ["pin", "Other"] };
const dayDiff = (iso) => Math.round((new Date(iso + "T00:00:00") - new Date(today() + "T00:00:00")) / 864e5);
const time12 = (hm) => { if (!hm) return ""; const [h, m] = hm.split(":").map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`; };
const rangeLabel = (g) => (!g.tdate ? "" : g.tend && g.tend !== g.tdate ? `${dueLabel(g.tdate)} to ${longDate(g.tend)}` : longDate(g.tdate));
const tripDaysN = (g) => (g.tdate && g.tend && g.tend >= g.tdate ? Math.min(30, Math.round((new Date(g.tend) - new Date(g.tdate)) / 864e5) + 1) : 1);
const cloneTrip = (g) => { const t = g.trip || {}; return { bk: (t.bk || []).map((b) => ({ ...b })), days: (t.days || []).map((d) => ({ stops: (d.stops || []).map((s) => ({ ...s })) })) }; };
function writeTrip(g, t) { g.trip = t; return updateDoc(doc(db, "savings", g.id), { trip: t }).catch(fail); }
/* Bookings marked "Booked" are paid out of the reserve. "used" is always the total of booked costs,
   and the balance (saved) moves by the difference, in one single write so both stay in step. */
function syncTrip(g, t) {
  const used = Math.round(t.bk.reduce((a, b) => a + (b.done ? Number(b.cost) || 0 : 0), 0) * 100) / 100;
  const old = Number(g.used || 0), diff = Math.round((used - old) * 100) / 100;
  t.bk.forEach((b) => { b.fromRes = b.done ? Number(b.cost) || 0 : 0; });
  g.trip = t; g.used = used; g.saved = Math.round((Number(g.saved || 0) - diff) * 100) / 100;
  const i = goals.findIndex((x) => x.id === g.id); if (i >= 0) goals[i] = g;
  if (redrawNow) redrawNow();
  // old app versions put part of a booking into Spending; remove those so nothing is counted twice
  t.bk.forEach((b) => deleteDoc(doc(db, "spending", "trip_" + g.id + "_" + b.id)).catch(() => {}));
  return updateDoc(doc(db, "savings", g.id), diff ? { trip: t, used, saved: increment(-diff) } : { trip: t, used }).catch(fail);
}
function tripSheet(id, di = 0) {
  const g = goals.find((x) => x.id === id); if (!g) return;
  const t = cloneTrip(g), n = Math.max(t.days.length, tripDaysN(g), 1);
  const need = Math.round(t.bk.reduce((a, b) => a + (b.done ? Number(b.cost) || 0 : 0), 0) * 100) / 100;
  if (need !== Math.round(Number(g.used || 0) * 100) / 100 || t.bk.some((b) => b.done && Number(b.fromRes || 0) !== (Number(b.cost) || 0))) syncTrip(g, t);
  di = Math.max(0, Math.min(di, n - 1));
  const bk = t.bk.slice().sort((a, b) => ((a.at || "9") < (b.at || "9") ? -1 : 1));
  const stops = ((t.days[di] || {}).stops || []).slice().sort((a, b) => ((a.t || "") < (b.t || "") ? -1 : 1));
  const left = g.tdate ? dayDiff(g.tdate) : null;
  let dl = "";
  if (g.tdate) { const d = new Date(g.tdate + "T00:00:00"); d.setDate(d.getDate() + di); dl = d.toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" }); }
  const when = (at) => (at ? `${dueLabel(at.slice(0, 10))}${at.length > 10 ? ", " + time12(at.slice(11, 16)) : ""}` : "");
  openSheet(`<div class="trh"><span class="tic">${svg("plane")}</span><div class="t"><b>${esc(g.name)}</b>${meta(rangeLabel(g))}${meta("Balance " + money(g.saved || 0), "Used " + money(g.used || 0))}</div>${left != null && left >= 0 ? `<div class="tleft"><b>${left}</b><span>${left === 0 ? "today" : "days to go"}</span></div>` : ""}</div>
  <div class="tcard"><button class="shb" data-fold="t_bk"><span>Bookings</span>${svg("chev")}</button><div class="fold on" id="t_bk">
  ${bk.map((b) => `<div class="hrow"><span class="bi">${svg(TI[b.k] ? TI[b.k][0] : "pin")}</span><div class="t"><b>${esc(b.name || (TI[b.k] || ["", "Other"])[1])}</b>${meta(when(b.at), Number(b.cost) > 0 ? money(b.cost) : "", Number(b.fromRes) > 0 ? "From reserve" : "")}</div><button class="pill ${b.done ? "ok" : ""}" data-bdone="${esc(b.id)}">${b.done ? "Booked" : "Not yet"}</button><button class="xb" data-bdel="${esc(b.id)}" aria-label="Remove">${svg("trash")}</button></div>`).join("")}
  <div class="ch" style="margin-top:6px"><span></span><button class="add" data-badd aria-label="Add booking">${PLUS}</button></div></div></div>
  <div class="tcard"><div class="dtabs">${Array.from({ length: n }, (_, i) => `<button class="${i === di ? "on" : ""}" data-day="${i}">Day ${i + 1}</button>`).join("")}<button data-dayadd aria-label="Add day">+</button></div>
  ${dl ? `<div class="meta">${esc(dl)}</div>` : ""}
  ${stops.map((s) => `<div class="stp"><span class="tm">${esc(time12(s.t))}</span><div class="t"><b>${esc(s.name)}</b></div><button class="xb" data-sdel="${esc(s.id)}" aria-label="Remove">${svg("trash")}</button></div>`).join("")}
  <div class="ch" style="margin-top:6px"><span></span><button class="add" data-sadd aria-label="Add stop">${PLUS}</button></div></div>
  <div class="acts"><button class="btn ghost" data-close>Close</button></div>`);
  const sh = $("sheet"), on = (sel, fn) => sh.querySelectorAll(sel).forEach((el) => { el.onclick = () => fn(el); });
  on("[data-fold]", (el) => { el.classList.toggle("o"); $(el.dataset.fold).classList.toggle("on"); });
  on("[data-badd]", () => bookForm(id, di));
  on("[data-bdone]", (el) => { const b = t.bk.find((x) => x.id === el.dataset.bdone); if (!b) return; b.done = !b.done; syncTrip(g, t); tripSheet(id, di); });
  on("[data-bdel]", (el) => { const b = t.bk.find((x) => x.id === el.dataset.bdel); if (!b) return; t.bk = t.bk.filter((x) => x !== b); syncTrip(g, t); tripSheet(id, di); });
  on("[data-day]", (el) => tripSheet(id, parseInt(el.dataset.day, 10)));
  on("[data-dayadd]", () => { while (t.days.length < n + 1) t.days.push({ stops: [] }); writeTrip(g, t); tripSheet(id, n); });
  on("[data-sadd]", () => stopForm(id, di));
  on("[data-sdel]", (el) => { while (t.days.length <= di) t.days.push({ stops: [] }); t.days[di].stops = t.days[di].stops.filter((s) => s.id !== el.dataset.sdel); writeTrip(g, t); tripSheet(id, di); });
}
function bookForm(id, di) {
  const g = goals.find((x) => x.id === id); if (!g) return;
  openSheet(`<h3>New booking</h3>
  <div class="f"><div class="tpick" id="k_i">${Object.keys(TI).filter((k) => k !== "ret").map((k) => `<button type="button" data-k="${k}" class="${k === "go" ? "on" : ""}" aria-label="${TI[k][1]}">${svg(TI[k][0])}</button>`).join("")}</div></div>
  ${field("Name", '<input class="in" id="k_n" maxlength="60">')}
  ${field("Date and time", `<input class="in" id="k_d" type="datetime-local" value="${g.tdate ? g.tdate + "T09:00" : ""}">`)}
  ${field("Cost (RM)", '<input class="in" id="k_c" type="number" inputmode="decimal" step="0.01" min="0">')}
  <div class="acts"><button class="btn ghost" id="k_x">Cancel</button><button class="btn" id="k_s">Save</button></div>`);
  $("k_i").onclick = (ev) => { const b = ev.target.closest("button"); if (!b) return; [...$("k_i").children].forEach((x) => x.classList.remove("on")); b.classList.add("on"); };
  $("k_x").onclick = () => tripSheet(id, di);
  $("k_s").onclick = () => {
    const k = ($("k_i").querySelector(".on") || { dataset: { k: "other" } }).dataset.k, cost = parseFloat($("k_c").value) || 0;
    const t = cloneTrip(g); t.bk.push({ id: Date.now().toString(36), k, name: $("k_n").value.trim(), at: $("k_d").value, cost, done: false });
    writeTrip(g, t); tripSheet(id, di);
  };
}
function stopForm(id, di) {
  const g = goals.find((x) => x.id === id); if (!g) return;
  openSheet(`<h3>New stop</h3>
  ${field("Time", '<input class="in" id="p_t" type="time">')}
  ${field("Name", '<input class="in" id="p_n" maxlength="80">')}
  <div class="acts"><button class="btn ghost" id="p_x">Cancel</button><button class="btn" id="p_s">Save</button></div>`);
  $("p_x").onclick = () => tripSheet(id, di);
  $("p_s").onclick = () => {
    const name = $("p_n").value.trim(); if (!name) { toast("Add a name first"); return; }
    const t = cloneTrip(g); while (t.days.length <= di) t.days.push({ stops: [] });
    t.days[di].stops.push({ id: Date.now().toString(36), t: $("p_t").value, name });
    writeTrip(g, t); tripSheet(id, di);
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
  redrawNow = redraw;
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
    const ob = t.closest("[data-op]"); if (ob && row) { const id = row.dataset.id; if (openG.has(id)) openG.delete(id); else openG.add(id); const o = openG.has(id); ob.setAttribute("aria-expanded", o); ob.nextElementSibling.classList.toggle("on", o); return; }
    const rs = t.closest("[data-restore]"); if (rs) { restore(rs.dataset.restore); return; }
    if (t.closest("[data-trip]") && row) { tripSheet(row.dataset.id); return; }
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
