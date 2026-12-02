export interface OnboardingSlide {
  id: string;
  title: string;
  description: string;
  image: number;
}

export const slides: OnboardingSlide[] = [
  {
    id: 'territory',
    title: 'Encontre chamados no mapa',
    description: 'Veja pedidos de iluminação, limpeza e outros serviços nas ruas e nos espaços públicos do Rio.',
    image: require('@/assets/images/onboarding-territory.webp'),
  },
  {
    id: 'central-1746',
    title: 'O que é o 1746?',
    description: 'O 1746 é a central de atendimento da Prefeitura do Rio. Em Perfil, toque em Solicitar serviço para abrir o WhatsApp oficial.',
    image: require('@/assets/images/auth-backdrop.jpg'),
  },
  {
    id: 'save',
    title: 'Acompanhe um chamado',
    description: 'Salve um chamado para voltar a ele em Salvos. Com uma conta, você também pode receber avisos no celular.',
    image: require('@/assets/images/onboarding-follow.webp'),
  },
];
