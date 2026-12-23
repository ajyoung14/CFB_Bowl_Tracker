#!/usr/bin/env node
// Pulls bowl data from ESPN's unofficial public JSON API and writes data/bowls.json.
// Usage: node scripts/refresh.mjs [--force]
//   Raw responses are cached in data/raw/ for CACHE_HOURS; --force ignores the cache.
//   No dependencies: needs Node 18+ (built-in fetch).

import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SEASON = 2026;
const CACHE_HOURS = 6;
const DELAY_MS = 400;
const FORCE = process.argv.includes('--force');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = join(ROOT, 'data', 'raw');
const SITE = 'https://site.api.espn.com/apis/site/v2/sports/football/college-football';
const CORE = 'https://sports.core.api.espn.com/v2/sports/football/leagues/college-football';
const FITT = 'https://site.web.api.espn.com/apis/fitt/v3/sports/football/college-football';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let netCount = 0;

// Fetch JSON with a file cache. maxAgeHours = Infinity for data that never changes (player names).
async function getJSON(url, cacheName, maxAgeHours = CACHE_HOURS, headers = null) {
  const file = join(RAW, cacheName);
  if (!FORCE || maxAgeHours === Infinity) {
    try {
      const s = await stat(file);
      if ((Date.now() - s.mtimeMs) / 3.6e6 < maxAgeHours) return JSON.parse(await readFile(file, 'utf8'));
    } catch {}
  }
  for (let attempt = 1; attempt <= 3; attempt++) {
    await sleep(DELAY_MS * attempt);
    netCount++;
    try {
      const res = await fetch(url, { headers: headers || { 'User-Agent': 'bowl-pickem-dashboard/1.0' } });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      await writeFile(file, JSON.stringify(json));
      return json;
    } catch (e) {
      if (attempt === 3) { console.warn(`  ! ${cacheName}: ${e.message}`); return null; }
    }
  }
}

// ---------- stat helpers ----------
// NWS asks automated clients for a User-Agent; generic, no personal info.
async function nwsJSON(url, cacheName, maxAgeHours) {
  return getJSON(url, cacheName, maxAgeHours, { 'User-Agent': 'bowl-pickem-dashboard (personal, non-commercial)', Accept: 'application/geo+json' });
}

// Outdoor bowl venues (ESPN venue id -> lat, lon). ESPN doesn't provide coordinates.
const VENUE_LL = {
  1056: [34.1613, -118.1676], 11946: [18.4108, -66.1557], 3616: [32.7097, -97.3681], 3619: [32.2290, -110.9488],
  3628: [35.2258, -80.8528], 3652: [28.6080, -81.1926], 3653: [43.6029, -116.1965], 3654: [33.7930, -79.0170],
  3712: [30.3239, -81.6373], 3735: [32.8357, -96.7836], 3766: [32.4747, -93.7928], 3801: [40.2577, -111.6547],
  3805: [35.1213, -89.9774], 3810: [36.1665, -86.7713], 3852: [38.9844, -76.5070], 3853: [35.9550, -83.9250],
  3886: [27.9759, -82.5033], 3910: [30.2836, -97.7325], 3946: [31.7731, -106.5085], 3947: [33.4264, -111.9325],
  3948: [25.9580, -80.2389], 3971: [35.0669, -106.6290], 4013: [28.5392, -81.4029], 4102: [40.8296, -73.9262],
  4245: [42.3467, -71.0972], 6526: [30.6935, -88.1815], 7220: [21.2966, -157.8183], 7221: [33.5262, -86.8125],
  7311: [32.7838, -117.1225],
};

const num = (v) => (v === undefined || v === null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
function statMap(categories = []) {
  const m = {};
  for (const c of categories) for (const s of c.stats || []) m[`${c.name}.${s.name}`] = num(s.value);
  return m;
}
const div = (a, b) => (a === null || b === null || !b ? null : a / b);

// Metric definitions: key -> [label, section, better ('high'|'low'), extractor(own, opp), decimals, note]
const METRICS = [
  ['ppg', 'Points / game', 'offense', 'high', (o) => o['scoring.totalPointsPerGame'], 1],
  ['ypg', 'Total yards / game', 'offense', 'high', (o) => o['passing.yardsPerGame'], 1],
  ['passYpg', 'Pass yards / game', 'offense', 'high', (o) => o['passing.netPassingYardsPerGame'], 1],
  ['rushYpg', 'Rush yards / game', 'offense', 'high', (o) => o['rushing.rushingYardsPerGame'], 1],
  ['ypp', 'Yards / play', 'offense', 'high', (o) => div(o['rushing.totalYards'], o['rushing.totalOffensivePlays']), 2, 'calculated'],
  ['thirdPct', '3rd-down %', 'offense', 'high', (o) => o['miscellaneous.thirdDownConvPct'], 1],
  ['rzPct', 'Red-zone scoring %', 'offense', 'high', (o) => o['miscellaneous.redzoneScoringPct'], 1],
  ['ppgAllowed', 'Points allowed / game', 'defense', 'low', (o, d) => d['scoring.totalPointsPerGame'], 1],
  ['ypgAllowed', 'Yards allowed / game', 'defense', 'low', (o, d) => d['passing.yardsPerGame'], 1],
  ['passAllowed', 'Pass yards allowed / game', 'defense', 'low', (o, d) => d['passing.netPassingYardsPerGame'], 1],
  ['rushAllowed', 'Rush yards allowed / game', 'defense', 'low', (o, d) => d['rushing.rushingYardsPerGame'], 1],
  ['yppAllowed', 'Yards / play allowed', 'defense', 'low', (o, d) => div(d['rushing.totalYards'], d['rushing.totalOffensivePlays']), 2, 'calculated'],
  ['thirdAllowed', 'Opp. 3rd-down %', 'defense', 'low', (o, d) => d['miscellaneous.thirdDownConvPct'], 1],
  ['sacks', 'Sacks', 'defense', 'high', (o) => o['defensive.sacks'], 0],
  ['takeaways', 'Takeaways', 'defense', 'high', (o) => o['miscellaneous.totalTakeaways'], 0],
  ['toMargin', 'Turnover margin', 'overall', 'high', (o) => o['miscellaneous.turnOverDifferential'], 0],
  ['penPg', 'Penalties / game', 'overall', 'low', (o) => div(o['miscellaneous.totalPenalties'], o['general.gamesPlayed']), 1, 'calculated'],
  ['penYdsPg', 'Penalty yards / game', 'overall', 'low', (o) => div(o['miscellaneous.totalPenaltyYards'], o['general.gamesPlayed']), 1, 'calculated'],
  ['topSec', 'Time of possession / game', 'overall', 'high', (o) => div(o['miscellaneous.possessionTimeSeconds'], o['general.gamesPlayed']), 0, 'calculated'],
];

function rankAll(valuesById, better) {
  // Competition ranking ("1, 2, 2, 4"); ties flagged.
  const entries = Object.entries(valuesById).filter(([, v]) => v !== null);
  entries.sort((a, b) => (better === 'high' ? b[1] - a[1] : a[1] - b[1]));
  const out = {};
  entries.forEach(([id, v], i) => {
    const first = entries.findIndex(([, w]) => w === v);
    const tied = entries.filter(([, w]) => w === v).length > 1;
    out[id] = { rank: first + 1, tied, of: entries.length };
  });
  return out;
}

// ---------- main ----------
async function main() {
  await mkdir(RAW, { recursive: true });
  console.log(`Season ${SEASON}${FORCE ? ' (forced refresh)' : ''}`);

  const sb = await getJSON(`${SITE}/scoreboard?seasontype=3&groups=80&limit=100`, 'scoreboard.json');
  if (!sb?.events) throw new Error('Scoreboard fetch failed');
  console.log(`Scoreboard: ${sb.events.length} games`);

  const fpi = await getJSON(`${FITT}/powerindex?season=${SEASON}&limit=200`, 'fpi.json');
  const fpiLabels = Object.fromEntries((fpi?.categories || []).map((c) => [c.name, c.labels]));
  const fbsIds = (fpi?.teams || []).map((t) => t.team.id);
  const resumeById = {};
  for (const t of fpi?.teams || []) {
    const r = t.categories.find((c) => c.name === 'resume');
    if (!r) continue;
    const L = fpiLabels.resume || [];
    const pick = (lab) => { const i = L.indexOf(lab); return i >= 0 ? parseInt(r.totals[i], 10) || null : null; };
    resumeById[t.team.id] = { fpiRank: pick('FPI'), sorRank: pick('SOR RNK'), sosRank: pick('AVGSOSRNK') };
    // Schedule-adjusted per-play efficiency (0-100) and FBS rank: [net, rk, off, rk, def, rk, st, rk]
    const e = t.categories.find((c) => c.name === 'efficiencies');
    const v = (e?.values || e?.totals || []).map(num);
    if (v.length >= 8) resumeById[t.team.id].eff = {
      net: v[0], netRank: v[1], off: v[2], offRank: v[3], def: v[4], defRank: v[5], st: v[6], stRank: v[7],
    };
  }
  console.log(`FBS teams (from FPI): ${fbsIds.length}`);

  // Bowl teams
  const bowlTeamIds = new Set();
  const cfpTeamIds = new Set();
  for (const e of sb.events) for (const c of e.competitions[0].competitors) {
    if (c.team.id === '-2' || /TBD/i.test(c.team.displayName)) continue;
    bowlTeamIds.add(c.team.id);
    if (/College Football Playoff/i.test(e.competitions[0].notes?.[0]?.headline || '')) cfpTeamIds.add(c.team.id);
  }

  // Season stats for ALL FBS teams (so ranks are FBS-wide)
  const allStatIds = [...new Set([...fbsIds, ...bowlTeamIds])];
  console.log(`Fetching season stats for ${allStatIds.length} teams...`);
  const own = {}, opp = {};
  for (const id of allStatIds) {
    const s = await getJSON(`${SITE}/teams/${id}/statistics?season=${SEASON}`, `stats_${id}.json`);
    own[id] = statMap(s?.results?.stats?.categories);
    opp[id] = statMap(s?.results?.opponent);
  }

  // Compute metric values + FBS ranks
  const metricVals = {}, metricRanks = {};
  for (const [key, , , better, fn] of METRICS) {
    metricVals[key] = {};
    for (const id of allStatIds) {
      const v = fn(own[id] || {}, opp[id] || {});
      metricVals[key][id] = v === undefined ? null : v;
    }
    // A stat that is zero for every team is a missing ESPN field, not real data.
    const nonNull = Object.values(metricVals[key]).filter((v) => v !== null);
    if (nonNull.length && nonNull.every((v) => v === 0)) for (const id in metricVals[key]) metricVals[key][id] = null;
    const fbsOnly = Object.fromEntries(fbsIds.map((id) => [id, metricVals[key][id] ?? null]));
    metricRanks[key] = rankAll(fbsOnly, better);
  }

  // Per bowl team: info, schedule, defensive leaders
  console.log(`Fetching schedules/info/leaders for ${bowlTeamIds.size} bowl teams...`);
  const teamInfo = {}, schedules = {}, defLeaders = {};
  for (const id of bowlTeamIds) {
    const info = await getJSON(`${SITE}/teams/${id}`, `team_${id}.json`);
    teamInfo[id] = info?.team || {};
    const reg = await getJSON(`${SITE}/teams/${id}/schedule?season=${SEASON}&seasontype=2`, `sched_${id}_reg.json`);
    let events = reg?.events || [];
    if (cfpTeamIds.has(id)) {
      const post = await getJSON(`${SITE}/teams/${id}/schedule?season=${SEASON}&seasontype=3`, `sched_${id}_post.json`);
      events = events.concat(post?.events || []);
    }
    schedules[id] = parseSchedule(id, events);

    const lead = await getJSON(`${CORE}/seasons/${SEASON}/types/2/teams/${id}/leaders`, `leaders_${id}.json`);
    defLeaders[id] = [];
    for (const [cat, label] of [['totalTackles', 'Tackles'], ['sacks', 'Sacks'], ['interceptions', 'INT']]) {
      const L = lead?.categories?.find((c) => c.name === cat)?.leaders?.[0];
      if (!L) continue;
      const ref = L.athlete?.$ref || '';
      const aid = ref.match(/athletes\/(\d+)/)?.[1];
      let name = null, pos = null;
      if (aid) {
        const a = await getJSON(`${CORE}/seasons/${SEASON}/athletes/${aid}`, `athlete_${aid}.json`, Infinity);
        name = a?.displayName || null;
        pos = a?.position?.abbreviation || null;
      }
      defLeaders[id].push({ category: label, name, pos, value: L.displayValue ?? null });
    }
  }

  // ESPN FPI matchup projection per game (win % and projected margin)
  console.log('Fetching FPI matchup projections...');
  const predictors = {};
  for (const e of sb.events) {
    const pr = await getJSON(`${CORE}/events/${e.id}/competitions/${e.id}/predictor`, `predictor_${e.id}.json`);
    if (!pr) continue;
    const out = {};
    for (const side of ['homeTeam', 'awayTeam']) {
      const t = pr[side];
      const tid = t?.team?.$ref?.match(/teams\/(\d+)/)?.[1];
      if (!tid) continue;
      const st = Object.fromEntries((t.statistics || []).map((x) => [x.name, num(x.value ?? x.displayValue)]));
      out[tid] = { winPct: st.gameProjection ?? null, predMargin: st.teamPredPtDiff ?? null };
    }
    predictors[e.id] = out;
  }

  // QB room: every QB on the roster with season passing stats (shows who'd replace an absent starter)
  console.log('Fetching QB rooms...');
  const qbRooms = {};
  for (const id of bowlTeamIds) {
    const ros = await getJSON(`${SITE}/teams/${id}/roster?season=${SEASON}`, `roster_${id}.json`);
    const qbs = (ros?.athletes || []).flatMap((g) => g.items || []).filter((a) => a.position?.abbreviation === 'QB');
    qbRooms[id] = [];
    for (const a of qbs) {
      const st = await getJSON(`${CORE}/seasons/${SEASON}/types/2/athletes/${a.id}/statistics`, `qbstats_${a.id}.json`);
      const cats = st?.splits?.categories || [];
      const get = (cat, name) => num(cats.find((c) => c.name === cat)?.stats?.find((x) => x.name === name)?.value);
      const att = get('passing', 'passingAttempts');
      const rush = get('rushing', 'rushingAttempts');
      if (!att && !rush) continue;
      qbRooms[id].push({
        name: a.displayName, cls: a.experience?.abbreviation || null, gp: get('general', 'gamesPlayed'),
        cmp: get('passing', 'completions'), att, yds: get('passing', 'passingYards'), td: get('passing', 'passingTouchdowns'),
        int: get('passing', 'interceptions'), ypa: get('passing', 'yardsPerPassAttempt'),
        rushYds: get('rushing', 'rushingYards'), rushTd: get('rushing', 'rushingTouchdowns'),
      });
    }
    qbRooms[id].sort((x, y) => (y.att || 0) - (x.att || 0));
  }

  // Opening vs current line (DraftKings via ESPN core odds)
  console.log('Fetching line history...');
  const lineHist = {};
  for (const e of sb.events) {
    const od = await getJSON(`${CORE}/events/${e.id}/competitions/${e.id}/odds`, `odds_${e.id}.json`, 3);
    const o = od?.items?.[0];
    if (!o) continue;
    const homeId = o.homeTeamOdds?.team?.$ref?.match(/teams\/(\d+)/)?.[1]
      || e.competitions[0].competitors.find((c) => c.homeAway === 'home')?.team.id;
    const sp = (x) => num(String(x?.pointSpread?.american ?? '').replace('PK', '0'));
    lineHist[e.id] = {
      homeId,
      openHome: sp(o.homeTeamOdds?.open), curHome: sp(o.homeTeamOdds?.current),
      openTotal: num(o.open?.total?.american), curTotal: num(o.current?.total?.american),
    };
  }

  // Weather at kickoff for outdoor games within NWS's ~6-day hourly window
  console.log('Fetching weather...');
  const weather = {};
  for (const e of sb.events) {
    const c = e.competitions[0];
    if (c.venue?.indoor) { weather[e.id] = { indoor: true }; continue; }
    const espnW = e.weather ? { text: e.weather.displayValue || null, temp: num(e.weather.temperature ?? e.weather.highTemperature) } : null;
    const ll = VENUE_LL[c.venue?.id];
    const hrs = (new Date(e.date) - Date.now()) / 36e5;
    let nws = null;
    if (ll && hrs > -4 && hrs < 150) {
      const pt = await nwsJSON(`https://api.weather.gov/points/${ll[0]},${ll[1]}`, `nwspt_${c.venue.id}.json`, Infinity);
      const url = pt?.properties?.forecastHourly;
      const fc = url ? await nwsJSON(url, `nwsfc_${c.venue.id}.json`, 2) : null;
      const k = new Date(e.date).getTime();
      const per = (fc?.properties?.periods || []).find((x) => new Date(x.startTime) <= k && k < new Date(x.endTime));
      if (per) nws = {
        temp: per.temperature, wind: per.windSpeed, windMph: num(String(per.windSpeed).match(/(\d+)\s*mph$/)?.[1]),
        dir: per.windDirection, precip: per.probabilityOfPrecipitation?.value ?? null, text: per.shortForecast,
        asOf: fc.properties.updateTime || fc.properties.generatedAt || null,
      };
    }
    weather[e.id] = { indoor: false, nws, espn: espnW };
  }

  // Build games
  const games = sb.events.map((e) => {
    const c = e.competitions[0];
    const headline = c.notes?.[0]?.headline || e.name;
    const odds = c.odds?.[0];
    const comps = [...c.competitors].sort((a, b) => (a.homeAway === 'away' ? 0 : 1) - (b.homeAway === 'away' ? 0 : 1)); // away first
    const teams = comps.map((t) => buildTeam(t, { teamInfo, schedules, defLeaders, metricVals, metricRanks, resumeById, qbRooms, fbsCount: fbsIds.length }));
    const [A, B] = teams;
    return {
      id: e.id,
      name: headline,
      date: e.date,
      status: { state: c.status?.type?.state, detail: c.status?.type?.shortDetail, completed: !!c.status?.type?.completed },
      cfp: /College Football Playoff/i.test(headline),
      neutral: !!c.neutralSite,
      venue: c.venue?.fullName || null,
      city: [c.venue?.address?.city, c.venue?.address?.state].filter(Boolean).join(', ') || null,
      tv: c.broadcast || (c.broadcasts || []).flatMap((b) => b.names || []).join(', ') || null,
      odds: odds ? {
        provider: odds.provider?.name || null,
        details: odds.details || null,
        spread: num(odds.spread),
        overUnder: num(odds.overUnder),
        favoriteId: odds.homeTeamOdds?.favorite ? odds.homeTeamOdds?.team?.id : odds.awayTeamOdds?.favorite ? odds.awayTeamOdds?.team?.id : null,
      } : null,
      fpi: predictors[e.id] || null,
      lineHistory: lineHist[e.id] || null,
      weather: weather[e.id] || null,
      teams,
      matchup: A && B && !A.tbd && !B.tbd ? compareSchedules(A.id, B.id, schedules) : null,
    };
  }).sort((a, b) => a.date.localeCompare(b.date));

  const out = {
    updated: new Date().toISOString(),
    season: SEASON,
    fbsTeamCount: fbsIds.length,
    metrics: METRICS.map(([key, label, section, better, , decimals, note]) => ({ key, label, section, better, decimals, note: note || null })),
    games,
  };
  await writeFile(join(ROOT, 'data', 'bowls.json'), JSON.stringify(out, null, 1));
  console.log(`Wrote data/bowls.json: ${games.length} games (${netCount} network requests, rest from cache)`);
}

function parseSchedule(teamId, events) {
  const games = [];
  const seen = new Set();
  for (const e of events) {
    if (seen.has(e.id)) continue;
    seen.add(e.id);
    const c = e.competitions?.[0];
    if (!c) continue;
    const me = c.competitors.find((x) => x.id === teamId || x.team?.id === teamId);
    const them = c.competitors.find((x) => x !== me);
    if (!me || !them) continue;
    const done = !!c.status?.type?.completed;
    const sc = (x) => num(typeof x.score === 'object' ? x.score?.value ?? x.score?.displayValue : x.score);
    games.push({
      id: e.id,
      date: e.date,
      oppId: them.team?.id || them.id,
      oppName: them.team?.shortDisplayName || them.team?.displayName || '?',
      oppAbbr: them.team?.abbreviation || '',
      homeAway: c.neutralSite ? 'neutral' : me.homeAway,
      postseason: e.seasonType?.type === 3 || /postseason/i.test(e.seasonType?.name || ''),
      completed: done,
      us: done ? sc(me) : null,
      them: done ? sc(them) : null,
      result: done ? (me.winner ? 'W' : them.winner ? 'L' : 'T') : null,
    });
  }
  games.sort((a, b) => a.date.localeCompare(b.date));
  return games;
}

function compareSchedules(aId, bId, schedules) {
  const A = (schedules[aId] || []).filter((g) => g.completed);
  const B = (schedules[bId] || []).filter((g) => g.completed);
  const headToHead = A.filter((g) => g.oppId === bId).map((g) => ({ date: g.date, winnerId: g.result === 'W' ? aId : bId, aScore: g.us, bScore: g.them }));
  const oppsA = new Set(A.map((g) => g.oppId));
  const commonIds = [...new Set(B.map((g) => g.oppId))].filter((id) => oppsA.has(id) && id !== aId && id !== bId);
  const rec = (gs) => {
    const w = gs.filter((g) => g.result === 'W').length, l = gs.filter((g) => g.result === 'L').length;
    return `${w}-${l}`;
  };
  const strip = (g) => ({ date: g.date, result: g.result, us: g.us, them: g.them, homeAway: g.homeAway });
  const common = commonIds.map((id) => {
    const ga = A.filter((g) => g.oppId === id), gb = B.filter((g) => g.oppId === id);
    return { oppId: id, oppName: ga[0].oppName, a: ga.map(strip), b: gb.map(strip) };
  }).sort((x, y) => x.oppName.localeCompare(y.oppName));
  const allA = common.flatMap((c) => c.a.map((g) => ({ result: g.result })));
  const allB = common.flatMap((c) => c.b.map((g) => ({ result: g.result })));
  return { headToHead, common, aRecord: rec(allA), bRecord: rec(allB) };
}

function buildTeam(t, ctx) {
  const id = t.team.id;
  if (id === '-2' || /TBD/i.test(t.team.displayName || '')) return { tbd: true, id: null, name: 'TBD', homeAway: t.homeAway };
  const recs = Object.fromEntries((t.records || []).map((r) => [r.name || r.type, r.summary]));
  const rank = t.curatedRank?.current;
  const sched = ctx.schedules[id] || [];
  const stats = {};
  for (const [key] of METRICS) {
    const v = ctx.metricVals[key][id] ?? null;
    const r = ctx.metricRanks[key][id];
    stats[key] = { value: v, rank: r?.rank ?? null, tied: r?.tied ?? false, of: r?.of ?? null };
  }
  const leaders = (t.leaders || []).map((l) => {
    const L = l.leaders?.[0];
    return L ? { category: { passingLeader: 'Passing', rushingLeader: 'Rushing', receivingLeader: 'Receiving' }[l.name] || l.shortDisplayName, name: L.athlete?.displayName || null, pos: L.athlete?.position?.abbreviation || null, value: L.displayValue || null } : null;
  }).filter(Boolean).concat(ctx.defLeaders[id] || []);
  const info = ctx.teamInfo[id] || {};
  const score = num(typeof t.score === 'object' ? t.score?.value : t.score);
  return {
    id,
    name: t.team.displayName,
    short: t.team.shortDisplayName || t.team.location,
    abbr: t.team.abbreviation,
    color: t.team.color ? `#${t.team.color}` : null,
    altColor: t.team.alternateColor ? `#${t.team.alternateColor}` : null,
    logo: t.team.logo || null,
    homeAway: t.homeAway,
    rank: rank && rank < 99 ? rank : null,
    record: recs.overall || recs.total || null,
    confRecord: /indep/i.test(info.standingSummary || '') ? null : recs['vs. Conf.'] || null,
    standing: info.standingSummary || null,
    score: score,
    winner: t.winner ?? null,
    resume: ctx.resumeById[id] || null,
    last4: sched.filter((g) => g.completed).slice(-4),
    results: sched.filter((g) => g.completed).map(({ date, oppAbbr, oppName, homeAway, postseason, us, them, result }) => ({ date, oppAbbr, oppName, homeAway, postseason, us, them, result })),
    stats,
    leaders,
    qbRoom: ctx.qbRooms[id] || [],
  };
}

main().catch((e) => { console.error(e); process.exit(1); });
