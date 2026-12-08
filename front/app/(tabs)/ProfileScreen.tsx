import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { PostalCodeSheet } from '@/components/profile/PostalCodeSheet';
import { AppButton } from '@/components/ui/AppButton';
import { AppConfirmationSheet } from '@/components/ui/AppConfirmationSheet';
import { AppText } from '@/components/ui/AppText';
import { BrandHeroScreen } from '@/components/ui/BrandHeroScreen';
import { InsetGroup, ListRow } from '@/components/ui/ListRow';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { OFFICIAL_WHATSAPP_URL } from '@/features/city/OfficialChannel';
import { createStyles } from '@/features/profile/profileScreenStyles';
import { useTabBarInset } from '@/hooks/useTabBarInset';
import { openExternal } from '@/services/openExternal';
import { useAuthStore } from '@/stores/authStore';
import { useAvatarStore } from '@/stores/avatarStore';
import { useFollowStore } from '@/stores/followStore';
import { layout } from '@/theme';
import { useTheme, useThemedStyles } from '@/theme/useTheme';
import { partnerBrand } from '@/theme/palette';

export default function ProfileScreen() {
  const { contentInset } = useTabBarInset();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const user = useAuthStore((s) => s.user);
  const savedCalls = useFollowStore((s) => s.savedCalls);

  const [picking, setPicking] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const [cepSheetOpen, setCepSheetOpen] = useState(false);
  const [whatsAppFailed, setWhatsAppFailed] = useState(false);

  const selectPhoto = async () => {
    if (!user || picking) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const userId = user.id;
    const version = useAuthStore.getState().sessionVersion;
    setPicking(true);
    setPhotoError('');
    try {
      if (!(await ImagePicker.requestMediaLibraryPermissionsAsync()).granted) {
        setPhotoError('Permita o acesso à galeria para escolher sua foto de perfil.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      if ((asset.fileSize || 0) > 2 * 1024 * 1024) {
        setPhotoError('Escolha uma foto com tamanho de até 2 MB.');
        return;
      }
      const folder = new Directory(Paths.document, 'profile-photos');
      folder.create({ intermediates: true, idempotent: true });
      const localPhoto = new File(folder, Date.now() + '.jpg');
      new File(asset.uri).copy(localPhoto);
      const uri = localPhoto.uri;
      const current = useAuthStore.getState();
      if (current.user?.id !== userId || current.sessionVersion !== version)
        return;
      await useAvatarStore.getState().save(userId, uri);
    } catch {
      setPhotoError('Não conseguimos salvar a foto. Tente de novo.');
    } finally {
      setPicking(false);
    }
  };

  const formattedCep = user?.postalCode
    ? user.postalCode.replace(/^(\d{5})(\d{3})$/, '$1-$2')
    : null;

  return (
    <BrandHeroScreen title="Meu perfil" hideUserAvatar>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: contentInset }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {user ? (
          <View style={styles.identity}>
            <Pressable
              onPress={() => { void selectPhoto(); }}
              disabled={picking}
              accessibilityRole="button"
              accessibilityLabel="Alterar foto de perfil"
              accessibilityState={{ busy: picking, disabled: picking }}
              style={({ pressed }) => [styles.avatar, pressed && { opacity: 0.8 }]}
            >
              <UserAvatar size={74} />
              <View style={[styles.cameraBadge, { backgroundColor: colors.ink, borderColor: colors.surface }]}>
                <Ionicons name="camera" size={layout.iconSize.sm} color={colors.onAccentBrand} />
              </View>
            </Pressable>
            <View style={styles.identityDetails}>
              <AppText variant="sectionTitle">{user.name}</AppText>
              <AppText variant="caption" color="muted" selectable>{user.email}</AppText>
            </View>
          </View>
        ) : (
          <View style={styles.authActions}>
            <AppButton title="Entrar na conta" onPress={() => router.push('/LoginScreen')} />
            <AppButton title="Criar conta" variant="secondary" onPress={() => router.push('/RegisterScreen')} />
          </View>
        )}

        {photoError !== '' && (
          <View style={styles.errorAlert} accessibilityRole="alert">
            <Ionicons name="alert-circle" size={layout.iconSize.md} color={colors.risk} />
            <AppText variant="caption" color="risk" style={styles.flex}>{photoError}</AppText>
          </View>
        )}

        <InsetGroup>
          <ListRow
            title="Chamados salvos"
            trailing={<AppText variant="meta" color="muted">{savedCalls.length}</AppText>}
            accessibilityLabel={`Chamados salvos. ${savedCalls.length}`}
            onPress={() => router.navigate('/(tabs)/FollowScreen')}
          />
          <ListRow
            title={formattedCep ? `CEP ${formattedCep}` : 'Informar meu CEP'}
            subtitle={formattedCep ? user?.neighborhood || 'Rio de Janeiro, RJ' : undefined}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setCepSheetOpen(true);
            }}
          />
        </InsetGroup>

        <InsetGroup>
          <ListRow title="Preferências" onPress={() => router.push('/SettingsScreen')} />
          <ListRow title="Avisos" onPress={() => router.push('/AlertsScreen')} />
          <ListRow title="Canais do 1746" onPress={() => router.push('/OfficialServicesScreen')} />
          <ListRow title="Ajuda" onPress={() => router.push('/HelpScreen')} />
          <ListRow title="Sobre o app" onPress={() => router.push('/AboutScreen')} />
          <ListRow title="Conta e privacidade" onPress={() => router.push('/AccountScreen')} />
        </InsetGroup>

        <AppButton
          title="Solicitar serviço"
          variant="whatsapp"
          icon={<Ionicons name="logo-whatsapp" size={layout.iconSize.md} color={partnerBrand.onWhatsapp} />}
          accessibilityHint="Abre o WhatsApp oficial do 1746"
          onPress={() => {
            void openExternal(OFFICIAL_WHATSAPP_URL).then((ok) => {
              if (!ok) setWhatsAppFailed(true);
            });
          }}
        />
      </ScrollView>

      <PostalCodeSheet
        visible={cepSheetOpen}
        onClose={() => setCepSheetOpen(false)}
        currentPostalCode={user?.postalCode}
        currentNeighborhood={user?.neighborhood}
      />
      <AppConfirmationSheet
        visible={whatsAppFailed}
        title="Não conseguimos abrir o WhatsApp"
        description="Você pode ligar para o 1746."
        confirmLabel="Fechar"
        onConfirm={() => setWhatsAppFailed(false)}
        onClose={() => setWhatsAppFailed(false)}
      />
    </BrandHeroScreen>
  );
}
