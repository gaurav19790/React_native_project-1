import Constants from 'expo-constants';
import { recordUsage } from '../../services/analytics/analytics';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, sendEmailVerification,
  signInWithEmailAndPassword, signOut, sendPasswordResetEmail, reload, getIdToken,
  GoogleAuthProvider, signInWithCredential, reauthenticateWithCredential,
  EmailAuthProvider, deleteUser, linkWithCredential } from '@react-native-firebase/auth';
import { firebaseApp } from '../../services/firebase/firebase-client.native';
import type { AccountUser } from './account-types';
const auth = () => getAuth(firebaseApp());
type NativeUser = NonNullable<ReturnType<typeof getAuth>['currentUser']>;
const map = (user: NativeUser | null): AccountUser | null => user ? ({ id: user.uid, email: user.email,
  displayName: user.displayName,
  createdAt: user.metadata.creationTime,
  emailVerified: user.emailVerified, providers: user.providerData.map((item) => item.providerId) }) : null;
export const currentAccount = async () => map(auth().currentUser);
export async function observeAccount(listener: (user: AccountUser | null) => void) {
  return onAuthStateChanged(auth(), (user) => listener(map(user)));
}
export async function createAccount(email: string, password: string) {
  const { user } = await createUserWithEmailAndPassword(auth(), email.trim(), password);
  await sendEmailVerification(user);
  void recordUsage('sign_up', { method: 'password' });
}
export const loginAccount = (email: string, password: string) => signInWithEmailAndPassword(auth(), email.trim(), password).then(() => { void recordUsage('login', { method: 'password' }); });
export async function logoutAccount() {
  // Firebase logout must succeed even if Play Services cleanup is unavailable.
  await signOut(auth());
  try {
    const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
    GoogleSignin.configure({ webClientId: Constants.expoConfig?.extra?.firebaseAccount?.googleWebClientId });
    await GoogleSignin.signOut();
  } catch { /* Firebase is signed out even if optional Google cleanup fails. */ }
}
export const resetAccountPassword = (email: string) => sendPasswordResetEmail(auth(), email.trim());
export async function resendAccountVerification() {
  const user = auth().currentUser;
  if (!user) throw new Error('Sign in first.');
  await sendEmailVerification(user);
}
export async function reloadAccountUser() {
  const user = auth().currentUser;
  if (user) { await reload(user); await getIdToken(user, true); }
  return map(auth().currentUser);
}
async function googleCredential(selectAccount = false) {
  const webClientId = Constants.expoConfig?.extra?.firebaseAccount?.googleWebClientId;
  if (!webClientId) throw Object.assign(new Error('Google setup pending.'), { code: 'auth/operation-not-allowed' });
  const { GoogleSignin, isSuccessResponse } = await import('@react-native-google-signin/google-signin');
  GoogleSignin.configure({ webClientId });
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  if (selectAccount) await GoogleSignin.signOut();
  const result = await GoogleSignin.signIn();
  if (!isSuccessResponse(result) || !result.data.idToken)
    throw Object.assign(new Error('Google sign-in canceled.'), { code: 'auth/canceled' });
  return GoogleAuthProvider.credential(result.data.idToken);
}
export async function googleAccountLogin() { await signInWithCredential(auth(), await googleCredential(true)); void recordUsage('login', { method: 'google' }); }
export async function linkGoogleAccount() {
  const user = auth().currentUser;
  if (!user) throw new Error('Sign in first.');
  await linkWithCredential(user, await googleCredential(true));
}
export async function reauthenticateAccount(password: string) {
  const user = auth().currentUser;
  if (!user) throw new Error('Sign in first.');
  if (user.providerData.some((item) => item.providerId === 'password') && password)
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, password));
  else if (user.providerData.some((item) => item.providerId === 'google.com'))
    await reauthenticateWithCredential(user, await googleCredential());
  else throw new Error('Enter your password to verify account deletion.');
}
export async function deleteAccountIdentity(userId: string) {
  const user = auth().currentUser;
  if (!user || user.uid !== userId) throw new Error('Your account changed. Try again.');
  await deleteUser(user);
}
