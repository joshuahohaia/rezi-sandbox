import { ui } from "@rezi-ui/core";
import { createNodeApp } from "@rezi-ui/node";
import {
  fetchBootstrap,
  fetchFixtures,
  type Fixture,
  type Team,
  type Gameweek,
} from "../api/fpl.js";

interface State {
  fixtures: Fixture[];
  teams: Team[];
  gameweeks: Gameweek[];
  loading: boolean;
  error: string | null;
  selectedGameweek: number;
  selectedIndex: number;
}

const app = createNodeApp<State>({
  initialState: {
    fixtures: [],
    teams: [],
    gameweeks: [],
    loading: true,
    error: null,
    selectedGameweek: 1,
    selectedIndex: 0,
  },
});

async function loadData() {
  try {
    const [bootstrap, fixtures] = await Promise.all([
      fetchBootstrap(),
      fetchFixtures(),
    ]);

    const currentGw = bootstrap.events.find((e) => e.is_current)?.id ?? 1;

    app.update(() => ({
      fixtures,
      teams: bootstrap.teams,
      gameweeks: bootstrap.events,
      loading: false,
      error: null,
      selectedGameweek: currentGw,
      selectedIndex: 0,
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

// Keyboard controls
app.keys({
  up: () => app.update((s) => ({ ...s, selectedIndex: Math.max(0, s.selectedIndex - 1) })),
  down: () => app.update((s) => {
    const gwFixtures = s.fixtures.filter((f) => f.event === s.selectedGameweek);
    return { ...s, selectedIndex: Math.min(gwFixtures.length - 1, s.selectedIndex + 1) };
  }),
  j: () => app.update((s) => {
    const gwFixtures = s.fixtures.filter((f) => f.event === s.selectedGameweek);
    return { ...s, selectedIndex: Math.min(gwFixtures.length - 1, s.selectedIndex + 1) };
  }),
  k: () => app.update((s) => ({ ...s, selectedIndex: Math.max(0, s.selectedIndex - 1) })),
  left: () => app.update((s) => ({
    ...s,
    selectedGameweek: Math.max(1, s.selectedGameweek - 1),
    selectedIndex: 0,
  })),
  right: () => app.update((s) => ({
    ...s,
    selectedGameweek: Math.min(38, s.selectedGameweek + 1),
    selectedIndex: 0,
  })),
  h: () => app.update((s) => ({
    ...s,
    selectedGameweek: Math.max(1, s.selectedGameweek - 1),
    selectedIndex: 0,
  })),
  l: () => app.update((s) => ({
    ...s,
    selectedGameweek: Math.min(38, s.selectedGameweek + 1),
    selectedIndex: 0,
  })),
  q: () => process.exit(0),
  escape: () => process.exit(0),
});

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

app.view((state) => {
  if (state.loading) {
    return ui.column({ p: 2 }, [
      ui.text("Loading Premier League fixtures...", { fg: [255, 165, 0] }),
    ]);
  }

  if (state.error) {
    return ui.column({ p: 2 }, [
      ui.text(`Error: ${state.error}`, { fg: [255, 100, 100] }),
    ]);
  }

  const teamMap = new Map(state.teams.map((t) => [t.id, t]));
  const gwFixtures = state.fixtures.filter((f) => f.event === state.selectedGameweek);
  const currentGw = state.gameweeks.find((g) => g.is_current);

  const gwIndicator = currentGw?.id === state.selectedGameweek ? " (Current)" : "";

  const rows = gwFixtures.map((fixture, i) => {
    const isSelected = i === state.selectedIndex;
    const homeTeam = teamMap.get(fixture.team_h);
    const awayTeam = teamMap.get(fixture.team_a);

    const fg: [number, number, number] = isSelected ? [20, 20, 20] : [220, 220, 220];
    const bg: [number, number, number] | undefined = isSelected ? [255, 165, 0] : undefined;

    const homeName = (homeTeam?.name ?? "Unknown").padEnd(20, " ");
    const awayName = (awayTeam?.name ?? "Unknown").padEnd(20, " ");

    let score: string;
    if (fixture.finished) {
      score = `${fixture.team_h_score ?? 0} - ${fixture.team_a_score ?? 0}`;
    } else if (fixture.started) {
      score = `${fixture.team_h_score ?? 0} - ${fixture.team_a_score ?? 0} (LIVE)`;
    } else {
      score = "vs";
    }
    score = score.padStart(8, " ").padEnd(14, " ");

    const kickoff = formatKickoff(fixture.kickoff_time);

    return ui.row({ gap: 1 }, [
      ui.text(homeName, { fg, bg, bold: isSelected }),
      ui.text(score, { fg, bg }),
      ui.text(awayName, { fg, bg, bold: isSelected }),
      ui.text(kickoff, { fg: isSelected ? fg : [150, 150, 150], bg }),
    ]);
  });

  if (rows.length === 0) {
    rows.push(ui.text("No fixtures for this gameweek", { fg: [150, 150, 150] }));
  }

  return ui.column({ p: 1, gap: 0 }, [
    ui.text("Premier League Fixtures", { fg: [255, 165, 0], bold: true }),
    ui.text(""),
    ui.row({ gap: 2 }, [
      ui.text(`Gameweek ${state.selectedGameweek}${gwIndicator}`, { fg: [255, 255, 255], bold: true }),
    ]),
    ui.text(""),
    ui.text("─".repeat(75), { fg: [80, 80, 80] }),
    ...rows,
    ui.text("─".repeat(75), { fg: [80, 80, 80] }),
    ui.text(""),
    ui.text("←/→ or h/l to change gameweek | ↑/↓ or j/k to navigate | q to quit", { fg: [100, 100, 100] }),
  ]);
});

await app.start();
