import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, sendEmailVerification,
  signInWithEmailAndPassword, signOut, sendPasswordResetEmail, reload, getIdToken,
  GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup, reauthenticateWithCredential,
  EmailAuthProvider, deleteUser, linkWithPopup, type User } from 'firebase/auth';
import { firebaseApp } from '../../services/firebase/firebase-client';
import type { AccountUser } from './account-types';
const auth = () => getAuth(firebaseApp());
const map = (user: User | null): AccountUser | null => user ? ({ id: user.uid, email: user.email,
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
}
export const loginAccount = (email: string, password: string) => signInWithEmailAndPassword(auth(), email.trim(), password).then(() => {});
export const logoutAccount = () => signOut(auth());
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
export const googleAccountLogin = () => {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth(), provider).then(() => {});
};
export async function linkGoogleAccount() {
  const user = auth().currentUser;
  if (!user) throw new Error('Sign in first.');
  await linkWithPopup(user, new GoogleAuthProvider());
}
export async function reauthenticateAccount(password: string) {
  const user = auth().currentUser;
  if (!user) throw new Error('Sign in first.');
  if (user.providerData.some((item) => item.providerId === 'password') && password)
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, password));
  else if (user.providerData.some((item) => item.providerId === 'google.com'))
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
  else throw new Error('Enter your password to verify account deletion.');
}
export async function deleteAccountIdentity(userId: string) {
  const user = auth().currentUser;
  if (!user || user.uid !== userId) throw new Error('Your account changed. Try again.');
  await deleteUser(user);
}
