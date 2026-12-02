import { View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { InsetGroup, ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { NeighborhoodPicker } from '@/features/city/NeighborhoodPicker';
import { useMapAreaStore } from '@/stores/mapAreaStore';
import { spacing } from '@/theme';
import { RadiusControl } from './RadiusControl';

const fallbackNeighborhoods: string[] = [];

export function MapAreaFilterFields({ neighborhood, areaOnly, canUseViewport, locateOnApply, locationError, onNeighborhoodChange, onUseLocation, onUseViewport }: {
  neighborhood: string;
  areaOnly: boolean;
  canUseViewport: boolean;
  locateOnApply: boolean;
  locationError: string | null;
  onNeighborhoodChange: (name: string) => void;
  onUseLocation: () => void;
  onUseViewport: () => void;
}) {
  const selection = useMapAreaStore((s) => s.selection);
  const nearMe = selection.kind === 'radius' && !areaOnly && !neighborhood;
  const fullCity = !areaOnly && !neighborhood && !nearMe && !locateOnApply;
  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader title="Área" />
      <NeighborhoodPicker
        options={fallbackNeighborhoods}
        value={areaOnly || locateOnApply ? '' : neighborhood}
        onChange={onNeighborhoodChange}
      />
      <InsetGroup>
        <ListRow title="Rio de Janeiro inteiro" icon="globe-outline"
          subtitle={fullCity ? 'Área em uso' : undefined} onPress={() => onNeighborhoodChange('')} />
        <ListRow title="Usar minha localização" icon="locate-outline"
          subtitle={locateOnApply ? 'Confirme em Ver chamados' : nearMe ? 'Área em uso' : undefined} onPress={onUseLocation} />
        {canUseViewport && (
          <ListRow title="Área visível no mapa" icon="scan-outline"
            subtitle={areaOnly && !locateOnApply ? 'Área em uso' : undefined} onPress={onUseViewport} />
        )}
      </InsetGroup>
      {locateOnApply && locationError && <AppText color="risk" accessibilityRole="alert">{locationError}</AppText>}
      {nearMe && (
        <RadiusControl value={selection.radiusMeters} onChange={useMapAreaStore.getState().setRadius} />
      )}
    </View>
  );
}
