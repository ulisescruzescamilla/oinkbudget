/**
 * HeroBackground — the brand gradient, shade and two soft corner circles shared
 * by the splash and the login hero. Ported from `.splash, .login-hero` in
 * `design/auth.css`.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useTheme } from '@/styles/useTheme';

/** One of the soft white circles bleeding off the corners. */
function Glow({ size, style }: { size: number; style: ViewStyle }) {
  return (
    <View style={[styles.glow, style]}>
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

/** Fills its parent behind the content; the parent clips it (`overflow: hidden`). */
export function HeroBackground() {
  const theme = useTheme();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={theme.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, styles.shade]} />
      <Glow size={420} style={{ top: -130, right: -160 }} />
      <Glow size={360} style={{ bottom: -120, left: -150 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  shade: { backgroundColor: 'rgba(25,5,60,0.16)' },
  glow: { position: 'absolute' },
});

export default HeroBackground;
