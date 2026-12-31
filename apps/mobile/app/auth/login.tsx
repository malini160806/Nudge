import { useState } from 'react';
import { View, Text, TextInput, KeyboardAvoidingView, Platform, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { MessageCircle } from 'lucide-react-native';
import { authApi } from '../../src/api/auth';
import { useAuthStore } from '../../src/store/authStore';
import { Button } from '../../src/components/ui/Button';

// @react-native-google-signin/google-signin is a custom native module — not part
// of Expo Go's bundled set. Just importing it evaluates a `TurboModuleRegistry
// .getEnforcing(...)` call that throws immediately when the native module isn't
// linked, so it must stay behind a lazy require(), never a static import. Guarded
// with try/catch rather than an environment-flag check: expo-constants'
// executionEnvironment can itself be unpopulated this early in module load, so
// trusting it can go wrong in exactly the way catching the real failure can't.
let Google: typeof import('@react-native-google-signin/google-signin') | null = null;
try {
  Google = require('@react-native-google-signin/google-signin');
} catch {
  Google = null;
}

// Only the Web client ID goes here: Play Services resolves which Android
// OAuth client to use internally from the app's package name + signing
// certificate (registered in Google Cloud Console), and returns an ID token
// whose audience is this web client — exactly what the backend verifies
// against. Configure is synchronous and safe to call at module scope.
Google?.GoogleSignin.configure({ webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID });

export default function LoginScreen() {
  const setUser = useAuthStore((s) => s.setUser);
  const timezone = useAuthStore((s) => s.timezone);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function handleGoogleSignIn() {
    if (!Google) {
      Alert.alert('Not available in Expo Go', 'Google Sign-In needs a development build — Expo Go can\'t load this native module. Use `npx expo run:android` or an EAS dev-client build.');
      return;
    }
    setGoogleLoading(true);
    try {
      await Google.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await Google.GoogleSignin.signIn();
      if (response.type === 'cancelled') {
        return; // user backed out of the account picker — not an error
      }

      const idToken = response.data.idToken;
      if (!idToken) {
        Alert.alert('Sign-in failed', 'Google did not return an identity token. Please try again.');
        return;
      }

      const user = await authApi.loginWithGoogle(idToken, timezone);
      setUser(user);
      router.replace('/(tabs)/dashboard');
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === Google.statusCodes.IN_PROGRESS) {
        return; // a sign-in is already underway — ignore the duplicate tap
      }
      if (code === Google.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert('Google Play Services required', 'Update Google Play Services on this device, then try again.');
        return;
      }
      Alert.alert('Sign-in failed', (error as Error).message || 'Something went wrong with Google sign-in.');
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleEmailAuth() {
    if (!email || !password) {
      Alert.alert('Missing details', 'Enter an email and password.');
      return;
    }
    setLoading(true);
    try {
      const user = mode === 'login' ? await authApi.login(email, password) : await authApi.register(email, password, name || undefined, timezone);
      setUser(user);
      router.replace('/(tabs)/dashboard');
    } catch (error) {
      Alert.alert('Authentication failed', (error as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background dark:bg-dark-background">
      <View className="flex-1 justify-center px-6">
        <View className="items-center mb-10">
          <View className="w-16 h-16 rounded-2xl bg-primary items-center justify-center mb-4">
            <MessageCircle size={30} color="#fff" />
          </View>
          <Text className="font-heading text-2xl text-ink dark:text-dark-ink">Nudge</Text>
          <Text className="text-muted dark:text-dark-muted text-sm mt-1">Your tasks, one conversation away</Text>
        </View>

        <Button label="Continue with Google" variant="primary" loading={googleLoading} disabled={googleLoading} onPress={handleGoogleSignIn} />

        <View className="flex-row items-center gap-3 my-5">
          <View className="flex-1 h-px bg-border dark:bg-dark-border" />
          <Text className="text-muted dark:text-dark-muted text-xs">or</Text>
          <View className="flex-1 h-px bg-border dark:bg-dark-border" />
        </View>

        {mode === 'register' && (
          <TextInput
            placeholder="Name"
            placeholderTextColor="#74847E"
            value={name}
            onChangeText={setName}
            className="bg-surface dark:bg-dark-surface border border-border dark:border-dark-border rounded-2xl px-4 py-3 mb-3 text-ink dark:text-dark-ink"
          />
        )}
        <TextInput
          placeholder="Email"
          placeholderTextColor="#74847E"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          className="bg-surface dark:bg-dark-surface border border-border dark:border-dark-border rounded-2xl px-4 py-3 mb-3 text-ink dark:text-dark-ink"
        />
        <TextInput
          placeholder="Password"
          placeholderTextColor="#74847E"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          className="bg-surface dark:bg-dark-surface border border-border dark:border-dark-border rounded-2xl px-4 py-3 mb-4 text-ink dark:text-dark-ink"
        />

        <Button label={mode === 'login' ? 'Log in' : 'Create account'} variant="secondary" loading={loading} onPress={handleEmailAuth} />

        <Pressable onPress={() => setMode(mode === 'login' ? 'register' : 'login')} className="mt-4 self-center">
          <Text className="text-primary text-sm font-sans-medium">
            {mode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
