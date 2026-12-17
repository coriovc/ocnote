import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera,
  Cloud,
  Delete,
  Download,
  KeyRound,
  Lock,
  Moon,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useFlow } from '../context/FlowContext';
import type { FlowState } from '../types/flow';
import { resizeImageToDataUrl } from '../utils/image';
import { BottomSheet } from './BottomSheet';

const CURRENCIES = ['$', '€', 'Bs', 'S/', 'MXN'];
const PIN_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];

interface SettingsViewProps {
  onLock?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onLock }) => {
  const {
    state,
    syncKey,
    syncStatus,
    setSyncKey,
    syncNow,
    updateProfile,
    loadSampleData,
    clearAllData,
    importState,
  } = useFlow();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [isPinSheetOpen, setIsPinSheetOpen] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [syncKeyDraft, setSyncKeyDraft] = useState(syncKey);

  const showFeedback = (text: string, isError = false) => {
    setFeedback({ text, isError });
    window.setTimeout(() => setFeedback(null), 3500);
  };

  const handleExport = () => {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `ocnote-respaldo-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showFeedback('Respaldo JSON exportado correctamente.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as FlowState;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !parsed.profile ||
        !Array.isArray(parsed.reminders) ||
        !Array.isArray(parsed.clients)
      ) {
        showFeedback('El archivo JSON no tiene un formato válido de Ocnote.', true);
        return;
      }
      importState(parsed);
      showFeedback('Datos importados correctamente.');
    } catch {
      showFeedback('No se pudo leer el archivo JSON.', true);
    } finally {
      e.target.value = '';
    }
  };

  const handleLoadSample = () => {
    loadSampleData();
    setConfirmClear(false);
    showFeedback('Datos de ejemplo cargados.');
  };

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    clearAllData();
    setConfirmClear(false);
    showFeedback('Todos los datos han sido borrados.');
  };

  const initialLetter = (state.profile.name.trim()[0] || 'F').toUpperCase();

  return (
    <div className="flex min-h-full flex-col px-5 pt-2 pb-28">
      <header className="pt-2">
        <h1 className="text-[28px] font-extrabold tracking-[-0.03em] text-[#0A0A0A] dark:text-white">
          Ajustes y Datos
        </h1>
        <p className="mt-0.5 text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
          Offline-first · Sincronizado con tu nube
        </p>
      </header>

      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`mt-4 rounded-full px-4 py-2.5 text-center text-xs font-bold ${
              feedback.isError
                ? 'bg-rose-600 text-white'
                : 'bg-[#0A0A0A] text-[#CCFF00]'
            }`}
          >
            {feedback.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Profile Card */}
      <section className="mt-5 rounded-[24px] bg-[#F4F4F6] p-4 dark:bg-[#141416]">
        <div className="mb-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Cambiar foto de perfil"
              className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#CCFF00] text-lg font-extrabold text-[#0A0A0A] ring-2 ring-white dark:ring-[#141416]"
            >
              {state.profile.avatar ? (
                <img
                  src={state.profile.avatar}
                  alt={state.profile.name || 'Perfil'}
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                initialLetter
              )}
              <span className="absolute -right-0.5 -bottom-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#0A0A0A] text-[#CCFF00] ring-2 ring-[#F4F4F6]">
                <Camera className="h-3 w-3" />
              </span>
            </motion.button>
            <div>
              <h2 className="text-sm font-extrabold text-[#0A0A0A] dark:text-white">Perfil</h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Foto, nombre y moneda</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => avatarInputRef.current?.click()}
              className="rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#0A0A0A] dark:bg-[#222226] dark:text-white"
            >
              Cambiar foto
            </motion.button>
            {state.profile.avatar && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => {
                  updateProfile({ avatar: undefined });
                  showFeedback('Foto de perfil eliminada.');
                }}
                aria-label="Quitar foto de perfil"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#6B7280] hover:text-[#0A0A0A] dark:bg-[#222226] dark:text-[#9CA3AF] dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </motion.button>
            )}
          </div>

          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const dataUrl = await resizeImageToDataUrl(file);
                updateProfile({ avatar: dataUrl });
                showFeedback('Foto de perfil actualizada.');
              } catch {
                showFeedback('No se pudo cargar la imagen.', true);
              } finally {
                e.target.value = '';
              }
            }}
            className="hidden"
          />
        </div>

        <div className="flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
              Tu nombre
            </label>
            <input
              type="text"
              value={state.profile.name}
              onChange={(e) => updateProfile({ name: e.target.value })}
              placeholder="Tu nombre"
              className="w-full rounded-[16px] bg-white px-4 py-2.5 text-sm font-semibold text-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#0A0A0A] dark:bg-[#1E1E22] dark:text-white dark:focus:ring-[#CCFF00]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
              Moneda por defecto
            </label>
            <div className="flex flex-wrap gap-2">
              {CURRENCIES.map((curr) => {
                const active = state.profile.currency === curr;
                return (
                  <motion.button
                    key={curr}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => updateProfile({ currency: curr })}
                    className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition-colors ${
                      active
                        ? 'bg-[#0A0A0A] text-[#CCFF00] dark:bg-[#CCFF00] dark:text-[#0A0A0A]'
                        : 'bg-white text-[#0A0A0A] hover:bg-white/80 dark:bg-[#1E1E22] dark:text-white'
                    }`}
                  >
                    {curr}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Dark Mode */}
      <section className="mt-4 rounded-[24px] border border-black/[0.07] bg-white p-4 dark:border-white/[0.08] dark:bg-[#141416]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F4F6] text-[#0A0A0A] dark:bg-[#222226] dark:text-[#CCFF00]">
              <Moon className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#0A0A0A] dark:text-white">
                Modo oscuro
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {state.profile.theme === 'dark' ? 'Negro profundo activo' : 'Modo claro activo'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              updateProfile({ theme: state.profile.theme === 'dark' ? 'light' : 'dark' })
            }
            aria-label="Activar o desactivar modo oscuro"
            className={`h-6 w-11 rounded-full p-0.5 transition-colors ${
              state.profile.theme === 'dark' ? 'bg-[#CCFF00]' : 'bg-[#D1D5DB]'
            }`}
          >
            <div
              className={`h-5 w-5 rounded-full transition-transform ${
                state.profile.theme === 'dark'
                  ? 'translate-x-5 bg-[#0A0A0A]'
                  : 'translate-x-0 bg-white'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Security PIN */}
      <section className="mt-4 rounded-[24px] border border-black/[0.07] bg-white p-4 dark:border-white/[0.08] dark:bg-[#141416]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F4F6] text-[#0A0A0A] dark:bg-[#222226] dark:text-white">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#0A0A0A] dark:text-white">
                PIN de seguridad
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {(state.profile.pinEnabled ?? true)
                  ? 'Bloqueo de 4 dígitos activo'
                  : 'Bloqueo desactivado'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => updateProfile({ pinEnabled: !(state.profile.pinEnabled ?? true) })}
            aria-label="Activar o desactivar PIN"
            className={`h-6 w-11 rounded-full p-0.5 transition-colors ${
              (state.profile.pinEnabled ?? true) ? 'bg-[#0A0A0A]' : 'bg-[#D1D5DB]'
            }`}
          >
            <div
              className={`h-5 w-5 rounded-full transition-transform ${
                (state.profile.pinEnabled ?? true)
                  ? 'translate-x-5 bg-[#CCFF00]'
                  : 'translate-x-0 bg-white'
              }`}
            />
          </button>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setNewPin('');
              setIsPinSheetOpen(true);
            }}
            className="flex items-center justify-center gap-1.5 rounded-full bg-[#CCFF00] py-2.5 text-xs font-extrabold text-[#0A0A0A]"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Cambiar PIN
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={!(state.profile.pinEnabled ?? true) || !onLock}
            onClick={onLock}
            className="flex items-center justify-center gap-1.5 rounded-full bg-[#0A0A0A] py-2.5 text-xs font-extrabold text-white disabled:opacity-40 dark:bg-[#222226]"
          >
            <Lock className="h-3.5 w-3.5" />
            Bloquear ahora
          </motion.button>
        </div>
      </section>

      {/* Cloud Sync (SQLite on Spaceship) */}
      <section className="mt-4 rounded-[24px] border border-black/[0.07] bg-white p-4 dark:border-white/[0.08] dark:bg-[#141416]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F4F6] text-[#0A0A0A] dark:bg-[#222226] dark:text-white">
              <Cloud className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#0A0A0A] dark:text-white">
                Base de datos en la nube
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {syncStatus === 'synced'
                  ? 'Sincronizado en tiempo real'
                  : syncStatus === 'syncing'
                    ? 'Sincronizando...'
                    : syncStatus === 'offline'
                      ? 'Sin conexión (modo offline)'
                      : 'Solo local (error de conexión)'}
              </p>
            </div>
          </div>

          <span
            className={`h-2.5 w-2.5 rounded-full ${
              syncStatus === 'synced'
                ? 'bg-emerald-500'
                : syncStatus === 'syncing'
                  ? 'bg-[#CCFF00]'
                  : syncStatus === 'offline'
                    ? 'bg-[#9CA3AF]'
                    : 'bg-rose-500'
            }`}
          />
        </div>

        <div className="mt-3 flex flex-col gap-2">
          <label className="text-[11px] font-bold text-[#6B7280] dark:text-[#9CA3AF]">
            Clave de sincronización (usa la misma en otros dispositivos)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={syncKeyDraft}
              onChange={(e) => setSyncKeyDraft(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
              placeholder="Ej. victor-main"
              className="min-w-0 flex-1 rounded-[16px] bg-[#F4F4F6] px-3.5 py-2 text-xs font-bold text-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#0A0A0A] dark:bg-[#1E1E22] dark:text-white dark:focus:ring-[#CCFF00]"
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                if (syncKeyDraft.trim().length < 3) {
                  showFeedback('La clave debe tener al menos 3 caracteres.', true);
                  return;
                }
                setSyncKey(syncKeyDraft.trim());
                showFeedback('Clave aplicada. Sincronizando datos...');
              }}
              className="rounded-full bg-[#0A0A0A] px-3.5 py-2 text-xs font-extrabold text-white dark:bg-[#CCFF00] dark:text-[#0A0A0A]"
            >
              Conectar
            </motion.button>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            void syncNow();
            showFeedback('Sincronización ejecutada.');
          }}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#F4F4F6] py-2 text-xs font-extrabold text-[#0A0A0A] dark:bg-[#222226] dark:text-white"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
          Sincronizar ahora
        </motion.button>
      </section>

      {/* Backup JSON */}
      <section className="mt-4 rounded-[24px] border border-black/[0.07] bg-white p-4 dark:border-white/[0.08] dark:bg-[#141416]">
        <h2 className="text-sm font-extrabold text-[#0A0A0A] dark:text-white">Respaldo en JSON</h2>
        <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          Exporta tus recordatorios y clientes o restaura desde un archivo.
        </p>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleExport}
            className="flex items-center justify-center gap-1.5 rounded-full bg-[#CCFF00] py-2.5 text-xs font-extrabold text-[#0A0A0A]"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar .json
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-full bg-[#0A0A0A] py-2.5 text-xs font-extrabold text-white dark:bg-[#222226]"
          >
            <Upload className="h-3.5 w-3.5" />
            Importar .json
          </motion.button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </section>

      {/* Sample / Reset */}
      <section className="mt-4 rounded-[24px] bg-[#F4F4F6] p-4 dark:bg-[#141416]">
        <h2 className="text-sm font-extrabold text-[#0A0A0A] dark:text-white">Datos de ejemplo</h2>
        <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          Restaura los 3 recordatorios y 3 clientes de muestra o limpia la app.
        </p>

        <div className="mt-3.5 flex flex-col gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleLoadSample}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-2.5 text-xs font-extrabold text-[#0A0A0A] dark:bg-[#222226] dark:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Cargar datos de ejemplo
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleClear}
            className={`flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-extrabold transition-colors ${
              confirmClear
                ? 'bg-rose-600 text-white'
                : 'bg-white text-rose-600 dark:bg-[#222226]'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            {confirmClear ? 'Toca de nuevo para confirmar borrado' : 'Borrar todos los datos'}
          </motion.button>
        </div>
      </section>

      {/* Footer */}
      <div className="mt-6 flex items-center justify-center gap-2 text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
        <span>Ocnote - by ocor</span>
      </div>

      {/* Change PIN Sheet */}
      <BottomSheet
        open={isPinSheetOpen}
        onClose={() => setIsPinSheetOpen(false)}
        title="Nuevo PIN de 4 dígitos"
      >
        <div className="flex flex-col items-center gap-5">
          <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            Al completar los 4 dígitos se guardará automáticamente.
          </p>

          <div className="flex items-center gap-4">
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < newPin.length;
              return (
                <div
                  key={idx}
                  className={`h-4 w-4 rounded-full border-2 transition-colors ${
                    filled
                      ? 'border-[#0A0A0A] bg-[#CCFF00] dark:border-[#CCFF00]'
                      : 'border-[#D1D5DB] bg-transparent dark:border-white/25'
                  }`}
                />
              );
            })}
          </div>

          <div className="grid w-full max-w-[270px] grid-cols-3 gap-2.5">
            {PIN_KEYS.map((key, idx) => {
              if (key === '') return <div key={`empty-${idx}`} />;
              if (key === 'back') {
                return (
                  <motion.button
                    key="back"
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => setNewPin((prev) => prev.slice(0, -1))}
                    className="flex h-13 items-center justify-center rounded-[16px] bg-[#F4F4F6] text-[#0A0A0A] dark:bg-[#222226] dark:text-white"
                  >
                    <Delete className="h-5 w-5" />
                  </motion.button>
                );
              }
              return (
                <motion.button
                  key={key}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => {
                    if (newPin.length >= 4) return;
                    const next = `${newPin}${key}`;
                    setNewPin(next);
                    if (next.length === 4) {
                      updateProfile({ pin: next, pinEnabled: true });
                      setIsPinSheetOpen(false);
                      showFeedback('PIN de seguridad actualizado.');
                    }
                  }}
                  className="flex h-13 items-center justify-center rounded-[16px] bg-[#F4F4F6] text-xl font-bold text-[#0A0A0A] active:bg-[#CCFF00] dark:bg-[#222226] dark:text-white dark:active:bg-[#CCFF00] dark:active:text-[#0A0A0A]"
                >
                  {key}
                </motion.button>
              );
            })}
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
