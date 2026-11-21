# CONTEXT — Sovereign Flow / SovaFlow

Updated: 2026-11-10. Version 0.1.0: F-001–F-004 implemented and tested (Node.js 22+, no dependencies).

## Identity
- Repository: Sovereign-Music-Lab/SovaFlow, intended branch main.
- Role: optional orchestration of DeepChord, Sovereign DAW and the human feedback loop.
- Status: executable CLI (`bin/sovaflow.mjs`): contract, synthetic adapter, optional SovaRoll and DeepChord/Logic adapters, feedback iteration, bilingual menu and double-click starters.

## Operating policy
- Receiving coding environment: Gemma 4 26B, MLX, M5 Pro, 24 GB unified memory (user-specified target).
- Exact model artifact, quantization, runtime tool support, context cap and performance: not verified by this handoff.
- Use local Gemma 4 for the next coding stage. No silent model substitution or automatic cloud escalation.
- The High/Middle/Low method is reusable planning guidance; it does not override the current model lock or license.
- Read one task and bounded source excerpts. Measure real context/memory usage; do not assume a safe token count from RAM alone.
- 2026-11-10 measurement (Codex 0.167, Ollama `gemma4:12b-mlx`, lean profile): the first request here is about 4.2k tokens; the earlier 163k-token overflow came from globally enabled tool schemas, not repository files. See [docs/context/local-small-model-2026-11-10.md](docs/context/local-small-model-2026-11-10.md).

## Durable decisions
- Credits: Hee-sung Kang, Do-won Lee, Sungmo Park; keep them under README titles.
- README structure: title, authors/credits, abstract, contents, then details; maintain English and Korean editions.
- Tools remain independently usable. Cross-links are navigation, not hidden runtime dependencies.
- Target loop: human → local LLM (optional RAG/LoRA) → Sovereign DAW → autonomous composition → Logic Pro MCP → result → human feedback → repeat.
- Current capability and future architecture are separate. Preserve editable sources and actual evidence.

## Current state and evidence
- Runtime chosen 2026-11-09 at the maintainer's request: Node.js 22+, built-in modules only (see TASKS.md).
- `npm test`: 10 tests pass (contract, synthetic loop, iteration/stop rules, SovaRoll adapter vs HTTP test double, DeepChord adapter vs CLI test double, cancel/resume, CLI).
- Real check 2026-11-09: SovaRoll 0.129 server (temporary project) + real `deepchord demo`: import verified, MIDI export verified, rename + undo verified. Not exercised: `deepchord compose` with a real local model, Logic Pro opening, Windows starter.
- This session was a Claude cloud session explicitly requested by the maintainer on 2026-11-09 ("finish SovaFlow … then commit and push everything"); the repository default policy (local Gemma 4) is unchanged for later sessions.
- Docs: README (en/ko) includes copyable CLI and menu commands; docs/CONTRACT.en.md/.ko.md. All referenced terminal screenshots were replaced with text on 2026-11-10. The 2026-11-10 follow-up `npm test` completed successfully with 10 passing tests.

## Next task
- F-005 (human trial with a real local model and Logic), then F-006 render step. See TASKS.md.

## Navigation
- [Organization](https://github.com/Sovereign-Music-Lab)
- [Website](https://sovereign-music-lab.github.io/)
- [DeepChord](https://github.com/Sovereign-Music-Lab/DeepChord)
- [Sovereign DAW](https://github.com/Sovereign-Music-Lab/sovaroll-DAW)
- [Sovereign Flow](https://github.com/Sovereign-Music-Lab/SovaFlow)

## Update rule
Read AGENTS.md, this file, Git status, then one task. Update this English file after each completed/blocked task and before ending a session. Keep it short; archive detail under docs/context/. Recheck the working directory and remote whenever switching repositories. Git and actual test output outrank stale summaries. Publication must be verified against the remote; this document alone is not proof of a push.

- 2026-11-10: built-in examples no longer shadow adapter environment settings; explicit job configuration still has priority. Local Gemma 4 12B generated the bounded change and regression test. Verification: npm test 11 passed; real DeepChord demo + isolated SovaRoll server import and MIDI export verified. Audible output not verified.

- 2026-11-10: Bilingual README now explains the fixed practice example, result path, feedback, and stop rule.

- 2026-11-17 (Claude, maintainer-requested): the three bundled jobs were run for real with DeepChord (`gpt-oss:20b`), an isolated SovaRoll 0.129 server and Logic Pro 13: `synthetic-loop` (+feedback, iterate), `deepchord-to-sovaroll` (12 notes identical after export), `deepchord-compose-loop` (verified / verified / accepted; version 2 followed the feedback note and reached SovaRoll revision 3 and Logic). Changes: no placeholder model in the example (`args.model` or `DEEPCHORD_MODEL`), `SOVAFLOW_LOGIC_MCP_CONFIG`, 45-minute compose timeout, feedback note becomes the next compose request, new `deepchord` action `lead`, new adapter `local` (`file`). README has the 12-command table in both languages; CONTRACT docs updated. `npm test`: 16 pass. Audible output not verified. Nothing committed or pushed. See TASKS.md.

- 2026-11-22 (Claude, maintainer asked to make sover-music-agent work on another computer): deepchord `harmony` action (adapter + contract, `tests/deepchord-harmony.test.mjs`) runs DeepChord's new no-model chord-segment check; used by sover-music-agent's instrumental mode. Contract docs (en/ko) now list it. Committed together with the 2026-11-17 `lead` action, local adapter and pipeline12 tests that were still uncommitted. `npm test` 19 pass. DeepChord counterpart pushed as 11b4227.
