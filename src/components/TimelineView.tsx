import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Plus, Search, Sparkles, Undo2 } from 'lucide-react';
import { useFlow } from '../context/FlowContext';
import type { TimelineFilter } from '../types/flow';
import { SwipeableCard } from './SwipeableCard';
import { BottomSheet } from './BottomSheet';

const FILTERS: { id: TimelineFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'today', label: 'Hoy' },
  { id: 'archived', label: 'Archivados' },
];

const formatTime24To12 = (value: string): string | undefined => {
  if (!value) return undefined;
  const [hStr, mStr] = value.split(':');
  const h = Number.parseInt(hStr ?? '', 10);
  const m = Number.parseInt(mStr ?? '', 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return undefined;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
};

export const TimelineView: React.FC = () => {
  const { state, addReminder, toggleReminder, archiveReminder, restoreReminder, deleteReminder } =
    useFlow();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  // Undo toast state
  const [undoItem, setUndoItem] = useState<{ id: string; title: string } | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  // Quick-add form state
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [description, setDescription] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [isToday, setIsToday] = useState(true);
  const [addedToast, setAddedToast] = useState<string | null>(null);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    };
  }, []);

  const handleArchive = (id: string) => {
    const target = state.reminders.find((r) => r.id === id);
    archiveReminder(id);
    if (target) {
      setUndoItem({ id: target.id, title: target.title });
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = window.setTimeout(() => {
        setUndoItem(null);
      }, 4000);
    }
  };

  const handleUndo = () => {
    if (!undoItem) return;
    restoreReminder(undoItem.id);
    setUndoItem(null);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
  };

  const filteredReminders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.reminders.filter((item) => {
      if (filter === 'archived') {
        if (!item.archived) return false;
      } else if (filter === 'today') {
        if (item.archived || !item.isToday) return false;
      } else {
        if (item.archived) return false;
      }

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.description?.toLowerCase().includes(q) ?? false) ||
        (item.time?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.reminders, filter, query]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const createdTitle = title.trim();
    addReminder({
      title: createdTitle,
      time: formatTime24To12(time),
      description: description.trim() || undefined,
      priority: isUrgent ? 'Urgente' : undefined,
      isToday,
    });
    setTitle('');
    setTime('');
    setDescription('');
    setIsUrgent(false);
    setIsToday(true);
    setIsSheetOpen(false);
    setAddedToast(createdTitle);
    if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => {
      setAddedToast(null);
    }, 2600);
  };

  const userName = state.profile.name.trim() || 'Victor';
  const initialLetter = (userName[0] || 'V').toUpperCase();

  const hour = new Date().getHours();
  const [greetingLine1, greetingLine2] =
    hour >= 5 && hour < 12
      ? ['Buenos', 'días,']
      : hour >= 12 && hour < 19
        ? ['Buenas', 'tardes,']
        : ['Buenas', 'noches,'];

  return (
    <div className="relative h-full w-full">
      <div className="h-full overflow-y-auto no-scrollbar px-5 pt-2 pb-28">
      {/* Header */}
      <header className="flex items-start justify-between gap-4 pt-2">
        <h1 className="text-[36px] font-semibold leading-[1.04] tracking-[-0.04em] text-[#0A0A0A] dark:text-white">
          <span className="block">{greetingLine1}</span>
          <span className="block">{greetingLine2}</span>
          <span className="block font-bold">{userName}</span>
        </h1>
        <div className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#CCFF00] text-sm font-extrabold text-[#0A0A0A] ring-2 ring-[#0A0A0A]/5 dark:ring-white/10">
          {state.profile.avatar ? (
            <img
              src={state.profile.avatar}
              alt={userName}
              className="h-full w-full object-cover"
            />
          ) : (
            initialLetter
          )}
        </div>
      </header>

      {/* Instant Search */}
      <div className="mt-4">
        <div className="flex items-center gap-2.5 rounded-full bg-[#F4F4F6] px-4 py-2.5 dark:bg-[#141416]">
          <Search className="h-4 w-4 shrink-0 text-[#6B7280] dark:text-[#9CA3AF]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar recordatorios..."
            className="w-full bg-transparent text-sm font-medium text-[#0A0A0A] placeholder:text-[#6B7280] focus:outline-none dark:text-white dark:placeholder:text-[#9CA3AF]"
          />
        </div>
      </div>

      {/* Filter Pills */}
      <div className="mt-3.5 flex items-center gap-2">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <motion.button
              key={f.id}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                active
                  ? 'border border-[#0A0A0A] bg-white text-[#0A0A0A] dark:border-[#CCFF00] dark:bg-[#CCFF00] dark:text-[#0A0A0A]'
                  : 'border border-transparent bg-[#F4F4F6] text-[#6B7280] hover:text-[#0A0A0A] dark:bg-[#141416] dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              {f.label}
            </motion.button>
          );
        })}
      </div>

      {/* Section Title */}
      <div className="mt-5 mb-3 flex items-center justify-between">
        <h2 className="text-[22px] font-extrabold tracking-[-0.03em] text-[#0A0A0A] dark:text-white">
          {filter === 'archived'
            ? 'Archivados'
            : filter === 'today'
              ? 'Tu día de hoy'
              : 'Tus recordatorios'}
        </h2>
        <span className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
          {filteredReminders.length} {filteredReminders.length === 1 ? 'nota' : 'notas'}
        </span>
      </div>

      {/* List */}
      <div className="flex flex-col gap-3">
        <AnimatePresence mode="popLayout">
          {filteredReminders.length > 0 ? (
            filteredReminders.map((reminder) => (
              <SwipeableCard
                key={reminder.id}
                reminder={reminder}
                isArchivedView={filter === 'archived'}
                onToggle={toggleReminder}
                onArchive={handleArchive}
                onRestore={restoreReminder}
                onDelete={deleteReminder}
              />
            ))
          ) : (
            <motion.div
              key="empty-timeline"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="mt-6 flex flex-col items-center justify-center rounded-[24px] bg-[#F4F4F6] px-6 py-10 text-center dark:bg-[#141416]"
            >
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#0A0A0A] shadow-sm dark:bg-[#222226] dark:text-[#CCFF00]">
                <Sparkles className="h-5 w-5" />
              </div>
              <p className="text-sm font-bold text-[#0A0A0A] dark:text-white">
                {filter === 'archived' ? 'No hay notas archivadas' : 'Todo al día'}
              </p>
              <p className="mt-1 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {filter === 'archived'
                  ? 'Desliza una tarjeta a la izquierda para archivarla.'
                  : 'Toca el botón + para crear un nuevo recordatorio.'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Floating Action Button */}
      <div className="pointer-events-none absolute inset-x-0 bottom-24 z-20 flex items-center justify-end gap-2.5 px-5">
        <span className="rounded-full bg-white/95 px-3 py-1.5 text-right text-[11px] font-bold leading-tight text-[#0A0A0A] shadow-sm dark:bg-[#141416] dark:text-white dark:ring-1 dark:ring-white/10">
          Agregar nota o
          <br />
          recordatorio
        </span>
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          whileHover={{ scale: 1.04 }}
          onClick={() => setIsSheetOpen(true)}
          aria-label="Agregar nota o recordatorio"
          className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#CCFF00] text-[#0A0A0A] shadow-[0_10px_28px_rgba(204,255,0,0.45)] ring-1 ring-black/5"
        >
          <Plus className="h-6 w-6 stroke-[2.5]" />
        </motion.button>
      </div>

      {/* Added Toast (Top) */}
      <AnimatePresence>
        {addedToast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-x-0 top-3 z-40 flex justify-center px-5"
          >
            <div className="flex max-w-[360px] items-center gap-2 rounded-full bg-[#0A0A0A] px-4 py-2.5 text-xs font-bold text-white shadow-lg">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#CCFF00]" />
              <span className="truncate">Nota agregada: {addedToast}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Undo Toast */}
      <AnimatePresence>
        {undoItem && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 350, damping: 30 }}
            className="absolute inset-x-0 bottom-24 z-40 flex justify-center px-5"
          >
            <div className="flex w-full max-w-[390px] items-center justify-between gap-3 rounded-full bg-[#0A0A0A] px-4 py-3 text-white shadow-xl">
              <span className="truncate text-xs font-semibold">
                Archivado: <span className="text-white/80">{undoItem.title}</span>
              </span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={handleUndo}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#CCFF00] px-3 py-1 text-xs font-extrabold text-[#0A0A0A]"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Deshacer
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Create Bottom Sheet */}
      <BottomSheet
        open={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        title="Nuevo recordatorio"
      >
        <form onSubmit={handleCreate} className="flex flex-col gap-3.5">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
              Título
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Reunión con Eber"
              className="w-full rounded-[16px] bg-[#F4F4F6] px-4 py-3 text-sm font-semibold text-[#0A0A0A] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#0A0A0A] dark:bg-[#1E1E22] dark:text-white dark:placeholder:text-[#9CA3AF] dark:focus:ring-[#CCFF00]"
            />
          </div>

          <div className="flex flex-col gap-3">
            <div className="w-full">
              <label className="mb-1.5 block text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
                Hora (opcional)
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="h-[46px] w-full min-w-0 appearance-none rounded-[16px] bg-[#F4F4F6] px-4 text-sm font-semibold text-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#0A0A0A] dark:bg-[#1E1E22] dark:text-white dark:focus:ring-[#CCFF00] dark:[color-scheme:dark]"
              />
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setIsUrgent((v) => !v)}
              className={`flex h-[44px] w-full items-center justify-center rounded-full px-4 text-xs font-bold transition-colors ${
                isUrgent
                  ? 'bg-[#0A0A0A] text-[#CCFF00] dark:bg-[#CCFF00] dark:text-[#0A0A0A]'
                  : 'bg-[#F4F4F6] text-[#6B7280] dark:bg-[#1E1E22] dark:text-[#9CA3AF]'
              }`}
            >
              {isUrgent ? 'Prioridad: Urgente' : 'Marcar como Urgente'}
            </motion.button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
              Descripción breve (opcional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Notas o detalles..."
              className="w-full resize-none rounded-[16px] bg-[#F4F4F6] px-4 py-3 text-sm font-medium text-[#0A0A0A] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#0A0A0A] dark:bg-[#1E1E22] dark:text-white dark:placeholder:text-[#9CA3AF] dark:focus:ring-[#CCFF00]"
            />
          </div>

          <div className="flex items-center justify-between rounded-[16px] bg-[#F4F4F6] px-4 py-2.5 dark:bg-[#1E1E22]">
            <span className="text-xs font-bold text-[#0A0A0A] dark:text-white">
              Mostrar en filtro "Hoy"
            </span>
            <button
              type="button"
              onClick={() => setIsToday((v) => !v)}
              className={`h-6 w-11 rounded-full p-0.5 transition-colors ${
                isToday ? 'bg-[#0A0A0A] dark:bg-[#CCFF00]' : 'bg-[#D1D5DB] dark:bg-white/20'
              }`}
            >
              <div
                className={`h-5 w-5 rounded-full transition-transform ${
                  isToday
                    ? 'translate-x-5 bg-[#CCFF00] dark:bg-[#0A0A0A]'
                    : 'translate-x-0 bg-white'
                }`}
              />
            </button>
          </div>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.97 }}
            className="mt-1 w-full rounded-full bg-[#CCFF00] py-3.5 text-sm font-extrabold text-[#0A0A0A] shadow-sm"
          >
            Guardar recordatorio
          </motion.button>
        </form>
      </BottomSheet>
      </div>
    </div>
  );
};
