import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { Archive, Check, RotateCcw, Trash2 } from 'lucide-react';
import type { Reminder } from '../types/flow';

interface SwipeableCardProps {
  reminder: Reminder;
  isArchivedView: boolean;
  onToggle: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
}

export const SwipeableCard: React.FC<SwipeableCardProps> = ({
  reminder,
  isArchivedView,
  onToggle,
  onArchive,
  onRestore,
  onDelete,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [isExiting, setIsExiting] = useState(false);

  const actionOpacity = useTransform(x, [-110, -24, 0], [1, 0.55, 0]);
  const iconScale = useTransform(x, [-140, -60, 0], [1.08, 0.95, 0.8]);

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: { offset: { x: number }; velocity: { x: number } }
  ) => {
    const width = containerRef.current?.offsetWidth ?? 360;
    const threshold = width * 0.35;
    const shouldArchive =
      info.offset.x < -threshold || (info.velocity.x < -650 && info.offset.x < -48);

    if (shouldArchive) {
      setIsExiting(true);
      animate(x, -(width + 48), {
        type: 'spring',
        stiffness: 480,
        damping: 36,
        onComplete: () => onArchive(reminder.id),
      });
    } else {
      animate(x, 0, {
        type: 'spring',
        stiffness: 480,
        damping: 34,
      });
    }
  };

  return (
    <motion.div
      ref={containerRef}
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginBottom: 0, overflow: 'hidden' }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-[24px]"
    >
      {/* Background revealed on left swipe */}
      {!isArchivedView && (
        <motion.div
          style={{ opacity: actionOpacity }}
          className="absolute inset-0 flex items-center justify-end rounded-[24px] bg-[#CCFF00] px-6"
        >
          <motion.div
            style={{ scale: iconScale }}
            className="flex flex-col items-center gap-1 text-[#0A0A0A]"
          >
            <Archive className="h-5 w-5 stroke-[2.2]" />
            <span className="text-xs font-bold tracking-tight">Archivar</span>
          </motion.div>
        </motion.div>
      )}

      {/* Foreground Card */}
      <motion.div
        style={{ x: isArchivedView ? 0 : x }}
        drag={isArchivedView || isExiting ? false : 'x'}
        dragDirectionLock
        dragConstraints={{ left: -280, right: 0 }}
        dragElastic={{ left: 0.35, right: 0.04 }}
        onDragEnd={handleDragEnd}
        whileTap={isArchivedView ? undefined : { scale: 0.985 }}
        className={`relative z-10 flex select-none items-start gap-3.5 rounded-[24px] border p-4 transition-colors ${
          reminder.completed
            ? 'border-transparent bg-[#F4F4F6] dark:bg-[#141416]'
            : 'border-black/[0.07] bg-white shadow-[0_2px_10px_rgba(10,10,10,0.03)] dark:border-white/[0.08] dark:bg-[#141416]'
        }`}
      >
        <motion.button
          type="button"
          whileTap={{ scale: 0.85 }}
          onClick={() => onToggle(reminder.id)}
          aria-label={reminder.completed ? 'Marcar como pendiente' : 'Marcar como completado'}
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
            reminder.completed
              ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white dark:border-[#CCFF00] dark:bg-[#CCFF00] dark:text-[#0A0A0A]'
              : 'border-[#D1D5DB] bg-white hover:border-[#0A0A0A] dark:border-white/25 dark:bg-transparent dark:hover:border-[#CCFF00]'
          }`}
        >
          {reminder.completed && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
        </motion.button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <p
              className={`text-[15px] font-bold leading-snug tracking-[-0.015em] ${
                reminder.completed
                  ? 'text-[#6B7280] line-through dark:text-[#6B7280]'
                  : 'text-[#0A0A0A] dark:text-white'
              }`}
            >
              {reminder.title}
              {reminder.time ? (
                <span className="font-semibold text-[#0A0A0A]/80 dark:text-white/75">
                  {' '}
                  — {reminder.time}
                </span>
              ) : null}
            </p>
          </div>

          {reminder.priority === 'Urgente' && (
            <div className="mt-1.5">
              <span className="inline-flex items-center rounded-full bg-[#F4F4F6] px-2.5 py-0.5 text-[11px] font-bold text-[#0A0A0A] dark:bg-[#CCFF00]/15 dark:text-[#CCFF00]">
                Urgente
              </span>
            </div>
          )}

          {reminder.description && (
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280] dark:text-[#9CA3AF]">
              {reminder.description}
            </p>
          )}

          {isArchivedView && (
            <div className="mt-3 flex items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onRestore(reminder.id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00] px-3.5 py-1.5 text-xs font-bold text-[#0A0A0A]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restaurar
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onDelete(reminder.id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] px-3.5 py-1.5 text-xs font-bold text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Eliminar
              </motion.button>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
