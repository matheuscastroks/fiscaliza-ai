import React from 'react';
import { AppScreen } from './AppScreen';
import { AppHeader } from './AppHeader';

export interface BrandHeroScreenProps {
  title: string;
  /** Ação útil à direita do título; sem ela, um espaço do mesmo tamanho centraliza o título. */
  rightElement?: React.ReactNode;
  /** No perfil a foto já aparece no conteúdo; o menu mostra só o ícone. */
  hideUserAvatar?: boolean;
  children: React.ReactNode;
}

/**
 * Abas (Agir, Salvos, Perfil) com o mesmo topo das telas internas. O topo é sempre o
 * AppHeader, para a faixa azul ter exatamente a mesma altura em todas as telas.
 */
export function BrandHeroScreen({ title, rightElement, hideUserAvatar = false, children }: BrandHeroScreenProps) {
  return (
    <AppScreen>
      <AppHeader title={title} rightElement={rightElement} hideUserAvatar={hideUserAvatar} />
      {children}
    </AppScreen>
  );
}
