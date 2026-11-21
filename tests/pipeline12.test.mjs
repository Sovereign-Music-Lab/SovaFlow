// The SovaFlow half of the 12-command pipeline diagram (commands 10-12).
// Runs the three bundled jobs exactly as shipped, against labelled test doubles.
import test from 'node:test';
import assert from 'node:assert/strict';
import {promises as fs} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {runJob, addFeedback, iterate} from '../src/runner.mjs';
import {jobProblems} from '../src/contract.mjs';
import {readJson} from '../src/store.mjs';
import {startFakeSovaroll} from './fixtures/fake-sovaroll.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const FAKE_DC = path.join(ROOT, 'tests/fixtures/fake-deepchord.mjs');
const example = name => readJson(path.join(ROOT, 'examples', name + '.job.json'));
const tmp = async t => { const d = await fs.mkdtemp(path.join(os.tmpdir(), 'sovaflow-p12-')); t.after(() => fs.rm(d, {recursive: true, force: true})); return d; };
const shape = job => job.steps.map(s => `${s.adapter}:${s.action}`);
function withEnv(t, values) {
  const old = Object.fromEntries(Object.keys(values).map(k => [k, process.env[k]]));
  Object.assign(process.env, values);
  t.after(() => { for (const [k, v] of Object.entries(old)) if (v === undefined) delete process.env[k]; else process.env[k] = v; });
}

test('diagram jobs 10-12 ship with the documented steps and no placeholders', async () => {
  const expected = {
    'synthetic-loop': ['synthetic:compose', 'synthetic:note'],
    'deepchord-to-sovaroll': ['deepchord:demo', 'sovaroll:state', 'sovaroll:import-midi', 'sovaroll:export-midi'],
    'deepchord-compose-loop': ['deepchord:compose', 'sovaroll:import-midi', 'deepchord:logic-open'],
  };
  for (const [name, steps] of Object.entries(expected)) {
    const job = await example(name);
    assert.deepEqual(jobProblems(job), [], name);
    assert.deepEqual(shape(job), steps, name);
    assert.doesNotMatch(JSON.stringify(job), /YOUR_[A-Z_]+/, name);
  }
});

test('10 synthetic-loop: 4-bar MIDI, feedback, next version', async t => {
  const home = await tmp(t);
  const first = await runJob(await example('synthetic-loop'), {home});
  assert.equal(first.record.status, 'completed');
  assert.equal(first.record.steps[0].verified.noteCount, 16);
  await addFeedback(first.runDir, {rating: 2, note: 'try again'});
  const second = await iterate(first.runDir, {home});
  assert.equal(second.record.iteration, 2);
  assert.equal(second.record.status, 'completed');
});

test('11 deepchord-to-sovaroll: demo is imported as a track and exported as MIDI', async t => {
  const home = await tmp(t), runs = await tmp(t), fake = await startFakeSovaroll(); t.after(fake.close);
  withEnv(t, {SOVAFLOW_DEEPCHORD: FAKE_DC, SOVAFLOW_SOVAROLL_URL: fake.url, FAKE_DEEPCHORD_RUNS: runs});
  const {record, runDir} = await runJob(await example('deepchord-to-sovaroll'), {home});
  assert.equal(record.status, 'completed');
  assert.deepEqual(record.steps.map(s => s.state), ['verified', 'verified', 'verified', 'verified']);
  assert.equal(record.steps[2].verified.addedTracks, 1);
  const exported = path.resolve(runDir, record.steps[3].artifacts[0].path);
  assert.equal((await fs.readFile(exported)).toString('latin1', 0, 4), 'MThd');
});

test('12 deepchord-compose-loop: compose -> SovaRoll -> Logic open, then feedback makes the next version', async t => {
  const home = await tmp(t), runs = await tmp(t), log = path.join(runs, 'calls.jsonl'), fake = await startFakeSovaroll(); t.after(fake.close);
  withEnv(t, {SOVAFLOW_DEEPCHORD: FAKE_DC, SOVAFLOW_SOVAROLL_URL: fake.url, FAKE_DEEPCHORD_RUNS: runs, FAKE_DEEPCHORD_LOG: log,
    DEEPCHORD_MODEL: 'local-test:1b', SOVAFLOW_LOGIC_MCP_CONFIG: '/tmp/logic.toml'});
  const first = await runJob(await example('deepchord-compose-loop'), {home});
  assert.equal(first.record.status, 'completed');
  assert.deepEqual(first.record.steps.map(s => s.state), ['verified', 'verified', 'accepted'], 'Logic opening is never "verified"');
  await addFeedback(first.runDir, {rating: 3, note: 'more space in bar 2'});
  const second = await iterate(first.runDir, {home});
  assert.equal(second.record.status, 'completed');
  assert.equal(fake.project.revision, 2, 'each version is imported into SovaRoll');
  const calls = (await fs.readFile(log, 'utf8')).trim().split('\n').map(l => JSON.parse(l));
  const composes = calls.filter(c => c[0] === 'compose'), opens = calls.filter(c => c[0] === 'logic');
  assert.equal(composes.length, 2);
  for (const c of composes) assert.equal(c[c.indexOf('--model') + 1], 'local-test:1b', 'DEEPCHORD_MODEL reaches the command');
  assert.equal(composes[1][composes[1].indexOf('--previous-run') + 1], first.record.steps[0].deepchordRun, 'next version revises the previous one');
  assert.equal(composes[0][1], 'A warm eight-bar piano ballad in a slow tempo', 'first version uses the request as written');
  assert.match(composes[1][1], /^more space in bar 2\n\(Original request: A warm eight-bar piano ballad in a slow tempo; previous version rated 3\/5\)$/, 'the feedback note is the next request');
  assert.equal(opens.length, 2);
  for (const c of opens) assert.equal(c[c.indexOf('--mcp-config') + 1], '/tmp/logic.toml');
});

test('song flow: DeepChord lead (any length) is revised from feedback; a local MIDI goes into SovaRoll and back', async t => {
  const home = await tmp(t), runs = await tmp(t), log = path.join(runs, 'calls.jsonl'), fake = await startFakeSovaroll(); t.after(fake.close);
  withEnv(t, {SOVAFLOW_DEEPCHORD: FAKE_DC, SOVAFLOW_SOVAROLL_URL: fake.url, FAKE_DEEPCHORD_RUNS: runs, FAKE_DEEPCHORD_LOG: log, DEEPCHORD_MODEL: 'local-test:1b'});
  const request = path.join(runs, 'Lead_Request.json'); await fs.writeFile(request, '{}');
  const leadJob = {schema: 'sovaflow.job/1', id: 'song-lead', intention: {text: 'lead melody for a song'}, steps: [{id: 'lead', adapter: 'deepchord', action: 'lead', args: {request}}], policy: {maxIterations: 5}};
  assert.deepEqual(jobProblems(leadJob), []);
  const first = await runJob(leadJob, {home});
  assert.equal(first.record.steps[0].state, 'verified');
  assert.deepEqual(first.record.steps[0].verified.phrases, {valid: 1, repaired: 0, failed: 0});
  assert.ok(first.record.steps[0].artifacts.some(a => a.kind === 'lead') && first.record.steps[0].artifacts.some(a => a.kind === 'midi'));
  await addFeedback(first.runDir, {rating: 2, note: 'chorus should climb'});
  const second = await iterate(first.runDir, {home});
  assert.equal(second.record.steps[0].state, 'verified');
  const calls = (await fs.readFile(log, 'utf8')).trim().split('\n').map(l => JSON.parse(l)).filter(c => c[0] === 'lead');
  assert.equal(calls[0].includes('--previous-run'), false);
  assert.equal(calls[1][calls[1].indexOf('--previous-run') + 1], first.record.steps[0].deepchordRun);
  assert.equal(calls[1][calls[1].indexOf('--note') + 1], 'chorus should climb');
  assert.equal(calls[1][calls[1].indexOf('--model') + 1], 'local-test:1b');
  const scoped = await runJob({...leadJob, intention: {...leadJob.intention, feedbackHistory: [{iteration: 1, rating: 2, note: 'bridge lower'}]}, steps: [{...leadJob.steps[0], args: {request, sections: ['Bridge', 'Outro']}}]}, {home, iteration: 2, previous: {dir: first.runDir, record: first.record}});
  assert.equal(scoped.record.steps[0].state, 'verified');
  const scopedCall = (await fs.readFile(log, 'utf8')).trim().split('\n').map(l => JSON.parse(l)).filter(c => c[0] === 'lead').at(-1);
  assert.equal(scopedCall[scopedCall.indexOf('--sections') + 1], 'Bridge,Outro');

  const midi = path.join(first.runDir, first.record.steps[0].artifacts.find(a => a.kind === 'midi').path);
  const dawJob = {schema: 'sovaflow.job/1', id: 'song-to-sovaroll', intention: {text: 'keep the composed MIDI editable in SovaRoll'}, steps: [
    {id: 'composed', adapter: 'local', action: 'file', args: {path: midi}},
    {id: 'import', adapter: 'sovaroll', action: 'import-midi', input: 'composed:midi'},
    {id: 'export', adapter: 'sovaroll', action: 'export-midi'}]};
  assert.deepEqual(jobProblems(dawJob), []);
  const daw = await runJob(dawJob, {home});
  assert.deepEqual(daw.record.steps.map(s => s.state), ['verified', 'verified', 'verified']);
  assert.equal(daw.record.steps[0].verified.noteCount, 1);
  assert.match(daw.record.steps[0].artifacts[0].sha256, /^[0-9a-f]{64}$/);
  const missing = await runJob({...dawJob, steps: [{id: 'composed', adapter: 'local', action: 'file', args: {path: path.join(runs, 'nope.mid')}}]}, {home});
  assert.equal(missing.record.steps[0].state, 'unavailable');
  const notMidi = await runJob({...dawJob, steps: [{id: 'composed', adapter: 'local', action: 'file', args: {path: request, kind: 'midi'}}]}, {home});
  assert.equal(notMidi.record.steps[0].state, 'failed');
});
