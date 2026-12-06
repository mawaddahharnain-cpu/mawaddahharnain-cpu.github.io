import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { initializeFirestore, getFirestore, persistentLocalCache, persistentMultipleTabManager } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export let db;
try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
catch (e) { db = getFirestore(app); }

export const PEOPLE = {
  akmal: { name: "Akmal", email: "m.akmal.sainorudin@gmail.com", color: "var(--hb)" },
  mawa: { name: "Mawa", email: "mawaddah.harnain@gmail.com", color: "var(--ac)" }
};
export const ALLOWED = Object.values(PEOPLE).map((p) => p.email);
export const personByEmail = (e) => Object.keys(PEOPLE).find((k) => PEOPLE[k].email === String(e || "").toLowerCase());
export const myKey = () => personByEmail(auth.currentUser && auth.currentUser.email) || "mawa";

export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const meta = (...a) => { const x = a.filter(Boolean); return `<div class="meta">${x.map((t, i) => `<span>${esc(t)}${i < x.length - 1 ? " ·" : ""}</span>`).join(" ")}</div>`; };

const P = {
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  tasks: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  plans: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  bills: '<rect x="2" y="6" width="20" height="13" rx="3"/><path d="M2 11h20"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  tick: '<path d="M5 12l5 5 9-10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>'
};
export const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n] || ""}</svg>`;

/* ---- dates (all in the phone's local time) ---- */
const pad = (n) => String(n).padStart(2, "0");
const DN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
export const parse = (s) => { const [a, b, c] = s.split("-").map(Number); return new Date(a, b - 1, c); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const addMonths = (s, n) => { const d = parse(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
export const dayLabel = (s) => { const d = parse(s); return `${DN[d.getDay()]} ${d.getDate()} ${MN[d.getMonth()]}`; };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

/* ---- theme ---- */
export const getTheme = () => { try { return localStorage.getItem("theme") || "auto"; } catch (e) { return "auto"; } };
export function setTheme(m) {
  try { localStorage.setItem("theme", m); } catch (e) {}
  const dark = m === "dark" || (m === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

/* ---- small pieces of UI ---- */
let tt;
export function toast(msg) { const t = $("toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2200); }
let openedAt = 0;
export function openSheet(html) { $("sheet").innerHTML = html; $("sheet").classList.add("on"); $("shade").classList.add("on"); openedAt = Date.now(); }
export function closeSheet() { $("sheet").classList.remove("on"); $("shade").classList.remove("on"); }
$("shade").addEventListener("click", () => { if (Date.now() - openedAt > 450) closeSheet(); });
$("sheet").addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeSheet(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeSheet(); $("dlg").classList.remove("on"); } });

export function confirmBox({ title, msg, ok = "Yes, remove", cancel = "Keep it" }) {
  return new Promise((resolve) => {
    const d = $("dlg");
    d.innerHTML = `<div class="dbox"><div class="ico" style="margin:0 auto 10px;color:#c9344f;background:rgba(201,52,79,.14)">${icon("trash")}</div><h3>${esc(title)}</h3><p class="muted" style="margin:0 0 16px">${esc(msg)}</p><div class="acts" style="justify-content:center"><button class="btn ghost" data-no>${esc(cancel)}</button><button class="btn" style="background:#c9344f" data-yes>${esc(ok)}</button></div></div>`;
    d.classList.add("on");
    const done = (v) => { d.classList.remove("on"); d.innerHTML = ""; resolve(v); };
    d.querySelector("[data-no]").onclick = () => done(false);
    d.querySelector("[data-yes]").onclick = () => done(true);
  });
}

/* ---- form helpers ---- */
export const field = (label, control) => `<div class="f"><label class="fl">${esc(label)}</label>${control}</div>`;
export const chips = (id, opts, sel) => `<div class="chips" id="${id}">${opts.map(([v, l]) => `<button type="button" class="pill ${v === sel ? "on" : ""}" data-v="${esc(v)}">${esc(l)}</button>`).join("")}</div>`;
export const chipValue = (id) => { const e = document.querySelector(`#${id} .on`); return e ? e.dataset.v : ""; };
document.addEventListener("click", (e) => {
  const b = e.target.closest(".chips .pill"); if (!b) return;
  [...b.parentNode.children].forEach((x) => x.classList.remove("on")); b.classList.add("on");
});

/* ---- swipe left to delete, double tap to edit (rows are .swc with data-id) ---- */
export function gestures(root, h) {
  let el = null, x0 = 0, y0 = 0, dx = 0, moved = false, vert = false, last = 0, lastId = "", onBtn = false;
  root.addEventListener("touchstart", (e) => {
    el = e.target.closest(".swc"); if (!el) return;
    onBtn = !!e.target.closest("button,a,input,select,textarea");
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; moved = false; vert = false;
  }, { passive: true });
  root.addEventListener("touchmove", (e) => {
    if (!el) return;
    const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
    if (!moved) { if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { vert = true; return; } if (Math.abs(mx) <= 6) return; moved = true; }
    if (vert) return;
    dx = Math.min(0, Math.max(-110, mx));
    el.classList.add("drag"); const c = el.firstElementChild; c.style.transition = "none"; c.style.transform = `translateX(${dx}px)`;
  }, { passive: true });
  root.addEventListener("touchend", () => {
    const r = el; if (!r) return; el = null;
    r.classList.remove("drag"); const c = r.firstElementChild; c.style.transition = "transform .2s"; c.style.transform = "";
    const id = r.dataset.id;
    if (dx < -70) { last = 0; h.del && h.del(id); }
    else if (!moved && !vert && !onBtn) { const n = Date.now(); if (n - last < 320 && lastId === id) { last = 0; h.edit && h.edit(id); } else { last = n; lastId = id; } }
  });
  root.addEventListener("dblclick", (e) => { const r = e.target.closest(".swc"); if (r && !e.target.closest("button")) h.edit && h.edit(r.dataset.id); });
}
