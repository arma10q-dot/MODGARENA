import { Mail, Trash2, X } from 'lucide-react';
import { SentEmail } from '../types';

interface SentMailsModalProps {
  isOpen: boolean;
  emails: SentEmail[];
  onDeleteEmail: (id: string) => void;
  onDeleteAll: () => void;
  onClose: () => void;
}

export function SentMailsModal({
  isOpen,
  emails,
  onDeleteEmail,
  onDeleteAll,
  onClose,
}: SentMailsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/75 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Correos enviados"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white dark:bg-[#111216] border border-zinc-200 dark:border-[#252833] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#1f2128] flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Historial de correos enviados
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
              {emails.length}{' '}
              {emails.length === 1 ? 'correo registrado' : 'correos registrados'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {emails.length > 0 && (
              <button
                type="button"
                onClick={onDeleteAll}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-50 dark:bg-[#281215] border border-red-200 dark:border-[#5c1e24] text-red-700 dark:text-[#e57373] hover:bg-red-100 dark:hover:bg-[#38171b] transition-colors cursor-pointer"
              >
                Eliminar todos
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar historial"
              className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-[#181a21] hover:bg-zinc-200 dark:hover:bg-[#222530] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {emails.length === 0 ? (
            <div className="py-12 flex flex-col items-center text-center">
              <div className="w-11 h-11 rounded-xl bg-zinc-100 dark:bg-[#16181f] border border-zinc-200 dark:border-[#252834] flex items-center justify-center text-zinc-400 dark:text-zinc-500 mb-3">
                <Mail className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                No hay correos enviados todavía
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs">
                Los correos que envíes desde el formulario aparecerán aquí con
                el ID y apodo del jugador destinatario.
              </p>
            </div>
          ) : (
            emails.map((mail) => (
              <article
                key={mail.id}
                className="bg-zinc-50 dark:bg-[#0c0d10] border border-zinc-200 dark:border-[#22242d] rounded-lg p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {mail.title}
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 font-mono">
                      Para:{' '}
                      {mail.playerNickname
                        ? `${mail.playerNickname} (${mail.playerId})`
                        : mail.playerId || mail.recipientUsername}{' '}
                      ·{' '}
                      {new Date(mail.sentAt).toLocaleString('es-ES', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteEmail(mail.id)}
                    aria-label="Eliminar correo"
                    className="p-1.5 rounded-lg text-zinc-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="mt-2.5 text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed">
                  {mail.content}
                </p>

                <div className="mt-3 pt-2.5 border-t border-zinc-200 dark:border-[#1b1d25] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                  <span>Diamantes: {mail.diamonds.toLocaleString('es-ES')}</span>
                  {mail.items.length > 0 && (
                    <span className="font-sans text-zinc-700 dark:text-zinc-300">
                      Artículos:{' '}
                      {mail.items
                        .map((i) => `${i.name} (x${i.quantity})`)
                        .join(', ')}
                    </span>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
