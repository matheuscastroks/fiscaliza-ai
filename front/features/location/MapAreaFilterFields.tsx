import { View } from 'react-native';
import { InsetGroup, ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { NeighborhoodPicker } from '@/features/city/NeighborhoodPicker';
import { spacing } from '@/theme';
import type { FilterArea } from '@/features/territory/filterDraft';

const fallbackNeighborhoods: string[] = [];

export function MapAreaFilterFields({ area, canUseViewport, onChange }: {
  area: FilterArea;
  canUseViewport: boolean;
  onChange: (area: FilterArea) => void;
}) {
  return (
    <View style={{ gap: spacing.sm }}>
      <InsetGroup>
        <ListRow title="Rio de Janeiro inteiro" icon="globe-outline"
          onPress={() => onChange({ kind: 'municipality' })} />
        <ListRow title="Perto de mim" icon="locate-outline"
          onPress={() => onChange({ kind: 'radius', radiusMeters: area.kind === 'radius' ? area.radiusMeters : 1000 })} />
        {canUseViewport && (
          <ListRow title="Área visível no mapa" icon="scan-outline"
            onPress={() => onChange({ kind: 'viewport' })} />
        )}
      </InsetGroup>
      <SectionHeader title="Bairro" />
      <NeighborhoodPicker
        options={fallbackNeighborhoods}
        value={area.kind === 'neighborhood' ? area.name : ''}
        onChange={(name) => onChange({ kind: 'neighborhood', name })}
      />
    </View>
  );
}
