// Built-in adapter for files made outside SovaFlow (for example a MIDI file written by your own
// arrangement script). It only reads: the file is hashed and copied into the run as an artifact,
// so later steps (SovaRoll import, …) and the record refer to exactly those bytes.
import {promises as fs, existsSync} from 'node:fs';
import path from 'node:path';
import {countNotes} from '../midi.mjs';

const KINDS = {'.mid': 'midi', '.midi': 'midi', '.json': 'json', '.wav': 'audio'};

export const local = {
  name: 'local',
  async probe() { return {available: true, detail: 'built in (reads local files you name in the job)'}; },
  async run(step, ctx) {
    const file = step.args?.path;
    if (typeof file !== 'string' || !path.isAbsolute(file)) throw new Error('local file step needs args.path as an absolute path');
    const kind = step.args?.kind ?? KINDS[path.extname(file).toLowerCase()] ?? 'file';
    const proposed = {read: file, kind};
    if (!existsSync(file)) return {state: 'unavailable', unavailable: `file not found: ${file}`, proposed};
    if (ctx.dryRun) return {state: 'proposed-only', proposed};
    const bytes = await fs.readFile(file);
    const verified = {bytes: bytes.length};
    if (kind === 'midi') {
      if (bytes.toString('latin1', 0, 4) !== 'MThd') return {state: 'failed', proposed, error: `${path.basename(file)} is not a Standard MIDI File`};
      verified.smf = true; verified.noteCount = countNotes(bytes);
    }
    return {state: 'verified', proposed, accepted: {read: true}, verified, artifacts: [{kind, path: file, editable: step.args?.editable !== false}]};
  },
};
