# SalonGo app

Customer app for iPhone and Android (Expo). `npm ci`, then `npm run typecheck`.

- `test/all.sh`: browser tests against the local sample server.
- `test/phone`: a full booking on a simulated phone, run by the GitHub workflows with the data in `test/sample`.
- Workflows **iPhone app** and **Android app** are started by hand and give an unsigned `.ipa` and a test `.apk`.
