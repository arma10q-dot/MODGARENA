interface SendSuccessModalProps {
  isOpen: boolean;
  recipientLabel: string;
  onClose: () => void;
}

export function SendSuccessModal({
  isOpen,
  recipientLabel,
  onClose,
}: SendSuccessModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/75 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Correo enviado con éxito"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white dark:bg-[#111216] border border-emerald-300 dark:border-emerald-500/35 rounded-2xl p-6 sm:p-7 shadow-2xl text-center"
      >
        {/* Animated Green Checkmark */}
        <div className="mx-auto w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center animate-check-circle">
          <svg
            viewBox="0 0 28 28"
            fill="none"
            className="w-8 h-8 text-emerald-600 dark:text-[#34d399]"
            aria-hidden="true"
          >
            <path
              d="M6.5 14.5L11.5 19.5L21.5 9.5"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-check-stroke"
            />
          </svg>
        </div>

        <h3 className="mt-4 text-lg font-bold text-zinc-900 dark:text-zinc-100">
          Correo enviado con éxito
        </h3>

        <p className="mt-1.5 text-sm text-emerald-600 dark:text-emerald-400 font-medium">
          La entrega se hará de forma inmediata.
        </p>

        {recipientLabel && (
          <p className="mt-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
            Destinatario: {recipientLabel}
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full py-2.5 px-4 rounded-lg bg-[#34d399] hover:bg-[#2cc28b] text-[#052417] font-semibold text-sm transition-colors cursor-pointer"
        >
          Aceptar
        </button>
      </div>
    </div>
  );
}
