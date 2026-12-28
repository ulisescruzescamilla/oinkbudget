import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { OinkMark } from '@/components/ui';

/** Minimum time the splash stays on screen, in ms (`Splash` in `design/src/auth.jsx`). */
export const SPLASH_DURATION_MS = 2200;

/** Splash screen shown at app startup. */
export function SplashScreen() {
  return (
    <View style={styles.container}>
      <OinkMark size={84} style={styles.logo} />
      <Text style={styles.title}>OinkBudget</Text>
      <Text style={styles.subtitle}>Tu dinero, bajo control</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#19053c',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 132,
    height: 132,
    borderRadius: 40,
    marginBottom: 14,
    background: 'rgba(255,255,255,.16)',
    border: '1px solid rgba(255,255,255,.28)',
    boxShadow: '0 24px 50px -18px rgba(20,0,60,.55)',
  },
  title: {
    fontSize: 34,
    fontWeight: 800,
    letterSpacing: -.03,
    marginBottom: 14,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: 700,
  },
});

export default SplashScreen;
