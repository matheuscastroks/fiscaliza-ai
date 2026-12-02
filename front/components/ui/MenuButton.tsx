import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/theme/useTheme';
import { layout } from '@/theme/layout';
import { IconButton } from './IconButton';
import { UserAvatar } from './UserAvatar';
import { useMenu } from './SideMenu';

export interface MenuButtonProps {
  /** Sobre o mapa o botão flutua com sombra; nos cabeçalhos fica sobre a superfície. */
  floating?: boolean;
  /** Na tela de perfil o avatar já aparece no conteúdo; evita repeti-lo no botão. */
  hideUserAvatar?: boolean;
}

/**
 * Botão único de abrir o menu lateral, usado no mapa e nos cabeçalhos das abas:
 * o mesmo ícone, tamanho e formato em todas as telas. Com conta, mostra o avatar.
 */
export function MenuButton({ floating = false, hideUserAvatar = false }: MenuButtonProps) {
  const { elevation } = useTheme();
  const user = useAuthStore((state) => state.user);
  const open = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    useMenu.getState().setOpen(true);
  };

  if (user && !hideUserAvatar) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir menu"
        onPress={open}
        style={({ pressed }) => [styles.avatar, floating && elevation.floating, pressed && styles.pressed]}
      >
        <UserAvatar size={layout.touchTarget.minHeight} />
      </Pressable>
    );
  }

  return (
    <IconButton
      icon="menu"
      variant={floating ? 'floating' : 'surface'}
      accessibilityLabel="Abrir menu"
      onPress={open}
    />
  );
}

const styles = StyleSheet.create({
  avatar: { borderRadius: layout.radius.avatar },
  pressed: { opacity: 0.75 },
});
