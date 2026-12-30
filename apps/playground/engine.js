// One throwaway instance per run. No credentials, WASI, host imports or shared memory.
onmessage = async ({data: {module, values}}) => {
  try {
    const e = (await WebAssembly.instantiate(module, {})).exports;
    e.__wasm_call_ctors?.();
    const alloc = n => {
      const p = e.blood_alloc(Math.max(n, 1), 16) >>> 0;
      if (!p) throw Error('WebAssembly memory limit reached.');
      return p;
    };
    const args = values.flatMap(text => {
      const bytes = new TextEncoder().encode(text);
      const p = alloc(bytes.length);
      new Uint8Array(e.memory.buffer, p, bytes.length).set(bytes);
      return [p, bytes.length];
    });
    const capacity = 4 * 1024 * 1024;
    const out = alloc(capacity);
    const n = Number(e.ip_analyze(...args, out, capacity));
    if (!n || n > capacity) throw Error('Use a smaller example. Input limit 64 KiB, report limit 4 MiB.');
    const text = new TextDecoder('utf-8', {fatal:true}).decode(new Uint8Array(e.memory.buffer, out, n));
    postMessage({report: JSON.parse(text)});
  } catch (err) {
    postMessage({error: err.message});
  }
};
