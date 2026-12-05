import React, { memo } from 'react';
import { OfficialCallRow } from '@/components/official/OfficialCallRow';
import type { OfficialCall } from '@/shared/contracts';

interface Props {
  entry: OfficialCall;
  onOpen: (entry: OfficialCall) => void;
  onLocate?: (entry: OfficialCall) => void;
}

export const TerritoryListRow = memo(
  function TerritoryListRow({ entry, onOpen, onLocate }: Props) {
    return (
      <OfficialCallRow
        variant="compact"
        call={entry}
        onPress={() => onOpen(entry)}
        onLocateOnMap={onLocate ? () => onLocate(entry) : undefined}
      />
    );
  },
);
