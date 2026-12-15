/**
 * HeroBackground — the full-bleed brand gradient behind the splash and the
 * login hero. Ported from `.splash, .login-hero` in `design/auth.css`.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/styles/useTheme';

/** Fills its parent with the hero gradient, slightly darkened for white text. */
export function HeroBackground() {
  const t = useTheme();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={t.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(25,5,60,0.16)' }]} />
    </View>
  );
}

export default HeroBackground;
