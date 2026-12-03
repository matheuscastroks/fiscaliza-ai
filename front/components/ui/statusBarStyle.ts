import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';

type Style = 'light' | 'dark';

// Cor dos ícones da barra de status por tela focada. Ao trocar de tela, o foco
// da nova pode chegar antes da saída da anterior; com uma pilha, a ordem não
// importa: vale sempre a tela focada mais recente, e sem nenhuma, o padrão do tema.
const entries: { id: number; style: Style }[] = [];
let fallback: Style = 'dark';
let nextId = 0;

function apply() {
  setStatusBarStyle(entries.at(-1)?.style ?? fallback);
}

/** Padrão do tema (fundo claro: ícones escuros; fundo escuro: ícones claros). */
export function setDefaultStatusBarStyle(style: Style) {
  fallback = style;
  apply();
}

export function pushStatusBarStyle(style: Style): () => void {
  const id = nextId++;
  entries.push({ id, style });
  apply();
  return () => {
    const index = entries.findIndex((entry) => entry.id === id);
    if (index >= 0) entries.splice(index, 1);
    apply();
  };
}

/** Define a cor dos ícones enquanto a tela estiver focada; `null` deixa o padrão. */
export function useStatusBarStyle(style: Style | null) {
  useFocusEffect(
    useCallback(() => (style ? pushStatusBarStyle(style) : undefined), [style]),
  );
}
