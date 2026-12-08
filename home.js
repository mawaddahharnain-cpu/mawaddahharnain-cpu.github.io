import { pickPhoto } from "./photo.js";
import { collection, doc, onSnapshot, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, PEOPLE, myKey, $, esc, meta, icon, today, iso, parse, dayLabel, daysBetween, toast } from "./core.js";
import tasks from "./tasks.js";
import plans from "./plans.js";
import { mountCycle } from "./cycle.js";
import { NAMES_SVG } from "./names.js";

const START = "2026-09-06";
const QUOTES = [
  ["Among His signs is that He created spouses for you from among yourselves, so you may find peace in them, and He placed love and mercy between you.", "Quran 30:21", "وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً"],
  ["The best of you is the one who is best to his family.", "Hadith, Tirmidhi", "خَيْرُكُمْ خَيْرُكُمْ لِأَهْلِهِ"],
  ["They are a garment for you, and you are a garment for them.", "Quran 2:187", "هُنَّ لِبَاسٌ لَّكُمْ وَأَنتُمْ لِبَاسٌ لَّهُنَّ"],
  ["Our Lord, grant us joy in our spouses and children.", "Quran 25:74", "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ"],
  ["Whoever does not thank people does not thank Allah.", "Hadith, Abu Dawud", "مَنْ لَا يَشْكُرُ النَّاسَ لَا يَشْكُرُ اللَّهَ"],
  ["Make things easy and do not make them difficult.", "Hadith, Bukhari", "يَسِّرُوا وَلَا تُعَسِّرُوا"],
  ["Home is wherever you are.", "A saying for us", ""],
  ["Indeed, with hardship will be ease.", "Quran 94:6", "إِنَّ مَعَ الْعُسْرِ يُسْرًا"],
  ["So remember Me; I will remember you.", "Quran 2:152", "فَاذْكُرُونِي أَذْكُرْكُمْ"],
  ["Indeed, Allah is with the patient.", "Quran 2:153", "إِنَّ اللَّهَ مَعَ الصَّابِرِينَ"],
  ["If you are grateful, I will surely increase you.", "Quran 14:7", "لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ"],
  ["Verily, in the remembrance of Allah do hearts find rest.", "Quran 13:28", "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ"],
  ["Indeed, Allah loves the doers of good.", "Quran 2:195", "إِنَّ اللَّهَ يُحِبُّ الْمُحْسِنِينَ"],
  ["The best of you are those who are best to their wives.", "Hadith, Tirmidhi", "خِيَارُكُمْ خِيَارُكُمْ لِنِسَائِهِمْ"],
  ["A smile for your brother is charity.", "Hadith, Tirmidhi", "تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ"],
  ["The best deeds are those done regularly, even if small.", "Hadith, Bukhari and Muslim", "أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ"],
  ["Whoever is not merciful to others will not be shown mercy.", "Hadith, Bukhari and Muslim", "مَنْ لَا يَرْحَمُ لَا يُرْحَمُ"],
  ["Kindness is not found in anything without beautifying it.", "Hadith, Muslim", "إِنَّ الرِّفْقَ لَا يَكُونُ فِي شَيْءٍ إِلَّا زَانَهُ"],
  ["Speak good words to people.", "Quran 2:83", "وَقُولُوا لِلنَّاسِ حُسْنًا"],
  ["Allah does not burden a soul beyond its capacity.", "Quran 2:286", "لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا"],
  ["Whoever believes in Allah and the Last Day, let him speak good or remain silent.", "Hadith, Bukhari and Muslim", "مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ"]
];
const NAMES = { akmal: "Akmal", mawa: "Mawa", both: "Both" };
const OC = { akmal: "var(--hb)", mawa: "var(--wf)", both: "var(--bo)" };
const P = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0112 7.2a4.2 4.2 0 017.5 2.5C19.5 15.4 12 20 12 20z"/>',
  cake: '<path d="M4 20.5h16v-7.5H4z"/><path d="M4 16.2c1.6 1 3.4 1 5 0s3.4-1 5 0 3.4 1 5 0"/><path d="M12 13V9.5"/><path d="M12 7.2c-.9-.8-.9-1.9 0-3 .9 1.1.9 2.2 0 3z"/>',
  plans: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  star: '<path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/>',
  office: '<rect x="5" y="3.5" width="14" height="17" rx="1.5"/><path d="M9 7.5h1.5M13.5 7.5H15M9 11h1.5M13.5 11H15M10 20.5v-4h4v4"/>',
  plane: '<path d="M10.5 13.5L4 11.5l.8-1.6 7.2.7 4-4.6c.9-1 2.6-1.3 3.1-.6s.1 2.1-.9 3l-4.4 4.1.8 7.1-1.6.9-2.6-6z"/>',
  home: '<path d="M3.5 10.5L12 3.5l8.5 7"/><path d="M5.5 9v11h13V9"/><path d="M10 20v-5.5h4V20"/>',
  tool: '<path d="M14.5 6.5a4 4 0 00-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 005.3-5.3l-2.4 2.4-2.4-.6-.6-2.4z"/>',
  wallet: '<rect x="3.5" y="6" width="17" height="13" rx="3"/><path d="M3.5 10h17M16 14.5h1.5"/>',
  cup: '<path d="M4.5 9h12v4.5a6 6 0 01-6 6 6 6 0 01-6-6z"/><path d="M16.5 10.5h1.5a2.2 2.2 0 010 4.5h-1.6M8.5 3.5v3M12.5 3.5v3"/>'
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
.q{font:600 17px/1.45 Fraunces,Georgia,serif;margin:6px 0 8px}.q3{border-inline-start:4px solid var(--ac);border-radius:6px 22px 22px 6px}.qar{font:21px/1.7 Amiri,"Noto Naskh Arabic",serif;text-align:right;color:var(--ac);margin:8px 0 2px}.qf{display:flex;justify-content:space-between;align-items:center;gap:8px}.qf .lkb{margin:0}.qst{font-size:12px;margin-top:6px}
.ql{display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap}
.lkb{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--hl);background:transparent;color:var(--mu);border-radius:999px;padding:8px 10px;font:500 13px 'DM Sans',sans-serif}.lkb svg{width:15px;height:15px}.lkb.on{color:var(--ac);border-color:var(--ac);background:var(--tint)}.lkb.on svg{fill:currentColor}
.fu{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-bottom:10px}.fu .sl{display:flex;min-width:0}.fu .sl.full,.fu .sl.solo{grid-column:1/-1}
.fu .card{margin:0;flex:1;min-width:0;min-height:210px;padding:14px;display:flex;flex-direction:column;justify-content:space-between}
.fu .full .card{min-height:0;display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:12px;align-items:end}.fu .full .card>.ch{grid-column:1/-1}.fu .full .card .big{font-size:40px;margin:6px 0 2px}.fu .full .card .cbtn{width:auto;margin:0;padding:10px 14px;white-space:nowrap}
.dts{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none;margin:0 -16px;padding:2px 16px 6px;scroll-padding-inline:16px}.dts::-webkit-scrollbar{display:none}.dts .dc{flex:0 0 136px;margin:0;padding:12px;scroll-snap-align:start;cursor:pointer;display:flex;flex-direction:column}.dtl{width:50px;height:54px;border-radius:14px;background:var(--tint);display:grid;place-content:center;text-align:center;line-height:1;margin-bottom:8px}.dtl b{font:600 21px Fraunces,Georgia,serif;display:block}.dtl small{font-size:10.5px;font-weight:700;margin-top:2px;display:block}.dc .dn{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;line-height:1.3;margin-bottom:2px}.dc.more{justify-content:center;align-items:center;text-align:center}.dc.more b{font:600 26px Fraunces,Georgia,serif;color:var(--ac)}
.fu .ch{align-items:flex-start;gap:6px}.fu .ch b{font-size:15px;line-height:1.2;padding-top:6px;min-width:0}
#upBox .row{cursor:pointer}
.chc,.rsv{cursor:pointer}
.chc .rw{position:relative;width:104px;height:104px;margin:8px auto 6px}.chc .rw svg{width:104px;height:104px;display:block;transform:rotate(-90deg)}.chc .cn{position:absolute;inset:0;display:grid;place-items:center;text-align:center;line-height:1}.chc .cn b{display:block;font:600 26px Fraunces,Georgia,serif}.chc .cn span{display:block;font-size:10.5px;color:var(--mu);margin-top:3px}
.chc .cnm{font-size:13.5px;font-weight:700;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chc .cmore{font-size:12px;color:var(--mu);text-align:center;margin-top:auto;padding-top:8px}
.rsv .tot{font:600 24px Fraunces,Georgia,serif;line-height:1.1;margin-top:8px}.rsv .rr{margin-top:10px}.rsv .rl{display:flex;justify-content:space-between;gap:6px;font-size:12.5px}.rsv .rl span:first-child{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}.rsv .bar2{height:6px;border-radius:99px;background:var(--hl);overflow:hidden;margin-top:4px}.rsv .bar2 i{display:block;height:100%;background:var(--ac)}.rsv .cdn{font-size:11.5px;color:var(--ac);margin-top:3px}
.cl-late{color:#c4416f}.cl-soon{color:#b8741a}.cl-ok{color:#2f8f74}`;
  document.head.appendChild(s);
}

if (!document.getElementById("home-css2")) {
  const s = document.createElement("style"); s.id = "home-css2";
  s.textContent = `.upr{display:flex;gap:14px;align-items:center;padding:12px 0;border-top:1px solid var(--hl);cursor:pointer}.upr:first-child{border:0}.upr .t{flex:1;min-width:0}.upr .t b{display:block;font-size:15.5px;overflow-wrap:anywhere}
.uwho{display:block;font-size:12px;font-weight:700;color:var(--mu)}
.udb{position:relative;width:48px;height:52px;border-radius:14px;display:grid;place-content:center;text-align:center;line-height:1;flex:none;color:var(--tx);box-shadow:inset 0 1px 0 rgba(255,255,255,.9)}
.udb b{font:600 20px Fraunces,Georgia,serif;display:block}.udb small{font-size:10.5px;font-weight:700;color:var(--mu);display:block;margin-top:2px}
.udb.akmal{background:linear-gradient(145deg,color-mix(in srgb,var(--hb) 22%,#fff),color-mix(in srgb,var(--hb) 34%,#fff))}
.udb.mawa{background:linear-gradient(145deg,color-mix(in srgb,var(--wf) 20%,#fff),color-mix(in srgb,var(--wf) 32%,#fff))}
.udb.both{background:linear-gradient(145deg,color-mix(in srgb,var(--hb) 24%,#fff),color-mix(in srgb,var(--bo) 26%,#fff),color-mix(in srgb,var(--wf) 24%,#fff))}
:root[data-theme=dark] .udb{box-shadow:inset 0 1px 0 rgba(255,255,255,.25)}
:root[data-theme=dark] .udb.akmal{background:linear-gradient(145deg,color-mix(in srgb,var(--hb) 40%,transparent),color-mix(in srgb,var(--hb) 26%,transparent))}
:root[data-theme=dark] .udb.mawa{background:linear-gradient(145deg,color-mix(in srgb,var(--wf) 40%,transparent),color-mix(in srgb,var(--wf) 26%,transparent))}
:root[data-theme=dark] .udb.both{background:linear-gradient(145deg,color-mix(in srgb,var(--hb) 36%,transparent),color-mix(in srgb,var(--bo) 36%,transparent),color-mix(in srgb,var(--wf) 36%,transparent))}
.ubg{position:absolute;right:-7px;top:-7px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--bg);box-shadow:0 2px 6px rgba(0,0,0,.12),inset 0 0 0 1px var(--cb);color:var(--tx)}.ubg svg{width:12px;height:12px;stroke-width:1.5}
.ucd{flex:none;font-size:12px;font-weight:700;padding:6px 11px;border-radius:99px;color:var(--nv);background:color-mix(in srgb,var(--nv) 13%,transparent);box-shadow:var(--in);white-space:nowrap}
:root[data-theme=dark] .ucd{color:#c9c2ff;background:color-mix(in srgb,var(--nv) 28%,transparent)}
.hdr .gt{display:inline-block;font:500 13.5px 'DM Sans',sans-serif;color:var(--mu);padding:6px 12px;border-radius:999px;border:1px solid var(--cb);background:linear-gradient(160deg,var(--gl),transparent),var(--card);box-shadow:var(--in);margin-bottom:8px}
.search.sunk{display:flex;gap:10px;align-items:center;color:var(--mu);margin-bottom:12px;padding:12px 16px;border-radius:18px;background:var(--hl);box-shadow:inset 0 2px 6px rgba(0,0,0,.06)}
.hero{color:var(--tx);border:1px solid var(--cb);background:radial-gradient(60% 55% at 50% 30%,color-mix(in srgb,var(--nv) 18%,transparent),transparent 70%),radial-gradient(40% 40% at 20% 80%,color-mix(in srgb,var(--ca) 16%,transparent),transparent 70%),radial-gradient(40% 40% at 80% 80%,color-mix(in srgb,var(--cm) 14%,transparent),transparent 70%),linear-gradient(160deg,var(--gl),transparent 55%),var(--card);backdrop-filter:blur(26px) saturate(1.8);-webkit-backdrop-filter:blur(26px) saturate(1.8)}
.qc3{text-align:center;padding:20px}.qar3{font:28px/1.7 Amiri,"Noto Naskh Arabic",serif;color:var(--ac);margin:0 0 6px}.qen3{font-size:14px;line-height:1.5;color:var(--mu)}.qc3 .q{margin:0}
.qc3 .qf{margin-top:14px}.qsrc{font-size:12.5px;padding:6px 11px;border-radius:999px;background:linear-gradient(160deg,var(--gl),transparent),var(--card);box-shadow:var(--in);color:var(--mu)}.qc3 .qst{text-align:start;font-size:11.5px}
.fu{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}.fu .sl.tall{grid-row:span 2}.fu .sl.tall.solo{grid-column:1/-1;grid-row:auto}.fu .sl.one{grid-row:span 2}
.fu .card{min-height:0}.fu .cyc{background:linear-gradient(160deg,var(--gl),transparent 55%),var(--card)}.fu .cyc .big{font-size:46px}
.bt{cursor:pointer}.bth{display:flex;justify-content:space-between;align-items:center;gap:6px}.bth b{font-size:13.5px}.bti{display:flex}.bti svg{width:17px;height:17px}
.btv{font:600 24px/1.1 Fraunces,Georgia,serif;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bt .meta{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.umore{justify-content:center;gap:4px;padding:12px 0;color:var(--nv);font-size:12.5px;font-weight:700}.umore svg{width:13px;height:13px;stroke-width:1.8}:root[data-theme=dark] .umore{color:#c9c2ff}`;
  document.head.appendChild(s);
}

const greet = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? "Good Morning!" : h >= 12 && h < 17 ? "Good Afternoon!" : h >= 17 && h < 21 ? "Good Evening!" : "Good Night!"; };
const go = (d) => window.dispatchEvent(new CustomEvent("nav", { detail: d }));
const fail = () => toast("Could not save. Check your connection.");

function mount(view) {
  const td = today();
  view.innerHTML = `<header class="hdr"><div class="gt">${greet()}</div><h1 class="nm" aria-label="Akmal &amp; Mawaddah">${NAMES_SVG}</h1></header>
  <div class="search sunk">${svg("search")}<input class="sin" id="hq" placeholder="Search everything" autocomplete="off" enterkeyhint="search" aria-label="Search everything"><button class="x" id="hx" style="visibility:hidden" aria-label="Clear search">✕</button></div><div id="sr"></div>
  <div class="hero"><div class="ph" id="hph" role="button" aria-label="Change wedding photo"></div><div class="big">${daysBetween(START, td)}</div><div class="hl">days together</div><div class="hs">Since 6 Sep 2026</div></div>
  <div id="qbox"></div>
  <div id="wbox"></div>
  <h2>For us</h2>
  <div class="fu" id="car"><div class="sl tall" id="cbox"></div><div class="sl" id="careBox"></div><div class="sl" id="resBox"></div></div>
  <h2>Today</h2><div class="card" id="todayBox"></div>
  <h2>Coming up</h2><div id="upBox"></div>`;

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
    $("qbox").innerHTML = `<div class="card qc3">${qt[2] ? `<div class="qar3" lang="ar" dir="rtl">${esc(qt[2])}</div><div class="qen3">“${esc(qt[0])}”</div>` : `<div class="q">“${esc(qt[0])}”</div>`}<div class="qf"><span class="qsrc">${esc(qt[1])}</span><button class="lkb ${me ? "on" : ""}" data-like aria-label="Like this quote">${svg("heart")}</button></div><div class="meta qst">${st}</div></div>`;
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
  const car = $("car");
  const laySlots = () => {
    [...car.children].forEach((x) => { x.style.display = x.innerHTML.trim() ? "" : "none"; });
    const a = !!careBox.innerHTML.trim(), r = !!resBox.innerHTML.trim();
    $("cbox").classList.toggle("solo", !a && !r);
    careBox.classList.toggle("one", a && !r); resBox.classList.toggle("one", r && !a);
  };
  const drawCare = () => {
    const L = careList();
    if (!L.length) { careBox.innerHTML = ""; laySlots(); return; }
    const h = L[0], n = L.length - 1;
    careBox.innerHTML = `<div class="card bt" data-care><div class="bth"><b>Care</b><span class="bti" style="color:${h.col}">${svg("tool")}</span></div><div class="btv cl-${h.cls}">${esc(h.short)}</div><div class="meta">${esc(h.c.name)}${n > 0 ? " · +" + n + " more" : ""}</div></div>`;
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
    resBox.innerHTML = `<div class="card bt" data-res><div class="bth"><b>Reserve</b><span class="bti" style="color:var(--nv)">${svg("wallet")}</span></div><div class="btv" style="color:var(--nv)">${rmny(total)}</div><div class="meta">${R.length} goal${R.length > 1 ? "s" : ""}</div></div>`;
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
    if (!L.length) { upBox.innerHTML = '<div class="card"><p class="muted">Nothing coming up.</p></div>'; return; }
    const MS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const t0 = parse(td);
    const when = (d) => { const n = Math.round((d - t0) / 864e5); return n <= 0 ? "Today" : n === 1 ? "Tomorrow" : n < 60 ? `in ${n} days` : `in ${Math.round(n / 30)} months`; };
    const row = ({ e, d }) => { const w = OC[e.who] ? e.who : "both"; return `<div class="upr" data-day="${iso(d)}"><span class="udb ${w}"><span><b>${d.getDate()}</b><small>${MS[d.getMonth()].toUpperCase()}</small></span><i class="ubg">${svg(e.icon)}</i></span><div class="t"><b>${esc(e.title)}</b><span class="meta">${esc([WD[d.getDay()] + ", " + d.getDate() + " " + MS[d.getMonth()], e.time].filter(Boolean).join(" · "))}</span><span class="uwho">${NAMES[w]}</span></div><span class="ucd">${when(d)}</span></div>`; };
    upBox.innerHTML = `<div class="card" style="padding:4px 16px">${L.slice(0, 2).map(row).join("")}${L.length > 2 ? `<div class="upr umore" data-day="${iso(L[2].d)}">+${L.length - 2} more in Calendar <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></div>` : ""}</div>`;
  };
  upBox.onclick = (e) => { const r = e.target.closest("[data-day]"); if (r) go({ tab: "plans", seg: "Calendar", day: r.dataset.day }); };

  Object.keys(D).forEach((c) => offs.push(onSnapshot(collection(db, c), (s) => { D[c] = s.docs.map((d) => ({ id: d.id, ...d.data() })); if (q) drawSearch(); if (c === "events") drawUp(); if (c === "care") drawCare(); if (c === "savings") drawRes(); }, () => {})));
  drawUp(); drawCare(); drawRes();

  return () => offs.forEach((f) => f && f());
}

export default { mount };
