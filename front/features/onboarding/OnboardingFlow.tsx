import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View, useWindowDimensions, type ScrollView } from 'react-native';
type ScrollHandle = React.ComponentRef<typeof ScrollView>;
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { AppScreen } from '@/components/ui/AppScreen';
import { AppText } from '@/components/ui/AppText';
import { AppButton } from '@/components/ui/AppButton';
import { AppBrandGlyph } from '@/components/ui/AppBrandGlyph';
import { KeyboardAwareScrollView } from '@/components/ui/KeyboardAwareScrollView';
import { useDeviceLocation } from '@/features/location/useDeviceLocation';
import { useMapAreaStore } from '@/stores/mapAreaStore';
import { layout, useTheme } from '@/theme';
import { motion } from '@/theme/motion';
import { styles } from './onboardingStyles';
import { PurposeStep } from './PurposeStep';
import { HowItWorksStep } from './HowItWorksStep';
import { StartAreaStep, type StartArea } from './StartAreaStep';

/**
 * Apresentação inicial: para que serve, como funciona e onde olhar primeiro.
 * Ao rever pela Ajuda (`replay`), mostra só as duas primeiras telas e não mexe no mapa.
 */
export function OnboardingFlow({
  onFinish,
  replay = false,
}: {
  onFinish: () => Promise<unknown> | void;
  replay?: boolean;
}) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const scroll = useRef<ScrollHandle>(null);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [area, setArea] = useState<StartArea>('nearby');
  const [neighborhood, setNeighborhood] = useState('');
  const [areaError, setAreaError] = useState<string | null>(null);
  const location = useDeviceLocation();
  const fade = useRef(new Animated.Value(1)).current;
  const total = replay ? 2 : 3;
  const last = step === total - 1;

  useEffect(() => {
    if (reduced) { fade.setValue(1); return; }
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: motion.panelDuration, useNativeDriver: true }).start();
  }, [step, reduced, fade]);

  const finish = async () => {
    if (busy) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setBusy(true);
    try {
      await onFinish();
    } finally {
      setBusy(false);
    }
  };

  const goTo = (target: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStep(Math.max(0, Math.min(total - 1, target)));
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  /** Aplica a área escolhida ao Explorar; só vale para esta abertura do app. */
  const applyArea = async () => {
    setAreaError(null);
    if (area === 'neighborhood') {
      if (!neighborhood) {
        setAreaError('Escolha um bairro na lista ou selecione outra opção.');
        return false;
      }
      useMapAreaStore.getState().selectNeighborhood(neighborhood);
      return true;
    }
    if (area === 'nearby') {
      const point = await location.captureLocation(true);
      if (!point) {
        setAreaError('Não foi possível usar sua localização. Escolha um bairro ou veja a cidade toda.');
        return false;
      }
    }
    return true;
  };

  const next = async () => {
    if (!last) {
      goTo(step + 1);
      return;
    }
    if (!replay && !(await applyArea())) return;
    await finish();
  };

  const primaryTitle = !last ? 'Continuar' : replay ? 'Voltar ao app' : 'Ver chamados';
  const working = busy || location.busy;

  return (
    <AppScreen edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.root}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <AppBrandGlyph size={32} active />
            <View style={styles.brandTextCol}>
              <AppText variant="sectionTitle" style={styles.brandTitle}>
                Fiscaliza{' '}
                <AppText variant="sectionTitle" style={[styles.brandTitle, { color: colors.onSurfaceBrand }]}>aí</AppText>
              </AppText>
            </View>
          </View>
          <AppButton
            title={replay ? 'Fechar' : 'Pular'}
            variant="quiet"
            accessibilityLabel={replay ? 'Fechar apresentação' : 'Pular apresentação'}
            disabled={working}
            onPress={() => void finish()}
          />
        </View>

        <KeyboardAwareScrollView ref={scroll} bottomOffset={layout.touchTarget.minHeight * 4} contentContainerStyle={styles.stepScroll}>
          <Animated.View style={[styles.stepFrame, { opacity: fade }]}>
            {step === 0 ? <PurposeStep height={height} /> : null}
            {step === 1 ? <HowItWorksStep /> : null}
            {step === 2 ? (
              <StartAreaStep
                choice={area}
                onChoice={(value) => { setArea(value); setAreaError(null); }}
                neighborhood={neighborhood}
                onNeighborhood={(name) => { setNeighborhood(name); setAreaError(null); }}
                error={areaError && (location.error ?? areaError)}
              />
            ) : null}
          </Animated.View>
        </KeyboardAwareScrollView>

        <View style={styles.footer}>
          <View style={styles.progressRow} accessible accessibilityLabel={`Etapa ${step + 1} de ${total}`} accessibilityLiveRegion="polite">
            {Array.from({ length: total }, (_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  index === step && styles.dotActive,
                  { backgroundColor: index === step ? colors.primary : colors.divider },
                ]}
              />
            ))}
            <AppText variant="caption" color="muted" style={styles.progressText}>
              Etapa {step + 1} de {total}
            </AppText>
          </View>
          <View style={styles.actionRow}>
            {step > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Etapa anterior"
                disabled={working}
                onPress={() => goTo(step - 1)}
                style={({ pressed }) => [
                  styles.backCircle,
                  { backgroundColor: colors.surface, opacity: working ? 0.5 : pressed ? 0.75 : 1 },
                ]}
              >
                <Ionicons name="arrow-back" size={layout.iconSize.md} color={colors.ink} />
              </Pressable>
            )}
            <View style={styles.primaryBtnWrapper}>
              <AppButton title={primaryTitle} loading={working} onPress={() => void next()} />
            </View>
          </View>
        </View>
      </View>
    </AppScreen>
  );
}
