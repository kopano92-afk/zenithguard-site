
/* Zenith Guard site script. Launch info (date, live, store links, banner) is NOT set here:
   it comes from Firebase > Firestore > site > config. See ADMIN-GUIDE.md. */
  // ===== Basics: icons, footer year, mobile menu =====
  try { lucide.createIcons(); } catch (e) {}
  (() => { const y = document.getElementById('yr'); if (y) y.textContent = new Date().getFullYear(); })();
  (() => {
    const menuBtn = document.getElementById('menuBtn'), navLinks = document.getElementById('navLinks');
    if (!menuBtn || !navLinks) return;
    const set = open => { navLinks.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
    menuBtn.addEventListener('click', e => { e.stopPropagation(); set(!navLinks.classList.contains('open')); });
    navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('click', e => { if (navLinks.classList.contains('open') && !navLinks.contains(e.target)) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  })();

  // ===== Cached section geometry: avoids forced layouts every animation frame =====
  window.zgRect = (() => {
    const m = new WeakMap(); let ver = 0; const bump = () => { ver++; };
    addEventListener('resize', bump); addEventListener('load', bump); addEventListener('orientationchange', bump);
    if (document.fonts) document.fonts.ready.then(bump);
    if ('ResizeObserver' in window) new ResizeObserver(bump).observe(document.body);
    return el => { let c = m.get(el); if (!c || c.v !== ver) { const r = el.getBoundingClientRect(); c = { v: ver, top: r.top + scrollY, h: r.height }; m.set(el, c); } const top = c.top - scrollY; return { top, bottom: top + c.h, height: c.h }; };
  })();
  // ===== Launch info (defaults, overridden by Firestore site/config) =====
  (() => {
    const DEFAULTS = { launchDate: '', live: false, androidUrl: '', iosUrl: '', banner: '' };
    const TZ = 'Africa/Johannesburg';
    const fmtLong = new Intl.DateTimeFormat('en-ZA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ });
    const fmtShort = new Intl.DateTimeFormat('en-ZA', { month: 'short', year: 'numeric', timeZone: TZ });
    const okUrl = (u, hosts) => { try { const x = new URL(u); return x.protocol === 'https:' && hosts.includes(x.hostname) ? x.href : ''; } catch (e) { return ''; } };
    // Only accept well-formed values, whatever is stored in the database
    const clean = raw => {
      const c = Object.assign({}, DEFAULTS);
      if (!raw || typeof raw !== 'object') return c;
      if (typeof raw.launchDate === 'string' && raw.launchDate.trim()) { const d = new Date(raw.launchDate.trim()); if (!isNaN(d)) c.launchDate = d.toISOString(); }
      c.live = raw.live === true;
      c.androidUrl = typeof raw.androidUrl === 'string' ? okUrl(raw.androidUrl, ['play.google.com']) : '';
      c.iosUrl = typeof raw.iosUrl === 'string' ? okUrl(raw.iosUrl, ['apps.apple.com']) : '';
      c.banner = typeof raw.banner === 'string' ? raw.banner.trim().slice(0, 140) : '';
      return c;
    };
    let cfg = clean((() => { try { return JSON.parse(localStorage.getItem('zg_cfg') || 'null'); } catch (e) { return null; } })());
    const pad = n => String(n).padStart(2, '0');
    const $$ = sel => document.querySelectorAll(sel);
    // "Coming soon" blocks next to every countdown (created once)
    $$('[data-countdown]').forEach(c => { const d = document.createElement('div'); d.className = 'cd-soon'; d.setAttribute('aria-live', 'polite'); d.innerHTML = '<b>Coming soon</b><span>The launch date is on its way. Join the waitlist and you\'ll hear it first.</span>'; c.after(d); });
    const launchAt = () => cfg.launchDate ? new Date(cfg.launchDate) : null;
    const isLive = () => cfg.live || (launchAt() && launchAt() <= new Date());
    function render() {
      const at = launchAt(), live = isLive();
      document.documentElement.classList.toggle('zg-soon', !at && !live);
      document.documentElement.classList.toggle('zg-live', !!live);
      $$('[data-launch-text]').forEach(el => {
        if (live) el.textContent = el.dataset.prefix ? 'Out now' : 'Available now';
        else if (at) el.textContent = (el.dataset.prefix || '') + fmtLong.format(at);
        else el.textContent = el.dataset.soon || 'Coming soon';
      });
      $$('[data-launch-short]').forEach(el => el.textContent = live ? 'Now' : at ? fmtShort.format(at) : 'Soon');
      $$('[data-has-date]').forEach(el => el.hidden = !at || live);
      $$('[data-store-links]').forEach(el => {
        el.textContent = '';
        [[cfg.androidUrl, 'Get it on Google Play'], [cfg.iosUrl, 'Download on the App Store']].forEach(([u, t]) => { if (!u) return; const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.className = 'btn btn-primary btn-sm'; a.textContent = t; el.appendChild(a); });
      });
      let bn = document.getElementById('annc');
      if (cfg.banner) {
        if (!bn) { bn = document.createElement('div'); bn.id = 'annc'; bn.className = 'annc'; bn.setAttribute('role', 'status'); const t = document.createElement('span'); const x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Dismiss'); x.textContent = '×'; x.onclick = () => { bn.remove(); try { sessionStorage.setItem('zg_annc', cfg.banner); } catch (e) {} }; bn.append(t, x); document.body.appendChild(bn); }
        let dismissed = false; try { dismissed = sessionStorage.getItem('zg_annc') === cfg.banner; } catch (e) {}
        if (dismissed) bn.remove(); else bn.firstChild.textContent = cfg.banner;
      } else if (bn) bn.remove();
      tick();
    }
    function tick() {
      const at = launchAt(); if (!at || isLive()) return;
      const diff = Math.max(0, at - new Date());
      if (diff === 0) { render(); return; }
      const d = Math.floor(diff / 864e5), h = Math.floor(diff / 36e5) % 24, m = Math.floor(diff / 6e4) % 60, s = Math.floor(diff / 1e3) % 60;
      $$('[data-countdown]').forEach(c => { c.querySelector('[data-d]').textContent = d; c.querySelector('[data-h]').textContent = pad(h); c.querySelector('[data-m]').textContent = pad(m); c.querySelector('[data-s]').textContent = pad(s); });
    }
    window.zgApplyConfig = raw => { cfg = clean(raw); try { localStorage.setItem('zg_cfg', JSON.stringify(cfg)); } catch (e) {} render(); };
    window.zgEndLine = () => { const at = launchAt(); return at && fmtLong.format(at) === '1 February 2027' ? 'Zenith Guard. Coming to your phone on the first of February, twenty twenty-seven. Reserve your seat.' : 'Zenith Guard. Coming soon to your phone. Reserve your seat.'; };
    render(); setInterval(tick, 1000);
  })();

  // Reveal on scroll
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 }) : null;
  document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));

  // ===== Practice simulator =====
  (() => {
    const $ = id => document.getElementById(id);
    const sim = $('sim'), phone = $('simPhone'), nav = $('simNav');
    const icons = () => { try { lucide.createIcons(); } catch (e) {} };
    const store = { get(k, d) { try { const v = localStorage.getItem('zg_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('zg_' + k, JSON.stringify(v)); } catch (e) {} } };

    // ---------- State ----------
    const S = {
      safe: null, distress: null,
      people: [{ name: 'Naledi', ini: 'NM', role: 'both' }],
      recs: [{ t: 'Audio recording', d: 'Fake call · last Friday 21:45', shared: false }],
      done: store.get('missions', {})
    };
    const NAV_TABS = { home: 'home', timer: 'timer', timerrun: 'timer', menu: 'menu', circle: 'menu', messages: 'menu', profile: 'menu', features: 'menu', fakecall: 'menu', recordings: 'menu', cg: 'menu', link: 'menu' };
    let current = 'home', timers = [];
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

    function toast(t) { const el = $('simToast'); el.textContent = t; el.style.display = 'block'; clearTimeout(el._t); el._t = setTimeout(() => el.style.display = 'none', 2000); }
    function go(name) {
      sim.querySelectorAll('.sc').forEach(s => s.classList.toggle('on', s.dataset.sc === name));
      current = name;
      const tab = NAV_TABS[name];
      nav.classList.toggle('hide', !tab);
      nav.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
      phone.classList.remove('vibrate');
      if (onEnter[name]) onEnter[name]();
      refreshCoach();
    }
    sim.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); } });

    // clock + greeting
    const tickClock = () => { const d = new Date(); $('simClock').textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); const h = d.getHours(); $('greet').textContent = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
    tickClock(); setInterval(tickClock, 30000);

    // ---------- Missions ----------
    const MISSIONS = [
      { id: 'sos', t: 'Send an SOS and cancel it', h: 'On Home, press and hold the red SOS button for 3 seconds. Then tap "I\'m safe" and draw your pattern.', start: 'home', target: 'simSos' },
      { id: 'patterns', t: 'Set your safe and distress patterns', h: 'Menu → Protection Profile → Set my patterns. Draw two different shapes.', start: 'profile', target: 'setPatterns' },
      { id: 'distress', t: 'Try your secret distress pattern', h: 'Send an SOS, tap "I\'m safe", and draw your distress pattern instead. Watch what happens.', start: 'home', target: 'simSos' },
      { id: 'timer', t: 'Start a safety timer and check in', h: 'In the Check in tab, pick a time, start the timer, then tell us you\'re okay when it ends.', start: 'timer', target: 'tStart' },
      { id: 'unsafe', t: 'Get help when you feel followed', h: 'On Home, tap "I think someone\'s following me", then alert your guardians.', start: 'home', target: 'tUnsafe' },
      { id: 'fake', t: 'Answer a fake call', h: 'Menu → Fake Call. Choose who\'s calling, tap Ring me, then answer.', start: 'fakecall', target: 'fcGo' },
      { id: 'circle', t: 'Link a guardian with a code', h: 'Menu → Your Circle → Invite a guardian. Share a code or enter one.', start: 'circle', target: 'cInvite' },
      { id: 'route', t: 'Plan and save a route', h: 'Menu → Plan a route. Tap the map twice to set your start and end, then save it.', start: 'route', target: 'rtMap' },
      { id: 'foot', t: 'Find the busiest street', h: 'Menu → Foot traffic. Tap a green dot. Green means lots of people around.', start: 'foot', target: 'ftDots' },
      { id: 'shake', t: 'Switch on Shake for SOS', h: 'Menu → Safety Features. Switch on Shake for SOS, then practise a shake.', start: 'features', target: 'fShake' }
    ];
    let active = null;
    function renderMissions() {
      const ol = $('missions'); ol.innerHTML = '';
      MISSIONS.forEach((m, i) => {
        const li = document.createElement('li');
        li.innerHTML = `<button class="mission ${S.done[m.id] ? 'done' : ''} ${active === m.id ? 'active' : ''}"><span class="n">${S.done[m.id] ? '✓' : i + 1}</span><span><b>${m.t}</b><span>${m.h}</span></span></button>`;
        li.firstChild.addEventListener('click', () => startMission(m.id));
        ol.appendChild(li);
      });
      const n = MISSIONS.filter(m => S.done[m.id]).length;
      $('mCount').textContent = `${n}/${MISSIONS.length}`; $('mBar').style.width = (n / MISSIONS.length * 100) + '%';
      $('ready').hidden = n < MISSIONS.length;
    }
    function setCoach(txt, emoji, done) { $('coachTxt').textContent = txt; document.querySelector('#coach .ce').textContent = emoji || '👉'; $('coach').classList.toggle('done', !!done); }
    function highlight(id) { sim.querySelectorAll('.coach-pulse').forEach(e => e.classList.remove('coach-pulse')); const el = id && $(id); if (el) el.classList.add('coach-pulse'); }
    function refreshCoach() {
      if (!active) return;
      const m = MISSIONS.find(x => x.id === active);
      const onStart = current === m.start;
      highlight(onStart ? m.target : null);
    }
    function startMission(id) {
      clearTimers(); active = id; const m = MISSIONS.find(x => x.id === id);
      if (id === 'distress' && !S.distress) { setCoach('First set your patterns in Protection Profile. Then come back to this one.', '🔒'); active = 'patterns'; go('profile'); renderMissions(); return; }
      setCoach(m.h, '👉'); go(m.start); renderMissions();
      if (matchMedia('(max-width:900px)').matches) $('coach').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function complete(id, msg) {
      if (S.done[id]) { if (msg) setCoach(msg, '✅', true); return; }
      S.done[id] = true; store.set('missions', S.done);
      const left = MISSIONS.filter(m => !S.done[m.id]);
      setCoach((msg ? msg + ' ' : 'Mission complete! ') + (left.length ? `Next up: "${left[0].t}".` : 'That\'s every mission done!'), '🎉', true);
      if (active === id) { active = null; highlight(null); }
      confetti(left.length ? 30 : 120); renderMissions();
      if (!left.length) later(() => $('ready').scrollIntoView({ behavior: 'smooth', block: 'center' }), 900);
    }
    function confetti(n) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const cols = ['#1DB954', '#6FBF88', '#F3C969', '#F06060', '#EAF2EC'];
      for (let i = 0; i < n; i++) { const c = document.createElement('i'); c.className = 'confetti'; c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length]; c.style.animationDuration = (1.4 + Math.random() * 1.6) + 's'; c.style.animationDelay = Math.random() * .3 + 's'; document.body.appendChild(c); setTimeout(() => c.remove(), 3500); }
    }
    $('simReset').addEventListener('click', () => { clearTimers(); S.done = {}; S.safe = S.distress = null; timerOn = false; clearInterval(tInt); store.set('missions', {}); active = null; $('secret').hidden = true; S.people = [{ name: 'Naledi', ini: 'NM', role: 'both' }]; S.recs = S.recs.slice(-1); renderPeople(); setCoach('Practice reset. Pick a mission to start.', '👋'); go('home'); renderMissions(); });

    // ---------- SOS hold ----------
    (() => {
      const btn = $('simSos'), ring = $('simRing'); let start = 0, raf = 0, fired = false;
      const frame = t => { const p = Math.min(100, (t - start) / 3000 * 100); ring.style.setProperty('--p', p); $('sosHint').textContent = p < 100 ? `Keep holding… ${Math.ceil((3000 - (t - start)) / 1000)}` : ''; if (p < 100) raf = requestAnimationFrame(frame); else { fired = true; btn.classList.remove('holding'); if (navigator.vibrate) navigator.vibrate(200); sendAlert('You held the SOS button.'); } };
      const down = e => { if (e.type === 'keydown' && (e.repeat || (e.key !== ' ' && e.key !== 'Enter'))) return; e.preventDefault(); if (e.pointerId !== undefined) { try { btn.setPointerCapture(e.pointerId); } catch (x) {} } fired = false; start = performance.now(); btn.classList.add('holding'); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };
      const up = () => { btn.classList.remove('holding'); cancelAnimationFrame(raf); if (!fired) { ring.style.setProperty('--p', 0); $('sosHint').textContent = 'Let go too early. Nothing was sent. That\'s the point of the hold!'; } };
      btn.addEventListener('pointerdown', down); ['pointerup', 'pointercancel'].forEach(ev => btn.addEventListener(ev, up));
      btn.addEventListener('keydown', down); btn.addEventListener('keyup', up); btn.addEventListener('contextmenu', e => e.preventDefault());
    })();
    let alertCtx = 'sos';
    function sendAlert(why, ctx) {
      clearTimers(); alertCtx = ctx || 'sos'; $('alertWhy').textContent = why; go('alert');
      $('simRing').style.setProperty('--p', 0); $('sosHint').textContent = 'Press and hold the button. We\'ll let your circle know and share your live location with them.';
      S.recs.unshift({ t: 'Alert recording', d: 'SOS · just now', shared: false, video: true });
      if (active === 'sos' || active === 'distress') setCoach('Now tap "I\'m safe, cancel the alert" and draw your pattern.', '👉');
    }
    $('imSafe').addEventListener('click', () => openPattern('cancel'));

    // ---------- Pattern pad ----------
    let patMode = 'cancel', firstDraw = null;
    const dotsG = $('padDots'), line = $('padLine'), tail = $('padTail'), svg = $('padSvg');
    const P = []; [40, 120, 200].forEach(y => [40, 120, 200].forEach(x => P.push([x, y])));
    dotsG.innerHTML = P.map((p, i) => `<circle data-i="${i}" cx="${p[0]}" cy="${p[1]}" r="13" fill="#9AAB9F"/>`).join('');
    let seq = [], drawing = false;
    const pt = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 240, (e.clientY - r.top) / r.height * 240]; };
    function paint(cur) {
      line.setAttribute('points', seq.map(i => P[i].join(',')).join(' '));
      const col = patMode === 'set-distress' ? '#F06060' : '#6FBF88';
      line.setAttribute('stroke', col); tail.setAttribute('stroke', col);
      dotsG.querySelectorAll('circle').forEach(c => c.setAttribute('fill', seq.includes(+c.dataset.i) ? col : '#9AAB9F'));
      if (cur && seq.length) { const l = P[seq[seq.length - 1]]; tail.setAttribute('x1', l[0]); tail.setAttribute('y1', l[1]); tail.setAttribute('x2', cur[0]); tail.setAttribute('y2', cur[1]); } else { tail.setAttribute('x2', tail.getAttribute('x1') || 0); tail.setAttribute('y2', tail.getAttribute('y1') || 0); }
    }
    function hit(p) { P.forEach((d, i) => { if (!seq.includes(i) && Math.hypot(d[0] - p[0], d[1] - p[1]) < 30) seq.push(i); }); }
    svg.addEventListener('pointerdown', e => { e.preventDefault(); svg.setPointerCapture(e.pointerId); drawing = true; seq = []; $('patMsg').textContent = ''; const p = pt(e); hit(p); paint(p); });
    svg.addEventListener('pointermove', e => { if (!drawing) return; const p = pt(e); hit(p); paint(p); });
    const endDraw = () => { if (!drawing) return; drawing = false; paint(null); const s = seq.join('-'); setTimeout(() => finish(s), 250); };
    svg.addEventListener('pointerup', endDraw); svg.addEventListener('pointercancel', endDraw);
    const msg = (t, ok) => { const m = $('patMsg'); m.textContent = t; m.className = 'pat-msg ' + (ok ? 'ok' : 'err'); };
    function openPattern(mode) {
      patMode = mode; seq = []; paint(null); $('patMsg').textContent = ''; firstDraw = null;
      const ic = $('patIc');
      const cfg = {
        'set-safe': ['Protection Profile', 'Draw your safe pattern', 'This cancels an alert as normal. Join at least 4 dots.', 'var(--safeSoft)', 'var(--safe)'],
        'set-distress': ['Protection Profile', 'Your new distress pattern', 'This looks like a normal unlock, but it quietly sends an SOS to your circle. Make it different from your safe pattern.', 'var(--alertSoft)', '#F06060'],
        'cancel': ['Cancel alert', 'Draw your pattern', S.safe ? 'Draw your safe pattern to cancel the alert.' : 'You haven\'t set patterns yet, so in practice any pattern of 4+ dots works.', 'var(--safeSoft)', 'var(--safe)']
      }[mode];
      $('patTtl').textContent = cfg[0]; $('patTitle').textContent = cfg[1]; $('patDesc').textContent = cfg[2]; ic.style.background = cfg[3]; ic.style.color = cfg[4];
      $('patBack').onclick = () => go(mode === 'cancel' ? 'alert' : 'profile');
      go('pattern');
    }
    function finish(s) {
      const n = s ? s.split('-').length : 0;
      if (n < 4) { seq = []; paint(null); return msg('Join at least 4 dots. Try again.'); }
      if (patMode === 'set-safe') {
        if (!firstDraw) { firstDraw = s; seq = []; paint(null); return msg('Nice. Draw it once more to confirm.', true); }
        if (firstDraw !== s) { firstDraw = null; seq = []; paint(null); return msg('Those didn\'t match. Start again.'); }
        S.safe = s; openPattern('set-distress'); return msg('Safe pattern saved ✓ Now set your distress pattern.', true);
      }
      if (patMode === 'set-distress') {
        if (s === S.safe) { seq = []; paint(null); return msg('That\'s your safe pattern. Pick a different shape.'); }
        if (!firstDraw) { firstDraw = s; seq = []; paint(null); return msg('Got it. Draw it once more to confirm.', true); }
        if (firstDraw !== s) { firstDraw = null; seq = []; paint(null); return msg('Those didn\'t match. Start again.'); }
        S.distress = s; $('setPatTxt').textContent = 'Change my patterns';
        go('profile'); toast('Patterns saved'); complete('patterns', 'Both patterns saved.'); return;
      }
      // cancel mode
      if (S.safe && s !== S.safe && s !== S.distress) { seq = []; paint(null); return msg('That pattern doesn\'t match. Try again.'); }
      const isDistress = S.distress && s === S.distress;
      $('cxTitle').textContent = alertCtx === 'timer' ? 'All clear' : 'Alert cancelled';
      $('cxText').textContent = 'Your circle has been told you\'re okay.';
      go('cancelled');
      if (isDistress) { $('secret').hidden = false; icons(); complete('distress', 'The screen looks completely normal, but check "Behind the scenes" on the right.'); if (matchMedia('(max-width:900px)').matches) later(() => $('secret').scrollIntoView({ behavior: 'smooth', block: 'center' }), 600); }
      else if (alertCtx === 'sos' || alertCtx === 'shake') complete('sos', 'Alert sent and cancelled.');
      if (alertCtx === 'timer') complete('timer', 'Timer ended safely.');
      if (alertCtx === 'shake') complete('shake', 'Shake for SOS works.');
    }
    $('setPatterns').addEventListener('click', () => openPattern('set-safe'));

    // ---------- Safety timer ----------
    let tMin = 20, remain = 0, tInt = null, timerOn = false;
    const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    $('tChips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; $('tChips').querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c)); tMin = +c.dataset.min; $('tStartTxt').textContent = `Start my ${tMin} minute timer`; });
    $('sChips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; $('sChips').querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c)); });
    function runTimer() {
      clearInterval(tInt); $('runTime').textContent = fmt(remain);
      tInt = setInterval(() => { if (current !== 'timerrun') return; remain = Math.max(0, remain - 6); $('runTime').textContent = fmt(remain); if (remain === 0) { clearInterval(tInt); timerOn = false; checkIn(); } }, 100);
    }
    $('tStart').addEventListener('click', () => { remain = tMin * 60; timerOn = true; go('timerrun'); runTimer(); if (active === 'timer') setCoach('Your timer is running. Wait for it to end, or tap "Add 10 minutes" to see how that works.', '⏱️'); });
    $('runAdd').addEventListener('click', () => { remain += 600; $('runTime').textContent = fmt(remain); toast('10 minutes added'); });
    $('runEnd').addEventListener('click', () => { clearInterval(tInt); timerOn = false; alertCtx = 'timer'; openPattern('cancel'); $('patDesc').textContent = 'Draw your safe pattern to end your timer.'; });
    function checkIn() {
      go('checkin'); let n = 10; $('ciText').textContent = `If we don't hear from you in ${n} seconds, we'll alert your circle.`;
      if (active === 'timer') setCoach('Time\'s up! Tap "I\'m okay" before the countdown ends.', '⏰');
      const step = () => { if (current !== 'checkin') return; n--; if (n <= 0) return sendAlert('You didn\'t answer when your timer ended.', 'timer'); $('ciText').textContent = `If we don't hear from you in ${n} seconds, we'll alert your circle.`; later(step, 1000); };
      later(step, 1000);
    }
    $('ciOk').addEventListener('click', () => { clearTimers(); $('cxTitle').textContent = 'Glad you\'re safe'; $('cxText').textContent = 'Your timer has ended. Nobody was disturbed.'; go('cancelled'); complete('timer', 'You checked in safely.'); });

    // ---------- Feeling unsafe ----------
    $('unsafeGo').addEventListener('click', () => { go('unsafemap'); const r = $('umRoute'); r.style.transition = 'none'; r.style.strokeDashoffset = 600; void r.getBBox(); requestAnimationFrame(() => { r.style.transition = 'stroke-dashoffset 1.8s ease'; r.style.strokeDashoffset = 0; }); complete('unsafe', 'Guardians alerted, and you\'ve got a route to safety.'); });
    $('unsafeSafe').addEventListener('click', () => { alertCtx = 'unsafe'; openPattern('cancel'); $('patDesc').textContent = 'Draw your safe pattern to let your guardians know you\'re okay.'; });

    // ---------- Track me ----------
    const onEnter = {
      trackme() { const path = $('tmTrail'), L = path.getTotalLength(); let d = 0; const step = () => { if (current !== 'trackme') return; d = (d + 1.2) % L; const p = path.getPointAtLength(d); $('tmDot').setAttribute('transform', `translate(${p.x} ${p.y})`); requestAnimationFrame(step); }; step(); },
      home: renderPeople, circle: renderPeople, recordings: renderRecs, messages: renderChat, route: resetRoute, foot: buildFoot,
      timer() { if (timerOn) return go('timerrun'); $('tCircleN').textContent = S.people.length + (S.people.length === 1 ? ' trusted person' : ' trusted people'); }
    };
    $('tmRun').addEventListener('click', e => { e.currentTarget.classList.toggle('on'); $('tmSpeed').textContent = e.currentTarget.classList.contains('on') ? '9.6 km/h, Running' : '5.0 km/h, Walking'; });

    // ---------- Circle ----------
    function renderPeople() {
      const card = p => `<div class="s-row" style="cursor:default"><span class="av">${p.ini}</span><span class="tx"><b>${p.name}</b><span class="d"><span style="color:var(--safe)">●</span> Active</span></span></div>`;
      const prot = S.people.filter(p => p.role !== 'them'), you = S.people.filter(p => p.role !== 'me');
      $('cProt').innerHTML = prot.map(card).join('') || '<p class="m">No one yet. Invite a guardian.</p>';
      $('cYou').innerHTML = you.map(card).join('') || '<p class="m">No one yet.</p>';
      $('homeCircle').innerHTML = prot.map(p => `<div class="s-card" style="text-align:center;padding:10px 14px;margin:0"><span class="av" style="margin:0 auto 4px">${p.ini}</span><b style="font-size:11px">${p.name}</b><p class="m" style="font-size:9.5px"><span style="color:var(--safe)">●</span> Active</p></div>`).join('');
    }
    sim.querySelectorAll('[data-tab]').forEach(b => { if (!b.closest('.tabs')) return; b.addEventListener('click', () => { b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); sim.querySelectorAll('[data-pane]').forEach(p => p.style.display = p.dataset.pane === b.dataset.tab ? '' : 'none'); }); });
    const NAMES = [['Thabo', 'TM'], ['Lindiwe', 'LD'], ['Sipho', 'SK'], ['Ayesha', 'AP'], ['Zanele', 'ZN']];
    const newPerson = role => { const n = NAMES.find(x => !S.people.some(p => p.name === x[0])) || ['Friend', 'FR']; S.people.push({ name: n[0], ini: n[1], role }); return n[0]; };
    $('genCode').addEventListener('click', () => {
      const code = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
      $('codeOut').style.display = 'block'; $('codeVal').textContent = code; $('codeStatus').textContent = 'Send this code to someone you trust. Waiting for them to enter it…';
      later(() => { const nm = newPerson('both'); $('codeStatus').innerHTML = `<b style="color:var(--safeFg)">🎉 ${nm} entered your code. You're linked!</b>`; renderPeople(); complete('circle', `${nm} is now in your circle.`); }, 2800);
    });
    sim.querySelectorAll('.radio').forEach(r => r.addEventListener('click', () => sim.querySelectorAll('.radio').forEach(x => x.classList.toggle('on', x === r))));
    $('codeIn').addEventListener('input', e => e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
    $('linkGo').addEventListener('click', () => {
      const v = $('codeIn').value; const m = $('linkMsg');
      if (v.length !== 6) { m.textContent = 'Codes are 6 letters or numbers.'; m.className = 'pat-msg err'; return; }
      const kind = sim.querySelector('.radio.on').dataset.kind; const nm = newPerson(kind);
      m.textContent = `Linked with ${nm} ✓`; m.className = 'pat-msg ok'; $('codeIn').value = ''; renderPeople();
      complete('circle', `You're linked with ${nm}.`); later(() => go('circle'), 1200);
    });

    // ---------- Messages ----------
    const chat = [{ me: false, t: 'Hey! I can see you\'re on your way home 👀', at: '18:02' }, { me: true, t: 'Yep, should be there in 15', at: '18:03' }];
    const REPLIES = ['Got it 👍 I\'m watching your trip.', 'Okay! Text me when you\'re home.', 'I\'m here if you need me.', 'Safe travels ❤️', 'Noted. Your location looks good on my side.'];
    function renderChat() { $('chat').innerHTML = chat.map(m => `<div class="bub ${m.me ? 'me' : 'them'}">${m.t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}<small>${m.at}${m.me ? ' ✓✓' : ''}</small></div>`).join(''); const b = $('chatBox'); b.scrollTop = b.scrollHeight; }
    $('chatForm').addEventListener('submit', e => { e.preventDefault(); const v = $('chatIn').value.trim(); if (!v) return; const d = new Date(), at = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); chat.push({ me: true, t: v, at }); $('chatIn').value = ''; renderChat(); later(() => { chat.push({ me: false, t: REPLIES[Math.floor(Math.random() * REPLIES.length)], at }); renderChat(); }, 1300); });

    // ---------- Fake call ----------
    const pick = id => { $(id).addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; $(id).querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c)); }); };
    pick('fcWho'); pick('fcWhen');
    let callInt = null, caller = 'Mom';
    $('fcGo').addEventListener('click', () => {
      caller = $('fcWho').querySelector('.on').textContent; const s = +$('fcWhen').querySelector('.on').dataset.s;
      const ring = () => { $('ringName').textContent = caller; go('ring'); phone.classList.add('vibrate'); if (navigator.vibrate) navigator.vibrate([400, 200, 400]); if (active === 'fake') setCoach('Your phone is ringing! Tap the green button to answer.', '📞'); };
      if (!s) return ring();
      let n = s; $('fcWait').textContent = `Calling in ${n}… put your phone away and act natural.`;
      const step = () => { if (current !== 'fakecall') return; n--; if (n <= 0) { $('fcWait').textContent = ''; return ring(); } $('fcWait').textContent = `Calling in ${n}… put your phone away and act natural.`; later(step, 1000); };
      later(step, 1000);
    });
    $('ringNo').addEventListener('click', () => go('home'));
    $('ringYes').addEventListener('click', () => {
      $('callName').textContent = caller; go('incall'); let t = 0; $('callTime').textContent = '00:00';
      clearInterval(callInt); callInt = setInterval(() => { if (current !== 'incall') return clearInterval(callInt); t++; $('callTime').textContent = fmt(t); }, 1000);
      complete('fake', 'Call answered. Audio is being saved as evidence. Hang up when you\'re ready.');
    });
    $('callEnd').addEventListener('click', () => { clearInterval(callInt); S.recs.unshift({ t: 'Audio recording', d: `Fake call from ${caller} · just now`, shared: false }); go('recordings'); toast('Call audio saved to Recordings'); });

    // ---------- Recordings ----------
    function renderRecs() {
      $('recList').innerHTML = S.recs.map((r, i) => `<div class="rec-row"><div class="rec-top"><span class="ic"><i data-lucide="${r.video ? 'video' : 'mic'}" width="17" height="17"></i></span><span class="tx"><b>${r.t}</b><span>${r.d}</span></span><button data-play="${i}" aria-label="Play"><i data-lucide="play" width="18" height="18"></i></button><button aria-label="Download"><i data-lucide="download" width="17" height="17"></i></button><button aria-label="Share"><i data-lucide="share-2" width="17" height="17"></i></button></div><div class="rec-prog"><i id="rp${i}"></i></div><div class="rec-share"><span>${r.shared ? '👥 Shared with your guardians' : '🔒 Private, only you can see this'}</span><button class="s-toggle ${r.shared ? 'on' : ''}" data-share="${i}" aria-label="Share with guardians"></button></div></div>`).join('');
      icons();
    }
    $('recList').addEventListener('click', e => {
      const sh = e.target.closest('[data-share]'); if (sh) { const r = S.recs[+sh.dataset.share]; r.shared = !r.shared; renderRecs(); toast(r.shared ? 'Shared with your guardians' : 'Now private'); return; }
      const pl = e.target.closest('[data-play]'); if (pl) { const bar = $('rp' + pl.dataset.play); let w = 0; const iv = setInterval(() => { w += 2; bar.style.width = w + '%'; if (w >= 100) { clearInterval(iv); setTimeout(() => bar.style.width = 0, 400); } }, 50); }
    });

    // ---------- Plan a route ----------
    let rt = [];
    const snapX = x => [80, 160, 240].reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);
    const snapY = y => [120, 270, 420].reduce((a, b) => Math.abs(b - y) < Math.abs(a - y) ? b : a);
    const pin = (x, y, col) => `<g transform="translate(${x} ${y})"><g class="pin drop"><path d="M0 0c-9-12-14-19-14-26a14 14 0 1 1 28 0c0 7-5 14-14 26z" fill="${col}"/><circle cy="-26" r="5" fill="rgba(0,0,0,.35)"/></g></g>`;
    function resetRoute() { rt = []; $('rtPath').setAttribute('d', ''); $('rtPins').innerHTML = ''; $('rtInfo').textContent = '👆 Tap the map to set where you\'re starting'; $('rtBtns').style.display = 'none'; }
    $('rtUndo').addEventListener('click', resetRoute);
    $('rtSvg').addEventListener('click', e => {
      if (rt.length >= 2) return;
      const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 320, y = (e.clientY - r.top) / r.height * 560;
      rt.push([x, y]); $('rtPins').innerHTML += pin(x, y, rt.length === 1 ? '#22B04B' : '#E53935');
      if (rt.length === 1) { $('rtInfo').textContent = '👆 Now tap where you\'re going'; return; }
      const [a, b] = rt, ax = snapX(a[0]), by = snapY(b[1]);
      const d = `M${a[0]} ${a[1]}L${ax} ${a[1]}L${ax} ${by}L${b[0]} ${by}L${b[0]} ${b[1]}`;
      const p = $('rtPath'); p.setAttribute('d', d); const L = p.getTotalLength(); p.style.transition = 'none'; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; void p.getBBox();
      requestAnimationFrame(() => { p.style.transition = 'stroke-dashoffset 1.2s ease'; p.style.strokeDashoffset = 0; });
      const mins = Math.max(3, Math.round(L / 14));
      $('rtInfo').innerHTML = `🕒 About ${mins} min walking<br><span style="color:#F3C969;font-weight:500">Low foot traffic on part of this route · Find a busier path</span>`;
      $('rtBtns').style.display = 'block'; $('rtInfo').dataset.mins = mins; icons();
      if (active === 'route') setCoach('Route drawn! Add a stop if you like, then tap "Save route".', '🗺️');
    });
    $('rtStop').addEventListener('click', () => { const p = $('rtPath'), L = p.getTotalLength(), q = p.getPointAtLength(L / 2); $('rtPins').innerHTML += pin(q.x, q.y, '#F3B23C'); const m = +$('rtInfo').dataset.mins + 2; $('rtInfo').dataset.mins = m; $('rtInfo').innerHTML = `🕒 About ${m} min walking · 1 stop`; toast('Stop added'); });
    $('rtSave').addEventListener('click', () => { toast('Route saved to Saved trips'); complete('route', 'Route saved. Next time it\'s one tap.'); });

    // ---------- Foot traffic ----------
    function buildFoot() {
      const spots = [[100, 150, 'g'], [70, 150, 'g'], [130, 150, 'g'], [230, 210, 'o'], [230, 80, 'o'], [100, 330, 'o'], [270, 330, 'r'], [100, 480, 'r'], [230, 470, 'r'], [40, 330, 'g'], [180, 150, 'g']];
      const col = { g: '#3DBE6A', o: '#F39C34', r: '#E5484D' };
      $('ftDots').innerHTML = spots.map(s => `<circle class="ft-dot" data-k="${s[2]}" cx="${s[0] + (Math.random() * 10 - 5)}" cy="${s[1] + (Math.random() * 10 - 5)}" r="${s[2] === 'g' ? 11 : 8}" fill="${col[s[2]]}" opacity=".9" style="animation-delay:${Math.random()}s"/>`).join('');
      $('ftTip').textContent = '👆 Tap the busiest spot near you';
    }
    $('ftSvg').addEventListener('click', e => {
      const d = e.target.closest('.ft-dot'); if (!d) return;
      const k = d.dataset.k;
      if (k === 'g') { $('ftTip').innerHTML = '🟢 <b>Market St is busy right now.</b> Lots of people around, a good way to walk.'; complete('foot', 'Green means busy. Stick to busier streets, especially at night.'); }
      else $('ftTip').textContent = k === 'o' ? '🟠 Some people around here. Try to find a green spot.' : '🔴 Quiet here right now. Look for a green spot instead.';
    });

    // ---------- Safety features ----------
    $('fShake').addEventListener('click', e => { const on = e.currentTarget.classList.toggle('on'); $('fShakeTry').style.display = on ? 'flex' : 'none'; toast(on ? 'Shake for SOS is on' : 'Shake for SOS is off'); if (on && active === 'shake') setCoach('Now tap "Practise a shake" to see what happens.', '📳'); });
    $('fShakeTry').addEventListener('click', () => { phone.classList.remove('shake'); void phone.offsetWidth; phone.classList.add('shake'); if (navigator.vibrate) navigator.vibrate([100, 50, 100, 50, 100]); later(() => { phone.classList.remove('shake'); sendAlert('You gave your phone a hard shake.', 'shake'); if (active === 'shake') setCoach('A shake sent an alert! Tap "I\'m safe" and draw your pattern to finish.', '👉'); }, 1300); });
    sim.querySelectorAll('#sc-features .s-toggle, [data-sc="features"] .s-toggle').forEach(t => { if (t.id !== 'fShake') t.addEventListener('click', () => t.classList.toggle('on')); });

    // ---------- Community Guardian ----------
    $('cgApply').addEventListener('click', () => toast('Application started. An admin will review it.'));

    renderPeople(); renderMissions(); go('home'); icons();
    if (Object.keys(S.done).length) setCoach('Welcome back! Keep going with your missions.', '👋');
  })();

  // ===== Cinematic scroll engine =====
  (() => {
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    const lerp = (a, b, t) => a + (b - a) * t;
    const $ = id => document.getElementById(id);
    const progressOf = el => { const r = zgRect(el); return clamp(-r.top / (r.height - innerHeight)); };

    // clocks
    const tick = () => { const d = new Date(); const t = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); document.querySelectorAll('.spClock').forEach(e => e.textContent = t); $('gDate').textContent = d.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' }); };
    tick(); setInterval(tick, 30000);

    // spotlight follows the mouse
    const stage = $('heroStage');
    stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); stage.style.setProperty('--mx', (e.clientX - r.left) + 'px'); stage.style.setProperty('--my', (e.clientY - r.top) + 'px'); mouse.x = (e.clientX / innerWidth - .5); mouse.y = (e.clientY / innerHeight - .5); });
    const mouse = { x: 0, y: 0 }, sm = { x: 0, y: 0 };

    // ---------- HERO ----------
    const hero = $('hero'), xp = $('xphone'), layers = [...xp.querySelectorAll('.lay')];
    const li = [...$('layerList').children];
    let hCur = 0;
    function renderHero(h) {
      sm.x = lerp(sm.x, mouse.x, .08); sm.y = lerp(sm.y, mouse.y, .08);
      const tilt = ss(.06, .3, h) * (1 - ss(.52, .72, h));      // into 3/4 view and back
      const ex = ss(.14, .4, h) * (1 - ss(.5, .7, h));          // explode amount
      const idle = (1 - tilt);
      const rx = lerp(0, 58, tilt) + sm.y * -10 * idle;
      const rz = lerp(0, -34, tilt);
      const ry = sm.x * 16 * idle + lerp(0, 0, tilt);
      const fin = ss(.84, .95, h);
      const mobile = innerWidth < 900;
      const tx = mobile ? 0 : fin * Math.min(320, innerWidth * .22);
      const ty = (mobile ? -fin * innerHeight * .14 : 0) + lerp(innerHeight * (mobile ? .24 : .1), 0, ss(0, .12, h));
      const sc = lerp(1, mobile ? .62 : .9, fin) * lerp(.92, 1, ss(0, .12, h)) * (mobile ? lerp(1, .72, ex) : 1);
      xp.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${sc}) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
      xp.querySelector('.lay-glass').style.setProperty('--sh', (ry * 2 + rz * 1.2) + 'deg');
      $('halo').style.opacity = 1 - tilt * .8;
      layers.forEach(l => { const z = +l.dataset.z; l.style.transform = `translateZ(${(z - 3) * (mobile ? 55 : 90) * ex + z * 0.5}px)`; l.style.opacity = z === 6 ? 1 - ex * .6 : 1; });
      $('hTitle').style.opacity = 1 - ss(.04, .14, h); $('hTitle').style.transform = `translateY(${-ss(.04, .14, h) * 60}px)`;
      $('cue').style.opacity = 1 - ss(.02, .08, h);
      const lv = ss(.28, .36, h) * (1 - ss(.5, .56, h));
      li.forEach((el, i) => { const k = clamp(lv * 1.6 - i * .1); el.style.opacity = k; el.style.transform = `translateX(${(1 - k) * -20}px)`; });
      $('layerHead').style.opacity = lv;
      // boot
      const b1 = ss(.68, .76, h), b2 = ss(.74, .8, h), b3 = ss(.78, .82, h), home = ss(.82, .88, h);
      $('bootG').style.strokeDashoffset = 1 - b1; $('bootZ').style.strokeDashoffset = 1 - b2; $('bootWm').style.opacity = b3;
      $('miniHome').style.opacity = home;
      $('hFinal').style.opacity = fin; $('hFinal').style.pointerEvents = fin > .5 ? 'auto' : 'none';
      $('hFinal').style.transform = (mobile ? '' : 'translateY(-50%) ') + `translateY(${(1 - fin) * 30}px)`;
    }

    // ---------- STORY ----------
    const story = $('story'), N = 7;
    story.style.setProperty('--chap', N);
    const chaps = [...document.querySelectorAll('#chapText .chap')], stats = [...document.querySelectorAll('#chapSide .stat')];
    const sp = $('spPhone'), finger = $('finger'), gWrap = $('gWrap'), beam = $('beamPath');
    const screens = [...sp.querySelectorAll('.sc')];
    const dotsEl = $('chapDots');
    for (let i = 0; i < N; i++) { const b = document.createElement('button'); b.setAttribute('aria-label', 'Go to chapter ' + (i + 1)); b.onclick = () => { const top = story.offsetTop + (story.offsetHeight - innerHeight) * ((i + .5) / N); scrollTo({ top, behavior: 'smooth' }); }; dotsEl.appendChild(b); }
    const dots = [...dotsEl.children];
    // pattern pad dots
    const P = []; [40, 120, 200].forEach(y => [40, 120, 200].forEach(x => P.push([x, y])));
    $('spDots').innerHTML = P.map((p, i) => `<circle data-i="${i}" cx="${p[0]}" cy="${p[1]}" r="13" fill="#9AAB9F"/>`).join('');
    const pDots = [...$('spDots').children];
    const DISTRESS = [0, 3, 6, 7, 8, 5];
    let shown = '';
    const show = name => { if (shown === name) return; shown = name; screens.forEach(s => s.classList.toggle('on', s.dataset.s === name)); $('spNav').style.display = ['home', 'timer', 'timerrun'].includes(name) ? 'flex' : 'none'; };
    // finger helpers: position as % of the phone screen
    const cache = new Map(); const clearC = () => cache.clear(); addEventListener('resize', clearC); addEventListener('load', clearC); if (document.fonts) document.fonts.ready.then(clearC);
    const centerOf = el => { const c = cache.get(el); if (c) return c; const a = sp.getBoundingClientRect(), r = el.getBoundingClientRect(); const v = [(r.left + r.width / 2 - a.left) / a.width * 100, (r.top + r.height / 2 - a.top) / a.height * 100]; if (r.width > 0 && !sp.style.transform) cache.set(el, v); return v; };
    const fingerAt = (x, y, on = true, press = false) => { finger.style.left = x + '%'; finger.style.top = y + '%'; finger.classList.toggle('on', on); finger.classList.toggle('press', press); };
    const moveFinger = (from, to, k, press) => fingerAt(lerp(from[0], to[0], k), lerp(from[1], to[1], k), true, press);
    const REST = [86, 96];
    const gN = ['gN1', 'gN2', 'gN3', 'gN4'].map($);
    const guardian = (on, notif, map) => { gWrap.classList.toggle('on', on); gN.forEach((n, i) => { n.style.display = i === notif ? 'flex' : 'none'; n.classList.toggle('on', i === notif); }); $('gMap').classList.toggle('on', !!map); };
    const gRoute = $('gRoute'), gL = gRoute.getTotalLength();
    const gDotAt = k => { const p = gRoute.getPointAtLength(gL * k); $('gDot').setAttribute('transform', `translate(${p.x} ${p.y})`); };
    function drawBeam(on, green) {
      beam.classList.toggle('on', on); beam.classList.toggle('g', !!green);
      if (!on || innerWidth < 900) { beam.classList.remove('on'); return; }
      const st = beam.closest('.stage').getBoundingClientRect(), a = sp.getBoundingClientRect(), b = $('gPhone').getBoundingClientRect();
      const x1 = a.right - st.left, y1 = a.top + a.height * .3 - st.top, x2 = b.left - st.left, y2 = b.top + b.height * .3 - st.top;
      beam.setAttribute('d', `M${x1 - 30} ${y1} C${x1 + 30} ${y1 - 170}, ${x2 - 30} ${y2 - 170}, ${x2 + 30} ${y2}`);
    }

    const C = [
      // 0 SOS
      t => {
        guardian(t > .55, t > .6 ? 0 : -1, t > .66); gDotAt(clamp((t - .66) * 1.5) * .35);
        drawBeam(t > .55 && t < .9);
        if (t < .55) {
          show('home'); sp.classList.remove('alerting');
          const sos = centerOf($('spSosWrap'));
          const p = clamp((t - .2) / .32);
          $('spRing').style.setProperty('--p', p * 100); $('spHint').textContent = p > 0 && p < 1 ? `Keep holding… ${Math.ceil(3 - p * 3)}` : 'Press and hold the button.';
          if (t < .2) moveFinger(REST, sos, ss(.02, .18, t)); else fingerAt(sos[0], sos[1], true, true);
        } else { show('alert'); $('spWhy').textContent = 'Naledi can see your live location.'; sp.classList.add('alerting'); fingerAt(...REST, false); }
      },
      // 1 Distress pattern
      t => {
        sp.classList.toggle('alerting', t < .2);
        if (t < .2) { show('alert'); $('spWhy').textContent = 'Naledi can see your live location.'; const b = centerOf($('spSafeBtn')); moveFinger(REST, b, ss(.02, .14, t), t > .14); guardian(true, 0, true); drawBeam(false); return; }
        if (t < .72) {
          show('pattern'); const k = clamp((t - .26) / .4), segs = DISTRESS.length - 1, f = k * segs, i = Math.floor(f), fr = f - i;
          const pts = DISTRESS.slice(0, i + 1).map(j => P[j]); if (i < segs) pts.push([lerp(P[DISTRESS[i]][0], P[DISTRESS[i + 1]][0], fr), lerp(P[DISTRESS[i]][1], P[DISTRESS[i + 1]][1], fr)]);
          $('spLine').setAttribute('points', pts.map(p => p.join(',')).join(' ')); $('spLine').setAttribute('stroke', '#6FBF88');
          pDots.forEach(c => c.setAttribute('fill', DISTRESS.slice(0, i + 1).includes(+c.dataset.i) ? '#6FBF88' : '#9AAB9F'));
          const pad = $('spPad').getBoundingClientRect(), a = sp.getBoundingClientRect(), last = pts[pts.length - 1];
          const fx = (pad.left + last[0] / 240 * pad.width - a.left) / a.width * 100, fy = (pad.top + last[1] / 240 * pad.height - a.top) / a.height * 100;
          fingerAt(fx, fy, t > .24, t > .26 && t < .67);
          guardian(true, -1, false); drawBeam(false);
          return;
        }
        show('cancelled'); $('spCxT').textContent = 'Alert cancelled'; $('spCx').textContent = "Your circle has been told you're okay."; fingerAt(...REST, false);
        guardian(true, t > .78 ? 1 : -1, t > .82); gDotAt(.5 + clamp(t - .82) * .5); drawBeam(t > .76 && t < .96);
      },
      // 2 Shake
      t => {
        guardian(false, -1); drawBeam(false); fingerAt(...REST, false);
        const shake = t > .25 && t < .62 ? Math.sin(t * 260) * 12 * ss(.25, .32, t) : 0;
        sp.style.transform = `translateX(${shake}px) rotate(${shake * .4}deg)`;
        if (t < .62) { show('home'); sp.classList.remove('alerting'); $('spRing').style.setProperty('--p', 0); $('spHint').textContent = t > .25 ? 'Shaking…' : 'Phone in your pocket'; }
        else { show('alert'); sp.classList.add('alerting'); $('spWhy').textContent = 'You shook your phone. Naledi can see where you are.'; }
      },
      // 3 Timer
      t => {
        sp.style.transform = ''; sp.classList.remove('alerting'); guardian(false, -1); drawBeam(false);
        if (t < .3) { show('timer'); const c = centerOf($('spChip20')), s = centerOf($('spStart'));
          $('spChip20').classList.toggle('on', t > .1);
          if (t < .1) moveFinger(REST, c, ss(0, .09, t), t > .08); else moveFinger(c, s, ss(.14, .26, t), t > .25); return; }
        if (t < .78) { show('timerrun'); fingerAt(...REST, false); const k = ss(.32, .76, t), s = Math.round(1200 * (1 - k)); $('spTime').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); return; }
        if (t < .9) { show('checkin'); const o = centerOf($('spOk')); moveFinger(REST, o, ss(.79, .88, t), t > .87); return; }
        show('cancelled'); $('spCxT').textContent = "Glad you're safe"; $('spCx').textContent = 'Your timer has ended. Nobody was disturbed.'; fingerAt(...REST, false);
      },
      // 4 Route
      t => {
        sp.classList.remove('alerting'); show('route');
        const a = $('spPinA'), b = $('spPinB'), r = $('spRoute'), d = $('spDot'), info = $('spRtInfo');
        a.setAttribute('opacity', t > .08 ? 1 : 0); b.setAttribute('opacity', t > .18 ? 1 : 0);
        r.style.strokeDashoffset = 1 - ss(.2, .32, t);
        let rc = cache.get('rt'); if (!rc) { const sv = $('spRtSvg').getBoundingClientRect(), pp = sp.getBoundingClientRect(); rc = [sv, pp]; if (sv.width) cache.set('rt', rc); } const [svgR, ph] = rc;
        const toPct = (x, y) => [(svgR.left + x / 320 * svgR.width - ph.left) / ph.width * 100, (svgR.top + y / 560 * svgR.height - ph.top) / ph.height * 100];
        if (t < .08) moveFinger(REST, toPct(60, 450), ss(0, .07, t), t > .06); else if (t < .2) moveFinger(toPct(60, 450), toPct(270, 100), ss(.09, .17, t), t > .16); else fingerAt(...REST, false);
        const walk = ss(.36, .94, t);
        d.setAttribute('opacity', t > .34 ? 1 : 0);
        const L = r.getTotalLength(), p = r.getPointAtLength(L * walk); d.setAttribute('transform', `translate(${p.x} ${p.y})`);
        $('spRouteT').textContent = t > .34 ? 'Head north on Oak Avenue' : 'Plan your route';
        info.textContent = t < .08 ? '👆 Tap where you\'re starting' : t < .2 ? '👆 Now tap where you\'re going' : t < .34 ? '🕒 About 14 min walking · Route saved' : walk < .98 ? `🚶 4.9 km/h · Naledi is following along` : '🏁 You\'ve arrived. Naledi has been told.';
        guardian(t > .3, t > .3 ? 2 : -1, t > .34); gDotAt(walk); drawBeam(t > .3 && t < .5, true);
      },
      // 5 Fake call
      t => {
        guardian(false, -1); drawBeam(false);
        if (t < .4) { show('ring'); sp.style.transform = t > .04 ? `translateX(${Math.sin(t * 400) * 2}px)` : ''; const acc = centerOf($('spAccept')); moveFinger(REST, acc, ss(.2, .36, t), t > .35); return; }
        sp.style.transform = ''; fingerAt(...REST, false); show('call');
        const s = Math.floor(ss(.4, 1, t) * 47); $('spCallT').textContent = '00:' + String(s).padStart(2, '0');
      },
      // 6 Circle
      t => {
        sp.style.transform = ''; show('circle');
        const g = centerOf($('spGen'));
        if (t < .2) moveFinger(REST, g, ss(.02, .18, t), t > .16); else fingerAt(...REST, false);
        const code = 'K7QX4M', n = Math.round(ss(.22, .45, t) * 6);
        $('spCode').style.opacity = t > .2 ? 1 : 0; $('spCode').textContent = code.slice(0, n).padEnd(6, '·');
        $('spCodeS').innerHTML = t < .5 ? '' : t < .7 ? 'Shared with Naledi. Waiting for her to enter it…' : '<b style="color:var(--safeFg)">🎉 Naledi entered your code. You\'re linked!</b>';
        guardian(t > .5, t > .7 ? 3 : -1, false); drawBeam(t > .62 && t < .85, true);
      }
    ];
    let sCur = 0, lastChap = -1;
    function renderStory(p) {
      const f = p * N, i = Math.min(N - 1, Math.floor(f)), t = clamp((f - i - .06) / .88);
      if (i !== lastChap) { chaps.forEach((c, k) => c.classList.toggle('on', k === i)); stats.forEach((c, k) => c.classList.toggle('on', k === i)); dots.forEach((d, k) => d.classList.toggle('on', k === i)); if (i !== 2 && i !== 5) sp.style.transform = ''; lastChap = i; }
      C[i](t);
      $('storyProg').style.width = (p * 100) + '%';
    }

    // ---------- Loop ----------
    let lastH = -1, lastS = -1;
    function frame() {
      const hT = progressOf(hero), sT = progressOf(story);
      hCur = RM ? hT : lerp(hCur, hT, .16); sCur = RM ? sT : lerp(sCur, sT, .18);
      // Only re-render a pinned scene when it is on screen and its progress actually moved
      const hr = zgRect(hero); if (hr.bottom > 0 && hr.top < innerHeight && Math.abs(hCur - lastH) > .0002) { lastH = hCur; renderHero(hCur); }
      const sr = zgRect(story); if (sr.bottom > 0 && sr.top < innerHeight && Math.abs(sCur - lastS) > .0002) { lastS = sCur; renderStory(sCur); }
      requestAnimationFrame(frame);
    }
    renderHero(0); renderStory(0); requestAnimationFrame(frame);
  })();

  // ===== Polish layer =====
  (() => {
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const $ = id => document.getElementById(id);

    let seen = false; try { seen = sessionStorage.getItem('zg_intro') === '1'; } catch (e) {}
    window.zgIntroDone = new Promise(r => window.zgIntroResolve = r);

    // Smooth, inertial wheel scrolling (mouse/trackpad only; touch stays native)
    if (!RM && matchMedia('(pointer:fine)').matches) {
      let target = scrollY, cur = scrollY, running = false;
      const max = () => document.documentElement.scrollHeight - innerHeight;
      const scrollable = el => { for (; el && el !== document.body; el = el.parentElement) { const s = getComputedStyle(el); if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 2) return true; } return false; };
      const loop = () => { cur += (target - cur) * .1; if (Math.abs(target - cur) < .4) { cur = target; running = false; } window.scrollTo(0, cur); if (running) requestAnimationFrame(loop); };
      addEventListener('wheel', e => {
        if (e.ctrlKey || scrollable(e.target)) return;
        e.preventDefault();
        if (!running) { target = cur = scrollY; }
        const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
        target = clamp(target + d, 0, max());
        if (!running) { running = true; requestAnimationFrame(loop); }
      }, { passive: false });
      addEventListener('scroll', () => { if (!running) target = cur = scrollY; }, { passive: true });
      window.zgScrollTo = y => { target = clamp(y, 0, max()); cur = scrollY; if (!running) { running = true; requestAnimationFrame(loop); } };
    }
    const goTo = y => window.zgScrollTo ? window.zgScrollTo(y) : scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href').slice(1); const el = id && document.getElementById(id); if (!el) return;
      e.preventDefault(); let y = el.getBoundingClientRect().top + scrollY;
      if (id === 'join' || id === 'waitlist') y -= 40;
      goTo(y);
    });
    // chapter dots use the same smooth scroll
    document.querySelectorAll('#chapDots button').forEach((b, i) => b.onclick = () => { const s = $('story'); goTo(s.offsetTop + (s.offsetHeight - innerHeight) * ((i + .5) / 7)); });

    // Nav hides on scroll down, returns on scroll up
    const nav = document.querySelector('nav'); let lastY = scrollY;
    const navLinksEl = document.getElementById('navLinks'); let navHidden = false;
    addEventListener('scroll', () => {
      const y = scrollY; let h = navHidden;
      if (y < 300 || y < lastY - 2) h = false; else if (y > lastY + 2 && !navLinksEl.classList.contains('open')) h = true;
      if (h !== navHidden) { navHidden = h; nav.classList.toggle('hidden', h); }
      if (Math.abs(y - lastY) > 2) lastY = y;
    }, { passive: true });

    // Split headlines into words
    document.querySelectorAll('.split').forEach(el => {
      let i = 0;
      const walk = node => { [...node.childNodes].forEach(n => { if (n.nodeType === 3) { const frag = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) frag.appendChild(document.createTextNode(t)); else { const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = t; frag.appendChild(s); } }); n.replaceWith(frag); } else if (n.nodeType === 1 && !n.classList.contains('w')) walk(n); }); };
      walk(el);
      if (el.hasAttribute('data-late')) { window.zgIntroDone.then(() => setTimeout(() => el.classList.add('in'), 450)); return; }
      if (!el.closest('.reveal') && !el.closest('.chap')) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); } }), { threshold: .3 }); io.observe(el); }
    });

    // Manifesto: words light up with scroll
    const mani = $('mani');
    let hl = false; const words = [];
    mani.innerHTML = mani.textContent.split(/\s+/).map(w => { let cls = 'mw'; if (w.startsWith('*')) hl = true; if (hl) cls += ' hl'; const clean = w.replace(/\*/g, ''); if (w.endsWith('*')) hl = false; return `<span class="${cls}">${clean}</span>`; }).join(' ');
    words.push(...mani.querySelectorAll('.mw'));
    const mSec = $('manifesto');

    // Count-up stats
    const counters = [...document.querySelectorAll('[data-count]')];
    const cio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, suf = el.dataset.suf || '', t0 = performance.now(), dur = RM ? 1 : 1400;
      const step = t => { const k = clamp((t - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - k, 3))); el.textContent = v + suf; if (k < 1) requestAnimationFrame(step); };
      if (to === 0) { el.textContent = '9'; let n = 9; const iv = setInterval(() => { n--; el.textContent = n; if (n <= 0) clearInterval(iv); }, 110); } else requestAnimationFrame(step);
    }), { threshold: .5 });
    counters.forEach(c => cio.observe(c));

    // Gallery: vertical scroll drives horizontal track
    const gal = $('gallery'), track = $('galTrack'), gBar = $('galBar');
    let gCur = 0, mCur = 0;
    const prog = el => { const r = zgRect(el); return clamp(-r.top / (r.height - innerHeight)); };
    let galBase = null, galW = 0; addEventListener('resize', () => { galBase = null; });
    function frame() {
      const gr = zgRect(gal);
      if (gr.bottom > 0 && gr.top < innerHeight) {
        const p = prog(gal); gCur += (p - gCur) * (RM ? 1 : .12);
        const dist = Math.max(0, track.scrollWidth - innerWidth);
        track.style.transform = `translate3d(${-gCur * dist}px,0,0)`;
        gBar.style.width = (gCur * 100) + '%';
        // child centres measured once (without the track offset), then shifted by the track's translate each frame
        const tx = -gCur * dist;
        if (!galBase || galW !== innerWidth) { galW = innerWidth; track.style.transform = 'translate3d(0,0,0)'; galBase = [...track.children].map(c => { const r = c.getBoundingClientRect(); return r.left + r.width / 2; }); track.style.transform = `translate3d(${tx}px,0,0)`; }
        [...track.children].forEach((c, k) => { const mid = (galBase[k] + tx) / innerWidth - .5; c.style.transform = `translateY(${Math.abs(mid) * 40}px) scale(${1 - Math.abs(mid) * .08})`; c.style.opacity = 1 - Math.min(.6, Math.abs(mid) * .7); });
      }
      const mr = zgRect(mSec);
      if (mr.bottom > 0 && mr.top < innerHeight) {
        const p = clamp(prog(mSec) * 1.25 - .05); mCur += (p - mCur) * (RM ? 1 : .15);
        const n = Math.round(mCur * words.length); words.forEach((w, i) => w.classList.toggle('lit', i < n));
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    // Bento + card glow follows the cursor
    document.querySelectorAll('.bc').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--x', (e.clientX - r.left) + 'px'); c.style.setProperty('--y', (e.clientY - r.top) + 'px'); }));

    // Side buttons on every phone frame
    document.querySelectorAll('.sp-phone,.sim-phone,.gal-phone').forEach(p => {
      const host = p.parentElement; if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      const b = document.createElement('div'); b.className = 'phone-btns'; b.setAttribute('aria-hidden', 'true');
      const place = () => { const r = p.getBoundingClientRect(), h = host.getBoundingClientRect(), x = r.left - h.left, y = r.top - h.top, H = r.height;
        b.innerHTML = `<i style="left:${x - 4}px;top:${y + H * .17}px;height:${H * .05}px"></i><i style="left:${x - 4}px;top:${y + H * .25}px;height:${H * .09}px"></i><i style="left:${x - 4}px;top:${y + H * .36}px;height:${H * .09}px"></i><i style="left:${x + r.width + 1}px;top:${y + H * .26}px;height:${H * .13}px"></i>`; };
      if (p.closest('.gal-track') || p.closest('.g-wrap')) return; // moving/scaled phones skip side buttons
      host.appendChild(b); place(); addEventListener('resize', place);
    });
  })();

  // ===== Cinema layer =====
  (() => {
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    const $ = id => document.getElementById(id);
    const prog = el => { const r = zgRect(el); return clamp(-r.top / (r.height - innerHeight)); };
    const inView = el => { const r = zgRect(el); return r.bottom > 0 && r.top < innerHeight; };
    const covers = el => { const r = zgRect(el); return r.top <= 1 && r.bottom >= innerHeight - 1; };

    // ---------- Sound (generated, no files) ----------
    const S = { ctx: null, master: null, on: false };
    function initAudio() {
      if (S.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = S.ctx = new AC(); const m = S.master = c.createGain(); m.gain.value = 0;
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; m.connect(comp); comp.connect(c.destination);
      S.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const nd = S.noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      // room reverb
      const rv = c.createConvolver(), len = c.sampleRate * 2.6, ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
      rv.buffer = ir; const rvg = c.createGain(); rvg.gain.value = .32; rv.connect(rvg); rvg.connect(m);
      S.mus = c.createGain(); S.mus.gain.value = .9; S.mus.connect(m); S.mus.connect(rv);
      // rain bed
      const rn = c.createBufferSource(); rn.buffer = S.noise; rn.loop = true;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1000; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
      S.rainG = c.createGain(); S.rainG.gain.value = 0; rn.connect(hp); hp.connect(lp); lp.connect(S.rainG); S.rainG.connect(m); rn.start();
      S.mood = 'calm'; S.int = .3; S.step = 0; S.next = c.currentTime + .1;
      setInterval(sched, 25);
    }
    const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
    const PROG = {
      calm: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]],
      tense: [[45, 52, 57, 60], [46, 53, 58, 61], [45, 52, 57, 60], [44, 51, 56, 59]],
      resolve: [[53, 60, 65, 69], [48, 55, 60, 64], [55, 62, 67, 71], [48, 55, 64, 72]]
    };
    function voice(type, f, t, dur, g, cut, dest) { const c = S.ctx, o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.value = f; let n = o; if (cut) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; o.connect(l); n = l; } n.connect(e); e.connect(dest || S.mus); return [o, e]; }
    function pad(ch, t, d) { ch.slice(0, 3).forEach((n, i) => [['triangle', 0], ['sawtooth', 4]].forEach(([ty, det]) => { const [o, e] = voice(ty, mtof(n) * (1 + det / 1200), t, d, 0, 900); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(ty === 'triangle' ? .02 : .008, t + d * .35); e.gain.linearRampToValueAtTime(0, t + d * 1.05); o.start(t); o.stop(t + d * 1.1); })); }
    function pluck(n, t, g) { const [o, e] = voice('sine', mtof(n), t, 1, g); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + .005); e.gain.exponentialRampToValueAtTime(.0001, t + .9); o.start(t); o.stop(t + 1); const [o2, e2] = voice('triangle', mtof(n) * 2, t, .4, g * .3); e2.gain.setValueAtTime(g * .3, t); e2.gain.exponentialRampToValueAtTime(.0001, t + .25); o2.start(t); o2.stop(t + .3); }
    function bass(n, t, g) { const [o, e] = voice('sawtooth', mtof(n), t, .3, g, 320); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + .01); e.gain.exponentialRampToValueAtTime(.0001, t + .26); o.start(t); o.stop(t + .3); }
    function hat(t, g) { const c = S.ctx, s = c.createBufferSource(); s.buffer = S.noise; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; const e = c.createGain(); s.connect(f); f.connect(e); e.connect(S.mus); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0001, t + .05); s.start(t, Math.random()); s.stop(t + .06); }
    function play(st, t) {
      const mood = S.mood; if (mood === 'silent') return;
      const bar = Math.floor(st / 16) % 4, ch = PROG[mood][bar], s = st % 16;
      if (s === 0) pad(ch, t, (60 / (mood === 'tense' ? 96 : 74)) * 4);
      if (mood !== 'tense' && s % 2 === 0 && Math.random() < (S.fresh ? .6 : .22)) pluck(ch[(st / 2 | 0) % 4] + 12 + (Math.random() < .2 ? 12 : 0), t, .026 * (.7 + S.int * .5));
      if (mood === 'resolve' && s === 8) pluck(ch[3] + 24, t, .025);
      if (mood === 'tense') { if (s % 2 === 0) bass(ch[0] - 12, t, .1 * (.35 + S.int)); if (s % 4 === 2) hat(t, .035 * S.int); if (S.int > .55 && s % 8 === 4) pluck(ch[3] + 12, t, .03); if (S.int > .8 && s % 4 === 0) hat(t, .02); }
    }
    function sched() { const c = S.ctx; if (!S.on) { S.next = c.currentTime + .1; return; } const spb = 60 / (S.mood === 'tense' ? 96 : 74) / 4; while (S.next < c.currentTime + .12) { play(S.step, S.next); S.next += spb; S.step++; } }
    function setMood(mood, int, rain) { if (!S.ctx) return; S.int = int; const now = S.ctx.currentTime; if (S.mood !== mood) { S.mood = mood; S.since = now; } S.since = S.since || now; S.fresh = now - S.since < 45; const base = S.fresh ? .9 : .38; if (base !== S.musBase) { S.musBase = base; if (!(window.zgNarrator && window.zgNarrator.on && speechSynthesis.speaking)) S.mus.gain.setTargetAtTime(base, now, 3); } S.rainG.gain.setTargetAtTime(rain * (S.fresh ? .03 : .014), S.ctx.currentTime, .8); }
    function setSound(on) {
      if (on) initAudio(); if (!S.ctx) return;
      if (on && S.ctx.state === 'suspended') S.ctx.resume();
      S.on = on; S.master.gain.setTargetAtTime(on ? (S.vol || .7) * 1.2 : 0, S.ctx.currentTime, .5);
      $('snd').setAttribute('aria-pressed', on);
      try { sessionStorage.setItem('zg_sound', on ? '1' : '0'); } catch (e) {}
    }
    const env = (g, t, a, peak, dcy) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dcy); };
    const fx = {
      blip() { if (!S.on) return; const c = S.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(1180, t); o.frequency.exponentialRampToValueAtTime(1560, t + .06); o.connect(g); g.connect(S.master); env(g, t, .005, .06, .18); o.start(t); o.stop(t + .25); },
      click() { if (!S.on) return; const c = S.ctx, t = c.currentTime, n = c.createBufferSource(); n.buffer = S.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; const g = c.createGain(); n.connect(f); f.connect(g); g.connect(S.master); env(g, t, .002, .12, .04); n.start(t, Math.random()); n.stop(t + .06); },
      step() { if (!S.on) return; const c = S.ctx, t = c.currentTime, n = c.createBufferSource(); n.buffer = S.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600 + Math.random() * 300; f.Q.value = 2; const g = c.createGain(); n.connect(f); f.connect(g); g.connect(S.master); env(g, t, .004, .16, .09); n.start(t, Math.random()); n.stop(t + .12); },
      thump(v = .55) { if (!S.on) return; const c = S.ctx, t = c.currentTime; [0, .22].forEach((o, k) => { const os = c.createOscillator(), g = c.createGain(); os.frequency.setValueAtTime(62, t + o); os.frequency.exponentialRampToValueAtTime(38, t + o + .18); os.connect(g); g.connect(S.master); env(g, t + o, .01, v * (k ? .6 : 1), .22); os.start(t + o); os.stop(t + o + .4); }); },
      whoosh() { if (!S.on) return; const c = S.ctx, t = c.currentTime, n = c.createBufferSource(); n.buffer = S.noise; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(2600, t + .45); const g = c.createGain(); n.connect(bp); bp.connect(g); g.connect(S.master); env(g, t, .18, .22, .4); n.start(t); n.stop(t + .8); },
      ping() { if (!S.on) return; const c = S.ctx, t = c.currentTime; [[880, 0], [1320, .11]].forEach(([f, o]) => { const os = c.createOscillator(), g = c.createGain(); os.type = 'sine'; os.frequency.value = f; os.connect(g); g.connect(S.master); env(g, t + o, .01, .14, .6); os.start(t + o); os.stop(t + o + .8); }); },
      boom() { if (!S.on) return; const c = S.ctx, t = c.currentTime, os = c.createOscillator(), g = c.createGain(); os.frequency.setValueAtTime(120, t); os.frequency.exponentialRampToValueAtTime(32, t + 1.1); os.connect(g); g.connect(S.master); env(g, t, .02, .7, 1.6); os.start(t); os.stop(t + 2); const n = c.createBufferSource(); n.buffer = S.noise; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const ng = c.createGain(); n.connect(lp); lp.connect(ng); ng.connect(S.master); env(ng, t, .005, .25, .5); n.start(t); n.stop(t + .7); },
      alarm() { if (!S.on) return; const c = S.ctx, t = c.currentTime; [[659, 0], [523, .18], [659, .36]].forEach(([f, o]) => { const os = c.createOscillator(), g = c.createGain(); os.type = 'triangle'; os.frequency.value = f; os.connect(g); g.connect(S.master); env(g, t + o, .01, .12, .25); os.start(t + o); os.stop(t + o + .4); }); },
      ring() { if (!S.on) return; const c = S.ctx, t = c.currentTime; [0, .5].forEach(o => [440, 480].forEach(f => { const os = c.createOscillator(), g = c.createGain(); os.frequency.value = f; os.connect(g); g.connect(S.master); env(g, t + o, .02, .05, .35); os.start(t + o); os.stop(t + o + .45); })); }
    };
    window.zgFx = fx;
    const panel = $('sndPanel'), tgM = $('tgMusic'), tgV = $('tgVoice'), volR = $('volR');
    S.vol = .7;
    const refreshSnd = () => { const any = S.on || (window.zgNarrator && window.zgNarrator.on); $('snd').classList.toggle('on', !!any); $('sndTxt').textContent = any ? 'SOUND ON' : 'SOUND OFF'; tgM.classList.toggle('on', S.on); tgV.classList.toggle('on', !!(window.zgNarrator && window.zgNarrator.on)); };
    window.zgSoundAll = on => { setSound(on); if (window.zgNarrator) window.zgNarrator.set(on); try { sessionStorage.setItem('zg_voice', on ? '1' : '0'); } catch (e) {} refreshSnd(); };
    $('snd').addEventListener('click', e => { e.stopPropagation(); panel.classList.toggle('open'); refreshSnd(); });
    document.addEventListener('click', e => { if (!panel.contains(e.target) && e.target.id !== 'snd') panel.classList.remove('open'); });
    tgM.onclick = () => { setSound(!S.on); refreshSnd(); };
    tgV.onclick = () => { const v = !(window.zgNarrator && window.zgNarrator.on); window.zgNarrator && window.zgNarrator.set(v); if (v) window.zgNarrator.say('Narrator on. I will tell you the story as you scroll.'); try { sessionStorage.setItem('zg_voice', v ? '1' : '0'); } catch (e) {} refreshSnd(); };
    volR.oninput = () => { S.vol = volR.value / 100; if (window.zgNarrator && window.zgNarrator.volume) window.zgNarrator.volume(S.vol); if (S.ctx && S.on) S.master.gain.setTargetAtTime(S.vol * 1.2, S.ctx.currentTime, .1); };
    window.zgDuck = d => { if (S.ctx && S.mus) S.mus.gain.setTargetAtTime(d ? .22 : (S.musBase || .9), S.ctx.currentTime, .3); };
    setTimeout(refreshSnd, 0);

    // ---------- Opening title sequence ----------
    const op = $('intro'), lines = [...op.querySelectorAll('.op-line')], logo = $('opLogo');
    let seen = false; try { seen = sessionStorage.getItem('zg_intro') === '1'; } catch (e) {}
    const timers = []; let done = false;
    function finish() {
      if (done) return; done = true; timers.forEach(clearTimeout);
      try { sessionStorage.setItem('zg_intro', '1'); } catch (e) {}
      op.classList.add('out'); document.documentElement.style.overflow = '';
      setTimeout(() => op.classList.add('gone'), 1300);
      if (window.zgIntroResolve) window.zgIntroResolve();
    }
    if (seen || RM) { op.classList.add('gone'); done = true; if (window.zgIntroResolve) window.zgIntroResolve(); }
    else {
      document.documentElement.style.overflow = 'hidden';
      const T = (f, ms) => timers.push(setTimeout(f, ms));
      const seq = [[0, 300], [1, 1900], [2, 3500]];
      seq.forEach(([i, at]) => { T(() => lines[i].classList.add('on'), at); T(() => lines[i].classList.remove('on'), at + 1350); });
      T(() => { logo.classList.add('on'); fx.boom(); }, 5100);
      T(finish, 7300);
      const bar = $('opBar'), t0 = performance.now(); const bt = () => { if (done) return; bar.style.width = clamp((performance.now() - t0) / 7300) * 100 + '%'; requestAnimationFrame(bt); }; bt();
      $('opSkip').onclick = finish;
      $('opSound').onclick = () => { window.zgSoundAll(true); $('opSound').textContent = '🔊 Sound on'; $('opSound').disabled = true; };
      addEventListener('keydown', e => { if (!done && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) finish(); });
    }
    try { if (sessionStorage.getItem('zg_sound') === '1') { const once = () => { setSound(true); if (sessionStorage.getItem('zg_voice') === '1' && window.zgNarrator) window.zgNarrator.set(true); removeEventListener('pointerdown', once); }; addEventListener('pointerdown', once); } } catch (e) {}

    // ---------- Skyline ----------
    (() => {
      const svg = $('sky'); let h = '', w = '';
      let x = 0; let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      while (x < 1440) {
        const bw = 40 + rnd() * 90, bh = 60 + rnd() * 200; h += `<rect x="${x}" y="${300 - bh}" width="${bw}" height="${bh}" fill="#08100b"/>`;
        if (rnd() > .7) h += `<rect x="${x + bw / 2 - 2}" y="${300 - bh - 30}" width="3" height="30" fill="#08100b"/><circle cx="${x + bw / 2}" cy="${300 - bh - 32}" r="2.5" fill="#F06060" class="win" style="animation-duration:1.6s"/>`;
        for (let wy = 300 - bh + 12; wy < 290; wy += 16) for (let wx = x + 8; wx < x + bw - 10; wx += 14) if (rnd() > .78) w += `<rect class="win" x="${wx}" y="${wy}" width="6" height="8" fill="${rnd() > .5 ? '#f3c969' : '#9FE0B5'}" opacity=".8" style="animation-delay:${(rnd() * 4).toFixed(2)}s;animation-duration:${(3 + rnd() * 5).toFixed(1)}s"/>`;
        x += bw + 2 + rnd() * 6;
      }
      svg.innerHTML = `<defs><linearGradient id="skyfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050706" stop-opacity="0"/><stop offset=".55" stop-color="#050706" stop-opacity="0"/></linearGradient></defs>${h}<g opacity=".55">${w}</g>`;
    })();

    // ---------- Night canvas: bokeh + rain ----------
    const cv = $('night'), ctx = cv.getContext('2d');
    let W = 0, H = 0; const SCALE = .5;
    const size = () => { const r = cv.getBoundingClientRect(); W = cv.width = Math.max(1, r.width * SCALE); H = cv.height = Math.max(1, r.height * SCALE); };
    size(); addEventListener('resize', size);
    const bokeh = Array.from({ length: 28 }, () => ({ x: Math.random(), y: .35 + Math.random() * .6, r: 6 + Math.random() * 30, c: ['255,179,71', '243,201,105', '111,191,136', '120,180,255', '255,140,90'][Math.floor(Math.random() * 5)], a: .08 + Math.random() * .18, s: (Math.random() - .5) * .00012, p: Math.random() * 6 }));
    const rain = Array.from({ length: RM ? 0 : 140 }, () => ({ x: Math.random(), y: Math.random(), l: .02 + Math.random() * .04, v: .006 + Math.random() * .01 }));
    let alertAmt = 0;
    function drawNight(t, alert) {
      ctx.clearRect(0, 0, W, H);
      alertAmt += ((alert ? 1 : 0) - alertAmt) * .06;
      bokeh.forEach(b => { b.x = (b.x + b.s + 1) % 1; const tw = .75 + .25 * Math.sin(t * .0009 + b.p); const x = b.x * W, y = b.y * H, r = b.r * SCALE * 2;
        const col = alertAmt > .5 && b.c === '120,180,255' ? '240,80,80' : b.c;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${b.a * tw})`); g.addColorStop(.7, `rgba(${col},${b.a * tw * .5})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); });
      if (alertAmt > .02) { // red and blue emergency glow at the edges
        const k = alertAmt * (.5 + .5 * Math.sin(t * .008));
        const g1 = ctx.createRadialGradient(0, H * .6, 0, 0, H * .6, W * .5); g1.addColorStop(0, `rgba(240,60,60,${.35 * k})`); g1.addColorStop(1, 'rgba(240,60,60,0)'); ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
        const g2 = ctx.createRadialGradient(W, H * .6, 0, W, H * .6, W * .5); g2.addColorStop(0, `rgba(70,120,255,${.3 * alertAmt * (.5 - .5 * Math.sin(t * .008))})`); g2.addColorStop(1, 'rgba(70,120,255,0)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
      }
      ctx.strokeStyle = 'rgba(180,210,195,.18)'; ctx.lineWidth = 1;
      ctx.beginPath(); rain.forEach(d => { d.y += d.v; if (d.y > 1.05) { d.y = -.05; d.x = Math.random(); } const x = d.x * W, y = d.y * H; ctx.moveTo(x, y); ctx.lineTo(x - d.l * H * .18, y + d.l * H); }); ctx.stroke();
    }

    // ---------- Scenes ----------
    const SCENES = [
      ['HATFIELD, PRETORIA', '21:47', "Someone's been behind me since the taxi rank. Hold it… one, two, three."],
      ['BRAAMFONTEIN, JOHANNESBURG', '22:13', '"Cancel it," he says. So I draw my pattern. The other one.'],
      ['SUNNYSIDE, PRETORIA', '23:02', "My hands are full and my phone's in my pocket. One hard shake."],
      ['MENLYN, PRETORIA', '19:30', "Ride's late. I'll give it twenty minutes. Zenith will check on me."],
      ['HATFIELD, PRETORIA', '18:05', "Walking home from campus. Naledi's watching every step."],
      ['SANDTON, JOHANNESBURG', '20:40', 'This date is going nowhere. Come on, phone. Ring.'],
      ['SOWETO, JOHANNESBURG', '16:20', "Naledi, here's my code. Look out for me?"]
    ];
    const NARR = ["Scene one. Lerato is being followed. She holds SOS for three seconds, and Naledi sees exactly where she is.", "Scene two. Someone forces her to cancel. She draws her secret distress pattern. Her screen says cancelled. Naledi gets the truth.", "Scene three. Her hands are full, her phone is in her pocket. One hard shake, and help is on the way.", "Scene four. Her ride is late. Zenith Guard will check on her, so she doesn't have to remember to.", "Scene five. Walking home from campus. Naledi follows every single step.", "Scene six. A date going nowhere. A fake call from Mom, and she's out of there.", "Scene seven. Six characters. That's all it takes to bring someone into your circle."];
    const sub = $('subtitle'); let typeTimer = null;
    function typeSub(text) {
      clearInterval(typeTimer); let i = 0; const speaker = '<span class="who">LERATO</span>';
      if (RM) { sub.innerHTML = speaker + text; return; }
      sub.innerHTML = speaker + '<span class="caret"></span>';
      typeTimer = setInterval(() => { i++; sub.innerHTML = speaker + text.slice(0, i).replace(/</g, '&lt;') + (i < text.length ? '<span class="caret"></span>' : ''); if (i >= text.length) clearInterval(typeTimer); }, 28);
    }

    // ---------- Credits ----------
    const credits = $('credits'), roll = $('creditsRoll'), endcard = $('endcard');

    // ---------- Main loop ----------
    const hero = $('hero'), story = $('story'), grid = story.querySelector('.story-grid'), sp = $('spPhone'), wash = $('wash'), cut = $('cut');
    const flare = document.createElement('div'); flare.className = 'flare'; $('heroStage').appendChild(flare);
    let lb = 0, lastScene = -1, lastAlert = false, lastNotif = null, beat = 0, booms = false, startT = performance.now();
    const chapEls = [...document.querySelectorAll('#chapText .chap')];
    const SMALL = matchMedia('(max-width: 900px), (pointer: coarse)').matches, LITE = document.documentElement.classList.contains('zg-lite');
    let lastLbh = -1, lastCine = null; const LBH_TARGETS = [story, credits, $('incident')];
    function loop(t) {
      if (S.on && S.ctx) { let mood = 'calm', it = .3, rain = 0; const inc = $('incident'), pr = $('prologue');
        if (pr && inView(pr)) rain = .55;
        if (covers(inc)) { const p = prog(inc); rain = 1; if (p < .48) { mood = 'tense'; it = ss(.06, .48, p); } else if (p < .555) mood = 'silent'; else if (p < .74) { mood = 'tense'; it = 1; } else mood = 'resolve'; }
        else if (covers(story)) { const i = Math.floor(prog(story) * 7); rain = .7; if (i < 3) { mood = 'tense'; it = .45; } }
        else if (inView(credits) || inView($('join'))) mood = 'resolve';
        setMood(mood, it, rain); }
      // Letterbox: on while a cinematic section fills the screen
      const cine = covers(story) || covers(credits) || covers($('incident')) || (covers(hero) && prog(hero) > .1);
      lb += ((cine ? 1 : 0) - lb) * .08;
      if (Math.abs((cine ? 1 : 0) - lb) < .004) lb = cine ? 1 : 0;
      const lbh = Math.round(lb * (innerWidth < 900 ? innerHeight * .035 : innerHeight * .075));
      // Only touch the DOM when the value changes, and only on the cinematic sections (not the whole page)
      if (lbh !== lastLbh) { lastLbh = lbh; $('lbxT').style.transform = $('lbxB').style.transform = `scaleY(${lbh})`; LBH_TARGETS.forEach(el => el && el.style.setProperty('--lbh', lbh + 'px')); }
      if (cine !== lastCine) { lastCine = cine; $('vig').classList.toggle('on', cine); }

      // Hero flare + boom on boot
      if (inView(hero)) {
        const h = prog(hero), f = ss(.7, .755, h) * (1 - ss(.77, .84, h));
        flare.style.opacity = f; flare.style.transform = `translate(-50%,-50%) scaleX(${f})`;
        if (h > .72 && !booms) { booms = true; fx.boom(); } if (h < .6) booms = false;
      }

      // Story
      if (inView(story)) {
        if (!LITE) drawNight(t, sp.classList.contains('alerting'));
        const p = prog(story), f = p * 7, i = Math.min(6, Math.floor(f)), local = clamp(f - i);
        if (!SMALL) grid.style.transform = RM ? '' : `scale(${1 + local * .035})`;
        if (i !== lastScene) {
          if (lastScene !== -1 && !RM) { cut.classList.remove('go'); void cut.offsetWidth; cut.classList.add('go'); fx.whoosh(); }
          lastScene = i; if (window.zgNarrator && window.zgNarrator.on) { window.zgNarrator.sayNext(NARR[i]); if (NARR[i + 1]) window.zgNarrator.prefetch(NARR[i + 1]); } $('slateTxt').textContent = `SCENE ${String(i + 1).padStart(2, '0')} · ${SCENES[i][0]} · ${SCENES[i][1]}`; typeSub(SCENES[i][2]);
        }
        const fr = Math.floor((t - startT) / 41.6); $('tc').textContent = [Math.floor(fr / 86400) % 24, Math.floor(fr / 1440) % 60, Math.floor(fr / 24) % 60, fr % 24].map(n => String(n).padStart(2, '0')).join(':');
        const alert = sp.classList.contains('alerting'); wash.classList.toggle('on', alert);
        if (alert && !lastAlert) fx.alarm(); lastAlert = alert;
        const on = document.querySelector('#gWrap.on .notif.on'); const nid = on ? on.id : null;
        if (nid && nid !== lastNotif) fx.ping(); lastNotif = nid;
        // heartbeat while SOS is being held, ringing during fake call
        const holding = i === 0 && document.getElementById('finger').classList.contains('press');
        if (holding && t - beat > 820) { beat = t; fx.thump(); }
        if (i === 5 && local < .38 && t - beat > 1300) { beat = t; fx.ring(); }
      } else { lastScene = -1; wash.classList.remove('on'); }

      // Credits roll
      if (inView(credits)) {
        const p = prog(credits), rh = roll.scrollHeight;
        roll.style.transform = `translateY(${innerHeight * .42 - ss(0, .7, p) * (rh + innerHeight * .12)}px)`; roll.style.opacity = 1 - ss(.6, .7, p);
        const e = ss(.68, .8, p); if (e > .6 && !window.zgEndSaid) { window.zgEndSaid = true; if (window.zgNarrator && window.zgNarrator.on) window.zgNarrator.say(window.zgEndLine()); } if (e < .2) window.zgEndSaid = false; endcard.style.opacity = e; endcard.classList.toggle('on', e > .5);
        endcard.style.transform = `scale(${.94 + e * .06})`;
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  })();

  // ===== Selling layer =====
  (() => {
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    const $ = id => document.getElementById(id);
    const prog = el => { const r = zgRect(el); return clamp(-r.top / (r.height - innerHeight)); };
    const pw = (p, pts) => { if (p <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (p <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; const k = (p - a) / (b - a); const e = k * k * (3 - 2 * k); return va + (vb - va) * e; } return pts[pts.length - 1][1]; };
    const fmtNum = n => Math.round(n).toLocaleString('en-ZA').replace(/,/g, ' ');

    // ---------- Reality counters ----------
    const cio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      const el = e.target, pct = el.dataset.pct, to = +(pct || el.dataset.num), t0 = performance.now(), dur = RM ? 1 : 1800;
      const step = t => { const k = clamp((t - t0) / dur), v = to * (1 - Math.pow(1 - k, 4)); el.textContent = pct ? v.toFixed(1) + '%' : fmtNum(v); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }), { threshold: .4 });
    document.querySelectorAll('[data-pct],[data-num]').forEach(el => cio.observe(el));

    // ---------- Incident scene ----------
    const sec = $('incident'), world = $('incWorld'), svg = $('incSvg'); let lastVB = '', stageH = 0; addEventListener('resize', () => { stageH = 0; });
    svg.setAttribute('preserveAspectRatio', 'none');
    (() => { // build the street
      let seed = 21; const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      let far = '', near = '', lamps = '';
      for (let x = 0; x < 3200; x += 60 + r() * 80) far += `<rect x="${x}" y="${140 + r() * 180}" width="${70 + r() * 90}" height="400" fill="#0b1510"/>`;
      let x = 0;
      while (x < 2840) {
        const w = 150 + r() * 160, h = 170 + r() * 190, gap = (x > 820 && x < 1000) ? 70 : 6;
        near += `<rect x="${x}" y="${520 - h}" width="${w}" height="${h}" fill="#08100b"/>`;
        for (let wy = 520 - h + 20; wy < 490; wy += 30) for (let wx = x + 14; wx < x + w - 20; wx += 28) if (r() > .72) near += `<rect x="${wx}" y="${wy}" width="12" height="16" fill="${r() > .4 ? '#f3c969' : '#9FE0B5'}" opacity="${(.25 + r() * .5).toFixed(2)}"/>`;
        x += w + gap;
      }
      for (let lx = 240; lx < 2900; lx += 340) lamps += `<g class="lamp" data-x="${lx}"><polygon points="${lx - 8},300 ${lx + 8},300 ${lx + 120},520 ${lx - 120},520" fill="url(#lampG)" opacity=".55"/><rect x="${lx - 3}" y="292" width="6" height="228" fill="#1d2822"/><rect x="${lx - 22}" y="290" width="44" height="8" rx="4" fill="#2a3830"/><circle cx="${lx}" cy="300" r="5" fill="#ffe2a8"/></g>`;
      $('incFar').innerHTML = far; $('incNear').innerHTML = near; $('incLamps').innerHTML = lamps;
    })();
    const ler = $('ler'), att = $('att'), g1 = $('g1'), g2 = $('g2');
    const lamp4 = [...svg.querySelectorAll('.lamp')].find(l => +l.dataset.x > 1300 && +l.dataset.x < 1700);
    const stepS = {}; const legs = (g, ph, amp) => { const sn = Math.sin(ph); if (amp > 8 && g.id !== 'att' && Math.sign(sn) !== Math.sign(stepS[g.id] || 0) && window.zgFx) window.zgFx.step(); stepS[g.id] = sn; const a = sn * amp; g.querySelector('.lgl').setAttribute('transform', `rotate(${a} 0 -60)`); g.querySelector('.lgr').setAttribute('transform', `rotate(${-a} 0 -60)`); };
    const T = {
      ler: [[0, 420], [.16, 800], [.27, 960], [.46, 1480], [.5, 1500], [1, 1500]],
      att: [[.12, 640], [.16, 700], [.27, 830], [.46, 1390], [.5, 1458], [.72, 1458], [.78, 1300], [.88, 420]],
      g1: [[.72, 2500], [.88, 1650], [1, 1610]],
      g2: [[.74, 2700], [.92, 1730], [1, 1700]]
    };
    const CAPS = [
      [0, '21:47. Lerato is walking home.', 'Her safety timer is running. Naledi can see her trip.'],
      [.14, 'Someone starts following her.', 'He matches her pace, block after block.'],
      [.25, 'One tap: "I think someone\'s following me."', 'Naledi is alerted instantly. The map points to a police station 400 m away.'],
      [.38, 'She heads for the station. He closes the gap.', ''],
      [.49, 'He grabs her bag.', 'Her phone is in her pocket. She can\'t reach it.'],
      [.555, 'She doesn\'t have to.', 'Zenith Guard notices signs of a struggle and raises an SOS for her.'],
      [.615, '"Cancel it. Now."', 'She draws her pattern. The distress one.'],
      [.675, 'The screen says "Alert cancelled".', 'Behind it, the silent SOS keeps going.'],
      [.735, 'Help is already moving.', 'Two nearby Community Guardians were alerted. Naledi is calling.'],
      [.83, 'He runs.', 'People are coming. Lights. Voices.'],
      [.91, 'She\'s not alone. That\'s the point.', 'Every second was recorded and saved as evidence.']
    ];
    const PL = [[0, '⏱', 'Safety timer', '14:52 left · guardians watching', ''], [.25, '👁', 'Following me', 'Guardians alerted · police 400 m', ''], [.56, '🚨', 'SOS sent', 'Live location · recording', 'red'], [.62, '⋮⋮⋮', 'Draw your pattern', '"Cancel it. Now."', 'red'], [.67, '✓', 'Alert cancelled', 'What he sees. The SOS is still live.', 'green'], [.9, '🎥', 'Recording saved', '1 min 18 s · ready as evidence', 'green']];
    const PN = [[0, '🔒', 'Lock screen', 'No new alerts', ''], [.27, '👁', 'Lerato feels unsafe', 'Tap to see where she is', ''], [.57, '🚨', 'SOS from Lerato', 'Live location · 21:47:51', 'red'], [.67, '🤫', 'Silent SOS from Lerato', 'She may not be able to talk', 'red'], [.75, '📞', 'Calling Lerato…', '2 guardians on the way', 'green']];
    const pick = (arr, p) => arr.filter(a => a[0] <= p).pop();
    const evs = [...$('incLog').children];
    let lastCap = -1, lastL = null, lastN = null, prevP = 0, cur = 0, prevX = {};
    const setPhone = (el, sEl, st) => { sEl.innerHTML = `<i>${st[1]}</i><div>${st[2]}<small>${st[3]}</small></div>`; el.classList.toggle('red', st[4] === 'red'); el.classList.toggle('green', st[4] === 'green'); };
    const cross = (a) => prevP < a && cur >= a;
    function render(t) {
      const p = cur, W = innerWidth, H = stageH || (stageH = sec.querySelector('.stage').clientHeight);
      const lx = pw(p, T.ler), ax = pw(p, T.att), x1 = pw(p, T.g1), x2 = pw(p, T.g2);
      const mv = (k, x) => { const d = Math.abs(x - (prevX[k] ?? x)); prevX[k] = x; return clamp(d * 1.6); };
      const flipL = (p > .2 && p < .26) || (p > .5 && p < .86) ? -1 : 1;
      ler.setAttribute('transform', `translate(${lx} 520) scale(${flipL} 1)`); legs(ler, lx * .07, 24 * mv('l', lx));
      att.setAttribute('opacity', p > .12 && p < .9 ? 1 : 0);
      att.setAttribute('transform', `translate(${ax} 520) scale(${p > .74 ? -1 : 1} 1)`); legs(att, ax * .07, 28 * mv('a', ax));
      $('attArm').setAttribute('d', p > .48 && p < .74 ? 'M10 -118 L44 -98' : 'M10 -118 L22 -82');
      $('bubble').setAttribute('opacity', p > .61 && p < .7 ? 1 : 0);
      $('bubble').setAttribute('transform', p > .74 ? 'scale(-1 1)' : '');
      $('lerBag').setAttribute('transform', p > .5 && p < .74 ? `translate(${flipL < 0 ? 22 : -22} 6) rotate(-14)` : '');
      $('lerPhone').setAttribute('opacity', (p > .25 && p < .33) || (p > .62 && p < .7) ? 1 : 0);
      [[g1, x1, .72, 'g1'], [g2, x2, .74, 'g2']].forEach(([g, x, a, k]) => { g.setAttribute('opacity', ss(a, a + .03, p)); g.setAttribute('transform', `translate(${x} 520) scale(-1 1)`); legs(g, x * .07, 26 * mv(k, x)); });
      const ring = $('incSosRing'); if (p > .555) { const k = ((t / 1400) % 1); ring.setAttribute('cx', lx); ring.setAttribute('r', 30 + k * 260); ring.setAttribute('opacity', (1 - k) * (p < .9 ? 1 : .3)); } else ring.setAttribute('r', 0);
      $('incBlue').setAttribute('fill', Math.floor(t / 400) % 2 ? '#4a7dff' : '#F06060');
      if (lamp4) lamp4.style.opacity = p > .45 && p < .6 ? (Math.random() > .25 ? 1 : .3) : (p > .78 ? 1 : .85);
      // camera
      const z = 1 + .16 * ss(.44, .52, p) * (1 - ss(.72, .82, p)), s = H / 600 * z;
      let camX = lx * s - W * (W < 900 ? .38 : .42); camX = clamp(camX, 0, 3200 * s - W);
      const shake = !RM && p > .49 && p < .56 ? Math.sin(t * .09) * 6 : 0;
      // Camera = the SVG viewBox. Only the visible slice of the street is ever drawn, so graphics
      // memory stays the size of the screen (a 3200-wide moving layer crashed iPhone Safari).
      const vw = W / s, vh = H / s, vb = `${((camX - shake) / s).toFixed(2)} ${(600 - vh - shake * .5 / s).toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`;
      if (vb !== lastVB) { lastVB = vb; svg.setAttribute('viewBox', vb); }
      $('incFlash').style.opacity = RM ? 0 : ss(.49, .505, p) * (1 - ss(.51, .56, p)) + (p > .555 && p < .6 ? .25 * (.5 + .5 * Math.sin(t * .01)) : 0);
      // HUD
      const secs = Math.round(p * 90); $('incClock').textContent = `21:${String(47 + Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
      $('incState').textContent = p < .555 ? 'HATFIELD, PRETORIA' : p < .74 ? '● SOS ACTIVE' : p < .9 ? '● HELP ON THE WAY' : '● SAFE';
      $('incState').style.color = p < .555 ? '#9AAB9F' : p < .74 ? '#F06060' : '#4CC17A';
      evs.forEach(e => e.classList.toggle('on', p >= +e.dataset.at)); { const on = evs.filter(e => p >= +e.dataset.at); evs.forEach(e => e.style.display = on.indexOf(e) > -1 && on.indexOf(e) < on.length - 5 ? 'none' : ''); }
      const ci = CAPS.findLastIndex(c => c[0] <= p);
      if (ci !== lastCap) { lastCap = ci; const c = CAPS[ci]; if (window.zgNarrator && window.zgNarrator.on ) window.zgNarrator.sayNext(c[1] + ' ' + c[2]); $('incCap').innerHTML = `<b>${c[1]}</b>${c[2] ? `<span>${c[2]}</span>` : ''}`; }
      const sl = pick(PL, p), sn = pick(PN, p);
      if (sl !== lastL) { setPhone($('ipL'), $('ipLs'), sl); lastL = sl; } if (sn !== lastN) { setPhone($('ipN'), $('ipNs'), sn); lastN = sn; }
      $('incMap').classList.toggle('on', p > .25);
      const mx = 100 + ss(.25, .48, p) * 70; $('mapL').setAttribute('cx', mx);
      const gk = ss(.74, .9, p); $('mapG1').setAttribute('opacity', p > .74 ? 1 : 0); $('mapG2').setAttribute('opacity', p > .74 ? 1 : 0);
      $('mapG1').setAttribute('cx', 20 + (mx - 28) * gk); $('mapG1').setAttribute('cy', 20 + 106 * gk); $('mapG2').setAttribute('cx', 250 - (250 - mx - 8) * gk); $('mapG2').setAttribute('cy', 160 - 26 * gk);
      // sound cues
      const fx = window.zgFx; if (fx) { if (cross(.16)) fx.thump(.4); if (cross(.27)) fx.ping(); if (cross(.495)) fx.boom(); if (cross(.555)) fx.alarm(); if (cross(.67)) fx.ping(); if (cross(.75)) fx.ping(); }
      prevP = cur;
    }
    function loop(t) {
      const r = sec.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) { const tp = prog(sec); cur += (tp - cur) * (RM ? 1 : .14); render(t); }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    // ---------- Share ----------
    const shareText = 'I just joined the waitlist for Zenith Guard, a South African safety app with SOS, a silent distress pattern and live trip sharing. Join me so we can be each other\'s guardians when it launches 👉 https://zenithguard.co.za';
    $('waShare').href = 'https://wa.me/?text=' + encodeURIComponent(shareText);
    $('nativeShare').addEventListener('click', async () => {
      try { if (navigator.share) await navigator.share({ title: 'Zenith Guard', text: shareText, url: 'https://zenithguard.co.za' }); else { await navigator.clipboard.writeText(shareText); $('nativeShare').textContent = 'Copied ✓'; } } catch (e) {}
    });
  })();

  // ===== Storyteller layer =====
  (() => {
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = id => document.getElementById(id);
    const sleep = ms => new Promise(r => setTimeout(r, RM ? 0 : ms));
    const fx = () => window.zgFx || {};
    const now = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
    const store = { get: k => { try { return sessionStorage.getItem('zg_' + k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem('zg_' + k, v); } catch (e) {} } };
    const goEl = (id, focus) => { const el = $(id); if (!el) return; const y = el.getBoundingClientRect().top + scrollY - (id === 'join' ? 40 : 0); window.zgScrollTo ? window.zgScrollTo(y) : scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' }); if (focus) setTimeout(() => { const f = $(focus); if (f) f.focus({ preventScroll: true }); }, 1600); };

    // ---------- Prologue backdrop ----------
    (() => {
      let x = 0, seed = 5, h = ''; const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      while (x < 1440) { const bw = 40 + r() * 90, bh = 50 + r() * 190; h += `<rect x="${x}" y="${300 - bh}" width="${bw}" height="${bh}" fill="#07100a"/>`; for (let wy = 300 - bh + 12; wy < 290; wy += 16) for (let wx = x + 8; wx < x + bw - 10; wx += 14) if (r() > .8) h += `<rect class="win" x="${wx}" y="${wy}" width="6" height="8" fill="${r() > .5 ? '#f3c969' : '#9FE0B5'}" opacity=".5" style="animation-delay:${(r() * 4).toFixed(2)}s;animation-duration:${(3 + r() * 5).toFixed(1)}s"/>`; x += bw + 3; }
      $('proSky').innerHTML = h;
      const cv = $('proCanvas'), ctx = cv.getContext('2d'); let W, H;
      const size = () => { W = cv.width = cv.clientWidth * .5; H = cv.height = cv.clientHeight * .5; }; size(); addEventListener('resize', size);
      const bok = Array.from({ length: 22 }, () => ({ x: Math.random(), y: .3 + Math.random() * .65, r: 8 + Math.random() * 26, c: ['255,179,71', '243,201,105', '111,191,136', '120,180,255'][Math.floor(Math.random() * 4)], a: .07 + Math.random() * .15, s: (Math.random() - .5) * .0001, ph: Math.random() * 6 }));
      const rain = Array.from({ length: RM ? 0 : 110 }, () => ({ x: Math.random(), y: Math.random(), l: .02 + Math.random() * .04, v: .006 + Math.random() * .01 }));
      const pro = $('prologue');
      const draw = t => {
        const rr = pro.getBoundingClientRect();
        if (rr.bottom > 0) {
          ctx.clearRect(0, 0, W, H);
          bok.forEach(b => { b.x = (b.x + b.s + 1) % 1; const tw = .7 + .3 * Math.sin(t * .001 + b.ph), x = b.x * W, y = b.y * H, rad = b.r; const g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, `rgba(${b.c},${b.a * tw})`); g.addColorStop(1, `rgba(${b.c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill(); });
          ctx.strokeStyle = 'rgba(180,210,195,.16)'; ctx.beginPath(); rain.forEach(d => { d.y += d.v; if (d.y > 1.05) { d.y = -.05; d.x = Math.random(); } ctx.moveTo(d.x * W, d.y * H); ctx.lineTo(d.x * W - d.l * H * .18, d.y * H + d.l * H); }); ctx.stroke();
        }
        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    })();

    // ---------- Prologue headline + chat ----------
    const pro = $('prologue'), H1 = $('proH'), body = $('cpBody'), chips = $('cpChips');
    const scrollChat = () => { body.scrollTop = body.scrollHeight; };
    const say = async (html, wait = 650) => {
      const t = document.createElement('div'); t.className = 'msg z typing'; t.innerHTML = '<i></i><i></i><i></i>'; body.appendChild(t); scrollChat();
      await sleep(wait + Math.min(1400, html.length * 14));
      t.className = 'msg z'; t.innerHTML = html; scrollChat(); if (fx().blip) fx().blip(); if (window.zgNarrator && window.zgNarrator.on) window.zgNarrator.sayNext(t.textContent, true);
    };
    const me = text => { const d = document.createElement('div'); d.className = 'msg u'; d.textContent = text; body.appendChild(d); scrollChat(); if (fx().click) fx().click(); };
    const ask = opts => new Promise(res => { chips.innerHTML = ''; opts.forEach((o, i) => { const b = document.createElement('button'); b.className = 'chipq' + (o.primary ? ' primary' : ''); b.textContent = o.label; b.style.animationDelay = i * 80 + 'ms'; b.onclick = () => { chips.innerHTML = ''; me(o.label); res(o); }; chips.appendChild(b); }); });
    const REPLY = {
      walking: ["Then let's walk together. 🚶🏾‍♀️", "If anything feels off, hold the red button for 3 seconds. The people you love will see exactly where you are, live.", "And if your hands are full? A hard shake does the same."],
      home: ["Love that. Home is the goal. 🏠", "I'm built for the bit in between: the taxi rank, the late shift, the walk from the station.", "Next time you head out, I can start a timer and check you made it."],
      out: ["Have fun! 🎉", "When you leave, I'll start a safety timer. If you don't tell me you're home, your circle hears from me.", "Bad date? I can even fake a call from \"Mom\" so you can leave."],
      looking: ["Fair, here's the short version. 👀", "One 3-second hold sends help. A secret pattern calls for help even if someone forces you to cancel.", "And your people can watch you get home, step by step."]
    };
    async function chat() {
      body.innerHTML = '';
      await say("Hey 👋 I'm Zenith, your safety companion.");
      await say(`It's ${now()} where you are. Where are you right now?`);
      const a = await ask([{ label: 'Walking home', k: 'walking' }, { label: 'At home', k: 'home' }, { label: 'Out with friends', k: 'out' }, { label: 'Just looking', k: 'looking' }]);
      store.set('where', a.k);
      for (const line of REPLY[a.k]) await say(line);
      await say('Can I save you a spot for launch day? 💚');
      const b = await ask([{ label: 'Yes, save my spot', k: 'yes', primary: true }, { label: 'Show me how it works', k: 'show' }]);
      if (b.k === 'yes') { await say('Brilliant. Taking you there now…', 200); goEl('join', 'wlName'); }
      else { await say('Good call. The story starts right below 👇', 200); goEl('reality'); }
      await sleep(1200);
      await ask([{ label: '↺ Start over', k: 'again' }]).then(() => chat());
    }
    async function typeHead() {
      const lines = [[`It's ${now()}.`, ''], ['Someone you love is walking home.', ''], ['Zenith Guard walks with them.', 'g']];
      H1.innerHTML = '';
      for (const [text, cls] of lines) {
        const span = document.createElement('span'); span.className = 'l ' + cls; H1.appendChild(span);
        if (RM) { span.textContent = text; continue; }
        for (let i = 1; i <= text.length; i++) { span.innerHTML = text.slice(0, i) + '<span class="cur"></span>'; await sleep(text[i - 1] === '.' ? 260 : 38); }
        span.textContent = text; await sleep(220);
      }
      pro.classList.add('pro-ready');
    }
    const startPro = () => { typeHead(); setTimeout(chat, RM ? 0 : 900); };
    (window.zgIntroDone || Promise.resolve()).then(startPro);

    // ---------- Narrator companion ----------
    const zb = $('zbot'), ztext = $('ztext'), zact = $('zact');
    let last = null, hideT = null;
    const W = () => store.get('where');
    const LINES = {
      reality: () => 'These numbers are real. They\'re the reason I exist.',
      incident: () => W() === 'walking' ? 'You said you\'re walking home. This is exactly the walk I\'m built for. Watch closely.' : 'Watch closely. Everything that helps her happens without her unlocking her phone.',
      story: () => 'Each scene is a real feature. Keep an eye on Naledi\'s phone too.',
      gallery: () => 'These are the real screens. Big buttons and calm colours, made for shaky hands.',
      different: () => 'This is the part I\'m proudest of: help that works when you can\'t reach your screen.',
      scenarios: () => W() === 'walking' ? 'Pick a situation. I\'ll show you how I\'d help, step by step, including when you have no signal.' : 'Strangers, people you know, no signal, no one nearby. Pick a situation and I\'ll walk you through it.',
      practice: () => 'Your turn! 🎯 Try the missions. It\'s all practice, nothing real is sent.',
      partners: () => 'Run a campus, estate or night-shift team? I\'d love to look after your people too.',
      join: () => W() === 'out' ? 'Before you head home tonight: save your spot, and invite the friends you\'re out with 💚' : 'Last step: save your spot and invite the people you\'d want watching you home 💚',
      faq: () => 'Got questions? Ask me. I don\'t bite. 🙂'
    };
    function speak(key, withCta) {
      const fn = LINES[key]; if (!fn) return; last = key;
      ztext.textContent = fn(); zact.innerHTML = '';
      if (withCta || key === 'join' || key === 'practice') { const b = document.createElement('button'); b.className = 'chipq primary'; b.textContent = key === 'practice' ? 'Start a mission' : 'Save my spot'; b.onclick = () => { zb.classList.remove('open'); key === 'practice' ? document.querySelector('#missions .mission')?.click() : goEl('join', 'wlName'); }; zact.appendChild(b); }
      zb.classList.add('show', 'open'); if (fx().blip) fx().blip();
      clearTimeout(hideT); hideT = setTimeout(() => zb.classList.remove('open'), 6500);
    }
    $('zx').onclick = () => zb.classList.remove('open');
    $('zav').onclick = () => { if (zb.classList.contains('open')) zb.classList.remove('open'); else speak(last || 'join', true); };
    const seen = new Set();
    const io = new IntersectionObserver(es => es.forEach(e => {
      const id = e.target.id;
      if (id === 'prologue' || id === 'hero') { zb.classList.toggle('show', !e.isIntersecting && seen.size > 0); return; }
      if (e.isIntersecting && !seen.has(id)) { seen.add(id); if (!(wasCine && (id === 'incident' || id === 'story'))) speak(id); }
    }), { threshold: .3 });
    ['prologue', 'reality', 'incident', 'story', 'gallery', 'different', 'scenarios', 'practice', 'partners', 'faq', 'join'].forEach(id => { const el = $(id); if (el) io.observe(el); });
    new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) zb.classList.add('show'); else zb.classList.remove('show', 'open'); }), { threshold: .2 }).observe(pro);
    // Step aside during the cinematic, pinned scenes so the bubble never covers the action
    const CINE = ['incident', 'story', 'credits'].map($).filter(Boolean);
    let wasCine = false;
    addEventListener('scroll', () => {
      const c = CINE.some(el => { const r = el.getBoundingClientRect(); return r.top < innerHeight * .2 && r.bottom > innerHeight * .8; });
      if (c !== wasCine) { wasCine = c; zb.classList.toggle('cine', c); if (c) zb.classList.remove('open'); }
    }, { passive: true });

    // ---------- Ask Zenith (FAQ as a conversation) ----------
    const faq = $('faq'), list = faq.querySelector('.faq');
    const qa = [...list.querySelectorAll('details')].map(d => [d.querySelector('summary').textContent.trim(), d.querySelector('p').innerHTML]);
    const wrap = document.createElement('div'); wrap.className = 'askz';
    wrap.innerHTML = `<div class="askq" id="askq"></div><div class="askchat"><div class="cp-head"><span class="av"><svg width="22" height="22"><use href="#zg-logo"/></svg></span><div><b>Ask Zenith</b><small>● usually replies instantly</small></div></div><div class="cp-body" id="askBody" aria-live="polite"><div class="msg z">Hi! Tap a question and I'll answer it. 👇</div></div></div>`;
    list.replaceWith(wrap);
    const ab = $('askBody');
    qa.forEach(([q, a]) => { const b = document.createElement('button'); b.textContent = q; b.onclick = async () => {
      b.classList.add('asked'); const u = document.createElement('div'); u.className = 'msg u'; u.textContent = q; ab.appendChild(u); ab.scrollTop = ab.scrollHeight; if (fx().click) fx().click();
      const t = document.createElement('div'); t.className = 'msg z typing'; t.innerHTML = '<i></i><i></i><i></i>'; ab.appendChild(t); ab.scrollTop = ab.scrollHeight;
      await sleep(700 + Math.min(1200, a.length * 6)); t.className = 'msg z'; t.innerHTML = a; ab.scrollTop = ab.scrollHeight; if (fx().blip) fx().blip();
    }; $('askq').appendChild(b); });
  })();


  // ===== Film reel progress + chapter marker =====
  (() => {
    const bar = document.getElementById('reelBar'), ch = document.getElementById('chapter'), no = document.getElementById('chNo'), nm = document.getElementById('chName');
    const C = [['prologue', 'Prologue'], ['hero', 'Meet Zenith Guard'], ['reality', 'The reality'], ['incident', 'The walk home'], ['story', 'Seven scenes'], ['gallery', 'A closer look'], ['different', 'Why it\'s different'], ['scenarios', 'Every scenario'], ['practice', 'Your turn'], ['all', 'The toolkit'], ['partners', 'For organisations'], ['credits', 'Credits'], ['join', 'Reserve your seat'], ['faq', 'Ask Zenith']].map(([id, n]) => [document.getElementById(id), n]).filter(c => c[0]);
    let last = -1, tick = false;
    const upd = () => {
      tick = false; const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`;
      let i = 0; C.forEach((c, k) => { if (c[0].getBoundingClientRect().top < innerHeight * .45) i = k; });
      if (i !== last) { last = i; no.textContent = String(i + 1).padStart(2, '0'); nm.textContent = C[i][1]; ch.classList.remove('swap'); void ch.offsetWidth; ch.classList.add('swap'); }
      const credits = document.getElementById('credits'); if (credits) { const r = credits.getBoundingClientRect(); ch.style.opacity = r.top < innerHeight * .5 && r.bottom > innerHeight * .5 ? 0 : 1; }
    };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true }); addEventListener('resize', upd); upd();
  })();

  // ===== Narrator (recorded neural voice, played through WebAudio) =====
  window.zgNarrator = (() => {
    let on = false, ctx = null, out = null, src = null, token = 0, idx = null, warmed = false, vol = .7;
    const AC = window.AudioContext || window.webkitAudioContext;
    const key = t => { const s = t.toLowerCase().replace(/[^a-z0-9]/g, ''); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h = (h ^ s.charCodeAt(i)) >>> 0; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
    const clean = t => t.replace(/^It's \d{1,2}:\d{2} where you are\.\s*/, '');
    const cache = {};
    const ensure = () => { if (!AC) return null; if (!ctx) { ctx = new AC(); out = ctx.createGain(); out.gain.value = Math.min(1.3, vol * 1.35); out.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume(); return ctx; };
    const index = fetch('voice/index.json').then(r => r.json()).then(a => (idx = new Set(a))).catch(() => (idx = new Set()));
    const bytes = {}, order = [];
    const getBytes = k => bytes[k] || (bytes[k] = fetch('voice/' + k + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(e => { delete bytes[k]; throw e; }));
    // Decoded audio is ~10x bigger than the MP3, so only the last few clips stay decoded (phones have tight memory limits)
    const load = k => { if (cache[k]) return cache[k]; cache[k] = getBytes(k).then(b => new Promise((res, rej) => ctx.decodeAudioData(b.slice(0), res, rej))).catch(e => { delete cache[k]; throw e; }); order.push(k); while (order.length > 4) delete cache[order.shift()]; return cache[k]; };
    const duck = d => { if (window.zgDuck) window.zgDuck(d); };
    // Download only what is about to play: saves the visitor's mobile data and the site's hosting quota
    const warm = () => {};
    const prefetch = text => { if (!on || !text) return; index.then(() => { const k = key(clean(text)); if (idx.has(k)) getBytes(k).catch(() => {}); }); };
    const stopSrc = () => { if (src) { const s = src; src = null; try { s.stop(); } catch (e) {} } };
    let busy = false, pending = [];
    // For lines triggered by scrolling: never cut off a line that is playing; play only the latest one after it
    function sayNext(text, keepAll) { if (!on) return; if (busy) { if (keepAll) pending.push(text); else pending = [text]; return; } say(text); }
    function say(text, done) {
      const my = ++token; stopSrc(); busy = on; pending = [];
      const k = key(clean(text));
      const fallback = () => { if (done) setTimeout(done, 1600 + text.length * 48); };
      if (!on || !ensure()) { fallback(); return; }
      index.then(() => {
        if (my !== token) return;
        if (!idx.has(k)) { console.debug('[zg-narr] no recording for:', text); busy = false; duck(false); fallback(); return; }
        duck(true);
        load(k).then(buf => {
          if (my !== token || !on) return;
          const s = ctx.createBufferSource(); s.buffer = buf; s.connect(out); src = s;
          s.onended = () => { if (src !== s) return; src = null; busy = false; duck(false); if (done) setTimeout(done, 650); if (pending.length) { const t = pending.shift(), rest = pending; setTimeout(() => { if (!busy && on) { say(t); pending = rest; } }, 450); } };
          s.start();
        }).catch(() => { if (my !== token) return; busy = false; duck(false); fallback(); });
      });
    }
    return {
      say, sayNext, prefetch,
      stop() { token++; stopSrc(); busy = false; pending = []; duck(false); },
      set(v) { on = !!v && !!AC; if (on) { ensure(); warm(); } else { token++; stopSrc(); busy = false; pending = []; duck(false); } },
      volume(v) { vol = v; if (out) out.gain.value = Math.min(1.3, v * 1.35); },
      get on() { return on; }, available: !!AC, key
    };
  })();

  // ===== Scenario explorer =====
  (() => {
    const $ = id => document.getElementById(id);
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const N = window.zgNarrator;
    const S = [
      { id: 'offline', icon: '📵', t: 'No signal', place: 'Magaliesberg trail · 06:40', scene: 'trail', who: 'Thandi', feats: ['Offline SOS (testing)', 'Save a Life in 2 Minutes', 'Running mode'], beats: [
        { n: 'Thandi is on an early trail run. Out here, her phone has no signal at all.', p: ['📵', 'No signal', 'Running mode on', ''], fx: ['nosignal'] },
        { n: 'She twists her ankle on a steep path. She holds SOS for three seconds.', p: ['🚨', 'SOS held', 'No signal. Looking for nearby Zenith phones…', 'red'], fx: ['nosignal', 'sos', 'down'] },
        { n: 'A hiker two hundred metres back has Zenith Guard and mobile data. Her SOS quietly hops to his phone.', p: ['📡', 'Passed to a nearby phone', 'Hopping to someone with data', 'red'], fx: ['nosignal', 'down', 'helper', 'relay'] },
        { n: 'His phone passes it on. Seconds later, her circle sees her SOS and her last location.', p: ['✓', 'SOS delivered', 'Your circle has your location', 'green'], fx: ['down', 'helper', 'relay', 'delivered'] },
        { n: 'Offline SOS is still being tested. Switch on Save a Life in Two Minutes, so one day your phone can carry someone else\'s SOS.', p: ['🤝', 'Save a Life in 2 Minutes', 'Your phone can help others too', 'green'], fx: ['helper', 'delivered'] }
      ] },
      { id: 'known', icon: '🏠', t: 'Someone you know', place: 'At home · 22:30', scene: 'house', who: 'Zanele', feats: ['Distress pattern', 'Silent SOS', 'Private recordings'], beats: [
        { n: 'Not every threat is a stranger. Sometimes it\'s someone you know. Someone who checks your phone.', p: ['🔒', 'Home screen', 'Nothing to see here', ''], fx: ['other'] },
        { n: 'An argument turns frightening. He grabs her phone and orders her to cancel the alert she started.', p: ['⋮⋮⋮', 'Draw your pattern', '"Cancel it."', 'red'], fx: ['other', 'close', 'tension'] },
        { n: 'She draws her distress pattern. The screen says: alert cancelled. He sees nothing unusual.', p: ['✓', 'Alert cancelled', 'What he sees', 'green'], fx: ['other', 'close', 'secret'] },
        { n: 'Her sister gets a silent SOS with her live location, and knows not to call.', p: ['🤫', 'Silent SOS sent', 'To her sister · live location', 'red'], fx: ['other', 'secret', 'beam'] },
        { n: 'Audio is recorded and kept private, for her to share only when she is ready.', p: ['🎙', 'Recording saved', 'Private · only you can see it', 'green'], fx: ['rec'] },
        { n: 'If you are being hurt by someone close to you, you are not alone. The GBV Command Centre is free, any time, on 0800 428 428.', p: ['💚', 'You are not alone', 'GBV Command Centre · 0800 428 428 · *120*7867#', 'green'], fx: [] }
      ] },
      { id: 'stranger', icon: '🧳', t: 'New in town, knowing no one', place: 'Johannesburg CBD · 19:10', scene: 'city', who: 'Sipho', feats: ['Foot traffic', 'I feel unsafe', 'Community Guardians'], beats: [
        { n: 'Sipho has just moved to Joburg for work. His family is nine hundred kilometres away.', p: ['🗺', 'New city', 'Your circle: far away', ''], fx: [] },
        { n: 'It\'s getting dark, and the street ahead is quiet. Foot traffic shows a busier road one block over. He switches.', p: ['🟢', 'Busier street nearby', 'Live foot traffic', 'green'], fx: ['crowd'] },
        { n: 'Then someone starts following him. He taps: I think someone\'s following me.', p: ['👁', 'Feeling unsafe', 'Guardians alerted · police 300 m', 'red'], fx: ['crowd', 'follow'] },
        { n: 'His family is alerted from far away. Two verified Community Guardians nearby are alerted too.', p: ['🛡', '2 guardians nearby', 'On their way to you', 'green'], fx: ['follow', 'guardians'] },
        { n: 'Even in a city where he knows no one, Sipho isn\'t alone.', p: ['✓', 'You\'re not alone', 'Help is close', 'green'], fx: ['guardians', 'safe'] }
      ] },
      { id: 'ride', icon: '🚕', t: 'Taxi or e-hailing ride', place: 'N1, Pretoria · 23:15', scene: 'road', who: 'Naledi', feats: ['Safety timer', 'Route sharing', 'If you stop moving', 'Shake for SOS'], beats: [
        { n: 'Naledi books a ride home after a late shift. She starts a twenty-five minute safety timer.', p: ['⏱', 'Timer running', '25:00 · guardians watching', 'green'], fx: ['car'] },
        { n: 'The driver takes a turn that isn\'t on her route. Her guardian is watching the same map.', p: ['🗺', 'Off your usual route', 'Lerato can see it too', ''], fx: ['car', 'detour'] },
        { n: 'The car stops on a dark road. She\'s been still too long, so Zenith asks if she\'s okay.', p: ['⏰', 'Are you okay?', 'We\'ll alert your circle if you don\'t answer', 'red'], fx: ['car', 'stopped'] },
        { n: 'She doesn\'t feel safe to answer. When no reply comes, her circle is alerted with her live location.', p: ['🚨', 'Circle alerted', 'Live location shared', 'red'], fx: ['car', 'stopped', 'sos'] },
        { n: 'Phone in her lap? One hard shake does the same thing. No unlocking needed.', p: ['📳', 'Shake for SOS', 'Works from your pocket', 'red'], fx: ['car', 'shake'] }
      ] },
      { id: 'campus', icon: '🎓', t: 'Late on campus', place: 'Hatfield campus · 01:20', scene: 'campus', who: 'Ayesha', feats: ['Plan a route', 'Saved trips', 'If you stop moving'], beats: [
        { n: 'The library closes at one. Res is a twelve-minute walk away.', p: ['🏛', 'Library closing', '01:00', ''], fx: [] },
        { n: 'Ayesha plans her route, adds a stop at the twenty-four hour shop, and saves it for every late night after this.', p: ['📍', 'Route saved', '12 min · 1 stop', 'green'], fx: ['route'] },
        { n: 'Her roommate follows her dot the whole way. If she stops for too long, Zenith checks on her.', p: ['👀', 'Roommate following', 'You\'re being watched over', 'green'], fx: ['route', 'walk'] },
        { n: 'Tonight, nothing happens. She taps I\'m home. That\'s the point. Most nights, Zenith Guard is just quiet company.', p: ['🏠', 'Arrived safely', 'Your roommate has been told', 'green'], fx: ['safe'] }
      ] },
      { id: 'night', icon: '🎶', t: 'A night out', place: 'Sandton · 00:40', scene: 'club', who: 'Lindiwe', feats: ['Fake Call', 'Safety timer'], beats: [
        { n: 'The music is loud, her friends have left, and someone won\'t stop pushing.', p: ['🎶', 'Out with friends', '', ''], fx: ['other', 'close'] },
        { n: 'She triggers a fake call from Mom. Sorry, I have to take this. And she walks out.', p: ['📞', 'Mom calling…', 'Your way out', 'green'], fx: ['ring'] },
        { n: 'Outside, she starts a twenty-minute timer for the ride home.', p: ['⏱', 'Timer running', '20:00 · guardians watching', 'green'], fx: ['car'] },
        { n: 'Timer ends. She checks in. Her friends never even had to worry.', p: ['✓', 'Glad you\'re safe', 'Nobody was disturbed', 'green'], fx: ['safe'] }
      ] },
      { id: 'parking', icon: '🅿️', t: 'Mall parking lot', place: 'Menlyn · level P2 · 20:05', scene: 'parking', who: 'Kgomotso', feats: ['Shake for SOS', 'Recordings', 'Live location'], beats: [
        { n: 'Arms full of shopping bags, keys in her hand. A car rolls slowly behind her.', p: ['🛍', 'Hands full', '', ''], fx: ['car', 'tension'] },
        { n: 'No hand free to unlock her phone. One hard shake.', p: ['📳', 'Shake detected', '', 'red'], fx: ['car', 'shake'] },
        { n: 'SOS sent. Recording started. Her circle can see exactly where she is.', p: ['🚨', 'SOS sent', 'Live location · recording', 'red'], fx: ['car', 'sos', 'rec'] },
        { n: 'Community Guardians nearby are alerted too. The car drives off.', p: ['🛡', 'Help on the way', 'Guardians alerted', 'green'], fx: ['guardians', 'safe'] }
      ] },
      { id: 'run', icon: '🏃🏾‍♀️', t: 'Morning run', place: 'Durban beachfront · 05:30', scene: 'beach', who: 'Palesa', feats: ['Running mode', 'Unusual motion', 'Community Guardians'], beats: [
        { n: 'Running mode is on, so her pace is never mistaken for trouble.', p: ['🏃🏾‍♀️', 'Running mode on', '9.8 km/h', 'green'], fx: ['walk'] },
        { n: 'Someone shoves her off the path and grabs for her phone.', p: ['⚠️', '…', '', 'red'], fx: ['other', 'close', 'tension', 'down'] },
        { n: 'Zenith notices signs of a struggle and raises an SOS for her, automatically.', p: ['🚨', 'SOS raised for you', 'Signs of a struggle', 'red'], fx: ['other', 'sos', 'down'] },
        { n: 'Her circle sees her live location, and a Community Guardian out on his own run gets the alert.', p: ['🛡', 'Guardian nearby', '400 m away', 'green'], fx: ['guardians', 'safe'] }
      ] }
    ];

    // ---------- scene art ----------
    const person = (cls, stroke, extra = '') => `<g class="sp-person ${cls}"><path d="M-6 0 L-3 -46 M6 0 L3 -46" stroke="#0b0f0c" stroke-width="8" stroke-linecap="round"/><path d="M-12 -92 Q0 -99 12 -92 L13 -44 L-13 -44 Z" fill="#0b0f0c" stroke="${stroke}" stroke-width="2"/><circle cy="-105" r="11" fill="#0b0f0c" stroke="${stroke}" stroke-width="2"/>${extra}</g>`;
    const SKY = { trail: ['#1a2a3a', '#d98e5a'], house: ['#0b0f12', '#1a1410'], city: ['#0a1018', '#1d2433'], road: ['#05080c', '#141b22'], campus: ['#070b10', '#141d18'], club: ['#12061a', '#2a0b2e'], parking: ['#0b0d0f', '#1b1f22'], beach: ['#2a3a5c', '#e8a06a'] };
    function art(type) {
      let p = '';
      const bld = (seed, h0, h1, col) => { let s = seed, x = 0, o = ''; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; while (x < 800) { const w = 50 + r() * 80, h = h0 + r() * (h1 - h0); o += `<rect x="${x}" y="${330 - h}" width="${w}" height="${h}" fill="${col}"/>`; for (let wy = 340 - h; wy < 320; wy += 18) for (let wx = x + 8; wx < x + w - 10; wx += 14) if (r() > .72) o += `<rect x="${wx}" y="${wy}" width="6" height="8" fill="#f3c969" opacity=".5"/>`; x += w + 4; } return o; };
      if (type === 'trail') p = `<path d="M0 250 L120 150 L240 230 L380 110 L520 220 L650 140 L800 230 V450 H0Z" fill="#203026"/><path d="M0 300 L160 230 L330 290 L470 220 L640 280 L800 240 V450 H0Z" fill="#16221a"/><circle cx="640" cy="120" r="34" fill="#f3c969" opacity=".55"/>`;
      if (type === 'house') p = `<rect x="0" y="0" width="800" height="450" fill="#15100d"/><rect x="80" y="70" width="170" height="130" fill="#1e2a36" stroke="#2a2119" stroke-width="8"/><rect x="520" y="140" width="200" height="190" fill="#211812"/><rect x="560" y="110" width="20" height="40" fill="#f3c969" opacity=".5"/><circle cx="570" cy="105" r="30" fill="#f3c969" opacity=".08"/>`;
      if (type === 'city' || type === 'campus') p = bld(type === 'city' ? 3 : 9, type === 'city' ? 120 : 60, type === 'city' ? 280 : 160, '#0a120d');
      if (type === 'campus') p += `<rect x="300" y="170" width="220" height="160" fill="#0e1712"/><path d="M290 170 L410 120 L530 170Z" fill="#0e1712"/><g fill="#9FE0B5" opacity=".5"><rect x="330" y="200" width="20" height="30"/><rect x="400" y="200" width="20" height="30"/><rect x="470" y="200" width="20" height="30"/></g>`;
      if (type === 'road') p = `<rect y="0" width="800" height="330" fill="url(#skyG)"/><g opacity=".6">${bld(4, 40, 110, '#0a0f0c')}</g>`;
      if (type === 'club') p = bld(12, 90, 220, '#140a17') + `<text x="400" y="160" text-anchor="middle" font-family="Sora,sans-serif" font-weight="800" font-size="44" fill="#ff5fd1" opacity=".8" style="filter:drop-shadow(0 0 10px #ff5fd1)">CLUB</text><g class="sp-lights"><circle cx="150" cy="80" r="60" fill="#7a5cff" opacity=".18"/><circle cx="640" cy="60" r="70" fill="#ff5fd1" opacity=".15"/></g>`;
      if (type === 'parking') p = `<rect width="800" height="330" fill="#121518"/><g fill="#1c2125">${[0, 1, 2, 3, 4].map(i => `<rect x="${i * 180 + 40}" y="0" width="26" height="330"/>`).join('')}</g><g fill="#f3e9a8" opacity=".5">${[0, 1, 2, 3].map(i => `<rect x="${i * 200 + 80}" y="20" width="80" height="6"/>`).join('')}</g><text x="700" y="80" font-family="Sora,sans-serif" font-weight="800" font-size="40" fill="#3a4a55">P2</text>`;
      if (type === 'beach') p = `<rect y="200" width="800" height="130" fill="#20466a"/><path d="M0 230 Q100 220 200 230 T400 230 T600 230 T800 230" stroke="#9fd0ff" stroke-width="2" fill="none" opacity=".4"/><circle cx="620" cy="190" r="40" fill="#ffcf8a" opacity=".75"/>`;
      const ground = { trail: '#2a2418', house: '#1c140f', beach: '#c8a878', parking: '#24292d' }[type] || '#18201b';
      return `<defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY[type][0]}"/><stop offset="1" stop-color="${SKY[type][1]}"/></linearGradient></defs><rect width="800" height="450" fill="url(#skyG)"/>${p}<rect y="330" width="800" height="120" fill="${ground}"/>`;
    }
    const CAR = `<g class="sp-car"><path d="M-70 -10 L-60 -40 Q-50 -55 -20 -55 L30 -55 Q55 -55 65 -35 L80 -10 Z" fill="#0d1210" stroke="#3a4741" stroke-width="2"/><rect x="-80" y="-12" width="165" height="22" rx="8" fill="#0d1210" stroke="#3a4741" stroke-width="2"/><circle cx="-45" cy="12" r="13" fill="#050706" stroke="#3a4741" stroke-width="3"/><circle cx="50" cy="12" r="13" fill="#050706" stroke="#3a4741" stroke-width="3"/><circle cx="82" cy="-4" r="5" fill="#ffe2a8"/><path d="M85 -4 L220 -30 L220 22 Z" fill="#ffe2a8" opacity=".12"/></g>`;
    function build(sc) {
      return `<svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art(sc.scene)}
        <g class="sp-fx-crowd">${[90, 150, 640, 700, 740].map((x, i) => `<g transform="translate(${x} 370) scale(.8)" opacity=".55">${person('c', 'rgba(159,224,181,.3)')}</g>`).join('')}</g>
        <g class="sp-carwrap" transform="translate(420 380)">${CAR}</g>
        <g class="sp-other-wrap" transform="translate(250 380)">${person('other', 'rgba(240,96,96,.6)')}</g>
        <g class="sp-hero-wrap" transform="translate(400 380)">${person('hero', 'rgba(111,191,136,.9)')}<circle class="sp-sosring" r="30" cy="-60" fill="none" stroke="#F06060" stroke-width="3"/></g>
        <g class="sp-helper-wrap" transform="translate(680 380)">${person('helper', 'rgba(120,180,255,.8)')}<text class="sp-data" y="-130" text-anchor="middle" font-size="22">📶</text></g>
        <g class="sp-gwrap">${[600, 690].map(x => `<g transform="translate(${x} 380)">${person('g', '#4CC17A')}<circle r="50" cy="-50" fill="#4CC17A" opacity=".1"/></g>`).join('')}</g>
        <path class="sp-relay" d="M400 300 Q540 200 680 300" fill="none" stroke="#F06060" stroke-width="3" stroke-dasharray="6 8"/>
        <circle class="sp-relaydot" r="7" fill="#F06060"><animateMotion dur="1.6s" repeatCount="indefinite" path="M400 300 Q540 200 680 300"/></circle>
        <path class="sp-routeline" d="M120 410 H330 V360 H700" fill="none" stroke="#4FC3F7" stroke-width="5" stroke-dasharray="10 8"/>
        <text class="sp-nosig" x="400" y="200" text-anchor="middle" font-size="40">📵</text>
      </svg>`;
    }

    // ---------- UI ----------
    const list = $('scList'), stage = $('scStage'), phoneScr = $('scPhone'), cap = $('scCap'), dots = $('scDots'), feats = $('scFeats'), title = $('scTitle'), place = $('scPlace');
    let si = 0, bi = 0, playing = false, timer = null, token = 0;
    S.forEach((s, i) => { const b = document.createElement('button'); b.className = 'sc-card'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false'); b.innerHTML = `<span class="sc-ic">${s.icon}</span><span><b>${s.t}</b><small>${s.place}</small></span>`; b.onclick = () => { load(i); play(); }; list.appendChild(b); });
    function load(i) {
      token++; clearTimeout(timer); N.stop(); si = i; bi = 0; const s = S[i];
      [...list.children].forEach((c, k) => { c.classList.toggle('on', k === i); c.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
      stage.innerHTML = build(s); title.textContent = s.t; place.textContent = s.place.toUpperCase();
      feats.innerHTML = s.feats.map(f => `<span>${f}</span>`).join('');
      dots.innerHTML = s.beats.map((_, k) => `<i data-k="${k}"></i>`).join('');
      [...dots.children].forEach(d => d.onclick = () => { bi = +d.dataset.k; show(); if (playing) next(); });
      show();
    }
    function show() {
      const s = S[si], b = s.beats[bi];
      stage.className = 'sc-stage ' + b.fx.map(f => 'fx-' + f).join(' ');
      cap.innerHTML = `<b>${s.who}</b> · ${b.n}`;
      phoneScr.className = 'sc-scr ' + (b.p[3] || '');
      phoneScr.innerHTML = `<div class="sc-ic2">${b.p[0]}</div><b>${b.p[1]}</b><small>${b.p[2]}</small>`;
      [...dots.children].forEach((d, k) => d.classList.toggle('on', k <= bi));
      $('scPlay').textContent = playing ? '❚❚ Pause' : '▶ Play';
      const fx = window.zgFx; if (fx && playing) { if (b.fx.includes('sos') || b.fx.includes('secret')) fx.alarm(); else if (b.fx.includes('ring')) fx.ring(); else fx.blip(); }
    }
    function next() {
      const my = ++token; clearTimeout(timer);
      const s = S[si], b = s.beats[bi];
      if (s.beats[bi + 1] && N.prefetch) N.prefetch(s.beats[bi + 1].n);
      N.say(b.n, () => { if (my !== token || !playing) return; if (bi < s.beats.length - 1) { bi++; show(); next(); } else { playing = false; show(); $('scPlay').textContent = '↺ Replay'; } });
    }
    function play() { playing = true; show(); next(); }
    $('scPlay').onclick = () => { if (playing) { playing = false; token++; N.stop(); show(); } else { if (bi >= S[si].beats.length - 1) bi = 0; play(); } };
    $('scPrev').onclick = () => { if (bi > 0) { bi--; show(); if (playing) next(); } };
    $('scNext').onclick = () => { if (bi < S[si].beats.length - 1) { bi++; show(); if (playing) next(); } };
    load(0);
    // pause when scrolled away
    new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting && playing) { playing = false; token++; N.stop(); show(); } }), { threshold: .2 }).observe($('scenarios'));
  })();

  // credits backdrop
  (() => { const sky = document.getElementById('crSky'); let x = 0, seed = 11, h = ''; const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280; while (x < 1440) { const bw = 40 + r() * 90, bh = 40 + r() * 180; h += `<rect x="${x}" y="${300 - bh}" width="${bw}" height="${bh}" fill="#06100a"/>`; for (let wy = 300 - bh + 12; wy < 290; wy += 16) for (let wx = x + 8; wx < x + bw - 10; wx += 14) if (r() > .78) h += `<rect class="win" x="${wx}" y="${wy}" width="6" height="8" fill="#f3c969" opacity=".55" style="animation-delay:${(r() * 4).toFixed(2)}s"/>`; x += bw + 3; } sky.innerHTML = h;
    const bk = document.getElementById('crBokeh'); for (let i = 0; i < 22; i++) { const d = document.createElement('i'); const s = 10 + Math.random() * 40; d.style.cssText = `width:${s}px;height:${s}px;left:${Math.random() * 100}%;top:${100 + Math.random() * 20}%;background:${['#1DB954', '#f3c969', '#6FBF88', '#7fb2ff'][i % 4]};animation-duration:${18 + Math.random() * 22}s;animation-delay:${-Math.random() * 30}s`; bk.appendChild(d); } })();

  // ===== Pause off-screen animations (saves battery and memory on phones) =====
  (() => {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('zg-off', !e.isIntersecting)), { rootMargin: '200px 0px' });
    document.querySelectorAll('body > section, body > header, body > footer, body > div.marquee').forEach(el => io.observe(el));
  })();
