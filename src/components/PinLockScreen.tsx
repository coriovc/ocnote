import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Delete, Lock } from 'lucide-react';
import { useFlow } from '../context/FlowContext';

interface PinLockScreenProps {
  onUnlock: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];

export const PinLockScreen: React.FC<PinLockScreenProps> = ({ onUnlock }) => {
  const { state } = useFlow();
  const [entered, setEntered] = useState('');
  const [errorShake, setErrorShake] = useState(false);

  const expectedPin = state.profile.pin || '1234';
  const userName = state.profile.name.trim() || 'Victor';
  const initialLetter = (userName[0] || 'V').toUpperCase();

  const handleDigit = useCallback(
    (digit: string) => {
      if (errorShake || entered.length >= 4) return;
      const next = `${entered}${digit}`;
      setEntered(next);

      if (next.length === 4) {
        if (next === expectedPin) {
          onUnlock();
        } else {
          setErrorShake(true);
          window.setTimeout(() => {
            setEntered('');
            setErrorShake(false);
          }, 480);
        }
      }
    },
    [entered, errorShake, expectedPin, onUnlock]
  );

  const handleBackspace = useCallback(() => {
    if (errorShake) return;
    setEntered((prev) => prev.slice(0, -1));
  }, [errorShake]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className="flex h-full w-full flex-col items-center justify-between px-6 pt-10 pb-10"
    >
      {/* Top Identity */}
      <div className="flex flex-col items-center text-center">
        <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-[#CCFF00] text-xl font-extrabold text-[#0A0A0A] ring-4 ring-[#F4F4F6] dark:ring-[#1C1C20]">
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

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F6] px-3 py-1 text-[11px] font-bold text-[#0A0A0A] dark:bg-[#1C1C20] dark:text-white">
          <Lock className="h-3 w-3" />
          Ocnote
        </div>

        <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.03em] text-[#0A0A0A] dark:text-white">
          Ingresa tu PIN
        </h1>
        <p className="mt-1 text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
          {errorShake
            ? 'PIN incorrecto, intenta de nuevo'
            : expectedPin === '1234'
              ? 'PIN inicial: 1234 (cámbialo en Ajustes)'
              : `Hola, ${userName}`}
        </p>

        {/* 4 PIN Dots */}
        <motion.div
          animate={errorShake ? { x: [-10, 10, -8, 8, -4, 4, 0] } : { x: 0 }}
          transition={{ duration: 0.4 }}
          className="mt-7 flex items-center gap-4"
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < entered.length;
            return (
              <motion.div
                key={idx}
                animate={{ scale: filled ? 1.15 : 1 }}
                transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                className={`h-4 w-4 rounded-full border-2 transition-colors ${
                  errorShake
                    ? 'border-rose-500 bg-rose-500'
                    : filled
                      ? 'border-[#0A0A0A] bg-[#CCFF00] dark:border-[#CCFF00]'
                      : 'border-[#D1D5DB] bg-transparent dark:border-white/25'
                }`}
              />
            );
          })}
        </motion.div>
      </div>

      {/* Numeric Keypad */}
      <div className="grid w-full max-w-[290px] grid-cols-3 gap-3">
        {KEYS.map((key, index) => {
          if (key === '') {
            return <div key={`empty-${index}`} />;
          }
          if (key === 'back') {
            return (
              <motion.button
                key="back"
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={handleBackspace}
                aria-label="Borrar dígito"
                className="flex h-16 items-center justify-center rounded-full bg-[#F4F4F6] text-[#0A0A0A] active:bg-[#E5E7EB] dark:bg-[#161618] dark:text-white dark:active:bg-[#222226]"
              >
                <Delete className="h-5 w-5" />
              </motion.button>
            );
          }
          return (
            <motion.button
              key={key}
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => handleDigit(key)}
              className="flex h-16 items-center justify-center rounded-full bg-[#F4F4F6] text-2xl font-bold text-[#0A0A0A] transition-colors active:bg-[#CCFF00] dark:bg-[#161618] dark:text-white dark:active:bg-[#CCFF00] dark:active:text-[#0A0A0A]"
            >
              {key}
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
};
