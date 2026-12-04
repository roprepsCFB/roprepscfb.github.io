/* RoPreps CFB — builds every page from js/data.js */
(function () {
  const $ = (sel) => document.querySelector(sel);
  const played = (g) => g.homeScore !== null && g.awayScore !== null;
  const teamName = (code) => `${TEAMS[code].school} ${TEAMS[code].mascot}`;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const page = document.body.dataset.page || "home";
  const codes = Object.keys(TEAMS);

  /* Links are written without ".html" (clean URLs on GitHub Pages).
     When the site is opened straight from your computer (file://), add it back. */
  const LOCAL = location.protocol === "file:";
  const toFile = (href) => {
    if (!LOCAL || !href || /^(https?:|mailto:|#|javascript:)/.test(href)) return href;
    const m = href.match(/^(\.\/)?([a-z]*)([?#].*)?$/i);
    if (!m) return href;
    return (m[2] || "index") + ".html" + (m[3] || "");
  };
  const go = (href) => { location.href = toFile(href); };
  // Arrived via an old ".html" link or bookmark? Tidy the address bar (no reload).
  if (!LOCAL && /\.html$/.test(location.pathname)) {
    const clean = location.pathname.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");
    history.replaceState(null, "", clean + location.search + location.hash);
  }
  if (LOCAL) document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || a.target === "_blank") return;
    const raw = a.getAttribute("href"), fixed = toFile(raw);
    if (fixed !== raw) { e.preventDefault(); location.href = fixed; }
  }, true);
  const SCHEDULE_OUT = LEAGUE.scheduleReleased !== false;
  const comingSoon = (msg = "The schedule will be posted here once it's released.") =>
    `<div class="coming-soon"><strong>Coming soon</strong><span>${msg}</span></div>`;
  const weeks = [...new Set(GAMES.map((g) => g.week))].sort((a, b) => a - b);

  /* =========================================================
     SHARED LAYOUT: header, footer, team modal
     ========================================================= */
  const initials = (LEAGUE.name.match(/[A-Z]/g) || [LEAGUE.name[0]]).join("").slice(0, 3);
  const mark = (cls) => `<img class="${cls}" src="images/ropreps-logo.png" alt="${esc(LEAGUE.name)} logo">`;

  const NAV = [
    ["./", "Home", "home"], ["teams", "Teams", "teams"], ["standings", "Standings", "standings"],
    ["schedule", "Schedule", "schedule"], ["stats", "Stats", "stats"], ["awards", "Awards", "awards"], ["transactions", "Transactions", "transactions"]
  ];
  $("#site-header").outerHTML = `
    <header class="site-header">
      <div class="nav-bar">
        <div class="container header-inner">
          <a href="./" class="brand">${mark("brand-mark")}
            <span class="brand-text"><b>${esc(LEAGUE.name)}</b><small>College Football</small></span></a>
          <nav class="main-nav">
            ${NAV.map(([href, label, key]) => `<a href="${href}" class="${key === ({ team: "teams", game: "schedule" }[page] || page) ? "active" : ""}">${label}</a>`).join("")}
            <a href="${esc(LEAGUE.discord)}" class="nav-cta" target="_blank" rel="noopener">Join League</a>
          </nav>
          <button class="menu-toggle" aria-label="Menu"><span></span><span></span><span></span></button>
        </div>
      </div>
    </header>`;

  $("#site-footer").outerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-top">
          <a href="./" class="brand">${mark("brand-mark")}
            <span class="brand-text"><b>${esc(LEAGUE.name)}</b><small>College Football</small></span></a>
          <div class="footer-logos">${codes.map((c) => `<img src="${TEAMS[c].logo}" alt="${esc(teamName(c))}" title="${esc(teamName(c))}" data-team="${c}">`).join("")}</div>
        </div>
        <div class="footer-bottom">
          <span>&copy; ${new Date().getFullYear()} ${esc(LEAGUE.fullName)}</span>
          <span>A fan-made Roblox league. Not affiliated with the NCAA or any university.</span>
        </div>
      </div>
    </footer>`;

  if (!document.querySelector("link[rel=icon]")) document.head.insertAdjacentHTML("beforeend", `<link rel="icon" type="image/png" href="images/ropreps-logo.png">`);
  document.querySelectorAll("[data-league]").forEach((el) => { el.textContent = LEAGUE[el.dataset.league]; });
  document.querySelectorAll("[data-link]").forEach((el) => {
    const url = LEAGUE[el.dataset.link];
    el.href = url || "#";
    if (url && url !== "#") { el.target = "_blank"; el.rel = "noopener"; }
  });
  document.title = page === "home" ? LEAGUE.fullName : `${page[0].toUpperCase() + page.slice(1)} · ${LEAGUE.fullName}`;

  /* =========================================================
     BOX SCORES — read the game's pasted results (see BOX_SCORES in data.js)
     ========================================================= */
  const SECTION_MAP = { passing: "passing", rushing: "rushing", receiving: "receiving", defense: "defense", kicking: "kicking", "offensive line": "blocking", blocking: "blocking" };
  const UNIT_MAP = {
    passing:   { yds: "passYds", td: "passTD", tds: "passTD", int: "passInt", ints: "passInt" },
    rushing:   { car: "rushAtt", att: "rushAtt", yds: "rushYds", td: "rushTD", tds: "rushTD", long: "rushLong" },
    receiving: { rec: "rec", yds: "recYds", td: "recTD", tds: "recTD", long: "recLong" },
    defense:   { tkl: "tackles", tkls: "tackles", int: "defInt", ints: "defInt", pbu: "pbu", pbus: "pbu", sack: "sacks", sacks: "sacks", ff: "forcedFumbles", td: "defTD", tds: "defTD" },
    kicking:   { punts: "punts", punt: "punts" },
    blocking:  { pancakes: "pancakes", pancake: "pancakes", blocks: "blocks", block: "blocks", "sacks allowed": "sacksAllowed", "sack allowed": "sacksAllowed" }
  };
  const MAX_KEYS = new Set(["rushLong", "recLong"]);
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const wordInitials = (s) => String(s).split(/\s+/).map((w) => w[0] || "").join("").toUpperCase();
  const ALIASES = typeof TEAM_ALIASES !== "undefined" ? TEAM_ALIASES : {};

  // League team for a name or abbreviation used by the game (null if it isn't one of ours)
  function matchTeam(label) {
    const k = norm(label);
    if (!k) return null;
    for (const c of codes) if ([c, ...(ALIASES[c] || [])].map(norm).includes(k)) return c;
    for (const c of codes) {
      const school = norm(TEAMS[c].school);
      if (k === norm(teamName(c)) || k === school || (k.startsWith(school) && k.length > school.length + 2)) return c;
    }
    return null;
  }
  // How well an abbreviation like "LAR" fits a name like "Los Angeles Rams"
  function abbrFits(abbr, name) {
    const A = abbr.toUpperCase(), N = String(name).toUpperCase().replace(/[^A-Z0-9 ]/g, ""), flat = N.replace(/ /g, "");
    if (wordInitials(N) === A || flat.startsWith(A)) return 3;
    let i = 0;
    for (const ch of flat) if (ch === A[i]) i++;
    return i === A.length ? (flat[0] === A[0] ? 2 : 1) : 0;
  }
  function parseStatText(section, text) {
    const out = {}, map = UNIT_MAP[section] || {};
    text.split(/\s*,\s*/).forEach((tok) => {
      let m;
      if ((m = tok.match(/^(FG|XP)\s+(\d+)\s*\/\s*(\d+)$/i))) { const k = m[1].toLowerCase(); out[k + "m"] = +m[2]; out[k + "a"] = +m[3]; return; }
      if (section === "passing" && (m = tok.match(/^(\d+)\s*\/\s*(\d+)$/))) { out.passCmp = +m[1]; out.passAtt = +m[2]; return; }
      if ((m = tok.match(/^long\s+(-?\d+)$/i))) { if (map.long) out[map.long] = +m[1]; return; }
      if ((m = tok.match(/^(-?\d+(?:\.\d+)?)\s+(.+)$/))) {
        const key = map[m[2].toLowerCase().trim()];
        if (key) out[key] = (out[key] || 0) + Number(m[1]);
      }
    });
    return out;
  }
  function parseBox(entry, idx) {
    const raw = typeof entry === "string" ? entry : (entry && entry.text) || "";
    const box = { id: "g" + (idx + 1), week: entry && entry.week != null ? Number(entry.week) : null, away: null, home: null, rows: [], order: idx,
      date: entry && entry.date, mvp: entry && entry.mvp, referee: entry && entry.referee };
    const pending = [];
    let section = null;
    raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((line) => {
      const fin = line.match(/^FINAL:?\s*(.+?)\s+(\d+)\s*@\s*(.+?)\s+(\d+)\s*$/i);
      if (fin) { box.away = { name: fin[1].trim(), score: +fin[2] }; box.home = { name: fin[3].trim(), score: +fin[4] }; return; }
      const sec = SECTION_MAP[line.toLowerCase().replace(/:$/, "").trim()];
      if (sec) { section = sec; return; }
      const cut = line.lastIndexOf(" - ");
      if (!section || cut < 0) return;
      const who = line.slice(0, cut).trim(), m = who.match(/^(\S+)\s+(.+)$/);
      pending.push({ section, who, tag: m ? m[1] : "", rest: m ? m[2] : who, stats: parseStatText(section, line.slice(cut + 3)) });
    });
    if (!box.away) return box;
    box.away.code = matchTeam(box.away.name);
    box.home.code = matchTeam(box.home.name);

    // Work out which abbreviation (e.g. "MIA", "LAR") belongs to which side
    // Tags are usually all caps ("SAN"), but the game sometimes writes them like "Boi" —
    // accept those when they clearly fit one of the two team names.
    const tagOk = (t) => /^[A-Z0-9]{2,5}$/.test(t) ||
      (/^[A-Za-z0-9]{2,5}$/.test(t) && (matchTeam(t) || abbrFits(t, box.away.name) >= 3 || abbrFits(t, box.home.name) >= 3));
    const count = {};
    pending.forEach((p) => { if (tagOk(p.tag)) count[p.tag] = (count[p.tag] || 0) + 1; });
    const abbrs = Object.keys(count).filter((a) => count[a] >= 2);
    // Fix lines where the game dropped the space after the tag ("Boicoaserh" → "Boi" + "coaserh"),
    // but only when that player also shows up elsewhere with the tag.
    pending.forEach((p) => {
      if (abbrs.includes(p.tag)) return;
      const a = abbrs.find((x) => p.who.startsWith(x) && p.who.length > x.length + 1);
      const rest = a && p.who.slice(a.length);
      if (a && pending.some((q) => q.tag === a && q.rest === rest)) { p.tag = a; p.rest = rest; }
    });
    const sideOf = {};
    abbrs.forEach((a) => {
      const code = matchTeam(a);
      if (code && code === box.away.code) sideOf[a] = "away";
      else if (code && code === box.home.code) sideOf[a] = "home";
      else {
        const fa = abbrFits(a, box.away.name), fh = abbrFits(a, box.home.name);
        sideOf[a] = fa > fh ? "away" : fh > fa ? "home" : null;
      }
    });
    if (abbrs.length === 2) {
      const [x, y] = abbrs;
      if (sideOf[x] && (!sideOf[y] || sideOf[y] === sideOf[x])) sideOf[y] = sideOf[x] === "away" ? "home" : "away";
      else if (sideOf[y] && !sideOf[x]) sideOf[x] = sideOf[y] === "away" ? "home" : "away";
    }
    abbrs.forEach((a) => { if (sideOf[a]) box[sideOf[a]].abbr = a; });

    box.rows = pending.map((p) => {
      const side = abbrs.includes(p.tag) ? sideOf[p.tag] : null;
      const known = abbrs.includes(p.tag);
      return {
        section: p.section, stats: p.stats, side,
        name: known ? p.rest : p.who.replace(/^-\s*/, ""),
        abbr: known ? p.tag : "",
        team: side ? box[side].code : (known ? matchTeam(p.tag) : null)
      };
    });
    return box;
  }

  const BOXES = (typeof BOX_SCORES !== "undefined" ? BOX_SCORES : []).map(parseBox).filter((b) => b.away && b.home);
  // Link each box score to the schedule and fill in the final score
  BOXES.forEach((b) => {
    const a = b.away.code, h = b.home.code;
    if (!a || !h) return;
    const g = GAMES.find((x) => !x.box && (b.week == null || x.week === b.week) &&
      ((x.away === a && x.home === h) || (x.away === h && x.home === a)));
    if (!g) return;
    b.id = `w${g.week}-${g.away}-${g.home}`.toLowerCase(); g.box = b.id; b.game = g; b.week = g.week; if (!b.date && g.date) b.date = g.date;
    if (!played(g)) {
      g.awayScore = g.away === a ? b.away.score : b.home.score;
      g.homeScore = g.home === h ? b.home.score : b.away.score;
    }
  });
  const boxById = Object.fromEntries(BOXES.map((b) => [b.id, b]));
  const toDate = (v) => new Date(String(v).length === 10 ? v + "T12:00:00" : v);
  const shortDate = (v) => { const d = toDate(v); return isNaN(d) ? String(v) : d.toLocaleDateString("en-US", { month: "short", day: "numeric" }); };
  const fullDate = (v) => { const d = toDate(v); return isNaN(d) ? String(v) : d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }); };
  const gameDate = (g) => g.date || (g.box && boxById[g.box] && boxById[g.box].date) || null;

  // Season totals per player: box scores + anything typed into PLAYER_STATS
  const PLAYERS = (() => {
    const map = new Map();
    const add = (p, k, v) => { p[k] = MAX_KEYS.has(k) ? Math.max(p[k] ?? -Infinity, v) : (p[k] || 0) + v; };
    const get = (name, team) => {
      // One line per player per team (the game sometimes lists the same name on both sides)
      const key = String(name).trim().toLowerCase() + "|" + (team || "");
      if (!map.has(key)) map.set(key, { name: String(name).trim(), team: team || null, pos: "", games: new Set(), gp: 0 });
      return map.get(key);
    };
    BOXES.forEach((b) => b.rows.forEach((r) => {
      const p = get(r.name, r.team);
      p.games.add(b.id);
      Object.entries(r.stats).forEach(([k, v]) => add(p, k, v));
    }));
    (typeof PLAYER_STATS !== "undefined" ? PLAYER_STATS : []).forEach((s) => {
      if (!s || !s.name) return;
      const p = get(s.name, s.team);
      if (s.pos) p.pos = s.pos;
      Object.entries(s).forEach(([k, v]) => { if (typeof v === "number") add(p, k, v); });
    });
    const POS = {};
    codes.forEach((c) => (TEAMS[c].roster || []).forEach((r) => { if (r && r.name && r.position) POS[String(r.name).trim().toLowerCase()] = r.position; }));
    Object.entries(typeof PLAYER_POSITIONS !== "undefined" ? PLAYER_POSITIONS : {}).forEach(([k, v]) => (POS[k.trim().toLowerCase()] = v));
    return [...map.values()].map((p) => {
      p.gp = (p.gp || 0) + p.games.size;
      if (!p.pos) p.pos = POS[p.name.toLowerCase()] || "";
      p.pos = String(p.pos).toUpperCase();
      return p;
    });
  })();

  /* =========================================================
     RECORDS
     ========================================================= */
  const REC = {};
  codes.forEach((c) => (REC[c] = { w: 0, l: 0, t: 0, cw: 0, cl: 0, pf: 0, pa: 0, gp: 0, results: [], streak: "–" }));
  GAMES.filter(played).sort((a, b) => a.week - b.week).forEach((g) => {
    const sameConf = TEAMS[g.home].conf === TEAMS[g.away].conf;
    [[g.home, g.homeScore, g.awayScore], [g.away, g.awayScore, g.homeScore]].forEach(([code, us, them]) => {
      const r = REC[code];
      r.pf += us; r.pa += them; r.gp++;
      if (us > them) { r.w++; if (sameConf) r.cw++; r.results.push("W"); }
      else if (us < them) { r.l++; if (sameConf) r.cl++; r.results.push("L"); }
      else { r.t++; r.results.push("T"); }
    });
  });
  Object.values(REC).forEach((r) => {
    if (!r.results.length) return;
    const last = r.results[r.results.length - 1];
    let n = 0;
    for (let i = r.results.length - 1; i >= 0 && r.results[i] === last; i--) n++;
    r.streak = last + n;
  });
  const recStr = (c) => `${REC[c].w}-${REC[c].l}${REC[c].t ? "-" + REC[c].t : ""}`;
  const pct = (r) => { const g = r.w + r.l + r.t; return g ? (r.w + r.t * 0.5) / g : 0; };
  const sortedConf = (conf) => codes.filter((c) => TEAMS[c].conf === conf).sort((a, b) => {
    const ra = REC[a], rb = REC[b];
    return pct(rb) - pct(ra) || (rb.cw - rb.cl) - (ra.cw - ra.cl) ||
      (rb.pf - rb.pa) - (ra.pf - ra.pa) || TEAMS[a].school.localeCompare(TEAMS[b].school);
  });

  /* =========================================================
     SHARED PIECES
     ========================================================= */
  /* Compact score box used for every game on the site */
  function scoreBox({ label, status, statusCls = "", rows, link }) {
    return `<article class="game">
      <div class="game-head"><span>${label}</span><span class="game-status ${statusCls}">${status}</span></div>
      ${rows.map((r) => `<div class="game-row ${r.win ? "win" : ""} ${r.lose ? "lose" : ""} ${r.faded ? "faded" : ""}" ${r.code && TEAMS[r.code] ? `data-team="${r.code}"` : ""}>
        ${r.logo ? `<img src="${r.logo}" alt="">` : `<span class="abbr-mark" style="--p:${r.color || "#555"}">${esc(r.abbr || "")}</span>`}
        <span class="game-team"><strong>${esc(r.name)}</strong>${r.sub ? `<small>${esc(r.sub)}</small>` : ""}</span>
        <span class="game-score">${r.score ?? ""}</span>
      </div>`).join("")}
      ${link ? `<a class="game-link" href="${link}">Game Report</a>` : ""}
    </article>`;
  }
  function gameCard(g, label) {
    const done = played(g);
    const aWin = done && g.awayScore > g.homeScore, hWin = done && g.homeScore > g.awayScore;
    const row = (code, score, win, lose) => ({ code, logo: TEAMS[code].logo, name: TEAMS[code].school, sub: recStr(code), score: done ? score : "", win, lose });
    const confGame = TEAMS[g.home].conf === TEAMS[g.away].conf;
    const d = gameDate(g);
    return scoreBox({
      label: `${label || "Week " + g.week}${!label && g.gotw ? ' · <b class="gotw">Game of the Week</b>' : ""}${d ? " · " + esc(shortDate(d)) : ""}`,
      status: done ? "Final" : confGame ? "Conference" : "Non-conference", statusCls: done ? "final" : "",
      rows: [row(g.away, g.awayScore, aWin, hWin), row(g.home, g.homeScore, hWin, aWin)],
      link: g.box ? `game?id=${encodeURIComponent(g.box)}` : ""
    });
  }

  function playerChip(p, big) {
    if (!p || !p.name) return `<span class="tbd">TBD</span>`;
    const t = TEAMS[p.team];
    return `<span class="player-chip ${big ? "big" : ""}" ${t ? `data-team="${p.team}"` : ""}>
      ${t ? `<img src="${t.logo}" alt="">` : ""}<span><strong>${esc(p.name)}</strong>${t ? `<small>${esc(t.school)}</small>` : ""}</span></span>`;
  }

  /* =========================================================
     HOME
     ========================================================= */
  if (page === "home") {
    $("#home-standings").innerHTML = Object.entries(CONFERENCES).map(([key, label]) => `
      <table class="mini-standings">
        <thead><tr><th class="left">${esc(label.replace(" Conference", ""))}</th><th>Conf</th><th>Overall</th></tr></thead>
        <tbody>${sortedConf(key).map((c) => `<tr data-team="${c}"><td class="left"><div class="st-team"><img src="${TEAMS[c].logo}" alt=""><span>${esc(TEAMS[c].school)}</span></div></td>
          <td>${REC[c].cw}-${REC[c].cl}</td><td>${recStr(c)}</td></tr>`).join("")}</tbody>
      </table>`).join("");

    $("#cw-num").textContent = LEAGUE.currentWeek;
    const cw = GAMES.filter((g) => g.week === LEAGUE.currentWeek);
    if (!SCHEDULE_OUT) {
      $("#cw-num").closest("h2").textContent = "Schedule";
      $("#this-week").classList.remove("grid");
      $("#this-week").innerHTML = comingSoon();
    } else $("#this-week").innerHTML = cw.length ? cw.map((g) => gameCard(g)).join("") : `<p class="empty">No games this week.</p>`;

    $("#news").innerHTML = NEWS.map((item) => {
      const d = new Date(item.date);
      const badge = isNaN(d)
        ? `<div class="news-date"><b>${esc(item.date)}</b></div>`
        : `<div class="news-date"><small>${d.toLocaleString("en-US", { month: "short" })}</small><b>${d.getDate()}</b></div>`;
      return `<article class="news-item">${badge}<div><h3>${esc(item.title)}</h3><p>${esc(item.body)}</p></div></article>`;
    }).join("");

  }
  if ($("#conf-teams")) {
    $("#conf-teams").innerHTML = Object.entries(CONFERENCES).map(([key, label]) => `
      <div class="conf-block">
        <h3 class="conf-label"><span>${esc(label)}</span></h3>
        <div class="team-grid">
          ${codes.filter((c) => TEAMS[c].conf === key).map((c) => {
            const t = TEAMS[c], r = REC[c];
            return `<a class="team-tile" href="team?team=${c}" style="--p:${t.primary}">
              <img src="${t.logo}" alt="${esc(teamName(c))} logo">
              <span class="tt-name"><strong>${esc(t.school)}</strong><small>AD: ${esc(t.ad || "TBD")} · HC: ${esc(t.coach || "TBD")}</small></span>
              <span class="tt-rec"><b>${recStr(c)}</b><small>${r.cw}-${r.cl} conf</small></span>
            </a>`;
          }).join("")}
        </div>
      </div>`).join("");
  }
  if ($("#standings-tables")) {
    $("#standings-tables").innerHTML = Object.entries(CONFERENCES).map(([key, label]) => `
      <div class="standings-card">
        <h3>${esc(label)}</h3>
        <table>
          <thead><tr><th>#</th><th class="left">Team</th><th>Conf</th><th>Overall</th><th>PF</th><th>PA</th><th>Diff</th><th>Strk</th></tr></thead>
          <tbody>
            ${sortedConf(key).map((c, i) => {
              const r = REC[c], d = r.pf - r.pa;
              return `<tr data-team="${c}" style="--p:${TEAMS[c].primary}" class="${i === 0 ? "lead" : ""}">
                <td class="rank">${i + 1}</td>
                <td class="left"><div class="st-team"><img src="${TEAMS[c].logo}" alt=""><span class="full">${esc(teamName(c))}</span><span class="abbr">${c}</span></div></td>
                <td>${r.cw}-${r.cl}</td><td class="strong">${recStr(c)}</td>
                <td>${r.pf}</td><td>${r.pa}</td>
                <td class="${d > 0 ? "pos" : d < 0 ? "neg" : ""}">${d > 0 ? "+" : ""}${d}</td>
                <td>${r.streak}</td></tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>`).join("");

  }
  if ($("#week-tabs") && !SCHEDULE_OUT) {
    $("#week-tabs").remove();
    $("#week-games").classList.remove("grid");
    $("#week-games").innerHTML = comingSoon();
  } else if ($("#week-tabs")) {
    const tabs = weeks.map((w) => ({ id: String(w), label: "Week " + w })).concat({ id: "champ", label: "Championship" });
    $("#week-tabs").innerHTML = tabs.map((t) => `<button data-week="${t.id}">${t.label}</button>`).join("");

    const championshipGame = () => {
      const keys = Object.keys(CONFERENCES);
      const a = sortedConf(keys[0])[0], b = sortedConf(keys[1])[0];
      const title = `${esc(LEAGUE.name)} Championship`;
      const seasonWeeks = LEAGUE.regularSeasonWeeks || weeks[weeks.length - 1];
      if (!GAMES.length || weeks[weeks.length - 1] < seasonWeeks || !GAMES.every(played)) {
        const slot = (code, conf) => ({ code, logo: TEAMS[code].logo, name: `${conf} Champion`, sub: `Current leader: ${TEAMS[code].school}`, faded: true });
        return scoreBox({ label: title, status: `After Week ${seasonWeeks}`,
          rows: [slot(a, CONFERENCES[keys[0]].replace(" Conference", "")), slot(b, CONFERENCES[keys[1]].replace(" Conference", ""))] });
      }
      const g = (typeof CHAMPIONSHIP !== "undefined" && CHAMPIONSHIP) || { away: b, home: a, awayScore: null, homeScore: null };
      return gameCard(g, title);
    };
    const showWeek = (id) => {
      document.querySelectorAll("#week-tabs button").forEach((btn) => btn.classList.toggle("active", btn.dataset.week === id));
      const grid = $("#week-games");
      grid.classList.toggle("single", id === "champ");
      grid.innerHTML = id === "champ" ? championshipGame()
        : GAMES.filter((g) => String(g.week) === id).map((g) => gameCard(g)).join("");
    };
    $("#week-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-week]");
      if (btn) showWeek(btn.dataset.week);
    });
    showWeek(String(LEAGUE.currentWeek));
  }

  /* =========================================================
     STATS
     ========================================================= */
  const n = (p, k) => Number(p[k]) || 0;
  const ratio = (a, b, d = 1) => (b ? (a / b).toFixed(d) : "0.0");
  const CATS = {
    passing: {
      label: "Passing", has: (p) => n(p, "passAtt") > 0 || n(p, "passYds") > 0, sort: "passYds",
      cols: [["passCmp", "Cmp"], ["passAtt", "Att"], [(p) => ratio(n(p, "passCmp") * 100, n(p, "passAtt")), "Cmp%", "cmpPct"],
        ["passYds", "Yds"], [(p) => ratio(n(p, "passYds"), n(p, "passAtt")), "Y/A", "ypa"], ["passTD", "TD"], ["passInt", "Int"]]
    },
    rushing: {
      label: "Rushing", has: (p) => n(p, "rushAtt") > 0 || n(p, "rushYds") !== 0, sort: "rushYds",
      cols: [["rushAtt", "Car"], ["rushYds", "Yds"], [(p) => ratio(n(p, "rushYds"), n(p, "rushAtt")), "Avg", "ypc"], ["rushTD", "TD"], ["rushLong", "Long"]]
    },
    receiving: {
      label: "Receiving", has: (p) => n(p, "rec") > 0 || n(p, "recYds") > 0, sort: "recYds",
      cols: [["rec", "Rec"], ["recYds", "Yds"], [(p) => ratio(n(p, "recYds"), n(p, "rec")), "Avg", "ypr"], ["recTD", "TD"], ["recLong", "Long"]]
    },
    defense: {
      label: "Defense", has: (p) => ["tackles", "sacks", "defInt", "pbu", "forcedFumbles", "defTD"].some((k) => n(p, k) > 0), sort: "tackles",
      cols: [["tackles", "Tkl"], ["sacks", "Sacks"], ["defInt", "Int"], ["pbu", "PBU"], ["forcedFumbles", "FF"], ["defTD", "TD"]]
    },
    blocking: {
      label: "Blocking", has: (p) => n(p, "pancakes") > 0 || n(p, "blocks") > 0, sort: "pancakes",
      cols: [["pancakes", "Pancakes"], ["blocks", "Blocks"], ["sacksAllowed", "Sacks Allowed"]]
    },
    kicking: {
      label: "Kicking", has: (p) => n(p, "fga") > 0 || n(p, "xpa") > 0 || n(p, "punts") > 0, sort: "fgm",
      cols: [["fgm", "FGM"], ["fga", "FGA"], [(p) => ratio(n(p, "fgm") * 100, n(p, "fga")), "FG%", "fgPct"], ["xpm", "XPM"], ["xpa", "XPA"], ["punts", "Punts"]]
    }
  };
  const colVal = (col, p) => (typeof col[0] === "function" ? parseFloat(col[0](p)) : n(p, col[0]));
  const colShow = (col, p) => (typeof col[0] === "function" ? col[0](p) : n(p, col[0]));
  const colKey = (col) => (typeof col[0] === "function" ? col[2] : col[0]);

  if (page === "stats") {
    const LEADERS = [
      ["Passing Yards", "passYds"], ["Rushing Yards", "rushYds"], ["Receiving Yards", "recYds"],
      ["Total TDs", (p) => n(p, "passTD") + n(p, "rushTD") + n(p, "recTD") + n(p, "defTD")],
      ["Tackles", "tackles"], ["Sacks", "sacks"], ["Interceptions", "defInt"], ["Pancakes", "pancakes"]
    ];
    if ($("#leaders")) $("#leaders").innerHTML = LEADERS.map(([label, key]) => {
      const get = typeof key === "function" ? key : (p) => n(p, key);
      const top = PLAYERS.filter((p) => get(p) > 0).sort((a, b) => get(b) - get(a)).slice(0, 5);
      const lead = top[0], t = lead && TEAMS[lead.team];
      return `<article class="leader-card" style="--p:${t ? t.primary : "#2a3346"}">
        <header>${label}</header>
        ${lead ? `
          <div class="leader-top" ${t ? `data-team="${lead.team}"` : ""}>
            ${t ? `<img src="${t.logo}" alt="">` : ""}
            <div class="lt-name"><strong>${esc(lead.name)}</strong><small>${[lead.pos, t ? t.school : ""].filter(Boolean).map(esc).join(" · ")}</small></div>
            <b>${get(lead)}</b>
          </div>
          <ol>${top.slice(1).map((p, i) => `<li ${TEAMS[p.team] ? `data-team="${p.team}"` : ""}>
            <i>${i + 2}</i>${TEAMS[p.team] ? `<img src="${TEAMS[p.team].logo}" alt="">` : ""}<span>${esc(p.name)}</span><b>${get(p)}</b></li>`).join("")}</ol>`
          : `<div class="leader-empty"><div class="ph-circle"></div><div class="ph-lines"><span></span><span></span></div><b>–</b></div><p class="empty">No stats yet</p>`}
      </article>`;
    }).join("");

    const DL = ["DL", "DE", "DT", "NT", "EDGE"], OL = ["OL", "LT", "LG", "C", "RG", "RT", "T", "G", "OT", "OG"];
    // Tabs: Offense and Defense open a menu; each menu item is a "view" of one stat category
    const GROUPS = {
      offense: { label: "Offense", views: {
        receiving:{ label: "All Receivers", cat: "receiving" },
        qb:       { label: "Quarterbacks", award: "QBOTY", cat: "passing", pos: ["QB"] },
        rb:       { label: "Running Backs", award: "RBOTY", cat: "rushing", pos: ["RB", "HB", "FB"] },
        te:       { label: "Tight Ends", award: "TEOTY", cat: "receiving", pos: ["TE"] },
        wr:       { label: "Wide Receivers", award: "WROTY", cat: "receiving", pos: ["WR"] },
        sol:      { label: "Solo Offensive Line", award: "SOLOTY", cat: "blocking", pos: OL },
        olteam:   { label: "Offensive Line (Team)", award: "OLOTY", cat: "blocking", pos: OL, team: true }
      } },
      defense: { label: "Defense", views: {
        defense:  { label: "All Defense", cat: "defense", plain: true },
        sdl:      { label: "Solo Defensive Line", award: "SDLOTY", cat: "defense", pos: DL },
        dlteam:   { label: "Defensive Line (Team)", award: "DLOTY", cat: "defense", pos: DL, team: true },
        lb:       { label: "Linebackers", award: "LBOTY", cat: "defense", pos: ["LB", "OLB", "MLB", "ILB"] },
        db:       { label: "Defensive Backs", award: "DBOTY", cat: "defense", pos: ["DB", "CB"] },
        s:        { label: "Safeties", award: "SOTY", cat: "defense", pos: ["S", "FS", "SS"] }
      } },
      kicking: { label: "Kicking", views: { kicking: { label: "Kicking", cat: "kicking", plain: true } } }
    };
    const VIEWS = {};
    Object.entries(GROUPS).forEach(([g, G]) => Object.entries(G.views).forEach(([k, v]) => (VIEWS[k] = { ...v, group: g })));
    let view = "receiving", sortKey = null, sortDir = -1;
    $("#stat-tabs").innerHTML = Object.entries(GROUPS).map(([g, G]) => {
      const keys = Object.keys(G.views);
      if (keys.length === 1) return `<button data-group="${g}" data-view="${keys[0]}">${G.label}</button>`;
      return `<div class="tab-drop" data-drop="${g}"><button data-group="${g}" aria-haspopup="true"><span class="tab-label">${G.label}</span><span class="caret"></span></button>
        <div class="tab-menu" role="menu">${keys.map((k) => {
          const v = G.views[k], first = v.award && !G.views[keys[keys.indexOf(k) - 1]].award;
          return `${first ? `<div class="tab-menu-sep">By award position</div>` : ""}<button data-view="${k}" role="menuitem">${v.label}${v.award ? `<small>${v.award}</small>` : ""}</button>`;
        }).join("")}</div></div>`;
    }).join("");
    $("#team-filter").innerHTML = `<option value="">All teams</option>` +
      codes.map((c) => `<option value="${c}">${esc(teamName(c))}</option>`).join("");

    const drawTable = () => {
      const v = VIEWS[view], c = CATS[v.cat], team = $("#team-filter").value, key = sortKey || c.sort;
      const col = c.cols.find((x) => colKey(x) === key);
      let rows = PLAYERS.filter((p) => c.has(p) && (!team || p.team === team) && (!v.pos || v.pos.includes(p.pos)));
      if (v.team) {
        // One row per team: every lineman on that team added together
        rows = codes.filter((code) => !team || code === team).map((code) => {
          const mine = rows.filter((p) => p.team === code);
          const unit = { name: teamName(code), team: code, pos: `${mine.length} ${mine.length === 1 ? "lineman" : "linemen"}`, unit: true, gp: REC[code].gp, count: mine.length };
          c.cols.forEach((x) => { if (typeof x[0] === "string") unit[x[0]] = mine.reduce((t, p) => t + n(p, x[0]), 0); });
          return unit;
        }).filter((u) => u.count);
      }
      rows.sort((a, b) => (col ? (colVal(col, a) - colVal(col, b)) * sortDir : 0) || String(a.name).localeCompare(String(b.name)));
      document.querySelectorAll("#stat-tabs [data-group]").forEach((b) => b.classList.toggle("active", b.dataset.group === v.group));
      document.querySelectorAll("#stat-tabs .tab-menu [data-view]").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
      document.querySelectorAll("#stat-tabs .tab-drop").forEach((d) => {
        const G = GROUPS[d.dataset.drop];
        d.querySelector(".tab-label").textContent = v.group === d.dataset.drop && !v.plain ? `${G.label}: ${v.label}` : G.label;
      });
      $("#stat-table").innerHTML = `
        <thead><tr><th>#</th><th class="left">${v.team ? "Team" : "Player"}</th><th>GP</th>
          ${c.cols.map((x) => `<th class="sortable ${colKey(x) === key ? "sorted " + (sortDir < 0 ? "desc" : "asc") : ""}" data-sort="${colKey(x)}">${x[1]}</th>`).join("")}
        </tr></thead>
        <tbody>${rows.length ? rows.map((p, i) => {
          const t = TEAMS[p.team];
          const subline = p.unit ? [p.pos] : [p.pos, t ? t.school : ""];
          return `<tr ${t ? `data-team="${p.team}" style="--p:${t.primary}"` : ""}>
            <td class="rank">${i + 1}</td>
            <td class="left"><div class="st-team">${t ? `<img src="${t.logo}" alt="">` : ""}<span>${esc(p.name)}<small class="team-sub">${subline.filter(Boolean).map(esc).join(" · ")}</small></span></div></td>
            <td>${p.gp || 0}</td>
            ${c.cols.map((x) => `<td class="${colKey(x) === key ? "hl" : ""}">${colShow(x, p)}</td>`).join("")}
          </tr>`;
        }).join("") : `<tr><td colspan="${c.cols.length + 3}" class="empty">Waiting for stats.</td></tr>`}</tbody>`;
    };
    const drops = () => document.querySelectorAll("#stat-tabs .tab-drop");
    const setView = (k) => { if (k !== view) { view = k; sortKey = null; sortDir = -1; } drawTable(); };
    $("#stat-tabs").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const drop = b.closest(".tab-drop");
      if (b.dataset.view) {                     // menu item or plain tab
        drops().forEach((d) => d.classList.remove("open"));
        if (drop) drop.classList.add("hold");   // close the hover menu after picking
        setView(b.dataset.view);
      } else if (drop) {                        // tapped Offense/Defense itself
        drops().forEach((d) => d !== drop && d.classList.remove("open"));
        drop.classList.toggle("open");
        if (VIEWS[view].group !== drop.dataset.drop) setView(Object.keys(GROUPS[drop.dataset.drop].views)[0]);
      }
    });
    drops().forEach((d) => d.addEventListener("mouseleave", () => d.classList.remove("hold", "open")));
    document.addEventListener("click", (e) => { if (!e.target.closest(".tab-drop")) drops().forEach((d) => d.classList.remove("open")); });
    $("#team-filter").addEventListener("change", drawTable);
    $("#stat-table").addEventListener("click", (e) => {
      const th = e.target.closest("th[data-sort]");
      if (!th) return;
      const k = th.dataset.sort;
      if ((sortKey || CATS[VIEWS[view].cat].sort) === k) sortDir *= -1; else { sortKey = k; sortDir = -1; }
      drawTable();
    });
    drawTable();

    const sum = (code, k) => BOXES.reduce((t, b) => t + b.rows.filter((r) => r.team === code).reduce((u, r) => u + (Number(r.stats[k]) || 0), 0), 0) +
      (typeof PLAYER_STATS !== "undefined" ? PLAYER_STATS : []).filter((p) => p.team === code).reduce((u, p) => u + n(p, k), 0);
    const teamRows = codes.map((c) => {
      const r = REC[c], pass = sum(c, "passYds"), rush = sum(c, "rushYds");
      return { c, r, pass, rush, total: pass + rush, ppg: r.gp ? r.pf / r.gp : 0, opp: r.gp ? r.pa / r.gp : 0,
        take: sum(c, "defInt"), sacks: sum(c, "sacks"), gives: sum(c, "passInt") };
    }).sort((a, b) => b.ppg - a.ppg || b.total - a.total || TEAMS[a.c].school.localeCompare(TEAMS[b.c].school));
    $("#team-stats").innerHTML = `
      <thead><tr><th>#</th><th class="left">Team</th><th>GP</th><th>PPG</th><th>Opp PPG</th><th>Pass Yds</th><th>Rush Yds</th><th>Total Yds</th><th>Sacks</th><th>Def Int</th><th>TO Diff</th></tr></thead>
      <tbody>${teamRows.map((x, i) => {
        const to = x.take - x.gives;
        return `<tr data-team="${x.c}" style="--p:${TEAMS[x.c].primary}">
          <td class="rank">${i + 1}</td>
          <td class="left"><div class="st-team"><img src="${TEAMS[x.c].logo}" alt=""><span class="full">${esc(teamName(x.c))}</span><span class="abbr">${x.c}</span></div></td>
          <td>${x.r.gp}</td><td class="hl">${x.ppg.toFixed(1)}</td><td>${x.opp.toFixed(1)}</td>
          <td>${x.pass}</td><td>${x.rush}</td><td>${x.total}</td><td>${x.sacks}</td><td>${x.take}</td>
          <td class="${to > 0 ? "pos" : to < 0 ? "neg" : ""}">${to > 0 ? "+" : ""}${to}</td></tr>`;
      }).join("")}</tbody>`;
  }

  /* =========================================================
     AWARDS
     ========================================================= */
  if (page === "awards") {
    const medal = (a) => {
      const txt = a.short || a.code || a.title.split(" ").map((w) => w[0]).join("").slice(0, 4);
      const size = txt.length <= 3 ? "" : txt.length <= 5 ? "m" : "s";
      return `<div class="medal ${size}"><div class="medal-inner">${esc(txt)}</div></div>`;
    };
    const winnerBlock = (a, big) => a.teamAward
      ? (TEAMS[a.team]
        ? `<span class="label">Winner</span><span class="player-chip ${big ? "big" : ""}" data-team="${a.team}"><img src="${TEAMS[a.team].logo}" alt=""><span><strong>${esc(TEAMS[a.team].school)}</strong><small>${esc(TEAMS[a.team].mascot)} D-Line</small></span></span>`
        : `<span class="label">Winner</span><span class="tbd-big">To Be Announced</span>`)
      : a.winner
      ? `<span class="label">Winner</span>${playerChip({ name: a.winner, team: a.team }, big)}`
      : `<span class="label">Winner</span><span class="tbd-big">To Be Announced</span>`;
    const finalistBlock = (a) => {
      const f = (a.finalists || []).filter((x) => x && x.name);
      return f.length ? `<div class="finalists"><span class="label">Finalists</span><div>${f.map((x) => playerChip(x)).join("")}</div></div>` : "";
    };
    const teamColor = (a, fallback) => (TEAMS[a.team] ? TEAMS[a.team].primary : fallback);

    $("#awards-season").textContent = AWARDS_SEASON;

    // Featured: Heisman
    $("#award-feature").innerHTML = `
      <article class="award-feature ${HEISMAN.winner ? "won" : ""}" data-short="${esc(HEISMAN.code)}" style="--p:${teamColor(HEISMAN, "#e3242b")}">
        ${medal({ short: HEISMAN.code })}
        <div class="af-copy"><p class="kicker">${esc(AWARDS_SEASON)} · Highest Honor</p><h3>${esc(HEISMAN.title)}</h3><p>${esc(HEISMAN.desc || "")}</p>${finalistBlock(HEISMAN)}</div>
        <div class="af-winner">${winnerBlock(HEISMAN, true)}</div>
      </article>`;

    const majorCard = (a) => `
      <article class="award-major ${a.winner ? "won" : ""}" style="--p:${teamColor(a, "#e3242b")}">
        ${medal({ short: a.code })}
        <div class="am-copy"><span class="award-code">${esc(a.code)}</span><h3>${esc(a.title)}</h3>${finalistBlock(a)}</div>
        <div class="am-winner">${winnerBlock(a, true)}</div>
      </article>`;
    const card = (a) => `
      <article class="award-card ${a.winner || (a.teamAward && TEAMS[a.team]) ? "won" : ""}" style="--p:${teamColor(a, "#2a3346")}">
        ${medal(a)}
        <span class="award-code">${esc(a.code)}</span>
        <h3>${esc(a.title)}</h3>
        ${a.desc ? `<p class="award-desc">${esc(a.desc)}</p>` : ""}
        <div class="award-winner">${winnerBlock(a)}</div>
        ${finalistBlock(a)}
      </article>`;

    $("#award-groups").innerHTML = AWARD_GROUPS.map((g) => `
      <div class="award-group">
        <h3 class="conf-label"><span>${esc(g.name)}</span></h3>
        ${g.major ? majorCard(g.major) : ""}
        <div class="awards-grid" style="--n:${Math.min(g.awards.length, 6)}">${g.awards.map(card).join("")}</div>
      </div>`).join("");

    $("#weekly-awards").innerHTML = weeks.map((w) => {
      const a = WEEKLY_AWARDS.find((x) => x.week === w) || {};
      const cur = w === LEAGUE.currentWeek;
      return `<article class="week-card ${cur ? "current" : ""}">
        <header><b>Week ${w}</b>${cur ? `<span class="tag gold">This Week</span>` : ""}</header>
        <div class="wa-row"><span class="wa-label">Offense</span>${playerChip(a.offense)}</div>
        <div class="wa-row"><span class="wa-label">Defense</span>${playerChip(a.defense)}</div>
      </article>`;
    }).join("");
  }

  /* =========================================================
     TRANSACTIONS
     ========================================================= */
  const TX_TYPES = {
    Signing:    { label: "Signing",    cls: "sign" },
    Release:    { label: "Release",    cls: "release" },
    Transfer:   { label: "Transfer",   cls: "transfer" },
    Trade:      { label: "Trade",      cls: "trade" },
    Hire:       { label: "Coach Hire", cls: "hire" },
    Fire:       { label: "Coach Out",  cls: "fire" },
    Suspension: { label: "Suspension", cls: "susp" }
  };
  const txList = (typeof TRANSACTIONS !== "undefined" ? TRANSACTIONS : [])
    .map((t, i) => ({ ...t, _i: i, _d: new Date(t.date + (String(t.date).length === 10 ? "T12:00:00" : "")) }))
    .sort((a, b) => (b._d - a._d) || (b._i - a._i));
  const txTeams = (t) => [t.team, t.from, ...(t.teams || [])].filter((c) => TEAMS[c]);
  const tLogo = (c, cls = "") => (TEAMS[c] ? `<img class="tx-logo ${cls}" src="${TEAMS[c].logo}" alt="" data-team="${c}">` : "");
  const tName = (c) => (TEAMS[c] ? `<button class="tx-team" data-team="${c}">${esc(TEAMS[c].school)}</button>` : esc(c || ""));
  const pName = (t) => `<strong class="tx-player">${esc(t.player || "Unknown")}</strong>${t.pos ? ` <span class="tx-pos">${esc(t.pos)}</span>` : ""}`;
  const fmtDate = (d, raw) => (isNaN(d) ? esc(raw) : d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }));

  function txBody(t) {
    switch (t.type) {
      case "Signing":    return `${tLogo(t.team)}<p>${tName(t.team)} signed ${pName(t)}</p>`;
      case "Release":    return `${tLogo(t.team)}<p>${tName(t.team)} released ${pName(t)}</p>`;
      case "Hire":       return `${tLogo(t.team)}<p>${tName(t.team)} hired ${pName(t)}${t.role ? ` as <em>${esc(t.role)}</em>` : ""}</p>`;
      case "Fire":       return `${tLogo(t.team)}<p>${tName(t.team)} parted ways with ${pName(t)}${t.role ? ` (<em>${esc(t.role)}</em>)` : ""}</p>`;
      case "Suspension": return `${tLogo(t.team)}<p>${pName(t)} of ${tName(t.team)} has been suspended</p>`;
      case "Transfer":   return `<div class="tx-move">${tLogo(t.from, "dim")}<span class="tx-arrow"></span>${tLogo(t.team)}</div>
                                <p>${pName(t)} transferred from ${tName(t.from)} to ${tName(t.team)}</p>`;
      case "Trade": {
        const teams = (t.teams || []).filter((c) => TEAMS[c]);
        return `<div class="tx-deal">${teams.map((c) => `
          <div class="tx-trade-side" style="--p:${TEAMS[c].primary}">
            <div class="tx-trade-head">${tLogo(c)}<span>${tName(c)} receive</span></div>
            <ul>${((t.receives || {})[c] || []).map((x) => `<li>${esc(x)}</li>`).join("") || `<li class="muted">Nothing listed</li>`}</ul>
          </div>`).join(`<span class="tx-swap"></span>`)}</div>`;
      }
      default: return `${tLogo(t.team)}<p>${pName(t)}${t.team ? ` · ${tName(t.team)}` : ""}</p>`;
    }
  }
  function txItem(t) {
    const meta = TX_TYPES[t.type] || { label: t.type || "Move", cls: "other" };
    const c = TEAMS[t.team] ? t.team : txTeams(t)[0];
    return `<article class="tx-item tx-${meta.cls} ${t.type === "Trade" ? "is-trade" : ""}" style="--p:${c ? TEAMS[c].primary : "#2a3346"}">
      <span class="tx-badge">${esc(meta.label)}</span>
      <div class="tx-body">${txBody(t)}${t.note ? `<p class="tx-note">${esc(t.note)}</p>` : ""}</div>
    </article>`;
  }

  if (page === "transactions") {
    const counts = {};
    txList.forEach((t) => (counts[t.type] = (counts[t.type] || 0) + 1));
    $("#tx-summary").innerHTML = [["Total Moves", txList.length], ["Signings", counts.Signing || 0], ["Transfers", counts.Transfer || 0],
      ["Trades", counts.Trade || 0], ["Coaching", (counts.Hire || 0) + (counts.Fire || 0)]]
      .map(([l, v]) => `<div><strong>${v}</strong><span>${l}</span></div>`).join("");

    let type = "all";
    const present = Object.keys(TX_TYPES);
    $("#tx-types").innerHTML = `<button data-type="all">All</button>` +
      present.map((k) => `<button data-type="${k}">${TX_TYPES[k].label}${counts[k] ? ` <i>${counts[k]}</i>` : ""}</button>`).join("");
    $("#team-filter").innerHTML = `<option value="">All teams</option>` +
      codes.map((c) => `<option value="${c}">${esc(teamName(c))}</option>`).join("");

    const draw = () => {
      const team = $("#team-filter").value, q = $("#tx-search").value.trim().toLowerCase();
      document.querySelectorAll("#tx-types button").forEach((b) => b.classList.toggle("active", b.dataset.type === type));
      const rows = txList.filter((t) =>
        (type === "all" || t.type === type) &&
        (!team || txTeams(t).includes(team)) &&
        (!q || JSON.stringify([t.player, t.receives, t.note, t.role]).toLowerCase().includes(q)));
      $("#tx-count").textContent = `${rows.length} transaction${rows.length === 1 ? "" : "s"}`;
      if (!rows.length) {
        $("#tx-feed").innerHTML = `<div class="tx-empty"><div class="ph-circle"></div>
          <h3>${txList.length ? "No matching transactions" : "No transactions yet"}</h3>
          <p>${txList.length ? "Try a different filter or search." : "Signings, releases, transfers and trades will show up here as they happen."}</p></div>`;
        return;
      }
      const groups = [];
      rows.forEach((t) => {
        const key = isNaN(t._d) ? String(t.date) : t._d.toDateString();
        if (!groups.length || groups[groups.length - 1].key !== key) groups.push({ key, d: t._d, raw: t.date, items: [] });
        groups[groups.length - 1].items.push(t);
      });
      $("#tx-feed").innerHTML = groups.map((g) => `
        <div class="tx-day">
          <h3 class="tx-date">${fmtDate(g.d, g.raw)}</h3>
          <div class="tx-items">${g.items.map(txItem).join("")}</div>
        </div>`).join("");
    };
    $("#tx-types").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-type]");
      if (b) { type = b.dataset.type; draw(); }
    });
    $("#team-filter").addEventListener("change", draw);
    $("#tx-search").addEventListener("input", draw);
    draw();
  }

  /* =========================================================
     GAME REPORTS (box scores)
     ========================================================= */
  const avg = (a, b) => (b ? (a / b).toFixed(1) : "0.0");
  const BOX_COLS = {
    passing:   { label: "Passing", sort: "passYds", cols: [["C/ATT", (s) => `${s.passCmp || 0}/${s.passAtt || 0}`], ["YDS", "passYds"], ["TD", "passTD"], ["INT", "passInt"]] },
    rushing:   { label: "Rushing", sort: "rushYds", cols: [["CAR", "rushAtt"], ["YDS", "rushYds"], ["AVG", (s) => avg(s.rushYds || 0, s.rushAtt || 0)], ["TD", "rushTD"], ["LONG", "rushLong"]] },
    receiving: { label: "Receiving", sort: "recYds", cols: [["REC", "rec"], ["YDS", "recYds"], ["AVG", (s) => avg(s.recYds || 0, s.rec || 0)], ["TD", "recTD"], ["LONG", "recLong"]] },
    defense:   { label: "Defense", sort: "tackles", cols: [["TKL", "tackles"], ["SACK", "sacks"], ["INT", "defInt"], ["PBU", "pbu"], ["FF", "forcedFumbles", true], ["TD", "defTD", true]] },
    kicking:   { label: "Kicking", sort: "punts", cols: [["FG", (s) => `${s.fgm || 0}/${s.fga || 0}`], ["XP", (s) => `${s.xpm || 0}/${s.xpa || 0}`], ["PUNTS", "punts"]] },
    blocking:  { label: "Offensive Line", sort: "pancakes", cols: [["PANCAKES", "pancakes"], ["BLOCKS", "blocks"], ["SACKS ALW", "sacksAllowed"]] }
  };
  function sideInfo(b, side) {
    const s = b[side], t = TEAMS[s.code];
    return {
      name: t ? t.school : s.name, full: t ? teamName(s.code) : s.name, sub: t ? t.mascot : "", logo: t ? t.logo : null, code: s.code,
      color: t ? t.primary : side === "away" ? "#4a5a7a" : "#7a4a4a", score: s.score,
      abbr: s.abbr || (s.code || wordInitials(s.name)).slice(0, 4)
    };
  }
  const markFor = (info, cls = "") => info.logo
    ? `<img class="${cls}" src="${info.logo}" alt="">`
    : `<span class="abbr-mark ${cls}" style="--p:${info.color}">${esc(info.abbr)}</span>`;
  const teamLink = (code, inner, cls = "") => (TEAMS[code] ? `<a class="${cls}" href="team?team=${code}">${inner}</a>` : `<span class="${cls}">${inner}</span>`);
  const gameLink = (id) => `game?id=${encodeURIComponent(id)}`;

  function boxCard(b) {
    const A = sideInfo(b, "away"), H = sideInfo(b, "home");
    const aw = A.score > H.score, hw = H.score > A.score;
    const row = (I, win, lose) => ({ code: I.code, logo: I.logo, abbr: I.abbr, color: I.color, name: I.name, sub: I.code ? recStr(I.code) : "", score: I.score, win, lose });
    return scoreBox({
      label: `${b.week ? "Week " + b.week : "Game"}${b.date ? " · " + esc(shortDate(b.date)) : ""}`,
      status: "Final", statusCls: "final", rows: [row(A, aw, hw), row(H, hw, aw)], link: gameLink(b.id)
    });
  }

  function gamePage(b) {
    const A = sideInfo(b, "away"), H = sideInfo(b, "home");
    const aw = A.score > H.score, hw = H.score > A.score;
    const total = (side, k) => b.rows.filter((r) => r.side === side).reduce((t, r) => t + (Number(r.stats[k]) || 0), 0);
    const comp = [
      ["Total Yards", (s) => total(s, "passYds") + total(s, "rushYds")], ["Passing Yards", "passYds"], ["Rushing Yards", "rushYds"],
      ["Touchdowns", (s) => total(s, "passTD") + total(s, "rushTD") + total(s, "defTD")],
      ["Turnovers", "passInt"], ["Sacks", "sacks"], ["Tackles", "tackles"], ["Pancakes", "pancakes"]
    ].map(([label, k]) => {
      const a = typeof k === "function" ? k("away") : total("away", k), h = typeof k === "function" ? k("home") : total("home", k);
      const sum = a + h || 1;
      return `<div class="cmp-row"><b class="${a > h ? "lead" : ""}">${a}</b><div class="cmp-mid"><span>${label}</span>
        <div class="cmp-bar"><i style="width:${(a / sum) * 100}%;background:${A.color}"></i><i style="width:${(h / sum) * 100}%;background:${H.color}"></i></div></div><b class="${h > a ? "lead" : ""}">${h}</b></div>`;
    }).join("");

    const tableFor = (rows, cfg) => {
      const cols = cfg.cols.filter((c) => !c[2] || rows.some((r) => r.stats[c[1]]));
      rows.sort((x, y) => (Number(y.stats[cfg.sort]) || 0) - (Number(x.stats[cfg.sort]) || 0));
      return `<table><thead><tr><th class="left">Player</th>${cols.map((c) => `<th>${c[0]}</th>`).join("")}</tr></thead>
        <tbody>${rows.map((r) => `<tr><td class="left">${esc(r.name)}</td>
          ${cols.map((c) => `<td>${typeof c[1] === "function" ? c[1](r.stats) : (r.stats[c[1]] ?? 0)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    };
    const sections = Object.entries(BOX_COLS).map(([key, cfg]) => {
      const rows = b.rows.filter((r) => r.section === key);
      if (!rows.length) return "";
      const groups = [["away", A], ["home", H]].map(([side, I]) => [I, rows.filter((r) => r.side === side)]);
      const other = rows.filter((r) => !r.side);
      return `<div class="gr-sec"><h3 class="gr-title">${cfg.label}</h3><div class="gr-grid">
        ${groups.map(([I, rs]) => `<div class="gr-card" style="--p:${I.color}"><div class="gr-head">${markFor(I, "gr-mark")}<span>${esc(I.name)}</span></div>
          ${rs.length ? tableFor(rs, cfg) : `<p class="gr-none">No ${cfg.label.toLowerCase()} stats</p>`}</div>`).join("")}
        ${other.length ? `<div class="gr-card gr-wide"><div class="gr-head"><span>No team listed</span></div>${tableFor(other, cfg)}</div>` : ""}
      </div></div>`;
    }).join("");

    const meta = [
      b.date ? ["Date", esc(fullDate(b.date))] : null,
      b.referee ? ["Referee", esc(b.referee)] : null,
      b.mvp ? ["Game MVP", esc(b.mvp)] : null
    ].filter(Boolean);
    const winner = aw ? A : hw ? H : null;
    document.title = `${A.name} ${A.score}, ${H.name} ${H.score} · ${LEAGUE.fullName}`;
    return `
      <section class="game-hero" style="--a:${A.color};--h:${H.color}">
        <div class="container">
          <a class="back-link" href="schedule">Schedule</a>
          <p class="kicker">${b.week ? "Week " + b.week + " · " : ""}Final</p>
          <div class="bx-score">
            ${teamLink(A.code, `${markFor(A, "bx-logo")}<strong>${esc(A.name)}</strong><small>${esc(A.sub || "Away")}${A.code ? " · " + recStr(A.code) : ""}</small>`, `bx-side ${hw ? "lose" : ""}`)}
            <div class="bx-nums"><span class="${aw ? "win" : ""}">${A.score}</span><em>–</em><span class="${hw ? "win" : ""}">${H.score}</span></div>
            ${teamLink(H.code, `${markFor(H, "bx-logo")}<strong>${esc(H.name)}</strong><small>${esc(H.sub || "Home")}${H.code ? " · " + recStr(H.code) : ""}</small>`, `bx-side ${aw ? "lose" : ""}`)}
          </div>
          <p class="gr-result">${winner ? `${esc(winner.full)} win ${Math.max(A.score, H.score)}–${Math.min(A.score, H.score)}` : `Tie ${A.score}–${H.score}`}</p>
          ${meta.length ? `<div class="gr-meta">${meta.map(([l, v]) => `<div><span>${l}</span><b>${v}</b></div>`).join("")}</div>` : ""}
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="sec-head"><div><p class="kicker">Head to Head</p><h2 class="sec-title">Team Comparison</h2></div></div>
          <div class="cmp-card">
            <div class="cmp-teams"><span>${markFor(A, "gr-mark")}${esc(A.name)}</span><span>${esc(H.name)}${markFor(H, "gr-mark")}</span></div>
            <div class="cmp">${comp}</div>
          </div>
        </div>
      </section>
      <section class="section section-alt">
        <div class="container">
          <div class="sec-head"><div><p class="kicker">Box Score</p><h2 class="sec-title">Individual Stats</h2></div></div>
          ${sections || `<p class="empty">No individual stats in this report.</p>`}
        </div>
      </section>`;
  }

  /* =========================================================
     TEAM PAGE
     ========================================================= */
  function teamPage(code) {
    const t = TEAMS[code], r = REC[code];
    const rank = sortedConf(t.conf).indexOf(code) + 1;
    const ord = ["th", "st", "nd", "rd"][rank] || "th";
    document.title = `${teamName(code)} · ${LEAGUE.fullName}`;
    const games = GAMES.filter((g) => (g.home === code || g.away === code) && (SCHEDULE_OUT || played(g))).sort((a, b) => a.week - b.week);

    const results = games.map((g) => {
      const home = g.home === code, opp = home ? g.away : g.home, d = gameDate(g);
      let res = `<span class="rr-upcoming">Upcoming</span>`;
      if (played(g)) {
        const us = home ? g.homeScore : g.awayScore, them = home ? g.awayScore : g.homeScore;
        const wl = us > them ? "W" : us < them ? "L" : "T";
        res = `<span class="res ${wl}">${wl}</span><b class="rr-score">${us}–${them}</b>`;
      }
      return `<div class="result-row ${played(g) ? "done" : ""}">
        <div class="rr-week"><b>Wk ${g.week}</b>${d ? `<small>${esc(shortDate(d))}</small>` : ""}</div>
        <a class="rr-opp" href="team?team=${opp}"><span class="rr-ha">${home ? "vs" : "at"}</span><img src="${TEAMS[opp].logo}" alt="">
          <span><strong>${esc(TEAMS[opp].school)}</strong><small>${recStr(opp)}</small></span></a>
        <div class="rr-res"><span>${res}</span>${g.box ? `<a class="rr-link" href="${gameLink(g.box)}">Box Score</a>` : ""}</div>
      </div>`;
    }).join("");

    const mine = PLAYERS.filter((p) => p.team === code);
    const leaderOf = (k, label) => {
      const best = mine.filter((p) => n(p, k) > 0).sort((a, b) => n(b, k) - n(a, k))[0];
      return `<div class="tl-leader"><span>${label}</span>${best ? `<strong>${esc(best.name)}</strong><b>${n(best, k)}</b>` : `<strong class="muted">–</strong><b class="muted">0</b>`}</div>`;
    };
    const tsum = (k) => BOXES.reduce((s, b) => s + b.rows.filter((x) => x.team === code).reduce((u, x) => u + (Number(x.stats[k]) || 0), 0), 0);
    const per = (v) => (r.gp ? (v / r.gp).toFixed(1) : "0.0");
    const statRows = [
      ["Points Per Game", per(r.pf)], ["Points Allowed / Game", per(r.pa)],
      ["Passing Yards", tsum("passYds")], ["Rushing Yards", tsum("rushYds")], ["Total Yards", tsum("passYds") + tsum("rushYds")],
      ["Turnovers", tsum("passInt")], ["Takeaways", tsum("defInt")], ["Sacks", tsum("sacks")], ["Pancakes", tsum("pancakes")]
    ];

    const players = mine.map((p) => ({ p, yds: n(p, "passYds") + n(p, "rushYds") + n(p, "recYds") }))
      .sort((a, b) => b.yds - a.yds || n(b.p, "tackles") - n(a.p, "tackles") || a.p.name.localeCompare(b.p.name));
    const playerTable = players.length ? `<div class="table-wrap"><table class="stat-table tp-table">
        <thead><tr><th class="left">Player</th><th>GP</th><th>Pass Yds</th><th>Pass TD</th><th>Rush Yds</th><th>Rec Yds</th><th>Total TD</th><th>Tkl</th><th>Sacks</th><th>Int</th><th>Pancakes</th></tr></thead>
        <tbody>${players.map(({ p }) => `<tr style="--p:${t.primary}"><td class="left"><strong>${esc(p.name)}</strong>${p.pos ? ` <span class="tx-pos">${esc(p.pos)}</span>` : ""}</td>
          <td>${p.gp || 0}</td><td>${n(p, "passYds")}</td><td>${n(p, "passTD")}</td><td>${n(p, "rushYds")}</td><td>${n(p, "recYds")}</td>
          <td>${n(p, "rushTD") + n(p, "recTD") + n(p, "defTD")}</td><td>${n(p, "tackles")}</td><td>${n(p, "sacks")}</td><td>${n(p, "defInt")}</td><td>${n(p, "pancakes")}</td></tr>`).join("")}</tbody>
      </table></div>` : `<div class="panel-empty">Player stats will appear once this team's box scores are added.</div>`;

    const list = (t.roster || []).filter((p) => p && p.name);
    const hasNum = list.some((p) => p.number != null && p.number !== ""), hasPos = list.some((p) => p.position);
    const roster = list.length
      ? `<div class="table-wrap"><table class="roster-table"><thead><tr>${hasNum ? "<th>No.</th>" : ""}<th class="left">Player</th>${hasPos ? "<th>Pos</th>" : ""}</tr></thead>
          <tbody>${list.map((p) => `<tr>${hasNum ? `<td class="num">${esc(p.number ?? "")}</td>` : ""}<td class="left"><strong>${esc(p.name)}</strong></td>${hasPos ? `<td>${esc(p.position || "")}</td>` : ""}</tr>`).join("")}</tbody></table></div>`
      : `<div class="panel-empty">Roster coming soon. Join the Discord to sign with the ${esc(t.mascot)}.</div>`;
    const moves = txList.filter((x) => txTeams(x).includes(code)).slice(0, 6);

    return `
      <section class="team-hero" style="--p:${t.primary};--s:${t.secondary}">
        <span class="watermark">${code}</span>
        <div class="container th-grid">
          <img class="th-logo" src="${t.logo}" alt="${esc(teamName(code))} logo">
          <div class="th-copy">
            <a class="back-link" href="teams">All Teams</a>
            <p class="kicker">${esc(CONFERENCES[t.conf])} · ${esc(LEAGUE.season)}</p>
            <h1>${esc(t.school)}</h1>
            <p class="th-mascot">${esc(t.mascot)}</p>
            <p class="th-coach"><span>Athletic Director <strong>${esc(t.ad || "TBD")}</strong></span><span>Head Coach <strong>${esc(t.coach || "TBD")}</strong></span></p>
          </div>
        </div>
        <div class="container">
          <div class="th-stats">
            <div><strong>${recStr(code)}</strong><span>Overall</span></div>
            <div><strong>${r.cw}-${r.cl}</strong><span>Conference</span></div>
            <div><strong>${rank}<sup>${ord}</sup></strong><span>In ${esc(CONFERENCES[t.conf].replace(" Conference", ""))}</span></div>
            <div><strong>${r.pf}</strong><span>Points For</span></div>
            <div><strong>${r.pa}</strong><span>Points Against</span></div>
            <div><strong class="${r.pf - r.pa > 0 ? "pos" : r.pf - r.pa < 0 ? "neg" : ""}">${r.pf - r.pa > 0 ? "+" : ""}${r.pf - r.pa}</strong><span>Point Diff</span></div>
            <div><strong>${r.streak}</strong><span>Streak</span></div>
          </div>
        </div>
      </section>
      <section class="section">
        <div class="container team-layout">
          <div class="tl-main">
            <div class="sec-head"><h2 class="sec-title">Roster</h2>${t.roster && t.roster.length ? `<span class="sec-note">${t.roster.length} players</span>` : ""}</div>
            ${roster}
            <div class="sec-head tl-gap"><h2 class="sec-title">Player Stats</h2></div>
            ${playerTable}
          </div>
          <aside class="tl-side">
            <div class="side-card"><h3>Schedule &amp; Results</h3>${results ? `<div class="results-list">${results}</div>` : ""}${SCHEDULE_OUT ? "" : `<p class="side-empty">${results ? "Full schedule coming soon" : "Coming soon"}</p>`}</div>
            <div class="side-card"><h3>Team Stats</h3><dl class="ts-list">${statRows.map(([l, v]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join("")}</dl></div>
            <div class="side-card"><h3>Team Leaders</h3><div class="tl-leaders">
              ${leaderOf("passYds", "Passing Yds")}${leaderOf("rushYds", "Rushing Yds")}${leaderOf("recYds", "Receiving Yds")}
              ${leaderOf("tackles", "Tackles")}${leaderOf("sacks", "Sacks")}${leaderOf("defInt", "Interceptions")}</div></div>
            ${moves.length ? `<div class="side-card"><h3>Transactions</h3><div class="mt-tx">${moves.map(txItem).join("")}</div></div>` : ""}
          </aside>
        </div>
      </section>`;
  }

  if (page === "team" || page === "game") {
    const params = new URLSearchParams(location.search);
    const root = $("#page-root");
    if (page === "team") {
      const code = String(params.get("team") || "").toUpperCase();
      root.innerHTML = TEAMS[code] ? teamPage(code) : notFound("Team not found", "teams", "See all teams");
    } else {
      const b = boxById[params.get("id")];
      root.innerHTML = b ? gamePage(b) : notFound("Game report not found", "schedule", "Back to schedule");
    }
  }
  function notFound(title, href, label) {
    return `<section class="page-hero"><div class="hero-bg"></div><div class="container"><p class="kicker">Not Found</p><h1>${title}</h1>
      <div class="hero-actions"><a class="btn btn-primary" href="${href}">${label}</a></div></div></section>`;
  }

  /* Clicking a team anywhere opens its page; clicking a game opens its report */
  document.addEventListener("click", (e) => {
    if (e.target.closest("a[href]")) return;
    const bx = e.target.closest("[data-box]");
    if (bx) { go(gameLink(bx.dataset.box)); return; }
    const el = e.target.closest("[data-team]");
    if (el && TEAMS[el.dataset.team]) go(`team?team=${el.dataset.team}`);
  });

  /* Mobile nav */
  const header = $(".site-header");
  $(".menu-toggle").addEventListener("click", () => header.classList.toggle("nav-open"));
  $(".main-nav").addEventListener("click", (e) => { if (e.target.tagName === "A") header.classList.remove("nav-open"); });
})();
