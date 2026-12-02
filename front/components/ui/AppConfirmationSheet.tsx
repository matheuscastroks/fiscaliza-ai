import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '@/theme';
import { AppBottomSheetModal, BottomSheetView } from './AppBottomSheetModal';
import { AppButton } from './AppButton';
import { AppText } from './AppText';

interface Props {
  visible: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
  destructive?: boolean;
  busy?: boolean;
  children?: ReactNode;
}

export function AppConfirmationSheet({ visible, title, description, confirmLabel, cancelLabel,
  onConfirm, onClose, destructive = false, busy = false, children }: Props) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [footerHeight, setFooterHeight] = useState(0);
  const maxHeight = Math.floor((height - insets.top) * 0.85);
  const close = () => { if (!busy) onClose(); };
  return (
    <AppBottomSheetModal visible={visible} onClose={close} enableDynamicSizing
      maxDynamicContentSize={maxHeight} enableContentPanningGesture={false}
      enablePanDownToClose={!busy} dismissOnBackdropPress={!busy}
      keyboardBlurBehavior="restore" showHeader={false}>
      <BottomSheetView>
        <ScrollView style={{ maxHeight: Math.max(0, maxHeight - footerHeight - spacing.xxl) }}
          contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" bounces={false}>
          <AppText variant="sectionTitle" accessibilityRole="header">{title}</AppText>
          {description && <AppText color="muted">{description}</AppText>}
          {children}
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom + spacing.sm, spacing.lg) }]}
          onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}>
          <AppButton title={confirmLabel} variant={destructive ? 'destructive' : 'primary'}
            onPress={onConfirm} loading={busy} />
          {cancelLabel && <AppButton title={cancelLabel} variant="quiet" onPress={close} disabled={busy} />}
        </View>
      </BottomSheetView>
    </AppBottomSheetModal>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing.contentPadding, paddingTop: spacing.sm, gap: spacing.sm },
  footer: { paddingHorizontal: spacing.contentPadding, paddingTop: spacing.md, gap: spacing.xs },
});
