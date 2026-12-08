import { onAuthStateChanged, signInWithPopup, signOut, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { auth, ALLOWED, PEOPLE, personByEmail, $, esc, icon, today, daysBetween, getTheme, setTheme, chips, toast } from "./core.js";

/* shows any hidden error as a red box, so we can see what is wrong */
(function () {
  const show = (m) => { try { let d = document.getElementById("errbox"); if (!d) { d = document.createElement("div"); d.id = "errbox"; d.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#b3261e;color:#fff;font:12px/1.4 monospace;padding:10px;border-radius:10px;max-height:40vh;overflow:auto;white-space:pre-wrap"; document.body.appendChild(d); } d.textContent += String(m).slice(0, 300) + "\n"; } catch (e) { /* ignore */ } };
  window.addEventListener("error", (e) => show("Error: " + e.message + " (" + String(e.filename || "").split("/").pop() + ":" + e.lineno + ")"));
  window.addEventListener("unhandledrejection", (e) => show("Problem: " + (e.reason && (e.reason.stack || e.reason.message) || e.reason)));
})();
/* card cascade: when a tab opens, its cards appear one after another */
(function () {
  if (document.getElementById("cascade-css")) return;
  const st = document.createElement("style"); st.id = "cascade-css";
  const sel = (n) => `#view.enter>*:nth-child(${n}),#view.enter>div:only-child>*:nth-child(${n})`;
  st.textContent = `@keyframes casc{from{opacity:0;transform:translateY(18px) scale(.98)}to{opacity:1;transform:none}}
#view.enter>*,#view.enter>div:only-child>*{animation:casc .42s cubic-bezier(.2,.8,.2,1) both;animation-delay:.3s}
#view.enter>div:only-child{animation:none}
` + [0, .05, .1, .15, .2, .25].map((d, i) => `${sel(i + 1)}{animation-delay:${d}s}`).join("\n") + `
@media (prefers-reduced-motion:reduce){#view.enter>*,#view.enter>div:only-child>*{animation:none}}`;
  document.head.appendChild(st);
})();
let enterT = null;
function cascade(view) {
  clearTimeout(enterT);
  view.classList.remove("enter"); void view.offsetWidth; view.classList.add("enter");
  enterT = setTimeout(() => view.classList.remove("enter"), 900);
}
const START = "2026-09-06";
const TABS = [["home", "Home"], ["tasks", "Tasks"], ["plans", "Plans"], ["bills", "Bills"], ["more", "More"]];
const mods = {};
let tab = "home", cleanup = null;

function show(which) { for (const id of ["loading", "login", "app"]) $(id).hidden = id !== which; }
function say(t) { $("msg").textContent = t; }

$("signin").addEventListener("click", async () => {
  say("");
  try {
    const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
    await signInWithPopup(auth, p);
  } catch (e) {
    const t = {
      "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups for this site and try again.",
      "auth/popup-closed-by-user": "The sign-in window was closed. Try again.",
      "auth/cancelled-popup-request": "Try again.",
      "auth/unauthorized-domain": "This address is not allowed in Firebase yet. Tell Claude.",
      "auth/network-request-failed": "No connection. Check your internet and try again."
    };
    say(t[e.code] || "Could not sign in (" + (e.code || "unknown") + ").");
  }
});

let started = false;
import("./i18n.js").then((m) => m.startI18n()).catch(() => {});
onAuthStateChanged(auth, async (user) => {
  if (!user) { started = false; if (cleanup) { cleanup(); cleanup = null; } show("login"); return; }
  const email = (user.email || "").toLowerCase();
  if (!user.emailVerified || !ALLOWED.includes(email)) {
    await signOut(auth); show("login"); say("This is a private app. That Google account is not allowed."); return;
  }
  if (started) return; started = true;
  try {
  for (const k of ["tasks", "plans", "bills", "more", "home"]) { try { mods[k] = (await import("./" + k + ".js")).default; } catch (e) { console.error(k, e); const b = document.getElementById("errbox") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "errbox", style: "position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#b3261e;color:#fff;font:12px monospace;padding:10px;border-radius:10px;white-space:pre-wrap" })); b.textContent += "Could not load " + k + ".js: " + (e && e.message) + "\n"; } }
  buildNav(); go(tab); show("app"); setTimeout(() => import("./push.js").then((p) => p.refreshPush()).catch(() => {}), 3000);
  } catch (e) { started = false; show("login"); say("Signed in, but the app failed to open: " + (e && e.message || e)); console.error(e); }
});

function buildNav() {
  $("nav").innerHTML = TABS.map(([k, l]) => `<button data-tab="${k}">${icon(k)}${l}</button>`).join("");
  $("nav").onclick = (e) => { const b = e.target.closest("[data-tab]"); if (b) go(b.dataset.tab); };
}

function greet() {
  const h = new Date().getHours();
  return h >= 5 && h < 12 ? "Good Morning!" : h >= 12 && h < 17 ? "Good Afternoon!" : h >= 17 && h < 21 ? "Good Evening!" : "Good Night!";
}

function go(k) {
  tab = k;
  if (cleanup) { cleanup(); cleanup = null; }
  [...$("nav").children].forEach((b) => b.classList.toggle("on", b.dataset.tab === k));
  const view = $("view"), m = mods[k];
  view.innerHTML = "";
  if (k === "home") cleanup = mods.home && mods.home.mount ? mods.home.mount(view) : home(view);
  else if (m && m.render) cleanup = m.render(view) || null;
  else if (k === "more") cleanup = moreFallback(view);
  else view.innerHTML = `<h1>${esc(TABS.find((t) => t[0] === k)[1])}</h1><div class="card"><p class="muted">Coming soon. We will build this one next.</p></div>`;
  const fab = m && m.fab;
  $("fabwrap").innerHTML = fab ? `<button class="btn fab" aria-label="${esc(fab.label)}">${icon("plus")}</button>` : "";
  if (fab) $("fabwrap").firstChild.onclick = fab.run;
  $("app").classList.toggle("has-fab", !!fab);
  window.scrollTo(0, 0);
  cascade(view);
}

function home(view) {
  view.innerHTML = `<header class="hdr"><div class="gt">${greet()}</div><h1 class="nm">Akmal &amp; Mawaddah</h1></header>
  <section class="hero"><div class="ph">${icon("cam")}</div><div class="big">${daysBetween(START, today())}</div><div class="hl">days together</div><div class="hs">Since 6 Sep 2026</div></section>
  <h2>Today</h2><div class="card" id="todayBox"></div>`;
  const box = $("todayBox");
  if (mods.tasks && mods.tasks.mountToday) return mods.tasks.mountToday(box);
  box.innerHTML = '<p class="muted">Tasks are coming soon.</p>';
  return null;
}

function moreFallback(view) {
  const me = personByEmail(auth.currentUser.email), t = getTheme();
  view.innerHTML = `<h1>More</h1><div class="card"><b>${esc(PEOPLE[me].name)}</b><div class="meta">${esc(auth.currentUser.email)}</div></div>
  <div class="card"><div class="fl">Theme</div>${chips("th", [["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]], t)}</div>
  <div class="card"><button class="btn ghost" id="out">Sign out</button></div>`;
  $("th").onclick = (e) => { const b = e.target.closest(".pill"); if (b) { setTheme(b.dataset.v); toast("Theme changed"); } };
  $("out").onclick = () => signOut(auth);
  return null;
}
window.addEventListener("nav", (e) => {
  const d = e.detail || {}; if (!d.tab) return;
  const m = mods[d.tab]; if (m && m.jump) m.jump(d.seg, d);
  go(d.tab);
});
