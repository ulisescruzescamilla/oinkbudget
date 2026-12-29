/**
 * Login — hero with the brandmark and an overlapping form card. Ported from
 * `Login` in `design/src/auth.jsx`.
 */
import { KeyboardAvoidingView, Platform, ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LoginForm } from '@/components/features';
import { Card, Heading, HeroBackground, OinkMark, Text } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';

/** The signed-out screen. A successful login swaps the route tree on its own. */
export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login, loading, error, fieldErrors, clearErrors } = useAuth();

  return (
    <KeyboardAvoidingView className="flex-1 bg-surface" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
      >
        <View className="overflow-hidden rounded-b-[38px] pb-[76px]" style={{ paddingTop: insets.top }}>
          <HeroBackground />
          <View className="items-center gap-1.5 px-[18px] pt-7">
            <View className="mb-3 h-[72px] w-[72px] items-center justify-center rounded-[23px] border border-white/[0.28] bg-white/[0.16]">
              <OinkMark size={38} />
            </View>
            <Heading className="text-center text-[25px] tracking-tight text-white">Bienvenido de vuelta</Heading>
            <Text className="text-center font-strong text-sm text-white">Entra para ver tu resumen</Text>
          </View>
        </View>

        <Card className="-mt-[46px] mx-[18px]">
          <LoginForm onSubmit={login} loading={loading} error={error} fieldErrors={fieldErrors} onEdit={clearErrors} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export default LoginScreen;
