// El límite incluye la descarga del cuerpo, no solamente los encabezados HTTP.
export async function descargarCsv(url, { signal, timeoutMs = 8000, fetcher = globalThis.fetch } = {}) {
  const controller = new AbortController();
  const cancelar = () => controller.abort(signal?.reason);
  if (signal?.aborted) cancelar();
  else signal?.addEventListener('abort', cancelar, { once: true });
  const timer = setTimeout(() => controller.abort(new Error('Tiempo límite de consulta superado.')), timeoutMs);
  try {
    controller.signal.throwIfAborted();
    const respuesta = await fetcher(url, { cache: 'no-store', signal: controller.signal });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status} al consultar Google Sheets.`);
    return await respuesta.text();
  } catch (error) {
    if (controller.signal.aborted) throw controller.signal.reason;
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancelar);
  }
}
