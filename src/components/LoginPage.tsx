import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { BookOpen, Sparkles, Shield, Lock, ArrowRight, UserCheck, CheckCircle2, AlertCircle } from "lucide-react";

interface LoginPageProps {
  onOpenSecurityModal: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onOpenSecurityModal }) => {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, signInAsGuest, error, clearError } = useAuth();
  
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    clearError();

    if (!email || !password) {
      setFormError("Please provide both email and password.");
      return;
    }

    if (password.length < 6) {
      setFormError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        await signUpWithEmail(email, password, displayName);
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err: any) {
      // Error handled by AuthContext
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError(null);
    clearError();
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      // Handled
    } finally {
      setLoading(false);
    }
  };

  const handleGuestSignIn = async () => {
    setFormError(null);
    clearError();
    setLoading(true);
    try {
      await signInAsGuest();
    } catch (err: any) {
      // Handled
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center px-4">
        {/* Brand Icon & Heading */}
        <div className="inline-flex items-center justify-center p-3.5 bg-[#1A1A1A] border border-[#333] rounded-xl mb-4 text-indigo-400">
          <BookOpen className="w-7 h-7" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-serif italic tracking-tight text-[#F5F5F5]">
          Personal Gemini Journal
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-[#888] max-w-sm mx-auto leading-relaxed">
          Private, AI-guided journaling with multi-turn conversations, automatic summaries, and weekly mood reflections.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 relative z-10">
        <div className="bg-[#0D0D0D] py-8 px-6 sm:px-10 shadow-2xl rounded-xl border border-[#2A2A2A] space-y-6">
          {/* Error Banner */}
          {(error || formError) && (
            <div className="p-3 rounded bg-red-950/40 border border-red-800/60 text-red-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
              <span>{formError || error}</span>
            </div>
          )}

          {/* Google Sign-in */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 px-4 py-2.5 border border-[#333] rounded bg-[#1A1A1A] hover:bg-[#222] text-[#E0E0E0] text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="border-t border-[#2A2A2A] w-full" />
            <span className="bg-[#0D0D0D] px-3 text-[10px] uppercase tracking-widest text-[#666] font-bold">
              or email
            </span>
          </div>

          {/* Email / Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div>
                <label className="block text-xs uppercase tracking-wider font-bold text-[#888] mb-1">
                  Your Name / Nickname
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Maya"
                  className="w-full px-3.5 py-2.5 rounded bg-[#1A1A1A] border border-[#333] text-[#E0E0E0] placeholder-[#555] text-xs focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            )}

            <div>
              <label className="block text-xs uppercase tracking-wider font-bold text-[#888] mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded bg-[#1A1A1A] border border-[#333] text-[#E0E0E0] placeholder-[#555] text-xs focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider font-bold text-[#888] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded bg-[#1A1A1A] border border-[#333] text-[#E0E0E0] placeholder-[#555] text-xs focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-md disabled:opacity-50 cursor-pointer"
            >
              <span>{isSignUp ? "Create Private Account" : "Sign In to Journal"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Toggle between Sign in & Sign up */}
          <div className="flex items-center justify-between text-xs text-[#888] pt-1">
            <span>
              {isSignUp ? "Already have an account?" : "Need a private account?"}
            </span>
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setFormError(null);
                clearError();
              }}
              className="text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
            >
              {isSignUp ? "Sign In" : "Sign Up"}
            </button>
          </div>

          {/* Guest sandbox option */}
          <div className="pt-2 border-t border-[#2A2A2A]">
            <button
              type="button"
              onClick={handleGuestSignIn}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded bg-[#141414] hover:bg-[#1A1A1A] border border-[#2A2A2A] text-[#AAA] hover:text-[#CCC] text-xs font-medium transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-indigo-400" />
              <span>Explore as Private Guest (Ephemeral Sandbox)</span>
            </button>
          </div>
        </div>

        {/* Security & Isolation Callout */}
        <div className="mt-6 flex items-center justify-between px-2 text-xs text-[#888]">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-indigo-400" />
            <span>Firestore UID Isolated & Encrypted</span>
          </div>
          <button
            onClick={onOpenSecurityModal}
            className="text-[#AAA] hover:text-[#FFF] underline underline-offset-4 transition-colors cursor-pointer"
          >
            View Security Architecture
          </button>
        </div>
      </div>
    </div>
  );
};
