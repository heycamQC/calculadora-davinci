import test from 'node:test';
import assert from 'node:assert/strict';
import { descargarCsv } from '../src/utils/descargarCsv.js';
const url = 'https://example.test/data.csv';
const esperarAbort = signal => new Promise((_, reject) => {
  if (signal.aborted) reject(signal.reason);
  else signal.addEventListener('abort', () => reject(signal.reason), { once: true });
});
test('descarga CSV sin caché', async () => {
  assert.equal(await descargarCsv(url, { fetcher: async (u, opts) => {
    assert.equal(u, url); assert.equal(opts.cache, 'no-store');
    return { ok: true, text: async () => 'a,b\n1,2' };
  }}), 'a,b\n1,2');
});
test('error HTTP', async () => {
  await assert.rejects(descargarCsv(url, { fetcher: async () => ({ ok: false, status: 503 }) }), /HTTP 503/);
});
test('límite durante conexión', async () => {
  await assert.rejects(descargarCsv(url, { timeoutMs: 10, fetcher: (_, { signal }) => esperarAbort(signal) }), /Tiempo límite/);
});
test('límite durante lectura del cuerpo', async () => {
  await assert.rejects(descargarCsv(url, { timeoutMs: 10, fetcher: async (_, { signal }) => ({ ok: true, text: () => esperarAbort(signal) }) }), /Tiempo límite/);
});
test('cancelación externa durante descarga', async () => {
  const c = new AbortController();
  const p = descargarCsv(url, { signal: c.signal, fetcher: (_, { signal }) => esperarAbort(signal) });
  c.abort();
  await assert.rejects(p, { name: 'AbortError' });
});
test('cancelación previa evita iniciar consulta', async () => {
  const c = new AbortController(); c.abort();
  let llamadas = 0;
  await assert.rejects(descargarCsv(url, { signal: c.signal, fetcher: () => { llamadas++; } }), { name: 'AbortError' });
  assert.equal(llamadas, 0);
});
