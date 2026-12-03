export const TEAMS_CATALOG = [
  // Leste — Atlântico
  { id: 'BOS', city: 'Boston', name: 'Rebels', abbr: 'BOS', conference: 'East', division: 'Atlantic', colors: { primary: '#16a34a', secondary: '#dcfce7' }, arena: 'Harbor Garden', market: 9 },
  { id: 'BKN', city: 'Brooklyn', name: 'Bolts', abbr: 'BKN', conference: 'East', division: 'Atlantic', colors: { primary: '#38bdf8', secondary: '#e0f2fe' }, arena: 'Bridge Dome', market: 9 },
  { id: 'NYK', city: 'New York', name: 'Empire', abbr: 'NYE', conference: 'East', division: 'Atlantic', colors: { primary: '#f97316', secondary: '#3b82f6' }, arena: 'Midtown Coliseum', market: 10 },
  { id: 'PHI', city: 'Philadelphia', name: 'Founders', abbr: 'PHI', conference: 'East', division: 'Atlantic', colors: { primary: '#2563eb', secondary: '#ef4444' }, arena: 'Liberty Center', market: 8 },
  { id: 'TOR', city: 'Toronto', name: 'Towers', abbr: 'TOR', conference: 'East', division: 'Atlantic', colors: { primary: '#dc2626', secondary: '#f8fafc' }, arena: 'North Spire Arena', market: 8 },

  // Leste — Central
  { id: 'CHI', city: 'Chicago', name: 'Forge', abbr: 'CHI', conference: 'East', division: 'Central', colors: { primary: '#e11d48', secondary: '#fef2f2' }, arena: 'Windy Steel Hall', market: 9 },
  { id: 'CLE', city: 'Cleveland', name: 'Anvils', abbr: 'CLE', conference: 'East', division: 'Central', colors: { primary: '#b91c1c', secondary: '#f59e0b' }, arena: 'Lakefront Foundry', market: 6 },
  { id: 'DET', city: 'Detroit', name: 'Motors', abbr: 'DET', conference: 'East', division: 'Central', colors: { primary: '#2563eb', secondary: '#f97316' }, arena: 'Assembly Arena', market: 6 },
  { id: 'IND', city: 'Indiana', name: 'Racers', abbr: 'IND', conference: 'East', division: 'Central', colors: { primary: '#eab308', secondary: '#1d4ed8' }, arena: 'Speedway Fieldhouse', market: 5 },
  { id: 'MIL', city: 'Milwaukee', name: 'Hops', abbr: 'MIL', conference: 'East', division: 'Central', colors: { primary: '#15803d', secondary: '#fde68a' }, arena: 'Brewery Forum', market: 5 },

  // Leste — Sudeste
  { id: 'ATL', city: 'Atlanta', name: 'Flight', abbr: 'ATL', conference: 'East', division: 'Southeast', colors: { primary: '#ef4444', secondary: '#facc15' }, arena: 'Peachtree Terminal', market: 8 },
  { id: 'CHA', city: 'Charlotte', name: 'Crowns', abbr: 'CHA', conference: 'East', division: 'Southeast', colors: { primary: '#06b6d4', secondary: '#a855f7' }, arena: 'Queen City Hive', market: 5 },
  { id: 'MIA', city: 'Miami', name: 'Waves', abbr: 'MIA', conference: 'East', division: 'Southeast', colors: { primary: '#ec4899', secondary: '#22d3ee' }, arena: 'Biscayne Bay Arena', market: 8 },
  { id: 'ORL', city: 'Orlando', name: 'Orbit', abbr: 'ORL', conference: 'East', division: 'Southeast', colors: { primary: '#0ea5e9', secondary: '#e2e8f0' }, arena: 'Launchpad Center', market: 6 },
  { id: 'WAS', city: 'Washington', name: 'Sentinels', abbr: 'WAS', conference: 'East', division: 'Southeast', colors: { primary: '#1d4ed8', secondary: '#ef4444' }, arena: 'Capitol Dome', market: 7 },

  // Oeste — Noroeste
  { id: 'DEN', city: 'Denver', name: 'Peaks', abbr: 'DEN', conference: 'West', division: 'Northwest', colors: { primary: '#eab308', secondary: '#38bdf8' }, arena: 'Mile High Summit', market: 6 },
  { id: 'MIN', city: 'Minnesota', name: 'Frost', abbr: 'MIN', conference: 'West', division: 'Northwest', colors: { primary: '#3b82f6', secondary: '#67e8f9' }, arena: 'Twin Lakes Icehouse', market: 6 },
  { id: 'OKC', city: 'Oklahoma City', name: 'Bison', abbr: 'OKC', conference: 'West', division: 'Northwest', colors: { primary: '#0284c7', secondary: '#fb923c' }, arena: 'Prairie Thunderdome', market: 4 },
  { id: 'POR', city: 'Portland', name: 'Pines', abbr: 'POR', conference: 'West', division: 'Northwest', colors: { primary: '#ef4444', secondary: '#94a3b8' }, arena: 'Cascade Pavilion', market: 5 },
  { id: 'UTA', city: 'Utah', name: 'Canyons', abbr: 'UTA', conference: 'West', division: 'Northwest', colors: { primary: '#f59e0b', secondary: '#6366f1' }, arena: 'Red Rock Arena', market: 4 },

  // Oeste — Pacífico
  { id: 'SFG', city: 'San Francisco', name: 'Fog', abbr: 'SFG', conference: 'West', division: 'Pacific', colors: { primary: '#f59e0b', secondary: '#2563eb' }, arena: 'Bay Bridge Center', market: 10 },
  { id: 'LAC', city: 'Los Angeles', name: 'Comets', abbr: 'LAC', conference: 'West', division: 'Pacific', colors: { primary: '#3b82f6', secondary: '#f43f5e' }, arena: 'Inglewood Bowl', market: 10 },
  { id: 'LAS', city: 'Los Angeles', name: 'Surf', abbr: 'LAS', conference: 'West', division: 'Pacific', colors: { primary: '#a855f7', secondary: '#facc15' }, arena: 'Venice Pavilion', market: 10 },
  { id: 'PHX', city: 'Phoenix', name: 'Sol', abbr: 'PHX', conference: 'West', division: 'Pacific', colors: { primary: '#f97316', secondary: '#a855f7' }, arena: 'Sonoran Dome', market: 7 },
  { id: 'SAC', city: 'Sacramento', name: 'Rush', abbr: 'SAC', conference: 'West', division: 'Pacific', colors: { primary: '#9333ea', secondary: '#cbd5e1' }, arena: 'Gold River Arena', market: 5 },

  // Oeste — Sudoeste
  { id: 'DAL', city: 'Dallas', name: 'Wranglers', abbr: 'DAL', conference: 'West', division: 'Southwest', colors: { primary: '#2563eb', secondary: '#cbd5e1' }, arena: 'Trinity Center', market: 8 },
  { id: 'HOU', city: 'Houston', name: 'Derricks', abbr: 'HOU', conference: 'West', division: 'Southwest', colors: { primary: '#dc2626', secondary: '#cbd5e1' }, arena: 'Spaceport Arena', market: 8 },
  { id: 'MEM', city: 'Memphis', name: 'Blues', abbr: 'MEM', conference: 'West', division: 'Southwest', colors: { primary: '#0ea5e9', secondary: '#fde047' }, arena: 'Beale Street Forum', market: 4 },
  { id: 'NOP', city: 'New Orleans', name: 'Brass', abbr: 'NOP', conference: 'West', division: 'Southwest', colors: { primary: '#ca8a04', secondary: '#7c3aed' }, arena: 'Bayou Hall', market: 4 },
  { id: 'SAS', city: 'San Antonio', name: 'Alamo', abbr: 'SAS', conference: 'West', division: 'Southwest', colors: { primary: '#94a3b8', secondary: '#2dd4bf' }, arena: 'Riverwalk Center', market: 5 },
];
