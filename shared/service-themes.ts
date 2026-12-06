/**
 * Classificação temática dos tipos de serviço do 1746, compartilhada entre o
 * aplicativo (apresentação) e a API (filtro de macrotema na consulta).
 */

export type ServiceThemeId =
  | 'lighting'
  | 'road'
  | 'cleaning'
  | 'traffic'
  | 'nature'
  | 'drainage'
  | 'health'
  | 'social'
  | 'animals'
  | 'transit'
  | 'general';

/** Macrotemas oferecidos como filtro de chamados. */
export const MACRO_THEME_IDS = [
  'road',
  'lighting',
  'cleaning',
  'nature',
  'drainage',
  'traffic',
  'health',
  'animals',
] as const satisfies readonly ServiceThemeId[];

export type MacroThemeId = (typeof MACRO_THEME_IDS)[number];

export function isMacroThemeId(value: unknown): value is MacroThemeId {
  return (
    typeof value === 'string' &&
    (MACRO_THEME_IDS as readonly string[]).includes(value)
  );
}

// A ordem importa: a primeira regra que casar define o tema. Árvores e
// praças vêm antes de limpeza para que "Limpeza e manutenção de praças e
// parques" fique com praças, como em docs/classificacao-zeladoria.md.
const RULES: [ServiceThemeId, string[]][] = [
  ['lighting', ['ilumina', 'poste', 'lâmpada']],
  [
    'road',
    [
      'estacionamento',
      'veículo',
      'paviment',
      'buraco',
      'asfalt',
      'asfált',
      'vias públicas',
      'conservação de vias',
      'calçada',
      'ciclovia',
      'quebra-mola',
      'mobiliário urbano',
    ],
  ],
  [
    'nature',
    [
      'árvore',
      'arbóreo',
      'arboriza',
      'praça',
      'parque',
      'jardi',
      'monumento',
      'chafariz',
      'ambiente',
      'mata',
    ],
  ],
  [
    'cleaning',
    [
      'limpeza',
      'lixo',
      'remoção',
      'entulho',
      'coleta',
      'contêiner',
      'caçamba',
      'papeleira',
      'comlurb',
    ],
  ],
  ['traffic', ['semáforo', 'sinal', 'trânsito', 'multa']],
  [
    'drainage',
    [
      'drenagem',
      'esgoto',
      'saneamento',
      'alagamento',
      'bueiro',
      'rios e canais',
      'encosta',
      'geotecnia',
    ],
  ],
  ['health', ['saúde', 'clínica', 'hospital', 'sisreg', 'remédio']],
  ['animals', ['animal', 'cão', 'gato', 'roedor', 'caramujo']],
  ['transit', ['ônibus', 'brt', 'transporte']],
  [
    'social',
    [
      'cadastro único',
      'social',
      'cidadão',
      'sossego',
      'alvará',
      'iptu',
      'obra',
    ],
  ],
];

export function resolveServiceThemeId(
  serviceType?: string | null,
  serviceSubtype?: string | null,
): ServiceThemeId {
  const type = serviceType?.trim().replace(/\s+/g, ' ').toLowerCase();
  if (type === 'alvará' && (!serviceSubtype || /ocupação irregular de área pública/i.test(serviceSubtype))) return 'road';
  if (type === 'remoção gratuita') return 'cleaning';
  if (type === 'drenagem e saneamento') return 'drainage';
  if (type === 'proteção de animais') return 'animals';
  if (type === 'arboviroses' || type === 'alimentos e estabelecimentos de ensino') return 'health';
  const combined = `${serviceType || ''} ${serviceSubtype || ''}`.toLowerCase();
  for (const [id, keywords] of RULES) {
    if (keywords.some((keyword) => combined.includes(keyword))) return id;
  }
  return 'general';
}

/** Tipos de serviço (sem considerar subtipo) que pertencem ao macrotema. */
export function serviceTypesForTheme(
  serviceTypes: readonly string[],
  themeId: MacroThemeId,
): string[] {
  return serviceTypes.filter(
    (type) => resolveServiceThemeId(type, null) === themeId,
  );
}
