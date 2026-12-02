import { useState, type ReactNode } from 'react';
import { useMapAreaStore } from '@/stores/mapAreaStore';
import { formatRadius } from './formatRadius';
import { MapAreaSheet } from './MapAreaSheet';

export function MapAreaSelector({ areaOnly, onClearAreaOnly, renderTrigger }: {
  areaOnly: boolean;
  onClearAreaOnly?: () => void;
  renderTrigger: (props: { onPress: () => void; summary: string; shortSummary: string }) => ReactNode;
}) {
  const selection = useMapAreaStore((state) => state.selection);
  const [open, setOpen] = useState(false);
  const shortSummary = areaOnly
    ? 'Área no mapa'
    : selection.kind === 'neighborhood'
      ? selection.name
      : selection.kind === 'radius'
        ? selection.neighborhood?.name || 'Perto de mim'
        : 'Rio';
  const summary = areaOnly
    ? 'Área visível no mapa'
    : selection.kind === 'radius'
      ? `${shortSummary} · ${formatRadius(selection.radiusMeters)}`
      : selection.kind === 'municipality'
        ? 'Rio de Janeiro inteiro'
        : shortSummary;

  return (
    <>
      {renderTrigger({ onPress: () => setOpen(true), summary, shortSummary })}
      <MapAreaSheet open={open} onClose={() => setOpen(false)} areaOnly={areaOnly} onClearAreaOnly={onClearAreaOnly} summary={summary} />
    </>
  );
}
