import type { ComponentProps } from 'react';
import { View, ScrollView, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, usePathname, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { AppText } from './AppText';
import { AppButton } from './AppButton';
import { AppBrandGlyph } from './AppBrandGlyph';
import { UserAvatar } from './UserAvatar';
import { useSignOutSheet } from './SignOutSheet';
import { useTheme, useThemedStyles, spacing, layout } from '@/theme';
import type { ThemeColors } from '@/theme/colors';
import type { ElevationTokens } from '@/theme/elevation';
import { useAuthStore } from '@/stores/authStore';
import { useTerritoryStore } from '@/stores/territoryStore';
import { useFollowStore } from '@/stores/followStore';

export const useMenu = create<{
  open: boolean;
  setOpen: (open: boolean) => void;
}>((set) => ({ open: false, setOpen: (open) => set({ open }) }));

type Destination = {
  label: string;
  /** Uma linha curta do que a tela resolve. */
  hint: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  path: Href;
};
/**
 * Só o que não está na barra de abas: Explorar, Salvos, Agir e Perfil ficam sempre à
 * vista embaixo, e repeti-los aqui só alongava o menu.
 */
export const citizenNavigationSections: {
  title: string;
  items: Destination[];
}[] = [
  {
    title: 'Seu bairro',
    items: [
      { label: 'Dados do bairro', hint: 'Chamados por período e por tema', icon: 'stats-chart-outline', path: '/ResultsScreen' },
    ],
  },
  {
    title: 'Aplicativo',
    items: [
      { label: 'Preferências', hint: 'Bairro, avisos e aparência', icon: 'settings-outline', path: '/SettingsScreen' },
      { label: 'Ajuda', hint: 'Dúvidas sobre os dados e o app', icon: 'help-circle-outline', path: '/HelpScreen' },
      { label: 'Sobre o app', hint: 'Fontes, limites e como funciona', icon: 'information-circle-outline', path: '/AboutScreen' },
    ],
  },
];
export const citizenDestinations = citizenNavigationSections.flatMap(
  (section) => section.items,
);

export function SideMenu({
  onClose,
  visible,
}: {
  onClose: (afterClose?: () => void) => void;
  visible: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const authenticated = useAuthStore((s) => s.isAuthenticated);
  const preferred = useTerritoryStore((s) => s.preferredNeighborhood);
  const savedCount = useFollowStore((s) => s.savedCalls.length);
  const navigate = (path: Href) => onClose(() => router.push(path));
  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      role="dialog"
      accessibilityLabel="Menu de navegação"
      aria-modal={visible}
      aria-hidden={!visible}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'yes' : 'no-hide-descendants'}
      pointerEvents={visible ? 'auto' : 'none'}
      style={styles.container}
    >
      <View style={styles.header}>
        <View style={styles.brand}>
          <AppBrandGlyph size={32} active={visible} />
          <View style={styles.brandWords} accessible accessibilityLabel="Fiscaliza aí">
            <AppText variant="sectionTitle">Fiscaliza</AppText>
            <AppText variant="sectionTitle" color={colors.onSurfaceBrand}>aí</AppText>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar menu"
          disabled={!visible}
          onPress={() => onClose()}
          style={styles.iconButton}
        >
          <Ionicons name="close" size={layout.iconSize.lg} color={colors.ink} />
        </Pressable>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Pressable
          disabled={!visible}
          accessibilityRole="button"
          accessibilityLabel={
            authenticated ? 'Abrir meu perfil' : 'Entrar na minha conta'
          }
          onPress={() =>
            navigate(authenticated ? '/(tabs)/ProfileScreen' : '/LoginScreen')
          }
          style={styles.profile}
        >
          {authenticated && <UserAvatar size={44} />}
          <View style={styles.flex}>
            <AppText variant="label">
              {user?.name || 'Entrar na conta'}
            </AppText>
            <AppText color="muted" variant="caption">
              {user?.municipality
                ? user.municipality.name + ' · ' + user.municipality.state
                : authenticated
                  ? 'Definir cidade'
                  : 'Seus salvos em qualquer aparelho'}
            </AppText>
            {authenticated && (
              <AppText variant="caption" color="muted">
                {savedCount}{' '}
                {savedCount === 1
                  ? 'chamado salvo'
                  : 'chamados salvos'}
              </AppText>
            )}
          </View>
          <Ionicons name="chevron-forward" size={layout.iconSize.md} color={colors.muted} />
        </Pressable>
        {citizenNavigationSections.map((section) => (
          <View key={section.title} style={styles.section}>
            <AppText
              variant="label"
              color="muted"
              accessibilityRole="header"
              style={styles.sectionTitle}
            >
              {section.title}
            </AppText>
            <View style={styles.group}>
            {section.items.map((item, index) => {
              const selected = pathname === String(item.path);
              const hint = item.path === '/ResultsScreen' && preferred ? `Bairro preferido · ${preferred}` : item.hint;
              return (
                <Pressable
                  key={item.label}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityHint={hint}
                  disabled={!visible}
                  onPress={() => navigate(item.path)}
                  style={({ pressed }) => [
                    styles.destination,
                    index > 0 && styles.divider,
                    selected && styles.selected,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={[styles.destinationIcon, selected && { backgroundColor: colors.primary }]}>
                    <Ionicons name={item.icon} size={layout.iconSize.md} color={selected ? colors.onPrimary : colors.primary} />
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="label">{item.label}</AppText>
                    <AppText variant="caption" color="muted" numberOfLines={1}>{hint}</AppText>
                  </View>
                  <Ionicons name="chevron-forward" size={layout.iconSize.sm} color={colors.muted} />
                </Pressable>
              );
            })}
            </View>
          </View>
        ))}
      </ScrollView>
      {authenticated && <View style={styles.footer}>
        <AppButton
          title="Sair da conta"
          variant="quiet"
          disabled={!visible}
          onPress={() =>
            onClose(() => useSignOutSheet.getState().setOpen(true))
          }
        />
      </View>}
    </SafeAreaView>
  );
}
function createStyles(colors: ThemeColors, elevation?: ElevationTokens) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.canvas,
      borderTopRightRadius: layout.radius.sheet,
      borderBottomRightRadius: layout.radius.sheet,
      overflow: 'hidden',
    },
    header: {
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.xs,
    },
    brand: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    brandWords: { flexShrink: 1, flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.xxs },
    iconButton: {
      minWidth: 48,
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    flex: { flex: 1, minWidth: 0 },
    content: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: spacing.md,
      gap: spacing.lg,
    },
    // Conta no topo, em destaque: é o primeiro nível da hierarquia do menu.
    profile: {
      ...elevation?.raised,
      flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
      padding: spacing.md, borderRadius: layout.radius.card, backgroundColor: colors.surfaceRaised,
    },
    section: { gap: spacing.xs },
    sectionTitle: { paddingHorizontal: spacing.sm },
    // Um bloco por seção, com divisórias: sem cartão dentro de cartão.
    group: {
      ...elevation?.subtle,
      borderRadius: layout.radius.card,
      backgroundColor: colors.surfaceRaised,
      overflow: 'hidden',
    },
    destination: {
      minHeight: layout.touchTarget.minHeight,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.dividerSubtle },
    selected: { backgroundColor: colors.surfaceRecessed },
    pressed: { backgroundColor: colors.surfaceRecessed },
    destinationIcon: {
      width: layout.touchTarget.minWidth - spacing.xs,
      height: layout.touchTarget.minHeight - spacing.xs,
      borderRadius: layout.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceRecessed,
    },
    footer: {
      paddingHorizontal: spacing.lg,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
  });
}
