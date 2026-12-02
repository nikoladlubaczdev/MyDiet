import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { getAuthErrorMessage, registerWithEmail, signInWithEmail } from '../services/authService';

type Mode = 'signIn' | 'register';

export default function LoginScreen() {
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = mode === 'register';

  const handleSubmit = async () => {
    setError(null);
    setIsSubmitting(true);

    try {
      const trimmedEmail = email.trim();
      if (isRegister) {
        await registerWithEmail(trimmedEmail, password);
      } else {
        await signInWithEmail(trimmedEmail, password);
      }
    } catch (submitError) {
      setError(getAuthErrorMessage(submitError));
      setIsSubmitting(false);
    }
  };

  const toggleMode = () => {
    setMode(isRegister ? 'signIn' : 'register');
    setError(null);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 justify-center bg-amber-50 px-6">
      <Text className="mb-2 text-center text-3xl font-bold text-[#973112]">Moja dietka</Text>
      <Text className="mb-8 text-center text-base text-slate-500">
        {isRegister ? 'Załóż konto' : 'Zaloguj się, aby kontynuować'}
      </Text>

      <View className="gap-3">
        <TextInput
          className="rounded-xl border border-amber-200 bg-white px-4 py-3 text-base"
          placeholder="E-mail"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          className="rounded-xl border border-amber-200 bg-white px-4 py-3 text-base"
          placeholder="Hasło"
          secureTextEntry
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          textContentType={isRegister ? 'newPassword' : 'password'}
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={handleSubmit}
        />

        {error ? <Text className="text-center text-sm text-red-600">{error}</Text> : null}

        <Pressable
          className={`items-center rounded-xl bg-[#973112] py-3 ${isSubmitting ? 'opacity-60' : ''}`}
          disabled={isSubmitting || !email.trim() || !password}
          onPress={handleSubmit}>
          <Text className="text-base font-semibold text-white">
            {isRegister ? 'Zarejestruj się' : 'Zaloguj się'}
          </Text>
        </Pressable>

        <Pressable className="items-center py-2" onPress={toggleMode}>
          <Text className="text-sm text-slate-600">
            {isRegister ? 'Masz już konto? Zaloguj się' : 'Nie masz konta? Zarejestruj się'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
