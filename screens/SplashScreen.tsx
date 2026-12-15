/**
 * Splash — animated brand screen shown while the app starts. Ported from
 * `Splash` in `design/src/auth.jsx` and the `.splash*` styles in `design/auth.css`.
 */
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StatusBar, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { HeroBackground, OinkMark, Text } from '@/components/ui';

/** How long the splash stays on screen, in ms. */
export const SPLASH_DURATION_MS = 2200;

const BAR_WIDTH = 130;

/** Soft white radial light in a corner of the splash. */
function Glow({ size, style }: { size: number; style: object }) {
  return (
    <Svg width={size} height={size} style={[{ position: 'absolute' }, style]}>
      <Defs>
        <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#fff" stopOpacity={0.2} />
          <Stop offset="1" stopColor="#fff" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#glow)" />
    </Svg>
  );
}

/** Full-screen splash. Animations jump to their end when reduce motion is on. */
export function SplashScreen() {
  const pop = useRef(new Animated.Value(0)).current;
  const title = useRef(new Animated.Value(0)).current;
  const tagline = useRef(new Animated.Value(0)).current;
  const load = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    const animate = (value: Animated.Value, duration: number, delay: number, easing: (n: number) => number) =>
      Animated.timing(value, { toValue: 1, duration, delay, easing, useNativeDriver: true });

    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        [pop, title, tagline, load].forEach((value) => value.setValue(1));
        return;
      }
      Animated.parallel([
        animate(pop, 700, 0, Easing.bezier(0.2, 1.4, 0.4, 1)),
        animate(title, 500, 250, Easing.out(Easing.ease)),
        animate(tagline, 500, 400, Easing.out(Easing.ease)),
        animate(load, 2100, 0, Easing.bezier(0.4, 0, 0.2, 1)),
      ]).start();
    });
    return () => {
      cancelled = true;
    };
  }, [pop, title, tagline, load]);

  const rise = (value: Animated.Value) => ({
    opacity: value,
    transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
  });

  return (
    <View style={StyleSheet.absoluteFill} className="overflow-hidden" accessibilityLabel="Cargando OinkBudget">
      <StatusBar barStyle="light-content" />
      <HeroBackground />
      <Glow size={420} style={{ top: -130, right: -160 }} />
      <Glow size={360} style={{ bottom: -120, left: -150 }} />

      <View className="flex-1 items-center justify-center gap-2.5">
        <Animated.View
          className="mb-3.5 h-[132px] w-[132px] items-center justify-center rounded-[40px] border border-white/30 bg-white/15"
          style={{
            opacity: pop,
            transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
          }}
        >
          <OinkMark size={84} />
        </Animated.View>
        <Animated.View style={rise(title)}>
          <Text className="font-display text-[34px] tracking-tight text-white">OinkBudget</Text>
        </Animated.View>
        <Animated.View style={rise(tagline)}>
          <Text className="font-strong text-[15px] text-white">Tu dinero, bajo control</Text>
        </Animated.View>
      </View>

      <View className="mb-16 h-[5px] self-center overflow-hidden rounded-pill bg-white/30" style={{ width: BAR_WIDTH }}>
        <Animated.View
          className="h-full w-full rounded-pill bg-white"
          style={{ transform: [{ translateX: load.interpolate({ inputRange: [0, 1], outputRange: [-BAR_WIDTH, 0] }) }] }}
        />
      </View>
    </View>
  );
}

export default SplashScreen;
