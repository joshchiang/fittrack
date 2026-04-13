import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Home, 
  Dumbbell, 
  History as HistoryIcon, 
  Utensils, 
  LogOut,
  Scale,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { storage } from '@/lib/storage';
import { isLoggedIn, clearAuth, fetchSessions, saveSessionToServer, fetchCustomWorkouts } from '@/lib/api';
import { WorkoutSession, UserProfile, WorkoutDay } from '@/types';
import Dashboard from '@/components/Dashboard';
import WorkoutMode from '@/components/WorkoutMode';
import History from '@/components/History';
import DietTips from '@/components/DietTips';
import LoginPage from '@/components/LoginPage';
import CustomWorkouts from '@/components/CustomWorkouts';
import BodyTracker from '@/components/BodyTracker';

export default function App() {
  const [authenticated, setAuthenticated] = useState(isLoggedIn());
  const [activeTab, setActiveTab] = useState('home');
  const [isWorkingOut, setIsWorkingOut] = useState(false);
  const [selectedDayId, setSelectedDayId] = useState<number | null>(null);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [customDays, setCustomDays] = useState<WorkoutDay[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const loadCustomWorkouts = () => {
    fetchCustomWorkouts()
      .then((data) => setCustomDays(data))
      .catch(() => setCustomDays([]));
  };

  useEffect(() => {
    if (!authenticated) return;
    fetchSessions()
      .then((data) => setSessions(data))
      .catch(() => setSessions(storage.getSessions()));
    loadCustomWorkouts();
    setProfile(storage.getProfile());
  }, [authenticated]);

  const handleLogout = () => {
    clearAuth();
    setAuthenticated(false);
    setSessions([]);
  };

  if (!authenticated) {
    return <LoginPage onLoginSuccess={() => setAuthenticated(true)} />;
  }

  const handleStartWorkout = (day: WorkoutDay) => {
    setSelectedDayId(day.id);
    setIsWorkingOut(true);
  };

  const handleCompleteWorkout = (session: WorkoutSession) => {
    storage.saveSession(session);
    // Also persist to server
    saveSessionToServer({
      dayId: session.dayId,
      duration: session.duration,
      roundsCompleted: session.roundsCompleted,
      completedExercises: session.completedExercises,
    }).catch(() => {/* offline fallback — already saved locally */});
    fetchSessions()
      .then((data) => setSessions(data))
      .catch(() => setSessions(storage.getSessions()));
    setIsWorkingOut(false);
    setSelectedDayId(null);
    setActiveTab('history');
  };

  if (isWorkingOut && selectedDayId !== null) {
    const day = customDays.find(d => d.id === selectedDayId);
    if (day) {
      return (
        <WorkoutMode 
          day={day} 
          onCancel={() => setIsWorkingOut(false)} 
          onComplete={handleCompleteWorkout} 
        />
      );
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F5F5] font-sans text-[#1A1A1A] pb-16 md:pb-20">
      <header className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-md md:max-w-2xl lg:max-w-4xl mx-auto flex justify-between items-center">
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

      <main className="max-w-md md:max-w-2xl lg:max-w-4xl mx-auto p-6">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <Dashboard onStartWorkout={handleStartWorkout} onNavigateToCustom={() => setActiveTab('custom')} sessions={sessions} workoutDays={customDays} />
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <History sessions={sessions} workoutDays={customDays} />
            </motion.div>
          )}

          {activeTab === 'diet' && (
            <motion.div
              key="diet"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <DietTips />
            </motion.div>
          )}

          {activeTab === 'custom' && (
            <motion.div
              key="custom"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <CustomWorkouts
                customDays={customDays}
                onRefresh={loadCustomWorkouts}
                onStartWorkout={handleStartWorkout}
              />
            </motion.div>
          )}

          {activeTab === 'body' && (
            <motion.div
              key="body"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <BodyTracker />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-2 md:py-3 z-20">
        <div className="max-w-md md:max-w-2xl lg:max-w-4xl mx-auto flex justify-around items-center">
          <NavButton 
            active={activeTab === 'home'} 
            onClick={() => setActiveTab('home')}
            icon={<Home className="w-6 h-6" />}
            label="首頁"
          />
          <NavButton 
            active={activeTab === 'history'} 
            onClick={() => setActiveTab('history')}
            icon={<HistoryIcon className="w-6 h-6" />}
            label="紀錄"
          />
          <NavButton 
            active={activeTab === 'custom'} 
            onClick={() => setActiveTab('custom')}
            icon={<Dumbbell className="w-6 h-6" />}
            label="自訂"
          />
          <NavButton 
            active={activeTab === 'body'} 
            onClick={() => setActiveTab('body')}
            icon={<Scale className="w-6 h-6" />}
            label="測量"
          />
          <NavButton 
            active={activeTab === 'diet'} 
            onClick={() => setActiveTab('diet')}
            icon={<Utensils className="w-6 h-6" />}
            label="飲食"
          />
        </div>
      </nav>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center gap-1 transition-colors ${active ? 'text-black' : 'text-gray-400'}`}
    >
      {icon}
      <span className="text-[10px] font-medium uppercase tracking-wider">{label}</span>
      {active && (
        <motion.div 
          layoutId="nav-indicator"
          className="w-1 h-1 bg-black rounded-full mt-0.5"
        />
      )}
    </button>
  );
}
