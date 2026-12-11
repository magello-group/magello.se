// Hämtar komponenter från Magellos designsystem (design-guidelines/) till sajten.
//
// Riktlinjerna säger "kopiera biblioteket, skriv inte om det". Skriptet kopierar därför oförändrat:
//   - komponentavsnitten ur styleguide/css/magello.css -> content/assets/css/komponenter.css
//   - styleguide/js/magello.js                         -> content/assets/magello.js
//   - ikoner (assets/graphics)                         -> content/assets/graphics
//
// Kör:  npm run sync-designsystem [-- sökväg till design-guidelines]
import { execFileSync } from "node:child_process";
import { cpSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DG = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, "..", "design-guidelines");
const CSS_IN = path.join(DG, "styleguide/css/magello.css");

// Avsnitt som tas med. Tokens, reset, header, navigation och footer kommer från sajtens magello.css.
const SECTIONS = ["KNAPPAR", "TYPOGRAFI & LÖPTEXT", "SIDTITEL, BRÖDSMULA & HERO", "KORT", "BILDER",
  "INNEHÅLLSBLOCK", "ARTIKEL- & CASELAYOUT"];

const minify = (css) => css
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s+/g, " ")
  .replace(/\s*([{};,>])\s*/g, "$1")
  .replace(/:\s+/g, ":") // lämnar " :" i selektorer orört
  .replaceAll(";}", "}")
  .trim();

const src = readFileSync(CSS_IN, "utf8");
const parts = src.split(/(\/\* ── [^─]+?─+ \*\/)/);
const picked = [];
const found = new Set();
for (let i = 1; i < parts.length; i += 2) {
  const name = parts[i].match(/\/\* ── (.+?) ─/)[1].trim();
  if (SECTIONS.includes(name)) {
    picked.push(`/* ${name} */` + parts[i + 1]);
    found.add(name);
  }
}
const missing = SECTIONS.filter((s) => !found.has(s));
if (missing.length) {
  console.error(`Hittar inte avsnitten ${missing.join(", ")} i ${CSS_IN}`);
  process.exit(1);
}

let rev = "okänd";
try {
  rev = execFileSync("git", ["-C", DG, "log", "-1", "--format=%h %cs"], { encoding: "utf8" }).trim();
} catch {}

const out = path.join(ROOT, "content/assets/css/komponenter.css");
writeFileSync(out,
  `/* Magello designsystem: komponenter ur design-guidelines/styleguide/css/magello.css (${rev}). ` +
  `Genererad av tools/sync-designsystem.mjs. Redigera inte här. */\n` + minify(picked.join("\n")) + "\n");
console.log(`content/assets/css/komponenter.css: ${SECTIONS.join(", ")} (${Math.floor(statSync(out).size / 1024)} kB)`);

cpSync(path.join(DG, "styleguide/js/magello.js"), path.join(ROOT, "content/assets/magello.js"));
console.log("content/assets/magello.js");

cpSync(path.join(DG, "assets/graphics"), path.join(ROOT, "content/assets/graphics"), {
  recursive: true,
  filter: (f) => statSync(f).isDirectory() || f.endsWith(".svg"),
});
console.log("content/assets/graphics/ (svg-ikoner)");
