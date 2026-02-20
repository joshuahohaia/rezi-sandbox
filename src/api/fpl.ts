const BASE_URL = "https://fantasy.premierleague.com/api";

export interface Team {
  id: number;
  name: string;
  short_name: string;
  strength: number;
  strength_overall_home: number;
  strength_overall_away: number;
  strength_attack_home: number;
  strength_attack_away: number;
  strength_defence_home: number;
  strength_defence_away: number;
}

export interface Player {
  id: number;
  web_name: string;
  first_name: string;
  second_name: string;
  team: number;
  team_code: number;
  element_type: number; // 1=GK, 2=DEF, 3=MID, 4=FWD
  now_cost: number; // divide by 10 for actual price
  total_points: number;
  goals_scored: number;
  assists: number;
  clean_sheets: number;
  minutes: number;
  selected_by_percent: string;
  form: string;
  points_per_game: string;
}

export interface Fixture {
  id: number;
  event: number | null;
  team_h: number;
  team_a: number;
  team_h_score: number | null;
  team_a_score: number | null;
  kickoff_time: string | null;
  finished: boolean;
  started: boolean;
}

export interface Gameweek {
  id: number;
  name: string;
  deadline_time: string;
  finished: boolean;
  is_current: boolean;
  is_next: boolean;
}

export interface BootstrapData {
  teams: Team[];
  elements: Player[];
  events: Gameweek[];
  element_types: { id: number; singular_name: string; plural_name: string }[];
}

export async function fetchBootstrap(): Promise<BootstrapData> {
  const res = await fetch(`${BASE_URL}/bootstrap-static/`);
  if (!res.ok) throw new Error(`FPL API error: ${res.status}`);
  return res.json();
}

export async function fetchFixtures(gameweek?: number): Promise<Fixture[]> {
  const url = gameweek
    ? `${BASE_URL}/fixtures/?event=${gameweek}`
    : `${BASE_URL}/fixtures/`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`FPL API error: ${res.status}`);
  return res.json();
}

export function getPositionName(elementType: number): string {
  const positions: Record<number, string> = {
    1: "GK",
    2: "DEF",
    3: "MID",
    4: "FWD",
  };
  return positions[elementType] ?? "???";
}

export function formatPrice(cost: number): string {
  return `£${(cost / 10).toFixed(1)}m`;
}

export function getTeamById(teams: Team[], id: number): Team | undefined {
  return teams.find((t) => t.id === id);
}
