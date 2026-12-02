import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { AppButton } from './AppButton';
import { IconTile } from './IconTile';
import type { IconName } from './IconButton';
import { spacing } from '@/theme';

export function AppEmptyState({ title, description, icon = 'file-tray-outline', action }: {
  title?: string;
  description?: string;
  icon?: IconName;
  action?: { title: string; onPress: () => void };
}) {
  return (
    <View style={styles.container}>
      <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <IconTile icon={icon} />
      </View>
      <View style={styles.text}>
        {title && <AppText variant="sectionTitle" accessibilityRole="header">{title}</AppText>}
        {description && <AppText color="muted">{description}</AppText>}
      </View>
      {action && <AppButton variant="secondary" title={action.title} onPress={action.onPress} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'flex-start', gap: spacing.sm, paddingVertical: spacing.lg },
  text: { gap: spacing.xs },
});
