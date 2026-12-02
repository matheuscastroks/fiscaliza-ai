import { openExternal } from '@/services/openExternal';
import { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { spacing, useTheme } from '@/theme';
import { layout } from '@/theme/layout';

export const OFFICIAL_PROTOCOL_LOOKUP = 'https://www.1746.rio/hc/pt-br/p/solicitacoes';
export const OFFICIAL_PORTAL = 'https://www.1746.rio/hc/pt-br';
export const OFFICIAL_SIGNIN_URL = 'https://www.1746.rio/hc/pt-br/signin';
export const OFFICIAL_REQUESTS_URL = 'https://www.1746.rio/hc/pt-br/requests';
/** WhatsApp oficial do 1746: número único para o link e o rótulo. */
export const OFFICIAL_WHATSAPP_NUMBER = '552134601746';
export const OFFICIAL_WHATSAPP_LABEL = '(21) 3460-1746';
export const OFFICIAL_WHATSAPP_URL = `https://wa.me/${OFFICIAL_WHATSAPP_NUMBER}`;
export const OFFICIAL_PHONE_URL = 'tel:1746';

export function OfficialChannel({
  url = OFFICIAL_PORTAL,
  title = 'Acessar atendimento oficial',
  variant = 'secondary',
  icon,
}: {
  url?: string;
  title?: string;
  variant?: 'primary' | 'secondary' | 'quiet';
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <View style={{ gap: spacing.xs }}>
      <AppButton
        title={title}
        variant={variant}
        loading={busy}
        icon={
          icon ? (
            <Ionicons
              name={icon}
              size={layout.iconSize.md}
              color={variant === 'primary' ? colors.onAccent : colors.ink}
            />
          ) : undefined
        }
        onPress={() => {
          setFailed(false);
          setBusy(true);
          void openExternal(url).then((ok) => {
            setFailed(!ok);
            setBusy(false);
          });
        }}
      />
      {failed && (
        <>
          <AppText color="risk" accessibilityRole="alert">
            Não conseguimos abrir o atendimento. Tente de novo ou copie o
            endereço abaixo.
          </AppText>
          <AppText selectable variant="caption">
            {url}
          </AppText>
        </>
      )}
    </View>
  );
}
