// ===== Your Firebase settings =====
// Firebase console > Project settings (gear icon) > General > Your apps > Web app > "SDK setup and configuration" > Config.
// These values are public by design (every Firebase website ships them). Your data is protected by firestore.rules,
// App Check and the API-key restrictions described in ADMIN-GUIDE.md, not by hiding these.
export const firebaseConfig = {
  apiKey: "AIzaSyC2TKPiaEVkhl79SA3Kjjimjpa1l4kuMi0",
  authDomain: "zenith-guard-public-website.firebaseapp.com",
  projectId: "zenith-guard-public-website",
  storageBucket: "zenith-guard-public-website.firebasestorage.app",
  messagingSenderId: "664777550797",
  appId: "1:664777550797:web:57cc18f02ce3fc26897284"
};

// Optional but recommended: spam protection with App Check (reCAPTCHA v3). Paste the reCAPTCHA v3 SITE key here.
// Leave empty to switch it off. See ADMIN-GUIDE.md, step "Turn on spam protection".
// Spam protection via App Check — Fraud Defense (reCAPTCHA Enterprise) site key.
// site.js uses ReCaptchaEnterpriseProvider with this. Leave empty to switch App Check off.
export const appCheckSiteKey = "6LeGHTAuAAAAAOB2D-s7TBpPbrVTmgeBaw4dhREj";