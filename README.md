# Telefondan APK

1. F-Droid'den **Termux** kur. App.js, server.js ve telefon.sh dosyalarını İndirilenler'e kaydet.
2. Termux'ta:
   `termux-setup-storage` (izin ver)
   `bash ~/storage/downloads/telefon.sh`
3. expo.dev'de ücretsiz hesap aç, sonra:
   `cd ~/nexora`
   `npx eas-cli@latest login`
   `npx eas-cli@latest build -p android --profile preview`
   Sorulara Y de. Derleme Expo'nun bulutunda yapılır; bitince APK linki çıkar.
4. `npx eas-cli@latest credentials -p android` ile SHA-1 değerini al.
5. Tarayıcıdan console.cloud.google.com: OAuth izin ekranını doldur, kendini test kullanıcısı ekle.
   - **Android** client: `com.nexora.ai` + SHA-1
   - **Web** client: ID'sini kopyala
6. Web client ID'yi App.js'e yaz ve tekrar derle:
   `sed -i 's#BURAYA.apps.googleusercontent.com#SENIN_WEB_ID#' App.js`
   `git commit -am id && npx eas-cli@latest build -p android --profile preview`
7. APK'yı kur. Kullanmadan önce Termux'ta sunucuyu aç:
   `cd ~/nexora && ANTHROPIC_API_KEY=anahtar GOOGLE_CLIENT_ID=SENIN_WEB_ID node server.js`

Not: Bu APK yalnızca senin telefonunda, Termux açıkken cevap verir. Başkalarına dağıtmak için sunucuyu internete taşımak gerekir.
