// Lägger in cookie-bannern och spårningen (Google Analytics, Upsales) i varje HTML-sida som
// inte redan har den, t.ex. presentationer i content/presentationer/ som kopieras orörda.
// Innehållet kommer från partials/samtycke.njk via den tillfälliga sidan /samtycke-snutt.html,
// så att det finns på ett enda ställe. Länkarna görs relativa, så att sidorna fungerar från disk.
import { readFile, writeFile, readdir, rm } from "node:fs/promises";
import path from "node:path";

const SNUTT = "samtycke-snutt.html";

async function* htmlFiler(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* htmlFiler(p);
    else if (e.name.endsWith(".html")) yield p;
  }
}

export async function samtyckeOverallt(outDir) {
  const root = path.resolve(outDir);
  const snuttFil = path.join(root, SNUTT);
  let snutt;
  try { snutt = (await readFile(snuttFil, "utf8")).trim(); } catch { return 0; }
  await rm(snuttFil);
  if (!snutt) return 0; // ingen spårning inställd

  let antal = 0;
  for await (const fil of htmlFiler(root)) {
    let html = await readFile(fil, "utf8");
    if (html.includes('id="samtycke"')) continue;
    // Omdirigeringssidor visas aldrig; målsidan har redan bannern.
    if (/<meta[^>]+http-equiv="?refresh/i.test(html)) continue;
    const upp = path.relative(path.dirname(fil), root).split(path.sep).join("/");
    const rel = (u) => {
      if (!u.startsWith("/") || u.startsWith("//")) return u;
      let p = u.endsWith("/") ? u + "index.html" : u;
      return (upp ? upp : ".") + p;
    };
    const insats = snutt.replace(/\b(href|src)="([^"]*)"/g, (_, a, u) => `${a}="${rel(u)}"`);
    html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${insats}\n</body>`) : html + "\n" + insats;
    await writeFile(fil, html);
    antal++;
  }
  return antal;
}
