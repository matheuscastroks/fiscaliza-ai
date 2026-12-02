import { useThemedStyles } from '@/theme/useTheme';
import { goBack } from '@/utils/navigation';
import { createCityStyles } from '@/features/city/CityUI';
import React from 'react';
import { View, ScrollView } from 'react-native';
import { AppScreen } from '@/components/ui/AppScreen';
import { AppHeader } from '@/components/ui/AppHeader';
import { AppText } from '@/components/ui/AppText';
import { InsetGroup, ListRow } from '@/components/ui/ListRow';
import { router } from 'expo-router';

const answers: { question: string; answer: string }[] = [
  {
    question: 'Como vejo os chamados perto de mim?',
    answer:
      'Em Explorar, abra Filtros, toque em Área e escolha Perto de mim. Toque em Ver chamados e permita o acesso à localização se o celular pedir. Você também pode escolher um bairro em Área.',
  },
  {
    question: 'Como busco no mapa?',
    answer:
      'Toque na lupa na barra inferior para buscar por assunto ou pelo número completo do protocolo. Para ver os chamados de outra região, mova o mapa e toque em Buscar nesta área no topo.',
  },
  {
    question: 'Que chamados aparecem em Explorar?',
    answer:
      'Você encontra chamados do 1746 sobre serviços nas ruas e nos espaços públicos, como conserto de buracos, iluminação e limpeza. Alguns chamados aparecem só na lista, porque o 1746 não publicou um ponto no mapa.',
  },
  {
    question: 'Como peço um serviço, como tapar um buraco?',
    answer:
      'Em Perfil, toque em Solicitar serviço para abrir o WhatsApp oficial do 1746 e fazer seu pedido. Para ligar ou usar o portal, toque em Canais do 1746.',
  },
  {
    question: 'Como acompanho um chamado?',
    answer:
      'No detalhe do chamado, toque em Salvar chamado. Para voltar a ele, abra Salvos. Entre na mesma conta em outro aparelho para acessar seus chamados salvos.',
  },
  {
    question: 'O que significa “encerrado”?',
    answer:
      'A Prefeitura encerrou o chamado, mas o problema pode continuar. Se isso acontecer, abra o WhatsApp do 1746 no detalhe do chamado ou use Solicitar serviço em Perfil.',
  },
  {
    question: 'Por que não achei chamados na minha rua?',
    answer:
      'O app pode receber os dados com atraso. Limpe os filtros e confira a lista. Para consultar um protocolo que não aparece aqui, use Canais do 1746 em Perfil.',
  },
  {
    question: 'Como navego com um leitor de tela?',
    answer:
      'Em Explorar, escolha Ver lista para navegar pelos chamados. O app acompanha o tamanho de texto escolhido no celular.',
  },
];

export default function HelpScreen() {
  const cityStyles = useThemedStyles(createCityStyles);

  return (
    <AppScreen>
      <AppHeader title="Ajuda" onBack={() => goBack()} />
      <ScrollView
        contentContainerStyle={cityStyles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ gap: 20 }}>
          <InsetGroup>
            <ListRow
              icon="book-outline"
              title="Rever a apresentação"
              onPress={() => router.push('/OnboardingScreen')}
            />
          </InsetGroup>
          {answers.map((item) => (
            <View key={item.question} style={{ gap: 6 }}>
              <AppText variant="sectionTitle" accessibilityRole="header">
                {item.question}
              </AppText>
              <AppText>{item.answer}</AppText>
            </View>
          ))}
        </View>
      </ScrollView>
    </AppScreen>
  );
}
