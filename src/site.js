// Waitlist, partner enquiries and launch info (Cloud Firestore)
import { firebaseConfig, appCheckSiteKey } from './firebase-config.js';

const form = document.getElementById('wlForm'), msg = document.getElementById('wlMsg');
const say = (t, cls) => { msg.textContent = t; msg.className = 'wl-msg ' + (cls || ''); };
const configured = !firebaseConfig.apiKey.startsWith('PASTE');
let db, fs, ready = null;

// Firebase loads after the page has finished loading, so it never slows down the first paint.
// Forms that are submitted earlier simply wait for it.
function connect() {
  if (ready) return ready;
  ready = (async () => {
    if (!configured) return;
    try {
      fs = await import('./vendor/firebase.js');
      const app = fs.initializeApp(firebaseConfig);
      if (appCheckSiteKey) fs.initializeAppCheck(app, { provider: new fs.ReCaptchaEnterpriseProvider(appCheckSiteKey), isTokenAutoRefreshEnabled: true });
      db = fs.getFirestore(app);
      // Launch info you control from the Firebase console (Firestore > site > config)
      fs.getDoc(fs.doc(db, 'site', 'config')).then(snap => { if (snap.exists() && window.zgApplyConfig) window.zgApplyConfig(snap.data()); }).catch(e => console.warn('Site config not loaded', e && e.code));
    } catch (e) { console.error(e); }
  })();
  return ready;
}
const whenIdle = () => (window.requestIdleCallback ? requestIdleCallback(connect, { timeout: 2500 }) : setTimeout(connect, 1200));
if (document.readyState === 'complete') whenIdle(); else addEventListener('load', whenIdle, { once: true });

// Stop spreadsheet formulas sneaking in through form fields (CSV/Excel export safety)
const safe = (t, max) => t.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().replace(/^[=+\-@\s]+/, '').trim().slice(0, max);
let lastSend = 0;
const tooFast = () => { const n = Date.now(); if (n - lastSend < 4000) return true; lastSend = n; return false; };

async function hash(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function showDone() {
  document.querySelector('[data-wl-form-wrap]').style.display = 'none';
  document.querySelector('[data-wl-done]').style.display = 'block';
}
try { if (localStorage.getItem('zg_waitlisted')) showDone(); } catch (e) {}

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (form.website.value) return; // bot trap
  const name = safe(form.name.value, 80), email = form.email.value.trim().toLowerCase().slice(0, 254), city = safe(form.city.value, 80);
  const platform = form.querySelector('input[name=platform]:checked').value;
  if (!name) return say('Please add your first name.', 'err');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return say('Please check your email address.', 'err');
  if (!document.getElementById('wlConsent').checked) return say('Please tick the box so we can email you about the launch.', 'err');
  await connect();
  if (!db) return say('The waitlist isn\'t connected yet. Please try again soon.', 'err');
  if (tooFast()) return;

  const btn = form.querySelector('button[type=submit]'); btn.disabled = true; say('Saving your spot...');
  const data = { name, email, platform, consent: true, source: 'website', createdAt: fs.serverTimestamp() };
  if (city) data.city = city;
  try {
    await fs.setDoc(fs.doc(db, 'waitlist', await hash(email)), data);
    try { localStorage.setItem('zg_waitlisted', '1'); } catch (e) {}
    showDone();
  } catch (err) {
    console.error(err);
    if (err.code === 'permission-denied') { say('Looks like this email is already on the list. You\'re all set.', 'ok'); }
    else say('Something went wrong. Please check your connection and try again.', 'err');
    btn.disabled = false;
  }
});

// Partner enquiries
const pf = document.getElementById('pForm'), pOut = document.getElementById('pMsgOut');
const psay = (t, c) => { pOut.textContent = t; pOut.className = 'wl-msg ' + (c || ''); };
pf.addEventListener('submit', async e => {
  e.preventDefault(); if (document.getElementById('pHp').value) return;
  const v = id => document.getElementById(id).value.trim();
  const name = safe(v('pName'), 80), org = safe(v('pOrg'), 120), email = v('pEmail').toLowerCase().slice(0, 254), role = safe(v('pRole'), 80), message = safe(v('pMsg'), 600);
  if (!name || !org) return psay('Please add your name and organisation.', 'err');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return psay('Please check your email address.', 'err');
  if (!document.getElementById('pConsent').checked) return psay('Please tick the box so we can contact you.', 'err');
  await connect();
  if (!db) return psay('Enquiries aren\'t connected yet. Email hello@zenithguard.co.za instead.', 'err');
  if (tooFast()) return;
  const btn = pf.querySelector('button[type=submit]'); btn.disabled = true; psay('Sending…');
  const data = { name, org, email, type: v('pType'), size: v('pSize'), consent: true, createdAt: fs.serverTimestamp() };
  if (role) data.role = role; if (message) data.message = message;
  try { await fs.addDoc(fs.collection(db, 'partners'), data); document.querySelector('[data-p-wrap]').style.display = 'none'; document.querySelector('[data-p-done]').style.display = 'block'; }
  catch (err) { console.error(err); psay('Something went wrong. Please try again or email hello@zenithguard.co.za.', 'err'); btn.disabled = false; }
});
