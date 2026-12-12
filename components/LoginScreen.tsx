"use client";

import React, { useState } from "react";
import {
  Mail,
  Lock,
  User,
  Loader2,
  Sun,
  Moon,
  Sparkles,
} from "lucide-react";
import { KotokoiLogo } from "./KotokoiLogo";
import { DEFAULT_BANNER_IMAGE } from "../lib/storage";
import { signInWithEmail, signUpWithEmail } from "../lib/supabaseSync";

export const DEMO_USER_EMAIL = "demo@kotokoi.app";
export const DEMO_USER_PASSWORD = "Kotokoi2026!";

export interface LoginScreenProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onSignedIn: (userId: string, email: string | null, name?: string) => void;
}

export function LoginScreen({
  isDark,
  onToggleTheme,
  onSignedIn,
}: LoginScreenProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [nameInput, setNameInput] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg("Completa tu correo y contraseña.");
      return;
    }
    if (mode === "signup" && password.length < 6) {
      setErrorMsg("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        const res = await signInWithEmail(trimmedEmail, password);
        if (res.error) {
          setErrorMsg(res.error);
          return;
        }
        if (res.userId) {
          onSignedIn(res.userId, res.email);
        }
      } else {
        const cleanName =
          nameInput.trim() || trimmedEmail.split("@")[0] || "Usuario";
        const res = await signUpWithEmail(trimmedEmail, password, cleanName);
        if (res.error) {
          setErrorMsg(res.error);
          return;
        }
        if (res.needsEmailConfirmation) {
          setInfoMsg(
            "Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión."
          );
          setMode("signin");
          setPassword("");
          return;
        }
        if (res.userId) {
          onSignedIn(res.userId, res.email, cleanName);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setDemoLoading(true);
    try {
      const res = await signInWithEmail(DEMO_USER_EMAIL, DEMO_USER_PASSWORD);
      if (res.error) {
        setErrorMsg(res.error);
        return;
      }
      if (res.userId) {
        onSignedIn(res.userId, res.email);
      }
    } finally {
      setDemoLoading(false);
    }
  };

  const busy = loading || demoLoading;

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden bg-[#FAFAFA] dark:bg-[#111111]">
      {/* Subtle hero backdrop matching KOTOKOI */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[300px] z-0 overflow-hidden"
      >
        <div
          className="absolute inset-0 bg-cover bg-center scale-105"
          style={{
            backgroundImage: `url("${DEFAULT_BANNER_IMAGE}")`,
            filter: "contrast(0.76) brightness(0.46) saturate(0.85)",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/45 to-[#FAFAFA] dark:to-[#111111]" />
      </div>

      {/* Top right theme toggle */}
      <div className="relative z-10 max-w-md w-full mx-auto px-5 pt-5 flex items-center justify-end">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Cambiar tema"
          title={isDark ? "Modo claro" : "Modo oscuro"}
          className="w-9 h-9 rounded-full bg-white/90 dark:bg-[#1B1B1B]/90 backdrop-blur-sm border border-[#EAEAEA] dark:border-[#2A2A2A] text-[#111111] dark:text-white flex items-center justify-center cursor-pointer active:scale-90 transition-all shadow-xs"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Centered Login Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 py-6">
        <div className="w-full max-w-md rounded-[28px] bg-white dark:bg-[#1B1B1B] border border-[#EAEAEA] dark:border-[#2A2A2A] p-6 sm:p-7 shadow-xl">
          <div className="flex flex-col items-center text-center">
            <KotokoiLogo isDark={isDark} />
            <p className="mt-2 text-xs text-[#737373] dark:text-[#8E8E93]">
              Planifica tu día con claridad y sincroniza tus tareas en la nube
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="mt-6 grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F5F5F5] dark:bg-[#141414]">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === "signin"
                  ? "bg-[#111111] text-white dark:bg-white dark:text-[#111111] shadow-xs"
                  : "text-[#737373] dark:text-[#A3A3A3]"
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === "signup"
                  ? "bg-[#111111] text-white dark:bg-white dark:text-[#111111] shadow-xs"
                  : "text-[#737373] dark:text-[#A3A3A3]"
              }`}
            >
              Crear cuenta
            </button>
          </div>

          {/* Email / Password Form */}
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3">
            {mode === "signup" ? (
              <div className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl bg-[#F5F5F5] dark:bg-[#141414] border border-[#E5E5E5] dark:border-[#2A2A2A] focus-within:ring-2 focus-within:ring-[#F97316]">
                <User className="w-4 h-4 text-[#737373] shrink-0" />
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Tu nombre"
                  autoComplete="name"
                  className="flex-1 min-w-0 bg-transparent text-sm text-[#111111] dark:text-white placeholder:text-[#8E8E93] outline-none"
                />
              </div>
            ) : null}

            <div className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl bg-[#F5F5F5] dark:bg-[#141414] border border-[#E5E5E5] dark:border-[#2A2A2A] focus-within:ring-2 focus-within:ring-[#F97316]">
              <Mail className="w-4 h-4 text-[#737373] shrink-0" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@ejemplo.com"
                autoComplete="email"
                required
                className="flex-1 min-w-0 bg-transparent text-sm text-[#111111] dark:text-white placeholder:text-[#8E8E93] outline-none"
              />
            </div>

            <div className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl bg-[#F5F5F5] dark:bg-[#141414] border border-[#E5E5E5] dark:border-[#2A2A2A] focus-within:ring-2 focus-within:ring-[#F97316]">
              <Lock className="w-4 h-4 text-[#737373] shrink-0" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contraseña (mín. 6 caracteres)"
                autoComplete={
                  mode === "signin" ? "current-password" : "new-password"
                }
                required
                minLength={6}
                className="flex-1 min-w-0 bg-transparent text-sm text-[#111111] dark:text-white placeholder:text-[#8E8E93] outline-none"
              />
            </div>

            {errorMsg ? (
              <p className="text-xs font-medium text-[#DC2626] dark:text-[#F87171]">
                {errorMsg}
              </p>
            ) : null}

            {infoMsg ? (
              <p className="text-xs font-medium text-[#16A34A]">{infoMsg}</p>
            ) : null}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-12 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>
                {mode === "signin" ? "Entrar a mi cuenta" : "Crear cuenta"}
              </span>
            </button>
          </form>

          {/* Divider */}
          <div className="my-4 flex items-center gap-3">
            <div className="flex-1 h-px bg-[#EAEAEA] dark:bg-[#2A2A2A]" />
            <span className="text-[11px] font-medium text-[#8E8E93]">o</span>
            <div className="flex-1 h-px bg-[#EAEAEA] dark:bg-[#2A2A2A]" />
          </div>

          {/* One-click Test User Login */}
          <button
            type="button"
            onClick={() => void handleDemoLogin()}
            disabled={busy}
            className="w-full h-11 rounded-xl bg-[#F5F5F5] hover:bg-[#EAEAEA] dark:bg-[#242424] dark:hover:bg-[#2E2E2E] text-[#111111] dark:text-white border border-[#E5E5E5] dark:border-[#333333] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {demoLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#F97316]" />
            ) : (
              <Sparkles className="w-4 h-4 text-[#F97316]" />
            )}
            <span>Entrar con usuario de prueba</span>
          </button>

          <p className="mt-3 text-center text-[11px] text-[#8E8E93]">
            Prueba: <span className="font-mono">{DEMO_USER_EMAIL}</span> ·{" "}
            <span className="font-mono">{DEMO_USER_PASSWORD}</span>
          </p>
        </div>
      </main>
    </div>
  );
}
