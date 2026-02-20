import { ui } from "@rezi-ui/core";
import { createNodeApp } from "@rezi-ui/node";
import {
  fetchBootstrap,
  fetchFixtures,
  formatPrice,
  getPositionName,
  type Player,
  type Team,
  type Fixture,
  type Gameweek,
} from "./api/fpl.js";

type View = "menu" | "teams" | "players" | "fixtures";
type SortKey = "points" | "goals" | "assists" | "price" | "form";

interface State {
  view: View;
  loading: boolean;
  error: string | null;
  // Data
  players: Player[];
  teams: Team[];
  fixtures: Fixture[];
  gameweeks: Gameweek[];
  // UI state
  menuIndex: number;
  teamIndex: number;
  playerIndex: number;
  fixtureIndex: number;
  selectedGameweek: number;
  sortBy: SortKey;
  filterPosition: number | null;
}

const app = createNodeApp<State>({
  initialState: {
    view: "menu",
    loading: true,
    error: null,
    players: [],
    teams: [],
    fixtures: [],
    gameweeks: [],
    menuIndex: 0,
    teamIndex: 0,
    playerIndex: 0,
    fixtureIndex: 0,
    selectedGameweek: 1,
    sortBy: "points",
    filterPosition: null,
  },
});

// Load all data on startup
async function loadData() {
  try {
    const [bootstrap, fixtures] = await Promise.all([
      fetchBootstrap(),
      fetchFixtures(),
    ]);

    const currentGw = bootstrap.events.find((e) => e.is_current)?.id ?? 1;
    const sortedTeams = [...bootstrap.teams].sort((a, b) => b.strength - a.strength);

    app.update(() => ({
      view: "menu" as View,
      loading: false,
      error: null,
      players: bootstrap.elements,
      teams: sortedTeams,
      fixtures,
      gameweeks: bootstrap.events,
      menuIndex: 0,
      teamIndex: 0,
      playerIndex: 0,
      fixtureIndex: 0,
      selectedGameweek: currentGw,
      sortBy: "points" as SortKey,
      filterPosition: null,
    }));
  } catch (err) {
    app.update((s) => ({
      ...s,
      loading: false,
      error: err instanceof Error ? err.message : "Unknown error",
    }));
  }
}

loadData();

// Menu items
const menuItems = [
  { key: "teams", label: "Premier League Teams", desc: "View team strength ratings" },
  { key: "players", label: "Top Players", desc: "FPL player stats and rankings" },
  { key: "fixtures", label: "Fixtures", desc: "Browse gameweek fixtures" },
];

// Keyboard controls
app.keys({
  // Navigation
  up: ({ state }) => {
    if (state.view === "menu") {
      app.update((s) => ({ ...s, menuIndex: Math.max(0, s.menuIndex - 1) }));
    } else if (state.view === "teams") {
      app.update((s) => ({ ...s, teamIndex: Math.max(0, s.teamIndex - 1) }));
    } else if (state.view === "players") {
      app.update((s) => ({ ...s, playerIndex: Math.max(0, s.playerIndex - 1) }));
    } else if (state.view === "fixtures") {
      app.update((s) => ({ ...s, fixtureIndex: Math.max(0, s.fixtureIndex - 1) }));
    }
  },
  down: ({ state }) => {
    if (state.view === "menu") {
      app.update((s) => ({ ...s, menuIndex: Math.min(menuItems.length - 1, s.menuIndex + 1) }));
    } else if (state.view === "teams") {
      app.update((s) => ({ ...s, teamIndex: Math.min(s.teams.length - 1, s.teamIndex + 1) }));
    } else if (state.view === "players") {
      const max = getFilteredPlayers(state).length - 1;
      app.update((s) => ({ ...s, playerIndex: Math.min(max, s.playerIndex + 1) }));
    } else if (state.view === "fixtures") {
      const max = state.fixtures.filter((f) => f.event === state.selectedGameweek).length - 1;
      app.update((s) => ({ ...s, fixtureIndex: Math.min(max, s.fixtureIndex + 1) }));
    }
  },
  j: ({ state }) => {
    app.keys().down?.({ state, update: app.update });
  },
  k: ({ state }) => {
    app.keys().up?.({ state, update: app.update });
  },

  // Selection
  enter: ({ state }) => {
    if (state.view === "menu") {
      const selected = menuItems[state.menuIndex];
      app.update((s) => ({ ...s, view: selected.key as View }));
    }
  },

  // Back to menu
  escape: ({ state }) => {
    if (state.view === "menu") {
      process.exit(0);
    } else {
      app.update((s) => ({ ...s, view: "menu" }));
    }
  },
  b: ({ state }) => {
    if (state.view !== "menu") {
      app.update((s) => ({ ...s, view: "menu" }));
    }
  },

  // Gameweek navigation (fixtures view)
  left: ({ state }) => {
    if (state.view === "fixtures") {
      app.update((s) => ({
        ...s,
        selectedGameweek: Math.max(1, s.selectedGameweek - 1),
        fixtureIndex: 0,
      }));
    }
  },
  right: ({ state }) => {
    if (state.view === "fixtures") {
      app.update((s) => ({
        ...s,
        selectedGameweek: Math.min(38, s.selectedGameweek + 1),
        fixtureIndex: 0,
      }));
    }
  },
  h: ({ state }) => {
    if (state.view === "fixtures") {
      app.update((s) => ({
        ...s,
        selectedGameweek: Math.max(1, s.selectedGameweek - 1),
        fixtureIndex: 0,
      }));
    }
  },
  l: ({ state }) => {
    if (state.view === "fixtures") {
      app.update((s) => ({
        ...s,
        selectedGameweek: Math.min(38, s.selectedGameweek + 1),
        fixtureIndex: 0,
      }));
    }
  },

  // Player sorting (players view)
  "1": ({ state }) => {
    if (state.view === "players") {
      app.update((s) => ({ ...s, sortBy: "points", playerIndex: 0 }));
    }
  },
  "2": ({ state }) => {
    if (state.view === "players") {
      app.update((s) => ({ ...s, sortBy: "goals", playerIndex: 0 }));
    }
  },
  "3": ({ state }) => {
    if (state.view === "players") {
      app.update((s) => ({ ...s, sortBy: "assists", playerIndex: 0 }));
    }
  },
  "4": ({ state }) => {
    if (state.view === "players") {
      app.update((s) => ({ ...s, sortBy: "price", playerIndex: 0 }));
    }
  },
  "5": ({ state }) => {
    if (state.view === "players") {
      app.update((s) => ({ ...s, sortBy: "form", playerIndex: 0 }));
    }
  },

  // Position filter (players view)
  g: ({ state }) => {
    if (state.view === "players") {
      app.update((s) => ({ ...s, filterPosition: s.filterPosition === 1 ? null : 1, playerIndex: 0 }));
    }
  },
  d: ({ state }) => {
    if (state.view === "players") {
      app.update((s) => ({ ...s, filterPosition: s.filterPosition === 2 ? null : 2, playerIndex: 0 }));
    }
  },
  m: ({ state }) => {
    if (state.view === "players") {
      app.update((s) => ({ ...s, filterPosition: s.filterPosition === 3 ? null : 3, playerIndex: 0 }));
    }
  },
  f: ({ state }) => {
    if (state.view === "players") {
      app.update((s) => ({ ...s, filterPosition: s.filterPosition === 4 ? null : 4, playerIndex: 0 }));
    }
  },
  a: ({ state }) => {
    if (state.view === "players") {
      app.update((s) => ({ ...s, filterPosition: null, playerIndex: 0 }));
    }
  },

  q: () => process.exit(0),
});

function sortPlayers(players: Player[], sortBy: SortKey): Player[] {
  const sorted = [...players];
  switch (sortBy) {
    case "points":
      return sorted.sort((a, b) => b.total_points - a.total_points);
    case "goals":
      return sorted.sort((a, b) => b.goals_scored - a.goals_scored);
    case "assists":
      return sorted.sort((a, b) => b.assists - a.assists);
    case "price":
      return sorted.sort((a, b) => b.now_cost - a.now_cost);
    case "form":
      return sorted.sort((a, b) => parseFloat(b.form) - parseFloat(a.form));
    default:
      return sorted;
  }
}

function getFilteredPlayers(state: State): Player[] {
  let filtered = state.players;
  if (state.filterPosition !== null) {
    filtered = filtered.filter((p) => p.element_type === state.filterPosition);
  }
  return sortPlayers(filtered, state.sortBy).slice(0, 25);
}

function formatKickoff(kickoff: string | null): string {
  if (!kickoff) return "TBC";
  const date = new Date(kickoff);
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Views
function renderMenu(state: State) {
  const items = menuItems.map((item, i) => {
    const isSelected = i === state.menuIndex;
    const fg: [number, number, number] = isSelected ? [20, 20, 20] : [200, 200, 200];
    const bg: [number, number, number] | undefined = isSelected ? [138, 43, 226] : undefined;

    return ui.column({ gap: 0 }, [
      ui.text(` ${isSelected ? ">" : " "} ${item.label} `, { fg, bg, bold: isSelected }),
      ui.text(`    ${item.desc}`, { fg: [170, 170, 170] }),
    ]);
  });

  return ui.column({ p: 2, gap: 1 }, [
    ui.text("Fantasy Premier League TUI", { fg: [138, 43, 226], bold: true }),
    ui.text("Powered by Rezi", { fg: [160, 160, 160] }),
    ui.text(""),
    ...items,
    ui.text(""),
    ui.text("↑/↓ navigate | Enter select | q quit", { fg: [120, 140, 180] }),
  ]);
}

function renderTeams(state: State) {
  const header = ui.row({ gap: 2 }, [
    ui.text("# ", { fg: [140, 180, 255], bold: true }),
    ui.text("Team                ", { fg: [140, 180, 255], bold: true }),
    ui.text("STR", { fg: [140, 180, 255], bold: true }),
    ui.text("  ATK-H", { fg: [140, 180, 255], bold: true }),
    ui.text("  ATK-A", { fg: [140, 180, 255], bold: true }),
    ui.text("  DEF-H", { fg: [140, 180, 255], bold: true }),
    ui.text("  DEF-A", { fg: [140, 180, 255], bold: true }),
  ]);

  const rows = state.teams.map((team, i) => {
    const isSelected = i === state.teamIndex;
    const fg: [number, number, number] = isSelected ? [20, 20, 20] : [220, 220, 220];
    const bg: [number, number, number] | undefined = isSelected ? [100, 149, 237] : undefined;

    // Normalize strength to 0-1 (strength is typically 1-5)
    const strengthNorm = (team.strength - 1) / 4;

    return ui.row({ gap: 2 }, [
      ui.text(String(i + 1).padStart(2, " "), { fg, bg }),
      ui.text(team.name.padEnd(18, " "), { fg, bg, bold: isSelected }),
      ui.gauge(strengthNorm, { variant: "compact", thresholds: [{ value: 0.6, variant: "warning" }, { value: 0.8, variant: "error" }] }),
      ui.text(String(team.strength_attack_home).padStart(5, " "), { fg, bg }),
      ui.text(String(team.strength_attack_away).padStart(5, " "), { fg, bg }),
      ui.text(String(team.strength_defence_home).padStart(5, " "), { fg, bg }),
      ui.text(String(team.strength_defence_away).padStart(5, " "), { fg, bg }),
    ]);
  });

  return ui.column({ p: 1, gap: 0 }, [
    ui.text("Premier League Teams", { fg: [100, 149, 237], bold: true }),
    ui.text(""),
    header,
    ui.text("─".repeat(70), { fg: [100, 130, 180] }),
    ...rows,
    ui.text(""),
    ui.text("↑/↓ navigate | b back | q quit", { fg: [120, 140, 180] }),
  ]);
}

function renderPlayers(state: State) {
  const players = getFilteredPlayers(state);
  const teamMap = new Map(state.teams.map((t) => [t.id, t]));

  const sortLabel = (key: SortKey): string => state.sortBy === key ? `[${key.toUpperCase()}]` : key;
  const posLabel = (pos: number | null, label: string): string =>
    state.filterPosition === pos ? `[${label}]` : label;

  const header = ui.row({ gap: 1 }, [
    ui.text("#  ", { fg: [120, 220, 140], bold: true }),
    ui.text("Player          ", { fg: [120, 220, 140], bold: true }),
    ui.text("Team ", { fg: [120, 220, 140], bold: true }),
    ui.text("Pos ", { fg: [120, 220, 140], bold: true }),
    ui.text(" Pts", { fg: [120, 220, 140], bold: true }),
    ui.text("Gls", { fg: [120, 220, 140], bold: true }),
    ui.text("Ast", { fg: [120, 220, 140], bold: true }),
    ui.text(" Price", { fg: [120, 220, 140], bold: true }),
    ui.text(" Form", { fg: [120, 220, 140], bold: true }),
  ]);

  const rows = players.map((player, i) => {
    const isSelected = i === state.playerIndex;
    const fg: [number, number, number] = isSelected ? [20, 20, 20] : [220, 220, 220];
    const bg: [number, number, number] | undefined = isSelected ? [50, 205, 50] : undefined;

    const team = (teamMap.get(player.team)?.short_name ?? "???").padEnd(5, " ");

    const posVariant = player.element_type === 1 ? "warning"
      : player.element_type === 2 ? "info"
      : player.element_type === 3 ? "success"
      : "error";

    // Form is typically 0-10, normalize to 0-1
    const formValue = parseFloat(player.form) / 10;

    return ui.row({ gap: 1 }, [
      ui.text(String(i + 1).padStart(2, " "), { fg, bg }),
      ui.text(player.web_name.slice(0, 16).padEnd(16, " "), { fg, bg, bold: isSelected }),
      ui.text(team, { fg, bg }),
      ui.badge(getPositionName(player.element_type), { variant: posVariant }),
      ui.text(String(player.total_points).padStart(4, " "), { fg, bg }),
      ui.text(String(player.goals_scored).padStart(3, " "), { fg, bg }),
      ui.text(String(player.assists).padStart(3, " "), { fg, bg }),
      ui.text(formatPrice(player.now_cost).padStart(6, " "), { fg, bg }),
      ui.gauge(formValue, { variant: "compact", thresholds: [{ value: 0.5, variant: "warning" }, { value: 0.7, variant: "success" }] }),
    ]);
  });

  return ui.column({ p: 1, gap: 0 }, [
    ui.text("FPL Top Players", { fg: [50, 205, 50], bold: true }),
    ui.text(""),
    ui.row({ gap: 2 }, [
      ui.text("Sort:", { fg: [100, 200, 120] }),
      ui.text(`1:${sortLabel("points")}`, { fg: [180, 220, 180] }),
      ui.text(`2:${sortLabel("goals")}`, { fg: [180, 220, 180] }),
      ui.text(`3:${sortLabel("assists")}`, { fg: [180, 220, 180] }),
      ui.text(`4:${sortLabel("price")}`, { fg: [180, 220, 180] }),
      ui.text(`5:${sortLabel("form")}`, { fg: [180, 220, 180] }),
    ]),
    ui.row({ gap: 2 }, [
      ui.text("Filter:", { fg: [100, 200, 120] }),
      ui.text(`a:${posLabel(null, "All")}`, { fg: [180, 220, 180] }),
      ui.text(`g:${posLabel(1, "GK")}`, { fg: [180, 220, 180] }),
      ui.text(`d:${posLabel(2, "DEF")}`, { fg: [180, 220, 180] }),
      ui.text(`m:${posLabel(3, "MID")}`, { fg: [180, 220, 180] }),
      ui.text(`f:${posLabel(4, "FWD")}`, { fg: [180, 220, 180] }),
    ]),
    ui.text(""),
    header,
    ui.text("─".repeat(75), { fg: [80, 180, 100] }),
    ...rows,
    ui.text(""),
    ui.text("↑/↓ navigate | 1-5 sort | g/d/m/f/a filter | b back | q quit", { fg: [100, 200, 120] }),
  ]);
}

function renderFixtures(state: State) {
  const teamMap = new Map(state.teams.map((t) => [t.id, t]));
  const gwFixtures = state.fixtures.filter((f) => f.event === state.selectedGameweek);
  const currentGw = state.gameweeks.find((g) => g.is_current);
  const gwIndicator = currentGw?.id === state.selectedGameweek ? " (Current)" : "";

  const rows = gwFixtures.map((fixture, i) => {
    const isSelected = i === state.fixtureIndex;
    const homeTeam = teamMap.get(fixture.team_h);
    const awayTeam = teamMap.get(fixture.team_a);

    const fg: [number, number, number] = isSelected ? [20, 20, 20] : [220, 220, 220];
    const bg: [number, number, number] | undefined = isSelected ? [255, 165, 0] : undefined;

    const score = fixture.finished || fixture.started
      ? `${fixture.team_h_score ?? 0} - ${fixture.team_a_score ?? 0}`
      : "vs";

    const liveIndicator = fixture.started && !fixture.finished
      ? ui.badge("LIVE", { variant: "error" })
      : fixture.finished
      ? ui.badge("FT", { variant: "success" })
      : ui.text("    ", {});

    return ui.row({ gap: 1 }, [
      ui.text((homeTeam?.name ?? "Unknown").padEnd(18, " "), { fg, bg, bold: isSelected }),
      ui.text(score.padStart(5, " ").padEnd(7, " "), { fg, bg, bold: true }),
      ui.text((awayTeam?.name ?? "Unknown").padEnd(18, " "), { fg, bg, bold: isSelected }),
      liveIndicator,
      ui.text(formatKickoff(fixture.kickoff_time), { fg: isSelected ? fg : [200, 170, 120], bg }),
    ]);
  });

  if (rows.length === 0) {
    rows.push(ui.text("No fixtures for this gameweek", { fg: [220, 160, 100] }));
  }

  return ui.column({ p: 1, gap: 0 }, [
    ui.text("Premier League Fixtures", { fg: [255, 165, 0], bold: true }),
    ui.text(""),
    ui.text(`Gameweek ${state.selectedGameweek}${gwIndicator}`, { fg: [255, 255, 255], bold: true }),
    ui.text(""),
    ui.text("─".repeat(75), { fg: [200, 140, 80] }),
    ...rows,
    ui.text("─".repeat(75), { fg: [200, 140, 80] }),
    ui.text(""),
    ui.text("←/→ or h/l gameweek | ↑/↓ navigate | b back | q quit", { fg: [220, 160, 100] }),
  ]);
}

app.view((state) => {
  if (state.loading) {
    return ui.column({ p: 2, gap: 1 }, [
      ui.row({ gap: 1 }, [
        ui.spinner({ variant: "circle" }),
        ui.text("Loading FPL data...", { fg: [138, 43, 226], bold: true }),
      ]),
      ui.text("Fetching from fantasy.premierleague.com", { fg: [160, 160, 160] }),
    ]);
  }

  if (state.error) {
    return ui.column({ p: 2 }, [
      ui.text(`Error: ${state.error}`, { fg: [255, 100, 100] }),
      ui.text("Press q to quit", { fg: [160, 160, 160] }),
    ]);
  }

  // Use tabs for navigation
  return ui.column({ p: 1, gap: 0 }, [
    ui.text("Fantasy Premier League TUI", { fg: [138, 43, 226], bold: true }),
    ui.text(""),
    ui.tabs({
      id: "main-nav",
      tabs: [
        { key: "teams", label: "Teams", content: renderTeamsContent(state) },
        { key: "players", label: "Players", content: renderPlayersContent(state) },
        { key: "fixtures", label: "Fixtures", content: renderFixturesContent(state) },
      ],
      activeTab: state.view === "menu" ? "teams" : state.view,
      onChange: (key) => app.update((s) => ({ ...s, view: key as View })),
      variant: "pills",
      position: "top",
    }),
    ui.text(""),
    ui.text("Tab/Shift+Tab switch views | ↑/↓ navigate | q quit", { fg: [120, 140, 180] }),
  ]);
});

await app.start();
