# Photoreal character assets

The game now supports optional, high-detail GLB character models. Add licensed or self-created assets to this folder:

- `player.glb` — local player and remote multiplayer players.
- `npc-default.glb` — shared fallback model for all NPCs.
- `npc-<npc-id>.glb` — optional NPC-specific model; overrides the shared NPC model.

## Model preparation

- Export as GLB 2.0 with embedded textures (PBR metallic-roughness materials).
- Use a humanoid model in a neutral, upright pose, facing local +Z.
- Keep the feet at ground level; the runtime normalizes model height to about 1.9 world units.
- Include at least one embedded animation clip. An `Idle` / `Standing` clip is preferred; otherwise the first clip is played.
- Keep textures optimized for mobile: 1K–2K maps, compressed geometry/textures where practical, and avoid excessive material slots.
- Use assets that you own or are licensed to redistribute.

If a model file is absent or fails to load, the game automatically keeps its existing procedural character as a fallback. No external model API or paid service is required at runtime.


## VRM humanoid character slots

The runtime also supports VRM 0.x / 1.0 with a humanoid skeleton:

- `hero.vrm` — main player.
- `npc-default.vrm` — shared NPC fallback.
- `npc-<npc-id>.vrm` — optional individual NPC variant, where the id matches `src/data/gameData.js`.

VRM files must contain a humanoid skeleton, at least one renderable SkinnedMesh and real skin weights. Keep each file optimized for mobile and use assets whose licence allows modification, redistribution and use in a game.

The VRM loader is wired into the player and NPC runtime, but these binary files must be added to this folder before the new appearance can show. If a VRM is missing or invalid, the previous visible character remains as a safety fallback.

Deployment note: Vercel deploys automatically from the main branch after each commit. A successful deployment still requires the VRM binary assets listed above to be present.
