(() => {
  'use strict';

  const PICKS_KEY = 'bowlPicks-2026';
  const ABSENCE_TYPES = new Set(['opt-out', 'portal', 'injury', 'suspension']);
  const TYPE_LABEL = { 'opt-out': 'Opt-out', portal: 'Portal', injury: 'Injury', suspension: 'Suspension', coaching: 'Coaching', motivation: 'Motivation', returning: 'Returning' };
  const STATUS_LABEL = { confirmed: 'Confirmed', reported: 'Reported', tracker: 'Tracker only' };

  let DATA = null, FACTORS = {}, METRICS = {}, POOL = {};
  let filter = 'all', query = '';
  const openCards = new Set();
  const activeTab = {};
  let picks = loadPicks();

  // ---------- utils ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DASH = '—';
  // Picks: { gameId: { side: teamId, total: 'over' | 'under' } }. Older saves stored just a teamId string.
  function loadPicks() {
    try {
      const raw = JSON.parse(localStorage.getItem(PICKS_KEY)) || {};
      for (const k in raw) if (typeof raw[k] === 'string') raw[k] = { side: raw[k] };
      return raw;
    } catch { return {}; }
  }
  function savePicks() { try { localStorage.setItem(PICKS_KEY, JSON.stringify(picks)); } catch { /* private mode etc. */ } }
  function ordinal(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  const fmtDay = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  const fmtTime = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const fmtStamp = (iso) => new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const fmtDate = (iso) => new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const fmtMD = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' });
  const dayKey = (iso) => new Date(iso).toLocaleDateString('en-CA');
  const signed = (n, d = 1) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(d);

  // Pick a team color that is visible on white: primary, else alternate, else neutral.
  function teamColor(t) {
    if (!t || t.tbd) return '#9a9da3';
    const lum = (hex) => {
      if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return 1;
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    if (lum(t.color) < 0.8) return t.color;
    if (lum(t.altColor) < 0.8) return t.altColor;
    return '#555a62';
  }

  // ---------- pool line helpers ----------
  // Returns the pool line with orientation helpers, or null if the pool hasn't posted one.
  function poolLine(g) {
    const p = POOL[g.id];
    if (!p || !p.fav || p.spread == null) return p ? { ...p, ready: false } : null;
    return { ...p, ready: true, lineFor: (tid) => (tid === p.fav ? -p.spread : +p.spread) };
  }
  const fmtLine = (n) => (n === 0 ? 'PK' : (n > 0 ? '+' : '−') + Math.abs(n));
  // Grade a finished game against the pool line.
  function grade(g, pl) {
    if (!g.status.completed || !pl?.ready) return null;
    const [A, B] = g.teams;
    if (A.score == null || B.score == null) return null;
    const fav = g.teams.find((t) => t.id === pl.fav), dog = g.teams.find((t) => t.id !== pl.fav);
    const m = fav.score - dog.score;
    const coverId = m > pl.spread ? fav.id : m < pl.spread ? dog.id : 'push';
    const tot = A.score + B.score;
    const total = pl.total == null ? null : tot > pl.total ? 'over' : tot < pl.total ? 'under' : 'push';
    return { coverId, total };
  }
  // Market (ESPN/DraftKings) and FPI, both expressed as the POOL favorite's expected margin.
  function marketMargin(g, pl) {
    const o = g.odds;
    if (!o || o.spread == null || !o.favoriteId || !pl?.ready) return null;
    return o.favoriteId === pl.fav ? Math.abs(o.spread) : -Math.abs(o.spread);
  }
  function fpiMargin(g, pl) {
    const v = g.fpi?.[pl?.fav]?.predMargin;
    return v == null ? null : v;
  }
  // Short phrase: which side a number leans vs the pool line.
  function lean(g, pl, margin) {
    if (margin == null) return '';
    const d = margin - pl.spread;
    if (Math.abs(d) < 0.5) return 'same as pool';
    const fav = g.teams.find((t) => t.id === pl.fav), dog = g.teams.find((t) => t.id !== pl.fav);
    return `${Math.abs(d).toFixed(1)} toward ${(d > 0 ? fav : dog).short}`;
  }

  // Line history from ESPN, as the pool favorite's expected margin (open and now).
  function lineMove(g, pl) {
    const h = g.lineHistory;
    if (!h || !pl?.ready || !h.homeId) return null;
    const conv = (home) => (home == null ? null : h.homeId === pl.fav ? -home : home);
    return { open: conv(h.openHome), now: conv(h.curHome), openTotal: h.openTotal, nowTotal: h.curTotal };
  }
  // "TEAM −3.5" for a margin expressed in pool-fav terms
  function marginLine(g, pl, m) {
    if (m == null) return DASH;
    const fav = g.teams.find((t) => t.id === pl.fav), dog = g.teams.find((t) => t.id !== pl.fav);
    if (Math.abs(m) < 0.25) return 'PK';
    return m > 0 ? `${fav.abbr} −${Math.abs(m)}` : `${dog.abbr} −${Math.abs(m)}`;
  }
  // Weather summary; warn = conditions that tend to suppress scoring.
  function wx(g) {
    const w = g.weather;
    if (!w) return null;
    if (w.indoor) return { text: 'Indoors', warn: false };
    const n = w.nws;
    if (n) {
      const bits = [`${n.temp}°`, n.windMph != null ? `wind ${n.wind}${n.dir ? ' ' + n.dir : ''}` : null, n.precip ? `${n.precip}% precip` : null, n.text].filter(Boolean);
      return { text: bits.join(' · '), warn: (n.windMph ?? 0) >= 15 || (n.precip ?? 0) >= 50 || n.temp <= 32, src: 'NWS forecast at kickoff', asOf: n.asOf };
    }
    if (w.espn?.text) return { text: `${w.espn.temp != null ? w.espn.temp + '° · ' : ''}${w.espn.text}`, warn: false, src: 'ESPN (no wind data; NWS forecast appears within ~6 days)' };
    return { text: 'Forecast within ~6 days of kickoff', warn: false, pending: true };
  }
  // Edges vs the pool line: positive spread edge = value on the pool favorite; positive total edge = Over.
  function edges(g) {
    const pl = poolLine(g);
    if (!pl?.ready || g.teams.some((t) => t.tbd)) return null;
    const mm = marketMargin(g, pl), fm = fpiMargin(g, pl);
    const fav = g.teams.find((t) => t.id === pl.fav), dog = g.teams.find((t) => t.id !== pl.fav);
    const sE = mm == null ? null : mm - pl.spread;
    const fE = fm == null ? null : fm - pl.spread;
    const tE = g.odds?.overUnder == null || pl.total == null ? null : g.odds.overUnder - pl.total;
    const side = (e) => (e == null || Math.abs(e) < 0.5 ? null : e > 0 ? fav : dog);
    return { pl, fav, dog, mm, fm, sE, fE, tE, mSide: side(sE), fSide: side(fE), tSide: tE == null || Math.abs(tE) < 0.5 ? null : tE > 0 ? 'over' : 'under' };
  }
  function teamAbsences(gid, tid) {
    const items = FACTORS[gid]?.teams?.[tid]?.items || [];
    return items.filter((i) => (ABSENCE_TYPES.has(i.type) || i.type === 'coaching') && i.impact === 'High').length;
  }

  // ---------- data ----------
  async function load() {
    try {
      const [b, f, p] = await Promise.all([
        fetch('data/bowls.json', { cache: 'no-cache' }).then((r) => r.json()),
        fetch('data/factors.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
        fetch('data/pool.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
      ]);
      DATA = b;
      FACTORS = f.games || {};
      POOL = Object.fromEntries((p.games || []).map((x) => [x.id, x]));
      METRICS = Object.fromEntries(b.metrics.map((m) => [m.key, m]));
    } catch (e) {
      document.getElementById('games').innerHTML = '<p class="empty">Could not load data/bowls.json. Run <code>npm run refresh</code>, and open the page through a web server (not file://).</p>';
      document.getElementById('updated').textContent = '';
      return;
    }
    // Only show the pool's games when a pool file exists.
    if (Object.keys(POOL).length) DATA.games = DATA.games.filter((g) => POOL[g.id]);
    const researched = Object.values(FACTORS).map((g) => g.last_researched).filter(Boolean).sort().pop();
    document.getElementById('updated').textContent =
      `Data updated ${fmtStamp(DATA.updated)}` + (researched ? ` · Key factors last researched ${fmtStamp(researched)}` : '');
    render();
  }

  function absenceCount(gid) {
    const g = FACTORS[gid];
    if (!g) return null;
    return Object.values(g.teams || {}).flatMap((t) => t.items || []).filter((i) => ABSENCE_TYPES.has(i.type) && (i.impact === 'High' || i.impact === 'Med')).length;
  }

  function visibleGames() {
    const q = query.trim().toLowerCase();
    return DATA.games.filter((g) => {
      if (filter === 'upcoming' && g.status.state === 'post') return false;
      if (filter === 'cfp' && !g.cfp) return false;
      if (!q) return true;
      const hay = [g.name, POOL[g.id]?.label, ...g.teams.flatMap((t) => [t.name, t.short, t.abbr])].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  // ---------- render ----------
  function render() {
    const el = document.getElementById('games');
    if (filter === 'edge') { el.innerHTML = edgeBoardHTML(); updatePickCount(); return; }
    const list = visibleGames();
    if (!list.length) { el.innerHTML = '<p class="empty">No games match.</p>'; updatePickCount(); return; }
    let html = '', lastDay = '';
    for (const g of list) {
      const dk = dayKey(g.date);
      if (dk !== lastDay) { html += `<h2 class="day">${esc(fmtDay(g.date))}</h2>`; lastDay = dk; }
      html += cardHTML(g);
    }
    el.innerHTML = html;
    updatePickCount();
  }

  function cardHTML(g) {
    const [A, B] = g.teams;
    const open = openCards.has(g.id);
    const pl = poolLine(g);
    const n = absenceCount(g.id);
    const badge = n === null ? '' : `<span class="badge${n ? '' : ' zero'}">${n} key absence${n === 1 ? '' : 's'}</span>`;
    const metaBits = [
      g.status.state === 'post' ? 'Final' : g.status.state === 'in' ? esc(g.status.detail || 'In progress') : esc(fmtTime(g.date)),
      g.tv && esc(g.tv),
      g.city && esc(g.city),
    ].filter(Boolean).join(' · ');
    const w = g.status.state === 'pre' ? wx(g) : null;
    const wxLine = w && !w.pending ? `<p class="wx${w.warn ? ' warn' : ''}">${w.warn ? '⚠ ' : ''}${esc(w.text)}</p>` : '';
    return `
    <article class="card${open ? ' open' : ''}" data-id="${g.id}" style="--ca:${teamColor(A)};--cb:${teamColor(B)}">
      <div class="card-head">
        <div class="bowl">
          <h3 class="bowl-name">${pl ? `<span class="num">${pl.n}</span>` : ''}${g.cfp ? '<span class="cfp-tag">CFP</span>' : ''}${esc(g.name)}</h3>
          ${badge}
        </div>
        <p class="meta">${metaBits}</p>${wxLine}
        ${teamRow(g, A, pl)}${teamRow(g, B, pl)}
        ${totalRow(g, pl)}
      </div>
      <button class="expand" data-act="toggle" aria-expanded="${open}">${open ? 'Hide' : 'Matchup'} breakdown <span class="chev">▾</span></button>
      ${open ? detailHTML(g) : ''}
    </article>`;
  }

  function teamRow(g, t, pl) {
    if (t.tbd) {
      return `<div class="team-row"><span class="swatch"></span><div><div class="tname">TBD</div><div class="tsub">Awaiting earlier round</div></div><span class="line"></span><button class="pick" disabled>Pick</button></div>`;
    }
    const sub = [t.record, t.confRecord && `${t.confRecord} conf`, !g.neutral && t.homeAway === 'home' && 'home game'].filter(Boolean).join(' · ') || DASH;
    let line;
    if (g.status.state !== 'pre' && t.score != null) line = `<span class="line score${t.winner ? ' won' : ''}">${t.score}</span>`;
    else if (pl?.ready) line = `<span class="line${t.id === pl.fav ? '' : ' dog'}">${fmtLine(pl.lineFor(t.id))}</span>`;
    else line = '<span class="line"></span>';
    const pick = picks[g.id] || {};
    const picked = pick.side === t.id;
    const gr = grade(g, pl);
    let mark = '';
    if (picked && gr) mark = gr.coverId === 'push' ? '<span class="result-mark">push</span>' : gr.coverId === t.id ? '<span class="result-mark right">✓ covered</span>' : '<span class="result-mark wrong">✗</span>';
    const c = teamColor(t);
    const label = pl?.ready ? `${picked ? '✓ ' : ''}${esc(t.abbr)} ${fmtLine(pl.lineFor(t.id))}` : picked ? 'Picked' : 'Pick';
    return `
      <div class="team-row">
        <span class="swatch" style="background:${c}"></span>
        <div><div class="tname">${t.rank ? `<span class="rk">#${t.rank}</span>` : ''}${esc(t.short || t.name)}${mark}</div><div class="tsub">${esc(sub)}</div></div>
        ${line}
        <button class="pick${picked ? ' on' : ''}" data-act="pick" data-team="${t.id}" aria-pressed="${picked}" ${pl && !pl.ready ? 'disabled' : ''} style="${picked ? `background:${c}` : ''}">${label}</button>
      </div>`;
  }

  function totalRow(g, pl) {
    if (!pl) return '';
    if (!pl.ready) return '<div class="total-row"><span class="tl">Pool line not posted yet</span></div>';
    const pick = picks[g.id] || {};
    const gr = grade(g, pl);
    const btn = (side, label) => {
      const on = pick.total === side;
      let mark = '';
      if (on && gr?.total) mark = gr.total === 'push' ? ' (push)' : gr.total === side ? ' ✓' : ' ✗';
      return `<button class="ou${on ? ' on' : ''}" data-act="ou" data-ou="${side}" aria-pressed="${on}">${label}${mark}</button>`;
    };
    const fav = g.teams.find((t) => t.id === pl.fav);
    const mm = marketMargin(g, pl), fm = fpiMargin(g, pl);
    const bits = [];
    if (mm != null) {
      const moved = Math.abs(mm - pl.spread) >= 0.5 || (g.odds.overUnder != null && g.odds.overUnder !== pl.total);
      bits.push(`<span class="${moved ? 'moved' : ''}">Market ${esc(g.odds.details)}${g.odds.overUnder != null ? ` · ${g.odds.overUnder}` : ''}</span>`);
    }
    const mv = lineMove(g, pl);
    if (mv && mv.open != null && mv.now != null && Math.abs(mv.now - mv.open) >= 1 && !g.status.completed) bits.push(`opened ${esc(marginLine(g, pl, mv.open))}`);
    if (fm != null && !g.status.completed) bits.push(`FPI ${esc(fm >= 0 ? fav.abbr : g.teams.find((t) => t.id !== pl.fav).abbr)} by ${Math.abs(fm).toFixed(1)}`);
    const espn = bits.length ? `<div class="espn-now">${bits.join(' · ')}</div>` : '';
    return `<div class="total-row"><span class="tl">Total ${pl.total}</span>${btn('over', 'Over')}${btn('under', 'Under')}</div>${espn}`;
  }

  // ---------- detail ----------
  const TABS = [['overview', 'Overview'], ['lines', 'Spread & total'], ['common', 'Common opp.'], ['offense', 'Offense'], ['defense', 'Defense'], ['factors', 'Key factors']];

  function detailHTML(g) {
    const tab = activeTab[g.id] || 'overview';
    const [A, B] = g.teams;
    let body;
    if (A.tbd || B.tbd) {
      body = tab === 'factors' ? factorsHTML(g) : '<p class="note">Matchup details appear once both teams are set. Re-run the data refresh after the earlier round.</p>';
    } else {
      body = { overview: overviewHTML, lines: linesHTML, common: commonHTML, offense: (x) => statsHTML(x, 'offense'), defense: (x) => statsHTML(x, 'defense'), factors: factorsHTML }[tab](g);
    }
    return `<div class="detail">
      <div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button role="tab" data-act="tab" data-tab="${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}">${l}</button>`).join('')}</div>
      <div class="pane">${body}</div>
    </div>`;
  }

  function cmpHead(A, B) {
    return `<div class="cmp-head"><span><i style="background:${teamColor(A)}"></i>${esc(A.abbr)}</span><span></span><span class="b">${esc(B.abbr)}<i style="background:${teamColor(B)}"></i></span></div>`;
  }

  // One comparison row. better: 'high' | 'low' | null. va/vb numeric (for comparison), da/db display, ra/rb rank text.
  function cmpRow(label, va, vb, da, db, better, ra = '', rb = '', sub = '') {
    let wa = false, wb = false;
    if (better && va != null && vb != null && va !== vb) {
      const aBetter = better === 'high' ? va > vb : va < vb;
      wa = aBetter; wb = !aBetter;
    }
    const cell = (side, d, r, w) => `<div class="v ${side}${w ? ' win' : ''}"><strong>${d}</strong>${r ? `<span class="r">${r}</span>` : ''}</div>`;
    return `<div class="cmp-row">${cell('a', da, ra, wa)}<div class="lbl">${label}${sub ? `<small>${sub}</small>` : ''}</div>${cell('b', db, rb, wb)}</div>`;
  }

  function fmtMetric(key, v) {
    if (v == null) return DASH;
    const m = METRICS[key];
    if (key === 'topSec') { const s = Math.round(v); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
    let out = Number(v).toFixed(m.decimals ?? 1);
    if (key === 'toMargin' && v > 0) out = '+' + out;
    if (['thirdPct', 'thirdAllowed', 'rzPct'].includes(key)) out += '%';
    return out;
  }
  function rankText(s) {
    if (!s || s.rank == null) return '';
    return `${s.tied ? 'T-' : ''}${ordinal(s.rank)} of ${s.of}`;
  }
  function metricRow(A, B, key) {
    const m = METRICS[key], sa = A.stats[key], sb = B.stats[key];
    const sub = key === 'rzPct' && sa.value == null && sb.value == null ? 'not provided by ESPN' : m.note === 'calculated' ? 'calculated' : '';
    return cmpRow(esc(m.label), sa.value, sb.value, fmtMetric(key, sa.value), fmtMetric(key, sb.value), m.better, rankText(sa), rankText(sb), sub);
  }

  function formHTML(t, side) {
    if (!t.last4?.length) return `<div class="form ${side}">${DASH}</div>`;
    return `<div class="form ${side}">${t.last4.slice().reverse().map((g) =>
      `<span class="chip"><b class="${g.result}">${g.result}</b>${g.us}-${g.them} ${g.homeAway === 'away' ? '@' : g.homeAway === 'neutral' ? 'vs' : 'v'} ${esc(g.oppAbbr || g.oppName)}</span>`).join('')}</div>`;
  }

  function leaderCell(t, cat) {
    const L = t.leaders.find((l) => l.category === cat);
    if (!L || !L.name) return DASH;
    return `<div class="ldr"><span class="nm">${esc(L.name)}${L.pos ? ` <span class="ln">${esc(L.pos)}</span>` : ''}</span><span class="ln">${esc(L.value ?? '')}${cat === 'Sacks' ? ' sacks' : cat === 'Tackles' ? ' tackles' : cat === 'INT' ? ' INT' : ''}</span></div>`;
  }

  function overviewHTML(g) {
    const [A, B] = g.teams;
    const rk = (n) => (n ? `#${n}` : DASH);
    const ord = (n) => (n ? ordinal(n) : DASH);
    let h = cmpHead(A, B);
    h += cmpRow('Record', null, null, esc(A.record || DASH), esc(B.record || DASH), null, '', '', '');
    h += cmpRow('Conference', null, null, esc(A.confRecord || DASH), esc(B.confRecord || DASH), null, esc(A.standing || ''), esc(B.standing || ''));
    h += cmpRow('CFP ranking', A.rank, B.rank, rk(A.rank), rk(B.rank), 'low');
    const ea = A.resume?.eff, eb = B.resume?.eff;
    const effRow = (label, k, sub) => cmpRow(label, ea?.[k], eb?.[k], ea?.[k] == null ? DASH : ea[k].toFixed(1), eb?.[k] == null ? DASH : eb[k].toFixed(1), 'high', ea?.[k + 'Rank'] ? `${ordinal(ea[k + 'Rank'])} of ${DATA.fbsTeamCount}` : '', eb?.[k + 'Rank'] ? `${ordinal(eb[k + 'Rank'])} of ${DATA.fbsTeamCount}` : '', sub);
    h += effRow('Adjusted efficiency', 'net', 'ESPN, 0–100, schedule-adjusted');
    h += cmpRow('ESPN FPI', A.resume?.fpiRank, B.resume?.fpiRank, ord(A.resume?.fpiRank), ord(B.resume?.fpiRank), 'low', '', '', 'team strength rank');
    h += cmpRow('Strength of record', A.resume?.sorRank, B.resume?.sorRank, ord(A.resume?.sorRank), ord(B.resume?.sorRank), 'low', '', '', 'rank');
    h += cmpRow('Strength of schedule', A.resume?.sosRank, B.resume?.sosRank, ord(A.resume?.sosRank), ord(B.resume?.sosRank), 'low', '', '', 'rank (1 = hardest)');
    h += `<div class="cmp-row form-row"><div>${formHTML(A, 'a')}</div><div class="lbl">Last 4<small>latest first</small></div><div>${formHTML(B, 'b')}</div></div>`;

    h += '<h4>Overall</h4>';
    h += effRow('Special teams efficiency', 'st', 'ESPN, schedule-adjusted');
    for (const k of ['toMargin', 'penPg', 'penYdsPg', 'topSec']) h += metricRow(A, B, k);

    h += '<h4>Stat leaders</h4>';
    for (const [cat, label] of [['Passing', 'QB'], ['Rushing', 'Rusher'], ['Receiving', 'Receiver'], ['Tackles', 'Tackles'], ['Sacks', 'Sacks'], ['INT', 'Interceptions']]) {
      h += `<div class="cmp-row"><div class="a">${leaderCell(A, cat)}</div><div class="lbl">${label}</div><div class="b">${leaderCell(B, cat)}</div></div>`;
    }
    h += '<h4>Quarterbacks</h4>';
    for (const t of [A, B]) {
      const R = t.qbRoom || [];
      h += `<div class="qb"><div class="log-h"><i style="background:${teamColor(t)}"></i>${esc(t.short)}</div>`;
      if (!R.length) h += `<div class="note">${DASH}</div>`;
      else h += R.map((q) => `<div class="qb-r"><span class="nm">${esc(q.name)}${q.cls ? ` <span class="ln">${esc(q.cls)}</span>` : ''}</span><span>${q.att ? `${q.cmp ?? DASH}/${q.att}, ${q.yds ?? DASH} yds` : DASH}</span><span>${q.att ? `${q.td ?? 0} TD, ${q.int ?? 0} INT` : ''}</span><span>${q.ypa != null && q.att ? `${q.ypa.toFixed(1)} Y/A` : ''}${q.rushYds ? ` · ${q.rushYds} rush` : ''}</span></div>`).join('');
      h += '</div>';
    }
    h += '<p class="note">Every QB with a pass or rush attempt this season (ESPN). If the starter is out, check Key factors for who replaces him.</p>';
    if (g.venue) h += `<p class="note">${esc(g.venue)}${g.city ? `, ${esc(g.city)}` : ''}${g.neutral ? ' (neutral site)' : ''}</p>`;
    return h;
  }

  // ----- Spread & total tab: each team's own season measured against the pool line -----
  function linesHTML(g) {
    const [A, B] = g.teams;
    const pl = poolLine(g);
    if (!pl?.ready) return '<p class="note">The pool line for this game hasn\'t been posted. Add it to data/pool.json.</p>';
    const S = pl.spread, T = pl.total;
    const res = (t) => (t.results || []).filter((r) => r.us != null && r.them != null);
    const RA = res(A), RB = res(B);
    const coverCount = (t, R) => {
      const line = pl.lineFor(t.id); // e.g. -13.5 for fav, +13.5 for dog
      return R.filter((r) => r.us - r.them + line > 0).length;
    };
    const overCount = (R) => R.filter((r) => r.us + r.them > T).length;
    const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
    const avgTotal = (R) => avg(R.map((r) => r.us + r.them));
    const avgMargin = (R) => avg(R.map((r) => r.us - r.them));
    const frac = (k, n) => (n ? `${k} of ${n}` : DASH);
    const pct = (k, n) => (n ? k / n : null);

    const fav = g.teams.find((t) => t.id === pl.fav), dog = g.teams.find((t) => t.id !== pl.fav);
    let h = '';

    const mm = marketMargin(g, pl), fm = fpiMargin(g, pl);
    const dogT = g.teams.find((t) => t.id !== pl.fav);
    const marg = (m) => (m == null ? DASH : m >= 0 ? `${esc(fav.short)} by ${m.toFixed(1)}` : `${esc(dogT.short)} by ${Math.abs(m).toFixed(1)}`);
    h += `<div class="three">
      <div><span>Pool</span><b>${esc(fav.abbr)} −${S}</b><small>O/U ${T}</small></div>
      <div><span>Market now</span><b>${esc(g.odds?.details || DASH)}</b><small>${g.odds?.overUnder != null ? `O/U ${g.odds.overUnder}` : ''}${mm != null ? ` · ${lean(g, pl, mm)}` : ''}</small></div>
      <div><span>ESPN FPI</span><b>${marg(fm)}</b><small>${fm != null ? lean(g, pl, fm) : ''}${g.fpi?.[pl.fav]?.winPct != null ? ` · ${esc(fav.abbr)} ${g.fpi[pl.fav].winPct.toFixed(0)}% win` : ''}</small></div>
    </div>
    ${(() => {
      const mv = lineMove(g, pl);
      if (!mv || mv.open == null) return '';
      const sp = `Spread opened ${esc(marginLine(g, pl, mv.open))}, now ${esc(marginLine(g, pl, mv.now))}`;
      const crossed = [3, 7, 10].filter((k) => (Math.abs(mv.open) - k) * (Math.abs(mv.now) - k) < 0 || Math.sign(mv.open) !== Math.sign(mv.now));
      const tt = mv.openTotal != null ? ` · Total opened ${mv.openTotal}, now ${mv.nowTotal ?? DASH}` : '';
      return `<p class="move">${sp}${tt}${crossed.length && Math.abs(mv.now - mv.open) >= 1 ? ' · <b>moved through a key number</b>' : ''}</p>`;
    })()}
    <p class="note">Market = current DraftKings line via ESPN; a move away from the pool number means bettors have pushed it since the pool was set. FPI is ESPN's ratings model and does not account for opt-outs. Check Key factors.</p>`;
    h += `<h4>Against the spread (${S})</h4>` + cmpHead(A, B);
    const cA = coverCount(A, RA), cB = coverCount(B, RB);
    const coverLabel = (t) => (t.id === pl.fav ? `won by ${Math.floor(S) + 1}+` : `won, or lost by ≤${Math.floor(S)}`);
    h += cmpRow('Games that would cover', pct(cA, RA.length), pct(cB, RB.length), frac(cA, RA.length), frac(cB, RB.length), 'high', coverLabel(A), coverLabel(B), 'own schedule vs this number');
    const mA = avgMargin(RA), mB = avgMargin(RB);
    h += cmpRow('Avg scoring margin', mA, mB, mA == null ? DASH : signed(mA), mB == null ? DASH : signed(mB), 'high', '', '', 'per game, season');
    const lA = avgMargin(RA.slice(-4)), lB = avgMargin(RB.slice(-4));
    h += cmpRow('Avg margin, last 4', lA, lB, lA == null ? DASH : signed(lA), lB == null ? DASH : signed(lB), 'high');

    h += `<h4>Over/under (${T})</h4>` + cmpHead(A, B);
    const oA = overCount(RA), oB = overCount(RB);
    h += cmpRow(`Games over ${T}`, null, null, frac(oA, RA.length), frac(oB, RB.length), null, '', '', 'combined score of their games');
    const tA = avgTotal(RA), tB = avgTotal(RB);
    h += cmpRow('Avg game total', null, null, tA == null ? DASH : tA.toFixed(1), tB == null ? DASH : tB.toFixed(1), null, '', '', 'season');
    const t4A = avgTotal(RA.slice(-4)), t4B = avgTotal(RB.slice(-4));
    h += cmpRow('Avg game total, last 4', null, null, t4A == null ? DASH : t4A.toFixed(1), t4B == null ? DASH : t4B.toFixed(1), null);

    const w = wx(g);
    if (w) h += `<div class="wxbox${w.warn ? ' warn' : ''}"><b>Weather:</b> ${w.warn ? '⚠ ' : ''}${esc(w.text)}<small>${esc(w.src || '')}${w.asOf ? ' · updated ' + esc(fmtStamp(w.asOf)) : ''}${w.warn ? ' · strong wind, heavy rain or freezing temps tend to lower scoring' : ''}</small></div>`;

    // Simple season-average estimate
    const pa = A.stats.ppg?.value, pb = B.stats.ppg?.value, da = A.stats.ppgAllowed?.value, db = B.stats.ppgAllowed?.value;
    if ([pa, pb, da, db].every((v) => v != null)) {
      const eA = (pa + db) / 2, eB = (pb + da) / 2, eT = eA + eB;
      const favE = fav === A ? eA - eB : eB - eA;
      h += `<div class="est"><div class="est-h">Season-average math</div>
        <div>${esc(A.short)} ${eA.toFixed(1)} – ${esc(B.short)} ${eB.toFixed(1)}</div>
        <div>Total ${eT.toFixed(1)} vs pool ${T} (${signed(eT - T)}) · ${esc(fav.short)} margin ${signed(favE)} vs −${S}</div>
        <div class="note">Each team's points/game averaged with the opponent's points allowed/game. Not a prediction: it ignores schedule strength, opt-outs and bowl motivation.</div></div>`;
    }

    h += '<h4>Game logs</h4>';
    for (const [t, R] of [[A, RA], [B, RB]]) {
      const line = pl.lineFor(t.id);
      h += `<div class="log"><div class="log-h"><i style="background:${teamColor(t)}"></i>${esc(t.short)} <span>(${fmtLine(line)})</span></div>`;
      h += R.slice().reverse().map((r) => {
        const covers = r.us - r.them + line > 0, over = r.us + r.them > T;
        return `<div class="log-r"><span class="lr-d">${fmtMD(r.date)}</span><span class="lr-o">${r.homeAway === 'away' ? '@' : r.homeAway === 'neutral' ? 'vs' : ''} ${esc(r.oppAbbr || r.oppName)}</span><span class="lr-s ${r.result}">${r.result} ${r.us}-${r.them}</span><span class="lr-c ${covers ? 'y' : 'n'}">${covers ? 'covers' : '—'}</span><span class="lr-t">${r.us + r.them} ${over ? 'o' : 'u'}</span></div>`;
      }).join('');
      h += '</div>';
    }
    h += `<p class="note">"Covers" = that result would beat this team's pool line (${fmtLine(pl.lineFor(A.id))} / ${fmtLine(pl.lineFor(B.id))}). o/u = game total vs ${T}. Includes games vs FCS teams.</p>`;
    return h;
  }

  function statsHTML(g, section) {
    const [A, B] = g.teams;
    let h = cmpHead(A, B);
    const k = section === 'offense' ? 'off' : 'def', ea = A.resume?.eff, eb = B.resume?.eff;
    if (ea || eb) h += cmpRow(`Adjusted ${section}`, ea?.[k], eb?.[k], ea?.[k] == null ? DASH : ea[k].toFixed(1), eb?.[k] == null ? DASH : eb[k].toFixed(1), 'high', ea?.[k + 'Rank'] ? `${ordinal(ea[k + 'Rank'])} of ${DATA.fbsTeamCount}` : '', eb?.[k + 'Rank'] ? `${ordinal(eb[k + 'Rank'])} of ${DATA.fbsTeamCount}` : '', 'ESPN efficiency, adjusted for opponents');
    for (const m of DATA.metrics.filter((x) => x.section === section)) h += metricRow(A, B, m.key);
    h += `<p class="note">Underlined = better number. Ranks are among all ${DATA.fbsTeamCount} FBS teams (regular season incl. conference title games).</p>`;
    return h;
  }

  function commonHTML(g) {
    const [A, B] = g.teams, m = g.matchup;
    if (!m) return `<p class="note">${DASH}</p>`;
    let h = '';
    for (const x of m.headToHead) {
      const w = x.winnerId === A.id ? A : B;
      h += `<div class="h2h"><strong>Rematch:</strong> these teams met ${esc(fmtDate(x.date.slice(0, 10)))}. ${esc(w.short)} won ${Math.max(x.aScore, x.bScore)}-${Math.min(x.aScore, x.bScore)}.</div>`;
    }
    if (!m.common.length) {
      return h + `<div class="co-none"><strong>No common opponents</strong>${esc(A.short)} and ${esc(B.short)} didn't play any of the same teams this season.</div>`;
    }
    h += `<p class="co-sum">${esc(A.short)} <b>${m.aRecord}</b> vs common opponents · ${esc(B.short)} <b>${m.bRecord}</b></p>`;
    h += cmpHead(A, B);
    const res = (games) => games.map((x) => `<div class="res ${x.result}"><b>${x.result}</b> ${x.us}-${x.them}${x.homeAway === 'away' ? ' (away)' : x.homeAway === 'neutral' ? ' (neutral)' : ''}</div>`).join('');
    for (const c of m.common) h += `<div class="cmp-row co-row"><div class="a">${res(c.a)}</div><div class="lbl">${esc(c.oppName)}</div><div class="b">${res(c.b)}</div></div>`;
    return h;
  }

  function factorsHTML(g) {
    const F = FACTORS[g.id];
    if (!F) return '<p class="note">Not researched yet. Key factors are added a few days before each game, since opt-out news changes daily.</p>';
    const asOf = fmtDate(F.last_researched.slice(0, 10));
    let h = '';
    for (const t of g.teams) {
      if (t.tbd) continue;
      const items = (F.teams?.[t.id]?.items || []).slice().sort((x, y) => ['High', 'Med', 'Low'].indexOf(x.impact) - ['High', 'Med', 'Low'].indexOf(y.impact));
      h += `<div class="kf-team"><h5><i style="background:${teamColor(t)}"></i>${esc(t.name)}</h5>`;
      if (!items.length) h += `<div class="kf-none">No reported absences as of ${esc(asOf)}.</div>`;
      else {
        h += '<ul class="kf">' + items.map((i) => `
          <li><span class="imp ${esc(i.impact)}">${esc(i.impact)}</span>
            <div><div class="t"><span class="type">${esc(TYPE_LABEL[i.type] || i.type)}</span>${esc(i.text)}</div>
            <span class="src"><a href="${esc(i.source_url)}" target="_blank" rel="noopener">${esc(i.source_name)}</a> · ${i.source_date ? esc(fmtDate(i.source_date)) : 'no date shown'}${i.status ? `<span class="st">${esc(STATUS_LABEL[i.status] || i.status)}</span>` : ''}</span></div>
          </li>`).join('') + '</ul>';
      }
      h += '</div>';
    }
    h += `<p class="note">Researched ${esc(fmtStamp(F.last_researched))}. "Tracker only" = listed by an opt-out tracker but not confirmed by the team or a beat writer.</p>`;
    return h;
  }

  // ---------- edge board ----------
  let edgeSort = 'spread';
  function edgeBoardHTML() {
    const rows = DATA.games.map((g) => ({ g, e: edges(g) })).filter((r) => r.e && r.g.status.state === 'pre');
    const pend = DATA.games.filter((g) => g.status.state === 'pre' && !edges(g)).length;
    const key = { spread: (r) => -Math.abs(r.e.sE ?? 0), total: (r) => -Math.abs(r.e.tE ?? 0), fpi: (r) => -Math.abs(r.e.fE ?? 0), date: (r) => r.g.date };
    rows.sort((a, b) => { const ka = key[edgeSort](a), kb = key[edgeSort](b); return ka < kb ? -1 : ka > kb ? 1 : 0; });
    const sortBtn = (k, l) => `<button data-act="esort" data-sort="${k}" class="${edgeSort === k ? 'on' : ''}">${l}</button>`;
    const gap = (e, side) => (e == null ? `<span class="dim">${DASH}</span>` : Math.abs(e) < 0.5 ? '<span class="dim">0</span>' : `<b>${Math.abs(e).toFixed(1)}</b> <span class="to">${esc(side)}</span>`);
    let h = `<div class="eb-intro"><p>Every pickable game that hasn't kicked off. A <b>gap</b> is how far the market (or FPI) sits from your pool's number, and which side it favors. Every pick is worth 1 point, so a bigger gap is simply a more informed pick, not a bigger payoff.</p>
      <div class="eb-sort">Sort: ${sortBtn('spread', 'Spread gap')}${sortBtn('total', 'Total gap')}${sortBtn('fpi', 'FPI gap')}${sortBtn('date', 'Date')}</div></div>
      <div class="eb">`;
    for (const { g, e } of rows) {
      const p = picks[g.id] || {};
      const myS = p.side ? g.teams.find((t) => t.id === p.side) : null;
      const agree = e.mSide && e.fSide && e.mSide === e.fSide;
      const split = e.mSide && e.fSide && e.mSide !== e.fSide;
      const mv = lineMove(g, e.pl);
      const w = wx(g);
      const hiF = teamAbsences(g.id, e.fav.id), hiD = teamAbsences(g.id, e.dog.id);
      const conflictS = myS && e.mSide && myS.id !== e.mSide.id;
      const conflictT = p.total && e.tSide && p.total !== e.tSide;
      h += `<div class="eb-row" data-id="${g.id}">
        <div class="eb-g"><span class="num">${e.pl.n}</span><b>${esc(e.fav.abbr)} −${e.pl.spread}</b> vs ${esc(e.dog.abbr)}<small>${esc(POOL[g.id].label)} · ${esc(fmtMD(g.date))}</small></div>
        <div class="eb-c"><span class="k">Market</span>${esc(marginLine(g, e.pl, e.mm))}${mv && mv.open != null && Math.abs((mv.now ?? 0) - mv.open) >= 1 ? `<small>opened ${esc(marginLine(g, e.pl, mv.open))}</small>` : ''}</div>
        <div class="eb-c"><span class="k">Spread gap</span>${gap(e.sE, e.mSide?.abbr)}</div>
        <div class="eb-c"><span class="k">FPI gap</span>${gap(e.fE, e.fSide?.abbr)}${agree ? '<small class="agree">agrees w/ market</small>' : split ? '<small class="split">disagrees</small>' : ''}</div>
        <div class="eb-c"><span class="k">Total ${e.pl.total}</span>${g.odds?.overUnder != null ? `mkt ${g.odds.overUnder}` : DASH}<small>${e.tSide ? `gap ${Math.abs(e.tE).toFixed(1)} → ${e.tSide}` : 'no gap'}</small></div>
        <div class="eb-c"><span class="k">High-impact losses</span>${esc(e.fav.abbr)} ${hiF} · ${esc(e.dog.abbr)} ${hiD}${w?.warn ? `<small class="split">⚠ ${esc(w.text)}</small>` : ''}</div>
        <div class="eb-c"><span class="k">My pick</span>${myS ? esc(myS.abbr) : DASH} / ${p.total ? (p.total === 'over' ? 'O' : 'U') : DASH}${conflictS || conflictT ? '<small class="split">against market</small>' : ''}</div>
        <button class="eb-open" data-act="eopen">Open</button>
      </div>`;
    }
    h += '</div>';
    if (pend) h += `<p class="note">${pend} game${pend === 1 ? '' : 's'} not shown: pool line not posted or teams not set.</p>`;
    h += '<p class="note">"High-impact losses" = High-impact opt-outs, injuries, portal moves, suspensions and head-coach/coordinator departures from Key factors. FPI ignores those, so an FPI gap toward a team missing its QB means little. Weather flagged at wind 15+ mph, precip 50%+ or freezing.</p>';
    return h;
  }

  // ---------- picks ----------
  function pickableGames() { return DATA.games.filter((g) => poolLine(g)?.ready && g.teams.every((t) => !t.tbd)); }
  function updatePickCount() {
    const games = pickableGames();
    const done = games.filter((g) => picks[g.id]?.side && picks[g.id]?.total).length;
    document.getElementById('pickcount').textContent = `(${done}/${games.length})`;
  }

  function picksText() {
    const rows = [];
    const ordered = DATA.games.slice().sort((a, b) => (POOL[a.id]?.n ?? 999) - (POOL[b.id]?.n ?? 999));
    for (const g of ordered) {
      const p = picks[g.id];
      const pl = poolLine(g);
      if (!p || !pl?.ready || (!p.side && !p.total)) continue;
      const t = g.teams.find((x) => x.id === p.side);
      const bits = [];
      if (t) bits.push(`${t.short || t.name} ${fmtLine(pl.lineFor(t.id))}`);
      if (p.total) bits.push(`${p.total === 'over' ? 'Over' : 'Under'} ${pl.total}`);
      rows.push(`${pl.n}. ${pl.label}: ${bits.join(' · ')}`);
    }
    if (!rows.length) return '';
    return `My bowl picks 2026–27\n` + rows.join('\n');
  }

  async function copyPicks(btn) {
    const text = picksText();
    if (!text) { flash(btn, 'No picks yet'); return; }
    try {
      await navigator.clipboard.writeText(text);
      flash(btn, 'Copied!');
    } catch {
      const box = document.getElementById('copybox');
      const ta = document.getElementById('copytext');
      ta.value = text;
      box.hidden = false;
      ta.focus(); ta.select();
    }
  }
  function flash(btn, msg) {
    const orig = btn.innerHTML;
    btn.textContent = msg; btn.classList.add('done');
    setTimeout(() => { btn.innerHTML = orig; btn.classList.remove('done'); updatePickCount(); }, 1400);
  }

  // ---------- events ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act], [data-filter], #copy, #copyclose');
    if (!el) return;
    if (el.dataset.filter) {
      filter = el.dataset.filter;
      document.querySelectorAll('.seg button').forEach((b) => { b.classList.toggle('on', b === el); b.setAttribute('aria-selected', b === el); });
      render(); return;
    }
    if (el.id === 'copy') { copyPicks(el); return; }
    if (el.id === 'copyclose') { document.getElementById('copybox').hidden = true; return; }
    if (el.dataset.act === 'esort') { edgeSort = el.dataset.sort; render(); return; }
    if (el.dataset.act === 'eopen') {
      const id = el.closest('.eb-row').dataset.id;
      openCards.add(id); activeTab[id] = 'lines'; filter = 'all'; query = '';
      document.getElementById('search').value = '';
      document.querySelectorAll('.seg button').forEach((b) => { const on = b.dataset.filter === 'all'; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      render();
      document.querySelector(`.card[data-id="${id}"]`)?.scrollIntoView({ block: 'start' });
      return;
    }
    const card = el.closest('.card');
    if (!card || !DATA) return;
    const g = DATA.games.find((x) => x.id === card.dataset.id);
    const p = (picks[g.id] = picks[g.id] || {});
    if (el.dataset.act === 'toggle') { openCards.has(g.id) ? openCards.delete(g.id) : openCards.add(g.id); }
    else if (el.dataset.act === 'pick') { p.side = p.side === el.dataset.team ? undefined : el.dataset.team; }
    else if (el.dataset.act === 'ou') { p.total = p.total === el.dataset.ou ? undefined : el.dataset.ou; }
    else if (el.dataset.act === 'tab') { activeTab[g.id] = el.dataset.tab; }
    if (!p.side && !p.total) delete picks[g.id];
    if (el.dataset.act === 'pick' || el.dataset.act === 'ou') savePicks();
    card.outerHTML = cardHTML(g);
    updatePickCount();
  });
  document.getElementById('search').addEventListener('input', (e) => { query = e.target.value; render(); });

  load();
})();
