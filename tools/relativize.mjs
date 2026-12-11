// Gör alla interna länkar i docs relativa och pekar mappar på index.html.
// Då fungerar sajten direkt från filsystemet (file://), från en S3-bucket
// (även REST-endpointen utan "index document") och bakom CloudFront.
//
// Körs automatiskt efter varje Eleventy-bygge (se eleventy.config.js).
import { readdir, readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";

const SKIP_DIRS = new Set(["presentationer"]); // presentationer publiceras orörda
// 404-sidan visas av webbservern på vilken adress som helst, så där kan länkarna inte vara
// relativa. De får i stället sajtens bas framför sig (t.ex. /magello.se på GitHub Pages).
const SKIP_FILES = new Set(["404.html"]);

async function* walk(dir, root) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (dir === root && SKIP_DIRS.has(e.name)) continue;
      yield* walk(p, root);
    } else if (e.name.endsWith(".html") && !(dir === root && SKIP_FILES.has(e.name))) {
      yield p;
    }
  }
}

async function isDir(p) {
  try { return (await stat(p)).isDirectory(); } catch { return false; }
}

export async function relativize(outDir, basePath = "") {
  const root = path.resolve(outDir);
  let files = 0;
  for await (const file of walk(root, root)) {
    const fromDir = path.dirname(file);
    let html = await readFile(file, "utf8");

    const rel = async (url) => {
      // Bara rotrelativa URL:er (/...), inte protokollrelativa (//...).
      if (!url.startsWith("/") || url.startsWith("//")) return url;
      const m = url.match(/^([^?#]*)([?#].*)?$/);
      let p = decodeURI(m[1]);
      const suffix = m[2] || "";
      const abs = path.join(root, p);
      if (p.endsWith("/") || (await isDir(abs))) p = path.posix.join(p, "index.html");
      let r = path.relative(fromDir, path.join(root, p)).split(path.sep).join("/");
      if (!r) r = "index.html";
      return encodeURI(r) + suffix;
    };

    const jobs = [];
    const collect = (re, fn) => html.replace(re, (...a) => { jobs.push(fn(...a)); return a[0]; });

    // href, src, poster, action
    collect(/\b(href|src|poster|action)="([^"]*)"/g, async (all, attr, url) => [all, `${attr}="${await rel(url)}"`]);
    // srcset
    collect(/\bsrcset="([^"]*)"/g, async (all, set) => {
      const parts = await Promise.all(set.split(",").map(async (s) => {
        const [u, ...rest] = s.trim().split(/\s+/);
        return [await rel(u), ...rest].join(" ");
      }));
      return [all, `srcset="${parts.join(", ")}"`];
    });
    // url(...) i style-attribut och <style>
    collect(/url\((['"]?)(\/[^)'"]+)\1\)/g, async (all, q, url) => [all, `url(${q}${await rel(url)}${q})`]);
    // <meta http-equiv="refresh" content="0; url=/x/">
    collect(/(content="\d+;\s*url=)(\/[^"]*)"/g, async (all, pre, url) => [all, `${pre}${await rel(url)}"`]);

    const pairs = await Promise.all(jobs);
    const map = new Map(pairs.filter(([a, b]) => a !== b));
    if (map.size) {
      html = html.replace(
        new RegExp([...map.keys()].sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g"),
        (k) => map.get(k),
      );
    }
    await writeFile(file, html);
    files++;
  }

  const base = basePath.replace(/\/$/, "");
  if (base) {
    for (const name of SKIP_FILES) {
      const file = path.join(root, name);
      let html;
      try { html = await readFile(file, "utf8"); } catch { continue; }
      const pre = (u) => (u.startsWith("/") && !u.startsWith("//") ? base + u : u);
      html = html
        .replace(/\b(href|src|poster|action)="([^"]*)"/g, (_, a, u) => `${a}="${pre(u)}"`)
        .replace(/\bsrcset="([^"]*)"/g, (_, set) => `srcset="${set.split(",").map((x) => {
          const [u, ...r] = x.trim().split(/\s+/); return [pre(u), ...r].join(" "); }).join(", ")}"`)
        .replace(/url\((['"]?)(\/[^)'"]+)\1\)/g, (_, q, u) => `url(${q}${pre(u)}${q})`);
      await writeFile(file, html);
    }
  }
  return files;
}
