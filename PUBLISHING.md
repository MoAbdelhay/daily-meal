# Publishing Daily Meal to Google Play and the App Store

The Android and iOS apps are built and ready. Uploading them needs your own developer accounts, signing keys and passwords, so you do the steps below yourself. Each step says what to run or click.

App ID (both stores): `com.dailymeal.app`. If you want a different ID, change it before your first upload: after that it is permanent. It is set in `capacitor.config.json`, `android/app/build.gradle` and the iOS project.

Store text, the privacy policy and images are in `store/`:
- `LISTING.md`: name, descriptions, keywords and questionnaire answers
- `PRIVACY.md`: privacy policy, which both stores need at a public URL
- `screenshots/google-play/`, `screenshots/app-store-iphone/`
- `feature-graphic-1024x500.png`, `icon-512.png` (both for Google Play)

---

## 0. Before you publish: content rights
- **TheMealDB** supplies about 790 recipes, their photos and video links. Its free API is meant for development and education, and an app published in the stores needs its supporter or commercial licence. Check https://www.themealdb.com/api.php and sign up before release, or remove those recipes (`src: "mealdb"` in `data/recipes.js`).
- **Wikibooks Cookbook** recipes are CC BY-SA 4.0. The app already credits them on each recipe. Keep those credits.
- **Wikimedia Commons** photos have their own licences, and each recipe links to its photo's page.
- **Flag images** come from flag-icons (MIT licence, `img/flags/LICENSE.txt`).

## 1. Put the privacy policy online
Both stores need a public URL for it. The easiest options:
- Create a public GitHub repository, add `store/PRIVACY.md`, and turn on GitHub Pages (Settings → Pages), or
- Paste it into a public Google Doc (Share → Anyone with the link).

Replace "(your email)" in `PRIVACY.md` and `LISTING.md` first.

---

## 2. Google Play

1. **Create a developer account** at https://play.google.com/console. It costs a one-time USD 25 and asks for identity verification. New personal accounts must run a closed test with at least 12 testers for 14 days before they can publish to everyone.
2. **Create your upload key** (one time). Run this in the project folder; it asks you for a password:
   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\make-upload-key.ps1
   ```
   Back up `android\daily-meal-upload.jks` and the password. You need them for every update.
3. **Build the store file (.aab):**
   ```powershell
   npm run android:bundle
   ```
   The output is `android\app\build\outputs\bundle\release\app-release.aab`.
4. In Play Console, choose **Create app**: name "Daily Meal", type App, Free.
5. Complete **Set up your app**: privacy policy URL, ads (No), content rating, target audience, data safety (answers are in `store/LISTING.md`), and app category Food & Drink.
6. **Main store listing:** paste the text from `LISTING.md`. Upload `icon-512.png`, `feature-graphic-1024x500.png`, and 2–8 images from `screenshots/google-play/`.
7. **Testing → Closed testing → Create release:** keep Google Play App Signing turned on, upload the `.aab`, add testers, then start the rollout. After the test period, go to **Production → Create release** and use the same `.aab` (or a newer one).

To test on a real Android phone first, install `dist\daily-meal-debug.apk` (copy it to the phone and allow installs from that source).

---

## 3. Apple App Store

iOS apps can only be built on a Mac. The included cloud build (`.github/workflows/ios.yml`) runs on a GitHub-hosted Mac, so you can do everything from this PC.

1. **Join the Apple Developer Program** at https://developer.apple.com/programs/ (USD 99 per year).
2. In **App Store Connect** (https://appstoreconnect.apple.com), go to **Apps → + → New App**: platform iOS, name "Daily Meal", bundle ID `com.dailymeal.app` (register it under Certificates, IDs & Profiles → Identifiers if it isn't listed), SKU `dailymeal`.
3. **Create an API key:** Users and Access → Integrations → App Store Connect API → **+**, with the App Manager role. Download the `.p8` file (you can download it only once) and note the Key ID and Issuer ID.
4. **Put the project on GitHub** as a private repository and add four repository secrets (Settings → Secrets and variables → Actions):
   - `APPLE_TEAM_ID`: from developer.apple.com → Membership
   - `ASC_KEY_ID`, `ASC_ISSUER_ID`: from step 3
   - `ASC_KEY_P8_BASE64`: the .p8 file base64-encoded. This command copies it to the clipboard:
     ```powershell
     [Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\path\to\AuthKey_XXXX.p8")) | Set-Clipboard
     ```
5. On GitHub, go to **Actions → iOS build and upload → Run workflow** and enter build number 1 (use a higher number for each new upload). About 10–15 minutes later the build appears in App Store Connect → TestFlight.
6. In App Store Connect, fill in the listing from `LISTING.md`. Upload the iPhone screenshots (1206 × 2622) from `screenshots/app-store-iphone/`, set App Privacy to "Data Not Collected", and add the privacy policy URL and a support URL.
7. Select the build, answer the export compliance question ("None of the algorithms…"; the app already declares no custom encryption), then **Submit for Review**.

Apple's guideline 4.2 asks for apps that feel native rather than a website in a wrapper. Daily Meal works offline, uses the native share sheet, haptics, keep-awake and timers, which helps. If a reviewer pushes back, reply in App Review explaining these features.

---

## Updating the app later
1. Make changes to the web files, then increase `versionCode` / `versionName` in `android/app/build.gradle`.
2. Android: run `npm run android:bundle` and upload the new `.aab`.
3. iOS: run the GitHub workflow again with a higher build number.

Useful commands:
```powershell
npm run sync            # copy the web app into both native projects
npm run android:apk     # build a test APK
node tools/make-icons.mjs; npx capacitor-assets generate --android --ios   # after changing the logo
```
