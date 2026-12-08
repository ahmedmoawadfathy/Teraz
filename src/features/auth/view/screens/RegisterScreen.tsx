import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { AppTextInput } from '@/components/ui/AppTextInput';
import type { RootStackScreenProps } from '@/app/navigation/types';
import { useRegisterViewModel } from '@/features/auth/viewmodel/useRegisterViewModel';

export default function RegisterScreen({ navigation }: RootStackScreenProps<'Register'>) {
  const form = useRegisterViewModel();

  async function handleRegister() {
    if (await form.submit()) navigation.popTo('Login', { email: form.email.trim(), justRegistered: true });
  }

  return (
    <KeyboardAvoidingView className="flex-1 bg-cream" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="gap-5 px-6 pb-12 pt-2" keyboardShouldPersistTaps="handled">
        <View className="gap-2">
          <Text className="text-xs font-bold uppercase tracking-widest text-gold">Join Teraz</Text>
          <Text className="font-display text-4xl text-ink">Create your account</Text>
          <Text className="leading-6 text-muted">Save favourites, get styling picks and track every order.</Text>
        </View>

        <View className="gap-4 rounded-[28px] bg-surface p-5 shadow-sm">
          <AppTextInput
            label="Full name"
            testID="register-name"
            icon="person-outline"
            value={form.fullName}
            onChangeText={form.setFullName}
            onBlur={() => form.blur('fullName')}
            placeholder="Your name"
            error={form.errors.fullName}
          />
          <AppTextInput
            label="Email"
            testID="register-email"
            icon="mail-outline"
            value={form.email}
            onChangeText={form.setEmail}
            onBlur={() => form.blur('email')}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            error={form.errors.email}
          />
          <AppTextInput
            label="Password"
            testID="register-password"
            icon="lock-closed-outline"
            value={form.password}
            onChangeText={form.setPassword}
            onBlur={() => form.blur('password')}
            placeholder="8+ characters, letters and numbers"
            secureTextEntry
            error={form.errors.password}
          />
          <AppTextInput
            label="Confirm password"
            testID="register-confirm"
            icon="shield-checkmark-outline"
            value={form.confirmPassword}
            onChangeText={form.setConfirmPassword}
            onBlur={() => form.blur('confirmPassword')}
            placeholder="Type it again"
            secureTextEntry
            error={form.errors.confirmPassword}
          />
        </View>

        {form.formError ? <Text accessibilityRole="alert" className="text-danger">{form.formError}</Text> : null}
        <AppButton
          label={form.submitting ? 'Creating account…' : 'Create account'}
          onPress={handleRegister}
          testID="register-submit"
          icon="arrow-forward"
          disabled={form.submitting}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
