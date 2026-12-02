const texto = v => String(v ?? '').trim();

export function transformarConfiguracion(rows, headers) {
  if (!['clave', 'valor', 'descripcion'].every(h => headers.includes(h)) || new Set(headers).size !== headers.length) return null;
  const valores = new Map();
  for (const row of rows) {
    const clave = texto(row.clave);
    if (!clave.startsWith('prueba_nivel_')) continue;
    if (valores.has(clave)) return null;
    valores.set(clave, texto(row.valor));
  }
  if (!['true', 'verdadero'].includes((valores.get('prueba_nivel_activa') || '').toLowerCase())) return null;
  const precioTexto = valores.get('prueba_nivel_precio') || '';
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(precioTexto)) return null;
  const precio = Number(precioTexto.replace(',', '.'));
  if (!Number.isFinite(precio) || precio < 0) return null;
  const titulo = valores.get('prueba_nivel_titulo');
  const descripcion = valores.get('prueba_nivel_descripcion');
  if (!titulo || !descripcion) return null;
  try {
    const url = new URL(valores.get('prueba_nivel_url'));
    if (url.protocol !== 'https:' || url.hostname !== 'calendly.com' || url.username || url.password || url.port || url.pathname === '/') return null;
    return { titulo, descripcion, precio, url: url.href };
  } catch { return null; }
}

export async function fetchConfiguracion({ url = import.meta.env?.VITE_CONFIGURACION_CSV_URL, fetcher = globalThis.fetch, parser, signal, advertir = console.warn } = {}) {
  if (!texto(url) || signal?.aborted) return null;
  const controller = new AbortController();
  const cancelar = () => controller.abort();
  signal?.addEventListener('abort', cancelar, { once: true });
  const timer = setTimeout(cancelar, 8000);
  try {
    const respuesta = await fetcher(url, { signal: controller.signal, cache: 'no-store' });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const csv = await respuesta.text();
    const lector = parser ?? (await import('papaparse')).default;
    const resultado = lector.parse(csv, { header: true, skipEmptyLines: 'greedy', transformHeader: h => texto(h).replace(/^\uFEFF/, '') });
    if (resultado.errors?.length || Object.keys(resultado.meta?.renamedHeaders ?? {}).length) throw new Error('CSV inválido');
    return transformarConfiguracion(resultado.data, resultado.meta?.fields ?? []);
  } catch (error) {
    if (!signal?.aborted) advertir('[Configuración] Prueba de nivel no disponible:', error.message);
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancelar);
  }
}
