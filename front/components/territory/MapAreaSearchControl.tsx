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
  const message = feedback === 'offline' ? 'Sem conexão para buscar no mapa'
    : feedback === 'retry' ? 'Os chamados do mapa não carregaram'
    : feedback === 'empty' ? 'Nenhum chamado visível no mapa' : null;
  return (
    <View pointerEvents="box-none" style={styles.position}>
      {feedback !== 'offline' && (
        <AppButton
          title={feedback === 'retry' ? 'Tentar novamente' : 'Buscar nesta área'}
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
