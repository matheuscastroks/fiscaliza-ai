import React, { memo } from 'react';
import { OfficialCallRow } from '@/components/official/OfficialCallRow';
import type { Entry } from './TerritoryPreviewCard';

interface Props {
  entry: Entry;
  onOpen: (entry: Entry) => void;
  onLocate?: (entry: Entry) => void;
}

/** Entries can be rebuilt when the page reloads; compare the underlying model. */
export const TerritoryListRow = memo(
  function TerritoryListRow({ entry, onOpen, onLocate }: Props) {
    return (
      <OfficialCallRow
        variant="compact"
        call={entry.item}
        onPress={() => onOpen(entry)}
        onLocateOnMap={onLocate ? () => onLocate(entry) : undefined}
      />
    );
  },
  (previous, next) =>
    previous.entry.type === next.entry.type &&
    previous.entry.item === next.entry.item &&
    previous.onOpen === next.onOpen &&
    previous.onLocate === next.onLocate,
);
