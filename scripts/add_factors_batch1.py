#!/usr/bin/env python3
"""One-off: merge the Dec 16 2026 key-factors research batch into data/factors.json.
Item tuple: (type, impact, status, text, source_key_or_tuple)
source tuple: (name, url, date_or_None)
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
TS = "2026-12-16T06:30:00Z"

AN = ("Action Network bowl tracker", "https://www.actionnetwork.com/ncaaf/2026-college-football-bowl-news-tracker-opt-outs-transfer-portal-injuries-coaching-changes-updates", None)
CV = ("Covers bowl opt-out tracker", "https://www.covers.com/ncaaf/bowl-game-opt-out-tracker", None)
YT = ("Yahoo Sports bowl tracker", "https://sports.yahoo.com/college-football/articles/2026-college-football-bowl-news-170047705.html", None)
BYE = ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/notre-dame-football-could-bye-145012772.html", None)
BYE_TEXT = "First-round bye: bye teams went 1-7 in their first game in the 12-team CFP's first two years, after 3+ weeks off."

G = {
 # 3. Iowa @ Tennessee
 "401874296": {
  "2294": [("injury", "Med", "confirmed", "Ferentz ruled out RB Kamari Moulton (season, upper-body surgery) and S Tyler Brown; says rest of roster is in good shape.", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/iowa-football-updates-injury-front-001036298.html", None))],
  "2633": [("returning", "Med", "reported", "QB George MacIntyre says his knee feels much better; he's back as the full-time starter.", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/george-macintyre-drops-huge-knee-144127626.html", None)),
           ("returning", "Low", "reported", "S Dylan Lewis back at practice after an injury that threatened his season.", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/exact-injury-tennessee-fans-wanted-143831978.html", None)),
           ("motivation", "Med", "reported", "On-campus home playoff game at Neyland Stadium.", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/tennessee-vs-iowa-playoff-game-185130899.html", None))],
 },
 # 4. Boise State @ Texas
 "401874297": {
  "68": [],
  "251": [("injury", "Med", "reported", "RB Hollywood Smothers (MCL, Oct 31): staff 'cautiously optimistic' he plays; not officially confirmed.", ("Saturday Down South", "https://www.saturdaydownsouth.com/news/college-football/texas-staff-cautiously-optimistic-hollywood-smothers-will-play-vs-boise-state-per-report/", None)),
          ("injury", "Low", "confirmed", "QB Arch Manning seen in a sling; he and Sarkisian both say he's fine.", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/texas-steve-sarkisian-gives-arch-012802996.html", None))],
 },
 # 5. Texas Tech @ Miami
 "401874298": {
  "2641": [("suspension", "High", "reported", "QB Thomas Castellanos ruled ineligible by a Kentucky appeals court (Dec 15); Texas Tech is fighting it. If he can't play, Will Hammond (team's season passing leader) likely starts.", ("ESPN", "https://www.espn.com/college-football/story/_/id/50791213/court-ruling-puts-status-texas-tech-qb-castellanos-question", None))],
  "2390": [("injury", "Low", "confirmed", "K Jake Weinberg (hurt in ACC title game) expected available per Cristobal; CB O.J. Frederique Jr. doubtful (out since opener); TE Luka Gilbert questionable.", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/injury-updates-miami-hurricanes-shift-220747508.html", None))],
 },
 # 7. Potato
 "401874408": {
  "2711": [("coaching", "High", "reported", "HC Lance Taylor left for Maryland; OC Walt Bell is interim head coach for the bowl.", AN),
           ("portal", "Med", "tracker", "Portal departures include starting safeties Joey Pope and Daeh McCullough, NB Josh Franklin, EDGE Austin Alexander and K Dieter Kelly.", CV)],
  "326": [("coaching", "Med", "reported", "DC Will Windham fired; LB coach Matthew Gregg is interim DC for the bowl.", AN),
          ("returning", "Low", "reported", "HC GJ Kinne expects QB Brad Jackson to play.", AN),
          ("injury", "Low", "tracker", "S Jayden Lawton last played Week 9.", AN)],
 },
 # 8. Puerto Rico
 "401874409": {
  "48": [("injury", "Low", "tracker", "LB Colin Gallagher out (hasn't played since Week 7; 42 tackles, 3.5 sacks).", CV)],
  "193": [("injury", "High", "tracker", "QB David McComb (team's season passing leader) and backup Caleb Heavner out; freshman Drew Bellisari has taken over. Trackers conflict on McComb (injured vs. portal).", AN)],
 },
 # 9. Cure
 "401874410": {
  "2649": [("motivation", "Low", "confirmed", "MAC champions (first since 2022); a win ties the program record of 12 victories.", ("Toledo Athletics", "https://utrockets.com/news/2026/12/6/toledo-football-to-face-georgia-southern-in-staffdna-cure-bowl", "2026-12-06"))],
  "290": [],
 },
 # 10. Independence
 "401874411": {
  "9": [("injury", "Med", "reported", "WR Omarion Miller will miss the bowl (Dillingham); he also missed the last two regular-season games.", AN),
        ("portal", "Low", "reported", "Backup QB Cutter Boley plans to enter the portal and hasn't been at bowl practice.", AN),
        ("injury", "Low", "tracker", "CB Rodney Bimage out (season-ending injury, Week 10).", AN)],
  "264": [("injury", "Low", "confirmed", "RB Quaid Carr won't be cleared to play.", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/uw-football-washington-huskies-2nd-160030409.html", None)),
          ("motivation", "Low", "reported", "Fisch says no players are expected to opt out (trackers still list S Alex McLaughlin and RT Drew Azzopardi as possible).", YT)],
 },
 # 11. New Orleans
 "401874412": {
  "309": [("coaching", "Med", "reported", "DC Jim Salgado left for Temple; HC Michael Desormeaux will call the defense.", AN),
          ("portal", "Med", "tracker", "CB Brent Gordon Jr., TE Caden Jensen, DT Ashton Wright and RB JJ Garner in the portal.", AN),
          ("injury", "Low", "tracker", "S Lake Bates (since Week 12) and RB Anthony Reagan (since Week 10) out.", AN)],
  "55": [("portal", "High", "tracker", "Starting QB Caden Creel (2,852 pass yds, also leading rusher) in the transfer portal.", AN),
         ("coaching", "Low", "reported", "DC Brian Williams hired by Memphis but stays with Jax State through the bowl.", AN),
         ("injury", "Low", "tracker", "CB Tre'Quon Fagans and RT Cam Stancil injured (already missing late in the season).", AN)],
 },
 # 12. Armed Forces
 "401874413": {
  "2636": [("coaching", "High", "reported", "HC Jeff Traylor left for Baylor; DC Jess Loepp is interim. OC Rick Bowie also left (Marshall).", AN),
           ("injury", "Med", "tracker", "Leading WR David Amador missed the AAC title game; status unclear.", YT),
           ("portal", "Low", "tracker", "OT A'Marion Breland and S Cam Upshaw Jr. listed in the portal.", YT)],
  "2005": [("injury", "Low", "tracker", "QB Liam Szarka lost for the season earlier; Evan Medders has been starting (already reflected in late-season stats).", YT)],
 },
 # 13. Poinsettia
 "401915245": {
  "24": [("coaching", "Med", "reported", "DC Kris Richard fired; LB coach Andy Thompson and S coach Kodi Whitfield share DC duties.", AN),
         ("injury", "Low", "tracker", "IOL Simione Pale (since Week 12), LB Matt Rose and CB Brandon Nicholson (since Week 4) out.", CV)],
  "204": [("injury", "Med", "reported", "Starting QB Braden Atkinson injured but recently began throwing; Maalik Murphy starts if he can't.", AN),
          ("motivation", "Low", "confirmed", "HC JaMarcus Shephard expects no opt-outs; every player attended the first bowl meeting.", ("Top Tier State", "https://www.toptierstate.net/articles/jamarcus-shephard-says-100-of-beavers-are-bowl-bound-anticipates-no-opt-outs", None))],
 },
 # 14. Frisco
 "401874414": {
  "2335": [("injury", "Med", "tracker", "RB Kam Davis (1,014 rush yds) banged up in the title game; Action Network also lists him as a potential portal entry.", CV),
           ("injury", "Low", "tracker", "LB Lorenzo Payne and CB Myke Gunn missed the conference title game.", CV)],
  "167": [("coaching", "High", "reported", "HC Jason Eck left for TCU; DC Spence Nowinsky is interim head coach.", AN),
          ("injury", "Med", "tracker", "EDGE Darren Agu (conference Defensive Player of the Year) missed the title game; C Kaden Robnett out (season, Week 9).", CV)],
 },
 # 15. New Mexico Bowl
 "401874415": {
  "2751": [("returning", "Med", "tracker", "QB Tyler Hughes (team's passing and rushing leader) missed the final 3 games; reportedly ready for the bowl.", CV),
           ("portal", "Med", "tracker", "DE Esaia Bogar entering the portal; listed as not playing.", AN),
           ("injury", "Low", "tracker", "LG Kalvin Janssen and TE Jake Wilson missed the finale.", AN)],
  "2655": [],
 },
 # 16. Hawai'i
 "401874416": {
  "21": [("injury", "Low", "tracker", "S Josh Hunter and WR Bert Emanuel Jr. out for the season.", CV)],
  "2439": [("opt-out", "Med", "reported", "LB Elias Rudolph will skip the bowl and transfer (Mullen confirmed); the only UNLV opt-out so far.", AN),
           ("injury", "Low", "tracker", "S Tre Fulton (since Week 7) and WR DeAngelo Irvin (since Week 2) out.", CV)],
 },
 # 17. Pinstripe
 "401874417": {
  "258": [("injury", "Low", "tracker", "CB Omillio Agard (ACL, Week 5) and LB Maddox Marcellus out.", ("Blue Chip Analytics tracker", "https://bluechipanalytics.com/college-football/opt-outs/", "2026-12-10")),
          ("opt-out", "Low", "tracker", "RG Makilan Thomas and LT McKale Boley listed as potential opt-outs.", YT)],
  "77": [("injury", "Med", "reported", "QB Aidan Chiles (team's passing leader) out since Oct 31 (upper body); bowl status unknown. Nicco Marchiol expected to start.", ("Sports Illustrated", "https://www.si.com/college/virginia/which-northwestern-players-could-give-uva-the-most-trouble-in-the-pinstripe-bowl-01m9sdf763fm", None)),
         ("coaching", "Med", "reported", "OC Chip Kelly left for Oregon; Jerry Neuheisel promoted to play-caller.", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/northwestern-heads-pinstripe-bowl-vs-132058855.html", None))],
 },
 # 18. Fenway
 "401874418": {
  "256": [("injury", "Med", "tracker", "LT DJ Fox out (season-ending, Week 11); slot WR Braeden Wisloski missed the finale.", AN),
          ("portal", "Med", "tracker", "WR Michael Scott in the portal.", AN)],
  "221": [("injury", "High", "reported", "Starting QB Mason Heintschel out for the season (knee, October); Holden Geriner or freshman Corey Dailey to start.", AN),
          ("coaching", "Med", "reported", "DC Cory Sanders hired by Arkansas; LB coach Joe Bowen promoted to DC.", AN),
          ("portal", "Low", "tracker", "DL Jaeden Moore plans to enter the portal.", AN)],
 },
 # 19. Duke's Mayo
 "401874419": {
  "356": [("injury", "High", "confirmed", "QB Katin Houser (2,449 yds, 20 TD) out with a fractured hand. With Michael Clayton II portal-bound, only Carson Boyd and Dane Eisenmenger are available.", ("The Daily Illini", "https://dailyillini.com/sports-stories/mens-sports/football/2026/12/09/houser-bailey-scott-out-mayo-bowl/", "2026-12-09")),
          ("opt-out", "High", "confirmed", "DBs Matthew Bailey and Xavier Scott opting out for the 2027 NFL Draft.", ("The Daily Illini", "https://dailyillini.com/sports-stories/mens-sports/football/2026/12/09/houser-bailey-scott-out-mayo-bowl/", "2026-12-09")),
          ("injury", "Low", "confirmed", "TE Kaden Feagin ruled out after surgery (Bielema).", ("NBC Chicago", "https://www.nbcchicago.com/news/local/illinois-stars-katin-houser-matthew-bailey-wont-play-in-dukes-mayo-bowl/4027607/", None))],
  "153": [("motivation", "Med", "reported", "Belichick's starters reportedly bypassing opt-outs; WR Jordan Shipp and LB Derek McDonald say they'll play.", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/north-carolina-set-massive-advantage-173025623.html", None))],
 },
 # 20. 68 Ventures
 "401874420": {
  "276": [("injury", "Med", "tracker", "WR Adrian Norton out since Week 12 (271 rec yds).", CV),
          ("coaching", "Low", "tracker", "OC fired midseason; Gunter Brewer called plays for the final two games.", CV)],
  "2117": [("injury", "Med", "tracker", "Angel Flores (team's leading rusher; listed as QB by trackers) lost for the year in Week 7. Already reflected in late-season stats.", CV),
           ("injury", "Low", "tracker", "WR Langston Lewis (team's receiving leader) out since Week 8; trackers disagree whether injury or suspension.", CV),
           ("portal", "Low", "tracker", "CB Jaion Jackson, S Justin Taylor, DT Jaxon Cherry listed as potential portal entries.", AN)],
 },
 # 21. Cactus
 "401874422": {
  "135": [("portal", "High", "reported", "Starting QB Drake Lindsey (2,310 yds, 15 TD) entering the portal; out. Senior Max Shikenjanski likely starts.", YT),
          ("opt-out", "Med", "tracker", "OL Greg Johnson declared for the NFL Draft; most trackers say bowl status unclear (Covers lists him out).", CV),
          ("coaching", "Low", "reported", "OC Greg Harbaugh fired in mid-November; TE coach Eric Koehler calls plays.", AN)],
  "2116": [("portal", "Med", "reported", "Starting CB Antione Jackson plans to enter the portal; not expected to play.", YT),
           ("motivation", "Low", "reported", "Scott Frost hasn't named a starting QB (Alonza Barnett III, Keyone Jenkins or freshman Rocco Marriott).", YT)],
 },
 # 22. Military
 "401874423": {
  "349": [],
  "259": [("opt-out", "Med", "confirmed", "DT Kemari Copeland won't play (NFL prep), Franklin announced; one outlet reports five Hokies out in total.", ("247Sports", "https://247sports.com/college/virginia-tech/article/virginia-tech-dt-kemari-copeland-opt-out-military-bowl-2026-294204309/", None)),
          ("returning", "Low", "reported", "LT Justin Terry, RG Montavious Cunningham and RB Marcellous Hawkins could return from injury.", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/notes-quotes-james-franklins-dec-170002947.html", "2026-12-06"))],
 },
 # 23. Holiday
 "401915453": {
  "150": [("injury", "Low", "tracker", "DE Tyshon Reed hurt in the finale; CB Kyon Loud missed the last two games; LB Luke Mergott out for the year.", CV),
          ("portal", "Low", "tracker", "DT David Anderson in the portal.", CV)],
  "12": [("portal", "Med", "tracker", "TE Tyler Powell, WR Rodney Gallagher III and WR Jordan McCord III listed in the portal.", CV),
         ("injury", "Low", "tracker", "WRs Tre Spivey (since Week 5) and RJ Mosley (since Week 9) out.", CV)],
 },
 # 24. Birmingham
 "401874424": {
  "151": [],
  "2579": [("opt-out", "High", "tracker", "DE Dylan Stewart listed as a declared opt-out.", AN),
           ("returning", "Med", "reported", "QB LaNorris Sellers says he'll play; Cutter Woods starts if he can't.", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/shane-beamer-plans-handle-south-233104092.html", None)),
           ("injury", "Med", "reported", "RB Matt Fuller and WR Nyck Harbor (surgery) unlikely to play (Beamer).", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/shane-beamer-plans-handle-south-233104092.html", None))],
 },
 # 25. Pop-Tarts
 "401874425": {
  "197": [("opt-out", "High", "reported", "QB Drew Mestemaker (3,926 yds, 34 TD) opting out for the 2027 NFL Draft; freshman Broderick Vehrs (11/16, 105 yds this season) expected to start.", ("Heavy", "https://heavy.com/sports/college-football/clemson-tigers/oklahoma-state-loses-its-star-passer-ahead-of-the-pop-tarts-bowl-leaving-clemson-with-2-huge-questions/", None)),
          ("injury", "Low", "tracker", "RB Caleb Hawkins (hand) missed the 2nd half of the finale; S Evan Jackson didn't play in it.", AN)],
  "228": [("opt-out", "Med", "confirmed", "Swinney: Ashton Hampton and Will Heldt out (going pro), plus four injury absences including RB Jarvis Green.", ("The Clemson Insider", "https://www.theclemsoninsider.com/2026/12/15/swinney-announces-pro-opt-outs-for-pop-tarts-bowl/", "2026-12-15")),
          ("injury", "Low", "reported", "Former walk-on Trent Pearman makes a 3rd straight start; Tait Reynolds (season passing leader) out for the year, Chris Vizzina in the portal.", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/latest-opt-outs-injuries-clemson-193105943.html", None))],
 },
 # 26. Alamo
 "401874426": {
  "248": [("injury", "Med", "tracker", "QB Conner Weigman (season passing leader) hasn't played since Week 11; Fritz says he wants to play if healthy.", AN),
          ("opt-out", "Low", "tracker", "TE Patrick Overmyer, C Anthony Boswell and CB Jalen Mayo listed as potential opt-outs.", AN)],
  "2483": [("injury", "Med", "confirmed", "QB Dante Moore won't be cleared (concussion); Dylan Raiola, the season passing leader, starts.", ("247Sports", "https://247sports.com/college/oregon/article/dylan-raiola-will-start-the-alamo-bowl-for-oregon-dante-moore-yet-to-be-cleared-for-action-294432299/", "2026-12-15")),
           ("opt-out", "Low", "tracker", "TE Jamari Johnson, DE Matayo Uiagalelei and DT Bear Alexander listed as potential opt-outs.", AN)],
 },
 # 27. Gator
 "401874427": {
  "97": [("injury", "High", "reported", "Starting QB Lincoln Kienholz (2,889 yds, 21 TD) out; Davin Wydner likely starts.", AN),
         ("opt-out", "High", "reported", "EDGE Clev Lubin, WR Tre Richardson (receiving leader), LB Ben Perry, CB Tayon Holloway and G Eryx Daugherty not playing; ~8 key starters out as of Dec 10.", AN),
         ("injury", "Med", "tracker", "RB Isaac Brown (rushing leader) needs surgery; TE Jaleel Skinner out for the year; S Antonio Watts sidelined.", AN)],
  "2": [("motivation", "Med", "reported", "Golesh expects no opt-outs and a full roster.", ("247Sports", "https://247sports.com/college/louisville/article/watch-jeff-brohm-alex-golesh-preview-louisville-vs-auburn-in-gator-bowl-294225447/", None)),
        ("portal", "Low", "reported", "QB Locklan Hewlett and RB Bryson Washington plan to enter the portal in January.", AN)],
 },
 # 28. Music City
 "401874428": {
  "213": [("opt-out", "High", "reported", "LB Tony Rojas declared for the draft; expected to opt out.", ("On3", "https://www.on3.com/teams/kentucky-wildcats/news/penn-state-tony-rojas-nfl-draft-music-city-bowl/", None)),
          ("opt-out", "Med", "confirmed", "TE Andrew Rappleyea opting out (NFL Draft); CB Audavion Collins also not expected to play.", ("Sports Illustrated", "https://www.si.com/college/pennstate/football/penn-state-roster-tracker-for-music-city-bowl-opt-outs-decisions-injuries", None)),
          ("injury", "Med", "confirmed", "C Brock Riker and RG Cooper Cousins out with injuries (Campbell).", ("Sharon Herald", "https://www.sharonherald.com/pennsylvania/news/injuries-to-sideline-two-penn-state-linemen-for-bowl-game/article_22135523-99cb-5db1-8f1b-1fef28d7a9e3.html", None))],
  "96": [("opt-out", "Med", "tracker", "LT Lance Heard listed as an opt-out by two trackers.", AN),
         ("injury", "Low", "tracker", "RB CJ Baxter (ankle) missed the finale.", AN)],
 },
 # 30. ReliaQuest
 "401874429": {
  "57": [("injury", "Med", "tracker", "OT Emeka Ugorji out since Week 11; LB Jaden Robinson since Week 7.", CV),
         ("opt-out", "Low", "tracker", "RB Jadan Baugh and WR Eric Singleton listed as potential opt-outs.", AN)],
  "158": [("motivation", "Low", "confirmed", "Rhule: no players have opted out.", ("KSNB", "https://www.ksnblocal4.com/2026/12/11/rhule-praises-bowl-accommodations-outlines-huskers-plans-florida-matchup/", "2026-12-11")),
          ("coaching", "Low", "reported", "QB coach Glenn Thomas keeps calling plays (interim OC since Holgorsen was fired Nov 7); new OC Pryce Tracy starts after the bowl.", ("Daily Nebraskan", "https://www.dailynebraskan.com/sports/football/rhule-rundown-pryce-tracy-look-at-florida-reliaquest-bowl/article_390a3be7-bfa2-4a67-89c0-0721f67eb7ef.html", None))],
 },
 # 31. Sun
 "401874396": {
  "2567": [("injury", "High", "reported", "QB Kevin Jennings (3,514 yds, 28 TD) wants to play but has an ankle injury; no decision yet (Lashlee).", AN),
           ("injury", "Low", "tracker", "RG Addison Nichols missed the last two games; S Tyren Polley Jr. out (torn pec). RB Kendrick Raphael doubtful or possible opt-out.", AN)],
  "26": [("injury", "Med", "tracker", "QB Nico Iamaleava out for the season; Ty Dieffenbach (season passing leader, hip issue late) started the title game.", AN),
         ("injury", "Low", "tracker", "WR Mikey Matthews and RT Hall Schmidt out (season-ending).", AN)],
 },
 # 32. Las Vegas
 "401874430": {
  "30": [("opt-out", "Med", "tracker", "DL Jide Abasiri and OT Elijah Paige opting out for the NFL Draft.", CV),
         ("injury", "Low", "tracker", "LG Hayden Treter out (season-ending).", CV)],
  "145": [("portal", "Med", "confirmed", "RB Makhi Frazier, OL Enoch Wangoy, LB Ja'Michael Garrett and OL Jalan Chapman headed to the portal; won't play (Golding).", ("Sports Illustrated", "https://www.si.com/college/olemiss/football/pete-golding-reveals-opt-outs-and-injuries-for-ole-miss-in-las-vegas-bowl", None)),
          ("returning", "Med", "confirmed", "Starting LB Keaton Thomas and S Edwin Joseph rehabbing (ankle surgeries) with the goal of playing; WR Traylon Ray out (knee).", ("Sports Illustrated", "https://www.si.com/college/olemiss/football/pete-golding-reveals-opt-outs-and-injuries-for-ole-miss-in-las-vegas-bowl", None)),
          ("opt-out", "Med", "reported", "DL Will Echoles (projected 1st-rounder) status unsettled: reports conflict on whether he'll play. QB Trinidad Chambliss says he's '100%' playing.", AN)],
 },
 # 33. Texas Bowl
 "401874431": {
  "239": [("portal", "High", "reported", "QB DJ Lagway entering the portal and opting out; Nate Bennett and others competing to start.", ("SicEm365", "https://sicem365.com/s/22596/dj-lagway-to-enter-transfer-portal-opt-out-of-texas-bowl", None)),
          ("coaching", "High", "reported", "HC Dave Aranda fired midseason; DC Joe Klanderman is interim and coaches the bowl.", AN)],
  "142": [("opt-out", "High", "reported", "QB Austin Simmons (3,078 yds, 28 TD) skipping for the NFL Draft; sophomore Matt Zollers expected to start.", ("Bleacher Report", "https://bleacherreport.com/articles/25544595-notable-college-football-players-sitting-out-2026-bowl-games", None)),
          ("opt-out", "Med", "tracker", "LT Cayden Green declared for the NFL Draft.", CV)],
 },
 # 37. Citrus
 "401874432": {
  "201": [("opt-out", "Med", "reported", "Possible opt-outs pending, none announced: DT David Stone, DE PJ Adebawore, S Peyton Bowen, TE Rocky Beers, WR Isaiah Sategna. QB John Mateer (final college game) expected to play.", ("Yahoo Sports", "https://sports.yahoo.com/college-football/articles/4-key-oklahoma-opt-decisions-153459427.html", None)),
          ("injury", "Low", "tracker", "RT E'Marion Harris and S Reggie Powers haven't played since Week 12.", CV)],
  "275": [("injury", "Med", "tracker", "LT Kevin Heywood (knee, season-ending) and S Matthew Jung (Week 11) out; CB Javan Robinson missed the last two games.", CV)],
 },
 # 38. First Responder
 "401874433": {
  "235": [("portal", "High", "tracker", "QB Marcus Stokes (3,307 yds, 30 TD) in the transfer portal; bowl status not confirmed.", AN),
          ("coaching", "Med", "reported", "DC Lance Guidry and special-teams coordinator Tim Conner fired.", AN),
          ("injury", "Low", "tracker", "S Ahmere Foster and TE Hunter Tipton injured (Tipton also accepted a Senior Bowl invite).", AN)],
  "2348": [("coaching", "High", "reported", "HC Sonny Cumbie left for New Mexico; special-teams coordinator Dan Sharp is interim head coach.", AN),
           ("opt-out", "Med", "tracker", "TE Eli Finley declaring for the NFL Draft.", AN)],
 },
 # 39. Arizona Bowl
 "401923399": {
  "195": [("injury", "Med", "tracker", "QB Nick Poulos (season passing leader) hurt in the finale; freshman Levi Davis played the final three quarters. Bowl status not reported.", CV)],
  "2449": [("injury", "Low", "tracker", "RB DJ Scott (missed title game) and S Jaylin Crumby (since Week 12) out.", CV)],
 },
 # 40. Liberty Bowl
 "401874395": {
  "66": [("motivation", "Low", "reported", "HC Jimmy Rogers expects most of the roster available; nothing concerning on opt-outs.", ("247Sports", "https://247sports.com/college/iowa-state/article/iowa-state-cyclone-alert-am-tuesday-december-8-iowa-state-bowl-opt-outs-iowa-state-basketball-net-ranking-this-week-in-big-12-basketball-294057948/", "2026-12-08"))],
  "99": [("injury", "High", "reported", "QB Sam Leavitt (3,250 yds) listed as questionable.", AN),
         ("coaching", "Med", "reported", "OC Charlie Weis Jr. left for Alabama and DC Blake Baker for Ohio State.", AN),
         ("injury", "Low", "tracker", "WR Winston Watkins (thumb) missed the last two games; LB Whit Weeks (out since Week 4) entering the draft.", AN)],
 },
 # CFP quarterfinals: known teams only
 "401874299": {"254": [("motivation", "Med", "reported", BYE_TEXT, BYE)]},
 "401874320": {"87": [("returning", "Med", "confirmed", "Freeman expects all six injured players, including LB Drayk Bowen and DJ McKinney (ankles), back for the Cotton Bowl.", ("On3", "https://www.on3.com/teams/notre-dame-fighting-irish/news/notre-dame-fighting-irish-football-injury-update-december-6-2026/", "2026-12-06")),
                   ("motivation", "Med", "reported", BYE_TEXT, BYE)]},
 "401874321": {"154": [("motivation", "Med", "reported", BYE_TEXT, BYE)]},
 "401874342": {"61": [("motivation", "Med", "reported", BYE_TEXT, BYE)]},
}


def main():
    p = ROOT / "data" / "factors.json"
    f = json.loads(p.read_text())
    bowls = json.loads((ROOT / "data" / "bowls.json").read_text())
    games = {g["id"]: g for g in bowls["games"]}
    problems = 0
    for gid, teams in G.items():
        g = games.get(gid)
        if not g:
            print("!! unknown game", gid); problems += 1; continue
        ids = {t.get("id") for t in g["teams"]}
        out = {}
        for tid, items in teams.items():
            if tid not in ids:
                print("!! team", tid, "not in", g["name"], ids); problems += 1
            out[tid] = {"items": [
                {"type": t, "impact": imp, "status": st, "text": txt, "source_name": src[0], "source_url": src[1], "source_date": src[2]}
                for (t, imp, st, txt, src) in items]}
        f["games"][gid] = {"last_researched": TS, "teams": out}
    if problems:
        raise SystemExit(f"{problems} problems; not written")
    p.write_text(json.dumps(f, indent=2, ensure_ascii=False) + "\n")
    print("researched games now:", len(f["games"]))


if __name__ == "__main__":
    main()
