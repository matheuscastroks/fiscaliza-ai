import type { MapMarker } from '@/components/ui/MapboxMapView';
import React, { useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { CallPreview, callDeadlineText, describeCall } from '@/components/official/CallSummary';
import { useTheme, useThemedStyles } from '@/theme/useTheme';
import type { ThemeColors } from '@/theme/colors';
import type { ElevationTokens } from '@/theme/elevation';
import { layout, spacing } from '@/theme';
import type { OfficialCall } from '@/shared/contracts';
import { useFollowStore } from '@/stores/followStore';
import { resolveServiceCategoryTheme } from '@/features/city/officialCategoryThemes';
import { callMarkerIcon } from '@/features/territory/markerIcons';

export function entryLocation(entry: OfficialCall) {
  return entry.latitude != null &&
    entry.longitude != null &&
    Number.isFinite(entry.latitude) &&
    Number.isFinite(entry.longitude) &&
    Math.abs(entry.latitude) <= 90 &&
    Math.abs(entry.longitude) <= 180
    ? { latitude: entry.latitude, longitude: entry.longitude }
    : undefined;
}

export function entryToMarker(entry: OfficialCall): MapMarker | null {
  const point = entryLocation(entry);
  return point
    ? {
        id: entry.id,
        latitude: point.latitude,
        longitude: point.longitude,
        title: `1746 · ${entry.serviceSubtype || entry.serviceType}`,
        // Cor e ícone da categoria geral do tipo; a situação aparece na prévia.
        color: resolveServiceCategoryTheme(entry.serviceType, entry.serviceSubtype).color,
        icon: callMarkerIcon(entry),
        kind: 'official',
      }
    : null;
}

interface TerritoryPreviewCardProps {
  entry: OfficialCall;
  onOpen: (entry: OfficialCall) => void;
  onClose: () => void;
  bottomOffset?: number;
  embedded?: boolean;
}

export function TerritoryCardContent({
  entry,
  onOpen,
  onClose,
  hideClose = false,
}: {
  entry: OfficialCall;
  onOpen: (entry: OfficialCall) => void;
  onClose?: () => void;
  hideClose?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const officialId = entry.id;
  const saved = useFollowStore((s) =>
    officialId ? s.savedCalls.some((c) => c.id === officialId) : false,
  );
  const hydrated = useFollowStore((s) => s.hydrated);
  const busy = useFollowStore((s) => s.busy);
  const toggleSavedCall = useFollowStore((s) => s.toggleSavedCall);
  const [failedId, setFailedId] = useState<string | null>(null);
  const close =
    !hideClose && onClose ? (
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Fechar visualização rápida"
        hitSlop={8}
        style={styles.close}
      >
        <Ionicons name="close" size={layout.iconSize.md} color={colors.muted} />
      </Pressable>
    ) : null;

  const official = entry;
  const d = describeCall(official, colors);
  const { title, locationText: address } = d;

  const save = async () => {
    setFailedId(null);
    try {
      if (!(await toggleSavedCall(official))) setFailedId(official.id);
    } catch {
      setFailedId(official.id);
    }
  };
  const saveButton = (
    <Pressable
      onPress={() => {
        void save();
      }}
      disabled={!hydrated || busy}
      accessibilityRole="checkbox"
      accessibilityState={{
        checked: saved,
        disabled: !hydrated || busy,
        busy,
      }}
      accessibilityLabel={
        saved
          ? 'Remover dos salvos: chamado ' + official.externalId
          : 'Salvar chamado ' + official.externalId
      }
      hitSlop={8}
      style={({ pressed }) => [
        styles.heart,
        { opacity: !hydrated || busy ? 0.5 : pressed ? 0.7 : 1 },
      ]}
    >
      <Ionicons
        name={saved ? 'bookmark' : 'bookmark-outline'}
        size={layout.iconSize.md}
        color={saved ? colors.accent : colors.muted}
      />
    </Pressable>
  );
  const deadline = callDeadlineText(official, d.isOverdue);
  return (
    <View style={styles.content}>
      <Pressable
        onPress={() => onOpen(entry)}
        accessibilityRole="button"
        accessibilityLabel={`Ver detalhes de ${title}. ${d.timeline.headline}. ${d.status.label}. ${address}.${deadline ? ' ' + deadline + '.' : ''}`}
        style={({ pressed }) => pressed && { opacity: 0.85 }}
      >
        <CallPreview call={official} headerAccessory={saveButton} headerInset={close ? 36 : 0} />
      </Pressable>

      {failedId === officialId && (
        <AppText
          variant="meta"
          color="risk"
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          Não conseguimos salvar. Tente de novo.
        </AppText>
      )}
      {close}
    </View>
  );
}

export function TerritoryPreviewCard({
  entry,
  onOpen,
  onClose,
  bottomOffset = 90,
  embedded = false,
}: TerritoryPreviewCardProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={embedded ? undefined : [styles.card, { bottom: bottomOffset }]}>
      <TerritoryCardContent entry={entry} onOpen={onOpen} onClose={onClose} />
    </View>
  );
}

const createStyles = (colors: ThemeColors, elevation?: ElevationTokens) =>
  StyleSheet.create({
    card: {
      position: 'absolute',
      left: spacing.md,
      right: spacing.md,
      backgroundColor: colors.surfaceFloating,
      borderRadius: layout.radius.card,
      ...elevation?.floating,
      zIndex: 100,
    },
    content: {
      padding: spacing.md,
      gap: spacing.xs,
    },
    heart: {
      width: 36,
      height: 36,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: layout.radius.compact,
    },
    close: {
      position: 'absolute',
      top: spacing.sm,
      right: spacing.sm,
      width: 32,
      height: 32,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
