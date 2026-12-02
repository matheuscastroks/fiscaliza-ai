import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { IconButton } from '@/components/ui/IconButton';
import { spacing } from '@/theme';
import { TerritoryCardContent, type Entry } from './TerritoryPreviewCard';

/**
 * Resumo de um chamado no sheet do mapa: dados principais, salvar e o caminho para
 * a tela completa. Vindo de um grupo, mostra também o voltar para a lista.
 */
export function TerritoryCallSummary({ entry, onOpen, onClose, onBack }: {
  entry: Entry;
  onOpen: (entry: Entry) => void;
  onClose: () => void;
  onBack?: () => void;
}) {
  return (
    <View style={styles.container}>
      <View style={styles.actions}>
        {onBack ? (
          <IconButton icon="chevron-back" variant="surface" accessibilityLabel="Voltar para a lista deste ponto" onPress={onBack} />
        ) : <View />}
        <IconButton icon="close" variant="surface" accessibilityLabel="Fechar resumo do chamado" onPress={onClose} />
      </View>
      <TerritoryCardContent entry={entry} onOpen={onOpen} hideClose />
      <View style={styles.footer}>
        <AppButton title="Ver detalhes" variant="primary" onPress={() => onOpen(entry)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  footer: { paddingHorizontal: spacing.md },
});
