import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from '@react-native-firebase/auth';

export type AuthUser = User;

export function subscribeToAuthChanges(listener: (user: AuthUser | null) => void): () => void {
  return onAuthStateChanged(getAuth(), listener);
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(getAuth(), email, password);
}

export async function registerWithEmail(email: string, password: string): Promise<void> {
  await createUserWithEmailAndPassword(getAuth(), email, password);
}

export async function signOutUser(): Promise<void> {
  await signOut(getAuth());
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'Podaj poprawny adres e-mail.',
  'auth/missing-password': 'Podaj hasło.',
  'auth/invalid-credential': 'Nieprawidłowy e-mail lub hasło.',
  'auth/user-not-found': 'Nieprawidłowy e-mail lub hasło.',
  'auth/wrong-password': 'Nieprawidłowy e-mail lub hasło.',
  'auth/email-already-in-use': 'Ten e-mail jest już zarejestrowany.',
  'auth/weak-password': 'Hasło musi mieć co najmniej 6 znaków.',
  'auth/network-request-failed': 'Brak połączenia z internetem.',
  'auth/too-many-requests': 'Zbyt wiele prób. Spróbuj ponownie za chwilę.',
};

export function getAuthErrorMessage(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  return AUTH_ERROR_MESSAGES[code] ?? 'Nie udało się zalogować. Spróbuj ponownie.';
}
