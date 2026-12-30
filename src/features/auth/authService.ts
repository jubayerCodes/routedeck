import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { useEffect } from 'react';
import { useAppDispatch } from '../../app/hooks';
import { auth, isFirebaseConfigured } from '../../config/firebase';
import { userLoggedIn } from '../actions';
import { authResolved } from './authSlice';

const NOT_CONFIGURED =
  'Firebase is not configured. Copy .env.example to .env and add your Firebase web app keys.';

export function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-login-credentials':
      return 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/invalid-email':
      return 'That email address looks invalid.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in the Firebase console.';
    default:
      return err instanceof Error ? err.message : 'Something went wrong. Please try again.';
  }
}

export async function signIn(email: string, password: string) {
  if (!auth) throw new Error(NOT_CONFIGURED);
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

/** Creates the Firebase account; the auth listener then registers the user as a driver. */
export async function signUp(email: string, password: string, displayName: string) {
  if (!auth) throw new Error(NOT_CONFIGURED);
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const name = displayName.trim();
  if (name) {
    await updateProfile(cred.user, { displayName: name });
    return { uid: cred.user.uid, email: cred.user.email ?? email.trim(), displayName: name };
  }
  return null;
}

let explicitLogout = false;
export const isExplicitLogout = () => explicitLogout;
export const clearExplicitLogout = () => {
  explicitLogout = false;
};

export const signOutUser = () => {
  explicitLogout = true;
  return auth ? signOut(auth) : Promise.resolve();
};

/** Bridges Firebase's auth lifecycle into Redux. Mount once at the app root. */
export function useAuthListener() {
  const dispatch = useAppDispatch();
  useEffect(() => {
    if (!auth || !isFirebaseConfigured) {
      dispatch(authResolved(null));
      return;
    }
    return onAuthStateChanged(auth, (fbUser) => {
      if (fbUser?.email) {
        explicitLogout = false;
        dispatch(userLoggedIn({ uid: fbUser.uid, email: fbUser.email, displayName: fbUser.displayName ?? undefined }));
        dispatch(authResolved({ uid: fbUser.uid, email: fbUser.email }));
      } else {
        dispatch(authResolved(null));
      }
    });
  }, [dispatch]);
}
