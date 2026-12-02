/**
 * Elevação e iluminação direcional (luz de cima para baixo) via `boxShadow` nativo.
 * Cada nível soma duas sombras: uma escura, curta e próxima (contato com a superfície)
 * e outra maior e mais suave (distância), além do brilho no topo de quem recebe a luz.
 * Níveis: `none`, `recessed` (campos/trilhos côncavos), `subtle` (cards base),
 * `raised` (cards/controles destacados) e `floating` (sheets, tab bar, botões sobre mapa).
 */
export type ElevationLevel = 'none' | 'recessed' | 'subtle' | 'raised' | 'floating';

export function createElevationTokens(isDark: boolean) {
  if (isDark) {
    return {
      none: { boxShadow: 'none' },
      recessed: {
        boxShadow:
          'inset 0 2px 4px rgba(0, 0, 0, 0.45), inset 0 -1px 0 rgba(255, 255, 255, 0.05)',
      },
      subtle: {
        boxShadow:
          'inset 0 1px 0 rgba(255, 255, 255, 0.07), 0 1px 2px rgba(0, 0, 0, 0.45), 0 4px 6px rgba(0, 0, 0, 0.25)',
      },
      raised: {
        boxShadow:
          'inset 0 1px 0 rgba(255, 255, 255, 0.10), 0 2px 3px rgba(0, 0, 0, 0.55), 0 8px 10px rgba(0, 0, 0, 0.32)',
      },
      floating: {
        boxShadow:
          'inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 4px 4px rgba(0, 0, 0, 0.60), 0 12px 12px rgba(0, 0, 0, 0.40)',
      },
    } as const;
  }

  return {
    none: { boxShadow: 'none' },
    recessed: {
      boxShadow:
        'inset 0 2px 4px rgba(25, 45, 53, 0.08), inset 0 -1px 0 rgba(255, 255, 255, 0.85)',
    },
    subtle: {
      boxShadow:
        'inset 0 1px 0 rgba(255, 255, 255, 0.90), 0 1px 2px rgba(25, 45, 53, 0.12), 0 4px 6px rgba(25, 45, 53, 0.06)',
    },
    raised: {
      boxShadow:
        'inset 0 1px 0 rgba(255, 255, 255, 0.95), 0 2px 3px rgba(25, 45, 53, 0.16), 0 8px 10px rgba(25, 45, 53, 0.08)',
    },
    floating: {
      boxShadow:
        'inset 0 1px 0 rgba(255, 255, 255, 0.95), 0 4px 4px rgba(25, 45, 53, 0.20), 0 12px 12px rgba(25, 45, 53, 0.10)',
    },
  } as const;
}

export const lightElevation = createElevationTokens(false);
export const darkElevation = createElevationTokens(true);

export type ElevationTokens = {
  readonly [Key in ElevationLevel]: { readonly boxShadow: string };
};

export const elevation: ElevationTokens = lightElevation;
export type Elevation = ElevationLevel;
