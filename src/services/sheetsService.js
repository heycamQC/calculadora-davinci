import Papa from 'papaparse';

const COLUMNAS = [
  'idioma_id', 'idioma_nombre', 'color', 'matricula',
  'modalidad_id', 'modalidad_nombre', 'activo', 'duracion', 'formatos',
  'plan_id', 'plan_nombre', 'cuotas_cantidad', 'cuota_monto_regular',
  'en_promocion', 'etiqueta_promo', 'cuota_monto_promo',
  'motivo_descuento', 'url_planes_pago'
];
const texto = valor => String(valor ?? '').trim();
const normalizar = valor => texto(valor).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Validación de los datos comerciales: nunca convertir una celda vacía en precio cero.
function numero(valor, campo, minimo = 0) {
  const n = Number(texto(valor));
  if (!texto(valor) || !Number.isFinite(n) || n < minimo) throw new Error(`${campo}: valor numérico inválido`);
  return n;
}
function booleano(valor, campo) {
  const v = normalizar(valor);
  if (['true', 'verdadero'].includes(v)) return true;
  if (['false', 'falso', ''].includes(v)) return false;
  throw new Error(`${campo}: valor booleano inválido`);
}
function obligatorio(valor, campo) {
  if (!texto(valor)) throw new Error(`${campo}: campo obligatorio`);
  return texto(valor);
}
function enlace(valor, campo) {
  const v = texto(valor);
  if (!v) return '';
  try {
    const url = new URL(v);
    if (url.protocol === 'https:' || url.protocol === 'http:') return v;
  } catch { /* El enlace no es válido. */ }
  console.warn(`[Tarifas] ${campo}: enlace HTTP(S) inválido; se ignora.`);
  return '';
}
// Los enlaces son complementarios: nunca deben bloquear las tarifas.
function combinarEnlace(obj, campo, valor, conflictos) {
  if (!valor || conflictos.has(campo)) return;
  if (obj[campo] && obj[campo] !== valor) {
    console.warn(`[Tarifas] ${obj.nombre}: ${campo} contiene enlaces distintos; se oculta el botón.`);
    obj[campo] = '';
    conflictos.add(campo);
    return;
  }
  obj[campo] = valor;
}

// Transformación independiente de la conexión, para facilitar las pruebas.
export function transformData(rows, headers) {
  const faltantes = COLUMNAS.filter(c => !headers.includes(c));
  if (faltantes.length) throw new Error(`Faltan columnas de tarifas: ${faltantes.join(', ')}`);
  const data = Object.create(null);
  const idiomasPorId = new Map();
  const clavesPlanes = new Set();
  const conflictosPorIdioma = new Map();
  rows.forEach((row, i) => {
    try {
      if (!booleano(row.activo, 'activo')) return;
      const id = obligatorio(row.idioma_id, 'idioma_id');
      const nombre = obligatorio(row.idioma_nombre, 'idioma_nombre');
      const modId = obligatorio(row.modalidad_id, 'modalidad_id');
      const modNombre = obligatorio(row.modalidad_nombre, 'modalidad_nombre');
      const planId = obligatorio(row.plan_id, 'plan_id');
      if (!['mensual', 'anticipado', 'beca_mision'].includes(planId)) throw new Error(`Plan activo no admitido: ${planId}`);
      if (!['estandar', 'semi_intensivo', 'semi-intensivo', 'semiintensivo', 'intensivo'].includes(modId)) throw new Error(`Modalidad no admitida: ${modId}`);
      const duracion = obligatorio(row.duracion, 'duracion');
      const meses = Number.parseInt(duracion, 10);
      if (!Number.isInteger(meses) || meses < 1) throw new Error('duracion inválida');
      const matricula = numero(row.matricula, 'matricula');
      const colorTema = obligatorio(row.color, 'color');
      if (!/^#[0-9a-f]{6}$/i.test(colorTema)) throw new Error('color inválido');
      const formatos = [...new Set(texto(row.formatos).split(',').map(texto).filter(Boolean))];
      if (!formatos.length || formatos.some(f => !['presencial / hibrido', 'virtual'].includes(normalizar(f)))) throw new Error('formatos inválidos');
      if (modId === 'intensivo' && formatos.some(f => normalizar(f) === 'virtual')) throw new Error('Intensivo no admite Virtual');
      const cuotasCantidad = numero(row.cuotas_cantidad, 'cuotas_cantidad', 1);
      if (!Number.isInteger(cuotasCantidad) || cuotasCantidad !== (planId === 'mensual' ? meses : 1)) throw new Error('cuotas_cantidad no coincide con el plan y duración');
      const cuotaMontoRegular = numero(row.cuota_monto_regular, 'cuota_monto_regular', 0.01);
      const enPromocion = booleano(row.en_promocion, 'en_promocion');
      const cuotaMontoPromo = enPromocion ? numero(row.cuota_monto_promo, 'cuota_monto_promo', 0.01) : 0;
      if (enPromocion && cuotaMontoPromo > cuotaMontoRegular) throw new Error('La promoción supera el precio regular');
      const etiquetaPromo = enPromocion ? obligatorio(row.etiqueta_promo, 'etiqueta_promo') : '';
      const motivoDescuento = enPromocion ? obligatorio(row.motivo_descuento, 'motivo_descuento') : '';
      const esMision = planId === 'beca_mision';
      const nivelMeta = esMision ? obligatorio(row.nivel_meta, 'nivel_meta') : '';
      const duracionPlanMeses = esMision ? numero(row.duracion_plan_meses, 'duracion_plan_meses', 1) : meses;
      if (esMision && (!['A2', 'B1', 'B2'].includes(nivelMeta) || !Number.isInteger(duracionPlanMeses) || duracionPlanMeses < meses || modId === 'estandar')) throw new Error('Ruta Beca Misión inválida');
      const planNombre = obligatorio(row.plan_nombre, 'plan_nombre');
      if (idiomasPorId.has(id) && idiomasPorId.get(id) !== nombre) throw new Error('Nombre de idioma contradictorio');
      idiomasPorId.set(id, nombre);
      const idioma = data[nombre] ??= { id, nombre, colorTema, matricula, urlMasInformacion: '', urlPlanesPago: '', modalidades: Object.create(null) };
      if (idioma.id !== id || idioma.matricula !== matricula || idioma.colorTema.toLowerCase() !== colorTema.toLowerCase()) throw new Error('Datos del idioma contradictorios');
      if (!conflictosPorIdioma.has(id)) conflictosPorIdioma.set(id, new Set());
      const conflictos = conflictosPorIdioma.get(id);
      combinarEnlace(idioma, 'urlMasInformacion', enlace(row.url_mas_informacion, 'url_mas_informacion'), conflictos);
      combinarEnlace(idioma, 'urlPlanesPago', enlace(row.url_planes_pago, 'url_planes_pago'), conflictos);
      const mod = idioma.modalidades[modId] ??= { nombre: modNombre, duracion, formatos: [], planes: [] };
      if (mod.nombre !== modNombre || mod.duracion !== duracion) throw new Error('Datos de modalidad contradictorios');
      for (const formato of formatos) {
        const clave = JSON.stringify([id, modId, normalizar(formato), planId]);
        if (clavesPlanes.has(clave)) throw new Error(`Plan duplicado: ${formato} / ${planId}`);
        clavesPlanes.add(clave);
        if (!mod.formatos.some(f => normalizar(f) === normalizar(formato))) mod.formatos.push(formato);
      }
      mod.planes.push({ id: planId, nombre: planNombre, nivelMeta, duracionPlanMeses, formatosAplica: formatos.join(', '), enPromocion, etiquetaPromo, motivoDescuento, cuotasCantidad, cuotaMontoRegular, cuotaMontoPromo });
    } catch (error) {
      throw new Error(`Fila de datos ${i + 2}: ${error.message}`, { cause: error });
    }
  });
  if (!Object.keys(data).length) throw new Error('No hay tarifas activas válidas');
  return data;
}

// Descarga sin caché y validación del CSV antes de entregar datos a React.
export async function fetchPricingData() {
  const configuracion = texto(import.meta.env.VITE_SHEET_CSV_URL);
  if (!configuracion) throw new Error('Falta VITE_SHEET_CSV_URL');
  const url = new URL(configuracion);
  url.searchParams.set('t', String(Date.now()));
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Google Sheets respondió HTTP ${response.status}`);
  const csv = await response.text();
  const result = Papa.parse(csv, { header: true, skipEmptyLines: 'greedy', transformHeader: h => texto(h.replace(/^\uFEFF/, '')) });
  if (result.errors.length) throw new Error(`CSV inválido: ${result.errors[0].message}`);
  if (Object.keys(result.meta.renamedHeaders || {}).length) throw new Error('El CSV contiene encabezados duplicados');
  return transformData(result.data, result.meta.fields || []);
}
