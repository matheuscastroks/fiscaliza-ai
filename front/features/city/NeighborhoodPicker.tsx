import React, { useMemo, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { useNeighborhoods } from '@/features/territory/usePublicData';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { BottomSheetTextInput } from '@/components/ui/AppBottomSheetModal';
import { InsetGroup, ListRow } from '@/components/ui/ListRow';
import { layout, spacing, useTheme } from '@/theme';
import { fontFamilies, fontSizes } from '@/theme/typography';
import { normalizeNeighborhood } from '@/shared/neighborhood';
import { useOfficialFilters } from '@/features/city/useOfficialCalls';

// Reuse ICU's Portuguese collation rules instead of constructing them per comparison.
const neighborhoodCollator = new Intl.Collator('pt-BR');

export function useNeighborhoodChoices(fallbackOptions: string[], value: string) {
  const boundaries = useNeighborhoods();
  const boundaryNames = boundaries.data;
  const boundaryLabels = useMemo(() => boundaryNames?.map(x => x.name), [boundaryNames]);
  // Nem todo bairro tem limite cadastrado; os nomes dos filtros do 1746 completam a lista.
  const officialNames = useOfficialFilters().data?.bairros;
  const canonical = useMemo(() => {
    const seen = new Set<string>();
    const merged: string[] = [];
    for (const name of [...(boundaryLabels ?? []), ...(officialNames ?? []), ...fallbackOptions]) {
      const key = normalizeNeighborhood(name);
      if (key && !seen.has(key)) {
        seen.add(key);
        merged.push(name);
      }
    }
    return merged;
  }, [boundaryLabels, officialNames, fallbackOptions]);

  const { currentValue, selectOptions } = useMemo(() => {
    // Pre-calculate normalized names to avoid thousands of repetitive regex operations during sort
    const normMap = new Map<string, string>();
    const getNorm = (name: string) => {
      let n = normMap.get(name);
      if (n === undefined) {
        n = normalizeNeighborhood(name);
        normMap.set(name, n);
      }
      return n;
    };

    const sorted = [...canonical].sort(neighborhoodCollator.compare);

    const normValue = normalizeNeighborhood(value || '');
    const hasValue = value && sorted.some((opt) => getNorm(opt) === normValue);
    const resolvedLabels = value && !hasValue ? [value, ...sorted] : sorted;

    const matched =
      resolvedLabels.find((opt) => getNorm(opt) === normValue) || '';

    const selectOpts = ['', ...resolvedLabels].map((option) => ({
      value: option,
      label: option || 'A cidade toda',
    }));

    return {
      currentValue: matched,
      selectOptions: selectOpts,
    };
  }, [canonical, value]);

  return { currentValue, selectOptions };
}

export function NeighborhoodPicker({ options, value, onChange }: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const { colors } = useTheme();
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState('');
  const { currentValue, selectOptions } = useNeighborhoodChoices(options, value);
  const term = normalizeNeighborhood(query);
  const matching = selectOptions.filter((option) => option.value && normalizeNeighborhood(option.label).includes(term));
  const close = () => {
    Keyboard.dismiss();
    setEditing(false);
    setQuery('');
  };

  if (!editing) {
    return (
      <AppButton
        title={currentValue || 'Buscar bairro'}
        accessibilityLabel={currentValue ? `Trocar bairro. Atual: ${currentValue}` : 'Buscar bairro'}
        variant="secondary"
        onPress={() => setEditing(true)}
      />
    );
  }

  return (
    <View style={styles.container}>
      <BottomSheetTextInput
        accessibilityLabel="Nome do bairro"
        autoFocus
        value={query}
        onChangeText={setQuery}
        placeholder="Digite o nome do bairro"
        placeholderTextColor={colors.muted}
        style={[styles.input, { backgroundColor: colors.surfaceRecessed, color: colors.ink }]}
      />
      {matching.length ? (
        <InsetGroup>
          {matching.slice(0, 8).map((option) => (
            <ListRow key={option.value} title={option.label} onPress={() => {
              close();
              onChange(option.value);
            }} />
          ))}
        </InsetGroup>
      ) : (
        <AppText variant="caption" color="muted">Nenhum bairro encontrado.</AppText>
      )}
      {matching.length > 8 && <AppText variant="caption" color="muted">Digite para encontrar mais bairros.</AppText>}
      <AppButton title="Cancelar escolha do bairro" variant="quiet" onPress={close} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  input: {
    minHeight: layout.touchTarget.minHeight,
    borderRadius: layout.radius.control,
    paddingHorizontal: spacing.md,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.label,
  },
});
