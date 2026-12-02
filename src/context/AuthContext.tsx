import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  auth,
  googleProvider,
} from '../lib/firebase';
import { firestoreService } from '../services/firestoreService';
import { AdminUserRecord, CustomerProfile } from '../types/store';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  checkingAdmin: boolean;
  adminRecord: AdminUserRecord | null;
  customerProfile: CustomerProfile | null;
  authError: string | null;
  signInWithGoogle: () => Promise<User | null>;
  signInWithEmail: (email: string, password: string) => Promise<User | null>;
  registerWithEmail: (params: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<{ user: User | null; needsVerification: boolean }>;
  resendVerificationEmail: () => Promise<void>;
  reloadUserStatus: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  refreshCustomerProfile: (next: CustomerProfile) => void;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function friendlyAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code)
      : '';

  if (code === 'auth/operation-not-allowed') {
    return 'Email & Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In for instant access, or enable Email/Password under Firebase Authentication → Sign-in method.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (code === 'auth/weak-password') {
    return 'Please choose a stronger password (at least 6 characters).';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  return error instanceof Error ? error.message : 'Unable to complete authentication.';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [adminRecord, setAdminRecord] = useState<AdminUserRecord | null>(null);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const evaluateUserSession = useCallback(async (firebaseUser: User | null) => {
    setUser(firebaseUser);
    setAuthError(null);

    if (!firebaseUser) {
      setIsAdmin(false);
      setAdminRecord(null);
      setCustomerProfile(null);
      setCheckingAdmin(false);
      setAuthReady(true);
      return false;
    }

    setCheckingAdmin(true);
    try {
      // Strictly authorize ONLY the single designated admin email with verified email
      const authorizedAdmin =
        firebaseUser.emailVerified &&
        firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      let loadedAdmin: AdminUserRecord | null = null;

      if (authorizedAdmin) {
        try {
          await firestoreService.ensureAdminUserDocument({
            uid: firebaseUser.uid,
            email: firebaseUser.email || BOOTSTRAPPED_ADMIN_EMAIL,
            displayName: firebaseUser.displayName || 'RJ Store Owner',
            role: 'super_admin',
          });
        } catch {
          // Non-blocking fallback
        }
        loadedAdmin = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || BOOTSTRAPPED_ADMIN_EMAIL,
          displayName: firebaseUser.displayName || 'RJ Store Owner',
          role: 'super_admin',
          active: true,
        };
      }

      setIsAdmin(authorizedAdmin);
      setAdminRecord(loadedAdmin);

      if (firebaseUser.emailVerified && !authorizedAdmin) {
        try {
          const cust = await firestoreService.ensureCustomerDocument({
            uid: firebaseUser.uid,
            fullName: firebaseUser.displayName || 'RJ Customer',
            email: firebaseUser.email || '',
            phone: firebaseUser.phoneNumber || '',
          });
          setCustomerProfile(cust);
        } catch {
          // Non-blocking fallback
        }
      } else if (authorizedAdmin) {
        setCustomerProfile(null);
      }

      return authorizedAdmin;
    } finally {
      setCheckingAdmin(false);
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      void evaluateUserSession(firebaseUser);
    });

    return () => unsubscribe();
  }, [evaluateUserSession]);

  const signInWithGoogle = async (): Promise<User | null> => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to complete Google sign-in.';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError(friendlyAuthError(error));
      }
      return null;
    }
  };

  const signInWithEmail = async (email: string, password: string): Promise<User | null> => {
    setAuthError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      return cred.user;
    } catch (error) {
      setAuthError(friendlyAuthError(error));
      return null;
    }
  };

  const registerWithEmail = async (params: {
    fullName: string;
    email: string;
    password: string;
  }): Promise<{ user: User | null; needsVerification: boolean }> => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        params.email.trim(),
        params.password
      );
      if (params.fullName.trim()) {
        await updateProfile(cred.user, { displayName: params.fullName.trim() });
      }
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-fatal if verification email throttled
      }
      return { user: cred.user, needsVerification: !cred.user.emailVerified };
    } catch (error) {
      setAuthError(friendlyAuthError(error));
      return { user: null, needsVerification: false };
    }
  };

  const resendVerificationEmail = async (): Promise<void> => {
    if (!auth.currentUser) return;
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (error) {
      setAuthError(friendlyAuthError(error));
    }
  };

  const reloadUserStatus = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setAuthError(null);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      await evaluateUserSession(auth.currentUser);
      return Boolean(auth.currentUser.emailVerified);
    } catch (error) {
      setAuthError(friendlyAuthError(error));
      return false;
    }
  };

  const signOutUser = async (): Promise<void> => {
    setAuthError(null);
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        checkingAdmin,
        adminRecord,
        customerProfile,
        authError,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resendVerificationEmail,
        reloadUserStatus,
        signOutUser,
        refreshCustomerProfile: (next) => setCustomerProfile(next),
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
