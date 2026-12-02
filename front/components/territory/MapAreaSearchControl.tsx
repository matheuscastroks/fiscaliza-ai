import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import type { mapAreaFeedback } from '@/features/territory/mapAreaSearch';
import { layout, spacing, useTheme } from '@/theme';

export function MapAreaSearchControl({ feedback, onSearch, onRetry }: {
  feedback: NonNullable<ReturnType<typeof mapAreaFeedback>>;
  onSearch: () => void;
  onRetry: () => void;
}) {
  const { colors, elevation } = useTheme();
  const message = feedback === 'offline' ? 'Sem internet'
    : feedback === 'retry' ? 'Não conseguimos carregar os chamados'
    : feedback === 'empty' ? 'Nenhum chamado nesta parte do mapa' : null;
  return (
    <View pointerEvents="box-none" style={styles.position}>
      {feedback !== 'offline' && (
        <AppButton
          title={feedback === 'retry' ? 'Tentar de novo' : 'Buscar nesta área'}
          variant="secondary"
          style={[styles.button, elevation.floating, { backgroundColor: colors.surfaceFloating }]}
          icon={<Ionicons name={feedback === 'retry' ? 'refresh' : 'search'} size={layout.iconSize.sm} color={colors.ink} />}
          onPress={feedback === 'retry' ? onRetry : onSearch}
        />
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
    alignItems: 'center', gap: spacing.xs,
  },
  button: { minHeight: layout.touchTarget.minHeight, borderRadius: layout.radius.control },
  message: {
    borderRadius: layout.radius.control, paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs, textAlign: 'center', overflow: 'hidden',
  },
});
