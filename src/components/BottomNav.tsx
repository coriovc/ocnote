import React from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, Users, Settings } from 'lucide-react';
import type { TabId } from '../types/flow';

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'timeline', label: 'Timeline', icon: CalendarDays },
  { id: 'clients', label: 'Clientes', icon: Users },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChange }) => {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <nav
        aria-label="Navegación principal"
        className="pointer-events-auto flex w-full items-center justify-between gap-1 rounded-full bg-white p-1.5 shadow-[0_12px_36px_rgba(10,10,10,0.12)] ring-1 ring-black/5 dark:bg-[#141416] dark:shadow-[0_12px_36px_rgba(0,0,0,0.65)] dark:ring-white/10"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onChange(item.id)}
              className="relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2.5 text-xs font-semibold transition-colors"
            >
              {isActive && (
                <motion.div
                  layoutId="activeNavPill"
                  transition={{ type: 'spring', stiffness: 520, damping: 36 }}
                  className="absolute inset-0 rounded-full bg-[#CCFF00]"
                />
              )}
              <Icon
                className={`relative z-10 h-5 w-5 transition-colors ${
                  isActive ? 'text-[#0A0A0A]' : 'text-[#6B7280] dark:text-[#9CA3AF]'
                }`}
              />
              <span
                className={`relative z-10 text-[11px] tracking-tight transition-colors ${
                  isActive
                    ? 'font-bold text-[#0A0A0A]'
                    : 'font-medium text-[#6B7280] dark:text-[#9CA3AF]'
                }`}
              >
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </nav>
    </div>
  );
};
