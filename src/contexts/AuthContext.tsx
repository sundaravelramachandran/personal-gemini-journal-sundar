import React, { createContext, useContext, useEffect, useState } from "react";
import {
  User,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously as firebaseSignInAnonymously,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "firebase/auth";
import { auth, googleProvider } from "../lib/firebase";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string, name?: string) => Promise<void>;
  signInAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setLoading(false);
      },
      (err) => {
        console.error("Auth state change error:", err);
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const clearError = () => setError(null);

  const signInWithGoogle = async () => {
    try {
      setError(null);
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error("Google sign in failed:", err);
      // Handle popup closed by user gracefully
      if (err.code !== "auth/popup-closed-by-user") {
        let msg = err.message || "Failed to sign in with Google.";
        if (err.code === "auth/operation-not-allowed") {
          msg = "Google Sign-In is not enabled in the Firebase Authentication Console. You can create an account with Email/Password or use Guest Sandbox.";
        } else if (err.code === "auth/unauthorized-domain") {
          msg = "This domain is not authorized in Firebase Authentication Console. Add it under Authentication > Settings > Authorized domains.";
        } else if (err.code === "auth/popup-blocked") {
          msg = "Sign-in popup was blocked by your browser. Please allow popups for this site.";
        }
        setError(msg);
      }
      throw err;
    }
  };

  const signInWithEmail = async (email: string, pass: string) => {
    try {
      setError(null);
      await signInWithEmailAndPassword(auth, email, pass);
    } catch (err: any) {
      console.error("Email sign in failed:", err);
      let msg = "Invalid email or password.";
      if (err.code === "auth/user-not-found") msg = "No account found with this email.";
      if (err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") msg = "Incorrect password or credentials.";
      if (err.code === "auth/invalid-email") msg = "Invalid email address format.";
      if (err.code === "auth/operation-not-allowed") msg = "Email/Password sign-in is not enabled in the Firebase Authentication Console.";
      setError(msg);
      throw err;
    }
  };

  const signUpWithEmail = async (email: string, pass: string, name?: string) => {
    try {
      setError(null);
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      if (name && cred.user) {
        await updateProfile(cred.user, { displayName: name });
      }
    } catch (err: any) {
      console.error("Sign up failed:", err);
      let msg = "Could not create account.";
      if (err.code === "auth/email-already-in-use") msg = "An account with this email already exists.";
      if (err.code === "auth/weak-password") msg = "Password should be at least 6 characters.";
      if (err.code === "auth/operation-not-allowed") msg = "Email/Password sign-up is not enabled in the Firebase Authentication Console.";
      setError(msg);
      throw err;
    }
  };

  const signInAsGuest = async () => {
    try {
      setError(null);
      await firebaseSignInAnonymously(auth);
    } catch (err: any) {
      console.error("Guest sign in failed:", err);
      let msg = err.message || "Failed to start guest session.";
      if (err.code === "auth/operation-not-allowed" || err.code === "auth/admin-restricted-operation") {
        msg = "Anonymous (Guest) authentication is not enabled in Firebase Console. Please enable it under Authentication > Sign-in method, or sign up with Email.";
      }
      setError(msg);
      throw err;
    }
  };

  const logout = async () => {
    try {
      setError(null);
      await signOut(auth);
    } catch (err: any) {
      console.error("Sign out error:", err);
      setError("Failed to sign out.");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signInAsGuest,
        logout,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
