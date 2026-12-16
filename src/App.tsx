import { CheckCircle2, Mail, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlPanelModal } from './components/ControlPanelModal';
import { ItemPickerModal } from './components/ItemPickerModal';
import { MailComposer } from './components/MailComposer';
import { SendSuccessModal } from './components/SendSuccessModal';
import { SentMailsModal } from './components/SentMailsModal';
import { TopBar } from './components/TopBar';
import { DEFAULT_VAULT_ITEMS } from './data/vaultItems';
import {
  PlayerProfileData,
  SelectedItemMap,
  SentEmail,
  UserSettings,
  VaultItem,
} from './types';

const STORAGE_KEYS = {
  SETTINGS: 'garena_mail_user_settings_v2',
  EMAILS: 'garena_mail_sent_emails_v1',
  VAULT: 'garena_mail_vault_items_v2',
  API_KEY_OVERRIDE: 'garena_mail_api_key_override_v1',
};

const DEFAULT_SETTINGS: UserSettings = {
  username: 'Desarrollador',
  profileCode: '',
  vaultGold: 0,
  vaultDiamonds: 3100,
  theme: 'dark',
};

const HOLD_DURATION_MS = 3000;
const HOLD_FEEDBACK_DELAY_MS = 450;
const MAX_HOLD_DRIFT_PX = 18;

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [settings, setSettings] = useState<UserSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadFromStorage<Partial<UserSettings>>(
      STORAGE_KEYS.SETTINGS,
      DEFAULT_SETTINGS
    ),
  }));
  const [vaultItems, setVaultItems] = useState<VaultItem[]>(() =>
    loadFromStorage<VaultItem[]>(STORAGE_KEYS.VAULT, DEFAULT_VAULT_ITEMS)
  );
  const [sentEmails, setSentEmails] = useState<SentEmail[]>(() =>
    loadFromStorage<SentEmail[]>(STORAGE_KEYS.EMAILS, [])
  );
  const [apiKeyOverride, setApiKeyOverride] = useState<string>(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEYS.API_KEY_OVERRIDE) || '';
    } catch {
      return '';
    }
  });

  // Composer form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [diamonds, setDiamonds] = useState('0');
  const [playerId, setPlayerId] = useState('');
  const [playerLookupState, setPlayerLookupState] = useState<
    'idle' | 'loading' | 'found' | 'not_found'
  >('idle');
  const [playerProfile, setPlayerProfile] = useState<PlayerProfileData | null>(
    null
  );
  const [selectedItems, setSelectedItems] = useState<SelectedItemMap>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  // Modals & views
  const [activeView, setActiveView] = useState<'compose' | 'history'>('compose');
  const [isItemPickerOpen, setIsItemPickerOpen] = useState(false);
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const [isControlPanelOpen, setIsControlPanelOpen] = useState(false);
  const [successModalRecipient, setSuccessModalRecipient] = useState<
    string | null
  >(null);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const sendTimerRef = useRef<number | null>(null);

  // 3-second left-click hold state
  const [holdIndicator, setHoldIndicator] = useState<{
    x: number;
    y: number;
    progress: number;
  } | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (sendTimerRef.current !== null) {
        window.clearTimeout(sendTimerRef.current);
      }
    };
  }, []);

  // Sync .dark class on <html> element with theme setting
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Persist settings, emails, and vault items to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.EMAILS, JSON.stringify(sentEmails));
    } catch {
      // Ignore storage quota errors
    }
  }, [sentEmails]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.VAULT, JSON.stringify(vaultItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [vaultItems]);

  // Automatic hidden API lookup whenever playerId is 7..12 digits
  useEffect(() => {
    if (!/^\d{7,12}$/.test(playerId)) {
      setPlayerLookupState('idle');
      setPlayerProfile(null);
      return;
    }

    const controller = new AbortController();
    setPlayerLookupState('loading');

    const debounceTimer = window.setTimeout(async () => {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (apiKeyOverride) {
          headers['x-control-api-key'] = apiKeyOverride;
        }

        const response = await fetch('/api/player-lookup', {
          method: 'POST',
          headers,
          body: JSON.stringify({ id: playerId }),
          signal: controller.signal,
        });

        if (!response.ok) {
          if (!controller.signal.aborted) {
            setPlayerProfile(null);
            setPlayerLookupState('not_found');
          }
          return;
        }

        const payload = (await response.json()) as {
          status?: boolean;
          data?: PlayerProfileData;
        };

        if (!controller.signal.aborted) {
          if (payload.status && payload.data?.username) {
            setPlayerProfile(payload.data);
            setPlayerLookupState('found');
          } else {
            setPlayerProfile(null);
            setPlayerLookupState('not_found');
          }
        }
      } catch {
        if (!controller.signal.aborted) {
          setPlayerProfile(null);
          setPlayerLookupState('not_found');
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(debounceTimer);
      controller.abort();
    };
  }, [playerId, apiKeyOverride]);

  // Global 3-second left-click / touch hold detector anywhere on screen
  useEffect(() => {
    let isHolding = false;
    let startTime = 0;
    let startX = 0;
    let startY = 0;
    let rafId: number | null = null;

    const cancelHold = () => {
      if (!isHolding) return;
      isHolding = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      setHoldIndicator(null);
    };

    const tick = () => {
      if (!isHolding) return;
      const elapsed = Date.now() - startTime;

      if (elapsed >= HOLD_DURATION_MS) {
        cancelHold();
        setIsControlPanelOpen(true);
        return;
      }

      if (elapsed >= HOLD_FEEDBACK_DELAY_MS) {
        const progress =
          (elapsed - HOLD_FEEDBACK_DELAY_MS) /
          (HOLD_DURATION_MS - HOLD_FEEDBACK_DELAY_MS);
        setHoldIndicator({
          x: startX,
          y: startY,
          progress: Math.min(1, Math.max(0, progress)),
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || !e.isPrimary) return;
      if (isControlPanelOpen) return;

      isHolding = true;
      startTime = Date.now();
      startX = e.clientX;
      startY = e.clientY;
      rafId = window.requestAnimationFrame(tick);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isHolding) return;
      const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
      if (dist > MAX_HOLD_DRIFT_PX) {
        cancelHold();
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', cancelHold);
    window.addEventListener('pointercancel', cancelHold);
    window.addEventListener('blur', cancelHold);
    window.addEventListener('contextmenu', cancelHold);

    return () => {
      cancelHold();
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', cancelHold);
      window.removeEventListener('pointercancel', cancelHold);
      window.removeEventListener('blur', cancelHold);
      window.removeEventListener('contextmenu', cancelHold);
    };
  }, [isControlPanelOpen]);

  const handleRemoveSelectedItem = (itemId: string) => {
    setSelectedItems((prev) => {
      const copy = { ...prev };
      delete copy[itemId];
      return copy;
    });
  };

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending) return;

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle || !trimmedContent) {
      setFormError(
        'Por favor, completa el título y el contenido del correo antes de enviar.'
      );
      return;
    }

    if (!/^\d{7,12}$/.test(playerId)) {
      setFormError(
        'El ID de jugador destinado es obligatorio y debe contener entre 7 y 12 números.'
      );
      return;
    }

    const numericDiamonds = Math.max(0, Number.parseInt(diamonds, 10) || 0);

    const attachedItems = vaultItems
      .filter((item) => (selectedItems[item.id] ?? 0) > 0)
      .map((item) => ({
        id: item.id,
        name: item.name,
        quantity: selectedItems[item.id] ?? 0,
        image: item.image,
      }));

    const recipientLabel = playerProfile?.username
      ? `${playerProfile.username} (${playerId})`
      : playerId;

    const newEmail: SentEmail = {
      id: `mail-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: trimmedTitle,
      content: trimmedContent,
      playerId,
      playerNickname: playerProfile?.username,
      recipientUsername: settings.username.trim() || 'Desarrollador',
      items: attachedItems,
      gold: 0,
      diamonds: numericDiamonds,
      sentAt: new Date().toISOString(),
    };

    setFormError(null);
    setIsSending(true);

    sendTimerRef.current = window.setTimeout(() => {
      setSentEmails((prev) => [newEmail, ...prev]);
      setTitle('');
      setContent('');
      setDiamonds('0');
      setPlayerId('');
      setPlayerProfile(null);
      setPlayerLookupState('idle');
      setSelectedItems({});
      setIsSending(false);
      setSuccessModalRecipient(recipientLabel);
    }, 1000);
  };

  const handleDeleteAllEmails = () => {
    setSentEmails([]);
    setTitle('');
    setContent('');
    setDiamonds('0');
    setPlayerId('');
    setPlayerProfile(null);
    setPlayerLookupState('idle');
    setSelectedItems({});
    setFormError(null);
    showToast('Todos los correos electrónicos fueron eliminados');
  };

  const handleDeleteSingleEmail = (id: string) => {
    setSentEmails((prev) => prev.filter((mail) => mail.id !== id));
    showToast('Correo eliminado');
  };

  const handleSaveSettings = async (
    nextSettings: UserSettings,
    newApiKey?: string
  ) => {
    if (newApiKey) {
      const res = await fetch('/api/config/api-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: newApiKey }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        throw new Error(
          errBody.message || 'No se pudo actualizar la clave API.'
        );
      }
      setApiKeyOverride(newApiKey);
      try {
        sessionStorage.setItem(STORAGE_KEYS.API_KEY_OVERRIDE, newApiKey);
      } catch {
        // Ignore storage restrictions
      }
    }

    setSettings(nextSettings);
    setIsControlPanelOpen(false);
    showToast(
      newApiKey
        ? `Cambios y clave API guardados (${nextSettings.username})`
        : `Cambios guardados (${nextSettings.username})`
    );
  };

  const handleResetVault = () => {
    setVaultItems(DEFAULT_VAULT_ITEMS);
    showToast('Catálogo de artículos restaurado');
  };

  const radius = 13;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative min-h-screen bg-zinc-100 dark:bg-[#0b0c0f] text-zinc-900 dark:text-zinc-100 flex flex-col transition-colors">
      {/* Full-Screen Garena Office Background with Theme-Aware Scrim */}
      <div className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden">
        <img
          src="/assets/aistudio/images__1__85d16728.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-25 dark:opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-100/85 via-zinc-100/80 to-zinc-200/90 dark:from-[#0b0c0f]/80 dark:via-[#0b0c0f]/75 dark:to-[#0b0c0f]/92" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col">
        <TopBar
          settings={settings}
          sentCount={sentEmails.length}
          activeView={activeView}
          onToggleView={() =>
            setActiveView((prev) => (prev === 'compose' ? 'history' : 'compose'))
          }
          onOpenInbox={() => setIsInboxOpen(true)}
        />

        <main className="flex-1 pt-2">
          {activeView === 'compose' ? (
            <MailComposer
              title={title}
              content={content}
              diamonds={diamonds}
              playerId={playerId}
              playerLookupState={playerLookupState}
              playerProfile={playerProfile}
              selectedItems={selectedItems}
              vaultItems={vaultItems}
              isSending={isSending}
              onTitleChange={(val) => {
                setTitle(val);
                if (formError) setFormError(null);
              }}
              onContentChange={(val) => {
                setContent(val);
                if (formError) setFormError(null);
              }}
              onDiamondsChange={setDiamonds}
              onPlayerIdChange={(val) => {
                setPlayerId(val);
                if (formError) setFormError(null);
              }}
              onOpenItemPicker={() => setIsItemPickerOpen(true)}
              onRemoveItem={handleRemoveSelectedItem}
              onDeleteAllEmails={handleDeleteAllEmails}
              onSendEmail={handleSendEmail}
              formError={formError}
            />
          ) : (
            <section
              aria-label="Historial de correos"
              className="w-full max-w-[1040px] mx-auto px-4 sm:px-6 pb-8"
            >
              <div className="bg-white/95 dark:bg-[#111216]/95 backdrop-blur-md border border-zinc-200 dark:border-[#1f2128] rounded-xl p-5 sm:p-7 shadow-xl shadow-black/10 dark:shadow-2xl dark:shadow-black/60">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                  <div>
                    <h2 className="text-base sm:text-[17px] font-semibold text-zinc-900 dark:text-zinc-100">
                      Correos enviados ({sentEmails.length})
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      Bandeja de salida registrada para {settings.username}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {sentEmails.length > 0 && (
                      <button
                        type="button"
                        onClick={handleDeleteAllEmails}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-red-50 dark:bg-[#281215] border border-red-200 dark:border-[#5c1e24] text-red-700 dark:text-[#e57373] hover:bg-red-100 dark:hover:bg-[#38171b] transition-colors cursor-pointer"
                      >
                        Eliminar todos los correos electrónicos
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveView('compose')}
                      className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#34d399] hover:bg-[#2cc28b] text-[#052417] transition-colors cursor-pointer"
                    >
                      Redactar correo
                    </button>
                  </div>
                </div>

                {sentEmails.length === 0 ? (
                  <div className="py-12 flex flex-col items-center text-center">
                    <div className="w-11 h-11 rounded-xl bg-zinc-100 dark:bg-[#16181f] border border-zinc-200 dark:border-[#252834] flex items-center justify-center text-zinc-400 dark:text-zinc-500 mb-3">
                      <Mail className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                      No hay correos enviados
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      Usa el botón Redactar correo para enviar tu primer mensaje.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {sentEmails.map((mail) => (
                      <article
                        key={mail.id}
                        className="bg-zinc-50 dark:bg-[#0c0d10] border border-zinc-200 dark:border-[#22242d] rounded-lg p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                              {mail.title}
                            </h3>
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
                            onClick={() => handleDeleteSingleEmail(mail.id)}
                            aria-label="Eliminar correo"
                            className="p-1.5 rounded-lg text-zinc-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="mt-2.5 text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                          {mail.content}
                        </p>
                        <div className="mt-3 pt-2.5 border-t border-zinc-200 dark:border-[#1b1d25] flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                          <span>
                            Diamantes: {mail.diamonds.toLocaleString('es-ES')}
                          </span>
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
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </main>

        {/* Bottom Copyright Footer */}
        <footer className="w-full max-w-[1040px] mx-auto px-4 sm:px-6 pt-4 pb-8">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-md bg-white border border-zinc-200 dark:border-transparent shadow-xs flex items-center justify-center p-1.5 shrink-0">
              <img
                src="/assets/aistudio/_E8134560-A17E-475B-88A1-0DF4C52D3B1A__e20971d9.png"
                alt="Garena International"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain pointer-events-none"
              />
            </div>
            <div className="text-xs text-zinc-600 dark:text-[#7c808d] leading-relaxed">
              <p>Copyright © Garena International.</p>
              <p>
                Las marcas registradas pertenecen a sus respectivos
                propietarios. Todos los derechos reservados.
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* Modals */}
      <ItemPickerModal
        isOpen={isItemPickerOpen}
        vaultItems={vaultItems}
        selectedItems={selectedItems}
        onConfirmSelection={setSelectedItems}
        onClose={() => setIsItemPickerOpen(false)}
      />

      <SentMailsModal
        isOpen={isInboxOpen}
        emails={sentEmails}
        onDeleteEmail={handleDeleteSingleEmail}
        onDeleteAll={handleDeleteAllEmails}
        onClose={() => setIsInboxOpen(false)}
      />

      <ControlPanelModal
        isOpen={isControlPanelOpen}
        settings={settings}
        controlApiKeyOverride={apiKeyOverride}
        onSave={handleSaveSettings}
        onResetVault={handleResetVault}
        onClose={() => setIsControlPanelOpen(false)}
      />

      <SendSuccessModal
        isOpen={successModalRecipient !== null}
        recipientLabel={successModalRecipient || ''}
        onClose={() => setSuccessModalRecipient(null)}
      />

      {/* Subtle Hold Ring shown ONLY after 450ms of continuous left-click hold */}
      {holdIndicator && (
        <div
          aria-hidden="true"
          className="fixed z-[60] pointer-events-none -translate-x-1/2 -translate-y-1/2"
          style={{ left: holdIndicator.x, top: holdIndicator.y }}
        >
          <svg width="36" height="36" viewBox="0 0 36 36" className="-rotate-90">
            <circle
              cx="18"
              cy="18"
              r={radius}
              fill="rgba(17, 18, 22, 0.72)"
              stroke="rgba(255, 255, 255, 0.14)"
              strokeWidth="2.5"
            />
            <circle
              cx="18"
              cy="18"
              r={radius}
              fill="none"
              stroke="#34d399"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - holdIndicator.progress)}
            />
          </svg>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white dark:bg-[#161820] border border-zinc-200 dark:border-[#2b2f3c] text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm shadow-xl"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
