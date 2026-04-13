import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Play, 
  Pause, 
  RotateCcw, 
  ChevronRight, 
  CheckCircle2, 
  Timer as TimerIcon,
  ArrowRight,
  Dumbbell
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { WorkoutDay, WorkoutSession, Exercise } from '@/types';

interface WorkoutModeProps {
  day: WorkoutDay;
  onCancel: () => void;
  onComplete: (session: WorkoutSession) => void;
}

export default function WorkoutMode({ day, onCancel, onComplete }: WorkoutModeProps) {
  const [currentRound, setCurrentRound] = useState(1);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [isResting, setIsResting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [totalTime, setTotalTime] = useState(0);
  const [completedExercises, setCompletedExercises] = useState<string[]>([]);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const totalTimerRef = useRef<NodeJS.Timeout | null>(null);

  const currentExercise = day.exercises[currentExerciseIndex];

  // Total time counter
  useEffect(() => {
    totalTimerRef.current = setInterval(() => {
      setTotalTime(prev => prev + 1);
    }, 1000);
    return () => {
      if (totalTimerRef.current) clearInterval(totalTimerRef.current);
    };
  }, []);

  // Exercise/Rest timer
  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      handleTimerComplete();
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, timeLeft]);

  const handleTimerComplete = () => {
    setIsActive(false);
    if (isResting) {
      setIsResting(false);
      // If it was rest between rounds, we already incremented round
    } else {
      // If it was a timed exercise, move to next
      handleNext();
    }
  };

  const handleNext = () => {
    if (currentExerciseIndex < day.exercises.length - 1) {
      setCompletedExercises(prev => [...prev, currentExercise.id]);
      setCurrentExerciseIndex(prev => prev + 1);
      const nextEx = day.exercises[currentExerciseIndex + 1];
      if (nextEx.duration) {
        setTimeLeft(nextEx.duration);
        setIsActive(true);
      } else {
        setTimeLeft(0);
        setIsActive(false);
      }
    } else {
      // End of round
      if (currentRound < day.rounds) {
        setCompletedExercises(prev => [...prev, currentExercise.id]);
        setCurrentRound(prev => prev + 1);
        setCurrentExerciseIndex(0);
        setIsResting(true);
        setTimeLeft(day.restBetweenRounds);
        setIsActive(true);
      } else {
        // Workout complete
        const session: WorkoutSession = {
          id: Date.now().toString(),
          dayId: day.id,
          date: new Date().toISOString(),
          duration: totalTime,
          roundsCompleted: currentRound,
          completedExercises: [...completedExercises, currentExercise.id]
        };
        onComplete(session);
      }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = ((currentRound - 1) * day.exercises.length + currentExerciseIndex + 1) / (day.rounds * day.exercises.length) * 100;

  return (
    <div className="fixed inset-0 bg-white z-50 flex flex-col">
      <header className="px-6 py-4 flex justify-between items-center border-b border-gray-100">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">正在訓練</span>
          <h2 className="font-bold">{day.title}</h2>
        </div>
        <Button variant="ghost" size="icon" onClick={onCancel}>
          <X className="w-6 h-6" />
        </Button>
      </header>

      <div className="px-6 py-2">
        <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">
          <span>進度</span>
          <span>第 {currentRound} / {day.rounds} 輪</span>
        </div>
        <Progress value={progress} className="h-1.5" />
      </div>

      <main className="flex-1 flex flex-col items-center justify-center p-8 text-center md:flex-row md:gap-12 md:text-left">
        <AnimatePresence mode="wait">
          {isResting ? (
            <motion.div
              key="rest"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="space-y-6"
            >
              <div className="w-48 h-48 rounded-full border-8 border-green-500 flex flex-col items-center justify-center">
                <span className="text-xs font-bold uppercase tracking-widest text-green-600">休息時間</span>
                <span className="text-5xl font-mono font-bold">{formatTime(timeLeft)}</span>
              </div>
              <div>
                <h3 className="text-2xl font-bold">深呼吸，準備下一輪</h3>
                <p className="text-gray-500 mt-2">下一組：{day.exercises[0].name}</p>
              </div>
              <Button 
                onClick={() => { setIsResting(false); setTimeLeft(0); setIsActive(false); }}
                className="bg-black text-white px-8 py-6 rounded-2xl font-bold"
              >
                跳過休息
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key={currentExercise.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="w-full max-w-sm space-y-8"
            >
              <div className="space-y-2">
                <Badge variant="outline" className="px-3 py-1 border-black/10 text-black/60">
                  動作 {currentExerciseIndex + 1} / {day.exercises.length}
                </Badge>
                <h3 className="text-4xl font-bold tracking-tight">{currentExercise.name}</h3>
                <p className="text-xl text-gray-500 font-medium">{currentExercise.target}</p>
              </div>

              {currentExercise.duration ? (
                <div className="flex flex-col items-center gap-6">
                  <div className="relative w-56 h-56 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90">
                      <circle
                        cx="112"
                        cy="112"
                        r="100"
                        fill="none"
                        stroke="#f3f4f6"
                        strokeWidth="12"
                      />
                      <motion.circle
                        cx="112"
                        cy="112"
                        r="100"
                        fill="none"
                        stroke="black"
                        strokeWidth="12"
                        strokeDasharray="628"
                        animate={{ strokeDashoffset: 628 - (628 * timeLeft) / currentExercise.duration }}
                        transition={{ duration: 1, ease: "linear" }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-5xl font-mono font-bold">{formatTime(timeLeft)}</span>
                      <TimerIcon className="w-5 h-5 text-gray-300 mt-2" />
                    </div>
                  </div>
                  
                  <div className="flex gap-4">
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="w-14 h-14 rounded-full border-2"
                      onClick={() => { setTimeLeft(currentExercise.duration || 0); setIsActive(false); }}
                    >
                      <RotateCcw className="w-6 h-6" />
                    </Button>
                    <Button 
                      size="icon" 
                      className="w-14 h-14 rounded-full bg-black text-white"
                      onClick={() => setIsActive(!isActive)}
                    >
                      {isActive ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 fill-white" />}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="py-12">
                  <div className="w-32 h-32 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-8">
                    <Dumbbell className="w-12 h-12 text-black" />
                  </div>
                  <Button 
                    onClick={handleNext}
                    className="w-full bg-black text-white py-8 rounded-3xl text-xl font-bold flex items-center justify-center gap-3 shadow-xl"
                  >
                    完成此組 <ArrowRight className="w-6 h-6" />
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="p-4 md:p-8 border-t border-gray-100 flex justify-between items-center text-gray-400">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold uppercase tracking-widest">總時間</span>
          <span className="font-mono font-bold text-black">{formatTime(totalTime)}</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] font-bold uppercase tracking-widest">下一組</span>
          <span className="font-bold text-black truncate max-w-[150px] md:max-w-[300px]">
            {currentExerciseIndex < day.exercises.length - 1 
              ? day.exercises[currentExerciseIndex + 1].name 
              : (currentRound < day.rounds ? "休息時間" : "完成訓練")}
          </span>
        </div>
      </footer>
    </div>
  );
}
