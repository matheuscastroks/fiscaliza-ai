/**
 * Tipos de serviço do 1746 que o Explorar mostra: zeladoria de ruas, calçadas,
 * iluminação, limpeza, drenagem, encostas, árvores, praças, parques e
 * sinalização. A lista diz o que entra; um tipo novo na fonte fica fora até
 * ser incluído aqui.
 *
 * A lista histórica exclui atendimentos individuais (Cadastro Único, IPTU, saúde, ônibus,
 * ouvidorias, informações) e tipos que costumam apontar para uma casa ou uma
 * pessoa em vez da rua (sossego, animais, roedores, estrutura de imóvel, obras,
 * ambulantes, remoção de entulho na porta de casa). Esses chamados continuam
 * no banco: um protocolo salvo ou buscado pelo número exato segue acessível.
 */
export const ZELADORIA_SERVICE_TYPES = [
  // Vias e calçadas
  'Pavimentação',
  'Conservação de vias',
  'Vias públicas',
  'Calçadas',
  'Tapa-buraco',
  'Recapeamento asfáltico',
  'Quebra-molas (OT)',
  'Ocupação irregular nas calçadas',
  'Ciclovias',
  'Estacionamento irregular',
  'Veículo',
  // Iluminação
  'Iluminação Pública',
  'Manutenção de iluminação pública',
  // Limpeza e coleta
  'Limpeza de logradouros',
  'Coleta domiciliar',
  'Coleta Seletiva',
  'Instalação e manutenção de contêineres, caçambas e papeleiras',
  'Papeleira',
  'Fiscalização de caçamba de empresa particular',
  'Limpeza de praias',
  'Limpeza de margens de rios',
  'Diversos - Comlurb',
  // Drenagem e encostas
  'Drenagem e Saneamento',
  'Sistema de drenagem',
  'Enchentes e saneamento',
  'Manutenção de rios e canais',
  'Geotecnia',
  'Encostas',
  // Árvores, praças e parques
  'Manejo Arbóreo',
  'Arborização',
  'Árvores - Plantio',
  'Limpeza e manutenção de praças e parques',
  'Parques urbanos, jardins e praças da Fundação Parques e Jardins',
  'Parques e jardins',
  'Parques',
  'Jardins - FPJ',
  'Equipamentos de praças',
  'Monumentos e Chafarizes',
  'Mobiliário Urbano',
  // Sinalização
  'Semáforo',
  'Sinalização Semafórica',
  'Sinalização Gráfica',
] as const;

/** A fonte às vezes publica o mesmo tipo com espaços ou caixa diferentes. */
export function normalizeServiceType(value: string): string {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
}

const ZELADORIA = new Set(ZELADORIA_SERVICE_TYPES.map(normalizeServiceType));

export function isZeladoriaServiceType(value: string | null | undefined): boolean {
  return typeof value === 'string' && ZELADORIA.has(normalizeServiceType(value));
}

/**
 * Dentro dos tipos incluídos, a fonte também publica pedidos que não apontam
 * para um problema na rua: informações, documentos, licenças, cadastros,
 * projetos para aprovação e reclamações sobre o próprio órgão. Esses subtipos
 * ficam fora. A comparação é pelo início do subtipo, sem acento e sem caixa,
 * para cobrir variações de grafia da fonte. Justificativas e casos ambíguos:
 * docs/classificacao-zeladoria.md.
 */
export const EXCLUDED_SUBTYPE_RULES = [
  { prefix: 'informacao', reason: 'Pedido de informação, sem problema a atender no local.' },
  { prefix: 'informacoes', reason: 'Pedido de informação, sem problema a atender no local.' },
  { prefix: 'certidao', reason: 'Documento administrativo.' },
  { prefix: 'declaracao', reason: 'Documento administrativo.' },
  { prefix: 'homologacao', reason: 'Processo com fornecedores.' },
  { prefix: 'cadastramento', reason: 'Cadastro de profissional ou empresa.' },
  { prefix: 'credenciamento', reason: 'Cadastro de profissional ou empresa.' },
  { prefix: 'autorizacao', reason: 'Licença pedida pelo interessado (poda em área particular, obra, fechamento de rua).' },
  { prefix: 'solicitacao de autorizacao', reason: 'Licença pedida pelo interessado.' },
  { prefix: 'projeto de', reason: 'Projeto submetido à aprovação.' },
  { prefix: 'obras de drenagem - aprovacao', reason: 'Projeto submetido à aprovação.' },
  { prefix: 'planta de demarcacao', reason: 'Documento técnico de lote.' },
  { prefix: 'arborizacao para liberacao de habite-se', reason: 'Exigência de licenciamento de imóvel.' },
  { prefix: 'adocao de areas publicas', reason: 'Programa administrativo de adoção.' },
  { prefix: 'programa adote', reason: 'Programa administrativo de adoção.' },
  { prefix: 'acidentes com veiculos ou equipamentos', reason: 'Reclamação de dano causado pelo órgão, não um problema da rua.' },
  { prefix: 'fiscalizacao do atendimento prestado', reason: 'Reclamação sobre o atendimento da concessionária.' },
] as const;

function foldSubtype(value: string): string {
  return normalizeServiceType(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function isExcludedZeladoriaSubtype(subtype: string | null | undefined): boolean {
  if (typeof subtype !== 'string' || !subtype.trim()) return false;
  const folded = foldSubtype(subtype);
  return EXCLUDED_SUBTYPE_RULES.some((rule) => folded.startsWith(rule.prefix));
}

/** Critério completo do Explorar: tipo da lista e subtipo que não seja administrativo. */
export function isBaselineZeladoriaCall(
  serviceType: string | null | undefined,
  serviceSubtype: string | null | undefined,
): boolean {
  return isZeladoriaServiceType(serviceType) && !isExcludedZeladoriaSubtype(serviceSubtype);
}


// Os IDs documentam o inventário anual. Registros históricos da API têm apenas rótulos.
export const ZELADORIA_APPROVED_PAIRS = [
  ['251', '1131', 'Danos ao meio ambiente', 'Resgate de animais silvestres'],
  ['251', '1124', 'Danos ao meio ambiente', 'Fiscalização de corte ou sacrifício de árvore'],
  ['1616', '999', 'Arboviroses', 'Vistoria em foco de Aedes Aegypti (Dengue, Chikungunya e Zika)'],
  ['240', '5841', 'Alvará', 'Fiscalização da ocupação irregular de área pública por estabelecimentos comerciais, industriais ou serviços'],
  ['502', '5812', 'Proteção de animais', 'Remoção de cavalos, bois, porcos e cabras soltos ou gravemente feridos em via pública'],
  ['502', '2100', 'Proteção de animais', 'Vistoria técnica em local onde há maus-tratos de animais domésticos'],
  ['1591', '5807', 'Alimentos e estabelecimentos de ensino', 'Fiscalização sanitária em serviços de alimentos e ensino'],
  ['281', '2990', 'Remoção Gratuita', 'Remoção de carcaça de veículo não identificável'],
  ['946', '5900', 'Coleta Seletiva', 'Informações sobre Implantação de coleta seletiva'],
  ['9', '2900', 'Drenagem e Saneamento', 'Fiscalização do atendimento prestado pela Zona Oeste Mais Saneamento'],
  ['9', '6442', 'Drenagem e Saneamento', 'Informações sobre limpeza e manutenção de rios, canais e galerias pluviais'],
  ['9', '5884', 'Drenagem e Saneamento', 'Informações sobre obras de reparo, canalização ou limpeza de rio, canal ou valão'],
] as const;

function servicePairKey(type: string, subtype: string): string {
  return JSON.stringify([normalizeServiceType(type), normalizeServiceType(subtype)]);
}

const approvedPairs = new Set(ZELADORIA_APPROVED_PAIRS.map(([, , type, subtype]) => servicePairKey(type, subtype)));

export function isZeladoriaCall(
  serviceType: string | null | undefined,
  serviceSubtype: string | null | undefined,
): boolean {
  return isBaselineZeladoriaCall(serviceType, serviceSubtype) ||
    (typeof serviceType === 'string' && typeof serviceSubtype === 'string' &&
      approvedPairs.has(servicePairKey(serviceType, serviceSubtype)));
}

export const RESTRICTED_LOCATION_SUBTYPES = [
  'resgate de animais silvestres',
  'vistoria em foco de aedes aegypti (dengue, chikungunya e zika)',
  'vistoria tecnica em local onde ha maus-tratos de animais domesticos',
  'fiscalizacao sanitaria em servicos de alimentos e ensino',
] as const;
const restrictedLocationSubtypes = new Set<string>(RESTRICTED_LOCATION_SUBTYPES);

export function hasRestrictedCallLocation(subtype: string | null | undefined): boolean {
  return typeof subtype === 'string' && restrictedLocationSubtypes.has(foldSubtype(subtype));
}
