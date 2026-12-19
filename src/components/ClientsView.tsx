import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { useFlow } from '../context/FlowContext';
import type { Client } from '../types/flow';
import { resizeImageToDataUrl } from '../utils/image';
import { AnimatedNumber } from './AnimatedNumber';
import { ClientCard } from './ClientCard';
import { PaymentSheet } from './PaymentSheet';
import { BottomSheet } from './BottomSheet';

export const ClientsView: React.FC = () => {
  const {
    state,
    totalPending,
    addClient,
    updateClient,
    updateClientAvatar,
    deleteClient,
    addJobToClient,
    deleteJobFromClient,
    registerPayment,
    collectFullDebt,
  } = useFlow();

  const newAvatarInputRef = useRef<HTMLInputElement>(null);
  const editAvatarInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [paymentClient, setPaymentClient] = useState<Client | null>(null);
  const [isNewClientOpen, setIsNewClientOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState<string | undefined>(undefined);
  const [confirmDeleteClient, setConfirmDeleteClient] = useState(false);

  const [clientName, setClientName] = useState('');
  const [clientAvatar, setClientAvatar] = useState<string | undefined>(undefined);
  const [jobDesc, setJobDesc] = useState('');
  const [jobAmount, setJobAmount] = useState('');

  const filteredClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return state.clients;
    return state.clients.filter((c) => c.name.toLowerCase().includes(q));
  }, [state.clients, query]);

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) return;
    const parsedAmount = Number.parseFloat(jobAmount);
    const hasInitialJob = jobDesc.trim() && Number.isFinite(parsedAmount) && parsedAmount > 0;
    addClient(
      clientName.trim(),
      hasInitialJob ? { description: jobDesc.trim(), amount: Number(parsedAmount.toFixed(2)) } : undefined,
      clientAvatar
    );
    setClientName('');
    setClientAvatar(undefined);
    setJobDesc('');
    setJobAmount('');
    setIsNewClientOpen(false);
  };

  return (
    <div className="flex min-h-full flex-col px-5 pt-2 pb-28">
      {/* Header */}
      <header className="pt-2">
        <h1 className="text-[28px] font-extrabold tracking-[-0.03em] text-[#0A0A0A] dark:text-white">
          Clientes y Deudas
        </h1>
      </header>

      {/* Global Summary Card */}
      <motion.div
        layout
        className="mt-4 rounded-[24px] bg-[#0A0A0A] p-5 text-white shadow-[0_12px_28px_rgba(10,10,10,0.12)] dark:bg-[#141416] dark:ring-1 dark:ring-white/10"
      >
        <p className="text-xs font-semibold text-white/75">Total Pendiente:</p>
        <div className="mt-1">
          <AnimatedNumber
            value={totalPending}
            currency={state.profile.currency}
            className="text-[36px] font-extrabold leading-none tracking-[-0.03em] text-[#CCFF00]"
          />
        </div>
      </motion.div>

      {/* Toolbar: Search + New Client */}
      <div className="mt-4 flex items-center gap-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-[#F4F4F6] px-3.5 py-2.5 dark:bg-[#141416]">
          <Search className="h-4 w-4 shrink-0 text-[#6B7280] dark:text-[#9CA3AF]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar"
            className="w-full bg-transparent text-xs font-semibold text-[#0A0A0A] placeholder:text-[#6B7280] focus:outline-none dark:text-white dark:placeholder:text-[#9CA3AF]"
          />
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => setIsNewClientOpen(true)}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#CCFF00] px-4 py-2.5 text-xs font-extrabold text-[#0A0A0A] shadow-sm"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.6]" />
          Nuevo Cliente
        </motion.button>
      </div>

      {/* Clients List */}
      <div className="mt-4 flex flex-col gap-3">
        <AnimatePresence mode="popLayout">
          {filteredClients.length > 0 ? (
            filteredClients.map((client, index) => (
              <ClientCard
                key={client.id}
                client={client}
                currency={state.profile.currency}
                defaultExpanded={index === 0}
                onOpenPayment={(c) => setPaymentClient(c)}
                onCollectAll={collectFullDebt}
                onAddJob={addJobToClient}
                onDeleteJob={deleteJobFromClient}
                onUpdateAvatar={updateClientAvatar}
                onEditClient={(c) => {
                  setEditingClient(c);
                  setEditName(c.name);
                  setEditAvatar(c.avatar);
                  setConfirmDeleteClient(false);
                }}
              />
            ))
          ) : (
            <motion.div
              key="empty-clients"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="mt-6 flex flex-col items-center justify-center rounded-[24px] bg-[#F4F4F6] px-6 py-10 text-center"
            >
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#0A0A0A] shadow-sm">
                <Users className="h-5 w-5" />
              </div>
              <p className="text-sm font-bold text-[#0A0A0A]">No hay clientes</p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Toca "+ Nuevo Cliente" para registrar una cuenta por cobrar.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Payment Bottom Sheet */}
      {paymentClient && (
        <PaymentSheet
          open={Boolean(paymentClient)}
          clientName={paymentClient.name}
          maxAmount={Math.max(
            0,
            Number(
              (
                paymentClient.jobs.reduce((s, j) => s + j.amount, 0) -
                paymentClient.payments.reduce((s, p) => s + p.amount, 0)
              ).toFixed(2)
            )
          )}
          currency={state.profile.currency}
          onClose={() => setPaymentClient(null)}
          onConfirm={(amount) => registerPayment(paymentClient.id, amount)}
        />
      )}

      {/* New Client Bottom Sheet */}
      <BottomSheet
        open={isNewClientOpen}
        onClose={() => setIsNewClientOpen(false)}
        title="Nuevo cliente"
      >
        <form onSubmit={handleCreateClient} className="flex flex-col gap-3.5">
          <div className="flex items-center gap-3">
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => newAvatarInputRef.current?.click()}
                aria-label="Foto del cliente"
                className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-[#F4F4F6] text-sm font-extrabold text-[#0A0A0A]"
              >
                {clientAvatar ? (
                  <img
                    src={clientAvatar}
                    alt="Foto cliente"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Camera className="h-5 w-5 text-[#6B7280]" />
                )}
              </button>
              {clientAvatar && (
                <button
                  type="button"
                  onClick={() => setClientAvatar(undefined)}
                  aria-label="Quitar foto"
                  className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#0A0A0A] text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
              <input
                ref={newAvatarInputRef}
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const dataUrl = await resizeImageToDataUrl(file);
                    setClientAvatar(dataUrl);
                  } catch {
                    // Ignore invalid image
                  } finally {
                    e.target.value = '';
                  }
                }}
                className="hidden"
              />
            </div>

            <div className="min-w-0 flex-1">
              <label className="mb-1.5 block text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
                Nombre del cliente
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Ej. Laura Méndez"
                className="w-full rounded-[16px] bg-[#F4F4F6] px-4 py-3 text-sm font-semibold text-[#0A0A0A] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#0A0A0A] dark:bg-[#1E1E22] dark:text-white dark:placeholder:text-[#9CA3AF] dark:focus:ring-[#CCFF00]"
              />
            </div>
          </div>

          <div className="rounded-[20px] bg-[#F4F4F6] p-3.5 dark:bg-[#1E1E22]">
            <p className="mb-2.5 text-xs font-bold text-[#0A0A0A] dark:text-white">
              Primer trabajo / deuda (opcional)
            </p>
            <div className="flex flex-col gap-2.5">
              <input
                type="text"
                value={jobDesc}
                onChange={(e) => setJobDesc(e.target.value)}
                placeholder="Descripción (ej. Diseño Web)"
                className="w-full rounded-[14px] bg-white px-3.5 py-2.5 text-sm font-medium text-[#0A0A0A] placeholder:text-[#6B7280] focus:outline-none dark:bg-[#141416] dark:text-white dark:placeholder:text-[#9CA3AF]"
              />
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={jobAmount}
                onChange={(e) => setJobAmount(e.target.value)}
                placeholder={`Monto (${state.profile.currency})`}
                className="w-full rounded-[14px] bg-white px-3.5 py-2.5 text-sm font-bold text-[#0A0A0A] placeholder:text-[#6B7280] focus:outline-none dark:bg-[#141416] dark:text-white dark:placeholder:text-[#9CA3AF]"
              />
            </div>
          </div>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.97 }}
            className="mt-1 w-full rounded-full bg-[#CCFF00] py-3.5 text-sm font-extrabold text-[#0A0A0A]"
          >
            Crear cliente
          </motion.button>
        </form>
      </BottomSheet>

      {/* Edit Client Bottom Sheet */}
      <BottomSheet
        open={Boolean(editingClient)}
        onClose={() => setEditingClient(null)}
        title="Editar cliente"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editingClient || !editName.trim()) return;
            updateClient(editingClient.id, {
              name: editName.trim(),
              avatar: editAvatar,
            });
            setEditingClient(null);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => editAvatarInputRef.current?.click()}
                aria-label="Cambiar foto del cliente"
                className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-[#F4F4F6] text-sm font-extrabold text-[#0A0A0A]"
              >
                {editAvatar ? (
                  <img
                    src={editAvatar}
                    alt={editName || 'Cliente'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Camera className="h-5 w-5 text-[#6B7280]" />
                )}
              </button>
              {editAvatar && (
                <button
                  type="button"
                  onClick={() => setEditAvatar(undefined)}
                  aria-label="Quitar foto"
                  className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#0A0A0A] text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
              <input
                ref={editAvatarInputRef}
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const dataUrl = await resizeImageToDataUrl(file);
                    setEditAvatar(dataUrl);
                  } catch {
                    // Ignore invalid image
                  } finally {
                    e.target.value = '';
                  }
                }}
                className="hidden"
              />
            </div>

            <div className="min-w-0 flex-1">
              <label className="mb-1.5 block text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
                Nombre del cliente
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Nombre del cliente"
                className="w-full rounded-[16px] bg-[#F4F4F6] px-4 py-3 text-sm font-semibold text-[#0A0A0A] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#0A0A0A] dark:bg-[#1E1E22] dark:text-white dark:placeholder:text-[#9CA3AF] dark:focus:ring-[#CCFF00]"
              />
            </div>
          </div>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.97 }}
            className="w-full rounded-full bg-[#CCFF00] py-3.5 text-sm font-extrabold text-[#0A0A0A]"
          >
            Guardar cambios
          </motion.button>

          {editingClient && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                if (!confirmDeleteClient) {
                  setConfirmDeleteClient(true);
                  return;
                }
                deleteClient(editingClient.id);
                setEditingClient(null);
              }}
              className={`flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-extrabold transition-colors ${
                confirmDeleteClient
                  ? 'bg-rose-600 text-white'
                  : 'bg-[#F4F4F6] text-rose-600'
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {confirmDeleteClient ? 'Toca de nuevo para eliminar' : 'Eliminar cliente'}
            </motion.button>
          )}
        </form>
      </BottomSheet>
    </div>
  );
};
