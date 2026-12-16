import { LayoutGrid, Loader2, UserCheck, X } from 'lucide-react';
import { PlayerProfileData, SelectedItemMap, VaultItem } from '../types';

interface MailComposerProps {
  title: string;
  content: string;
  diamonds: string;
  playerId: string;
  playerLookupState: 'idle' | 'loading' | 'found' | 'not_found';
  playerProfile: PlayerProfileData | null;
  selectedItems: SelectedItemMap;
  vaultItems: VaultItem[];
  isSending: boolean;
  onTitleChange: (val: string) => void;
  onContentChange: (val: string) => void;
  onDiamondsChange: (val: string) => void;
  onPlayerIdChange: (val: string) => void;
  onOpenItemPicker: () => void;
  onRemoveItem: (itemId: string) => void;
  onDeleteAllEmails: () => void;
  onSendEmail: (e: React.FormEvent) => void;
  formError: string | null;
}

export function MailComposer({
  title,
  content,
  diamonds,
  playerId,
  playerLookupState,
  playerProfile,
  selectedItems,
  vaultItems,
  isSending,
  onTitleChange,
  onContentChange,
  onDiamondsChange,
  onPlayerIdChange,
  onOpenItemPicker,
  onRemoveItem,
  onDeleteAllEmails,
  onSendEmail,
  formError,
}: MailComposerProps) {
  const selectedList = vaultItems
    .filter((item) => (selectedItems[item.id] ?? 0) > 0)
    .map((item) => ({
      ...item,
      quantity: selectedItems[item.id] ?? 0,
    }));

  const totalSelectedCount = selectedList.reduce(
    (acc, item) => acc + item.quantity,
    0
  );

  const sanitizeDigits = (raw: string) => raw.replace(/\D/g, '').slice(0, 12);

  const handlePlayerIdInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    onPlayerIdChange(sanitizeDigits(e.target.value));
  };

  const handlePlayerIdPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text');
    const digitsOnly = sanitizeDigits(pasted);
    if (digitsOnly) {
      onPlayerIdChange(digitsOnly);
    }
  };

  const isIdTooShort = playerId.length > 0 && playerId.length < 7;

  return (
    <section
      aria-label="Redactar correo electrónico"
      className="w-full max-w-[1040px] mx-auto px-4 sm:px-6 pb-8"
    >
      <form
        onSubmit={onSendEmail}
        className="bg-white/95 dark:bg-[#111216]/95 backdrop-blur-md border border-zinc-200 dark:border-[#1f2128] rounded-xl p-5 sm:p-7 shadow-xl shadow-black/10 dark:shadow-2xl dark:shadow-black/60"
      >
        {/* Card Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h2 className="text-base sm:text-[17px] font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">
            Redactar correo electrónico
          </h2>

          <button
            type="button"
            onClick={onDeleteAllEmails}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-red-50 dark:bg-[#281215] border border-red-200 dark:border-[#5c1e24] text-red-700 dark:text-[#e57373] hover:bg-red-100 dark:hover:bg-[#38171b] hover:text-red-800 dark:hover:text-[#fca5a5] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/50"
          >
            Eliminar todos los correos electrónicos
          </button>
        </div>

        {/* Form Error Banner */}
        {formError && (
          <div
            role="alert"
            className="mb-5 px-3.5 py-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300 text-xs sm:text-sm"
          >
            {formError}
          </div>
        )}

        <div className="space-y-5">
          {/* Título */}
          <div>
            <label
              htmlFor="mail-title"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2"
            >
              Título
            </label>
            <input
              id="mail-title"
              type="text"
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Introduzca aquí el título del correo [Obligatorio]"
              className="w-full bg-zinc-50 dark:bg-[#0c0d10] border border-zinc-300 dark:border-[#22242d] focus:border-zinc-500 dark:focus:border-[#3d4152] focus:outline-none rounded-lg px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 transition-colors"
            />
          </div>

          {/* Contenido */}
          <div>
            <label
              htmlFor="mail-content"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2"
            >
              Contenido
            </label>
            <textarea
              id="mail-content"
              rows={4}
              value={content}
              onChange={(e) => onContentChange(e.target.value)}
              placeholder="Introduzca aquí el contenido del correo [Obligatorio]"
              className="w-full bg-zinc-50 dark:bg-[#0c0d10] border border-zinc-300 dark:border-[#22242d] focus:border-zinc-500 dark:focus:border-[#3d4152] focus:outline-none rounded-lg px-3.5 py-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 min-h-[112px] resize-y transition-colors leading-relaxed"
            />
          </div>

          {/* Elementos */}
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Elementos
            </label>
            <button
              type="button"
              onClick={onOpenItemPicker}
              className="w-full bg-zinc-50 dark:bg-[#0c0d10] border border-zinc-300 dark:border-[#22242d] hover:border-zinc-400 dark:hover:border-[#343746] rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-4 transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                <LayoutGrid className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                Seleccione artículos
              </span>
              <span
                className={`text-xs sm:text-sm truncate ${
                  totalSelectedCount > 0
                    ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {totalSelectedCount > 0
                  ? `${totalSelectedCount} ${
                      totalSelectedCount === 1
                        ? 'artículo seleccionado'
                        : 'artículos seleccionados'
                    }`
                  : 'No se ha seleccionado ningún artículo.'}
              </span>
            </button>

            {selectedList.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {selectedList.map((item) => (
                  <div
                    key={item.id}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-[#16181f] border border-zinc-300 dark:border-[#262934] text-xs text-zinc-800 dark:text-zinc-200"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded object-cover shrink-0 bg-zinc-900"
                    />
                    <span className="font-medium">{item.name}</span>
                    <span className="font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                      x{item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Quitar ${item.name}`}
                      className="text-zinc-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* diamantes (full-width, Oro field removed) */}
          <div>
            <label
              htmlFor="mail-diamonds"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2"
            >
              diamantes
            </label>
            <input
              id="mail-diamonds"
              type="number"
              min={0}
              value={diamonds}
              onChange={(e) => onDiamondsChange(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-[#0c0d10] border border-zinc-300 dark:border-[#22242d] focus:border-zinc-500 dark:focus:border-[#3d4152] focus:outline-none rounded-lg px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 font-mono tabular-nums transition-colors"
            />
          </div>

          {/* ID de jugador destinado */}
          <div>
            <label
              htmlFor="mail-player-id"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2"
            >
              ID de jugador destinado
            </label>
            <div className="relative">
              <input
                id="mail-player-id"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={12}
                value={playerId}
                onChange={handlePlayerIdInput}
                onPaste={handlePlayerIdPaste}
                placeholder="ID de jugador destinado (obligatorio)"
                className="w-full bg-zinc-50 dark:bg-[#0c0d10] border border-zinc-300 dark:border-[#22242d] focus:border-zinc-500 dark:focus:border-[#3d4152] focus:outline-none rounded-lg px-3.5 py-2.5 pr-24 text-sm text-zinc-900 dark:text-zinc-100 font-mono tabular-nums placeholder:font-sans placeholder:text-zinc-400 dark:placeholder:text-zinc-500/75 transition-colors"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums pointer-events-none">
                {playerId.length}/12
              </span>
            </div>

            {isIdTooShort && (
              <p className="mt-2 text-xs text-amber-600 dark:text-amber-400/90">
                El ID debe tener entre 7 y 12 números.
              </p>
            )}

            {playerId.length >= 7 && playerLookupState === 'loading' && (
              <div className="mt-2.5 flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-500 dark:text-emerald-400" />
                <span>Buscando apodo del jugador...</span>
              </div>
            )}

            {playerId.length >= 7 &&
              playerLookupState === 'found' &&
              playerProfile && (
                <div className="mt-2.5 px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-[#0c0d10] border border-emerald-300 dark:border-emerald-500/30 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm">
                    <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-zinc-600 dark:text-zinc-400">
                      Apodo:
                    </span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {playerProfile.username}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono text-zinc-600 dark:text-zinc-400 tabular-nums">
                    {playerProfile.region && (
                      <span>Región {playerProfile.region}</span>
                    )}
                    {playerProfile.level > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Nivel {playerProfile.level}</span>
                      </>
                    )}
                  </div>
                </div>
              )}

            {playerId.length >= 7 && playerLookupState === 'not_found' && (
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                No se encontró un apodo para este ID en este momento.
              </p>
            )}
          </div>

          {/* Footer: Enviar correo CTA */}
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSending}
              className="inline-flex items-center gap-2 bg-[#34d399] hover:bg-[#2cc28b] disabled:opacity-75 active:scale-[0.99] text-[#052417] font-semibold text-sm px-5 py-2.5 rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              {isSending && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isSending ? 'Enviando...' : 'Enviar correo'}</span>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
