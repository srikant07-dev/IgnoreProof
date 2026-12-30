// The native CLI and the WebAssembly module must report the same findings.
// Usage: node parity.mjs CLI_EXE WASM WORK REAL. WORK must not exist yet.
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
const [exe, wasm, work, real] = process.argv.slice(2);
const module = new WebAssembly.Module(readFileSync(wasm));

function browser(...values) {
  const e = new WebAssembly.Instance(module, {}).exports;
  e.__wasm_call_ctors?.();
  const args = values.flatMap(text => {
    const bytes = new TextEncoder().encode(text), p = e.blood_alloc(Math.max(bytes.length, 1), 16) >>> 0;
    new Uint8Array(e.memory.buffer, p, bytes.length).set(bytes);
    return [p, bytes.length];
  });
  const size = 4 * 1024 * 1024, out = e.blood_alloc(size, 16) >>> 0, n = Number(e.ip_analyze(...args, out, size));
  if (!n || n > size) throw Error('no report');
  return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(new Uint8Array(e.memory.buffer, out, n)));
}

mkdirSync(work);
const key = f => JSON.stringify([f.id, f.severity, f.path, f.line, f.message, f.suggestion]);
let projects = 0, findings = 0, bad = 0, slowest = 0;
for (const name of readdirSync(real).filter(n => n.endsWith('.txt'))) {
  const dir = join(work, name), git = readFileSync(join(real, name), 'utf8'), docker = 'node_modules\n*.log\n';
  mkdirSync(dir);
  writeFileSync(join(dir, '.gitignore'), readFileSync(join(real, name)));
  writeFileSync(join(dir, '.dockerignore'), docker);
  const start = performance.now();
  const run = () => execFileSync(exe, ['scan', '--dir', dir, '--json', '--fail-on', 'never'], {encoding: 'utf8', maxBuffer: 1 << 26});
  const first = run();
  slowest = Math.max(slowest, performance.now() - start);
  if (projects < 10 && first !== run()) { bad++; console.error('not deterministic', name); }
  const native = JSON.parse(first).findings.map(key), web = browser(git, docker, '', '').findings.map(key);
  projects++; findings += native.length;
  if (native.join('\n') !== web.join('\n')) {
    bad++;
    const i = native.findIndex((x, k) => x !== web[k]);
    console.error('DIFF', name, native.length, web.length, native[i], web[i]);
  }
}
console.log(`projects=${projects} findings=${findings} mismatches=${bad} slowest_scan_ms=${Math.round(slowest)}`);
process.exitCode = bad ? 1 : 0;
