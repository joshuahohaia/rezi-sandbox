import { ui } from "@rezi-ui/core";
import { createNodeApp } from "@rezi-ui/node";
import { fetchBootstrap, type Team } from "../api/fpl.js";

interface State {
  teams: Team[];
  loading: boolean;
  error: string | null;
  selectedIndex: number;
}

const app = createNodeApp<State>({
  initialState: {
    teams: [],
    loading: true,
    error: null,
    selectedIndex: 0,
  },
});

// Fetch data on startup
fetchBootstrap()
  .then((data) => {
    // Sort teams by strength (descending)
    const sorted = [...data.teams].sort((a, b) => b.strength - a.strength);
    app.update(() => ({ teams: sorted, loading: false, error: null, selectedIndex: 0 }));
  })
  .catch((err) => {
    app.update((s) => ({ ...s, loading: false, error: err.message }));
  });

// Keyboard navigation
app.keys({
  up: () => app.update((s) => ({ ...s, selectedIndex: Math.max(0, s.selectedIndex - 1) })),
  down: () => app.update((s) => ({ ...s, selectedIndex: Math.min(s.teams.length - 1, s.selectedIndex + 1) })),
  j: () => app.update((s) => ({ ...s, selectedIndex: Math.min(s.teams.length - 1, s.selectedIndex + 1) })),
  k: () => app.update((s) => ({ ...s, selectedIndex: Math.max(0, s.selectedIndex - 1) })),
  q: () => process.exit(0),
  escape: () => process.exit(0),
});

app.view((state) => {
  if (state.loading) {
    return ui.column({ p: 2 }, [
      ui.text("Loading Premier League teams...", { fg: [100, 149, 237] }),
    ]);
  }

  if (state.error) {
    return ui.column({ p: 2 }, [
      ui.text(`Error: ${state.error}`, { fg: [255, 100, 100] }),
    ]);
  }

  const header = ui.row({ gap: 2 }, [
    ui.text("# ", { fg: [150, 150, 150], bold: true }),
    ui.text("Team                ", { fg: [150, 150, 150], bold: true }),
    ui.text("STR", { fg: [150, 150, 150], bold: true }),
    ui.text("  ATK-H", { fg: [150, 150, 150], bold: true }),
    ui.text("  ATK-A", { fg: [150, 150, 150], bold: true }),
    ui.text("  DEF-H", { fg: [150, 150, 150], bold: true }),
    ui.text("  DEF-A", { fg: [150, 150, 150], bold: true }),
  ]);

  const rows = state.teams.map((team, i) => {
    const isSelected = i === state.selectedIndex;
    const fg: [number, number, number] = isSelected ? [56, 0, 60] : [220, 220, 220];
    const bg: [number, number, number] | undefined = isSelected ? [100, 149, 237] : undefined;

    const rank = String(i + 1).padStart(2, " ");
    const name = team.name.padEnd(20, " ");

    return ui.row({ gap: 2 }, [
      ui.text(rank, { fg, bg }),
      ui.text(name, { fg, bg, bold: isSelected }),
      ui.text(String(team.strength).padStart(3, " "), { fg, bg }),
      ui.text(String(team.strength_attack_home).padStart(6, " "), { fg, bg }),
      ui.text(String(team.strength_attack_away).padStart(6, " "), { fg, bg }),
      ui.text(String(team.strength_defence_home).padStart(6, " "), { fg, bg }),
      ui.text(String(team.strength_defence_away).padStart(6, " "), { fg, bg }),
    ]);
  });

  return ui.column({ p: 1, gap: 0 }, [
    ui.text("Premier League Teams by Strength", { fg: [100, 149, 237], bold: true }),
    ui.text(""),
    header,
    ui.text("─".repeat(70), { fg: [80, 80, 80] }),
    ...rows,
    ui.text(""),
    ui.text("↑/↓ or j/k to navigate | q to quit", { fg: [100, 100, 100] }),
  ]);
});

await app.start();
