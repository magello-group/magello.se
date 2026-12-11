# Magello.se som statisk webbplats

Webbplatsen byggs med [Eleventy](https://www.11ty.dev/) från markdown-filer i `content/`. Resultatet är ren HTML, CSS och bilder i `docs/`, som går att lägga på vilken statisk värd som helst.

| Vill du | Behöver du |
| --- | --- |
| Titta på sajten | Bara en webbläsare. Öppna `index.html` i repots rot. |
| Ändra text eller lägga till en nyhet | En texteditor för markdown-filerna i `content/` |
| Göra om markdown till färdiga sidor i `docs/` | Inget. GitHub bygger automatiskt när ändringen kommer till `main` (se nedan). Vill du se resultatet lokalt innan dess behövs Node.js. |
| Ladda upp till S3 | AWS CLI (`npm run deploy`) |

Python behövs inte, och Node.js behövs bara om du vill bygga på din egen dator.

**Titta utan Node.js:** `docs/` ligger i git och är färdigbyggd. Öppna `index.html` i repots rot (eller `docs/index.html`) i en webbläsare. Allt fungerar direkt från disken, även menyer, bilder och typsnitt. Node.js behövs bara för att ändra innehållet och bygga om.

```bash
npm install          # första gången
npm start            # bygger och visar sajten på http://localhost:8080 (laddar om vid ändring)
npm run build        # bygger till docs/ inför publicering
npm run build:test   # bygger testmiljön till _test/ (samma som GitHub Pages)
npm run deploy       # bygger och laddar upp till S3 (se nedan)
npm run sync-designsystem  # hämtar nya komponenter och ikoner från ../design-guidelines
```

`npm start` är till för att skriva och titta. Där skapas bilderna när de visas och länkarna utgår från roten, och resultatet hamnar i `.dev/`. Den färdiga sajten byggs med `npm run build` till `docs/`, som också gör alla länkar relativa. Du behöver inte committa `docs/` själv: GitHub bygger om den efter varje ändring (se *Automatiskt bygge på GitHub*).

## Mappar

| Mapp | Innehåll |
| --- | --- |
| `content/` | **Källan.** Alla sidor som markdown, en fil per sida. Strukturen följer webbadresserna. |
| `content/bilder/` | Bilder som sidorna använder |
| `content/presentationer/` | Färdiga HTML-sidor och presentationer. De publiceras exakt som de är. |
| `content/assets/` | Magellos CSS (`magello.css`), komponenter från designsystemet (`komponenter.css`), sajtens tillägg (`tillagg.css`), typsnitt, logotyper, ikoner och `magello.js` |
| `content/_data/navigation.json` | Menyn. Huvudmeny, sidospår och mobilmeny byggs från samma fil. |
| `content/_includes/` | Layouter (`layouts/`), delar som sidhuvud och sidtitel (`partials/`) och komponentblock (`block/`) |
| `docs/` | Den färdiga webbplatsen, skapas av `npm run build`. Ligger i git så att den kan visas utan Node.js. Ändra inte här, ändringar skrivs över vid nästa bygge. |
| `.dev/` | Utvecklingsserverns utdata (`npm start`), ignoreras av git |
| `node_modules/` | Verktyg som `npm install` hämtar (Eleventy med flera). Ignoreras av git och behövs bara för att bygga. |
| `.github/workflows/` | `bygg.yml` bygger om `docs/`, `testmiljo.yml` publicerar testmiljön på GitHub Pages |
| `AGENTS.md` | Instruktioner för AI-agenter (Claude med flera): bygge, innehåll, design och regler. `CLAUDE.md` pekar dit. |
| `tools/` | `relativize.mjs` (relativa länkar), `agenter.mjs` (`llms.txt` och `llms-full.txt`), `deploy-s3.sh` (uppladdning till S3) och `sync-designsystem.mjs` (hämtar komponenter, ikoner och `magello.js` från designsystemet) |

## Automatiskt bygge på GitHub

`.github/workflows/bygg.yml` bygger `docs/` varje gång något i `content/`, mallarna eller byggverktygen ändras på `main`. Blir resultatet annorlunda committar GitHub den nya `docs/` tillbaka till `main`, oftast inom en minut. Det gäller även ändringar som görs direkt på github.com.

Så här lägger du till en nyhet utan att installera något:

1. Gå till `content/insikter/nyheter/` på github.com och välj *Add file → Create new file*.
2. Skriv nyheten i markdown (se *Skriva en nyhet*). Bilder laddar du upp till `content/bilder/` med *Add file → Upload files*.
3. Committa till `main`. Bygget syns under fliken *Actions* och `docs/` uppdateras när det är klart.

Bygget går också att starta för hand under *Actions → Bygg webbplatsen → Run workflow*.

Om bygget misslyckas med "Permission denied" när det ska committa: kontrollera att *Settings → Actions → General → Workflow permissions* tillåter skrivning (*Read and write permissions*). Organisationen kan behöva tillåta det först.

## Statistik och cookie-banner (Google Analytics och Upsales)

Alla sidor får Google Analytics och Upsales spårning, men bara efter att besökaren har godkänt statistikcookies i bannern. Det gäller även presentationer i `content/presentationer/` och sidor som läggs till senare: bygget (`tools/samtycke.mjs`) lägger in bannern i varje HTML-sida som inte redan har den, utom omdirigeringssidor.

| Vad | Var |
| --- | --- |
| Google Analytics mät-id (`G-...`) | `content/_data/site.json` → `sparning.googleAnalytics` |
| Upsales spårningsskript | Klistra in det oförändrat i `content/_includes/sparning/upsales.html` |
| Bannerns text och knappar | `content/_includes/partials/samtycke.njk` |
| Logiken för samtycke | `content/assets/js/samtycke.js` |
| Bannerns utseende (fristående, fungerar även i presentationer) | `content/assets/css/samtycke.css` |

- Är varken id eller skript ifyllt visas ingen banner och ingenting laddas.
- Valet sparas i webbläsaren i tolv månader. Länken *Cookieinställningar* i sidfoten öppnar bannern igen. Drar besökaren tillbaka sitt samtycke tas statistikcookies bort.
- Ändras cookiepolicyn så mycket att alla behöver svara igen, höj `data-policy-version` i `samtycke.njk`.
- I testmiljön visas bannern, men ingen spårning laddas, så att testklick inte hamnar i statistiken.
- Utan JavaScript visas ingen banner och ingen spårning laddas.

## Testmiljö och produktion

| Miljö | Adress | Byggs | Sökmotorer |
| --- | --- | --- | --- |
| **Testmiljö** | https://magello-group.github.io/magello.se/ | Automatiskt vid varje push till `main` (`.github/workflows/testmiljo.yml`) | Stängs ute: `noindex` på alla sidor och märkningen "Testmiljö" |
| **Produktion** | https://www.magello.se | Finns inte ännu | Välkomna |

Testmiljön byggs med `npm run build:test`, som skriver till `_test/` (ignoreras av git) och aldrig rör `docs/`. Skillnaden mot produktionsbygget styrs av `MILJO=test`: sidorna får `noindex`, `robots.txt` stänger ute alla och en svart etikett "Testmiljö" visas nere till vänster. `SITE_URL` sätts till testadressen, så kanoniska adresser, sitemap och `llms.txt` pekar på testmiljön.

Publiceringen syns under fliken *Actions → Testmiljö (GitHub Pages)*. I repots inställningar är *Settings → Pages → Source* satt till *GitHub Actions*.

**Produktion senare:** lägg till ett eget arbetsflöde som kör `npm run build` (utan `MILJO`) och publicerar, t.ex. med `tools/deploy-s3.sh`. Det kan startas för hand (`workflow_dispatch`) eller när en release skapas, så att testmiljön alltid kan granskas först.

## Skriva en nyhet

Skapa `content/insikter/nyheter/min-nyhet.md`:

```markdown
---
title: "Magello välkomnar ny kollega"
date: 2026-12-11
image: "../../bilder/bild.jpg"
description: "Kort text för sökmotorer och flöden."
---

Brödtext i **markdown**.
```

Nyheten hamnar automatiskt **först** i alla flöden: på startsidan under "Senaste nytt", på `/insikter/nyheter/`, på `/insikter/` och i RSS-flödet `/insikter/nyheter/feed.xml`. Allt sorteras på `date`, med senaste först. Utan `date` används filens skapandedatum.

Event fungerar likadant i `content/insikter/event/` och case i `content/case/poster/`.

Med `utkast: true` i frontmatter byggs sidan inte.

## Styla en sida på eget sätt

Varje sida väljer själv hur den ska se ut. Det styrs med frontmatter:

| Fält | Vad det gör |
| --- | --- |
| `layout` | `layouts/sida.njk` (standard, sidtitel), `layouts/ingang.njk` (ingångssida), `layouts/artikel.njk`, `layouts/case.njk`, `layouts/lista.njk`, `layouts/start.njk` eller `layouts/tom.njk` (bara sidhuvud och sidfot, du bestämmer resten). Sätt `layout: false` för att skriva hela HTML-dokumentet själv. |
| `css` | En eller flera egna stilmallar, till exempel `css: /assets/css/kampanj.css` |
| `style` | CSS direkt i sidan |
| `js` | Egna skript |
| `bodyClass` | Extra klass på `<body>` |
| `proseClass` | Extra klass på textytan |
| `kicker`, `underrubrik` | Etikett över och underrubrik under sidans rubrik |
| `knappar` | Knappar på ingångssidor, första blir primär: `[{text: Prata med oss, lank: '#kontakt'}]` |
| `logo` | Logotyp i färg ovanför rubriken (ramavtal) |
| `block` | Sidans sektioner som komponenter, se nästa avsnitt |

Markdown och HTML går att blanda fritt i samma fil. Startsidan (`content/index.md`) är ett exempel: den är skriven i HTML för att få samma design som originalet.

Exempel på en kampanjsida med egen design:

```markdown
---
title: "AI-dagen 2027"
layout: "layouts/tom.njk"
style: |
  .kampanj { background: #ec008c; color: white; padding: 6rem 2rem; text-align: center; }
  .kampanj h1 { font-size: 4rem; }
---

<section class="kampanj">
  <h1>AI-dagen 2027</h1>
  <p>Välkommen till en dag om AI i praktiken.</p>
</section>
```

## Bygga sidor av komponenter (block)

Allt som ska se ut som en komponent skrivs som `block` i frontmatter, inte som markdown. Markdown-texten i filen blir sidans ingress eller löptext. Blocken renderas i tur och ordning med riktlinjernas klasser, så sidan följer designsystemet utan att du skriver HTML.

```yaml
block:
- typ: tjanster
  label: Expertis
  rubrik: Det här hjälper vi till med
  kort:
  - {rubrik: Cloud, text: "Skalbara lösningar i molnet.", lank: /expertis/cloud/, ikon: cloud-arrow.svg}
- typ: kontakter
  id: kontakt
  rubrik: Prata med oss
  personer:
  - {namn: Anna Andersson, titel: Konsultchef, bild: /bilder/anna.jpg, epost: anna@magello.se, tel: +46 70 000 00 00}
```

Alla block kan ha `label` (liten etikett), `rubrik` (magenta H2), `intro` (markdown), `id` (ankare) och `ton: rosa` eller `ton: vit`. Fält som heter `text` är markdown.

| `typ` | Komponent (§ i riktlinjerna) | Fält |
| --- | --- | --- |
| `text` | Löptext i `mg-prose` | `text` |
| `tjanster` | Erbjudandekort med ikon (§21) | `kort`: `rubrik`, `text`, `ikon` (fil i `assets/graphics/`), `lank`, `lanktext` |
| `kort` | Textkort på rosagrått (§21). Med `bild` blir det bildkort, med `logo` kundkort. | `kort`: `rubrik`, `text`, `etikett`, `lank`, `bild`, `logo` |
| `vardeord` | Värdekort med värdeordsikoner (§20) | `text`, `ord`: `ord`, `ikon`, `text` |
| `steg` | Processteg, sista alltid magenta (§22) | `steg` (lista med namn), `text` |
| `tidslinje` | Tidslinje, sista händelsen markerad (§28) | `handelser`: `ar`, `text` |
| `kontakter` | Kontaktkort med rund gråskalebild (§30) | `personer`: `namn`, `titel`, `bild`, `epost`, `tel` |
| `info` | Infoblock i full bredd, efter varandra (§27) | `rutor`: `etikett`, `rubrik`, `text`, `fakta` (`varde`, `text`) |
| `case` | Case-tiles för utvalda case | `case` (lista med URL:er, t.ex. `/case/poster/ica/`) |
| `flode` | Senaste posterna i ett flöde, nyast först | `flode` (`nyheter`, `event`, `insikter`, `case`), `antal`, `lank`, `lanktext` |
| `video` | YouTube via youtube-nocookie, laddas först vid visning | `youtube` (video-id), `titel` |
| `formular` | Inbäddat formulär, t.ex. Upsales | `url`, `titel`, `hojd` |
| `cta` | Uppmaning med en primärknapp (§30) | `text`, `knapp`: `text`, `lank` |
| `silos` | Rutor som visar var kunskapen finns i dag | `silos`: `rubrik`, `text`; `text` efter rutorna |
| `fraga` | En fråga, källor som lyser upp en i taget och ett svar | `fraga`, `mellan`, `kallor` (text eller `{text, farg}`), `svar`: `rubrik`, `delar`; `text` |
| `lager` | Lager som byggs nerifrån och upp, första i listan längst ner | `lager`: `rubrik`, `text`, `delar`; `text` |

**Animeringar som i presentationerna:** sätt `animera: true` i frontmatter. Då glider rubriker, kort, steg och diagram upp när de kommer in i bild, ett i taget, och källorna i `fraga` lyser upp i tur och ordning. Ingenting animeras för besökare som valt minskad rörelse, och utan JavaScript eller vid utskrift syns allt direkt. Startsidan ska enligt riktlinjerna vara lugn, så använd det på enskilda sidor. Exempel: `content/expertis/ai-automation/foretagshjarnan.md`.

Bakgrunden väljs automatiskt: `kort` ligger på rosagrått och två rosagrå sektioner hamnar aldrig i rad. Nya blocktyper läggs som en fil i `content/_includes/block/<typ>.njk`.

Sidhuvudet väljs av layouten: **sidtitel** (`mg-page-title`) på textsidor, artiklar och case, och **ingångssida** (`mg-ingang-hero` med bild i `mg-img-block`) på expertisområden och listsidor. Artiklar och case får en **faktaruta** efter ingressen (§24): publiceringsdatum och kategori, respektive kund, lanseringsår, teknik och roller från `tags`.

## Ladda upp HTML-presentationer

Lägg presentationen i en egen mapp under `content/presentationer/`, till exempel `content/presentationer/min-presentation/index.html`. Den publiceras som `/presentationer/min-presentation/`, helt orörd, med egna skript, stilar och bilder.

`riksbankens-ranteprognos` ligger där som exempel. Gemensamma Magello-logotyper finns på `/assets/logos/`.

## Exportera innehållet

Alla sidor är vanliga markdown-filer med YAML-frontmatter (`title`, `type`, `date`, `category`, `description`, `image`, `tags`). De går därför att flytta till Hugo, Astro, Notion, Obsidian eller ett headless CMS.

## Köra från filsystemet eller S3

Alla interna länkar i `docs/` är relativa och pekar på `index.html` (till exempel `../kontakta-oss/index.html`). Därför fungerar sajten:

- direkt från disk: öppna `docs/index.html` i en webbläsare,
- i en S3-bucket, även via REST-endpointen och i en undermapp, utan "index document"-inställning,
- bakom CloudFront eller på vilken statisk värd som helst.

Länkarna skrivs om efter varje bygge av `tools/relativize.mjs`. Presentationer under `presentationer/` lämnas orörda.

### Publicera till S3

```bash
S3_BUCKET=min-bucket npm run deploy
S3_BUCKET=min-bucket S3_PREFIX=magello CLOUDFRONT_ID=E123ABC npm run deploy
```

Kräver AWS CLI med inloggning. Skriptet (`tools/deploy-s3.sh`) sätter cache-huvuden:

| Filer | Cache |
| --- | --- |
| `img/`, typsnitt (namn ändras när innehållet ändras) | 1 år, `immutable` |
| CSS, JS, logotyper, pdf | 1 dag |
| HTML och flöden | alltid kontroll mot servern |

Sätt `SITE_URL=https://...` vid bygget om sajten ska ligga på en annan adress än www.magello.se. Adressen används i RSS-flöden och delningsbilder.

## Optimering

- **Bilder:** varje `<img>` blir WebP i 480, 960 och 1600 px bredd med `srcset`, `sizes`, bredd och höjd samt `loading="lazy"`. Sidhuvudets bild laddas direkt med `fetchpriority="high"`. Originalen i `content/bilder/` publiceras inte. Bilderna gick från 66 MB till 20 MB, och det mesta av resten av `docs/` (37 MB) är årsredovisningar i pdf.
- **HTML** minifieras. CSS är redan minifierad, och de latinska typsnitten är inbäddade i `typsnitt.css` så att de fungerar även direkt från disk.
- **Startsidan** laddar 449 kB vid första visningen (okomprimerat), varav 218 kB bilder.
- **Delningsbilder** (`og:image`) blir 1200 px JPEG, och `meta description` hämtas från texten om `description` saknas.

## Sökmotorer och AI-agenter

Bygget skapar automatiskt det en publik sajt behöver. Allt hämtar sina uppgifter från innehållet, så inget behöver underhållas för hand.

| Fil eller funktion | Till vad |
| --- | --- |
| `robots.txt` | Tillåter alla sökmotorer och AI-tjänster och pekar på sitemap. Mallen är `content/meta/robots.njk`. Där står också hur ni stänger ute en enskild tjänst, t.ex. `GPTBot`. |
| `sitemap.xml` | Alla sidor, med publiceringsdatum för nyheter, event och case. Sidor med `sitemap: false` i frontmatter tas inte med. |
| `llms.txt` | Översikt för AI-agenter enligt [llmstxt.org](https://llmstxt.org): vad Magello är och länkar till alla sidor, grupperade. |
| `llms-full.txt` | All text på sajten som markdown i en fil, så att en agent kan läsa allt på en gång. Skapas från de färdiga sidorna av `tools/agenter.mjs`. |
| `404.html` | Visas för adresser som inte finns, på S3 (ange den som *error document*), GitHub Pages och de flesta andra värdar. |
| Kanonisk adress, Open Graph, `twitter:card` | Rätt adress, rubrik, beskrivning och bild när sidan delas på LinkedIn, Teams, Slack m.fl. Sidor utan egen bild får `delningsbild` från `content/_data/site.json`. |
| Strukturerad data (schema.org) | Startsidan beskriver organisationen (adress, telefon, grundad, sociala profiler), nyheter och case beskrivs som artiklar. Uppgifterna ligger under `organisation` i `content/_data/site.json`. |

Alla absoluta adresser utgår från `SITE_URL` (standard `https://www.magello.se`). Bygg med t.ex. `SITE_URL=https://test.magello.se npm run build` för en annan adress.


**Säkerhet:** `/.well-known/security.txt` (RFC 9116) talar om vart säkerhetsbrister ska rapporteras. Kontakten står i `content/_data/site.json` (`sakerhetskontakt`), och utgångsdatumet sätts till ett år efter varje bygge. Sajten behöver alltså byggas minst en gång om året för att filen ska gälla.

**Uppdateringar:** Dependabot (`.github/dependabot.yml`) föreslår varje måndag uppdateringar av byggverktygen och GitHub-åtgärderna som pull requests.

**Licens:** koden har MIT-licens, medan texter, bilder, logotyper och designsystemet tillhör Magello. Se `LICENSE`.

## Magellos riktlinjer

Sajten följer `design-guidelines/docs/design-guidelines-web.md`:

- **Navigering (§12–15):** `magello.js` är kopierad oförändrad från designsystemet. Undersidor har roterande header och sidospår. Dropdown-menyn styrs bara av `.is-open`, med 220 ms stängningsfördröjning. Huvudlänkarna går till sina sidor och chevronen fäller ut.
- **Typografiprofiler (§9):** `mg-type-showcase` på startsidan, `mg-type-editorial` på artiklar, case och textsidor, standard på ingångssidor. Layouten sätter profilen och sidan kan ändra den med `typProfil`.
- **Foton i gråskala (§19):** även på startsidan och i artikeltext. Ikoner behåller färg.
- **Text i `mg-prose`:** ger riktlinjernas tabeller, citat och listor.
- **Datum på kort:** samma etikettstil som kickers.
- **Komponenter:** sidorna byggs av riktlinjernas komponenter via `block`. `komponenter.css` hämtas från designsystemet med `npm run sync-designsystem`, som också hämtar ikoner och `magello.js`. Kör den igen när designsystemet uppdateras.
- **Sidhuvuden (§25):** sidtitel eller ingångssida i stället för originalets bildhero.
- **Inga inline-stilar i komponenter:** sajtens egna hjälpklasser heter `mk-` och ligger i `tillagg.css`.
- **Medveten avvikelse:** typsnitten ligger på servern i stället för att hämtas från Google Fonts, för integritet och för att sajten ska fungera utan nätverk. Roboto och Roboto Condensed för latinska tecken är inbäddade i `typsnitt.css`, eftersom webbläsare blockerar separata typsnittsfiler när sidan öppnas från disk.

## Publicera på annan värd

Kör `npm run build` och ladda upp `docs/` till exempelvis Netlify, Cloudflare Pages eller Azure Static Web Apps. **GitHub Pages** kan visa `docs/` direkt utan byggsteg: välj *Settings → Pages → Deploy from a branch*, gren `main` och mapp `/docs`. Observera att det gör sajten publik. Sajten kan ligga i roten eller i en undermapp.
