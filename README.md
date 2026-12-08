# Bgenda

Minimalistische agenda die school-, werk-, rijles- en privé-agenda's samenvoegt in één tijdlijn.
React 18 + Vite + Tailwind CSS. Draait gratis op Vercel en als app op je iPhone-beginscherm.

## Online zetten (gratis)
1. Upload alles in deze map naar je GitHub-repository (Add file → Upload files → Commit changes).
2. Vercel bouwt en publiceert automatisch (framework: Vite, output: dist).
3. Controleer de koppelfunctie: open `https://<jouw-site>.vercel.app/api/ics?url=test`.
   Je moet zien: "Dit is geen geldige link." Dan werkt het koppelen van agenda-links.

## Op je iPhone
Open je Vercel-link in Safari → Deel → Zet op beginscherm.

## Mappen
- `src/`        de app
- `api/ics.js`  haalt agenda-links op (lost de blokkade door scholen en werkroosters op)
- `public/`     iconen, offline-ondersteuning (sw.js), privacybeleid
- `ios-later/`  alles voor een App Store-app, voor later (zie LEESMIJ.md daarin)

## Lokaal draaien (optioneel)
    npm install
    npm run dev
