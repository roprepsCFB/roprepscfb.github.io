/* =========================================================
   LEAGUE DATA — edit this file to update the whole website.
   ---------------------------------------------------------
   • Change league name / links in LEAGUE.
   • Add staff & players in each team's "ad" (athletic director) / "coach" (head coach) / "roster".
   • Enter scores in GAMES: set homeScore and awayScore
     (leave them as null for games not played yet).
   Standings, records and team pages update automatically.
   ========================================================= */

const LEAGUE = {
  name: "RoPreps",
  fullName: "RoPreps College Football League",
  season: "Season 41",
  tagline: "Eight programs. Two conferences. One championship.",
  discord: "https://discord.gg/2jkZd3UTd", // Discord invite link
  robloxGame: "https://www.roblox.com/games/78511987983083/Official-CFB-Hub",
  currentWeek: 1,
  scheduleReleased: false // set to true to show the games below; false shows "Coming soon" everywhere
};

const CONFERENCES = {
  west: "West Conference",
  east: "East Conference"
};

const TEAMS = {
  ORST: {
    school: "Oregon State", mascot: "Beavers", conf: "west",
    logo: "images/logos/oregon-state.png",
    primary: "#DC4405", secondary: "#111111",
    ad: "Im$0GTB", coach: "Coach Workhouse", roster: []
  },
  SDSU: {
    school: "San Diego State", mascot: "Aztecs", conf: "west",
    logo: "images/logos/san-diego-state.png",
    primary: "#A6192E", secondary: "#111111",
    ad: "imdrenchedwitslizzy", coach: "TBD", roster: []
  },
  WSU: {
    school: "Washington State", mascot: "Cougars", conf: "west",
    logo: "images/logos/washington-state.png",
    primary: "#981E32", secondary: "#5E6A71",
    ad: "t11", coach: "light (@pxerzc)", roster: []
  },
  BSU: {
    school: "Boise State", mascot: "Broncos", conf: "west",
    logo: "images/logos/boise-state.png",
    primary: "#0033A0", secondary: "#D64309",
    ad: "irunit", coach: "Milly$taxks", roster: []
  },
  LOU: {
    school: "Louisville", mascot: "Cardinals", conf: "east",
    logo: "images/logos/louisville.png",
    primary: "#C8102E", secondary: "#111111",
    ad: "fastmoney", coach: "TBD", roster: []
  },
  VT: {
    school: "Virginia Tech", mascot: "Hokies", conf: "east",
    logo: "images/logos/virginia-tech.png",
    primary: "#861F41", secondary: "#E5751F",
    ad: "nez (@MiharasUser)", coach: "TBD", roster: []
  },
  CLEM: {
    school: "Clemson", mascot: "Tigers", conf: "east",
    logo: "images/logos/clemson.png",
    primary: "#F56600", secondary: "#522D80",
    ad: "brypai", coach: "TBD", roster: []
  },
  MIA: {
    school: "Miami", mascot: "Hurricanes", conf: "east",
    logo: "images/logos/miami.png",
    primary: "#F47321", secondary: "#005030",
    ad: "Cantguardre", coach: "king", roster: []
  }
};

/* Regular season — every team plays every other team once (7 weeks).
   Optional: add a date to any game, e.g. { week: 1, date: "2026-12-05", away: "SDSU", home: "ORST", ... }
   Example of a finished game: { week: 1, away: "SDSU", home: "ORST", awayScore: 21, homeScore: 28 } */
const GAMES = [
  // Week 1
  { week: 1, away: "SDSU", home: "ORST", awayScore: null, homeScore: null },
  { week: 1, away: "MIA",  home: "WSU",  awayScore: null, homeScore: null },
  { week: 1, away: "CLEM", home: "BSU",  awayScore: null, homeScore: null },
  { week: 1, away: "VT",   home: "LOU",  awayScore: null, homeScore: null },
  // Week 2
  { week: 2, away: "ORST", home: "MIA",  awayScore: null, homeScore: null },
  { week: 2, away: "CLEM", home: "SDSU", awayScore: null, homeScore: null },
  { week: 2, away: "WSU",  home: "VT",   awayScore: null, homeScore: null },
  { week: 2, away: "LOU",  home: "BSU",  awayScore: null, homeScore: null },
  // Week 3
  { week: 3, away: "CLEM", home: "ORST", awayScore: null, homeScore: null },
  { week: 3, away: "VT",   home: "MIA",  awayScore: null, homeScore: null },
  { week: 3, away: "SDSU", home: "LOU",  awayScore: null, homeScore: null },
  { week: 3, away: "BSU",  home: "WSU",  awayScore: null, homeScore: null },
  // Week 4
  { week: 4, away: "ORST", home: "VT",   awayScore: null, homeScore: null },
  { week: 4, away: "LOU",  home: "CLEM", awayScore: null, homeScore: null },
  { week: 4, away: "BSU",  home: "MIA",  awayScore: null, homeScore: null },
  { week: 4, away: "WSU",  home: "SDSU", awayScore: null, homeScore: null },
  // Week 5
  { week: 5, away: "LOU",  home: "ORST", awayScore: null, homeScore: null },
  { week: 5, away: "BSU",  home: "VT",   awayScore: null, homeScore: null },
  { week: 5, away: "WSU",  home: "CLEM", awayScore: null, homeScore: null },
  { week: 5, away: "SDSU", home: "MIA",  awayScore: null, homeScore: null },
  // Week 6
  { week: 6, away: "ORST", home: "BSU",  awayScore: null, homeScore: null },
  { week: 6, away: "WSU",  home: "LOU",  awayScore: null, homeScore: null },
  { week: 6, away: "VT",   home: "SDSU", awayScore: null, homeScore: null },
  { week: 6, away: "MIA",  home: "CLEM", awayScore: null, homeScore: null },
  // Week 7
  { week: 7, away: "WSU",  home: "ORST", awayScore: null, homeScore: null },
  { week: 7, away: "SDSU", home: "BSU",  awayScore: null, homeScore: null },
  { week: 7, away: "MIA",  home: "LOU",  awayScore: null, homeScore: null },
  { week: 7, away: "CLEM", home: "VT",   awayScore: null, homeScore: null }
];

/* League news shown on the home page (newest first). */
const NEWS = [
  { date: "Dec 2, 2026", title: "Commitment Day", body: "Players announce which program they're committing to for the season. Join the Discord to follow along." },
  { date: "Dec 1, 2026", title: "Coaching positions open", body: "Head coach and coordinator spots are open for every team. Join the Discord to apply." }
];

/* =========================================================
   PLAYER STATS — season totals, one line per player.
   Only fill in the stats that apply; anything left out counts as 0.
   Fields:
     Passing:   passCmp, passAtt, passYds, passTD, passInt
     Rushing:   rushAtt, rushYds, rushTD
     Receiving: rec, recYds, recTD
     Defense:   tackles, sacks, defInt, forcedFumbles, defTD
   Example:
     { name: "Player1", team: "ORST", pos: "QB", passCmp: 18, passAtt: 25, passYds: 260, passTD: 3, passInt: 1, rushAtt: 4, rushYds: 22 },
     { name: "Player2", team: "MIA",  pos: "LB", tackles: 9, sacks: 2, defInt: 1 },
   ========================================================= */
const PLAYER_STATS = [
];

/* =========================================================
   PLAYER POSITIONS — box scores don't say what position someone plays,
   so list players here (name as it appears in the box score) to sort them
   into the Offense / Defense dropdowns on the Stats page.
   Players on a team's roster (TEAMS.XXX.roster) are picked up automatically.
   Offensive positions:
     Quarterback:    QB
     Running Back:   RB, HB, FB
     Tight End:      TE
     Wide Receiver:  WR
     Offensive Line: OL, LT, LG, C, RG, RT, OT, OG
   Defensive positions:
     Defensive Line: DL, DE, DT, NT, EDGE
     Linebacker:     LB, OLB, MLB, ILB
     Defensive Back: DB, CB
     Safety:         S, FS, SS
   Example:
     "lb2": "LB",
     "Tree": "DE",
   ========================================================= */
const PLAYER_POSITIONS = {
};

/* =========================================================
   AWARDS — fill in winner + team (team code like "CLEM") when decided.
   Leave winner as null to show "To Be Announced".
   Optional finalists: finalists: [{ name: "Player1", team: "ORST" }, { name: "Player2", team: "VT" }]
   ========================================================= */
const AWARDS_SEASON = "Season 41";

/* The top award — shown as the big featured card. */
const HEISMAN = { code: "HEISMAN", title: "Heisman", desc: "The most outstanding player in the league.", winner: null, team: null, finalists: [] };

const AWARD_GROUPS = [
  {
    name: "Offense",
    major: { code: "OPOTY", title: "Offensive Player of the Year", winner: null, team: null, finalists: [] },
    awards: [
      { code: "QBOTY",  short: "QB",  title: "Quarterback of the Year",       winner: null, team: null },
      { code: "RBOTY",  short: "RB",  title: "Running Back of the Year",      winner: null, team: null },
      { code: "TEOTY",  short: "TE",  title: "Tight End of the Year",         winner: null, team: null },
      { code: "WROTY",  short: "WR",  title: "Wide Receiver of the Year",     winner: null, team: null },
      { code: "SOLOTY", short: "SOL", title: "Solo Offensive Lineman of the Year", winner: null, team: null },
      { code: "OLOTY",  short: "OL",  title: "Offensive Lineman of the Year", winner: null, team: null }
    ]
  },
  {
    name: "Defense",
    major: { code: "DPOTY", title: "Defensive Player of the Year", winner: null, team: null, finalists: [] },
    awards: [
      { code: "SDLOTY", short: "SDL", title: "Solo Defensive Lineman of the Year", winner: null, team: null },
      // DLOTY goes to a whole team's defensive line — just set team (e.g. team: "CLEM")
      { code: "DLOTY",  short: "DL",  title: "Defensive Line of the Year", desc: "Awarded to an entire team's defensive line.", teamAward: true, team: null },
      { code: "LBOTY",  short: "LB",  title: "Linebacker of the Year",        winner: null, team: null },
      { code: "DBOTY",  short: "DB",  title: "Defensive Back of the Year",    winner: null, team: null },
      { code: "SOTY",   short: "S",   title: "Safety of the Year",            winner: null, team: null }
    ]
  },
  {
    name: "Special Honors",
    awards: [
      { code: "MAXWELL", short: "MAX", title: "Maxwell Award", desc: "College Football Player of the Year.", winner: null, team: null },
      { code: "MIPOTY",  short: "MIP", title: "Most Improved Player of the Year", desc: "The player who took the biggest leap this season.", winner: null, team: null }
    ]
  }
];

/* Players of the Week — add one line per week.
   Example: { week: 1, offense: { name: "Player1", team: "ORST" }, defense: { name: "Player2", team: "MIA" } } */
const WEEKLY_AWARDS = [
];

/* =========================================================
   TRANSACTIONS — newest can go anywhere; the page sorts by date.
   Types: "Signing", "Release", "Transfer", "Trade", "Hire", "Fire", "Suspension"
   Examples:
     { date: "2026-12-03", type: "Signing",  player: "Player1", pos: "QB", team: "ORST" },
     { date: "2026-12-03", type: "Release",  player: "Player2", pos: "WR", team: "MIA" },
     { date: "2026-12-04", type: "Transfer", player: "Player3", pos: "LB", from: "VT", team: "CLEM" },
     { date: "2026-12-04", type: "Trade",    teams: ["BSU", "SDSU"], receives: { BSU: ["Player4 (RB)"], SDSU: ["Player5 (DB)"] } },
     { date: "2026-12-05", type: "Hire",     player: "Coach1", role: "Head Coach", team: "LOU" },
     { date: "2026-12-05", type: "Fire",     player: "Coach2", role: "Offensive Coordinator", team: "WSU" },
     { date: "2026-12-06", type: "Suspension", player: "Player6", team: "VT", note: "1 game" },
   Any transaction can also have a note: "..."
   ========================================================= */
const TRANSACTIONS = [
];

/* =========================================================
   BOX SCORES — paste the game's final stats here, exactly as the game sends them.
   The site reads them and automatically:
     • fills in the score on the schedule (and the standings)
     • builds a full box score page for the game
     • adds every player's numbers to the season stats & leaders

   Copy this block for each game (keep the String.raw` and ` around the paste):

   { week: 1, text: String.raw`
FINAL: San Diego State Aztecs 14 @ Oregon State Beavers 21
Passing
SDSU player1 - 4/9, 71 yds, 0 TD, 1 INT
...
` },

   "week" is optional — if you leave it out, the site finds the matching game itself.
   Optional extras shown on the game report page:
     date: "2026-12-05", referee: "RefName", mvp: "PlayerName"
   ========================================================= */
const BOX_SCORES = [
  // Test game
  { text: String.raw`FINAL: Boise State Broncos 8 @ San Diego State Aztecs 7
San Diego State Aztecs  win 8-7
Passing
SAN trendmaker shine - 4/9, 71 yds, 0 TD, 1 INT
Boi keston - 4/9, 62 yds, 0 TD, 3 INT
Rushing
Boi coaserh - 1 car, 52 yds, 1 TD, long 52
Boi 警察票投 - 1 car, 47 yds, 0 TD, long 47
Boi watchstaxks - 2 car, 34 yds, 1 TD, long 20
SAN MillyStaxks - 8 car, 31 yds, 1 TD, long 20
Boi keston - 3 car, 20 yds, 0 TD, long 11
SAN wvt1 - 1 car, -1 yds, 0 TD, long 0
Receiving
SAN rdda - 1 rec, 43 yds, 0 TD, long 43
Boicoaserh - 1 rec, 24 yds, 0 TD, long 24
Boi FBG - 1 rec, 24 yds, 0 TD, long 24
SAN watchstaxks - 2 rec, 16 yds, 0 TD, long 9
Boi CickButtowski - 2 rec, 14 yds, 0 TD, long 14
SAN nez - 1 rec, 12 yds, 0 TD, long 12
Defense
SAN trendmaker shine - 4 tkl
SAN moody - 3 tkl
Boi coaserh - 2 tkl, 1 int, 1 pbu
Boi ブレイ - 2 tkl
SAN rdda - 2 tkl
SAN imsoslimeeee - 2 tkl, 1 sack
Boi MyAdressPubl1c - 2 tkl
Boi 警察票投 - 1 tkl
Boi djj - 1 tkl
SAN watchstaxks - 1 tkl, 1 int
SAN nez - 1 tkl, 2 int
SAN VirusStaxks - 1 tkl
SAN Josh - 1 tkl
SAN Jase - 1 tkl
Boi rixk faletutulu - 1 tkl
Boi tezmarieroyal - 1 tkl
SAN rackupcredit - 1 tkl
Kicking
Boi keston - FG 0/0, XP 0/0, 1 punts
Boi MillyStaxks - FG 0/0, XP 0/0, 1 punts
Offensive Line
Boi wisojuxs - 9 pancakes, 59 blocks, 0 sacks allowed
Boi FBG - 2 pancakes, 9 blocks, 0 sacks allowed
Boi CickButtowski - 0 pancakes, 6 blocks, 0 sacks allowed
SAN damn mikey - 0 pancakes, 6 blocks, 0 sacks allowed
Boi djj - 0 pancakes, 69 blocks, 0 sacks allowed
Boi 警察票投 - 0 pancakes, 9 blocks, 0 sacks allowed
Boi ブレイ - 0 pancakes, 19 blocks, 0 sacks allowed
SAN insertcheessybread - 0 pancakes, 3 blocks, 0 sacks allowed
SAN nez - 0 pancakes, 2 blocks, 0 sacks allowed
SAN watchstaxks - 0 pancakes, 8 blocks, 0 sacks allowed
SAN rackupcredit - 0 pancakes, 34 blocks, 0 sacks allowed
SAN MASS - 0 pancakes, 124 blocks, 0 sacks allowed
- Tree - 0 pancakes, 118 blocks, 0 sacks allowed
SAN VirusStaxks - 0 pancakes, 2 blocks, 0 sacks allowed
Boi MillyStaxks - 0 pancakes, 1 blocks, 0 sacks allowed
SAN Jos - 0 pancakes, 6 blocks, 0 sacks allowed` }
];

/* The abbreviations the game uses for each team (e.g. "MIA" in "MIA player - 4 tkl").
   If a box score's team isn't recognized, add the abbreviation the game uses here. */
const TEAM_ALIASES = {
  ORST: ["OSU", "ORS", "ORST", "Oregon State"],
  SDSU: ["SDS", "SDSU", "SD", "San Diego State"],
  WSU:  ["WSU", "WAS", "WSH", "Washington State"],
  BSU:  ["BSU", "BOI", "Boise State"],
  LOU:  ["LOU", "LVL", "UL", "Louisville"],
  VT:   ["VT", "VTU", "Virginia Tech"],
  CLEM: ["CLE", "CLEM", "CLM", "Clemson"],
  MIA:  ["MIA", "UM", "Miami"]
};
