import { ArrowDownToLine, ArrowLeftRight } from 'lucide-react';
import { useState } from 'react';
import { UserSettings } from '../types';

interface TopBarProps {
  settings: UserSettings;
  sentCount: number;
  activeView: 'compose' | 'history';
  onToggleView: () => void;
  onOpenInbox: () => void;
}

export function TopBar({
  settings,
  sentCount,
  activeView,
  onToggleView,
  onOpenInbox,
}: TopBarProps) {
  const [logoError, setLogoError] = useState(false);

  const displayName = settings.username.trim() || 'Desarrollador';

  return (
    <header className="w-full max-w-[1040px] mx-auto px-4 sm:px-6 pt-5 pb-4 flex flex-wrap items-center justify-between gap-4">
      {/* Left: Greeting & Username */}
      <div className="min-w-0">
        <h1 className="text-[17px] sm:text-lg font-bold tracking-tight text-zinc-900 dark:text-white leading-snug">
          Bienvenido, desarrollador.
        </h1>
        <p className="mt-0.5 font-mono text-xs sm:text-[13px] text-zinc-600 dark:text-[#9ca3af] tracking-wide truncate max-w-[340px] sm:max-w-[460px]">
          <span className="text-zinc-900 dark:text-zinc-200 font-medium">
            {displayName}
          </span>
        </p>
      </div>

      {/* Right: Transparent Garena Logo + 2 Utility Icon Buttons */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <div className="flex items-center select-none pr-1">
          {!logoError ? (
            <img
              src="/assets/aistudio/1797376560909_6a219168.png"
              alt="Garena"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="h-8 sm:h-9 w-auto object-contain pointer-events-none"
            />
          ) : (
            <span className="text-xl font-bold tracking-tight text-[#e51919]">
              Garena
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleView}
            title={
              activeView === 'compose'
                ? 'Ver historial de correos'
                : 'Volver a redactar correo'
            }
            aria-label={
              activeView === 'compose'
                ? 'Ver historial de correos'
                : 'Volver a redactar correo'
            }
            className={`w-10 h-10 rounded-xl border transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${
              activeView === 'history'
                ? 'bg-zinc-200 dark:bg-[#1b1f29]/90 border-zinc-400 dark:border-[#3d4459] text-zinc-900 dark:text-zinc-100'
                : 'bg-white/90 dark:bg-[#131419]/90 border-zinc-300 dark:border-[#22242c] hover:border-zinc-400 dark:hover:border-[#343746] hover:bg-zinc-50 dark:hover:bg-[#1a1c24] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <ArrowLeftRight className="w-[17px] h-[17px]" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={onOpenInbox}
            title="Bandeja de correos enviados"
            aria-label="Bandeja de correos enviados"
            className="relative w-10 h-10 rounded-xl bg-white/90 dark:bg-[#131419]/90 border border-zinc-300 dark:border-[#22242c] hover:border-zinc-400 dark:hover:border-[#343746] hover:bg-zinc-50 dark:hover:bg-[#1a1c24] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
          >
            <ArrowDownToLine className="w-[17px] h-[17px]" strokeWidth={1.75} />
            {sentCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-emerald-500 text-[#052417] font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                {sentCount > 99 ? '99+' : sentCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
