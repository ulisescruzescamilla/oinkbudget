import '@/global.css';

import {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack, ThemeProvider } from 'expo-router';
import type * as SQLite from 'expo-sqlite';
import { useDrizzleStudio } from 'expo-drizzle-studio-plugin';
import { useEffect, useState } from 'react';
import { StatusBar } from 'react-native';
import NativeSplash from 'react-native-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';
import { getDBConnection, initDatabase } from '@/database';
import { initNetworkStatus } from '@/utils/networkStatus';
import { initAutoSync } from '@/services/syncService';
import { getNavTheme } from '@/navigation/theme';
import { ConfirmHost } from '@/components/ui';
import { SuccessHost } from '@/components/features';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { SPLASH_DURATION_MS, SplashScreen as BrandSplash } from '@/screens/SplashScreen';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

/**
 * Root layout: loads fonts, opens the shared SQLite connection and runs
 * migrations, and wires the global providers (gesture handler, bottom
 * sheets, safe area, navigation theme).
 */
export default function RootLayout() {
  const [loaded, error] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const [db, setDb] = useState<SQLite.SQLiteDatabase | null>(null);

  const [dbError, setDbError] = useState<unknown>(null);
  const startupError = error ?? dbError;

  useEffect(() => {
    if (!startupError) return;
    // Uncover the error boundary, which the native launch screen would hide.
    NativeSplash?.hide();
    throw startupError;
  }, [startupError]);

  useEffect(() => {
    (async () => {
      await initDatabase();
      setDb(await getDBConnection());
    })().catch(setDbError);
  }, []);

  if (!loaded || !db) return null;

  return (
    <AuthProvider>
      <RootLayoutNav db={db} />
    </AuthProvider>
  );
}

function RootLayoutNav({ db }: { db: SQLite.SQLiteDatabase }) {
  const { colorScheme } = useColorScheme();
  useDrizzleStudio(db);
  const { status } = useAuth();
  const signedIn = status === 'signedIn';
  const [splashElapsed, setSplashElapsed] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setSplashElapsed(true), SPLASH_DURATION_MS);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    const stopNetworkStatus = initNetworkStatus();
    const stopAutoSync = initAutoSync();
    return () => {
      stopNetworkStatus();
      stopAutoSync();
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider value={getNavTheme(colorScheme)}>
          <StatusBar
            barStyle={colorScheme === 'dark' ? 'light-content' : 'dark-content'}
          />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={signedIn}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="categories" />
              <Stack.Screen name="plan-wizard" />
              <Stack.Screen name="recurrent-budgets" />
              <Stack.Screen name="periods" />
            </Stack.Protected>
            <Stack.Protected guard={!signedIn}>
              <Stack.Screen name="login" />
            </Stack.Protected>
          </Stack>
          <ConfirmHost />
          <SuccessHost />
          {/* Covers the navigator until the splash has played and the session is known. */}
          {!splashElapsed || status === 'loading' ? <BrandSplash /> : null}
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
