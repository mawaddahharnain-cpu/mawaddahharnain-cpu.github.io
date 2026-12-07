import { pickPhoto } from "./photo.js";
import { collection, doc, onSnapshot, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, PEOPLE, myKey, $, esc, meta, icon, today, iso, parse, dayLabel, daysBetween, toast } from "./core.js";
import tasks from "./tasks.js";
import plans from "./plans.js";
import { mountCycle } from "./cycle.js";
import { NAMES_SVG } from "./names.js";

const START = "2026-09-06";
const QUOTES = [
  ["Among His signs is that He created spouses for you from among yourselves, so you may find peace in them, and He placed love and mercy between you.", "Quran 30:21"],
  ["The best of you is the one who is best to his family.", "Hadith, Tirmidhi"],
  ["They are a garment for you, and you are a garment for them.", "Quran 2:187"],
  ["Our Lord, grant us joy in our spouses and children.", "Quran 25:74"],
  ["Whoever does not thank people does not thank Allah.", "Hadith, Abu Dawud"],
  ["Make things easy and do not make them difficult.", "Hadith, Bukhari"],
  ["Home is wherever you are.", "A saying for us"],
  ["Indeed, with hardship will be ease.", "Quran 94:6"],
  ["So remember Me; I will remember you.", "Quran 2:152"],
  ["Indeed, Allah is with the patient.", "Quran 2:153"],
  ["If you are grateful, I will surely increase you.", "Quran 14:7"],
  ["Verily, in the remembrance of Allah do hearts find rest.", "Quran 13:28"],
  ["Indeed, Allah loves the doers of good.", "Quran 2:195"],
  ["The best of you are those who are best to their wives.", "Hadith, Tirmidhi"],
  ["A smile for your brother is charity.", "Hadith, Tirmidhi"],
  ["The best deeds are those done regularly, even if small.", "Hadith, Bukhari and Muslim"],
  ["Whoever is not merciful to others will not be shown mercy.", "Hadith, Bukhari and Muslim"],
  ["Kindness is not found in anything without beautifying it.", "Hadith, Muslim"],
  ["Speak good words to people.", "Quran 2:83"],
  ["Allah does not burden a soul beyond its capacity.", "Quran 2:286"],
  ["Whoever believes in Allah and the Last Day, let him speak good or remain silent.", "Hadith, Bukhari and Muslim"]
];
const NAMES = { akmal: "Akmal", mawa: "Mawa", both: "Both" };
const OC = { akmal: "var(--hb)", mawa: "var(--ac)", both: "var(--bo)" };
const P = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-3 4.5 4.5 0 018 3c0 6-8 11-8 11z"/>',
  cake: '<path d="M4 20h16v-6H4zM6 14v-3h12v3M12 11V8M12 5v1"/>',
  plans: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  office: '<path d="M5 21V4h9v17M14 9h5v12M8 8h3M8 12h3M8 16h3M3 21h18"/>',
  plane: '<path d="M3 12l18-8-6 16-3-7z"/>',
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  cup: '<path d="M5 8h12v6a5 5 0 01-5 5h-2a5 5 0 01-5-5zM17 10h2a2 2 0 010 4h-2"/>'
};
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.star}</svg>`;

if (!document.getElementById("home-css")) {
  const s = document.createElement("style"); s.id = "home-css";
  s.textContent = `:root{--nc:rgba(246,244,242,.62)}:root[data-theme=dark]{--nc:rgba(255,255,255,.07)}
.hdr{margin:6px 2px 18px}.gt{font:600 16px/1.3 Fraunces,Georgia,serif;color:var(--mu);margin-bottom:4px}
.nm{color:var(--tx);margin:0;padding:4px 0 2px;line-height:0;font-size:0}.nm svg{display:block;width:min(100%,320px);height:auto;overflow:visible}
.search{display:flex;gap:10px;align-items:center;color:var(--mu);margin-bottom:12px;padding:12px 16px}
.sin{flex:1;min-width:0;border:0;outline:0;background:transparent;font:400 16px 'DM Sans',sans-serif;color:var(--tx);padding:0;height:24px}
.x{border:0;background:none;color:var(--mu);font-size:16px;padding:0 4px}
.sg{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--mu);margin:10px 0 0}.sg:first-child{margin-top:0}
#sr .row{cursor:pointer}
.ph{overflow:hidden;cursor:pointer}.ph img{width:100%;height:100%;object-fit:cover;display:block}
.qc{background:var(--nc);padding:16px 18px}.qm{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--mu)}
.q{font:600 19px/1.4 Fraunces,Georgia,serif;margin:10px 0 6px}
.ql{display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap}
.lkb{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--hl);background:transparent;color:var(--mu);border-radius:999px;padding:8px 10px;font:500 13px 'DM Sans',sans-serif}.lkb svg{width:15px;height:15px}.lkb.on{color:var(--ac);border-color:var(--ac);background:var(--tint)}.lkb.on svg{fill:currentColor}
.car{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin:0 -16px;padding:2px 16px 4px;scroll-padding-inline:16px;outline:none}.car::-webkit-scrollbar{display:none}
.car .sl{flex:0 0 calc(100% - 64px);min-width:0;scroll-snap-align:start;display:flex}.car.one .sl{flex-basis:100%}
.car .card{margin:0;flex:1;min-width:0;min-height:236px;padding:16px;display:flex;flex-direction:column;justify-content:space-between}
.car .ch{align-items:flex-start;gap:6px}.car .ch b{font-size:15px;line-height:1.2;padding-top:6px;min-width:0}
.dots{display:flex;justify-content:center;gap:6px;margin:10px 0 4px}.dots button{width:7px;height:7px;border-radius:99px;border:0;padding:0;background:var(--hl);transition:width .25s}.dots button.on{width:20px;background:var(--ac)}
#upBox .row{cursor:pointer}
.chc,.rsv{cursor:pointer}
.chc .rw{position:relative;width:104px;height:104px;margin:8px auto 6px}.chc .rw svg{width:104px;height:104px;display:block;transform:rotate(-90deg)}.chc .cn{position:absolute;inset:0;display:grid;place-items:center;text-align:center;line-height:1}.chc .cn b{display:block;font:600 26px Fraunces,Georgia,serif}.chc .cn span{display:block;font-size:10.5px;color:var(--mu);margin-top:3px}
.chc .cnm{font-size:13.5px;font-weight:700;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chc .cmore{font-size:12px;color:var(--mu);text-align:center;margin-top:auto;padding-top:8px}
.rsv .tot{font:600 24px Fraunces,Georgia,serif;line-height:1.1;margin-top:8px}.rsv .rr{margin-top:10px}.rsv .rl{display:flex;justify-content:space-between;gap:6px;font-size:12.5px}.rsv .rl span:first-child{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}.rsv .bar2{height:6px;border-radius:99px;background:var(--hl);overflow:hidden;margin-top:4px}.rsv .bar2 i{display:block;height:100%;background:var(--ac)}.rsv .cdn{font-size:11.5px;color:var(--ac);margin-top:3px}
@media (prefers-reduced-motion:reduce){.dots button{transition:none}}
.cl-late{color:#c4416f}.cl-soon{color:#b8741a}.cl-ok{color:#2f8f74}`;
  document.head.appendChild(s);
}

const greet = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? "Good Morning!" : h >= 12 && h < 17 ? "Good Afternoon!" : h >= 17 && h < 21 ? "Good Evening!" : "Good Night!"; };
const go = (d) => window.dispatchEvent(new CustomEvent("nav", { detail: d }));
const fail = () => toast("Could not save. Check your connection.");

function mount(view) {
  const td = today();
  view.innerHTML = `<header class="hdr"><div class="gt">${greet()}</div><h1 class="nm" aria-label="Akmal &amp; Mawaddah">${NAMES_SVG}</h1></header>
  <div class="card search">${svg("search")}<input class="sin" id="hq" placeholder="Search everything" autocomplete="off" enterkeyhint="search" aria-label="Search everything"><button class="x" id="hx" style="visibility:hidden" aria-label="Clear search">✕</button></div><div id="sr"></div>
  <div class="hero"><div class="ph" id="hph" role="button" aria-label="Change wedding photo"></div><div class="big">${daysBetween(START, td)}</div><div class="hl">days together</div><div class="hs">Since 6 Sep 2026</div></div>
  <div id="qbox"></div>
  <div id="wbox"></div>
  <h2>For us</h2>
  <div class="car" id="car" tabindex="0"><div class="sl" id="cbox"></div><div class="sl" id="careBox"></div><div class="sl" id="resBox"></div></div><div class="dots" id="dots"></div>
  <h2>Today</h2><div class="card" id="todayBox"></div>
  <h2>Coming up</h2><div class="card" id="upBox"></div>`;

  const D = { tasks: [], events: [], work: [], bills: [], spending: [], savings: [], activities: [], care: [] };
  let q = "", photo = "", likes = {};
  const offs = [];

  /* photo (small pictures are kept inside the database, so no extra storage is needed) */
  const drawHero = () => { $("hph").innerHTML = photo ? `<img alt="Wedding photo" src="${photo}">` : icon("cam"); };
  $("hph").onclick = () => pickPhoto("wedding");
  offs.push(onSnapshot(doc(db, "photos", "wedding"), (s) => { photo = s.exists() ? s.data().data || "" : ""; drawHero(); }, () => {}));
  drawHero();

  /* quote */
  const qi = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) % QUOTES.length;
  const drawQuote = () => {
    const a = likes.akmal, m = likes.mawa, me = likes[myKey()], qt = QUOTES[qi];
    const st = a && m ? "Akmal and Mawa liked this quote" : m ? "Mawa liked this quote" : a ? "Akmal liked this quote" : "Tap the heart to like this quote";
    $("qbox").innerHTML = `<div class="card qc"><div class="qm">Quote of the day</div><div class="q">“${esc(qt[0])}”</div><div class="meta">${esc(qt[1])}</div><div class="ql"><button class="lkb ${me ? "on" : ""}" data-like aria-label="Like this quote">${svg("heart")}</button><span class="meta">${st}</span></div></div>`;
  };
  $("qbox").onclick = (e) => { if (e.target.closest("[data-like]")) setDoc(doc(db, "likes", td), { [myKey()]: !likes[myKey()] }, { merge: true }).catch(fail); };
  offs.push(onSnapshot(doc(db, "likes", td), (s) => { likes = s.exists() ? s.data() : {}; drawQuote(); }, () => {}));
  drawQuote();

  /* work + cycle + today */
  offs.push(plans.mountWork($("wbox")));
  offs.push(mountCycle($("cbox")));
  offs.push(tasks.mountToday($("todayBox")));

  /* search */
  const results = () => {
    const v = q.trim().toLowerCase(); if (!v) return [];
    const has = (...a) => a.some((x) => x && String(x).toLowerCase().includes(v)), R = [];
    D.tasks.forEach((k) => { if (has(k.t, k.note, PEOPLE[k.who] && PEOPLE[k.who].name)) R.push({ g: "Tasks", ic: "plans", t: k.t, m: [PEOPLE[k.who] ? PEOPLE[k.who].name : "", k.due ? dayLabel(k.due) : ""], go: { tab: "tasks" } }); });
    D.events.forEach((e) => { if (has(e.title, e.place, e.detail)) R.push({ g: "Events", ic: e.icon === "cake" ? "cake" : e.icon || "plans", t: e.title, m: [e.date ? dayLabel(e.date) : ""], go: { tab: "plans", seg: "Calendar", day: e.date } }); });
    D.work.forEach((w) => { if (has(w.status, w.place, w.detail)) R.push({ g: "Work plans", ic: "office", t: w.status + (w.place ? " · " + w.place : ""), m: [w.from ? dayLabel(w.from) : "", NAMES[w.who]], go: { tab: "plans", seg: "Work" } }); });
    D.bills.forEach((b) => { if (!b.stoppedFrom && has(b.name)) R.push({ g: "Bills", ic: "plans", t: b.name, m: [NAMES[b.owner] || ""], go: { tab: "bills", seg: "Bills" } }); });
    D.spending.forEach((s) => { if (has(s.name, s.category, s.detail)) R.push({ g: "Spending", ic: "plans", t: s.name || s.category, m: ["RM " + s.amount, s.category], go: { tab: "bills", seg: "Spending", month: (s.date || "").slice(0, 7) } }); });
    D.savings.forEach((g) => { if (has(g.name)) R.push({ g: "Savings", ic: "plans", t: g.name, m: ["RM " + (g.saved || 0) + " saved"], go: { tab: "bills", seg: "Savings" } }); });
    D.activities.forEach((a) => { if (has(a.title, a.place)) R.push({ g: "Our activities", ic: "heart", t: a.title, m: [a.place || "On our list"], go: { tab: "plans", seg: "Activities" } }); });
    return R;
  };
  let goMap = [];
  const drawSearch = () => {
    const box = $("sr"); $("hx").style.visibility = q ? "visible" : "hidden";
    if (!q.trim()) { box.innerHTML = ""; goMap = []; return; }
    const R = results();
    if (!R.length) { box.innerHTML = `<div class="card"><div class="meta">Nothing found for “${esc(q.trim())}”.</div></div>`; goMap = []; return; }
    goMap = []; const gs = [...new Set(R.map((r) => r.g))];
    box.innerHTML = `<div class="card">${gs.map((g) => `<div class="sg">${esc(g)}</div>` + R.filter((r) => r.g === g).slice(0, 4).map((r) => { goMap.push(r.go); return `<div class="row" data-go="${goMap.length - 1}"><div class="ico">${svg(r.ic)}</div><div class="t"><b>${esc(r.t)}</b>${meta(...r.m)}</div></div>`; }).join("")).join("")}</div>`;
  };
  $("hq").oninput = (e) => { q = e.target.value; drawSearch(); };
  $("hx").onclick = () => { $("hq").value = ""; q = ""; drawSearch(); };
  $("sr").onclick = (e) => { const r = e.target.closest("[data-go]"); if (r && goMap[+r.dataset.go]) go(goMap[+r.dataset.go]); };

  /* care & renewals */
  const careBox = $("careBox");
  const careList = () => D.care.map((c) => {
    const dd = c.due ? Math.round((parse(c.due) - parse(td)) / 864e5) : null, lk = c.track && Number(c.nextKm) > 0 ? Number(c.nextKm) - Number(c.km || 0) : null;
    if (dd == null && lk == null) return null;
    const ud = dd == null ? Infinity : dd, uk = lk == null ? Infinity : lk / 40, byKm = uk < ud, u = byKm ? uk : ud;
    const late = byKm ? lk < 0 : dd < 0, soon = !late && (byKm ? lk <= 1500 : dd <= 30);
    const ev = Number(c.kmEvery) > 0 ? Number(c.kmEvery) : 0;
    const frac = Math.max(0.04, Math.min(1, late ? 1 : byKm ? (ev ? 1 - lk / ev : 0.5) : 1 - Math.min(dd, 90) / 90));
    const num = byKm ? Math.abs(lk).toLocaleString("en-US") : String(Math.abs(dd)), unit = byKm ? (late ? "km over" : "km to go") : late ? "days late" : dd === 0 ? "today" : "days to go";
    const short = byKm ? num + " km" : late ? num + " late" : dd === 0 ? "Today" : dd + " day" + (dd === 1 ? "" : "s");
    return { c, u, late, soon, frac, num, unit, short, cls: late ? "late" : soon ? "soon" : "ok", col: late ? "#c4416f" : soon ? "#d99a2b" : "#2f8f74" };
  }).filter(Boolean).sort((a, b) => a.u - b.u);
  const car = $("car"), dots = $("dots");
  const vis = () => [...car.children].filter((x) => x.innerHTML.trim());
  const curI = () => { const V = vis(); if (V.length < 2) return 0; const w = V[1].offsetLeft - V[0].offsetLeft; return Math.max(0, Math.min(V.length - 1, Math.round(car.scrollLeft / w))); };
  const toI = (i) => { const V = vis(); if (V[i]) car.scrollTo({ left: V[i].offsetLeft - V[0].offsetLeft, behavior: "smooth" }); };
  const laySlots = () => {
    [...car.children].forEach((x) => { x.style.display = x.innerHTML.trim() ? "" : "none"; });
    const V = vis(); car.classList.toggle("one", V.length < 2);
    dots.innerHTML = V.length < 2 ? "" : V.map((_, i) => `<button class="${i === curI() ? "on" : ""}" data-i="${i}" aria-label="Card ${i + 1}"></button>`).join("");
  };
  car.addEventListener("scroll", () => { const i = curI(); dots.querySelectorAll("button").forEach((d, k) => d.classList.toggle("on", k === i)); }, { passive: true });
  dots.onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) toI(+b.dataset.i); };
  car.onkeydown = (e) => { if (e.key === "ArrowRight") { e.preventDefault(); toI(curI() + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); toI(curI() - 1); } };
  const drawCare = () => {
    const L = careList();
    if (!L.length) { careBox.innerHTML = ""; laySlots(); return; }
    const h = L[0], n = L.length - 1;
    careBox.innerHTML = `<div class="card chc" data-care><div class="ch"><b>Care &amp; Renewals</b><span class="meta" aria-hidden="true">›</span></div><div class="rw"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="none" stroke="var(--hl)" stroke-width="2.8"/><circle cx="18" cy="18" r="15" fill="none" stroke="${h.col}" stroke-width="2.8" pathLength="100" stroke-dasharray="${Math.round(h.frac * 100)} 100" stroke-linecap="round"/></svg><div class="cn"><div><b class="cl-${h.cls}">${esc(h.num)}</b><span>${esc(h.unit)}</span></div></div></div><div class="cnm">${esc(h.c.name)}</div><div class="cmore">${n > 0 ? "+" + n + " more coming up" : "All up to date"}</div></div>`;
    laySlots();
  };
  careBox.onclick = () => { try { sessionStorage.setItem("moreSub", "Care & Renewals"); } catch (e) {} go({ tab: "more" }); };
  const resBox = $("resBox");
  const rmny = (n) => "RM " + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
  const drawRes = () => {
    const R = D.savings.filter((g) => g.kind !== "p");
    if (!R.length) { resBox.innerHTML = ""; laySlots(); return; }
    const total = R.reduce((a, g) => a + Math.max(0, Number(g.saved || 0)), 0);
    const dleft = (g) => (g.tdate ? Math.round((parse(g.tdate) - parse(td)) / 864e5) : null);
    const top = R.slice().sort((a, b) => { const x = dleft(a), y = dleft(b), ax = x != null && x >= 0, ay = y != null && y >= 0; if (ax && ay) return x - y; if (ax) return -1; if (ay) return 1; return Number(b.saved || 0) - Number(a.saved || 0); }).slice(0, 2);
    resBox.innerHTML = `<div class="card rsv" data-res><div class="ch"><b>Reserve</b><span class="meta" aria-hidden="true">›</span></div><div class="tot">${rmny(total)}</div><div class="meta">balance across ${R.length} goal${R.length > 1 ? "s" : ""}</div>${top.map((g) => { const sv = Math.max(0, Number(g.saved || 0)), tg = Number(g.target || 0), d = dleft(g); return `<div class="rr"><div class="rl"><span>${esc(g.name)}</span><span>${rmny(sv)}</span></div><div class="bar2"><i style="width:${tg ? Math.min(100, (sv / tg) * 100) : 0}%"></i></div>${g.kind === "t" && d != null && d >= 0 ? `<div class="cdn">${d} day${d === 1 ? "" : "s"} to go</div>` : ""}</div>`; }).join("")}</div>`;
    laySlots();
  };
  resBox.onclick = () => go({ tab: "bills", seg: "Savings" });

  /* coming up */
  const upBox = $("upBox");
  const nxt = (e) => {
    if (!e.date) return null;
    const t0 = parse(td); let d = parse(e.date);
    if (e.yr) { d = new Date(t0.getFullYear(), d.getMonth(), d.getDate()); if (d < t0) d = new Date(t0.getFullYear() + 1, d.getMonth(), d.getDate()); }
    return d >= t0 ? d : null;
  };
  const drawUp = () => {
    const L = D.events.map((e) => ({ e, d: nxt(e) })).filter((o) => o.d).sort((a, b) => a.d - b.d);
    if (!L.length) { upBox.innerHTML = '<p class="muted">Nothing coming up.</p>'; return; }
    upBox.innerHTML = L.slice(0, 3).map(({ e, d }) => `<div class="row" data-day="${iso(d)}"><div class="ico" style="color:${OC[e.who] || OC.both}">${svg(e.icon === "cake" ? "cake" : e.icon || "plans")}</div><div class="t"><b>${esc(e.title)}</b>${meta(dayLabel(iso(d)), NAMES[e.who], e.time, e.place)}</div></div>`).join("") + (L.length > 3 ? `<div class="meta" style="padding-top:8px">+${L.length - 3} more in Calendar</div>` : "");
  };
  upBox.onclick = (e) => { const r = e.target.closest("[data-day]"); if (r) go({ tab: "plans", seg: "Calendar", day: r.dataset.day }); };

  Object.keys(D).forEach((c) => offs.push(onSnapshot(collection(db, c), (s) => { D[c] = s.docs.map((d) => ({ id: d.id, ...d.data() })); if (q) drawSearch(); if (c === "events") drawUp(); if (c === "care") drawCare(); if (c === "savings") drawRes(); }, () => {})));
  drawUp(); drawCare(); drawRes();

  return () => offs.forEach((f) => f && f());
}

export default { mount };
