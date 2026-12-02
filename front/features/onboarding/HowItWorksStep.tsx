import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { IconTile } from '@/components/ui/IconTile';
import type { IconName } from '@/components/ui/IconButton';
import { layout, spacing, useTheme } from '@/theme';
import { styles as shared } from './onboardingStyles';

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'location-outline', title: 'Encontre', text: 'Procure no mapa o problema que você viu na rua.' },
  { icon: 'bookmark-outline', title: 'Acompanhe', text: 'Salve o chamado e veja quando a situação mudar ou o prazo vencer.' },
  { icon: 'chatbubble-ellipses-outline', title: 'Peça', text: 'Não achou? Abra o WhatsApp oficial do 1746 e faça o pedido lá.' },
];

export function HowItWorksStep() {
  const { colors } = useTheme();
  return (
    <View style={shared.stepBody}>
      <AppText variant="screenTitle" accessibilityRole="header">Três passos para acompanhar um problema</AppText>
      <View style={styles.list}>
        {STEPS.map((step) => (
          <View key={step.title} style={styles.row}>
            <IconTile icon={step.icon} />
            <View style={styles.text}>
              <AppText variant="label">{step.title}</AppText>
              <AppText color="muted">{step.text}</AppText>
            </View>
          </View>
        ))}
      </View>
      <View style={[styles.note, { backgroundColor: colors.attentionSurface }]}>
        <AppText variant="meta" color="attention">
          O Fiscaliza aí não é da Prefeitura e não envia pedidos. Os dados vêm do 1746 e são atualizados uma vez por dia. Chamado encerrado nem sempre quer dizer problema resolvido.
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  text: { flex: 1, gap: spacing.xxs },
  note: { borderRadius: layout.radius.card, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
});
