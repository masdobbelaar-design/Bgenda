# Bgenda

Minimalistische agenda die school-, werk-, rijles- en privé-agenda's samenvoegt in één tijdlijn.
React 18 + Vite + Tailwind CSS + lucide-react, als iPhone-app verpakt met Capacitor.

## 1. Lokaal draaien
    npm install
    npm run dev

## 2. Online (website)
- Vercel: importeer de GitHub-repo. Framework: Vite, build: `npm run build`, output: `dist`.
- StackBlitz: `https://stackblitz.com/github/<jouw-naam>/bgenda`
- Replit: importeer de repo, dan `npm install && npm run dev`.
Het privacybeleid staat daarna op `/privacy.html` (nodig voor de App Store).

## 2b. Als app op je iPhone-beginscherm (gratis)
Open je Vercel-link in Safari → Deel → Zet op beginscherm.
De app werkt daarna ook offline (open hem één keer met internet).
Herinneringen werken vanaf iOS 16.4, alleen in de beginscherm-app en zolang die open staat.

## 3. iPhone-app (Mac met Xcode nodig)
    npm install
    npm run build
    npx cap add ios          # alleen de eerste keer
    npm run ios              # bouwt, synchroniseert en opent Xcode

In Xcode:
1. Klik links op "App" → tab "Signing & Capabilities" → kies je Team (je Apple-account).
2. Controleer de Bundle Identifier (`nl.bgenda.app` uit capacitor.config.json; moet uniek zijn, pas hem aan als hij bezet is, ook in capacitor.config.json).
3. Assets → AppIcon: sleep `ios-assets/AppIcon-1024.png` erin.
4. Plak de regels uit `ios-assets/Info.plist-toevoegingen.xml` in `ios/App/App/Info.plist`.
5. Sluit je iPhone aan, kies hem bovenin en druk op ▶ om te testen.
6. Publiceren: Product → Archive → Distribute App → App Store Connect → Upload.

Na elke codewijziging: `npm run ios` (of `npm run sync`).

## Wat op de iPhone anders werkt dan in de browser
- Herinneringen worden door iOS zelf ingepland en komen ook binnen als de app dicht is (max. 60 vooruit).
- iCal-links (webcal://) werken zonder CORS-proxy, omdat Capacitor ze via iOS ophaalt.
