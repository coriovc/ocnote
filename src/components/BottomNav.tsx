import React from 'react';
import { motion } from 'framer-motion';
import { Home, Moon, Plus, Settings, Sun, Users } from 'lucide-react';
import type { TabId } from '../types/flow';
import { useFlow } from '../context/FlowContext';

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
  onAddNote: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChange, onAddNote }) => {
  const { state, updateProfile } = useFlow();
  const isDark = state.profile.theme === 'dark';

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <nav
        aria-label="Navegación principal"
        className="pointer-events-auto flex w-full items-center justify-between rounded-full bg-white px-3 py-2 shadow-[0_12px_36px_rgba(10,10,10,0.12)] ring-1 ring-black/5 dark:bg-[#161618] dark:shadow-[0_12px_36px_rgba(0,0,0,0.75)] dark:ring-white/[0.08]"
      >
        {/* Left 1: Timeline */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => onChange('timeline')}
          aria-label="Timeline"
          className="relative flex h-11 flex-1 items-center justify-center rounded-full"
        >
          <Home
            className={`h-[22px] w-[22px] transition-colors ${
              activeTab === 'timeline'
                ? 'text-[#0A0A0A] dark:text-[#CCFF00]'
                : 'text-[#6B7280] dark:text-[#6B7280]'
            }`}
            strokeWidth={activeTab === 'timeline' ? 2.4 : 1.9}
          />
        </motion.button>

        {/* Left 2: Clientes */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => onChange('clients')}
          aria-label="Clientes"
          className="relative flex h-11 flex-1 items-center justify-center rounded-full"
        >
          <Users
            className={`h-[22px] w-[22px] transition-colors ${
              activeTab === 'clients'
                ? 'text-[#0A0A0A] dark:text-[#CCFF00]'
                : 'text-[#6B7280] dark:text-[#6B7280]'
            }`}
            strokeWidth={activeTab === 'clients' ? 2.4 : 1.9}
          />
        </motion.button>

        {/* Center: Add Note / Reminder */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={onAddNote}
          aria-label="Agregar nota o recordatorio"
          className="mx-1.5 flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-[#CCFF00] text-[#0A0A0A] shadow-[0_0_24px_rgba(204,255,0,0.45)]"
        >
          <Plus className="h-6 w-6 stroke-[2.6]" />
        </motion.button>

        {/* Right 1: Ajustes */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => onChange('settings')}
          aria-label="Ajustes"
          className="relative flex h-11 flex-1 items-center justify-center rounded-full"
        >
          <Settings
            className={`h-[22px] w-[22px] transition-colors ${
              activeTab === 'settings'
                ? 'text-[#0A0A0A] dark:text-[#CCFF00]'
                : 'text-[#6B7280] dark:text-[#6B7280]'
            }`}
            strokeWidth={activeTab === 'settings' ? 2.4 : 1.9}
          />
        </motion.button>

        {/* Right 2: Quick Theme Toggle */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => updateProfile({ theme: isDark ? 'light' : 'dark' })}
          aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          className="relative flex h-11 flex-1 items-center justify-center rounded-full text-[#6B7280] transition-colors hover:text-[#0A0A0A] dark:text-[#6B7280] dark:hover:text-white"
        >
          {isDark ? (
            <Sun className="h-[21px] w-[21px]" strokeWidth={1.9} />
          ) : (
            <Moon className="h-[21px] w-[21px]" strokeWidth={1.9} />
          )}
        </motion.button>
      </nav>
    </div>
  );
};
