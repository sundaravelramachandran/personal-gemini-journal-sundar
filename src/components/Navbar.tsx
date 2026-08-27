import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import {
  BookOpen,
  MessageSquare,
  Sparkles,
  BarChart3,
  BookmarkCheck,
  LogOut,
  ShieldCheck,
  PenLine,
  User,
  ChevronDown,
} from "lucide-react";

interface NavbarProps {
  activeTab: "chat" | "history" | "insights";
  onSelectTab: (tab: "chat" | "history" | "insights") => void;
  onOpenNewEntryModal: () => void;
  onOpenSecurityModal: () => void;
  entriesCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  onOpenNewEntryModal,
  onOpenSecurityModal,
  entriesCount = 0,
}) => {
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const displayName = user?.displayName || (user?.isAnonymous ? "Guest Sandbox" : user?.email?.split("@")[0] || "Journaler");
  const userRoleText = user?.isAnonymous ? "Ephemeral Sandbox" : "Authenticated";
  const userInitials = user?.isAnonymous ? "GS" : (displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "JU");

  return (
    <header className="sticky top-0 z-40 bg-[#0D0D0D] border-b border-[#2A2A2A] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo / Brand */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-tr from-indigo-600 to-purple-500 rounded-lg flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-base font-serif">G</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg sm:text-xl font-serif tracking-tight text-[#F5F5F5] italic">
                  Gemini Journal
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] uppercase tracking-widest font-semibold bg-[#1A1A1A] text-indigo-400 border border-[#333]">
                  <Sparkles className="w-2.5 h-2.5 mr-1" />
                  AI 2.5
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs (Sophisticated Minimalist Style) */}
          <nav className="flex items-center gap-4 sm:gap-7 text-xs uppercase tracking-widest font-medium text-[#888]">
            <button
              onClick={() => onSelectTab("chat")}
              className={`pb-1 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "chat"
                  ? "text-[#F5F5F5] border-b-2 border-[#F5F5F5] font-semibold"
                  : "hover:text-[#AAA] border-b-2 border-transparent"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Journal</span>
            </button>

            <button
              onClick={() => onSelectTab("history")}
              className={`pb-1 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "history"
                  ? "text-[#F5F5F5] border-b-2 border-[#F5F5F5] font-semibold"
                  : "hover:text-[#AAA] border-b-2 border-transparent"
              }`}
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              <span>Summaries</span>
              {entriesCount > 0 && (
                <span className="ml-1 text-[10px] px-1.5 py-0.2 bg-[#222] border border-[#333] text-[#AAA] rounded font-mono">
                  {entriesCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectTab("insights")}
              className={`pb-1 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "insights"
                  ? "text-[#F5F5F5] border-b-2 border-[#F5F5F5] font-semibold"
                  : "hover:text-[#AAA] border-b-2 border-transparent"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Reflections</span>
            </button>
          </nav>

          {/* Right Actions: Write Entry, Security Status, Sign Out, User Profile */}
          <div className="flex items-center gap-3">
            {/* Quick Write Entry */}
            <button
              onClick={onOpenNewEntryModal}
              title="New Entry"
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-[#1A1A1A] hover:bg-[#222] border border-[#333] rounded text-xs font-medium text-[#E0E0E0] transition-colors cursor-pointer"
            >
              <PenLine className="w-3.5 h-3.5 text-indigo-400" />
              <span>+ New Entry</span>
            </button>

            {/* Security Isolation Status Indicator */}
            <button
              onClick={onOpenSecurityModal}
              title="View Security & Data Isolation"
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-[#1A1A1A] hover:bg-[#222] border border-[#2A2A2A] rounded text-[11px] text-[#888] hover:text-[#AAA] transition-colors cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
              <span className="text-[10px] text-green-500 font-medium tracking-wide">Encrypted</span>
            </button>

            {/* Direct Sign Out Button */}
            <button
              onClick={() => logout()}
              title="Sign Out of Journal"
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#1A1A1A] hover:bg-rose-950/40 border border-[#333] hover:border-rose-800/60 rounded text-xs text-[#AAA] hover:text-rose-300 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden xs:inline text-[11px] font-medium">Sign Out</span>
            </button>

            {/* User Profile Info & Dropdown */}
            <div className="relative pl-2 border-l border-[#2A2A2A]" ref={dropdownRef}>
              <div
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2.5 cursor-pointer group"
              >
                <div className="text-right hidden lg:block">
                  <p className="text-xs font-semibold text-[#F5F5F5] truncate max-w-[110px]">{displayName}</p>
                  <p className="text-[10px] text-indigo-400 font-medium">{userRoleText}</p>
                </div>
                <button
                  className="w-8 h-8 rounded-full bg-[#222] border border-[#333] group-hover:border-indigo-500/60 flex items-center justify-center text-xs font-medium text-[#F5F5F5] transition-colors"
                >
                  {userInitials}
                </button>
              </div>

              {dropdownOpen && (
                <div className="absolute right-0 mt-3 w-64 bg-[#141414] rounded-xl shadow-2xl border border-[#2A2A2A] py-2 z-50 text-xs text-[#AAA] animate-fade-in">
                  <div className="px-4 py-2.5 border-b border-[#2A2A2A]">
                    <p className="font-semibold text-[#F5F5F5] truncate">{displayName}</p>
                    <p className="text-[#666] truncate text-[11px] mt-0.5">{user?.email || "Encrypted Sandbox User"}</p>
                    <div className="mt-2 flex items-center gap-1.5 font-mono text-[10px] text-indigo-400 bg-[#0D0D0D] px-2 py-1 rounded border border-[#2A2A2A]">
                      <ShieldCheck className="w-3 h-3 shrink-0 text-green-500" />
                      <span className="truncate">UID: {user?.uid?.slice(0, 14)}...</span>
                    </div>
                  </div>

                  <div className="p-1">
                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        onOpenSecurityModal();
                      }}
                      className="w-full text-left px-3 py-2 rounded hover:bg-[#1F1F1F] text-[#CCC] hover:text-white flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-green-500" />
                      <span>Security & Isolation Status</span>
                    </button>

                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        logout();
                      }}
                      className="w-full text-left px-3 py-2 rounded hover:bg-rose-950/30 text-rose-400 hover:text-rose-300 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
