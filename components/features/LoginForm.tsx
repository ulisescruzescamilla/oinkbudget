/**
 * LoginForm — email + password form. Ported from the `Login` form in
 * `design/src/auth.jsx` and the styles in `design/auth.css`.
 */
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { Button, cn, Icon, Input, Text } from '@/components/ui';
import type { LoginPayload } from '@/types/AuthType';
import { AppError, FieldErrors, getFieldError } from '@/utils/errorHandler';
import { useTheme } from '@/styles/useTheme';

export interface LoginFormProps {
  onSubmit: (payload: LoginPayload, keepSession: boolean) => void;
  /** Whether a login request is in flight. */
  loading: boolean;
  /** The last failed login, if any. */
  error: AppError | null;
  /** Per-field errors from a 422 response. */
  fieldErrors?: FieldErrors;
  /** Called when the user edits a field, to drop the previous server errors. */
  onEdit: () => void;
}

/** Message shown above the button; field errors are rendered under their field instead. */
function formErrorMessage(error: AppError | null): string | null {
  if (!error || error.fieldErrors) return null;
  if (error.status === 401) return 'Correo o contraseña incorrectos';
  if (error.status === 422) return error.message;
  return 'No se pudo conectar con el servidor';
}

/** Error line under a field. */
function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Text accessibilityRole="alert" className="font-strong text-[12.5px]">
      <Text className="font-display text-[12.5px] text-expense">! </Text>
      {message}
    </Text>
  );
}

/** Validated login form. */
export function LoginForm({ onSubmit, loading, error, fieldErrors, onEdit }: LoginFormProps) {
  const t = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [keep, setKeep] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const emailError = errors.email ?? getFieldError(fieldErrors, 'email');
  const passwordError = errors.password ?? getFieldError(fieldErrors, 'password');
  const formError = formErrorMessage(error);

  const submit = () => {
    if (loading) return;
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Escribe un correo válido';
    if (password.length < 6) next.password = 'Mínimo 6 caracteres';
    setErrors(next);
    onEdit();
    if (next.email || next.password) return;
    onSubmit({ email: email.trim(), password }, keep);
  };

  return (
    <View className="gap-4">
      <View className="gap-[7px]">
        <Text className="font-strong text-[12.5px] text-muted">Correo</Text>
        <Input
          accessibilityLabel="Correo"
          className={cn(emailError && 'border-expense')}
          placeholder="tu@correo.com"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            onEdit();
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <FieldError message={emailError} />
      </View>

      <View className="gap-[7px]">
        <Text className="font-strong text-[12.5px] text-muted">Contraseña</Text>
        <View className="justify-center">
          <Input
            ref={passwordRef}
            accessibilityLabel="Contraseña"
            className={cn('pr-[52px]', passwordError && 'border-expense')}
            placeholder="••••••••"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              onEdit();
            }}
            secureTextEntry={!show}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
          <Pressable
            onPress={() => setShow((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute right-1 h-10 w-10 items-center justify-center"
          >
            <Icon name={show ? 'eyeoff' : 'eye'} size={19} color={t.muted} />
          </Pressable>
        </View>
        <FieldError message={passwordError} />
      </View>

      <Pressable
        onPress={() => setKeep((value) => !value)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: keep }}
        accessibilityLabel="Mantener sesión iniciada"
        className="flex-row items-center gap-2.5"
      >
        <View
          className={cn(
            'h-5 w-5 items-center justify-center rounded-[5px] border-2',
            keep ? 'border-primary bg-primary' : 'border-border-2'
          )}
        >
          {keep ? <Icon name="check" size={14} strokeWidth={3.2} color={t.onPrimary} /> : null}
        </View>
        <Text className="font-strong text-sm text-text">Mantener sesión iniciada</Text>
      </Pressable>

      {formError ? (
        <View accessibilityRole="alert" className="rounded-chip bg-expense-soft px-3.5 py-[11px]">
          <Text className="text-center font-strong text-[13px] text-expense">{formError}</Text>
        </View>
      ) : null}

      <Button block size="lg" onPress={submit} accessibilityState={{ busy: loading }}>
        {loading ? (
          <View className="flex-row items-center gap-2">
            <ActivityIndicator size="small" color="#fff" />
            <Text className="font-strong text-base text-white">Entrando…</Text>
          </View>
        ) : (
          'Iniciar sesión'
        )}
      </Button>
    </View>
  );
}

export default LoginForm;
