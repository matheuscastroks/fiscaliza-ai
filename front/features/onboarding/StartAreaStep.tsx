import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { AppInput } from '@/components/ui/AppInput';
import { IconTile } from '@/components/ui/IconTile';
import type { IconName } from '@/components/ui/IconButton';
import { InsetGroup, ListRow } from '@/components/ui/ListRow';
import { useNeighborhoodChoices } from '@/features/city/NeighborhoodPicker';
import { normalizeNeighborhood } from '@/shared/neighborhood';
import { layout, spacing, useTheme } from '@/theme';
import { styles as shared } from './onboardingStyles';

export type StartArea = 'nearby' | 'neighborhood' | 'city';

const OPTIONS: { value: StartArea; icon: IconName; title: string; text: string }[] = [
  { value: 'nearby', icon: 'locate-outline', title: 'Perto de mim', text: 'Chamados a 1 km de onde você está. O celular vai pedir permissão para usar a localização.' },
  { value: 'neighborhood', icon: 'map-outline', title: 'Escolher um bairro', text: 'Sem usar a localização.' },
  { value: 'city', icon: 'business-outline', title: 'A cidade toda', text: 'Todo o Rio de Janeiro no mapa.' },
];

const NO_FALLBACK: string[] = [];

function NeighborhoodSearch({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const [query, setQuery] = useState('');
  const { selectOptions } = useNeighborhoodChoices(NO_FALLBACK, value);
  const term = normalizeNeighborhood(query);
  const matching = term ? selectOptions.filter((o) => o.value && normalizeNeighborhood(o.label).includes(term)).slice(0, 6) : [];
  return (
    <View style={styles.search}>
      <AppInput
        accessibilityLabel="Nome do bairro"
        placeholder="Digite o nome do bairro"
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
      />
      {term && !matching.length ? (
        <AppText variant="caption" color="muted">Nenhum bairro encontrado.</AppText>
      ) : null}
      {matching.length ? (
        <InsetGroup>
          {matching.map((option) => (
            <ListRow
              key={option.value}
              title={option.label}
              onPress={() => { onChange(option.value); setQuery(''); }}
            />
          ))}
        </InsetGroup>
      ) : null}
    </View>
  );
}

export function StartAreaStep({ choice, onChoice, neighborhood, onNeighborhood, error }: {
  choice: StartArea;
  onChoice: (value: StartArea) => void;
  neighborhood: string;
  onNeighborhood: (name: string) => void;
  error: string | null;
}) {
  const { colors } = useTheme();
  return (
    <View style={shared.stepBody}>
      <View style={shared.copyBlock}>
        <AppText variant="screenTitle" accessibilityRole="header">Onde você quer olhar primeiro?</AppText>
        <AppText color="muted">Dá para mudar a qualquer momento em Filtros.</AppText>
      </View>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {OPTIONS.map((option) => {
          const selected = option.value === choice;
          const subtitle = option.value === 'neighborhood' && neighborhood ? neighborhood : option.text;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={`${option.title}. ${subtitle}`}
              onPress={() => onChoice(option.value)}
              style={({ pressed }) => [
                styles.option,
                { backgroundColor: selected ? colors.primaryContainer : colors.surface },
                pressed && styles.pressed,
              ]}
            >
              <IconTile icon={option.icon} tone={selected ? 'primary' : 'neutral'} />
              <View style={styles.optionText}>
                <AppText variant="label">{option.title}</AppText>
                <AppText variant="meta" color="muted">{subtitle}</AppText>
              </View>
              <Ionicons
                name={selected ? 'radio-button-on' : 'radio-button-off'}
                size={layout.iconSize.md}
                color={selected ? colors.primary : colors.subtle}
              />
            </Pressable>
          );
        })}
      </View>
      {choice === 'neighborhood' ? <NeighborhoodSearch value={neighborhood} onChange={onNeighborhood} /> : null}
      {error ? (
        <AppText variant="meta" color="risk" accessibilityLiveRegion="polite">{error}</AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  options: { gap: spacing.xs },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.touchTarget.minHeight,
    borderRadius: layout.radius.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  optionText: { flex: 1, gap: spacing.xxs },
  pressed: { opacity: 0.8 },
  search: { gap: spacing.xs },
});
