# Bowl Pick'em Research Dashboard (2026–27)

A static page with a side-by-side breakdown of every game in the pick'em pool, for picking **against the pool's fixed spread** and **over/under**.

- `scripts/refresh.mjs` pulls ESPN's unofficial public JSON and writes `data/bowls.json`
- `data/factors.json` holds key factors (opt-outs, injuries, coaching, motivation), researched by Claude Code with web search, one source per bullet
- `index.html`, `app.js` and `style.css` are the page: no build step, no AI calls, works on phones
- `data/pool.json` holds the pool's 43 games with its fixed lines. Only these games are shown.
- Picks (side against the spread, plus Over/Under) are saved in your browser (localStorage). "Copy my picks" gives a plain-text list such as `1. Gasparilla: Alabama −13.5 · Over 54.5`.

## What helps with ATS and over/under picks

Each card shows the **pool line**, the **current market line** (DraftKings via ESPN, highlighted when it has moved off the pool number) and **ESPN FPI's projected margin**. The **Spread & total** tab shows:
- **Pool vs. market vs. FPI:** how far each leans away from the pool line, and toward which team. A stale pool line is the clearest edge, but FPI ignores opt-outs, so check Key factors.
- **Games that would cover:** each team's own results measured against this exact number (e.g., "won by 14+ in 6 of 12").
- **Games over the total** and average game totals, for the season and the last 4 games.
- **Season-average math:** each team's points/game averaged with the opponent's points allowed. It's labeled clearly and isn't a prediction.
- **Game logs:** every game marked covers/doesn't and over/under against the pool numbers.

### Edge board

The **Edge board** filter lists every pickable game that hasn't started, as one row each. Each row shows:
- the gap between the pool spread and the market spread, and which side it favors;
- the gap between the pool spread and FPI, and whether FPI agrees with the market;
- the gap between the pool total and the market total;
- the opening line;
- each team's High-impact losses (opt-outs, injuries, portal moves, coaching departures);
- weather warnings and your picks, flagging any pick that goes against the market.

Sort by spread gap, total gap, FPI gap or date. Every pick is worth 1 point (side and total separately), so the board helps you choose sides; it doesn't rank confidence.

### Other signals on the cards
- **Line movement:** "opened X" on the card, plus a note in the Spread & total tab when the line moved through 3, 7 or 10.
- **Weather:** National Weather Service hourly forecast at kickoff for outdoor games, shown once a game is within about 6 days. It's flagged when wind is 15+ mph, the chance of rain is 50%+, or it's freezing. Indoor venues are marked as indoors.
- **Adjusted efficiency:** ESPN's schedule-adjusted offense, defense, special-teams and overall efficiency (0–100, with FBS rank). It appears in Overview, Offense and Defense.
- **Quarterbacks:** every QB with a snap this season and his stats (Overview tab), so you can see the backup's numbers when a starter is out.

### Updating pool lines

When the pool posts lines for the CFP quarterfinals, semifinals and final, edit `data/pool.json`. Set `fav` to the favorite's ESPN team id (shown in `data/bowls.json`), plus `spread` and `total`.

## Refresh ESPN data

Needs Node 18+. No `npm install` is needed because there are no dependencies.

```bash
npm run refresh
```

Raw responses are cached in `data/raw/` for 6 hours, so a rerun within that window costs ESPN nothing. To ignore the cache, for example on game day or after CFP teams are set:

```bash
npm run refresh:force
```

A full fetch makes about 640 requests with a short delay between each and takes about 4–5 minutes. Player names are cached permanently.

**Rerun after each CFP round.** Quarterfinal, semifinal and title-game teams show as TBD until ESPN fills them in.

## Preview locally

The page fetches JSON, so it needs a web server rather than `file://`:

```bash
npm run serve
```

Then open http://localhost:8080.

## Deploy

The whole folder is static. Commit `data/bowls.json` and `data/factors.json`. `data/raw/` is git-ignored and isn't needed.

- **Netlify (easiest):** drag the folder onto https://app.netlify.com/drop. To update, drag it again.
- **Vercel:** `npx vercel` in this folder (framework "Other", no build command). Then `npx vercel --prod` after each refresh.
- **GitHub Pages:** push to a repo, then Settings → Pages → Deploy from branch → `main` / root.

The workflow is: refresh data → (optionally) re-research factors → redeploy. Share the URL with the family.

## Re-running key-factors research

Opt-out and injury news changes daily, so factors go stale. Open Claude Code in this folder and paste:

> Re-run key-factors research for every game in data/pool.json that kicks off in the next 3 days. For each team, web-search opt-outs, transfer-portal departures, injuries/suspensions, coaching changes and motivation angles. Update data/factors.json in the existing format: short bullets, an impact tag, a source URL and publish date on every bullet, and a new last_researched timestamp. Drop anything you can't source. Prefer team availability reports, beat writers, On3/247/ESPN, and mark tracker-only items as "tracker".

Also useful close to kickoff:
- "…and re-check every High-impact QB item"
- Run `npm run refresh` the morning of a game day; it updates the lines, line movement and weather. Weather is cached for 2 hours and the market odds for 3.

Variations:
- "…for the Gasparilla Bowl only"
- "…for all games not yet researched"
- "…only update bullets older than 2 days"

### factors.json format

```json
{
  "games": {
    "<espn game id>": {
      "last_researched": "2026-12-16T06:00:00Z",
      "teams": {
        "<espn team id>": {
          "items": [
            {
              "type": "opt-out | portal | injury | suspension | coaching | motivation | returning",
              "impact": "High | Med | Low",
              "status": "confirmed | reported | tracker",
              "text": "Short, factual bullet.",
              "source_name": "Outlet",
              "source_url": "https://…",
              "source_date": "2026-12-14"
            }
          ]
        }
      }
    }
  }
}
```

- A team with an empty `items` list shows "No reported absences as of <date>".
- A game with no entry shows "Not researched yet".
- `source_date: null` means the source page shows no publish date.
- The "key absences" badge counts High/Med opt-out, portal, injury and suspension items.

## Notes on the data

- **Ranks** are computed across all 138 FBS teams (the list from ESPN's FPI). ESPN's own per-stat ranks are unreliable, so they aren't used.
- **Calculated** stats are plain arithmetic on ESPN season totals and are labeled as such in the UI: yards/play (yards ÷ plays) and penalties, penalty yards and time of possession per game (totals ÷ games).
- **Red-zone %** isn't provided by ESPN (it's 0 for every team), so it shows "—".
- **Strength of schedule, strength of record and FPI** come from ESPN's FPI page. The per-game FPI projection comes from ESPN's matchup predictor. Opening lines come from ESPN's core odds endpoint (DraftKings). Weather comes from api.weather.gov; venue coordinates are listed in `VENUE_LL` in the refresh script, since ESPN doesn't provide them.
- **Stats** cover the regular season including conference title games.
- **ESPN endpoints used:** site API scoreboard (`seasontype=3&groups=80`), team schedule (`seasontype=2`, plus `3` for CFP teams), team statistics (`results.stats` + `results.opponent`), team info, core API team leaders and athletes, and FPI (`site.web.api.espn.com/apis/fitt/v3/.../powerindex`).
