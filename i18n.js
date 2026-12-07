import { DICT, PARTS } from "./i18n-dict.js";

export const LANGS = [["en", "English"], ["ms", "Bahasa Melayu"], ["ar", "العربية"]];
export const getLang = () => { try { return localStorage.getItem("lang") || "en"; } catch (e) { return "en"; } };
export function setLang(l) { try { localStorage.setItem("lang", l); } catch (e) { /* ignore */ } location.reload(); }

const lang = getLang();
const D = DICT[lang] || null, P = PARTS[lang] || [];
const seen = new WeakMap(); // text node -> last text we wrote

function tr(raw) {
  if (!D || !raw) return raw;
  const lead = raw.match(/^\s*/)[0], tail = raw.match(/\s*$/)[0], t = raw.trim();
  if (!t) return raw;
  if (D[t]) return lead + D[t] + tail;
  let out = t, hit = false;
  const hasDigit = /\d/.test(t);
  /* dates like "7 Dec" or "Mon 7 Dec" */
  out = out.replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b(?=,? \d)/g, (m) => (D[m] ? (hit = true, D[m]) : m));
  out = out.replace(/(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, (m, d, mo) => (hit = true, d + " " + D[mo]));
  out = out.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})\b/g, (m, mo, y) => (hit = true, D[mo] + " " + y));
  for (const [a, b] of P) {
    if (a.length < 12 && !hasDigit && !t.startsWith(a)) continue;
    const i = out.indexOf(a);
    if (i < 0) continue;
    if (a.length < 12) { const pre = out[i - 1], post = out[i + a.length]; if ((pre && /[A-Za-z]/.test(pre)) || (post && /[A-Za-z]/.test(post))) continue; }
    out = out.split(a).join(b); hit = true;
  }
  return hit ? lead + out + tail : raw;
}

const ATTRS = ["placeholder", "aria-label", "title"];
function fixEl(el) {
  if (el.nodeType !== 1) return;
  if (ATTRS.some((a) => el.hasAttribute && el.hasAttribute(a))) for (const a of ATTRS) { const v = el.getAttribute(a); if (v && !el.__t_a) { const n = tr(v); if (n !== v) el.setAttribute(a, n); } }
  /* keep saved values in English: chips read their own text, options need a value */
  if (el.tagName === "OPTION" && !el.hasAttribute("value")) el.setAttribute("value", el.textContent);
  if (el.classList && el.classList.contains("pill") && el.closest(".chips") && !Object.prototype.hasOwnProperty.call(el, "textContent")) {
    const en = el.textContent;
    Object.defineProperty(el, "textContent", { configurable: true, get() { return en; }, set(v) { Object.getOwnPropertyDescriptor(Node.prototype, "textContent").set.call(this, v); } });
    Object.defineProperty(el, "innerText", { configurable: true, get() { return en; } });
  }
}
function walk(root) {
  if (root.nodeType === 3) { text(root); return; }
  if (root.nodeType !== 1) return;
  const tag = root.tagName;
  if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || tag === "SVG" || tag === "svg") return;
  if (root.closest && root.closest("[data-nt]")) return;
  fixEl(root);
  for (let n = root.firstChild; n; n = n.nextSibling) walk(n);
}
function text(n) {
  if (seen.get(n) === n.data) return;
  const p = n.parentNode;
  if (p && (p.tagName === "TEXTAREA" || p.tagName === "STYLE" || p.tagName === "SCRIPT")) return;
  const v = tr(n.data);
  if (v !== n.data) n.data = v;
  seen.set(n, n.data);
}

export function startI18n() {
  const root = document.documentElement;
  root.lang = lang;
  if (lang === "ar") {
    root.dir = "rtl";
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;600;700&display=swap"; document.head.appendChild(l);
    const s = document.createElement("style");
    s.textContent = "html[lang=ar] body,html[lang=ar] input,html[lang=ar] select,html[lang=ar] textarea,html[lang=ar] button{font-family:'Noto Naskh Arabic','DM Sans',system-ui,sans-serif}html[lang=ar] .swc{direction:ltr}html[lang=ar] .swc>*{direction:rtl}";
    document.head.appendChild(s);
  }
  if (!D) return;
  walk(document.body);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "characterData") text(m.target);
      else m.addedNodes.forEach(walk);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
}
