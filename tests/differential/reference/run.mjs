// Runs the wasip1 reference build. Usage: node run.mjs MODULE ROOT COUNT
import {readFile} from 'node:fs/promises';
import {WASI} from 'node:wasi';
const [module, root, count] = process.argv.slice(2);
const wasi = new WASI({version: 'preview1', args: ['reference', '/cases', count], preopens: {'/cases': root}});
const {instance} = await WebAssembly.instantiate(await readFile(module), wasi.getImportObject());
process.exitCode = wasi.start(instance);
