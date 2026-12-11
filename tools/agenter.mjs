// Skapar llms.txt och llms-full.txt (https://llmstxt.org) för AI-agenter och AI-sökmotorer.
//
//   llms.txt       översikt: vad Magello är och länkar till sajtens sidor, grupperade
//   llms-full.txt  all text på sajten som markdown, en sida i taget
//
// Båda byggs från de färdiga HTML-sidorna i docs/, så att även innehåll från frontmatter
// (block som kontaktkort, tidslinje och tjänster) kommer med. Körs efter varje bygge,
// före relativize.mjs, så att länkarna fortfarande är absoluta.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const GRUPPER = [
  ["Om Magello", (u) => ["/", "/om-oss/", "/kontakta-oss/", "/hur-vi-bedriver-utvecklingsprojekt/",
    "/gaa-med-i-magellos-partnernaetverk/", "/investor-relations/"].includes(u)],
  ["Expertis", (u) => u.startsWith("/expertis/")],
  ["Ramavtal", (u) => u.startsWith("/ramavtal/")],
  ["Case", (u) => u.startsWith("/case/")],
  ["Nyheter", (u) => u.startsWith("/insikter/nyheter/")],
  ["Event", (u) => u.startsWith("/insikter/event/")],
  ["Insikter", (u) => u.startsWith("/insikter")],
  ["Optional", () => true], // policyer m.m. Enligt llms.txt kan agenter hoppa över den här gruppen.
];

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " " };
const avkoda = (s) => s.replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (m, e) =>
  ENT[e] ?? (e[0] === "#" ? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : m));
const meta = (html, re) => avkoda((html.match(re) || [])[1] || "").trim();

// Enkel HTML -> markdown för sidans <main>: rubriker, stycken, listor, länkar, citat.
function tillMarkdown(html, siteUrl) {
  let h = (html.match(/<main[^>]*>([\s\S]*)<\/main>/) || [, ""])[1];
  const abs = (u) => (u.startsWith("/") && !u.startsWith("//") ? siteUrl + u : u);
  h = h
    .replace(/<(script|style|iframe|svg|nav|button)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<img[^>]*>/gi, "")
    .replace(/<h([1-4])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n, t) => `\n\n${"#".repeat(+n)} ${t.replace(/<[^>]+>/g, "").trim()}\n\n`)
    .replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, u, t) => {
      t = t.replace(/<[^>]+>/g, "").trim();
      return !t ? "" : /^#|^javascript:/.test(u) ? t : `[${t}](${abs(u)})`;
    })
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<blockquote[^>]*>/gi, "\n\n> ")
    .replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, "**$2**")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|section|article|aside|ul|ol|blockquote|table|tr|header|footer|figure)>/gi, "\n\n")
    .replace(/<\/t[dh]>/gi, " | ")
    .replace(/<[^>]+>/g, " ");
  return avkoda(h)
    .split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).join("\n")
    .replace(/\n- \n/g, "\n").replace(/\*\*\s*\*\*/g, "")
    .replace(/\n{3,}/g, "\n\n").trim();
}

export async function agenter(outDir, site) {
  const root = path.resolve(outDir);
  const sitemap = await readFile(path.join(root, "sitemap.xml"), "utf8");
  const poster = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)]
    .map(([, loc, lastmod]) => ({ url: loc.slice(site.url.length) || "/", lastmod }));

  const sidor = [];
  for (const p of poster) {
    const html = await readFile(path.join(root, p.url, "index.html"), "utf8");
    sidor.push({
      ...p,
      titel: meta(html, /<title>([^<]*)<\/title>/).replace(/ \| Magello$/, "").replace(/^Magello \| /, ""),
      beskrivning: meta(html, /<meta name="description" content="([^"]*)"/),
      text: tillMarkdown(html, site.url),
    });
  }

  // llms.txt
  const kvar = new Set(sidor);
  const delar = [`# ${site.name}`, `> ${site.description}`,
    "Magello är ett svenskt IT-konsultbolag med kontor i Stockholm, grundat 1996. Sajten är på svenska. " +
    `Hela innehållet som en textfil: ${site.url}/llms-full.txt. Nyheter som flöde: ${site.url}/insikter/nyheter/feed.xml.`];
  for (const [namn, passar] of GRUPPER) {
    let grupp = [...kvar].filter((s) => passar(s.url));
    if (!grupp.length) continue;
    if (grupp.some((s) => s.lastmod)) grupp.sort((a, b) => (b.lastmod || "").localeCompare(a.lastmod || ""));
    grupp.forEach((s) => kvar.delete(s));
    delar.push(`## ${namn}\n\n` + grupp.map((s) =>
      `- [${s.titel}](${site.url}${s.url})${s.beskrivning ? `: ${s.beskrivning}` : ""}`).join("\n"));
  }
  await writeFile(path.join(root, "llms.txt"), delar.join("\n\n") + "\n");

  // llms-full.txt
  const full = [`# ${site.name}`, `> ${site.description}`, ...sidor.map((s) =>
    `---\n\nKälla: ${site.url}${s.url}${s.lastmod ? `\nPublicerad: ${s.lastmod}` : ""}\n\n` +
    (s.text.startsWith("# ") ? s.text : `# ${s.titel}\n\n${s.text}`))];
  await writeFile(path.join(root, "llms-full.txt"), full.join("\n\n") + "\n");
  return sidor.length;
}
