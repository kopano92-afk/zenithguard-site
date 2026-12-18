// Export the waitlist and partner enquiries to CSV files you can open in Excel or Google Sheets.
//
// One-time setup (run inside the zenithguard-site folder):
//   1. Firebase console > Project settings > Service accounts > "Generate new private key".
//      Save the downloaded file as tools/service-account.json
//      KEEP THIS FILE SECRET: it gives full access to your database. Never put it in /public,
//      never email it, never commit it to GitHub.
//   2. npm install --prefix tools firebase-admin
//
// Every time you want a fresh export:
//   node tools/export-waitlist.mjs
//
// It creates waitlist.csv and partners.csv in the zenithguard-site folder.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('./package.json', import.meta.url));
const admin = require('firebase-admin');

const key = JSON.parse(readFileSync(new URL('./service-account.json', import.meta.url)));
admin.initializeApp({ credential: admin.credential.cert(key) });
const db = admin.firestore();

// Quote every cell, and stop spreadsheet formulas (cells starting with = + - @) from running
const cell = v => {
  let s = v == null ? '' : (v.toDate ? v.toDate().toISOString().replace('T', ' ').slice(0, 16) : String(v));
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
};
async function dump(col, fields, file) {
  const snap = await db.collection(col).orderBy('createdAt', 'asc').get();
  const rows = [fields.join(',')];
  snap.forEach(d => { const x = d.data(); rows.push(fields.map(f => cell(x[f])).join(',')); });
  writeFileSync(file, '﻿' + rows.join('\n'));
  console.log(`${col}: ${snap.size} entries -> ${file}`);
}
await dump('waitlist', ['createdAt', 'name', 'email', 'platform', 'city'], 'waitlist.csv');
await dump('partners', ['createdAt', 'name', 'org', 'email', 'type', 'size', 'role', 'message'], 'partners.csv');
process.exit(0);
