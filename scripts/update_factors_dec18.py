#!/usr/bin/env python3
"""Dec 18 2026 refresh for games kicking off Dec 18-19. Edits items in place."""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
p = ROOT / "data" / "factors.json"
f = json.loads(p.read_text())
TS = "2026-12-18T10:00:00Z"
def item(t, imp, st, txt, name, url, date=None):
    return {"type": t, "impact": imp, "status": st, "text": txt, "source_name": name, "source_url": url, "source_date": date}
G = f["games"]

# Gasparilla
ala = G["401874406"]["teams"]["333"]["items"]
ala.insert(0, item("opt-out", "High", "confirmed", "DeBoer: \"probably 10 to 12 guys, starter-type guys\" will miss the game to injury or opt-outs. RB EJ Crowell (ankle) is out.", "Yahoo Sports", "https://sports.yahoo.com/college-football/articles/alabama-down-10-12-players-131523366.html"))
for i in ala:
    if i["text"].startswith("OC Ryan Grubb fired"):
        i["text"] = "OC Ryan Grubb fired Dec 7; QB coach Bryan Ellis fills in for the bowl. Charlie Weis Jr. is OC for 2027."
        i["source_name"], i["source_url"], i["status"] = "Heartland College Sports", "https://www.heartlandcollegesports.com/2026/12/16/cincinnati-vs-alabama-prediction-odds-gasparilla-bowl-2026/", "reported"
        i["source_date"] = "2026-12-16"
G["401874406"]["teams"]["2132"]["items"].append(item("motivation", "Low", "reported", "No notable Cincinnati opt-outs reported; healthy apart from players already out for the season.", "Heartland College Sports", "https://www.heartlandcollegesports.com/2026/12/16/cincinnati-vs-alabama-prediction-odds-gasparilla-bowl-2026/", "2026-12-16"))
G["401874406"]["last_researched"] = TS

# Indiana @ BYU: re-checked, no change
G["401874295"]["last_researched"] = TS

# Iowa @ Tennessee: official initial availability reports (Dec 17)
G["401874296"]["teams"]["2633"]["items"].append(item("injury", "Med", "confirmed", "Initial CFP availability report: 7 out (TE Ethan Davis, WR Mike Matthews, backup QB Faizon Brandon, RB Daune Morris, DL Tyree Weathersby, OL Nic Moore, OL Wendell Moe Jr.); RB Justin Baker questionable.", "247Sports", "https://247sports.com/college/tennessee/article/tennessee-vols-injury-update-sec-availability-report-iowa-college-football-playoff-294493343/", "2026-12-17"))
G["401874296"]["teams"]["2294"]["items"].append(item("injury", "Low", "confirmed", "Initial CFP availability report: WR KJ Parker, DB Tyler Brown and RB Kamari Moulton out; WR Brody Schaffer questionable.", "On3", "https://www.on3.com/teams/tennessee-volunteers/news/iowa-hawkeyes-cfp-initial-availability-report/", "2026-12-17"))
G["401874296"]["last_researched"] = TS

# Boise @ Texas
tex = G["401874297"]["teams"]["251"]["items"]
tex[0] = item("injury", "Med", "confirmed", "RB Hollywood Smothers (knee) listed OUT on the CFP availability report, one of six Longhorns out (incl. Hero Kanu). Raleek Brown keeps starting.", "Austin American-Statesman", "https://www.statesman.com/sports/longhorns/football/article/texas-injury-report-boise-state-22584985.php")
G["401874297"]["last_researched"] = TS

# Texas Tech @ Miami
G["401874298"]["teams"]["2641"]["items"][0] = item("suspension", "High", "confirmed", "QB Thomas Castellanos cleared: a Texas judge granted a temporary restraining order Dec 17, overriding the Kentucky ruling. CFP had warned Tech would forfeit if he played while ineligible; NCAA could still challenge.", "ESPN", "https://www.espn.com/college-football/story/_/id/50799731/thomas-castellanos-texas-tech-red-raiders-line-cfp", "2026-12-17")
G["401874298"]["last_researched"] = TS

p.write_text(json.dumps(f, indent=2, ensure_ascii=False) + "\n")
print("ok")
