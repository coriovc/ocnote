import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, CheckCircle2, ChevronDown, History, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Client } from '../types/flow';
import { formatMoney, getClientPending } from '../context/FlowContext';
import { resizeImageToDataUrl } from '../utils/image';

interface ClientCardProps {
  client: Client;
  currency: string;
  defaultExpanded?: boolean;
  onOpenPayment: (client: Client) => void;
  onCollectAll: (clientId: string) => void;
  onAddJob: (clientId: string, description: string, amount: number) => void;
  onDeleteJob: (clientId: string, jobId: string) => void;
  onUpdateAvatar: (clientId: string, avatar?: string) => void;
  onEditClient: (client: Client) => void;
}

const formatShortDate = (iso: string): string => {
  try {
    return new Date(iso).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
    });
  } catch {
    return '';
  }
};

export const ClientCard: React.FC<ClientCardProps> = ({
  client,
  currency,
  defaultExpanded = false,
  onOpenPayment,
  onCollectAll,
  onAddJob,
  onDeleteJob,
  onUpdateAvatar,
  onEditClient,
}) => {
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [showHistory, setShowHistory] = useState(false);
  const [addingJob, setAddingJob] = useState(false);
  const [confirmCollect, setConfirmCollect] = useState(false);
  const [confirmDeleteJobId, setConfirmDeleteJobId] = useState<string | null>(null);

  const [jobDesc, setJobDesc] = useState('');
  const [jobAmount, setJobAmount] = useState('');

  const pending = getClientPending(client);

  useEffect(() => {
    if (!confirmCollect) return;
    const t = window.setTimeout(() => setConfirmCollect(false), 3000);
    return () => window.clearTimeout(t);
  }, [confirmCollect]);

  useEffect(() => {
    if (!confirmDeleteJobId) return;
    const t = window.setTimeout(() => setConfirmDeleteJobId(null), 2600);
    return () => window.clearTimeout(t);
  }, [confirmDeleteJobId]);

  const initials = client.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const handleAddJobSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number.parseFloat(jobAmount);
    if (!jobDesc.trim() || !Number.isFinite(amount) || amount <= 0) return;
    onAddJob(client.id, jobDesc.trim(), Number(amount.toFixed(2)));
    setJobDesc('');
    setJobAmount('');
    setAddingJob(false);
  };

  const handleCollectClick = () => {
    if (pending <= 0) return;
    if (!confirmCollect) {
      setConfirmCollect(true);
      return;
    }
    onCollectAll(client.id);
    setConfirmCollect(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden rounded-[24px] border border-black/[0.07] bg-white shadow-[0_2px_10px_rgba(10,10,10,0.03)] dark:border-white/[0.08] dark:bg-[#141416]"
    >
      {/* Collapsed / Header */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-3 p-4 text-left"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F4F4F6] text-sm font-extrabold text-[#0A0A0A] dark:bg-[#222226] dark:text-white">
            {client.avatar ? (
              <img
                src={client.avatar}
                alt={client.name}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              initials || 'CL'
            )}
            <span
              className={`absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white dark:border-[#141416] ${
                pending > 0 ? 'bg-[#CCFF00]' : 'bg-emerald-500'
              }`}
            />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-[16px] font-extrabold tracking-[-0.02em] text-[#0A0A0A] dark:text-white">
              {client.name}
            </h3>
            <p className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
              {pending > 0
                ? `Pendiente: ${formatMoney(pending, currency)}`
                : `Al día (${formatMoney(0, currency)})`}
            </p>
          </div>
        </div>

        <motion.div
          animate={{ rotate: expanded ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 350, damping: 30 }}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F4F4F6] text-[#0A0A0A] dark:bg-[#222226] dark:text-white"
        >
          <ChevronDown className="h-4 w-4" />
        </motion.div>
      </button>

      {/* Expanded Content */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="expanded"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-black/[0.05] px-4 pt-3 pb-4 dark:border-white/[0.06]">
              {/* Jobs List */}
              {client.jobs.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {client.jobs.map((job) => (
                    <li
                      key={job.id}
                      className="flex items-center justify-between gap-2 text-[13px]"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            job.paid ? 'bg-emerald-500' : 'bg-[#0A0A0A] dark:bg-[#CCFF00]'
                          }`}
                        />
                        <span
                          className={`truncate font-medium ${
                            job.paid
                              ? 'text-[#6B7280] line-through'
                              : 'text-[#0A0A0A] dark:text-white'
                          }`}
                        >
                          {job.description}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                          {formatShortDate(job.date)}
                        </span>
                        <span
                          className={`font-bold ${
                            job.paid
                              ? 'text-[#6B7280] line-through'
                              : 'text-[#0A0A0A] dark:text-white'
                          }`}
                        >
                          {formatMoney(job.amount, currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirmDeleteJobId === job.id) {
                              onDeleteJob(client.id, job.id);
                              setConfirmDeleteJobId(null);
                            } else {
                              setConfirmDeleteJobId(job.id);
                            }
                          }}
                          aria-label={
                            confirmDeleteJobId === job.id
                              ? 'Confirmar eliminar trabajo'
                              : 'Eliminar trabajo'
                          }
                          className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
                            confirmDeleteJobId === job.id
                              ? 'bg-rose-600 text-white'
                              : 'text-[#9CA3AF] hover:bg-[#F4F4F6] hover:text-rose-600 dark:hover:bg-[#222226]'
                          }`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Sin trabajos registrados aún.
                </p>
              )}

              {/* Inline Add Job & Photo */}
              <div className="mt-3">
                {!addingJob ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAddingJob(true)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F6] px-3 py-1.5 text-[11px] font-bold text-[#0A0A0A] transition-colors hover:bg-[#E5E7EB] dark:bg-[#222226] dark:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Agregar trabajo
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditClient(client)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F6] px-3 py-1.5 text-[11px] font-bold text-[#0A0A0A] transition-colors hover:bg-[#E5E7EB] dark:bg-[#222226] dark:text-white"
                    >
                      <Pencil className="h-3 w-3" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F6] px-3 py-1.5 text-[11px] font-bold text-[#0A0A0A] transition-colors hover:bg-[#E5E7EB] dark:bg-[#222226] dark:text-white"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      {client.avatar ? 'Cambiar foto' : 'Foto'}
                    </button>
                    {client.avatar && (
                      <button
                        type="button"
                        onClick={() => onUpdateAvatar(client.id, undefined)}
                        aria-label="Quitar foto del cliente"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#F4F4F6] text-[#6B7280] hover:text-[#0A0A0A]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const dataUrl = await resizeImageToDataUrl(file);
                          onUpdateAvatar(client.id, dataUrl);
                        } catch {
                          // Ignore invalid image files
                        } finally {
                          e.target.value = '';
                        }
                      }}
                      className="hidden"
                    />
                  </div>
                ) : (
                  <form
                    onSubmit={handleAddJobSubmit}
                    className="flex flex-col gap-2 rounded-[16px] bg-[#F4F4F6] p-2.5"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={jobDesc}
                        onChange={(e) => setJobDesc(e.target.value)}
                        placeholder="Concepto o trabajo"
                        className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#0A0A0A] placeholder:text-[#6B7280] focus:outline-none"
                      />
                      <input
                        type="number"
                        required
                        min="0.01"
                        step="0.01"
                        value={jobAmount}
                        onChange={(e) => setJobAmount(e.target.value)}
                        placeholder="0"
                        className="w-20 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#0A0A0A] placeholder:text-[#6B7280] focus:outline-none"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setAddingJob(false)}
                        className="rounded-full px-3 py-1 text-[11px] font-bold text-[#6B7280]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="rounded-full bg-[#0A0A0A] px-3.5 py-1 text-[11px] font-bold text-[#CCFF00]"
                      >
                        Añadir
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Collapsible Payment History */}
              {client.payments.length > 0 && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setShowHistory((v) => !v)}
                    className="flex items-center gap-1.5 text-[11px] font-bold text-[#6B7280] hover:text-[#0A0A0A]"
                  >
                    <History className="h-3.5 w-3.5" />
                    Historial de pagos ({client.payments.length})
                  </button>
                  <AnimatePresence>
                    {showHistory && (
                      <motion.ul
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="mt-2 flex flex-col gap-1.5 overflow-hidden rounded-[16px] bg-[#F4F4F6] p-3"
                      >
                        {client.payments.map((p) => (
                          <li
                            key={p.id}
                            className="flex items-center justify-between text-xs font-medium"
                          >
                            <span className="text-[#6B7280]">
                              {p.type === 'cobro' ? 'Cobro total' : 'Abono'} ·{' '}
                              {formatShortDate(p.date)}
                            </span>
                            <span className="font-bold text-emerald-600">
                              +{formatMoney(p.amount, currency)}
                            </span>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Primary Action Buttons */}
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={pending <= 0}
                  onClick={() => onOpenPayment(client)}
                  className="rounded-full bg-[#CCFF00] py-2.5 text-xs font-extrabold text-[#0A0A0A] disabled:opacity-40"
                >
                  Abonar
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={pending <= 0}
                  onClick={handleCollectClick}
                  className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-extrabold transition-colors disabled:opacity-40 ${
                    confirmCollect
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#0A0A0A] text-white dark:bg-[#222226] dark:text-white'
                  }`}
                >
                  {confirmCollect ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirmar {formatMoney(pending, currency)}
                    </>
                  ) : (
                    'Cobrar'
                  )}
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
