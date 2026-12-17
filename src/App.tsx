import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FlowProvider, useFlow } from './context/FlowContext';
import type { TabId } from './types/flow';
import { TimelineView } from './components/TimelineView';
import { ClientsView } from './components/ClientsView';
import { SettingsView } from './components/SettingsView';
import { BottomNav } from './components/BottomNav';
import { PinLockScreen } from './components/PinLockScreen';

const FlowShell: React.FC = () => {
  const { state } = useFlow();
  const [activeTab, setActiveTab] = useState<TabId>('timeline');
  const [unlocked, setUnlocked] = useState<boolean>(() => !(state.profile.pinEnabled ?? true));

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

        <BottomNav activeTab={activeTab} onChange={setActiveTab} />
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
