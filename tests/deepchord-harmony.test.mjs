import test from 'node:test';
import assert from 'node:assert/strict';
import {promises as fs, existsSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {jobProblems} from '../src/contract.mjs';
import {runJob} from '../src/runner.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
// The real DeepChord CLI of the sover-music-agent checkout (org/.venv); the test is skipped where it is not installed.
const REAL_DC = process.env.SOVAFLOW_DEEPCHORD ?? path.resolve(ROOT, '../org/.venv/bin/deepchord');
const tmp = async t => { const d = await fs.mkdtemp(path.join(os.tmpdir(), 'sovaflow-harmony-')); t.after(() => fs.rm(d, {recursive: true, force: true})); return d; };
const hit = (start, duration, pitches) => pitches.map(pitch => ({start, duration, pitch}));
const request = (comp) => ({schema: 'deepchord.harmony-request/1', title: 't', tempo: 80, beats_per_bar: 4, check_track: 'Comp',
  segments: [{bar: 1, start: 0, beats: 4, label: 'Dm9'}, {bar: 2, start: 4, beats: 4, label: 'Gm9'}], tracks: [{name: 'Comp', notes: comp}]});
const job = (req, command) => ({schema: 'sovaflow.job/1', id: 'harmony-job', intention: {text: 'check harmony'},
  steps: [{id: 'harmony', adapter: 'deepchord', action: 'harmony', args: {request: req}}], adapters: {deepchord: {command}}});

test('contract accepts the deepchord harmony action', () => {
  assert.deepEqual(jobProblems(job('/abs/h.json', 'deepchord')), []);
});

test('DeepChord harmony through SovaFlow: verified report with ok and issue count', {skip: !existsSync(REAL_DC) && 'DeepChord CLI not installed'}, async t => {
  const d = await tmp(t);
  const good = path.join(d, 'good.json'), bad = path.join(d, 'bad.json');
  await fs.writeFile(good, JSON.stringify(request([...hit(0, 2, [53, 57, 60, 64]), ...hit(4, 2, [58, 62, 65, 69])])));
  await fs.writeFile(bad, JSON.stringify(request([...hit(0, 2, [53, 56, 60]), ...hit(4, 2, [58, 62, 65, 69])])));
  const r1 = await runJob(job(good, REAL_DC), {home: path.join(d, 'h1')}); const s1 = r1.record.steps[0];
  assert.equal(s1.state, 'verified'); assert.equal(s1.verified.ok, true); assert.equal(s1.verified.segments, 2); assert.equal(s1.verified.issues, 0);
  const r2 = await runJob(job(bad, REAL_DC), {home: path.join(d, 'h2')}); const s2 = r2.record.steps[0];
  assert.equal(s2.state, 'verified'); assert.equal(s2.verified.ok, false); assert.ok(s2.verified.issues >= 1); assert.ok(s2.notes.some(n => n.includes('harmony issue')));
});

test('harmony needs an absolute request path, and a non-JSON answer is not verified', async t => {
  const d = await tmp(t);
  const rel = await runJob(job('rel.json', 'deepchord'), {home: path.join(d, 'h1')});
  assert.notEqual(rel.record.steps[0].state, 'verified');
  const fake = path.join(d, 'fake.mjs');
  await fs.writeFile(fake, '#!/usr/bin/env node\nconsole.log("not json");\n'); await fs.chmod(fake, 0o755);
  const r = await runJob(job(path.join(d, 'x.json'), fake), {home: path.join(d, 'h2')});
  assert.equal(r.record.steps[0].state, 'accepted'); assert.match(r.record.steps[0].error, /JSON report/);
});
