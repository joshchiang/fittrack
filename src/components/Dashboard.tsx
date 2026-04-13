import { Play, Calendar, CheckCircle2, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { WORKOUT_PLAN } from '@/constants';
import { WorkoutSession } from '@/types';
import { format, isToday, startOfWeek, endOfWeek, isWithinInterval } from 'date-fns';

interface DashboardProps {
  onStartWorkout: (dayId: number) => void;
  sessions: WorkoutSession[];
}

export default function Dashboard({ onStartWorkout, sessions }: DashboardProps) {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0 is Sunday, 1 is Monday, etc.
  
  // Recommended days: Mon (1), Wed (3), Sun (0)
  const trainingDays = [1, 3, 0];
  const isTrainingDay = trainingDays.includes(dayOfWeek);
  
  // Find which day of the plan to recommend
  // Simple logic: count sessions this week and recommend the next day in plan
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
  
  const sessionsThisWeek = sessions.filter(s => 
    isWithinInterval(new Date(s.date), { start: weekStart, end: weekEnd })
  );
  
  const nextDayIndex = sessionsThisWeek.length % 3;
  const recommendedDay = WORKOUT_PLAN[nextDayIndex];

  const totalSessions = sessions.length;
  const streak = calculateStreak(sessions);

  return (
    <div className="space-y-6">
      <section>
        <div className="flex justify-between items-end mb-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">你好!</h2>
            <p className="text-gray-500">今天是 {format(today, 'MM月dd日 EEEE')}</p>
          </div>
          <Badge variant={isTrainingDay ? "default" : "secondary"} className="mb-1">
            {isTrainingDay ? "今日訓練日" : "今日休息日"}
          </Badge>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-white border-none shadow-sm">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <Trophy className="w-6 h-6 mb-2 text-yellow-500" />
              <div className="text-2xl font-bold">{totalSessions}</div>
              <div className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">總訓練次數</div>
            </CardContent>
          </Card>
          <Card className="bg-white border-none shadow-sm">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <CheckCircle2 className="w-6 h-6 mb-2 text-green-500" />
              <div className="text-2xl font-bold">{streak}</div>
              <div className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">連續天數</div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">訓練課表</h3>
        <div className="flex gap-2">
          {['日', '一', '二', '三', '四', '五', '六'].map((day, i) => {
            const isTraining = [0, 1, 3].includes(i);
            const isToday = new Date().getDay() === i;
            return (
              <div 
                key={i} 
                className={`flex-1 aspect-square rounded-xl flex flex-col items-center justify-center border ${
                  isToday ? 'border-black bg-black text-white' : 
                  isTraining ? 'border-gray-200 bg-white text-black' : 'border-transparent bg-gray-100 text-gray-400'
                }`}
              >
                <span className="text-[10px] font-bold">{day}</span>
                {isTraining && <div className={`w-1 h-1 rounded-full mt-1 ${isToday ? 'bg-white' : 'bg-black'}`} />}
              </div>
            );
          })}
        </div>
        <p className="text-[10px] text-gray-400 mt-2 text-center uppercase tracking-widest font-bold">建議安排：週一 / 週三 / 週日</p>
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">今日推薦訓練</h3>
        <Card className="overflow-hidden border-none shadow-md bg-black text-white">
          <CardContent className="p-0">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="text-2xl font-bold">{recommendedDay.title}</h4>
                  <p className="text-gray-400 text-sm">{recommendedDay.subtitle}</p>
                </div>
                <div className="bg-white/10 p-2 rounded-lg">
                  <Play className="w-6 h-6 fill-white" />
                </div>
              </div>
              
              <div className="space-y-3 mb-6">
                {recommendedDay.exercises.slice(0, 3).map((ex, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm text-gray-300">
                    <div className="w-1.5 h-1.5 bg-white/30 rounded-full" />
                    <span>{ex.name}</span>
                    <span className="ml-auto font-mono text-xs opacity-60">{ex.target}</span>
                  </div>
                ))}
                {recommendedDay.exercises.length > 3 && (
                  <div className="text-[10px] text-gray-500 uppercase tracking-widest">及其他 {recommendedDay.exercises.length - 3} 個動作</div>
                )}
              </div>

              <Button 
                onClick={() => onStartWorkout(recommendedDay.id)}
                className="w-full bg-white text-black hover:bg-gray-200 font-bold py-6 rounded-xl"
              >
                開始訓練
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">所有訓練計畫</h3>
        <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0 lg:grid-cols-3">
          {WORKOUT_PLAN.map((day) => (
            <Card key={day.id} className="border-none shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => onStartWorkout(day.id)}>
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center font-bold">
                    {day.id}
                  </div>
                  <div>
                    <div className="font-bold">{day.title}</div>
                    <div className="text-xs text-gray-500">{day.exercises.length} 個動作 · {day.rounds} 輪</div>
                  </div>
                </div>
                <Button variant="ghost" size="icon">
                  <Play className="w-4 h-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

function calculateStreak(sessions: WorkoutSession[]): number {
  if (sessions.length === 0) return 0;
  
  const sortedDates = sessions
    .map(s => new Date(s.date).setHours(0, 0, 0, 0))
    .sort((a, b) => b - a);
    
  const uniqueDates = Array.from(new Set(sortedDates));
  
  let streak = 0;
  let currentDate = new Date().setHours(0, 0, 0, 0);
  
  // Check if the most recent session was today or yesterday
  if (uniqueDates[0] < currentDate - 86400000) return 0;

  for (let i = 0; i < uniqueDates.length; i++) {
    if (uniqueDates[i] === currentDate || uniqueDates[i] === currentDate - 86400000 * i) {
      streak++;
    } else {
      break;
    }
  }
  
  return streak;
}
