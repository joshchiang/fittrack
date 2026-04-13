import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Home, Dumbbell, History as HistoryIcon, Utensils, LogOut, Scale,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { storage } from '@/lib/storage';
import { isLoggedIn, clearAuth, fetchSessions, saveSessionToServer, fetchCustomWorkouts, fetchPublicWorkouts } from '@/lib/api';
import { WorkoutSession, WorkoutDay } from '@/types';
import Dashboard from '@/components/Dashboard';
import WorkoutMode from '@/components/WorkoutMode';
import History from '@/components/History';
import DietTips from '@/components/DietTips';
import LoginPage from '@/components/LoginPage';
import CustomWorkouts from '@/components/CustomWorkouts';
import BodyTracker from '@/components/BodyTracker';

type TabId = 'home' | 'history' | 'custom' | 'body' | 'diet';

const TAB_ITEMS: { id: TabId; icon: ReactNode; label: string }[] = [
  { id: 'home', icon: <Home className="w-6 h-6" />, label: '首頁' },
  { id: 'history', icon: <HistoryIcon className="w-6 h-6" />, label: '紀錄' },
  { id: 'custom', icon: <Dumbbell className="w-6 h-6" />, label: '自訂' },
  { id: 'body', icon: <Scale className="w-6 h-6" />, label: '測量' },
  { id: 'diet', icon: <Utensils className="w-6 h-6" />, label: '飲食' },
];

const PAGE_TRANSITION = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
};

const CONTAINER_CLS = 'max-w-md md:max-w-2xl lg:max-w-4xl mx-auto';

export default function App() {
  const [authenticated, setAuthenticated] = useState(isLoggedIn);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [isWorkingOut, setIsWorkingOut] = useState(false);
  const [selectedDay, setSelectedDay] = useState<WorkoutDay | null>(null);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [customDays, setCustomDays] = useState<WorkoutDay[]>([]);
  const [publicDays, setPublicDays] = useState<WorkoutDay[]>([]);

  const loadSessions = useCallback(() => {
    fetchSessions()
      .then(setSessions)
      .catch(() => setSessions(storage.getSessions()));
  }, []);

  const loadCustomWorkouts = useCallback(() => {
    fetchCustomWorkouts()
      .then(setCustomDays)
      .catch(() => setCustomDays([]));
  }, []);

  const loadPublicWorkouts = useCallback(() => {
    fetchPublicWorkouts()
      .then(setPublicDays)
      .catch(() => setPublicDays([]));
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    loadSessions();
    loadCustomWorkouts();
    loadPublicWorkouts();
  }, [authenticated, loadSessions, loadCustomWorkouts, loadPublicWorkouts]);

  // 合併所有菜單：公用菜單排前面，自訂菜單排後面
  const allWorkoutDays = [...publicDays, ...customDays];

  const handleLogout = useCallback(() => {
    clearAuth();
    setAuthenticated(false);
    setSessions([]);
    setCustomDays([]);
    setPublicDays([]);
  }, []);

  if (!authenticated) {
    return <LoginPage onLoginSuccess={() => setAuthenticated(true)} />;
  }

  const handleStartWorkout = (day: WorkoutDay) => {
    setSelectedDay(day);
    setIsWorkingOut(true);
  };

  const handleCompleteWorkout = (session: WorkoutSession) => {
    storage.saveSession(session);
    saveSessionToServer({
      dayId: session.dayId,
      duration: session.duration,
      roundsCompleted: session.roundsCompleted,
      completedExercises: session.completedExercises,
    }).catch(() => {/* offline — already saved locally */});
    loadSessions();
    setIsWorkingOut(false);
    setSelectedDay(null);
    setActiveTab('history');
  };

  if (isWorkingOut && selectedDay) {
    return (
      <WorkoutMode day={selectedDay}
        onCancel={() => setIsWorkingOut(false)}
        onComplete={handleCompleteWorkout} />
    );
  }

  const tabContent: Record<TabId, ReactNode> = {
    home: <Dashboard onStartWorkout={handleStartWorkout} onNavigateToCustom={() => setActiveTab('custom')} sessions={sessions} workoutDays={allWorkoutDays} />,
    history: <History sessions={sessions} workoutDays={allWorkoutDays} />,
    custom: <CustomWorkouts customDays={customDays} publicDays={publicDays} onRefresh={loadCustomWorkouts} onStartWorkout={handleStartWorkout} />,
    body: <BodyTracker />,
    diet: <DietTips />,
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] font-sans text-[#1A1A1A] pb-16 md:pb-20">
      <header className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10">
        <div className={`${CONTAINER_CLS} flex justify-between items-center`}>
          <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
              <Dumbbell className="text-white w-5 h-5" />
            </div>
            FitTrack
          </h1>
          <Button variant="ghost" size="icon" onClick={handleLogout}>
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <main className={`${CONTAINER_CLS} p-6`}>
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} {...PAGE_TRANSITION}>
            {tabContent[activeTab]}
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-2 md:py-3 z-20">
        <div className={`${CONTAINER_CLS} flex justify-around items-center`}>
          {TAB_ITEMS.map((tab) => (
            <NavButton key={tab.id} active={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)} icon={tab.icon} label={tab.label} />
          ))}
        </div>
      </nav>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: {
  key?: string; active: boolean; onClick: () => void; icon: ReactNode; label: string;
}) {
  return (
    <button onClick={onClick}
      className={`flex flex-col items-center gap-1 transition-colors ${active ? 'text-black' : 'text-gray-400'}`}>
      {icon}
      <span className="text-[10px] font-medium uppercase tracking-wider">{label}</span>
      {active && <motion.div layoutId="nav-indicator" className="w-1 h-1 bg-black rounded-full mt-0.5" />}
    </button>
  );
}
