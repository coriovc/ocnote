import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Sparkles, Undo2 } from 'lucide-react';
import { useFlow } from '../context/FlowContext';
import type { TimelineFilter } from '../types/flow';
import { SwipeableCard } from './SwipeableCard';

const FILTERS: { id: TimelineFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'today', label: 'Hoy' },
  { id: 'archived', label: 'Archivados' },
];

export const TimelineView: React.FC = () => {
  const { state, toggleReminder, archiveReminder, restoreReminder, deleteReminder } = useFlow();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TimelineFilter>('all');

  // Undo toast state
  const [undoItem, setUndoItem] = useState<{ id: string; title: string } | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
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
                    : 'Toca el botón + del centro para crear un nuevo recordatorio.'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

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
              <div className="flex w-full max-w-[390px] items-center justify-between gap-3 rounded-full bg-[#0A0A0A] px-4 py-3 text-white shadow-xl dark:ring-1 dark:ring-white/10">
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
      </div>
    </div>
  );
};
