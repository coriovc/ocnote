import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useFlow } from '../context/FlowContext';
import { BottomSheet } from './BottomSheet';

interface NewReminderSheetProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (title: string) => void;
}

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

export const NewReminderSheet: React.FC<NewReminderSheetProps> = ({
  open,
  onClose,
  onCreated,
}) => {
  const { addReminder } = useFlow();
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [description, setDescription] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [isToday, setIsToday] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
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
    onClose();
    onCreated?.(createdTitle);
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Nuevo recordatorio">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
            Título
          </label>
          <input
            type="text"
            required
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
  );
};
