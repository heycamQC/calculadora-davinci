import Papa from 'papaparse';

export const COLUMNAS_CAMPANAS = [
  'campana_id', 'campana_nombre', 'activo', 'promo_desde', 'promo_hasta',
  'idioma_id', 'modalidad_id', 'formato', 'plan_id', 'precio_promocional',
  'matricula_promocional', 'etiqueta_promo', 'motivo_descuento', 'prioridad'
];
const texto = v => String(v ?? '').trim();
const normalizar = v => texto(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const idiomas = ['ingles','frances','aleman','italiano','portugues','ruso','chino','coreano','japones','todos'];
const modalidades = ['estandar','semiintensivo','intensivo','todos'];
const planes = ['mensual','anticipado','beca_mision','todos'];
function requerido(v, campo) {
  if (!texto(v)) throw new Error(`${campo}: obligatorio`);
  return texto(v);
}
function opcion(v, opciones, campo) {
  if (!opciones.includes(v)) throw new Error(`${campo}: valor no admitido`);
  return v;
}
function fecha(v, campo) {
  const s = texto(v);
  // Acepta ISO y la fecha habitual de una hoja con configuración es_ES.
  const local = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  const iso = local ? `${local[3]}-${local[2].padStart(2,'0')}-${local[1].padStart(2,'0')}` : s;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new Error(`${campo}: fecha inválida`);
  const d = new Date(`${iso}T00:00:00Z`);
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0,10) !== iso) throw new Error(`${campo}: fecha inválida`);
  return iso;
}
function importe(v, campo) {
  const s = texto(v);
  if (!s) return null;
  // Sin separadores de miles; admite coma o punto decimal.
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(s)) throw new Error(`${campo}: importe inválido`);
  const n = Number(s.replace(',','.'));
  if (!Number.isFinite(n) || !Number.isSafeInteger(Math.round(n*100))) throw new Error(`${campo}: importe inválido`);
  return n;
}
function prioridad(v) {
  const s = texto(v);
  if (!/^\d+$/.test(s) || !Number.isSafeInteger(Number(s))) throw new Error('prioridad: entero no negativo obligatorio');
  return Number(s);
}

// Devuelve campañas activadas administrativamente, incluidas las futuras y vencidas.
// El motor decidirá cuáles están vigentes para la oferta seleccionada.
export function transformarCampanas(rows, headers, advertir = console.warn) {
  const faltan = COLUMNAS_CAMPANAS.filter(c => !headers.includes(c));
  if (faltan.length || new Set(headers).size !== headers.length) {
    advertir('[Campañas] Encabezados inválidos o duplicados.', faltan);
    return [];
  }
  const validas = [];
  const ids = new Set();
  const duplicados = new Set();
  rows.forEach((row, i) => {
    try {
      const activo = normalizar(row.activo);
      if (['false','falso',''].includes(activo)) return;
      if (!['true','verdadero'].includes(activo)) throw new Error('activo: booleano inválido');
      const id = requerido(row.campana_id,'campana_id');
      if (!/^[a-z0-9_-]+$/i.test(id)) throw new Error('campana_id: identificador inválido');
      const claveId = id.toLowerCase();
      if (ids.has(claveId)) duplicados.add(claveId);
      ids.add(claveId);
      const desde = fecha(row.promo_desde,'promo_desde');
      const hasta = fecha(row.promo_hasta,'promo_hasta');
      if (desde > hasta) throw new Error('intervalo de fechas invertido');
      validas.push({
        id, nombre: requerido(row.campana_nombre,'campana_nombre'), desde, hasta,
        idiomaId: opcion(normalizar(row.idioma_id), idiomas,'idioma_id'),
        modalidadId: opcion(normalizar(row.modalidad_id).replace(/[-_\s]/g,''), modalidades,'modalidad_id'),
        formato: opcion(normalizar(row.formato).replace(/\s*\/\s*/g,' / '), ['presencial / hibrido','virtual','todos'],'formato'),
        planId: opcion(normalizar(row.plan_id), planes,'plan_id'),
        precioPromocional: importe(row.precio_promocional,'precio_promocional'),
        matriculaPromocional: importe(row.matricula_promocional,'matricula_promocional'),
        etiquetaPromo: texto(row.etiqueta_promo), motivoDescuento: texto(row.motivo_descuento),
        prioridad: prioridad(row.prioridad)
      });
    } catch (error) {
      advertir(`[Campañas] Registro ${i+1} omitido: ${error.message}`);
    }
  });
  if (duplicados.size) advertir('[Campañas] IDs duplicados omitidos:', [...duplicados]);
  return validas.filter(c => !duplicados.has(c.id.toLowerCase()));
}

export async function fetchCampanas({ url = import.meta.env?.VITE_CAMPANAS_CSV_URL, fetcher = globalThis.fetch, parser = Papa, advertir = console.warn } = {}) {
  if (!texto(url)) return [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetcher(url, { signal: controller.signal, cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const csv = await response.text();
      if (!texto(csv)) return [];
      const result = parser.parse(csv, { header: true, skipEmptyLines: 'greedy', transformHeader: h => texto(h).replace(/^\uFEFF/, '') });
      if (Object.keys(result.meta?.renamedHeaders ?? {}).length) throw new Error('Encabezados duplicados');
      // Errores de estructura general: no confiar en columnas desalineadas.
      const errores = result.errors ?? [];
      if (errores.some(e => e.type !== 'FieldMismatch')) throw new Error('CSV inválido');
      const filasMalas = new Set(errores.map(e => e.row));
      if (filasMalas.size) advertir('[Campañas] Filas CSV desalineadas omitidas.');
      return transformarCampanas(result.data.filter((_, i) => !filasMalas.has(i)), result.meta?.fields ?? [], advertir);
    } finally { clearTimeout(timer); }
  } catch (error) {
    advertir('[Campañas] No se pudieron cargar; se conservan las tarifas habituales.', error.message);
    return [];
  }
}
