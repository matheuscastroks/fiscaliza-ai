export const countLabel = (value: number | null) =>
  value === null ? 'Indisponível' : value.toLocaleString('pt-BR');
export const coverageLabel = (value: string) =>
  value === 'partial'
    ? 'Cobertura parcial'
    : value === 'complete'
      ? 'Dados completos da fonte'
      : 'Cobertura não confirmada';
export const dayLabel = (value: string) =>
  value.slice(0, 10).split('-').reverse().join('/');
export const periodLabel = (dates: { startDate: string; endDate: string }) =>
  `${dayLabel(dates.startDate)} a ${dayLabel(dates.endDate)}`;
