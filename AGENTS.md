- Game mode lives on `worldData.gameMode` (read via `getGameMode`); Campaign-only end-of-run logic goes through `finishRun` in GameScreen — keeps Perpetual behavior untouched.
- Resolve quest progress, rewards, and travel in the timer callback, not inside React state updater functions, to avoid replaying side effects during rendering.
- Pass freshly resolved death causes and fatal wounds directly to Campaign reporting; state setters do not make them synchronously available.
- LoveQuest rules and active-play timing live in `src/lib/loveQuest.ts`; GameScreen orchestrates stages and persistence so the timing and dynasty rules stay independently testable.

- Randoma rules live in `src/lib/randoma.ts`; only difficulty 6 creates masks. Identity stays uncertain during play and victories; only Campaign death morgues may reveal R markers, including saved departed-companion records.
- Resolve encounter and bond event rolls in the quest callback before pure setters; this prevents duplicate recruitment and narrative effects during React updater replay.
- Run game-rule tests with `bun run test --maxWorkers=2`; Vitest uses the shared jsdom setup and alias.
