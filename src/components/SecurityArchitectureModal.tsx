import React from "react";
import { ShieldCheck, Lock, Database, Key, Server, UserCheck, X } from "lucide-react";

interface SecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
  userUid?: string;
}

export const SecurityArchitectureModal: React.FC<SecurityModalProps> = ({
  isOpen,
  onClose,
  userUid,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fade-in">
      <div className="bg-[#0D0D0D] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#2A2A2A]">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#2A2A2A] bg-[#0D0D0D] rounded-t-xl">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#1A1A1A] border border-[#333] text-indigo-400 rounded-lg">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-serif italic text-[#F5F5F5]">
                Security & Data Isolation Architecture
              </h2>
              <p className="text-xs text-[#888]">
                Zero-Trust Personal Journal Privacy Protection
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[#888] hover:text-[#CCC] hover:bg-[#1A1A1A] rounded transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 text-sm text-[#CCC]">
          {/* Current Session Context */}
          {userUid && (
            <div className="p-4 bg-[#141414] rounded-lg border border-[#2A2A2A] font-mono text-xs text-[#CCC] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-[#888] font-sans font-medium">Your Active Authenticated UID:</span>
              <span className="bg-[#1A1A1A] px-2.5 py-1 rounded border border-[#333] font-semibold text-indigo-400">
                {userUid}
              </span>
            </div>
          )}

          {/* Core Pillars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg border border-[#2A2A2A] bg-[#141414] shadow-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold text-[#F5F5F5] text-xs uppercase tracking-wider">
                <UserCheck className="w-4 h-4 text-indigo-400" />
                <span>1. Firebase Auth Layer</span>
              </div>
              <p className="text-xs text-[#888] leading-relaxed">
                Cryptographic session verification on every request. Anonymous sessions receive dedicated, isolated UIDs with seamless upgrade paths.
              </p>
            </div>

            <div className="p-4 rounded-lg border border-[#2A2A2A] bg-[#141414] shadow-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold text-[#F5F5F5] text-xs uppercase tracking-wider">
                <Database className="w-4 h-4 text-indigo-400" />
                <span>2. Firestore Path Isolation</span>
              </div>
              <p className="text-xs text-[#888] leading-relaxed">
                All records reside under <code className="text-indigo-400 bg-[#1A1A1A] px-1 py-0.5 rounded border border-[#333]">/users/{'{uid}'}/*</code>. Cross-user queries are physically blocked at the database engine.
              </p>
            </div>

            <div className="p-4 rounded-lg border border-[#2A2A2A] bg-[#141414] shadow-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold text-[#F5F5F5] text-xs uppercase tracking-wider">
                <Lock className="w-4 h-4 text-indigo-400" />
                <span>3. Granular Security Rules</span>
              </div>
              <p className="text-xs text-[#888] leading-relaxed">
                Hardened <code className="text-indigo-400 bg-[#1A1A1A] px-1 py-0.5 rounded border border-[#333]">firestore.rules</code> enforce <code className="text-[#CCC] font-mono">request.auth.uid == userId</code> for all reads and writes.
              </p>
            </div>

            <div className="p-4 rounded-lg border border-[#2A2A2A] bg-[#141414] shadow-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold text-[#F5F5F5] text-xs uppercase tracking-wider">
                <Server className="w-4 h-4 text-indigo-400" />
                <span>4. Secret Manager Integration</span>
              </div>
              <p className="text-xs text-[#888] leading-relaxed">
                Gemini API credentials are retrieved directly from Google Cloud Secret Manager at runtime and cached in backend memory. No API keys exist in client bundles or repositories.
              </p>
            </div>
          </div>

          {/* Security Rules Snippet */}
          <div className="space-y-2">
            <h3 className="font-serif italic text-sm text-[#F5F5F5] flex items-center gap-2">
              <Key className="w-4 h-4 text-indigo-400" />
              Active Database Security Rule
            </h3>
            <pre className="p-3.5 bg-[#080808] text-[#AAA] border border-[#222] rounded-lg text-xs font-mono overflow-x-auto">
{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      match /{subcollection=**} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}`}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#0D0D0D] border-t border-[#2A2A2A] flex justify-end rounded-b-xl">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#1A1A1A] hover:bg-[#222] text-[#E0E0E0] border border-[#333] rounded text-xs font-medium transition-colors cursor-pointer"
          >
            Understood & Close
          </button>
        </div>
      </div>
    </div>
  );
};
