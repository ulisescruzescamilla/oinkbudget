/**
 * SplashScreen — animated startup screen, ported from `Splash` in
 * `design/src/auth.jsx` and `design/auth.css`.
 *
 * Its background (gradient and circles) is the same as the native launch
 * screen (`launch_screen.xml` on Android, `SplashScreen.storyboard` on iOS), so
 * hiding the native one on first layout is seamless.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, type ReactNode } from 'react';
import { StatusBar, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import NativeSplash from 'react-native-splash-screen';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { OinkMark } from '@/components/ui';
import { useTheme } from '@/styles/useTheme';

/** Minimum time the splash stays on screen, in ms (`Splash` in `design/src/auth.jsx`). */
export const SPLASH_DURATION_MS = 2200;

/** Width of the loading bar, in px. */
const BAR_WIDTH = 130;

/** One of the soft white circles bleeding off the corners. */
function Glow({ size, style }: { size: number; style: ViewStyle }) {
  return (
    <View pointerEvents="none" style={[styles.glow, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#fff" stopOpacity={0.2} />
            <Stop offset="0.99" stopColor="#fff" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#glow)" />
      </Svg>
    </View>
  );
}

/** Progress from 0 to 1, started on mount. Starts finished when motion is reduced. */
function useEntrance(duration: number, delay: number, easing: (value: number) => number) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) progress.value = withDelay(delay, withTiming(1, { duration, easing }));
  }, [reduced, progress, duration, delay, easing]);
  return progress;
}

const POP_EASING = Easing.bezierFn(0.2, 1.4, 0.4, 1);
const RISE_EASING = Easing.bezierFn(0.2, 0.7, 0.2, 1);
const LOAD_EASING = Easing.bezierFn(0.4, 0, 0.2, 1);

/** Fades its children in while they rise into place. */
function Rise({ delay, children }: { delay: number; children: ReactNode }) {
  const progress = useEntrance(500, delay, RISE_EASING);
  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: 6 * (1 - progress.value) }],
  }));
  return <Animated.View style={animated}>{children}</Animated.View>;
}

/** Splash screen shown at app startup, covering the whole window. */
export function SplashScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const pop = useEntrance(700, 0, POP_EASING);
  const load = useEntrance(2100, 0, LOAD_EASING);
  const logoStyle = useAnimatedStyle(() => ({
    opacity: Math.min(pop.value, 1),
    transform: [{ scale: 0.6 + 0.4 * pop.value }],
  }));
  const barStyle = useAnimatedStyle(() => ({ width: BAR_WIDTH * load.value }));

  return (
    <View
      style={styles.container}
      onLayout={() => NativeSplash?.hide()}
      accessible
      accessibilityLabel="Cargando OinkBudget"
    >
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={theme.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, styles.shade]} />
      <Glow size={420} style={{ top: -130, right: -160 }} />
      <Glow size={360} style={{ bottom: -120, left: -150 }} />

      <View style={[styles.middle, { paddingTop: insets.top }]}>
        <Animated.View style={[styles.logo, logoStyle]}>
          <OinkMark size={84} />
        </Animated.View>
        <Rise delay={250}>
          <Text style={styles.title}>OinkBudget</Text>
        </Rise>
        <Rise delay={400}>
          <Text style={styles.subtitle}>Tu dinero, bajo control</Text>
        </Rise>
      </View>

      <View style={styles.track}>
        <Animated.View style={[styles.bar, barStyle]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  shade: { backgroundColor: 'rgba(25,5,60,0.16)' },
  glow: { position: 'absolute' },
  middle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  logo: {
    width: 132,
    height: 132,
    borderRadius: 40,
    marginBottom: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    boxShadow: '0 24px 50px -18px rgba(20,0,60,0.55)',
  },
  title: {
    color: '#fff',
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 34,
    letterSpacing: -1,
  },
  subtitle: {
    color: '#fff',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
  },
  track: {
    alignSelf: 'center',
    width: BAR_WIDTH,
    height: 5,
    marginBottom: 64,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  bar: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#fff',
  },
});

export default SplashScreen;
