# Data Schema — Prime Basketball Manager (v1)

## Save (`schemaVersion: 1`)
```json
{
  "meta": {
    "id": "autosave | slot_1 | slot_2 | slot_3",
    "name": "Prime League 2026",
    "createdAt": "2026-12-03T13:20:00.000Z",
    "updatedAt": "2026-12-03T13:20:00.000Z",
    "schemaVersion": 1,
    "seed": "PRIME2026",
    "userTeamId": "BOS"
  },
  "league": {
    "season": 2026,
    "phase": "preseason",
    "teams": [],
    "players": {}
  },
  "history": []
}
```

## Team
```json
{
  "id": "BOS",
  "city": "Boston",
  "name": "Rebels",
  "abbr": "BOS",
  "conference": "East",
  "division": "Atlantic",
  "colors": { "primary": "#16a34a", "secondary": "#dcfce7" },
  "arena": "Harbor Garden",
  "market": 9,
  "roster": ["p_0001", "..."],
  "finance": {
    "payroll": 134500,
    "capSpace": 5500
  }
}
```

## Player
```json
{
  "id": "p_0001",
  "firstName": "Lucas",
  "lastName": "Silva",
  "name": "Lucas Silva",
  "age": 24,
  "country": "BRA",
  "position": "PG",
  "heightCm": 191,
  "weightKg": 88,
  "ratings": {
    "finishing": 76,
    "shooting": 84,
    "playmaking": 88,
    "defense": 74,
    "rebounding": 52,
    "athleticism": 81,
    "iq": 83
  },
  "potential": 89,
  "overall": 82,
  "durability": 86,
  "contract": {
    "salary": 24500,
    "years": 3
  },
  "teamId": "BOS",
  "depth": 0
}
```

## Persistência Local
- **IndexedDB:** banco `prime-basketball-manager` (v1) com stores `saves` (`keyPath: "meta.id"`) e `meta` (`keyPath: "id"`).
- **Fallback:** `localStorage` com prefixo `pbm_fallback_` caso o IndexedDB esteja indisponível.
- **Migração:** `js/persistence/migrate.js` valida e atualiza saves antigos para `SCHEMA_VERSION` atual.
