# Later: Bgenda als App Store-app (betaald Apple Developer-account nodig)

1. Kopieer `native-capacitor.js` naar `src/native.js` (vervang het bestaande bestand).
2. Kopieer `capacitor.config.json` naar de hoofdmap van het project.
3. Installeer Capacitor (op een Mac, met dezelfde versie voor alle pakketten):
       npm install @capacitor/core @capacitor/ios @capacitor/local-notifications @capacitor/status-bar
       npm install -D @capacitor/cli
4. Bouw en open in Xcode:
       npm run build
       npx cap add ios
       npx cap sync ios
       npx cap open ios
5. In Xcode: Team kiezen, `AppIcon-1024.png` als app-icoon, regels uit `Info.plist-toevoegingen.xml` toevoegen.
