/**
 * Fiscaliza aí — Regras de Layout e Superfície (V2)
 */

export const layout = {
  radius: {
    // Formato pill: controles, campos de uma linha, chips, barras, botões flutuantes,
    // avatares e indicadores têm cantos totalmente arredondados (sem squircle).
    xs: 9999,
    sm: 9999,
    control: 9999,
    compact: 9999,
    avatar: 9999,
    button: 9999,
    pill: 9999,
    // Blocos de várias linhas (cartões, painéis, texto longo) não cabem num pill sem
    // cortar conteúdo nas pontas: usam o maior raio contínuo que preserva a leitura.
    card: 24,
    panel: 24,
    sheet: 28,
  },
  borderWidth: {
    hairline: 1,
    focus: 2,
  },
  /** Tamanhos de ícone permitidos; não use números soltos em `size`. */
  iconSize: {
    sm: 16,
    md: 20,
    lg: 24,
  },
  /** Barra de abas flutuante: altura total e distância da borda inferior segura. */
  tabBar: {
    itemHeight: 48,
    padding: 6,
    bottomGap: 14,
  },
  touchTarget: {
    minHeight: 48,
    minWidth: 48,
  },
} as const;

export type Layout = typeof layout;
