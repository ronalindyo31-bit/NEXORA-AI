# Termux'ta bir kez çalıştır: bash telefon.sh
set -e
pkg install -y nodejs-lts git
cd ~
npx create-expo-app@latest nexora --template blank
cd nexora
npx expo install react-native-safe-area-context @react-native-google-signin/google-signin expo-build-properties
cp ~/storage/downloads/App.js ~/storage/downloads/server.js .
node -e '
const fs = require("fs");
const a = JSON.parse(fs.readFileSync("app.json"));
a.expo.name = "NEXORA AI";
a.expo.android = { ...a.expo.android, package: "com.nexora.ai" };
a.expo.plugins = [["expo-build-properties", { android: { usesCleartextTraffic: true } }]];
fs.writeFileSync("app.json", JSON.stringify(a, null, 2));
fs.writeFileSync("eas.json", JSON.stringify({ build: { preview: { android: { buildType: "apk" } } } }));
'
git config --global user.email "ben@nexora.local"
git config --global user.name "nexora"
git init -q 2>/dev/null || true
git add -A && git commit -qm nexora || true
echo "Hazır. Sıradaki: KURULUM dosyasındaki 3. adım."
