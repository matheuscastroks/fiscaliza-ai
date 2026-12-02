import { OfficialCallDates } from '@/features/city/call-details/OfficialCallDates';
import { createStyles } from '@/features/city/call-details/styles';
import { OfficialChannel, OFFICIAL_WHATSAPP_URL } from '@/features/city/OfficialChannel';
import { isOfficialCallClosed } from '@/shared/official-call-state';
import React, { useEffect, useState } from 'react';
import {
  describeOfficialPhase,
  officialCallStatus,
  resolveOfficialCallDeadline,
} from '@/features/city/officialCallStatus';
import {
  Animated,
  View,
  Pressable,
  RefreshControl,
  Share,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '@/theme/useTheme';
import { layout, spacing } from '@/theme';
import { AppScreen } from '@/components/ui/AppScreen';
import { AppHeader } from '@/components/ui/AppHeader';
import { AppText } from '@/components/ui/AppText';
import { AppButton } from '@/components/ui/AppButton';
import { ItemLocationMap, hasMapPoint, openItemOnMap } from '@/components/ui/ItemLocationMap';
import { IconButton } from '@/components/ui/IconButton';
import { callMarkerIcon } from '@/features/territory/markerIcons';
import { resolveServiceCategoryTheme } from '@/features/city/officialCategoryThemes';
import { useOfficialCall } from '@/features/city/useOfficialCalls';
import { useFollowStore } from '@/stores/followStore';
import { OfficialCallTimeline } from '@/components/official/OfficialCallTimeline';
import { goBack } from '@/utils/navigation';
import { formatCallDate, formatTimeRemaining } from '@/features/city/formatDates';
import { useShallow } from 'zustand/react/shallow';
import { AppToast } from '@/components/ui/AppToast';
import { copyText } from '@/utils/clipboard';
import { openExternal } from '@/services/openExternal';

/** Altura do mapa no topo, abaixo da barra de status. */
const HERO_MAP_HEIGHT = 260;
/** Espaço no fim da rolagem para o conteúdo passar da linha de botões flutuantes. */
const FLOATING_ACTIONS_SPACE = 64 + spacing.md + spacing.xl;

export default function OfficialCallDetailsScreen({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const [scrollY] = useState(() => new Animated.Value(0));
  const { colors, isDark } = useTheme();
  const [saveFailed, setSaveFailed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const styles = useThemedStyles(createStyles);

  const { data, isLoading, isError, error, refetch, isRefetching } =
    useOfficialCall(id);
  // Sem rede é diferente de chamado inexistente: um pede para tentar de novo, o outro não.
  const offline = error?.name === 'NetworkError';
  const savedCalls = useFollowStore((s) => s.savedCalls);
  const toggleSavedCall = useFollowStore((s) => s.toggleSavedCall);
  const { busy, hydrated, persistenceError, updateSnapshots } = useFollowStore(useShallow((s) => ({ busy: s.busy, hydrated: s.hydrated, persistenceError: s.persistenceError, updateSnapshots: s.updateSnapshots })));
  const item = data || savedCalls.find((c) => c.id === id);
  useEffect(() => {
    if (data && useFollowStore.getState().isCallSaved(data.id))
      void updateSnapshots([data]);
  }, [data, updateSnapshots]);
  const isSaved = Boolean(item && savedCalls.some((c) => c.id === item.id));

  if (isLoading && !item) {
    return (
      <AppScreen>
        <AppHeader title="Chamado" onBack={() => goBack()} />
        <View style={styles.centerContainer}>
          <Ionicons name="sync" size={layout.iconSize.lg} color={colors.muted} />
          <AppText variant="body" color="muted">
            Carregando chamado…
          </AppText>
        </View>
      </AppScreen>
    );
  }

  if (!item) {
    return (
      <AppScreen>
        <AppHeader title="Chamado" onBack={() => goBack()} />
        <View style={styles.centerContainer}>
          <Ionicons
            name={offline ? 'cloud-offline-outline' : 'alert-circle-outline'}
            size={layout.iconSize.lg}
            color={offline ? colors.muted : colors.risk}
          />
          <AppText variant="sectionTitle" accessibilityRole="header" style={{ textAlign: 'center' }}>
            {offline ? 'Sem internet no momento' : 'Chamado indisponível'}
          </AppText>
          <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>
            {offline
              ? 'Confira sua conexão e tente de novo.'
              : 'Não achamos este chamado nos dados da Prefeitura.'}
          </AppText>
          <AppButton
            title="Tentar novamente"
            variant="primary"
            onPress={() => refetch()}
          />
        </View>
      </AppScreen>
    );
  }

  const isClosed = isOfficialCallClosed(item);
  const sourceDate = formatCallDate(item.sourcePartitionDate);
  const appRecordDate = formatCallDate(item.updatedAt) ?? formatCallDate(item.importedAt);
  const sourceUpdateDate = formatCallDate(item.sourceUpdatedAt);
  const status = officialCallStatus(item, colors, isDark);
  const deadlineInfo = resolveOfficialCallDeadline(item, isClosed);
  const title = item.serviceSubtype?.trim() || item.serviceType;
  const category = item.serviceType.trim();

  const save = async () => {
    setSaveFailed(false);
    try {
      if (!(await toggleSavedCall(item))) setSaveFailed(true);
    } catch {
      setSaveFailed(true);
    }
  };

  const formatSla = () => {
    const remaining = formatTimeRemaining(item.timeRemaining, item.timeUnit);
    if (!remaining) return null;
    const typeSuffix =
      item.deadlineType === 'D'
        ? ' (diagnóstico)'
        : item.deadlineType === 'F'
        ? ' (finalização)'
        : '';
    return `${remaining}${typeSuffix}`;
  };

  const slaLabel = formatSla();
  const fullLocationLabel = [
    item.streetName,
    item.neighborhoodName,
    item.subprefecture,
    'Rio de Janeiro',
  ]
    .filter(Boolean)
    .join(' · ');

  const handleShare = async () => {
    try {
      await Share.share({
        message:
          `Chamado 1746: ${item.serviceSubtype || item.serviceType}\n` +
          `Protocolo: ${item.externalId}\n` +
          `Situação: ${status.label}\n` +
          (deadlineInfo ? `Prazo: ${deadlineInfo.label}\n` : '') +
          `Local: ${fullLocationLabel}`,
        title: `Protocolo 1746 nº ${item.externalId}`,
      });
    } catch {
      // Ignora cancelamentos de compartilhamento
    }
  };

  // Encerrado sem resolver: o morador abre um novo pedido no WhatsApp do 1746.
  const handleReopen = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!(await openExternal(OFFICIAL_WHATSAPP_URL)))
      setToast('Não conseguimos abrir o WhatsApp. Ligue para o 1746.');
  };

  // Com ponto publicado, o mapa ocupa o topo (até atrás da barra de status) e os dados
  // vêm numa folha logo abaixo. Sem ponto, a tela começa nos dados com o cabeçalho normal.
  const hasPoint = hasMapPoint(item.latitude, item.longitude);
  const theme = resolveServiceCategoryTheme(item.serviceType, item.serviceSubtype);

  return (
    <AppScreen edges={hasPoint ? ['left', 'right'] : undefined}>
      {!hasPoint && (
        <AppHeader
          title="Chamado"
          onBack={() => goBack()}
          rightElement={
            <View style={styles.headerActions}>
              <Pressable
                onPress={handleShare}
                accessibilityRole="button"
                accessibilityLabel="Compartilhar chamado"
                style={({ pressed }) => [
                  styles.actionButton,
                  pressed && { opacity: 0.75, transform: [{ scale: 0.96 }] },
                ]}
              >
                <Ionicons name="share-social-outline" size={layout.iconSize.md} color={colors.ink} />
              </Pressable>
            </View>
          }
        />
      )}

      <Animated.ScrollView
        onScroll={hasPoint ? Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true }) : undefined}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            tintColor={colors.ink}
            colors={[colors.ink]}
            progressViewOffset={hasPoint ? insets.top + spacing.xxl : undefined}
          />
        }
        contentContainerStyle={hasPoint ? { paddingBottom: insets.bottom + FLOATING_ACTIONS_SPACE } : [
          styles.scrollContent,
          { paddingBottom: insets.bottom + FLOATING_ACTIONS_SPACE },
        ]}
      >
        {hasPoint && (
          <ItemLocationMap
            id={item.id}
            latitude={item.latitude}
            longitude={item.longitude}
            neighborhood={item.neighborhoodName || undefined}
            address={fullLocationLabel}
            title={item.serviceSubtype}
            color={theme.color}
            icon={callMarkerIcon(item)}
            height={insets.top + HERO_MAP_HEIGHT}
          />
        )}
        <View style={hasPoint ? styles.sheet : styles.sheetless}>
        {isError ? (
          <AppText color="risk">
            {offline ? 'Sem internet. ' : 'Não conseguimos atualizar. '}
            Mostrando a última versão salva.
          </AppText>
        ) : !data && item ? (
          <AppText variant="caption" color="muted">
            Versão salva neste celular.
          </AppText>
        ) : null}
        {/* Cabeçalho editorial do chamado (sem card aninhado) */}
        <View style={styles.officialHeaderBadge}>
          <View style={styles.headerTextCol}>
            {category && category.toLocaleLowerCase('pt-BR') !== title.trim().toLocaleLowerCase('pt-BR') && (
              <AppText variant="caption" color="muted">{category}</AppText>
            )}
            <AppText variant="screenTitle" accessibilityRole="header" style={styles.mainTitle}>
              {title}
            </AppText>

          </View>

        </View>

        <View style={styles.summaryRow}>
          <View style={styles.neighborhood}>
            <Ionicons name="location-outline" size={layout.iconSize.sm} color={colors.muted} />
            <AppText variant="meta" color="muted" style={{ flex: 1 }}>
              {[item.streetName, item.neighborhoodName || 'Bairro não informado']
                .filter(Boolean)
                .join(' · ')}
            </AppText>
          </View>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusIndicator,
                { backgroundColor: status.color },
              ]}
            />
            <AppText
              variant="meta"
              style={{ color: status.color, flexShrink: 1 }}
            >
              {status.label}
            </AppText>
          </View>
        </View>

        {/* Badge de Prazo Oficial (SLA) em Destaque */}
        {deadlineInfo && (
          <View
            style={[
              styles.slaPill,
              deadlineInfo.isOverdue ? styles.slaPillOverdue : styles.slaPillNormal,
            ]}
          >
            <Ionicons
              name={deadlineInfo.isOverdue ? 'alert-circle' : 'time-outline'}
              size={layout.iconSize.sm}
              color={deadlineInfo.isOverdue ? colors.risk : colors.primary}
            />
            <AppText
              variant="caption"
              style={[
                styles.slaPillText,
                { color: deadlineInfo.isOverdue ? colors.risk : colors.primary },
              ]}
            >
              {deadlineInfo.label}
            </AppText>
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Copiar protocolo ${item.externalId}`}
          hitSlop={{ top: 12, bottom: 12 }}
          onPress={async () => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            try {
              if (await copyText(item.externalId)) {
                setToast('Protocolo copiado');
                return;
              }
            } catch {
              // Sem área de transferência: cai no compartilhamento abaixo.
            }
            await Share.share({
              message: item.externalId,
              title: `Protocolo 1746 nº ${item.externalId}`,
            }).catch(() => undefined);
          }}
          style={({ pressed }) => [
            styles.protocolPill,
            pressed && { opacity: 0.7 },
          ]}
        >
          <Ionicons name="copy-outline" size={layout.iconSize.sm} color={colors.muted} />
          <AppText variant="protocol" color="muted">
            Protocolo {item.externalId}
          </AppText>
        </Pressable>

        {/* Seção: Atendimento */}
        <View style={styles.sectionCard}>
          <AppText variant="sectionTitle" accessibilityRole="header" style={styles.sectionHeading}>
            Atendimento
          </AppText>

          {item.organizationName ? (
            <AppText variant="body">{item.organizationName}</AppText>
          ) : (
            <AppText variant="body" color="muted">
              Órgão não informado
            </AppText>
          )}

          {item.serviceCategory || item.officialSituationType ? (
            <AppText variant="caption" color="muted">
              {[
                item.serviceCategory,
                describeOfficialPhase(item.officialSituationType),
              ]
                .filter(Boolean)
                .join(' · ')}
            </AppText>
          ) : null}

          {item.complaintsCount != null && item.complaintsCount > 0 ? (
            <AppText variant="caption" color="muted">
              {item.complaintsCount === 1
                ? '1 reclamação neste protocolo'
                : `${item.complaintsCount} reclamações neste protocolo`}
            </AppText>
          ) : null}

          {item.viaOmbudsman ? (
            <AppText variant="caption" color="muted">
              Passou pela Ouvidoria
            </AppText>
          ) : null}

          {isClosed && (
            <AppText color="muted" variant="caption">
              “Encerrado” não garante que o problema foi resolvido.
            </AppText>
          )}

          {item.statusJustification ? (
            <View style={styles.justificationBox}>
              <AppText variant="caption" color="muted">
                Justificativa oficial
              </AppText>
              <AppText variant="body" color="ink">
                {item.statusJustification}
              </AppText>
            </View>
          ) : null}

          {isClosed && (
            <View style={styles.reopen}>
              <AppButton
                title="O problema continua"
                variant="secondary"
                icon={<Ionicons name="logo-whatsapp" size={layout.iconSize.md} color={colors.ink} />}
                onPress={() => { void handleReopen(); }}
                accessibilityHint="Abre o WhatsApp do 1746"
              />
            </View>
          )}
        </View>

        {/* Seção: Linha do Tempo Oficial */}
        <View style={styles.sectionCard}>
          <AppText variant="sectionTitle" accessibilityRole="header" style={styles.sectionHeading}>
            Linha do tempo
          </AppText>
          <OfficialCallTimeline call={item} />
        </View>

        <OfficialCallDates item={item} slaLabel={slaLabel} deadlineInfo={deadlineInfo} />

        {/* Seção: Localização */}
        <View style={styles.sectionCard}>
          <AppText variant="sectionTitle" accessibilityRole="header" style={styles.sectionHeading}>
            Localização
          </AppText>
          <View style={styles.locationSummary}>
            <Ionicons name="location-outline" size={layout.iconSize.md} color={colors.ink} />
            <AppText variant="body" color="ink" style={{ flex: 1 }} selectable>
              {fullLocationLabel}
            </AppText>
          </View>

          {hasPoint ? (
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Abre o ponto no mapa do Explorar"
              onPress={() => openItemOnMap({
                id: item.id, latitude: item.latitude, longitude: item.longitude,
                neighborhood: item.neighborhoodName || undefined,
              })}
              style={({ pressed }) => [styles.openMap, pressed && { opacity: 0.7 }]}
            >
              <AppText variant="label" color="accent">Abrir no mapa</AppText>
              <Ionicons name="chevron-forward" size={layout.iconSize.sm} color={colors.accent} />
            </Pressable>
          ) : (
            <AppText
              variant="caption"
              color="muted"
              style={{ marginTop: spacing.sm }}
            >
              A Prefeitura não informou o ponto exato.
            </AppText>
          )}
        </View>

        {/* Seção: De onde vem e onde pedir */}
        <View style={[styles.sectionCard, styles.infoCard]}>
          <AppText variant="sectionTitle" accessibilityRole="header" style={styles.sectionHeading}>
            Fonte
          </AppText>
          <AppText variant="caption" color="muted" style={{ lineHeight: 18 }}>
            Prefeitura do Rio (Data.Rio). O Fiscaliza aí é independente.
          </AppText>
          {sourceDate && (
            <AppText variant="caption" color="muted">Dados de {sourceDate} no Data.Rio</AppText>
          )}
          {sourceUpdateDate && (
            <AppText variant="caption" color="muted">Atualizado pelo 1746 em {sourceUpdateDate}</AppText>
          )}
          {appRecordDate && (
            <AppText variant="caption" color="muted">Atualizado no app em {appRecordDate}</AppText>
          )}
        </View>
        </View>
      </Animated.ScrollView>
      {hasPoint && (
        // Passado o mapa, uma faixa surge atrás dos botões para o texto não correr por baixo deles.
        <Animated.View
          pointerEvents="none"
          style={[styles.heroBackdrop, {
            height: insets.top + spacing.xs + layout.touchTarget.minHeight + spacing.sm,
            opacity: scrollY.interpolate({ inputRange: [HERO_MAP_HEIGHT - 64, HERO_MAP_HEIGHT], outputRange: [0, 1], extrapolate: 'clamp' }),
          }]}
        />
      )}
      {hasPoint && (
        <View style={[styles.heroBar, { top: insets.top + spacing.xs }]} pointerEvents="box-none">
          <IconButton icon="chevron-back" variant="floating" accessibilityLabel="Voltar" onPress={() => goBack()} />
          <View style={styles.heroTitle} pointerEvents="none">
            <AppText variant="label" accessibilityRole="header">Chamado</AppText>
          </View>
          <IconButton icon="share-social-outline" variant="floating" accessibilityLabel="Compartilhar chamado" onPress={() => { void handleShare(); }} />
        </View>
      )}
      <View
        style={[
          styles.officialAction,
          { paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
        pointerEvents="box-none"
      >
        {(persistenceError || saveFailed) && (
          <AppText
            color="risk"
            style={styles.actionError}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {persistenceError ||
              'Não conseguimos salvar. Tente de novo.'}
          </AppText>
        )}
        {/* Atendimento oficial ocupa a linha; salvar fica à direita, só com o ícone. */}
        <View style={styles.actionRow}>
        <View style={styles.actionMain}>
          <OfficialChannel variant="primary" />
        </View>
        <Pressable
          disabled={!hydrated || busy}
          onPress={() => {
            void save();
          }}
          accessibilityRole="checkbox"
          accessibilityState={{
            checked: isSaved,
            disabled: !hydrated || busy,
            busy,
          }}
          accessibilityLabel={
            isSaved
              ? 'Remover dos chamados salvos'
              : 'Salvar chamado'
          }
          style={({ pressed }) => [
            styles.saveButton,
            { opacity: !hydrated || busy ? 0.5 : pressed ? 0.75 : 1 },
          ]}
        >
          <Ionicons
            name={isSaved ? 'bookmark' : 'bookmark-outline'}
            size={layout.iconSize.md}
            color={isSaved ? colors.accent : colors.ink}
          />
        </Pressable>
        </View>
      </View>
      <AppToast message={toast} onDismiss={() => setToast(null)} type="info" />
    </AppScreen>
  );
}

