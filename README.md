# Scandica-Sauna-hemsida

[Scandica Sauna](https://scandicasauna.se/) · [Bastuguiden](https://scandicasauna.se/#guide) · [Webbplatskarta](https://scandicasauna.se/sitemap.xml)

Webbplatsen körs på Cloudflare Workers med statiska sidor, bilder och ett separat API. Källkoden finns i det offentliga projektet [Scandica-Sauna-hemsida](https://github.com/openclawagenten/Scandica-Sauna-hemsida). Kunduppgifterna sparas i Cloudflare D1. Projektet innehåller inga inloggningsnycklar och ingen kopia av den gamla databasens innehåll.

## Första publiceringen från Mac

1. Packa upp zip-filen i Hämtade filer. Byt namn på den uppackade mappen till `scandica-sauna` om den har ett annat namn. Behåll mappen efter installationen.
2. Använd [Node.js 24](https://nodejs.org/) med npm.
3. Öppna Terminal och kör följande i den uppackade mappen.

```sh
cd ~/Downloads/scandica-sauna
node scripts/start-mac.mjs
```

Logga in när webbläsaren öppnas. Kontrollera vilket Cloudflare-konto som visas i Terminal innan du bekräftar. Om Cloudflare frågar efter ett ledigt namn för workers.dev kan du välja ett namn där. Namnet blir en del av den publika adressen.

Guiden gör följande när du godkänner publiceringen.

- Skapar en slumpmässig säljarnyckel på datorn. Nyckeln skickas som en skyddad inställning till Cloudflare vid första publiceringen.
- Kör kontroller, bygger webbplatsen, skapar en D1-databas med EU som jurisdiktion och lägger in de tre databasändringarna.
- Publicerar sidan öppet på en workers.dev-adress. Terminal visar adressen. Den gamla webbplatsen, din domän och dina e-postinställningar lämnas orörda.

Guiden väljer inget betalabonnemang. Kontrollera användningsgränserna för ditt konto i Cloudflare. Om installationen avbryts kan du köra samma kommando från samma mapp igen. Guiden avbryter om den hittar ett främmande projekt eller en tidigare publicerad Worker med samma namn. Radera inga resurser för att komma vidare. Kontrollera vad som hann publiceras.

## Offertaviseringar via Cloudflare

Förbered avsändaren innan du publicerar. Använd samma Cloudflare-konto som för webbplatsen.

1. Kontrollera att **scandicasauna.se** använder Cloudflare DNS. Jämför importerade DNS-poster med de befintliga innan du byter namnservrar.
2. Välj **Compute → Email Service → Email Sending → Onboard Domain** och aktivera **scandicasauna.se**. Kontrollera föreslagna poster för befintliga mejltjänster innan du bekräftar.
3. I **Compute → Email Service → Email Routing → Destination Addresses** lägger du till **info@scandica.se** och bekräftar länken i mejlet. Du behöver inte aktivera vidarebefordran eller ändra MX för **scandica.se**.
4. Kontrollera att avsändardomänen är aktiv och mottagaren verifierad. Publicera sedan med befintliga bygginställningar.

Worker använder kopplingen `EMAIL` i `wrangler.jsonc`. Endast **offert@scandicasauna.se** får skicka till **info@scandica.se**. Ingen separat mejlnyckel behövs. Vid ett osäkert resultat kontrollerar du inkorgen innan du manuellt skickar igen. Kundens offertförfrågan sparas i D1 före aviseringen.

## Säljarpanel och offertmejl

1. Öppna den nya adressen med `/administration` sist.
2. Tryck ⌘⇧G i Finder och öppna `~/.scandica-sauna/saljarnyckel.json` i en textredigerare. Kopiera de 64 tecknen för `SAUNA_ADMIN_KEY` utan citattecken. Spara nyckeln i en lösenordshanterare. Dela aldrig filen eller nyckeln i GitHub, mejl eller chatt.
3. Logga in. Du kan välja **Skicka testmejl** och kontrollera inkorgen för **info@scandica.se**. Testet är frivilligt och skapar inget kundärende.
4. Gör en offertförfrågan med egna testuppgifter på startsidan. Kontrollera att samma referens syns både i säljarpanelen och i inkorgen. Om ett mejl uteblir finns den sparade förfrågan kvar i panelen.
5. Kontrollera att du kan skapa en offert och öppna den som kund i ett privat webbläsarfönster. Använd samma e-postadress som i förfrågan. Avsluta före ett bindande beställningssteg när du bara testar.

Aviseringen innehåller en referens, modell och länk till säljarpanelen. Kundens kontaktuppgifter finns i panelen. En mottagningsbekräftelse från mejltjänsten garanterar inte att mejlet hamnat i inkorgen. Inloggningen gäller i åtta timmar. Vid behov kan nyckeln bytas i Cloudflare under **Settings → Variables and Secrets**. Använd då ett nytt slumpmässigt värde på 64 hexadecimala tecken och uppdatera lösenordshanteraren. Tidigare sessioner slutar gälla.

## Automatiska uppdateringar från GitHub

Öppna **Workers & Pages → scandica-sauna → Settings → Build** i [Cloudflare](https://dash.cloudflare.com/). Anslut det befintliga GitHub-projektet `openclawagenten/Scandica-Sauna-hemsida`. Ge bara åtkomst till rätt projekt. Välj följande inställningar.

| Inställning | Värde |
| --- | --- |
| Produktionsgren | `main` |
| Projektmapp | Roten |
| Build command | `npm run build` |
| Deploy command | `npm run release` |
| Andra grenar | Stäng av automatisk publicering |

Byggkontot behöver kunna läsa Worker-versioner, uppdatera Worker och hantera D1-migreringar i rätt konto. Säljarnyckeln ligger kvar i Worker och behövs inte i GitHub eller i byggmiljön. Du kan låsa byggmiljön till ett specifikt databas-id med variabeln `SCANDICA_D1_ID`. Kör `npm run check` innan du skickar ändringar till `main`. Kontrollera första bygget i Cloudflare.

## Egen domän

Kontrollera först att offertflödet, säljarpanelen och mejlen fungerar. Kontrollera också vilka gamla ärenden och offertlänkar som måste finnas kvar. Den nya databasen börjar tom. Hantera eventuella gamla ärenden separat i den gamla panelen.

Anslut sedan rätt lediga domän eller underdomän via **Settings → Domains & Routes → Add → Custom Domain**. Kontrollera befintlig webb och e-post innan DNS ändras. Behåll de DNS-poster som används för e-post. Testa formuläret och mejlleveransen på nytt från den slutliga adressen. Använd samma adress för kundernas offertlänkar.

## Lokal kontroll

- `npm ci` installerar de låsta versionerna.
- `npm run check` kör typkontroll, tester av offerter, beställningar och behörigheter, bygger tio sidor och provar dem i lokal Workers-miljö med tillfällig D1. Tester skickar inga riktiga mejl.
- `npm run preview` kontrollerar att Wrangler kan paketera en publicering utan att ladda upp den.
- `npm run dev` bygger sidan och startar en lokal server med lokal D1. Öppna den angivna localhost-adressen. För lokal säljarinloggning kan du skapa en separat testnyckel i en lokal `.dev.vars` med `SAUNA_ADMIN_KEY`. Använd aldrig produktionsnyckeln för test.

Projektets statiska sidor finns i `dist` efter bygget. API, offertlagring och säljarsessioner kräver Worker och D1. Enbart GitHub Pages kan därför inte köra hela butiken. Filer i `public` är synliga för alla besökare.

[Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) · [D1](https://developers.cloudflare.com/d1/) · [Cloudflare Workers priser](https://developers.cloudflare.com/workers/platform/pricing/)

## Recensioner

Knappen **Skriv en recension** öppnar `/skriv-recension`. Originalet finns i `forms/recension.html`. Filen ligger utanför den publika katalogen och används som en egen sida. Webbplatsen tillhandahåller elementet `trustpilotLink` som originalet förutsätter och behåller den befintliga kopplingen till säljarpanelen separat i `worker/review-receipt.ts`.

Svaren visas privat under **Inkomna recensioner** i säljarpanelen. De ändrar inte den publika karusellen eller dess snitt. Originalet öppnar Trustpilots företagsprofil efter inskickning. Kunden väljer själv om något ska publiceras där. Ingen recensionstext överförs dit. Google-adressen i originalet är tom.

Kör `npm run check` för att testa formulärets källfil, leverans och behörigheter mot den tillfälliga lokala databasen. Testa formuläret lokalt med `npm run dev` och en lokal säljarnyckel.
