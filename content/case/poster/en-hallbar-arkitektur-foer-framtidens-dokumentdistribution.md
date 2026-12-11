---
title: En hållbar arkitektur för framtidens dokumentdistribution
type: case
category: Swedbank Försäkringar
url: https://www.magello.se/case/poster/en-hallbar-arkitektur-foer-framtidens-dokumentdistribution/
image: ../../bilder/swebank_forsakringar_176bb1fd72.jpg
---

# En hållbar arkitektur för framtidens dokumentdistribution

Swedbank Försäkring stod inför att modernisera hur stora mängder kunddokument skapas, hanteras och distribueras. Magello anlitades för att ta fram lösningsarkitekturen för en ny plattform som knyter ihop interna system, externa molntjänster och flera distributionskanaler på ett säkert och långsiktigt hållbart sätt.

## Om kunden

Swedbank Försäkring är en del av Swedbank-koncernen och erbjuder försäkrings- och pensionslösningar för privatpersoner och företag i Sverige. Verksamheten hanterar stora mängder kundkommunikation, där rätt information behöver nå rätt mottagare genom rätt kanal. Säkerhet, tillförlitlighet och skydd av kundernas uppgifter är därför centrala delar av verksamheten.

## Utmaningen

Swedbank Försäkring behövde ersätta delar av en befintlig lösning för dokumenthantering och distribution.

Det handlade inte bara om att byta ett system. Dokument kommer från flera olika källor, behöver bearbetas och kompletteras med information och ska därefter distribueras genom olika kanaler. Samtidigt skulle bankens interna miljö integreras med en extern molnbaserad SaaS-tjänst för dokumentgenerering, andra externa molntjänster, samt flera distributionspartners.

Kraven på säkerhet, dataskydd, spårbarhet och robusthet är höga. Lösningen behövde också kunna hantera olika prioriteringar och tillfälliga fel utan att dokument riskerade att försvinna.

Utan en tydlig gemensam arkitektur fanns en risk för onödig komplexitet, otydliga ansvar och lösningar som skulle bli svårare att utveckla och förvalta över tid.

## Målet / Vad kunden behövde

Målet var att skapa en gemensam och hållbar teknisk målbild för den nya dokumentplattformen.

Kunden behövde en arkitektur som kunde hantera både direkta och asynkrona dokumentflöden, olika prioriteringar och flera distributionskanaler. Den skulle vara robust när något gick fel och samtidigt ge teamen tydliga principer att utgå från i den fortsatta implementationen.

En viktig del var också att skapa säkra integrationsmönster mellan Swedbanks interna miljö och externa molntjänster. Bara den information som faktiskt behövdes skulle lämna bankens miljö.

## Lösningen

Magello tog fram och strukturerade den övergripande lösningsarkitekturen för den nya dokumentplattformen.

Arbetet bedrevs i nära samarbete med Swedbanks arkitekter, utvecklings- och leveransteam, verksamheten och den externa leverantören. En stor del av uppdraget handlade om att skapa en gemensam förståelse för lösningen, fånga upp öppna frågor och driva dem fram till tydliga vägval.

Magello tog fram en omfattande Architecture Description som beskrev hela flödet, från de interna källsystemen till dokumentgenerering och vidare distribution.

Arkitekturen byggde bland annat på Kafka-baserad meddelandehantering. Dokument kunde prioriteras och styras till olika processer och distributionskanaler. Principer för återförsök och dead-letter-hantering togs fram för att göra lösningen mer robust vid tillfälliga fel.

Integrationerna mot den externa SaaS-tjänsten utformades med etablerade säkerhetslösningar för både användare och systemkommunikation. Dataminimering byggdes in i arkitekturen från början, så att endast den information som behövdes skickades vidare.

Magello tog även fram en separat arkitekturbeskrivning för hur en tillfällig on-premise-komponent skulle kunna ansluta säkert till en extern Azure-miljö. Flera alternativ jämfördes utifrån säkerhet, komplexitet, förvaltning och långsiktig riktning. Det gav kunden både en fungerande interimslösning och en tydlig målbild för framtiden.

Arbetet omfattade även teststrategi, dokumentation av viktiga arkitekturbeslut och en strukturerad överlämning till de personer som skulle driva arbetet vidare.

## Resultat

Resultatet blev ett sammanhållet arkitekturunderlag som gav utvecklings- och leveransteamen en gemensam riktning inför den fortsatta implementationen.

Swedbank Försäkring fick en tydlig bild av hur interna system, molntjänster och distributionskanaler ska samverka och hur säkerhet, routing och felhantering ska fungera genom hela flödet.

Genom att dokumentera rekommenderade lösningar, alternativ, konsekvenser och kvarstående frågor minskade beroendet av enskilda personer. Det blev också enklare för nya personer att sätta sig in i lösningen och fortsätta arbetet utan att viktig kunskap gick förlorad.

För Swedbank Försäkring innebar arbetet framför allt minskad arkitekturell risk och bättre förutsättningar för att bygga en stabil och långsiktigt förvaltningsbar lösning.

## Lärdomar / Vad som gjorde skillnad

Det som gjorde störst skillnad var samarbetet och kommunikationen.

När många system, team och leverantörer ska fungera tillsammans räcker det inte att hitta en tekniskt bra lösning. Det krävs också förståelse för verksamhetens behov, lyhördhet för dem som ska bygga och förvalta lösningen och tydlighet kring konsekvenserna av olika vägval.

En annan viktig lärdom var värdet av att dokumentera medan arbetet pågår. Det skapar trygghet, gör besluten begripliga och underlättar när ansvar eller personer förändras.

För Magello blev uppdraget ett tydligt exempel på att bra arkitektur handlar lika mycket om människor och kommunikation som om teknik. Teknisk spetskompetens är viktig, men det är samspelet mellan kompetens, tydlighet och samarbete som gör att komplexa lösningar blir hållbara över tid.
