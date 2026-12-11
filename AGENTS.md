# Instruktioner för AI-agenter: magello.se

Det här repot är Magellos publika webbplats, www.magello.se. Sidorna skrivs som markdown i `content/`, byggs med Eleventy till statisk HTML i `docs/` och ska alltid följa Magellos designriktlinjer och ton. Läs hela den här filen innan du ändrar något. `README.md` har detaljerna, den här filen har reglerna.

## 1. Det viktigaste

1. **Skriv på svenska**, personligt men professionellt. Inga utropstecken, inga fluffiga eller överdrivet säljande adjektiv. Rubriker beskriver vad något är eller gör.
2. **Aldrig tankstreck (em dash, —) i svensk text.** Skriv om meningen, använd kommatecken, kolon eller punkt.
3. **Aldrig ordet "gedigen".** Skriv till exempel "lång" i stället.
4. **Ändra källan, aldrig resultatet.** Ändra i `content/`, aldrig i `docs/` eller `_test/`. De skrivs över vid nästa bygge.
5. **Följ designsystemet, uppfinn inget eget.** Bygg sidor av komponentblock (avsnitt 4). Hitta inte på färger, typsnitt, avstånd eller komponenter.
6. **Publicera inget utan att användaren ber om det.** Commit, push, `npm run deploy` (S3) och ändrade inställningar i GitHub-repot görs bara på uttrycklig begäran. Repot är publikt: allt som pushas syns för alla.
7. **Bygg och kontrollera innan du säger att något är klart** (avsnitt 7).

## 2. Designriktlinjerna

Magellos designspråk finns i repot `magello-group/design-guidelines`, lokalt ofta i `../design-guidelines`, annars på https://magello-group.github.io/design-guidelines/. Läs dess `AGENTS.md` och för webb `docs/design-guidelines-web.md`, och för text `styleguide/sprak.html`. Facit för utseendet är styleguiden och `magello.css`.

De hårda reglerna som oftast berör sajten:

- Inga linjer som avgränsare. Struktur skapas av luft, bakgrundsskiften och former.
- Accentfärger (magenta med flera) är fyllnad, aldrig kant, streck eller understrykning. Magenta används sparsamt.
- Alla synliga former är polygoner, inga rundade hörn. Personbilder är enda cirkeln.
- Foton visas alltid svartvita, ikoner alltid i full färg.
- Bara Roboto Condensed (rubriker, knappar, etiketter) och Roboto (brödtext).
- Inga gradienter, inga skuggor, inget mörkt läge. Cookie-bannern har en funktionell skugga.
- En primär knapp per vy. Det sista steget i en process är alltid magenta.
- Informationsrutor läggs efter varandra i full bredd, aldrig i en smal sidokolumn.
- Inga löpnummer (01, 02, 03) som dekoration.
- Respektera `prefers-reduced-motion` och håll kontrasten på minst 4,5 : 1. Startsidan ska vara lugn.

Måste du bryta mot en regel, säg vilken och varför. Gissa inte tyst.

## 3. Bygga och titta

```bash
npm install          # första gången
npm start            # utvecklingsserver på http://localhost:8080, skriver till .dev/
npm run build        # den färdiga sajten till docs/ (relativa länkar, fungerar från disk och S3)
npm run build:test   # testmiljön till _test/ (noindex, märkt "Testmiljö", ingen spårning)
```

- `docs/` ligger i git och är det som publiceras i produktion. Den byggs om automatiskt av `.github/workflows/bygg.yml` vid push till `main`. Bygg ändå lokalt och kontrollera innan du lämnar över.
- Testmiljön publiceras på https://magello-group.github.io/magello.se/ av `.github/workflows/testmiljo.yml` vid push till `main`.
- Produktion (S3 via `tools/deploy-s3.sh`) körs bara när användaren uttryckligen ber om det.
- Efterbygget i `eleventy.config.js` (`eleventy.after`) körs i denna ordning: `tools/agenter.mjs` (`llms.txt`), `tools/samtycke.mjs` (cookie-banner i fristående sidor) och `tools/relativize.mjs` (relativa länkar). Det körs bara vid `npm run build` och `build:test`, inte i `npm start`.
- Behövs nya komponenter eller ikoner från designsystemet: `npm run sync-designsystem`. Skriv aldrig om `magello.css`, `komponenter.css` eller `magello.js` för hand. Sajtens egna tillägg ligger i `content/assets/css/tillagg.css` med prefixet `mk-`.

## 4. Skapa innehåll

### Var sidor ligger

Strukturen i `content/` följer webbadresserna: `content/om-oss.md` blir `/om-oss/`, `content/expertis/cloud.md` blir `/expertis/cloud/`. En ny sida som ska synas i menyn läggs också in i `content/_data/navigation.json`.

### Nyhet, event och case

| Typ | Mapp | Layout och `type` sätts av |
| --- | --- | --- |
| Nyhet | `content/insikter/nyheter/` | `nyheter.json` |
| Event | `content/insikter/event/` | `event.json` |
| Case | `content/case/poster/` | `poster.json` |

```markdown
---
title: "Magello välkomnar ny kollega"
date: "2026-12-11"
date_text: "11 december 2026"
category: "Nyheter"
description: "En eller två meningar för sökmotorer, delningar och flöden."
image: "../../bilder/kollega.jpeg"
---

# Magello välkomnar ny kollega

Första stycket blir ingressen. Faktarutan med datum läggs in efter det automatiskt.
```

- Filnamnet blir adressen. Använd små bokstäver och bindestreck, och skriv å, ä och ö som aa, ae och oe (som i befintliga filer, till exempel `andreas-bergstoem.md`).
- `date` styr ordningen: senaste först på startsidan, i listor och i RSS. Sätt alltid `date`.
- `description` ska alltid finnas. Den blir `meta description`, delningstext och text i flöden.
- Bilder läggs i `content/bilder/` och refereras relativt (`../../bilder/...` från nyheter, event och case). Originalen publiceras inte, bygget gör WebP i flera storlekar. Kolla att bilden har en alt-text när den visar något som har betydelse.
- `utkast: true` gör att sidan inte byggs.

### Andra sidor: bygg av komponentblock

Allt som ska se ut som en komponent skrivs som `block` i frontmatter, inte som egen HTML eller markdown. Markdown-texten i filen blir sidans ingress eller löptext. Blocktyperna och deras fält står i tabellen i README (*Bygga sidor av komponenter*): `text`, `tjanster`, `kort`, `vardeord`, `steg`, `tidslinje`, `kontakter`, `info`, `case`, `flode`, `video`, `formular`, `cta`, `silos`, `fraga` och `lager`.

- Utgå från en befintlig sida av samma slag, till exempel `content/expertis/cloud.md` för ett expertisområde och `content/expertis/ai-automation/foretagshjarnan.md` för en erbjudandesida med animeringar.
- Bakgrunden (vit eller rosagrå) väljs automatiskt. Sätt `ton:` bara när det behövs.
- Ikoner till `tjanster` väljs bland filerna i `content/assets/graphics/`.
- `animera: true` ger animeringar när blocken kommer in i bild. Använd det på enskilda erbjudandesidor, inte på startsidan.
- Saknas en komponent: kontrollera först om den finns i designsystemet. Finns den, synka den och lägg till en blocktyp som `content/_includes/block/<typ>.njk`. Finns den inte, fråga användaren innan du hittar på en.
- `layout`, `css`, `style`, `js` och `bodyClass` finns för sidor som behöver se annorlunda ut. Använd dem sparsamt och alltid med designsystemets klasser och tokens.
- `metaTitle` sätter fliktiteln när `title` inte räcker.

### Presentationer och fristående HTML

HTML-presentationer läggs i en egen mapp: `content/presentationer/<namn>/index.html`. De publiceras orörda, med egna stilar och skript, och får cookie-banner och spårning automatiskt vid bygget. Nya webbpresentationer görs enligt spår C i designriktlinjerna (`styleguide/presentationer/`). Presentationer ska ha `<meta name="robots" content="noindex">` om de inte ska synas i sökmotorer.

## 5. Det som sköts automatiskt

Ändra inte det här för hand, och lägg inte in det på nytt i enskilda sidor:

- **Statistik och cookie-banner.** Google Analytics och Upsales laddas bara efter samtycke, på alla sidor inklusive presentationer. Mät-id står i `content/_data/site.json` (`sparning.googleAnalytics`), Upsales skript i `content/_includes/sparning/upsales.html`. Lägg aldrig in spårningskod direkt i en sida, då kringgås samtycket. Ändras cookiepolicyn i sak, höj `data-policy-version` i `content/_includes/partials/samtycke.njk` och uppdatera `content/cookiepolicy.md`.
- **SEO och agenter.** Kanonisk adress, Open Graph, JSON-LD, `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt` och RSS byggs från frontmatter. Fyll i `title`, `description` och `image` så blir det rätt. `sitemap: false` tar bort en sida ur sitemap och agentfiler.
- **security.txt** (`/.well-known/security.txt`) med kontakten `sakerhetskontakt` i `site.json`.
- **Relativa länkar.** Skriv interna länkar från roten (`/kontakta-oss/`). Bygget gör om dem.

## 6. Säkerhet och publicering

- Lägg aldrig in hemligheter, nycklar, lösenord eller interna länkar (SharePoint, OneDrive, intranät) i repot.
- Innehåll från interna dokument, till exempel säljpresentationer, publiceras bara när användaren har bekräftat att det får vara publikt.
- Bilder ska vara fria från GPS och annan metadata. Bygget tar bort den i de bilder den gör om, men inte i filer som kopieras orörda (pdf, svg, presentationer).
- GitHub-åtgärder i `.github/workflows/` är låsta till exakta commits. Behåll det vid ändringar. Dependabot föreslår uppdateringar.
- Licens: koden har MIT-licens, innehållet tillhör Magello (`LICENSE`).

## 7. Kontrollera innan du lämnar över

1. `npm run build` går igenom utan fel.
2. Sidan ser rätt ut i webbläsaren, både på dator och i mobilbredd (375 px), utan horisontell rullning. Titta med `npm start` eller öppna `docs/index.html` direkt från disk.
3. Interna länkar och bilder finns (inga 404).
4. Texten följer avsnitt 1: svenska, inget tankstreck, inget "gedigen", inga utropstecken.
5. Designen följer avsnitt 2, jämförd med styleguiden.
6. Nya nyheter och event hamnar först i flödena och har `description` och bild.
7. Säg vad som är gjort, vad som inte är kontrollerat och att inget är committat eller publicerat om du inte blivit ombedd.
