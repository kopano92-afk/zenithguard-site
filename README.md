# zenithguard.co.za

Launch website for Zenith Guard. Static site on Firebase Hosting, waitlist in Cloud Firestore.

**Start here: [ADMIN-GUIDE.md](ADMIN-GUIDE.md)**: deploy, connect the HostAfrica domain, change the launch date/banner from the Firebase console, and security set-up.

## Files
- `public/index.html` - the website
- `public/privacy.html`, `public/terms.html` - privacy notice and terms of use
- `public/js/firebase-config.js` - **the only file you edit** (your Firebase keys + optional App Check key)
- `public/js/app.js` - site behaviour (animations, story, practice app, narrator, launch info)
- `public/js/site.js` - waitlist, partner form, loads launch info from Firestore `site/config`
- `public/js/vendor/firebase.js` - Firebase SDK v13 (self-hosted), `public/js/icons.js` - icons
- `public/voice/` - recorded narrator lines, `public/fonts/` - self-hosted fonts
- `firestore.rules` - database security rules, `firebase.json` - hosting + security headers
- `tools/export-waitlist.mjs` - exports the waitlist and partner enquiries to CSV (see below)

## Deploy
```
firebase deploy --only firestore:rules,hosting
```

## Editing the site code
`public/js/app.js` and `public/js/site.js` are minified for speed. The readable versions are in `src/`.
After changing a file in `src/`, rebuild with:
```
npx esbuild src/app.js --minify --target=es2019 --outfile=public/js/app.js
npx esbuild src/site.js --minify --format=esm --target=es2020 --outfile=public/js/site.js
```

## Export the waitlist to a spreadsheet

The Firebase console shows each sign-up (**Firestore Database → Data → waitlist**), but it has no download button. Use the export tool for a spreadsheet.

**One-time setup** (in the `zenithguard-site` folder, in Terminal):

1. In Firebase, go to **Project settings → Service accounts → Generate new private key**.
2. Save the downloaded file as **`tools/service-account.json`**.
3. Install the tool:
   ```
   npm install --prefix tools firebase-admin
   ```

**Every time you want a fresh list:**
```
node tools/export-waitlist.mjs
```
This creates **`waitlist.csv`** and **`partners.csv`** in the `zenithguard-site` folder. Open them in Excel, Numbers or Google Sheets. Columns:

- waitlist: date, name, email, phone type, city
- partners: date, name, organisation, email, type, size, role, message

**Keep `service-account.json` secret.** It contains a private key with full access to your database, bypassing all security rules.

- Never put it in `public/`, email it, share it on WhatsApp, upload it to Drive or GitHub, or paste it into a chat.
- It isn't deployed: `firebase deploy` only uploads `public/`, and both `tools/` and the key are excluded.
- The exported CSV files contain people's personal details (POPIA). Store them privately and delete old copies you no longer need.
- **If the key ever leaks**, revoke it: go to **Project settings → Service accounts → Manage service account permissions**, delete the key, and generate a new one.

## Licence

© 2026 Zenith Guard. All rights reserved. This code is public for viewing only. See [LICENSE](LICENSE).
