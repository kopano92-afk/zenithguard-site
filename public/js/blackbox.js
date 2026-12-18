/* Zenith Guard "black box": remembers where a visitor was and any errors, so if the page
   crashes and reloads we can see what happened. Open the site with ?debug=1 to view it. */
(() => {
  const K = 'zg_bb', now = () => Date.now();
  let prev = null; try { prev = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) {}
  // The last session never said goodbye (no pagehide) and was alive seconds ago: the tab crashed or was reloaded by the browser
  const crashed = !!(prev && !prev.clean && now() - prev.t < 20000);
  const bb = {
    t: now(), clean: false, sec: '', y: 0, frames: 0, slow: 0, errs: [],
    crashes: ((prev && prev.crashes) || 0) + (crashed ? 1 : 0),
    last: crashed ? { sec: prev.sec, y: prev.y, at: new Date(prev.t).toLocaleTimeString(), errs: prev.errs, slow: prev.slow, voice: prev.voice, sound: prev.sound } : ((prev && prev.last) || null),
    device: `${screen.width}x${screen.height} @${devicePixelRatio}x · ${navigator.userAgent.replace(/^Mozilla\/5.0 /, '').slice(0, 110)}`
  };
  // After a crash, run the rest of this visit in a lighter mode so the phone copes
  let lite = false; try { if (crashed) sessionStorage.setItem('zg_lite', '1'); lite = sessionStorage.getItem('zg_lite') === '1'; } catch (e) {}
  if (lite) document.documentElement.classList.add('zg-lite');
  const NAMES = { hero: 'Meet Zenith Guard', reality: 'The reality', incident: 'The walk home', manifesto: 'The walk home', story: 'Seven scenes', gallery: 'A closer look', different: "Why it's different", scenarios: 'Every scenario', practice: 'Your turn', all: 'The toolkit', partners: 'For organisations', credits: 'Credits', join: 'Reserve your seat', faq: 'Ask Zenith' };
  if (crashed && prev.sec && NAMES[prev.sec] && !/[?&]debug=1/.test(location.search)) {
    const offer = () => {
      const t = document.createElement('div'); t.className = 'resume'; t.setAttribute('role', 'status');
      const sp = document.createElement('span'); sp.textContent = 'Sorry about that. We made things lighter for your phone.';
      const go = document.createElement('button'); go.type = 'button'; go.textContent = 'Continue: ' + NAMES[prev.sec]; go.className = 'go';
      go.onclick = () => { t.remove(); const el = document.getElementById(prev.sec); if (el) scrollTo(0, el.getBoundingClientRect().top + scrollY); };
      const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Dismiss'); x.className = 'x'; x.onclick = () => t.remove();
      t.append(sp, go, x); document.body.appendChild(t); setTimeout(() => t.remove(), 15000);
    };
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(offer, 1500)); else setTimeout(offer, 1500);
  }
  const save = () => { bb.t = now(); try { localStorage.setItem(K, JSON.stringify(bb)); } catch (e) {} };
  const err = m => { bb.errs.push(new Date().toLocaleTimeString() + ' ' + String(m).slice(0, 180)); bb.errs = bb.errs.slice(-6); save(); };
  addEventListener('error', e => err((e.message || 'error') + ' @' + String(e.filename || '').split('/').pop() + ':' + (e.lineno || '')));
  addEventListener('unhandledrejection', e => err('promise: ' + ((e.reason && e.reason.message) || e.reason)));
  addEventListener('pagehide', () => { bb.clean = true; save(); });
  addEventListener('pageshow', () => { bb.clean = false; save(); });
  // slow-frame counter
  let lastF = performance.now();
  const f = t => { const d = t - lastF; lastF = t; bb.frames++; if (d > 120 && !document.hidden) bb.slow++; requestAnimationFrame(f); };
  requestAnimationFrame(f);
  setInterval(() => {
    bb.y = Math.round(scrollY);
    const mid = innerHeight / 2; let s = '';
    document.querySelectorAll('body > section[id], body > header[id]').forEach(x => { const r = x.getBoundingClientRect(); if (r.top < mid && r.bottom > mid) s = x.id; });
    bb.sec = s; bb.voice = !!(window.zgNarrator && window.zgNarrator.on);
    bb.sound = (document.getElementById('sndTxt') || {}).textContent || '';
    save();
  }, 1000);
  save();
  window.zgBlackBox = bb;

  if (!/[?&]debug=1/.test(location.search)) return;
  const show = () => {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:99999;background:rgba(0,0,0,.92);color:#9FE0B5;font:12px/1.45 ui-monospace,Menlo,monospace;padding:10px 12px;border:1px solid #2f6a45;border-radius:12px;max-height:46vh;overflow:auto;white-space:pre-wrap';
    const pre = document.createElement('div'); box.appendChild(pre);
    const bar = document.createElement('div'); bar.style.cssText = 'display:flex;gap:8px;margin-top:8px';
    const mk = (t, fn) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'background:#1DB954;color:#000;border:0;border-radius:8px;padding:6px 10px;font:600 12px system-ui'; b.onclick = fn; bar.appendChild(b); };
    mk('Copy report', () => { navigator.clipboard && navigator.clipboard.writeText(pre.textContent); });
    mk('Reset', () => { bb.crashes = 0; bb.last = null; bb.errs = []; bb.slow = 0; save(); });
    mk('Hide', () => box.remove());
    box.appendChild(bar); document.body.appendChild(box);
    let fr0 = bb.frames, t0 = performance.now();
    setInterval(() => {
      const fps = Math.round((bb.frames - fr0) * 1000 / (performance.now() - t0)); fr0 = bb.frames; t0 = performance.now();
      pre.textContent =
`ZENITH DEBUG
now: section=${bb.sec || '-'} scroll=${bb.y} fps=${fps} slowFrames=${bb.slow} sound=${bb.sound} voice=${bb.voice}
crashes/reloads detected: ${bb.crashes}
last crash: ${bb.last ? `at ${bb.last.at} in "${bb.last.sec}" (scroll ${bb.last.y}), sound=${bb.last.sound}, voice=${bb.last.voice}, slowFrames=${bb.last.slow}` : 'none'}
${bb.last && bb.last.errs && bb.last.errs.length ? 'errors before crash:\n  ' + bb.last.errs.join('\n  ') + '\n' : ''}errors now: ${bb.errs.length ? '\n  ' + bb.errs.join('\n  ') : 'none'}
lite mode: ${lite}
device: ${bb.device}`;
    }, 1000);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', show); else show();
})();
