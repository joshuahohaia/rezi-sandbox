import { ui } from "@rezi-ui/core";
import { createNodeApp } from "@rezi-ui/node";
import {
  fetchBootstrap,
  formatPrice,
  getPositionName,
  type Player,
  type Team,
} from "../api/fpl.js";

type SortKey = "points" | "goals" | "assists" | "price" | "form";

interface State {
  players: Player[];
  teams: Team[];
  loading: boolean;
  error: string | null;
  selectedIndex: number;
  sortBy: SortKey;
  filterPosition: number | null; // null = all, 1-4 = position
}

const app = createNodeApp<State>({
  initialState: {
    players: [],
    teams: [],
    loading: true,
    error: null,
    selectedIndex: 0,
    sortBy: "points",
    filterPosition: null,
  },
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

// Fetch data on startup
fetchBootstrap()
  .then((data) => {
    app.update(() => ({
      players: data.elements,
      teams: data.teams,
      loading: false,
      error: null,
      selectedIndex: 0,
      sortBy: "points",
      filterPosition: null,
    }));
  })
  .catch((err) => {
    app.update((s) => ({ ...s, loading: false, error: err.message }));
  });

// Keyboard controls
app.keys({
  up: () => app.update((s) => ({ ...s, selectedIndex: Math.max(0, s.selectedIndex - 1) })),
  down: () => app.update((s) => ({ ...s, selectedIndex: Math.min(getFilteredPlayers(s).length - 1, s.selectedIndex + 1) })),
  j: () => app.update((s) => ({ ...s, selectedIndex: Math.min(getFilteredPlayers(s).length - 1, s.selectedIndex + 1) })),
  k: () => app.update((s) => ({ ...s, selectedIndex: Math.max(0, s.selectedIndex - 1) })),
  "1": () => app.update((s) => ({ ...s, sortBy: "points", selectedIndex: 0 })),
  "2": () => app.update((s) => ({ ...s, sortBy: "goals", selectedIndex: 0 })),
  "3": () => app.update((s) => ({ ...s, sortBy: "assists", selectedIndex: 0 })),
  "4": () => app.update((s) => ({ ...s, sortBy: "price", selectedIndex: 0 })),
  "5": () => app.update((s) => ({ ...s, sortBy: "form", selectedIndex: 0 })),
  g: () => app.update((s) => ({ ...s, filterPosition: s.filterPosition === 1 ? null : 1, selectedIndex: 0 })),
  d: () => app.update((s) => ({ ...s, filterPosition: s.filterPosition === 2 ? null : 2, selectedIndex: 0 })),
  m: () => app.update((s) => ({ ...s, filterPosition: s.filterPosition === 3 ? null : 3, selectedIndex: 0 })),
  f: () => app.update((s) => ({ ...s, filterPosition: s.filterPosition === 4 ? null : 4, selectedIndex: 0 })),
  a: () => app.update((s) => ({ ...s, filterPosition: null, selectedIndex: 0 })),
  q: () => process.exit(0),
  escape: () => process.exit(0),
});

function getFilteredPlayers(state: State): Player[] {
  let filtered = state.players;
  if (state.filterPosition !== null) {
    filtered = filtered.filter((p) => p.element_type === state.filterPosition);
  }
  return sortPlayers(filtered, state.sortBy).slice(0, 25);
}

app.view((state) => {
  if (state.loading) {
    return ui.column({ p: 2 }, [
      ui.text("Loading FPL player data...", { fg: [100, 149, 237] }),
    ]);
  }

  if (state.error) {
    return ui.column({ p: 2 }, [
      ui.text(`Error: ${state.error}`, { fg: [255, 100, 100] }),
    ]);
  }

  const players = getFilteredPlayers(state);
  const teamMap = new Map(state.teams.map((t) => [t.id, t]));

  const sortLabel = (key: SortKey): string => state.sortBy === key ? `[${key.toUpperCase()}]` : key;
  const posLabel = (pos: number | null, label: string): string =>
    state.filterPosition === pos ? `[${label}]` : label;

  const header = ui.row({ gap: 1 }, [
    ui.text("#  ", { fg: [150, 150, 150], bold: true }),
    ui.text("Player              ", { fg: [150, 150, 150], bold: true }),
    ui.text("Team ", { fg: [150, 150, 150], bold: true }),
    ui.text("Pos ", { fg: [150, 150, 150], bold: true }),
    ui.text("  Pts", { fg: [150, 150, 150], bold: true }),
    ui.text(" Gls", { fg: [150, 150, 150], bold: true }),
    ui.text(" Ast", { fg: [150, 150, 150], bold: true }),
    ui.text("  Price", { fg: [150, 150, 150], bold: true }),
    ui.text(" Form", { fg: [150, 150, 150], bold: true }),
  ]);

  const rows = players.map((player, i) => {
    const isSelected = i === state.selectedIndex;
    const fg: [number, number, number] = isSelected ? [20, 20, 20] : [220, 220, 220];
    const bg: [number, number, number] | undefined = isSelected ? [50, 205, 50] : undefined;

    const rank = String(i + 1).padStart(2, " ");
    const name = player.web_name.slice(0, 18).padEnd(20, " ");
    const team = (teamMap.get(player.team)?.short_name ?? "???").padEnd(5, " ");
    const pos = getPositionName(player.element_type).padEnd(4, " ");

    return ui.row({ gap: 1 }, [
      ui.text(rank, { fg, bg }),
      ui.text(name, { fg, bg, bold: isSelected }),
      ui.text(team, { fg, bg }),
      ui.text(pos, { fg, bg }),
      ui.text(String(player.total_points).padStart(5, " "), { fg, bg }),
      ui.text(String(player.goals_scored).padStart(4, " "), { fg, bg }),
      ui.text(String(player.assists).padStart(4, " "), { fg, bg }),
      ui.text(formatPrice(player.now_cost).padStart(7, " "), { fg, bg }),
      ui.text(player.form.padStart(5, " "), { fg, bg }),
    ]);
  });

  return ui.column({ p: 1, gap: 0 }, [
    ui.text("FPL Top Players Dashboard", { fg: [50, 205, 50], bold: true }),
    ui.text(""),
    ui.row({ gap: 2 }, [
      ui.text("Sort:", { fg: [150, 150, 150] }),
      ui.text(`1:${sortLabel("points")}`, { fg: [180, 180, 180] }),
      ui.text(`2:${sortLabel("goals")}`, { fg: [180, 180, 180] }),
      ui.text(`3:${sortLabel("assists")}`, { fg: [180, 180, 180] }),
      ui.text(`4:${sortLabel("price")}`, { fg: [180, 180, 180] }),
      ui.text(`5:${sortLabel("form")}`, { fg: [180, 180, 180] }),
    ]),
    ui.row({ gap: 2 }, [
      ui.text("Filter:", { fg: [150, 150, 150] }),
      ui.text(`a:${posLabel(null, "All")}`, { fg: [180, 180, 180] }),
      ui.text(`g:${posLabel(1, "GK")}`, { fg: [180, 180, 180] }),
      ui.text(`d:${posLabel(2, "DEF")}`, { fg: [180, 180, 180] }),
      ui.text(`m:${posLabel(3, "MID")}`, { fg: [180, 180, 180] }),
      ui.text(`f:${posLabel(4, "FWD")}`, { fg: [180, 180, 180] }),
    ]),
    ui.text(""),
    header,
    ui.text("─".repeat(75), { fg: [80, 80, 80] }),
    ...rows,
    ui.text(""),
    ui.text("↑/↓ or j/k to navigate | q to quit", { fg: [100, 100, 100] }),
  ]);
});

await app.start();
