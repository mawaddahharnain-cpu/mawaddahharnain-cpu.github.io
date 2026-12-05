import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

const ALLOWED = ["mawaddah.harnain@gmail.com", "m.akmal.sainorudin@gmail.com"];

const auth = getAuth(initializeApp(firebaseConfig));
const $ = (id) => document.getElementById(id);

function show(which) {
  for (const id of ["loading", "login", "home"]) $(id).hidden = id !== which;
}
function say(text) { $("msg").textContent = text; }

$("signin").addEventListener("click", async () => {
  say("");
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    await signInWithPopup(auth, provider);
  } catch (e) {
    const texts = {
      "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups for this site and try again.",
      "auth/popup-closed-by-user": "The sign-in window was closed. Try again.",
      "auth/cancelled-popup-request": "Try again.",
      "auth/unauthorized-domain": "This address is not allowed in Firebase yet. Tell Claude.",
      "auth/network-request-failed": "No connection. Check your internet and try again."
    };
    say(texts[e.code] || "Could not sign in (" + (e.code || "unknown") + ").");
  }
});

$("signout").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, async (user) => {
  if (!user) { show("login"); return; }
  const email = (user.email || "").toLowerCase();
  if (!user.emailVerified || !ALLOWED.includes(email)) {
    await signOut(auth);
    show("login");
    say("This is a private app. That Google account is not allowed.");
    return;
  }
  $("name").textContent = user.displayName || email;
  $("email").textContent = email;
  const photo = user.photoURL || "";
  if (photo.startsWith("https://")) $("photo").src = photo;
  show("home");
});
