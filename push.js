import { doc, setDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
const APP = "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js", MSGJS = "https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging.js";
const lib = async () => { const [a, m] = await Promise.all([import(APP), import(MSGJS)]); return { ...m, getApp: a.getApp }; };
import { db, myKey } from "./core.js";
import { VAPID_KEY } from "./push-config.js";

const KEY = "pushTok";
const saved = () => { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } };

/* returns: on | off | denied | needinstall | unsupported | unconfigured */
export async function pushState() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (ios && !(navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches))) return "needinstall";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  if (!VAPID_KEY) return "unconfigured";
  if (Notification.permission === "denied") return "denied";
  return Notification.permission === "granted" && saved() ? "on" : "off";
}

const MSG = {
  needinstall: "Add the app to your Home Screen first",
  unsupported: "This phone cannot receive notifications",
  unconfigured: "Push is not set up yet",
  denied: "Allow notifications to turn this on"
};

export async function enablePush() {
  const st = await pushState();
  if (MSG[st]) return MSG[st];
  try {
    const L = await lib();
    if (!(await L.isSupported())) return MSG.unsupported;
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return MSG.denied;
    const reg = await navigator.serviceWorker.register("./firebase-messaging-sw.js", { scope: "./firebase-cloud-messaging-push-scope" });
    await navigator.serviceWorker.ready;
    const token = await L.getToken(L.getMessaging(L.getApp()), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
    if (!token) return "Could not turn on notifications";
    await setDoc(doc(db, "pushTokens", token), { token, who: myKey(), at: serverTimestamp(), ua: navigator.userAgent.slice(0, 120) });
    try { localStorage.setItem(KEY, token); } catch (e) { /* ignore */ }
    return "Notifications are on";
  } catch (e) {
    console.error(e);
    return "Could not turn on notifications";
  }
}

export async function disablePush() {
  const tok = saved();
  try {
    if (tok) await deleteDoc(doc(db, "pushTokens", tok));
    try { const L = await lib(); await L.deleteToken(L.getMessaging(L.getApp())); } catch (e) { /* ignore */ }
    localStorage.removeItem(KEY);
  } catch (e) { console.error(e); }
  return "Notifications are off";
}

/* keeps this phone's token fresh each time the app opens */
export async function refreshPush() {
  try {
    if ((await pushState()) !== "on") return;
    const reg = await navigator.serviceWorker.register("./firebase-messaging-sw.js", { scope: "./firebase-cloud-messaging-push-scope" });
    const L = await lib();
    const token = await L.getToken(L.getMessaging(L.getApp()), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
    if (token && token !== saved()) { await setDoc(doc(db, "pushTokens", token), { token, who: myKey(), at: serverTimestamp() }); localStorage.setItem(KEY, token); }
  } catch (e) { /* ignore */ }
}
