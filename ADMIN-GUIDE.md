# Zenith Guard website: admin guide

Everything you need to put zenithguard.co.za live on Firebase, change the launch info without touching code, and keep the site secure.

---

## Part 1: One-time Firebase setup (about 15 minutes)

1. **Create the project.** Go to https://console.firebase.google.com and click **Create a project**. Name it `zenith-guard`. You can switch Google Analytics off.
2. **Stay on the free Spark plan.** You can't be billed on it, so even if bots attack the waitlist, the worst that can happen is the daily free limit is reached. You don't need to upgrade for this website.
3. **Create the database.**
   - Go to **Build → Firestore Database → Create database**.
   - Choose **Standard edition**.
   - Choose the location **africa-south1 (Johannesburg)**. This keeps waitlist data in South Africa and can't be changed later.
   - Start in **production mode**.
4. **Register the website.**
   - Go to **Project settings** (the gear icon) → **Your apps** → click the **</>** (Web) icon.
   - Nickname it `website`, then click **Register app**.
   - Firebase shows a block called `firebaseConfig`. Keep that page open.
5. **Paste the config.** *(Already done in your copy: your project's keys are filled in.)*
   - Open `public/js/firebase-config.js` in any text editor (Notepad is fine).
   - Replace each `PASTE_...` value with the matching value from Firebase.
   - Save. This is the **only** code file you ever need to edit.

> These keys are meant to be public. Every Firebase website ships them. Your data is protected by the security rules, not by hiding the keys.

---

## Part 2: Deploy the site (from your computer)

You need a laptop or desktop for this part (Windows, Mac or Linux).

1. Install **Node.js LTS** from https://nodejs.org.
2. Unzip `zenithguard-site.zip`, for example into `Documents/zenithguard-site`.
3. Open a terminal **in that folder**:
   - **Windows:** open the folder, click the address bar, type `cmd` and press Enter.
   - **Mac:** right-click the folder → **New Terminal at Folder**.
4. Run these commands one at a time:

```
npm install -g firebase-tools
firebase login
firebase use --add
```

   For `firebase use --add`, pick your `zenith-guard` project and type `default` as the alias.

5. Deploy the security rules and the website:

```
firebase deploy --only firestore:rules,hosting
```

When it finishes, it shows a link like `https://zenith-guard.web.app`. Your site is live there. Open it and test the waitlist.

**Every later update** is just this one command, run from the same folder:

```
firebase deploy --only hosting
```

---

## Part 3: Connect zenithguard.co.za (HostAfrica)

1. In Firebase, go to **Hosting → Add custom domain**.
   - Enter `zenithguard.co.za` and continue.
   - Add `www.zenithguard.co.za` as well, and tick **Redirect** to `zenithguard.co.za`.
2. Firebase shows you some DNS records. There will be a **TXT** record (`hosting-site=...`) and one or more **A** records. Copy them exactly as shown.
3. Log in to HostAfrica and open the DNS settings:
   - **Client Area → Domains → My Domains → zenithguard.co.za → Manage → DNS Management**.
   - If you also have a HostAfrica hosting package, the same settings are in **cPanel → Zone Editor**.
4. In HostAfrica's DNS:
   - **Add** the TXT record and the A record(s) Firebase gave you. For the root domain the "Host/Name" is `@` (or leave it blank); for www it's `www`.
   - **Delete** any other **A**, **AAAA** or **CNAME** records for `@` and `www` that point somewhere else (for example HostAfrica's parking page). Firebase can't issue your padlock (SSL) certificate while those exist.
   - **Do not delete MX records** if you use email on the domain (such as hello@zenithguard.co.za).
5. Back in Firebase, click **Verify**.
   - DNS changes can take a few hours, and up to 24 hours.
   - Firebase then sets up the SSL padlock automatically. That can also take up to 24 hours.

---

## Part 4: Change the launch info (no code, no redeploy)

The countdown, launch date, "Out now" state, store buttons and the announcement banner all come from **one record in your database**. Change it in the Firebase console, from your phone or laptop, and the site updates the next time someone opens it.

**First time only: create the record**

1. Go to **Firestore Database → Data → Start collection**. Collection ID: `site`.
2. Document ID: `config`.
3. Add these fields:

| Field | Type | What it does | Example |
|---|---|---|---|
| `launchDate` | string | The countdown target. **Leave it empty to show "Coming soon".** | `2027-02-01T09:00:00+02:00` |
| `live` | boolean | `true` = the app is out: the countdown hides and the store buttons show | `false` |
| `androidUrl` | string | Your Google Play link (only `https://play.google.com/...` links are accepted) | (empty) |
| `iosUrl` | string | Your App Store link (only `https://apps.apple.com/...` links are accepted) | (empty) |
| `banner` | string | A short announcement at the top of the site. Empty = no banner. Max 140 characters. | `Early testing starts in January` |

**What visitors see**

- `launchDate` empty → "Coming soon" everywhere and no countdown. **This is the current setting.**
- `launchDate` set → "Launching 1 February 2027" and a live countdown.
- When the date passes, or `live` is `true` → "Out now", with your store buttons.

**Date format:** `YYYY-MM-DDTHH:MM:SS+02:00`. For example, 9 am on 15 March 2027 is `2027-03-15T09:00:00+02:00`. The `+02:00` means South African time.

Only you can change this record. The website can read it but never write to it.

---

## Part 5: Finish the security set-up (recommended, about 10 minutes)

The website is already hardened (see the security summary at the end of this guide). These last switches need your Google login:

1. **Turn on two-step verification** on the Google account that owns Firebase: https://myaccount.google.com/security. That account is the key to all your waitlist data.
2. **Turn on spam protection (App Check)**:
   - **Get a site key.** Go to https://www.google.com/recaptcha/admin/create.
     - Choose **reCAPTCHA v3**.
     - Add the domains `zenithguard.co.za`, `www.zenithguard.co.za` and `zenith-guard.web.app`.
     - Copy the **site key** and the **secret key**.
   - **Register it in Firebase.** Go to **Build → App Check → Apps**, select your web app, choose **reCAPTCHA**, and paste the **secret key**.
   - **Connect it to the site.** Paste the **site key** into `public/js/firebase-config.js` as `appCheckSiteKey`, then deploy (`firebase deploy --only hosting`).
   - **Switch on enforcement after a few days.** Wait 2–3 days, check the App Check metrics show mostly "verified" requests, then click **Enforce** for Cloud Firestore. From then on, bots that skip the website can't write to your database.
3. **Restrict your API key.**
   - Go to https://console.cloud.google.com → **APIs & Services → Credentials** → click **Browser key (auto created by Firebase)**.
   - Under **Application restrictions**, choose **Websites** and add:
     - `https://zenithguard.co.za/*`
     - `https://www.zenithguard.co.za/*`
     - `https://zenith-guard.web.app/*`
     - `https://zenith-guard.firebaseapp.com/*`
   - Click **Save**.
4. **Check the headers** after the domain is live. Go to https://securityheaders.com, enter `https://zenithguard.co.za`, and you should get an A grade.
5. **POPIA:** register your Information Officer with the Information Regulator (https://inforegulator.org.za) before you start emailing the waitlist.

---

## Viewing your waitlist

Go to **Firestore Database → Data → waitlist**. Each entry is one person. Partner enquiries are under **partners**. Nobody else can read these: the website can only *add* entries, never read them back.

### Export the waitlist to a spreadsheet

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

---

## Security summary (what's already in place)

- **Locked-down database rules:**
  - Visitors can only add a valid waitlist entry or partner enquiry, and read the public launch info.
  - Nobody can read, list, edit or delete other people's details.
  - Each email can sign up once.
  - Every field is checked for type, length and format.
- **Strict Content-Security-Policy:**
  - Only the site's own scripts can run (plus Google reCAPTCHA once App Check is on). Injected scripts are blocked.
  - The site can't be embedded in other websites (clickjacking protection).
  - HTTPS is enforced (HSTS).
  - Camera, microphone, location and motion sensors are switched off for the website.
- **No third-party code at runtime:** fonts, icons and the Firebase SDK (v13) are served from your own domain. That's faster and more private, and nobody else's server can change your site.
- **Form protection:**
  - A hidden bot trap field.
  - A limit of one submission every few seconds.
  - Text that could act as a spreadsheet formula (e.g. starting with `=`) is cleaned on the site and rejected by the database, so exporting to Excel is safe.
- **Launch-info record is validated:**
  - Only real Play Store and App Store links are accepted.
  - The banner is always shown as plain text.
