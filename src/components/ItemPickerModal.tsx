import { Minus, Plus, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SelectedItemMap, VaultItem } from '../types';

interface ItemPickerModalProps {
  isOpen: boolean;
  vaultItems: VaultItem[];
  selectedItems: SelectedItemMap;
  onConfirmSelection: (nextSelection: SelectedItemMap) => void;
  onClose: () => void;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function ItemPickerModal({
  isOpen,
  vaultItems,
  selectedItems,
  onConfirmSelection,
  onClose,
}: ItemPickerModalProps) {
  const [search, setSearch] = useState('');
  const [draftSelection, setDraftSelection] = useState<SelectedItemMap>({});

  useEffect(() => {
    if (isOpen) {
      setDraftSelection({ ...selectedItems });
      setSearch('');
    }
  }, [isOpen, selectedItems]);

  if (!isOpen) return null;

  const normalizedQuery = normalizeText(search);
  const hasQuery = normalizedQuery.length > 0;
  const isShowAllCommand = normalizedQuery === 'modga';

  const filtered = !hasQuery
    ? []
    : isShowAllCommand
      ? vaultItems
      : vaultItems.filter((item) => {
          const matchesName = normalizeText(item.name).includes(normalizedQuery);
          const matchesCategory =
            normalizeText(item.category).includes(normalizedQuery);
          const matchesKeyword = item.keywords.some((kw) =>
            normalizeText(kw).includes(normalizedQuery)
          );
          return matchesName || matchesCategory || matchesKeyword;
        });

  const totalSelectedCount = Object.values(draftSelection).reduce(
    (sum, qty) => sum + qty,
    0
  );

  const handleToggleItem = (item: VaultItem) => {
    setDraftSelection((prev) => {
      const current = prev[item.id] ?? 0;
      if (current > 0) {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      }
      return { ...prev, [item.id]: 1 };
    });
  };

  const handleAdjustQuantity = (
    e: React.MouseEvent,
    item: VaultItem,
    delta: number
  ) => {
    e.stopPropagation();
    setDraftSelection((prev) => {
      const current = prev[item.id] ?? 0;
      const next = Math.max(0, Math.min(item.stock, current + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      }
      return { ...prev, [item.id]: next };
    });
  };

  const handleConfirm = () => {
    onConfirmSelection(draftSelection);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/75 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Seleccione artículos para enviar por correo"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[700px] bg-white dark:bg-[#0e0f13] border border-zinc-200 dark:border-[#222530] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-[#1c1f28] flex items-center justify-between gap-4">
          <h3 className="text-base sm:text-[17px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
            Seleccione artículos para enviar por correo
          </h3>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="px-3 py-1 rounded-full bg-zinc-100 dark:bg-[#15171e] border border-zinc-200 dark:border-[#272b38] text-xs font-medium text-zinc-700 dark:text-zinc-300 tabular-nums">
              {totalSelectedCount} seleccionados
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar selector"
              className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-[#15171e] border border-zinc-200 dark:border-[#272b38] hover:border-zinc-300 dark:hover:border-[#383d4f] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Instruction Box + Search Input */}
        <div className="px-6 pt-4 pb-3 space-y-3 border-b border-zinc-200 dark:border-[#181b23]">
          <div className="rounded-lg bg-zinc-50 dark:bg-[#14161d] border border-zinc-200 dark:border-[#222531] border-l-2 border-l-[#6f85f7] px-4 py-3 text-xs sm:text-[13px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
            Pulsa cualquier artículo para añadirlo. Vuelve a pulsarlo para
            eliminarlo. Ajusta las cantidades con - / + antes de confirmar.
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre o ID..."
              className="w-full bg-zinc-50 dark:bg-[#0b0c10] border border-zinc-300 dark:border-[#222530] focus:border-[#6f85f7] dark:focus:border-[#4b5675] focus:outline-none rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 transition-colors"
            />
          </div>
        </div>

        {/* Item List (hidden unless user types a query or MODGA) */}
        <div className="flex-1 overflow-y-auto divide-y divide-zinc-200 dark:divide-[#181a22] px-6 py-1">
          {!hasQuery ? (
            <div className="py-14 text-center">
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Escribe el nombre de un artículo para buscarlo
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-1">
                Los resultados aparecerán aquí conforme escribas.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No se encontraron artículos para "{search}".
            </div>
          ) : (
            filtered.map((item) => {
              const qty = draftSelection[item.id] ?? 0;
              const isSelected = qty > 0;

              return (
                <div
                  key={item.id}
                  onClick={() => handleToggleItem(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleToggleItem(item);
                    }
                  }}
                  className={`py-3 px-2 -mx-2 rounded-lg flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50 dark:bg-[#151925]'
                      : 'hover:bg-zinc-50 dark:hover:bg-[#13151b]'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-lg bg-zinc-900 dark:bg-[#15171e] border border-zinc-300 dark:border-[#252834] overflow-hidden shrink-0 flex items-center justify-center">
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] font-mono tracking-wider text-zinc-500 dark:text-zinc-400 mt-0.5 uppercase">
                        {item.category}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {!isSelected ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleItem(item);
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-[#15171e] border border-zinc-300 dark:border-[#2a2d3a] hover:border-zinc-400 dark:hover:border-[#3e4356] text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer"
                      >
                        Agregar
                      </button>
                    ) : (
                      <div
                        className="flex items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={(e) => handleAdjustQuantity(e, item, -1)}
                          aria-label={`Disminuir cantidad de ${item.name}`}
                          className="w-7 h-7 rounded-md bg-white dark:bg-[#1a1d27] border border-zinc-300 dark:border-[#2f3446] hover:border-zinc-400 dark:hover:border-[#4b5370] text-zinc-800 dark:text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleAdjustQuantity(e, item, 1)}
                          aria-label={`Aumentar cantidad de ${item.name}`}
                          className="w-7 h-7 rounded-md bg-white dark:bg-[#1a1d27] border border-zinc-300 dark:border-[#2f3446] hover:border-zinc-400 dark:hover:border-[#4b5370] text-zinc-800 dark:text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-zinc-200 dark:border-[#1c1f28] bg-zinc-50 dark:bg-[#0d0e12] flex items-center justify-between gap-4">
          <span className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 tabular-nums">
            {totalSelectedCount} seleccionados
          </span>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#7085f6] hover:bg-[#5e74eb] text-white transition-colors cursor-pointer"
            >
              Agregar seleccionado
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
