/**
 * Tipos de serviço do 1746 que o Explorar mostra: zeladoria de ruas, calçadas,
 * iluminação, limpeza, drenagem, encostas, árvores, praças, parques e
 * sinalização. A lista diz o que entra; um tipo novo na fonte fica fora até
 * ser incluído aqui.
 *
 * Ficam fora atendimentos individuais (Cadastro Único, IPTU, saúde, ônibus,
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
export function isZeladoriaCall(
  serviceType: string | null | undefined,
  serviceSubtype: string | null | undefined,
): boolean {
  return isZeladoriaServiceType(serviceType) && !isExcludedZeladoriaSubtype(serviceSubtype);
}
