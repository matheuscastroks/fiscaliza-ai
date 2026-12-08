import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import type { mapAreaFeedback } from '@/features/territory/mapAreaSearch';
import { layout, spacing, useTheme } from '@/theme';

export function MapAreaSearchControl({ feedback, onSearch, onRetry }: {
  feedback: NonNullable<ReturnType<typeof mapAreaFeedback>> | 'include-closed';
  onSearch: () => void;
  onRetry: () => void;
}) {
  const { colors, elevation } = useTheme();
  const message = feedback === 'offline' ? 'Sem internet'
    : feedback === 'retry' ? 'Não conseguimos carregar os chamados'
    : feedback === 'empty' ? 'Nenhum ponto visível' : null;
  return (
    <View pointerEvents="box-none" style={styles.position}>
      {(feedback === 'search' || feedback === 'retry' || feedback === 'include-closed') && (
        <Pressable accessibilityRole="button"
          onPress={feedback === 'retry' ? onRetry : onSearch}
          style={({ pressed }) => [
            styles.button, elevation.floating, { backgroundColor: colors.surfaceFloating },
            pressed && styles.pressed,
          ]}>
          <Ionicons name={feedback === 'retry' ? 'refresh' : feedback === 'include-closed' ? 'options-outline' : 'scan-outline'} size={layout.iconSize.sm} color={colors.ink} />
          <AppText variant="caption" style={styles.label}>
            {feedback === 'retry' ? 'Tentar de novo' : feedback === 'include-closed' ? 'Incluir encerrados' : 'Buscar nesta área'}
          </AppText>
        </Pressable>
      )}
      {message && (
        <AppText variant="caption" accessibilityLiveRegion="polite"
          style={[styles.message, { backgroundColor: colors.surfaceFloating }]}>
          {message}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  position: {
    alignItems: 'flex-start', flexShrink: 1, maxWidth: '100%', gap: spacing.xs,
  },
  button: {
    flexDirection: 'row', alignItems: 'center', minHeight: layout.touchTarget.minHeight,
    borderRadius: layout.radius.control, padding: spacing.xs, gap: spacing.xxs,
  },
  label: { flexShrink: 1 },
  pressed: { opacity: 0.85 },
  message: {
    borderRadius: layout.radius.control, paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs, textAlign: 'center', overflow: 'hidden',
  },
});
