# SovaFlow implementation queue

Runtime decision (2026-11-09, maintainer request "do SovaFlow design and tasks and finish"): **Node.js 22+, built-in modules only, no npm dependencies** — the same runtime as SovaRoll, so non-programmers install one thing. DeepChord stays a separate Python program reached through its CLI.

## F-001 — standalone workflow contract (done 2026-11-09)

- `src/contract.mjs`: `sovaflow.job/1` and `sovaflow.record/1`, step states, retry identity, record validator, stop rules. Spec: [docs/CONTRACT.en.md](docs/CONTRACT.en.md).
- Synthetic examples in `examples/`; local dry-run validator `sovaflow validate` and `sovaflow run JOB --dry-run`; works with no sibling repository, LLM, dataset or app.
- Missing capabilities are recorded `unavailable`; no simulated MCP or audible success.
- Evidence: `npm test` (contract tests).

## F-002 — optional SovaRoll adapter (done 2026-11-09)

- `src/adapters/sovaroll.mjs`: `state`, `import-midi`, `command` (SovaRoll dry-run validation first), `export-midi`, `undo` of an edit from the same run.
- Revision + document guards on every write; `revision.after` taken from SovaRoll's response; undo refuses after foreign edits.
- Evidence: tests with an HTTP test double; real SovaRoll 0.129 server run (import verified, export verified, rename + undo verified).

## F-003 — optional DeepChord / Logic handoff (done 2026-11-09)

- `src/adapters/deepchord.mjs`: only documented CLI operations `demo`, `compose`, `validate`, `feedback`, `logic open`.
- `logic-open` is capped at `accepted`; import and sound are not claimed.
- Evidence: tests with a CLI test double; real `deepchord demo` run. Not exercised: real `compose` with a local model, real Logic opening.

## F-004 — feedback iteration (done 2026-11-09)

- `sovaflow feedback` (rating, note, `--heard`, `--stop`), `sovaflow iterate` with stop rules, `previousRun` lineage, feedback history in the next job, DeepChord `--previous-run`.
- Synthetic end-to-end replay across iterations in tests; CLI end-to-end test.

## Environment configuration fix (done 2026-11-10)

- Bundled jobs no longer hard-code adapter defaults, so environment overrides work; explicit job settings retain priority. `npm test`: 11 passed. Real DeepChord demo and isolated SovaRoll server verified import and export.

## Pipeline of 12 commands and the song flow (done 2026-11-17)

- All 12 commands of the "composition pipeline" diagram were run on the maintainer's Mac with `gpt-oss:20b`; the table is in the README (en/ko). `tests/pipeline12.test.mjs` runs the three bundled jobs as shipped.
- `deepchord-compose-loop` no longer ships a placeholder model: the model comes from `args.model` or `DEEPCHORD_MODEL`; `SOVAFLOW_LOGIC_MCP_CONFIG` is optional. From the second version on, the human's feedback note is the compose request (before, only the original text was sent again).
- New `deepchord` action `lead` (a sung melody over a supplied form, no bar limit, revised from feedback) and new built-in adapter `local` with action `file` (hash and keep a local file so it can be imported with evidence). Contract docs updated in both languages.
- Real run (F-005, partly): compose → SovaRoll import → Logic open reached verified / verified / accepted, and the second version followed the feedback. Listening was not done by the agent.

## Next (planned, not started)

- **F-005 — real composition trial (human):** the machine part ran on 2026-11-17 (above); still open: the human's listening notes recorded with `sovaflow feedback --heard`.
- **F-006 — SovaRoll render step:** add `render-mix` using SovaRoll's render job API, copying the WAV as an artifact (still `not-verified` audibly).
- **F-007 — job editor in the menu:** let a non-programmer create a job (intention text, bars, which apps) from the menu without editing JSON.
- **F-008 — DeepChord session/edit operations:** consider `logic edit-note` / `move-region` (project copies) once their outputs are stable; keep project-copy semantics.
- **F-009 — Windows check:** verify `Start SovaFlow.bat` and paths on Windows.
