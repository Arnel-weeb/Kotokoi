"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Mail,
  Lock,
  User,
  LogOut,
  Loader2,
  Cloud,
  Check,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Image as ImageIcon,
  RotateCcw,
  Camera,
} from "lucide-react";
import { DEFAULT_AVATAR_IMAGE, DEFAULT_BANNER_IMAGE } from "../lib/storage";
import { KotokoiLogo } from "./KotokoiLogo";
import {
  signInWithEmail,
  signInWithGoogle,
  signOutSupabase,
  signUpWithEmail,
} from "../lib/supabaseSync";

export interface AuthModalProps {
  open: boolean;
  isDark: boolean;
  soundEnabled: boolean;
  bannerImage: string;
  avatarImage: string;
  userEmail: string | null;
  userName: string;
  onClose: () => void;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onChangeBannerImage: (next: string) => void;
  onChangeAvatarImage: (next: string) => void;
  onUpdateUserName: (name: string) => void;
  onSignedIn: (userId: string, email: string | null, name?: string) => void;
  onSignedOut: () => void;
}

function compressImageFileToDataUrl(
  file: File,
  maxWidth = 1080,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read_error"));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("image_error"));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("canvas_error"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = typeof reader.result === "string" ? reader.result : "";
    };
    reader.readAsDataURL(file);
  });
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.86l-3.88-3c-1.08.72-2.46 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.27v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.33A7.22 7.22 0 0 1 4.9 12c0-.81.14-1.6.38-2.33V6.58H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.42l4.01-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.58l4.01 3.09c.95-2.85 3.6-4.92 6.72-4.92Z"
      />
    </svg>
  );
}

export function AuthModal({
  open,
  isDark,
  soundEnabled,
  bannerImage,
  avatarImage,
  userEmail,
  userName,
  onClose,
  onToggleTheme,
  onToggleSound,
  onChangeBannerImage,
  onChangeAvatarImage,
  onUpdateUserName,
  onSignedIn,
  onSignedOut,
}: AuthModalProps) {
  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nameInput, setNameInput] = useState(userName);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setNameInput(userName);
  }, [open, userName]);

  if (!open) return null;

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
          setPassword("");
          onClose();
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
          setPassword("");
          onClose();
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const res = await signInWithGoogle();
      if (res.error) {
        setErrorMsg(res.error);
        setLoading(false);
      }
      // On success, browser redirects to Google OAuth
    } catch {
      setErrorMsg("No se pudo conectar con Google.");
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await signOutSupabase();
      onSignedOut();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    onUpdateUserName(trimmed);
    setInfoMsg("Nombre actualizado.");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#1B1B1B] border border-[#EAEAEA] dark:border-[#2A2A2A] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl animate-slide-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <KotokoiLogo isDark={isDark} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-full bg-[#F5F5F5] dark:bg-[#262626] text-[#737373] hover:text-[#111111] dark:hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick App Settings Row (Theme + Sound) */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="h-10 px-3 rounded-xl bg-[#F5F5F5] dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#262626] text-xs font-semibold text-[#111111] dark:text-white inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all"
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 text-[#F97316]" />
                <span>Modo claro</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#F97316]" />
                <span>Modo oscuro</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="h-10 px-3 rounded-xl bg-[#F5F5F5] dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#262626] text-xs font-semibold text-[#111111] dark:text-white inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-[#F97316]" />
                <span>Sonido: Sí</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4 text-[#737373]" />
                <span>Sonido: No</span>
              </>
            )}
          </button>
        </div>

        {/* Customizable User Profile Photo */}
        <div className="mt-3 p-3 rounded-2xl bg-[#FAFAFA] dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#262626] flex items-center gap-3">
          <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#1B1B1B] border border-[#E5E5E5] dark:border-[#2A2A2A] shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={avatarImage || DEFAULT_AVATAR_IMAGE}
              alt="Foto de perfil"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#111111] dark:text-white">
              Foto de perfil
            </p>
            <p className="text-[11px] text-[#737373] dark:text-[#8E8E93] truncate">
              Tu avatar en la cabecera
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                void compressImageFileToDataUrl(file, 320, 0.82)
                  .then((dataUrl) => {
                    onChangeAvatarImage(dataUrl);
                    setInfoMsg("Foto de perfil actualizada.");
                  })
                  .catch(() => {
                    setErrorMsg("No se pudo cargar esa foto de perfil.");
                  });
              }}
            />
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Cambiar foto de perfil"
              title="Subir foto de perfil"
              className="h-8 px-2.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Cambiar</span>
            </button>
            {avatarImage !== DEFAULT_AVATAR_IMAGE ? (
              <button
                type="button"
                onClick={() => {
                  onChangeAvatarImage(DEFAULT_AVATAR_IMAGE);
                  setInfoMsg("Foto de perfil restaurada.");
                }}
                aria-label="Restaurar foto de perfil"
                title="Restaurar foto original"
                className="w-8 h-8 rounded-lg bg-[#EAEAEA] dark:bg-[#262626] text-[#525252] dark:text-[#D4D4D4] flex items-center justify-center cursor-pointer active:scale-95 transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Customizable User Header Background (with low-contrast & low-exposure filter preview) */}
        <div className="mt-3 p-3 rounded-2xl bg-[#FAFAFA] dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#262626] flex items-center gap-3">
          <div className="relative w-16 h-11 rounded-xl overflow-hidden bg-[#1B1B1B] border border-[#E5E5E5] dark:border-[#2A2A2A] shrink-0">
            {bannerImage ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={bannerImage}
                alt="Fondo actual"
                className="w-full h-full object-cover"
                style={{ filter: "contrast(0.78) brightness(0.5)" }}
              />
            ) : null}
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#111111] dark:text-white">
              Fondo personalizable
            </p>
            <p className="text-[11px] text-[#737373] dark:text-[#8E8E93] truncate">
              Filtro de bajo contraste y exposición
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                void compressImageFileToDataUrl(file)
                  .then((dataUrl) => {
                    onChangeBannerImage(dataUrl);
                    setInfoMsg("Fondo actualizado.");
                  })
                  .catch(() => {
                    setErrorMsg("No se pudo cargar esa imagen.");
                  });
              }}
            />
            <button
              type="button"
              onClick={() => bannerInputRef.current?.click()}
              aria-label="Cambiar fondo"
              title="Subir imagen"
              className="h-8 px-2.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Cambiar</span>
            </button>
            {bannerImage !== DEFAULT_BANNER_IMAGE ? (
              <button
                type="button"
                onClick={() => {
                  onChangeBannerImage(DEFAULT_BANNER_IMAGE);
                  setInfoMsg("Fondo restaurado.");
                }}
                aria-label="Restaurar fondo"
                title="Restaurar fondo original"
                className="w-8 h-8 rounded-lg bg-[#EAEAEA] dark:bg-[#262626] text-[#525252] dark:text-[#D4D4D4] flex items-center justify-center cursor-pointer active:scale-95 transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {userEmail ? (
          /* ================= SIGNED-IN ACCOUNT VIEW ================= */
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#FAFAFA] dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#262626]">
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                aria-label="Cambiar foto de perfil"
                title="Cambiar foto de perfil"
                className="relative group w-12 h-12 rounded-xl overflow-hidden cursor-pointer shrink-0 block"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarImage || DEFAULT_AVATAR_IMAGE}
                  alt={userName}
                  className="w-full h-full object-cover"
                />
                <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                  <Camera className="w-4 h-4" />
                </span>
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#111111] dark:text-white truncate">
                  {userName || "Usuario"}
                </p>
                <p className="text-xs text-[#737373] dark:text-[#8E8E93] truncate">
                  {userEmail}
                </p>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#16A34A]">
                  <Cloud className="w-3 h-3" />
                  Nube activa
                </span>
              </div>
            </div>

            <form onSubmit={handleSaveName} className="space-y-2">
              <label className="block text-xs font-medium text-[#737373] dark:text-[#A3A3A3]">
                Nombre visible
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Tu nombre"
                  className="flex-1 h-11 px-3.5 rounded-xl bg-[#F5F5F5] dark:bg-[#141414] border border-[#E5E5E5] dark:border-[#2A2A2A] text-sm text-[#111111] dark:text-white outline-none focus:ring-2 focus:ring-[#F97316]"
                />
                <button
                  type="submit"
                  aria-label="Guardar nombre"
                  className="h-11 px-4 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            </form>

            {infoMsg ? (
              <p className="text-xs font-medium text-[#16A34A]">{infoMsg}</p>
            ) : null}

            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={loading}
              className="w-full h-11 rounded-xl bg-[#FEF2F2] dark:bg-[#2A1717] text-[#DC2626] dark:text-[#F87171] border border-[#FECACA] dark:border-[#451F1F] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              <span>Cerrar sesión</span>
            </button>
          </div>
        ) : (
          /* ================= SIGN-IN / SIGN-UP VIEW ================= */
          <div className="mt-5 space-y-3.5">
            {/* Google OAuth Button */}
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={loading}
              className="w-full h-11 rounded-xl bg-white dark:bg-[#242424] hover:bg-[#F5F5F5] dark:hover:bg-[#2C2C2C] text-[#111111] dark:text-white border border-[#E5E5E5] dark:border-[#333333] text-sm font-semibold inline-flex items-center justify-center gap-2.5 shadow-2xs cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50"
            >
              <GoogleIcon />
              <span>Continuar con Google</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-[#EAEAEA] dark:bg-[#2A2A2A]" />
              <span className="text-[11px] font-medium text-[#8E8E93]">
                o con correo
              </span>
              <div className="flex-1 h-px bg-[#EAEAEA] dark:bg-[#2A2A2A]" />
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F5F5F5] dark:bg-[#141414]">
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

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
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
                disabled={loading}
                className="w-full h-12 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>
                  {mode === "signin" ? "Entrar a mi cuenta" : "Crear cuenta"}
                </span>
              </button>
            </form>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-1.5 text-xs font-medium text-[#737373] hover:text-[#111111] dark:hover:text-white transition-colors cursor-pointer"
            >
              Continuar solo en este dispositivo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
