import { Ionicons } from '@expo/vector-icons';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { layout, spacing } from '@/theme';
import { fontFamilies, fontSizes } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

export function CitySearch({ expanded, height, value, filtersOpen, onToggle, onChangeText, onOpenFilters, onSubmit }: {
  expanded: boolean;
  height: number;
  value: string;
  filtersOpen: boolean;
  onToggle: () => void;
  onChangeText: (value: string) => void;
  onOpenFilters: () => void;
  onSubmit?: (value: string) => void;
}) {
  const { colors, mode } = useTheme();
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={expanded ? 'Fechar busca' : 'Buscar chamado por rua, assunto ou protocolo'}
        accessibilityState={{ expanded }}
        onPress={onToggle}
        style={({ pressed }) => [styles.lens, { width: height, height }, pressed && styles.pressed]}
      >
        <Ionicons name="search-outline" size={layout.iconSize.md} color={colors.navigationIcon} />
      </Pressable>
      {expanded && (
        <>
          <TextInput
            accessibilityLabel="Buscar chamado por rua, assunto ou protocolo"
            keyboardAppearance={mode}
            placeholder="Rua, assunto ou protocolo"
            placeholderTextColor={colors.muted}
            returnKeyType="search"
            onSubmitEditing={({ nativeEvent }) => { Keyboard.dismiss(); onSubmit?.(nativeEvent.text); }}
            value={value}
            onChangeText={onChangeText}
            style={[styles.input, { color: colors.ink }]}
          />
          {Boolean(value) && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpar busca"
              onPress={() => onChangeText('')}
              style={styles.clear}
            >
              <Ionicons name="close-circle" size={layout.iconSize.sm} color={colors.muted} />
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filtros de chamados"
            accessibilityState={{ expanded: filtersOpen }}
            onPress={onOpenFilters}
            style={({ pressed }) => [styles.filter, { backgroundColor: colors.primaryContainer }, pressed && styles.pressed]}
          >
            <Ionicons name="options-outline" size={layout.iconSize.md} color={colors.primary} />
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  lens: { flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  input: {
    flex: 1, minWidth: 0, minHeight: layout.touchTarget.minHeight,
    paddingStart: spacing.xxs, paddingEnd: spacing.xs,
    fontFamily: fontFamilies.regular, fontSize: fontSizes.label,
  },
  clear: { width: layout.touchTarget.minWidth, height: layout.touchTarget.minHeight, alignItems: 'center', justifyContent: 'center' },
  filter: {
    flexShrink: 0, marginRight: spacing.xxs, width: layout.touchTarget.minWidth, height: layout.touchTarget.minHeight,
    borderRadius: layout.radius.pill, alignItems: 'center', justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
});
