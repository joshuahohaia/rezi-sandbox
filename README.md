# Rezi TUI - Fantasy Premier League Dashboard

A terminal UI application built with [Rezi](https://rtlzeromemory.github.io/Rezi/) that displays live Fantasy Premier League data.

## Prerequisites

- Node.js 18.18.0+ or Bun 1.3.0+
- Terminal with 256-color support

## Installation

```bash
npm install
```

## Usage

### Main Application

```bash
npm start
```

Launches the full dashboard with menu navigation between views.

### Standalone Examples

```bash
npm run standings   # Teams ranked by FPL strength
npm run players     # Top players dashboard
npm run fixtures    # Gameweek fixtures browser
```

## Controls

### Global

| Key | Action |
|-----|--------|
| `↑/↓` or `j/k` | Navigate up/down |
| `q` | Quit |
| `Escape` | Back to menu / Quit |

### Main App

| Key | Action |
|-----|--------|
| `Enter` | Select menu item |
| `b` | Back to menu |

### Players View

| Key | Action |
|-----|--------|
| `1` | Sort by points |
| `2` | Sort by goals |
| `3` | Sort by assists |
| `4` | Sort by price |
| `5` | Sort by form |
| `g` | Filter goalkeepers |
| `d` | Filter defenders |
| `m` | Filter midfielders |
| `f` | Filter forwards |
| `a` | Show all positions |

### Fixtures View

| Key | Action |
|-----|--------|
| `←/→` or `h/l` | Change gameweek |

## Project Structure

```
src/
├── main.ts              # Main app with navigation
├── api/
│   └── fpl.ts           # FPL API client & types
└── examples/
    ├── standings.ts     # Standalone teams viewer
    ├── players.ts       # Standalone players dashboard
    └── fixtures.ts      # Standalone fixtures browser
```

## FPL API Endpoints Used

| Endpoint | Purpose |
|----------|---------|
| `/bootstrap-static/` | Teams, players, gameweeks |
| `/fixtures/` | Match fixtures and results |

Base URL: `https://fantasy.premierleague.com/api/`

## Resources

- [Rezi Documentation](https://rtlzeromemory.github.io/Rezi/)
- [FPL API Guide](https://www.oliverlooney.com/blogs/FPL-APIs-Explained)
