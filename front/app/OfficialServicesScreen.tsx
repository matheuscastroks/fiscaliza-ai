import { useState } from 'react';


import { router } from 'expo-router';

import * as Haptics from 'expo-haptics';

import { AppScreen } from '@/components/ui/AppScreen';

import { AppHeader } from '@/components/ui/AppHeader';

import { AppToast } from '@/components/ui/AppToast';

import { InsetGroup, ListRow } from '@/components/ui/ListRow';

import { openExternal } from '@/services/openExternal';

import { KeyboardAwareScrollView } from '@/components/ui/KeyboardAwareScrollView';

import {
  OFFICIAL_PORTAL,
  OFFICIAL_WHATSAPP_LABEL,
  OFFICIAL_WHATSAPP_URL,
  OFFICIAL_PHONE_URL,
} from '@/features/city/OfficialChannel';

import { spacing } from '@/theme';



interface ChannelItem {
  id: string;
  title: string;
  subtitle: string;
  url: string;
}

const OFFICIAL_CHANNELS: ChannelItem[] = [
  {
    id: 'phone',
    title: 'Ligar para o 1746',
    subtitle: '24 horas',
    url: OFFICIAL_PHONE_URL,
  },
  {
    id: 'whatsapp',
    title: 'WhatsApp Oficial da Prefeitura',
    subtitle: OFFICIAL_WHATSAPP_LABEL,
    url: OFFICIAL_WHATSAPP_URL,
  },
  {
    id: 'portal',
    title: 'Portal 1746.rio',
    subtitle: 'Pedidos pela internet',
    url: OFFICIAL_PORTAL,
  },
];

export default function OfficialServicesScreen() {
  const [linkError, setLinkError] = useState<string | null>(null);
  const handleOpenLink = (url: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    void openExternal(url).then((ok) => {
      if (!ok) setLinkError('Não foi possível abrir esse canal. Tente de novo ou escolha outro.');
    });
  };

  return (
    <AppScreen>
      <AppHeader title="Canais do 1746" hideUserAvatar onBack={() => router.back()} />
      <KeyboardAwareScrollView contentContainerStyle={{ padding: spacing.contentPadding, paddingBottom: spacing.xxxl, gap: spacing.lg }}>
        <InsetGroup>
          {OFFICIAL_CHANNELS.map((channel) => (
            <ListRow key={channel.id} title={channel.title} subtitle={channel.subtitle} accessibilityRole="link" onPress={() => handleOpenLink(channel.url)} />
          ))}
        </InsetGroup>
      </KeyboardAwareScrollView>
      <AppToast message={linkError} type="error" onDismiss={() => setLinkError(null)} />
    </AppScreen>
  );
}
