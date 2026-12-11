// Eleventy-konfiguration för Magellos statiska webbplats.
//
//   npm start      bygg och förhandsgranska på http://localhost:8080
//   npm run build  bygg till docs/
//
// Innehållet ligger i content/ som markdown. Se README.md.
import path from "node:path";
import rssPlugin from "@11ty/eleventy-plugin-rss";
import Image, { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import { minify } from "html-minifier-terser";
import markdownIt from "markdown-it";
import { readFileSync } from "node:fs";
import { agenter } from "./tools/agenter.mjs";
import { samtyckeOverallt } from "./tools/samtycke.mjs";
import { relativize } from "./tools/relativize.mjs";

const md = markdownIt({ html: true, linkify: false, typographer: false });

// Webbplatsens publika adress, används i RSS-flöden och delningsbilder.
// Sätt SITE_URL vid bygge om sajten ska ligga någon annanstans.
const SITE_URL = (process.env.SITE_URL || "https://www.magello.se").replace(/\/$/, "");
// "npm run build" skriver den färdiga sajten till docs/, som ligger i git och går att
// öppna utan Node.js (och kan publiceras direkt med GitHub Pages). "npm start" skriver
// till .dev/ (ignoreras av git), så att utvecklingsservern aldrig rör de färdiga filerna.
// OUTPUT kan sättas för andra byggen, t.ex. testmiljön (npm run build:test -> _test/).
const OUTPUT = process.env.OUTPUT || (process.env.ELEVENTY_RUN_MODE === "build" ? "docs" : ".dev");
// MILJO=test bygger en testmiljö: sökmotorer och AI-tjänster stängs ute och sidorna märks "Testmiljö".
// Utan MILJO byggs produktionsversionen.
const MILJO = process.env.MILJO === "test" ? "test" : "produktion";

// Senaste först. Sidor utan datum får filens skapandedatum.
const newestFirst = (a, b) => b.date - a.date;

export default function (eleventyConfig) {
  // ---------- Filer som kopieras rakt av ----------
  eleventyConfig.addPassthroughCopy({ "content/assets": "assets" });
  // Bilder i <img> optimeras av bildpluginet nedan. Övriga filer i bilder/ (pdf m.m.) kopieras.
  eleventyConfig.addPassthroughCopy({ "content/bilder/*.{pdf,PDF,docx,xlsx,pptx,zip,mp4,svg,gif}": "bilder" });

  // ---------- Bildoptimering ----------
  // Varje <img> blir WebP i flera storlekar (srcset),
  // med bredd/höjd satta och lazy loading. Resultatet cachas i .cache/.
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["webp"],
    sharpWebpOptions: { quality: 78 },
    widths: [480, 960, 1600],
    urlPath: "/img/",
    outputDir: path.join(OUTPUT, "img"),
    svgShortCircuit: true,
    failOnError: false,
    cacheOptions: { duration: "*" },
    htmlOptions: {
      imgAttributes: { loading: "lazy", decoding: "async", sizes: "auto, (min-width: 1280px) 1200px, 100vw" },
    },
  });
  // HTML-presentationer och andra färdiga HTML-sidor publiceras exakt som de är.
  eleventyConfig.addPassthroughCopy({ "content/presentationer": "presentationer" });
  eleventyConfig.ignores.add("content/presentationer/**");

  eleventyConfig.addPlugin(rssPlugin);

  // ---------- Samlingar (flöden), senaste först ----------
  const ofType = (api, ...types) =>
    api.getAll().filter((i) => types.includes(i.data.type) && !i.data.utkast).sort(newestFirst);

  eleventyConfig.addCollection("nyheter", (api) => ofType(api, "nyhet"));
  eleventyConfig.addCollection("event", (api) => ofType(api, "event"));
  eleventyConfig.addCollection("case", (api) => ofType(api, "case"));
  eleventyConfig.addCollection("insikter", (api) => ofType(api, "nyhet", "event"));

  // Utkast (utkast: true) byggs inte.
  eleventyConfig.addGlobalData("eleventyComputed", {
    permalink: (data) => (data.utkast ? false : data.permalink),
  });

  // ---------- Filter ----------
  const sv = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  eleventyConfig.addFilter("svDatum", (d) => (d ? sv.format(new Date(d)) : ""));
  eleventyConfig.addFilter("isoDatum", (d) => (d ? new Date(d).toISOString().slice(0, 10) : ""));

  // "../../bilder/x.jpg" i frontmatter blir "/bilder/x.jpg".
  eleventyConfig.addFilter("bild", (p) => {
    if (!p) return p;
    const m = String(p).match(/(?:^|\/)bilder\/(.+)$/);
    return m ? `/bilder/${m[1]}` : p;
  });

  // ---------- Block (komponenter enligt Magellos riktlinjer) ----------
  // Markdown i frontmatter-fält, t.ex. "text: |" i ett block.
  eleventyConfig.addFilter("md", (s) => (s ? md.render(String(s)) : ""));
  eleventyConfig.addFilter("mdInline", (s) => (s ? md.renderInline(String(s)) : ""));
  // Bestämmer bakgrund per block. Två rosagrå sektioner får aldrig ligga i rad (§36.11 regel 5).
  // Vita kort syns bara på rosagrått. Kontakt- och värdekort är själva rosagrå och ligger på vitt.
  const ROSA_STANDARD = new Set(["kort"]);
  eleventyConfig.addFilter("blockMedTon", (blocks) => {
    let prev = false;
    return (blocks || []).map((b) => {
      let rosa = b.ton ? b.ton === "rosa" : ROSA_STANDARD.has(b.typ);
      if (rosa && prev) rosa = false;
      prev = rosa;
      return { ...b, rosa };
    });
  });
  // Hämtar sidor ur en samling utifrån deras URL (t.ex. case som nämns på en expertissida).
  eleventyConfig.addFilter("sidorMedUrl", (all, urls) =>
    (urls || []).map((u) => (all || []).find((p) => p.url === u)).filter(Boolean));
  // Lägger in HTML efter första stycket (faktarutan efter ingressen, §24).
  eleventyConfig.addFilter("efterForstaStycket", (html, extra) => {
    html = String(html || "");
    const i = html.indexOf("</p>");
    return i < 0 ? extra + html : html.slice(0, i + 4) + extra + html.slice(i + 4);
  });
  // Sidor som ska med i sitemap och llms.txt: riktiga HTML-sidor, inte omdirigeringar,
  // flöden eller sidor som själva valt bort det med "sitemap: false".
  eleventyConfig.addFilter("iSitemap", (all) => (all || [])
    .filter((p) => p.url && p.url.endsWith("/") && p.data.sitemap !== false && !p.data.utkast)
    .sort((a, b) => (a.url === "/" ? -1 : b.url === "/" ? 1 : a.url.localeCompare(b.url, "sv"))));
  // JSON för <script type="application/ld+json">. "<" skrivs som \u003c så att en text
  // som innehåller "</script>" inte kan avsluta skriptet i förtid.
  eleventyConfig.addFilter("jsonld", (v) => JSON.stringify(v).replace(/</g, "\\u003c"));
  // Utgångsdatum för security.txt: ett år efter bygget (RFC 9116 kräver högst ett år).
  eleventyConfig.addFilter("omEttAr", () => {
    const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() + 1);
    return d.toISOString().slice(0, 10) + "T00:00:00.000Z";
  });
  // Gör om <script> i inklistrade spårningskoder så att de inte körs förrän besökaren
  // har godkänt statistikcookies. samtycke.js aktiverar dem då.
  eleventyConfig.addFilter("vantaPaSamtycke", (html) =>
    String(html || "").replace(/<script\b([^>]*)>/gi, (m, attr) =>
      `<script type="text/plain" data-samtycke="statistik"${attr.replace(/\s+type\s*=\s*("[^"]*"|'[^']*'|\S+)/i, "")}>`));
  eleventyConfig.addFilter("ar", (d) => (d ? new Date(d).getUTCFullYear() : ""));

  eleventyConfig.addFilter("head", (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter("asList", (v) => (v == null ? [] : Array.isArray(v) ? v : [v]));

  // Ta bort första <h1> i innehållet när layouten redan visar rubriken i sidhuvudet.
  eleventyConfig.addFilter("utanH1", (html) => String(html || "").replace(/<h1[^>]*>[\s\S]*?<\/h1>\s*/, ""));

  // Andra poster i samma flöde (för "Flera artiklar").
  eleventyConfig.addFilter("utom", (list, url) => (list || []).filter((i) => i.url !== url));

  // Brödsmulor utifrån URL:en, med kategori (eller titel) från föräldrasidorna.
  eleventyConfig.addFilter("brodsmulor", (url, all) => {
    const parts = url.split("/").filter(Boolean);
    const crumbs = [{ url: "/", title: "Hem" }];
    for (let i = 1; i < parts.length; i++) {
      const u = "/" + parts.slice(0, i).join("/") + "/";
      const p = all.find((x) => x.url === u);
      if (p) crumbs.push({ url: u, title: p.data.category || p.data.title });
    }
    return crumbs;
  });

  // ---------- Efterbearbetning av HTML ----------
  eleventyConfig.addTransform("lokala-lankar", function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    return content
      // relativa bildvägar från markdown -> rotrelativa
      .replace(/(src|href)="(?:\.\.\/)*bilder\//g, '$1="/bilder/')
      // länkar till originalsajten -> lokala länkar
      // (men inte <link rel="canonical">, som ska vara sidans absoluta adress)
      .replace(/(<link rel="canonical" )?href="https?:\/\/(?:www\.)?magello\.se(\/[^"]*)?"/g,
        (m, canonical, p) => (canonical ? m : `href="${p || "/"}"`));
  });

  // Delningsbild (og:image): en optimerad 1200 px JPEG.
  eleventyConfig.addAsyncFilter("delningsbild", async (src) => {
    if (!src) return "";
    const m = String(src).match(/bilder\/(.+)$/);
    if (!m) return "";
    try {
      const meta = await Image(path.join("content/bilder", m[1]), {
        widths: [1200], formats: ["jpeg"], outputDir: path.join(OUTPUT, "img"), urlPath: "/img/",
      });
      return SITE_URL + meta.jpeg[0].url;
    } catch { return ""; }
  });

  // Sammanfattning av sidans text, för meta description när description saknas.
  eleventyConfig.addFilter("utdrag", (html, n = 155) => {
    // Sidhuvudet (brödsmula, kicker, rubrik, knappar) och faktarutor hör inte till sammanfattningen.
    const t = String(html || "")
      .replace(/<section class="mk-ingang[\s\S]*?<\/section>/, "")
      .replace(/<nav class="mg-breadcrumb[\s\S]*?<\/nav>/g, "")
      .replace(/<p class="mg-kicker[\s\S]*?<\/p>/g, "")
      .replace(/<p class="mg-(?:doc|ingang)-sub[\s\S]*?<\/p>/g, "")
      .replace(/<div class="mg-ingang-actions[\s\S]*?<\/div>/g, "")
      .replace(/<(aside|span) class="(?:mg-article-sidebar|mg-page-title__since)[\s\S]*?<\/\1>/g, "")
      .replace(/<img[^>]*>/g, "")
      .replace(/<h1[\s\S]*?<\/h1>/, "").replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
    return t.length > n ? t.slice(0, t.lastIndexOf(" ", n)) + " …" : t;
  });

  // Flöden: bilder tas bort ur flödestexten (de optimeras bara i HTML-sidorna).
  eleventyConfig.addFilter("utanBilder", (html) => String(html || "").replace(/<(picture|img)\b[\s\S]*?(<\/picture>|\/?>)/g, ""));

  // ---------- Minifiering ----------
  eleventyConfig.addTransform("minify", async function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    return minify(content, {
      collapseWhitespace: true, conservativeCollapse: true, removeComments: true,
      minifyCSS: true, minifyJS: true, removeRedundantAttributes: true, useShortDoctype: true,
    });
  });

  // ---------- Relativa länkar (fil-system / S3) ----------
  // Bara vid "npm run build". I utvecklingsläget (npm start) skapas bilder vid behov
  // under /.11ty/image/ och sajten visas från roten, så där behövs inga relativa länkar.
  eleventyConfig.on("eleventy.after", async ({ dir, runMode }) => {
    if (runMode !== "build") return;
    // llms.txt och llms-full.txt först, medan länkarna ännu är absoluta.
    const site = { ...JSON.parse(readFileSync("content/_data/site.json", "utf8")), url: SITE_URL };
    console.log(`[agenter] llms.txt och llms-full.txt med ${await agenter(dir.output, site)} sidor`);
    const s = await samtyckeOverallt(dir.output);
    if (s) console.log(`[samtycke] cookie-banner och spårning inlagd i ${s} sidor utanför mallarna`);
    const n = await relativize(dir.output, new URL(SITE_URL).pathname);
    console.log(`[relativize] ${n} HTML-filer har relativa länkar`);
  });

  eleventyConfig.addGlobalData("siteUrl", SITE_URL);
  eleventyConfig.addGlobalData("miljo", MILJO);

  return {
    dir: { input: "content", output: OUTPUT, includes: "_includes", data: "_data" },
    templateFormats: ["md", "njk"],
    markdownTemplateEngine: false, // markdown tolkas inte som mall, så {{ }} i texter är ofarligt
    htmlTemplateEngine: "njk",
  };
}
