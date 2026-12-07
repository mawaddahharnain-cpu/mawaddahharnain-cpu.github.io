import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, myKey, toast } from "./core.js";

/* one hidden file input that stays inside the page (iPhone drops inputs that are not attached) */
let fi = null;
function input() {
  if (fi && document.body.contains(fi)) return fi;
  fi = document.createElement("input");
  fi.type = "file"; fi.accept = "image/*";
  fi.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0";
  document.body.appendChild(fi);
  return fi;
}

function compress(file, max) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      try {
        const s = Math.min(img.width, img.height), c = document.createElement("canvas");
        c.width = c.height = max;
        c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, max, max);
        URL.revokeObjectURL(url);
        res(c.toDataURL("image/jpeg", 0.82));
      } catch (e) { rej(e); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("bad image")); };
    img.src = url;
  });
}

/* docId: "wedding" | "akmal" | "mawa" */
export function pickPhoto(docId) {
  const el = input();
  el.value = "";
  el.onchange = async () => {
    const f = el.files && el.files[0];
    if (!f) return;
    toast("Saving photo...");
    try {
      const data = await compress(f, 480);
      await setDoc(doc(db, "photos", docId), { data, by: myKey(), at: serverTimestamp() });
      toast("Photo saved");
    } catch (e) {
      const m = String((e && e.code) || (e && e.message) || e);
      if (m.includes("permission")) toast("Not allowed. Add the photos rule in Firebase.");
      else if (m.includes("bad image")) toast("Could not read that photo. Try another one.");
      else toast("Could not save the photo. Try again.");
    }
  };
  el.click();
}

/* pick a photo and give back a small picture as text (for items); null if nothing was chosen */
export function choosePhoto(max = 240) {
  return new Promise((resolve) => {
    const el = input();
    el.value = "";
    el.onchange = async () => {
      const f = el.files && el.files[0];
      if (!f) { resolve(null); return; }
      try { resolve(await compress(f, max)); } catch (e) { toast("Could not read that photo. Try another one."); resolve(null); }
    };
    el.click();
  });
}
