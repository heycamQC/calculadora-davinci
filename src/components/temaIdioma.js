const colores = {
  ingles: '#063CB7',
  frances: '#BC001C',
  aleman: '#F54B00',
  chino: '#BF0055',
  italiano: '#00752C',
  ruso: '#49047B',
  portugues: '#FFBE00',
  coreano: '#009EAF',
  japones: '#9140B7'
};

export const normalizar = v =>
  String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function temaIdioma(idioma) {

  // Tema neutro para el primer paso
  if (!idioma) {
    return {
      '--dv-accent': '#626B78',
      '--dv-on-accent': '#FFFFFF',
      '--dv-tint': '#F2F3F5'
    };
  }

  // Tema correspondiente al idioma seleccionado
  const id = normalizar(idioma.id || idioma.nombre);

  const color = /^#[0-9a-f]{6}$/i.test(idioma.colorTema || '')
    ? idioma.colorTema
    : (colores[id] || '#626B78');

  // Calcular el contraste del texto
  const rgb = color
    .slice(1)
    .match(/../g)
    .map(x => parseInt(x, 16) / 255)
    .map(v =>
      v <= 0.04045
        ? v / 12.92
        : ((v + 0.055) / 1.055) ** 2.4
    );

  const luz =
    0.2126 * rgb[0] +
    0.7152 * rgb[1] +
    0.0722 * rgb[2];

  return {
    '--dv-accent': color,
    '--dv-on-accent': luz > 0.179
      ? '#161221'
      : '#FFFFFF',
    '--dv-tint': color + '12'
  };
}