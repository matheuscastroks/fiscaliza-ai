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
      'Na aba Explorar, toque no nome do lugar no topo. Escolha "Minha localização", um bairro ou um lugar que você salvou. Você não precisa de conta.',
  },
  {
    question: 'Como escolho o bairro que abre primeiro?',
    answer:
      'Em Preferências, escolha o seu bairro. Na aba Explorar você pode ver outros bairros sem mudar essa escolha.',
  },
  {
    question: 'Que chamados aparecem no Explorar?',
    answer:
      'Os de zeladoria da rua: buracos, calçadas, iluminação, limpeza, drenagem, árvores, praças e sinalização. Atendimentos individuais, como Cadastro Único ou IPTU, ficam de fora. Um chamado salvo ou buscado em Agir > "Buscar protocolo", pelo número completo, aparece mesmo assim. A lista mostra também os chamados sem ponto no mapa.',
  },
  {
    question: 'Como peço um serviço, como tapar um buraco?',
    answer:
      'Na aba Agir, toque em “Pedir um serviço no 1746” e escolha o canal oficial: telefone 1746, WhatsApp ou portal. O pedido é feito lá, não no Fiscaliza aí. Salvar um chamado aqui não envia nada à Prefeitura.',
  },
  {
    question: 'Como acompanho um chamado?',
    answer:
      'Toque em Salvar no chamado para encontrá-lo em Salvos. Com a mesma conta, você pode ver seus salvos em outros aparelhos. Arraste a tela para baixo para atualizar. Sem internet, você continua vendo o que já salvou.',
  },
  {
    question: 'O que quer dizer "encerrado"?',
    answer:
      'É a situação que a Prefeitura informou. Encerrado não garante que o problema foi resolvido. Se continuar, confira o protocolo ou faça um novo pedido pela aba Agir.',
  },
  {
    question: 'Por que não achei chamados na minha rua?',
    answer:
      'Os dados são atualizados de tempos em tempos e nem todo chamado tem local no mapa. Não achar aqui não quer dizer que não exista. Veja também a lista e os canais oficiais.',
  },
  {
    question: 'O app funciona com leitor de tela e letra grande?',
    answer:
      'O app acompanha o tamanho de texto do celular. Se você usa um leitor de tela, escolha Ver lista em Explorar para navegar pelos chamados e serviços.',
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
              subtitle="Entenda o 1746 e como usar o app"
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
