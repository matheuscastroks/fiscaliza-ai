export const OPEN_STATUS = 'Não Encerrado';
export const CLOSED_STATUS = 'Encerrado';

export const OFFICIAL_SITUATION_DETAILS = [
  { id: 'aberto', label: 'Aberto', situation: OPEN_STATUS },
  { id: 'em-andamento', label: 'Em andamento', situation: OPEN_STATUS },
  { id: 'pendente', label: 'Pendente', situation: OPEN_STATUS },
  { id: 'atendido', label: 'Atendido', situation: CLOSED_STATUS },
  { id: 'atendido-parcialmente', label: 'Atendido parcialmente', situation: CLOSED_STATUS },
  { id: 'nao-atendido', label: 'Não atendido', situation: CLOSED_STATUS },
  { id: 'nao-constatado', label: 'Não constatado', situation: CLOSED_STATUS },
] as const;

export type OfficialSituationDetail = (typeof OFFICIAL_SITUATION_DETAILS)[number]['id'];
