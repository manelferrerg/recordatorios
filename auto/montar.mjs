// Monta index.html: plantilla + datos públicos + bake + fichas privadas cifradas.
// Uso: CLAVE_WEB=... node auto/montar.mjs preparado.json publico.json plantilla.html bake.json salida.html
import fs from "node:fs";
const [prep, pub, tpl, bake, out] = process.argv.slice(2);
const pw = process.env.CLAVE_WEB || "";
if (pw.length < 12) { console.error("Falta CLAVE_WEB"); process.exit(1); }
const ITER = 600000, c = globalThis.crypto, b64 = u => Buffer.from(new Uint8Array(u)).toString("base64");
const URL1 = s => { const m = String(s || "").match(/https?:\/\/[^\s<>"']+/); return m ? m[0].replace(/[).,;]+$/, "") : undefined; };
const raw = JSON.parse(fs.readFileSync(prep, "utf8"));
const slim = (raw.items || []).filter(i => i && i.title).map(i => {
  const o = { title: String(i.title), list: String(i.list || "") };
  if (i.parent) o.parent = String(i.parent); if (i.done === true || i.done === "true") o.done = true;
  if (i.due) o.due = String(i.due); if (i.time) o.time = String(i.time);
  if (Number(i.priority)) o.priority = Number(i.priority);
  const u = i.url ? String(i.url) : URL1(i.notes); if (u) o.url = u;
  if (i.mt) o.mt = i.mt; if (i.mf) o.mf = i.mf; if (i.top) o.top = 1; return o;
});
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
const base = await c.subtle.importKey("raw", new TextEncoder().encode(pw.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
const key = await c.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const ct = await c.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(slim)));
const D = JSON.parse(fs.readFileSync(pub, "utf8"));
D.enc = { v: 1, n: ITER, s: b64(salt), i: b64(iv), c: b64(ct) };
D.cifrado = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
const esc = s => s.replace(/<\//g, "<\\/");
const html = fs.readFileSync(tpl, "utf8")
  .replace("__DATA__", () => esc(JSON.stringify(D)))
  .replace("__BAKE__", () => esc(JSON.stringify(JSON.parse(fs.readFileSync(bake, "utf8")))));
fs.writeFileSync(out, html);
console.log("index listo:", D.items.length, "públicas,", slim.length, "en las fichas cifradas");
