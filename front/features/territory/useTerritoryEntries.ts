import { useMemo } from 'react';
import { entryLocation, entryToMarker } from '@/components/territory/TerritoryPreviewCard';
import type { OfficialCall } from '@/shared/contracts';
import type { MapMarker } from '@/components/ui/MapboxMapView';
import type { useTerritoryQueries } from './useTerritoryQueries';

const NO_CALLS: OfficialCall[] = [];

type Queries = Pick<ReturnType<typeof useTerritoryQueries>, 'officialCalls' | 'areaOnly' | 'selectedId' | 'focusedCallQuery'> & { selectedCallQuery?: { data?: OfficialCall } };

/** Deriva lista, seleção e marcadores a partir do mesmo recorte e das páginas carregadas. */
export function useTerritoryEntries(q: Queries) {
  const { officialCalls, areaOnly, selectedId, focusedCallQuery } = q;
  const entries = officialCalls.data?.calls ?? NO_CALLS;
  const unlocated = useMemo(() => entries.filter((entry) => !entryLocation(entry)), [entries]);
  const located = useMemo(() => entries.filter((entry) => Boolean(entryLocation(entry))), [entries]);
  const listed = areaOnly ? located : entries;

  const selectedEntry = useMemo<OfficialCall | null>(() => {
    if (!selectedId) return null;
    const fromEntries = entries.find((entry) => entry.id === selectedId);
    if (fromEntries) return fromEntries;
    if (
      focusedCallQuery.data &&
      (focusedCallQuery.data.id === selectedId ||
        focusedCallQuery.data.externalId === selectedId)
    ) {
      return focusedCallQuery.data;
    }
    if (q.selectedCallQuery?.data?.id === selectedId) return q.selectedCallQuery.data;
    return null;
  }, [q.selectedCallQuery?.data, selectedId, entries, focusedCallQuery.data]);

  const totalCalls = officialCalls.data?.total ?? listed.length;
  const hasMoreCalls = Boolean(officialCalls.hasNextPage);
  const dataReady = officialCalls.data !== undefined;

  const mapMarkers: MapMarker[] = useMemo(() => {
    return located.map(entryToMarker).filter((m): m is MapMarker => m !== null);
  }, [located]);

  const allMapMarkers = useMemo(() => {
    if (!selectedEntry || mapMarkers.some((m) => m.id === selectedEntry.id)) {
      return mapMarkers;
    }
    const extra = entryToMarker(selectedEntry);
    return extra ? [...mapMarkers, extra] : mapMarkers;
  }, [mapMarkers, selectedEntry]);

  return { entries, unlocated, located, listed, selectedEntry,
    totalCalls, hasMoreCalls, dataReady, allMapMarkers };
}
