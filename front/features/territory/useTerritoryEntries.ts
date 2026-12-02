import { useMemo } from 'react';
import { chooseTerritorialEntries } from './selectors';
import { entryLocation, entryToMarker, type Entry } from '@/components/territory/TerritoryPreviewCard';
import type { MapMarker } from '@/components/ui/MapboxMapView';
import type { useTerritoryQueries } from './useTerritoryQueries';

type Queries = Pick<ReturnType<typeof useTerritoryQueries>, 'officialCalls' | 'layers' | 'areaOnly' | 'selectedId' | 'focusedCallQuery' | 'selectedCluster'> & { selectedCallQuery?: { data?: import('@/shared/contracts').OfficialCall } };

/** Deriva lista, seleção e marcadores a partir do mesmo recorte e das páginas carregadas. */
export function useTerritoryEntries(q: Queries) {
  const { officialCalls, layers, areaOnly, selectedId, focusedCallQuery, selectedCluster } = q;
  const entries = useMemo<Entry[]>(
    () => chooseTerritorialEntries(officialCalls.data?.calls || [], layers),
    [officialCalls.data?.calls, layers],
  );

  const unlocated = useMemo(() => entries.filter((entry) => !entryLocation(entry)), [entries]);
  const located = useMemo(() => entries.filter((entry) => Boolean(entryLocation(entry))), [entries]);
  const listed = areaOnly ? located : entries;

  const selectedEntry = useMemo<Entry | null>(() => {
    if (!selectedId) return null;
    const fromEntries = entries.find((entry) => entry.item.id === selectedId);
    if (fromEntries) return fromEntries;
    const off = officialCalls.data?.calls?.find((item) => item.id === selectedId);
    if (off) return { type: 'official' as const, item: off };
    if (
      focusedCallQuery.data &&
      (focusedCallQuery.data.id === selectedId ||
        focusedCallQuery.data.externalId === selectedId)
    ) {
      return { type: 'official' as const, item: focusedCallQuery.data };
    }
    if (q.selectedCallQuery?.data?.id === selectedId) return { type: 'official', item: q.selectedCallQuery.data };
    return null;
  }, [q.selectedCallQuery?.data, selectedId, entries, officialCalls.data?.calls, focusedCallQuery.data]);

  const selectedClusterEntries = useMemo<Entry[]>(() => {
    if (!selectedCluster || selectedCluster.ids.length === 0) return [];
    const idSet = new Set(selectedCluster.ids);
    return entries.filter((entry) => idSet.has(entry.item.id));
  }, [selectedCluster, entries]);

  const totalCalls = officialCalls.data?.total ?? listed.length;
  const hasMoreCalls = Boolean(officialCalls.hasNextPage);
  const dataReady = officialCalls.data !== undefined;

  const mapMarkers: MapMarker[] = useMemo(() => {
    return located.map(entryToMarker).filter((m): m is MapMarker => m !== null);
  }, [located]);

  const allMapMarkers = useMemo(() => {
    if (!selectedEntry || mapMarkers.some((m) => m.id === selectedEntry.item.id)) {
      return mapMarkers;
    }
    const extra = entryToMarker(selectedEntry);
    return extra ? [...mapMarkers, extra] : mapMarkers;
  }, [mapMarkers, selectedEntry]);

  return { entries, unlocated, located, listed, selectedEntry, selectedClusterEntries,
    totalCalls, hasMoreCalls, dataReady, allMapMarkers };
}
