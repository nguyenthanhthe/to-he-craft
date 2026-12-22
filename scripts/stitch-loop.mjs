import { execFileSync, spawnSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const workspace = 'f2c6a00d-321c-47a8-bcfd-3ace16729bfa';
const args = process.argv.slice(2);
const send = args.includes('--send');
const id = 'dc78f57b-be6f-42b5-9136-369e3f641ecf';
const create = args.includes('--create');
if (args.some(arg => !['--send', '--create'].includes(arg))) {
  throw new Error('Usage: node scripts/stitch-loop.mjs [--send] [--create]');
}

// Avoid shell quoting and command interpolation, especially for JSON on Windows.
const windows = process.platform === 'win32';
const cli = windows
  ? [process.execPath, join(process.env.APPDATA, 'npm/node_modules/@google/stitch/dist/stitch.js')]
  : ['stitch'];
function stitch(...params) {
  const output = execFileSync(cli[0], [...cli.slice(1), ...params], { encoding: 'utf8' });
  const result = JSON.parse(output);
  if (result.success === false) throw new Error(result.error.message);
  return result;
}

const schema = stitch('create', 'context', '--schema');
if (!schema.properties?.body) throw new Error('Unexpected context schema');
const checks = ['scripts/run-atelier-tests.mjs', 'scripts/optimize-stitch.mjs'].map(script => {
  const result = spawnSync(process.execPath, [script, ...(script.includes('optimize') ? ['--check'] : [])],
    { stdio: 'ignore', timeout: 120000 });
  if (result.error || result.status === null) throw result.error ?? new Error('Check interrupted');
  return { script, exitCode: result.status };
});
const files = [
  'out/index.html', 'public/game-art/landing-village.webp',
  ...['village', 'trays', 'hands', 'artisan'].map(name => 'public/art/stitch-' + name + '.avif'),
].map(file => {
  const stat = statSync(file);
  return { file, bytes: stat.size, modified: stat.mtime.toISOString() };
});
const payload = {
  dataSource: 'tohe-studio-local-qa',
  description: 'Local test and asset verification exit codes, static export index and opening asset byte sizes. No player events. Export may predate checks.',
  data: { collectedAt: new Date().toISOString(), checks, files },
};
const command = [...(create ? ['create', 'context'] : ['edit', 'context', id]),
  '--workspace', workspace, '--json', JSON.stringify(payload), '--format=json'];
if (!create) stitch('edit', 'context', '--schema');
stitch(...command, '--dry-run');
console.log('Dry run OK', JSON.stringify(payload, null, 2));
if (send) {
  const result = stitch(...command);
  console.log('Stitch context', result.data?.name ?? result.data?.id ?? result.name ?? result.id ?? result.data?.context?.name ?? Object.keys(result));
}
if (checks.some(check => check.exitCode)) process.exitCode = 1;
