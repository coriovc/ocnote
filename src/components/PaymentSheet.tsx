import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Delete } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { formatMoney } from '../context/FlowContext';

interface PaymentSheetProps {
  open: boolean;
  clientName: string;
  maxAmount: number;
  currency: string;
  onClose: () => void;
  onConfirm: (amount: number) => void;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

export const PaymentSheet: React.FC<PaymentSheetProps> = ({
  open,
  clientName,
  maxAmount,
  currency,
  onClose,
  onConfirm,
}) => {
  const [rawValue, setRawValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setRawValue('');
      setError(null);
    }
  }, [open]);

  const parsed = Number.parseFloat(rawValue || '0');

  const validateAndSet = (next: string) => {
    setError(null);
    setRawValue(next);
  };

  const handleKeyPress = (key: string) => {
    if (key === 'back') {
      validateAndSet(rawValue.slice(0, -1));
      return;
    }
    if (key === '.') {
      if (rawValue.includes('.')) return;
      validateAndSet(rawValue ? `${rawValue}.` : '0.');
      return;
    }
    if (rawValue === '0') {
      validateAndSet(key);
      return;
    }
    const parts = rawValue.split('.');
    if (parts[1] && parts[1].length >= 2) return;
    if (rawValue.length >= 9) return;
    validateAndSet(`${rawValue}${key}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Ingresa un monto mayor a 0.');
      return;
    }
    if (parsed > maxAmount) {
      setError(`El abono no puede superar la deuda (${formatMoney(maxAmount, currency)}).`);
      return;
    }
    onConfirm(Number(parsed.toFixed(2)));
    onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={`Abonar a ${clientName}`}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="rounded-[20px] bg-[#0A0A0A] px-5 py-4 text-center dark:bg-black dark:ring-1 dark:ring-white/10">
          <p className="text-xs font-semibold text-white/60">
            Saldo pendiente: {formatMoney(maxAmount, currency)}
          </p>
          <div className="mt-1 flex items-baseline justify-center gap-1">
            <span className="text-2xl font-extrabold text-[#CCFF00]">{currency}</span>
            <input
              type="text"
              inputMode="decimal"
              value={rawValue}
              onChange={(e) => {
                const cleaned = e.target.value.replace(/[^0-9.]/g, '');
                if ((cleaned.match(/\./g) || []).length <= 1) {
                  validateAndSet(cleaned);
                }
              }}
              placeholder="0"
              className="w-36 bg-transparent text-center text-4xl font-extrabold tracking-tight text-[#CCFF00] placeholder:text-[#CCFF00]/35 focus:outline-none"
            />
          </div>
          {error && <p className="mt-2 text-xs font-semibold text-rose-400">{error}</p>}
        </div>

        {/* Quick percentage chips */}
        <div className="flex items-center justify-center gap-2">
          {[0.25, 0.5, 1].map((ratio) => {
            const suggested = Number((maxAmount * ratio).toFixed(2));
            return (
              <motion.button
                key={ratio}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => validateAndSet(String(suggested))}
                className="rounded-full bg-[#F4F4F6] px-3.5 py-1.5 text-xs font-bold text-[#0A0A0A] dark:bg-[#1E1E22] dark:text-white"
              >
                {ratio === 1 ? 'Todo' : `${ratio * 100}%`} ({formatMoney(suggested, currency)})
              </motion.button>
            );
          })}
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2">
          {KEYPAD_KEYS.map((key) => (
            <motion.button
              key={key}
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => handleKeyPress(key)}
              className="flex h-12 items-center justify-center rounded-[16px] bg-[#F4F4F6] text-lg font-bold text-[#0A0A0A] transition-colors active:bg-[#E5E7EB] dark:bg-[#1E1E22] dark:text-white dark:active:bg-[#2A2A30]"
            >
              {key === 'back' ? <Delete className="h-5 w-5" /> : key}
            </motion.button>
          ))}
        </div>

        <motion.button
          type="submit"
          whileTap={{ scale: 0.97 }}
          className="w-full rounded-full bg-[#CCFF00] py-3.5 text-sm font-extrabold text-[#0A0A0A]"
        >
          Confirmar abono
        </motion.button>
      </form>
    </BottomSheet>
  );
};
