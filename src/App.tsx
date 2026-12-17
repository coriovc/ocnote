import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { FlowProvider, useFlow } from './context/FlowContext';
import type { TabId } from './types/flow';
import { TimelineView } from './components/TimelineView';
import { ClientsView } from './components/ClientsView';
import { SettingsView } from './components/SettingsView';
import { BottomNav } from './components/BottomNav';
import { PinLockScreen } from './components/PinLockScreen';
import { NewReminderSheet } from './components/NewReminderSheet';

const FlowShell: React.FC = () => {
  const { state } = useFlow();
  const [activeTab, setActiveTab] = useState<TabId>('timeline');
  const [unlocked, setUnlocked] = useState<boolean>(() => !(state.profile.pinEnabled ?? true));
  const [isNewNoteOpen, setIsNewNoteOpen] = useState(false);
  const [addedToast, setAddedToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const handleNoteCreated = (title: string) => {
    setAddedToast(title);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setAddedToast(null);
    }, 2600);
  };

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-white dark:bg-[#0A0A0A] sm:bg-[#F4F4F6] sm:dark:bg-black sm:py-6">
      <div className="relative flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-white dark:bg-[#0A0A0A] safe-pt sm:h-[844px] sm:max-h-[calc(100dvh-3rem)] sm:rounded-[38px] sm:shadow-[0_24px_60px_rgba(10,10,10,0.12)] sm:dark:shadow-[0_24px_60px_rgba(0,0,0,0.7)] sm:ring-1 sm:ring-black/[0.06] sm:dark:ring-white/[0.08]">
        {!unlocked ? (
          <PinLockScreen onUnlock={() => setUnlocked(true)} />
        ) : (
          <>
            <main className="relative flex-1 overflow-hidden">
              <AnimatePresence mode="sync" initial={false}>
                {activeTab === 'timeline' && (
                  <motion.div
                    key="timeline"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 h-full"
                  >
                    <TimelineView />
                  </motion.div>
                )}
                {activeTab === 'clients' && (
                  <motion.div
                    key="clients"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 h-full overflow-y-auto no-scrollbar"
                  >
                    <ClientsView />
                  </motion.div>
                )}
                {activeTab === 'settings' && (
                  <motion.div
                    key="settings"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 h-full overflow-y-auto no-scrollbar"
                  >
                    <SettingsView onLock={() => setUnlocked(false)} />
                  </motion.div>
                )}
              </AnimatePresence>
            </main>

            {/* Top Added Note Toast */}
            <AnimatePresence>
              {addedToast && (
                <motion.div
                  initial={{ opacity: 0, y: -16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-none absolute inset-x-0 top-3 z-40 flex justify-center px-5"
                >
                  <div className="flex max-w-[360px] items-center gap-2 rounded-full bg-[#0A0A0A] px-4 py-2.5 text-xs font-bold text-white shadow-lg dark:bg-[#161618] dark:ring-1 dark:ring-white/10">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#CCFF00]" />
                    <span className="truncate">Nota agregada: {addedToast}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <BottomNav
              activeTab={activeTab}
              onChange={setActiveTab}
              onAddNote={() => setIsNewNoteOpen(true)}
            />

            <NewReminderSheet
              open={isNewNoteOpen}
              onClose={() => setIsNewNoteOpen(false)}
              onCreated={handleNoteCreated}
            />
          </>
        )}
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <FlowProvider>
      <FlowShell />
    </FlowProvider>
  );
};

export default App;
