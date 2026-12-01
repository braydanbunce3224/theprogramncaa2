# Dribble Name Pack Format

Players can import custom school names. The default game ships with fictional names.

## JSON format
```json
{
  "kind": "dribble-2026-names",
  "version": 1,
  "id": "my-pack",
  "title": "My Custom Names",
  "note": "Optional note shown in the UI",
  "teams": {
    "duke": {
      "name": "Durham",
      "mascot": "Hillmen",
      "abbr": "DUR",
      "city": "Durham",
      "colors": ["#003087", "#ffffff"],
      "arena": "The Indoor",
      "conference": "ACC"
    }
  },
  "conferences": {
    "ACC": { "name": "Coastal", "short": "Coastal" }
  }
}
```

Required per team: `name`.  
Optional: `mascot` / `nickname`, `abbr`, `city`, `colors`, `arena`, `conference`.

The importer validates the file and shows a clear error if the format is wrong or no known school ids match.

The bundled real-name pack lives at `src/game/packs/real-schools.json` and can be exported for players.
