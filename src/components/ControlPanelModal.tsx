import {
  Eye,
  EyeOff,
  KeyRound,
  Moon,
  RotateCcw,
  Save,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ThemeMode, UserSettings } from '../types';

interface ControlPanelModalProps {
  isOpen: boolean;
  settings: UserSettings;
  controlApiKeyOverride: string;
  onSave: (nextSettings: UserSettings, newApiKey?: string) => Promise<void> | void;
  onResetVault: () => void;
  onClose: () => void;
}

export function ControlPanelModal({
  isOpen,
  settings,
  controlApiKeyOverride,
  onSave,
  onResetVault,
  onClose,
}: ControlPanelModalProps) {
  const [username, setUsername] = useState(settings.username);
  const [vaultDiamonds, setVaultDiamonds] = useState(
    String(settings.vaultDiamonds)
  );
  const [theme, setTheme] = useState<ThemeMode>(settings.theme);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [maskedCurrentKey, setMaskedCurrentKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setUsername(settings.username);
    setVaultDiamonds(String(settings.vaultDiamonds));
    setTheme(settings.theme);
    setApiKeyInput('');
    setShowApiKey(false);
    setError(null);

    const headers: Record<string, string> = {};
    if (controlApiKeyOverride) {
      headers['x-control-api-key'] = controlApiKeyOverride;
    }

    fetch('/api/config/api-key-status', { headers })
      .then((r) => r.json())
      .then((data: { configured?: boolean; maskedKey?: string }) => {
        setMaskedCurrentKey(data.maskedKey || '');
      })
      .catch(() => {
        setMaskedCurrentKey('');
      });
  }, [isOpen, settings, controlApiKeyOverride]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = username.trim();
    if (!trimmedName) {
      setError('El nombre de usuario no puede estar vacío.');
      return;
    }

    const parsedDiamonds = Math.max(
      0,
      Number.parseInt(vaultDiamonds, 10) || 0
    );

    setSaving(true);
    setError(null);
    try {
      await onSave(
        {
          username: trimmedName,
          profileCode: '',
          vaultGold: 0,
          vaultDiamonds: parsedDiamonds,
          theme,
        },
        apiKeyInput.trim() || undefined
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron guardar los cambios.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 dark:bg-black/80 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Panel de Control"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-[#111216] border border-zinc-200 dark:border-[#282b36] rounded-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#1f2128] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-[#171922] border border-emerald-200 dark:border-[#2a2d3a] flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Panel de Control
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Usuario, tema y clave API
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de control"
            className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-[#181a21] hover:bg-zinc-200 dark:hover:bg-[#222530] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300 text-xs"
            >
              {error}
            </div>
          )}

          {/* Apariencia: Modo Claro / Modo Oscuro */}
          <div>
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Apariencia
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-zinc-100 dark:bg-[#0c0d10] border border-zinc-200 dark:border-[#242731]">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-zinc-900 text-white shadow-xs dark:bg-[#1e212b] dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Modo oscuro
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white text-zinc-900 shadow-xs border border-zinc-200 dark:border-transparent'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Modo claro
              </button>
            </div>
          </div>

          {/* Nombre de usuario */}
          <div>
            <label
              htmlFor="cp-username"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Nombre de usuario
            </label>
            <input
              id="cp-username"
              type="text"
              autoFocus
              maxLength={32}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Escribe tu nombre de usuario"
              className="w-full bg-zinc-50 dark:bg-[#0c0d10] border border-zinc-300 dark:border-[#242731] focus:border-emerald-500/60 focus:outline-none rounded-lg px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 transition-colors"
            />
          </div>

          {/* Clave API (RapidAPI) */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="cp-apikey"
                className="flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                <KeyRound className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                Clave API (RapidAPI)
              </label>
              {maskedCurrentKey && (
                <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400/90">
                  Activa: {maskedCurrentKey}
                </span>
              )}
            </div>
            <div className="relative">
              <input
                id="cp-apikey"
                type={showApiKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={
                  maskedCurrentKey
                    ? 'Escribe una nueva clave para reemplazar la actual'
                    : 'Ingresa tu x-rapidapi-key'
                }
                className="w-full bg-zinc-50 dark:bg-[#0c0d10] border border-zinc-300 dark:border-[#242731] focus:border-emerald-500/60 focus:outline-none rounded-lg pl-3.5 pr-10 py-2.5 text-sm font-mono text-zinc-900 dark:text-zinc-100 placeholder:font-sans placeholder:text-zinc-400 dark:placeholder:text-zinc-500 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowApiKey((v) => !v)}
                aria-label={showApiKey ? 'Ocultar clave' : 'Mostrar clave'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors cursor-pointer"
              >
                {showApiKey ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Diamantes en bóveda */}
          <div>
            <label
              htmlFor="cp-diamonds"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Diamantes en bóveda
            </label>
            <input
              id="cp-diamonds"
              type="number"
              min={0}
              value={vaultDiamonds}
              onChange={(e) => setVaultDiamonds(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-[#0c0d10] border border-zinc-300 dark:border-[#242731] focus:border-zinc-500 dark:focus:border-[#3d4152] focus:outline-none rounded-lg px-3 py-2 text-sm font-mono text-zinc-900 dark:text-zinc-100 tabular-nums"
            />
          </div>

          {/* Restaurar bóveda */}
          <div className="pt-1 flex items-center justify-between border-t border-zinc-200 dark:border-[#1c1e26]">
            <button
              type="button"
              onClick={onResetVault}
              className="mt-3 inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restaurar catálogo de artículos
            </button>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-zinc-100 dark:bg-[#181a21] border border-zinc-300 dark:border-[#272a35] text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#34d399] hover:bg-[#2cc28b] disabled:opacity-60 text-[#052417] transition-colors cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
