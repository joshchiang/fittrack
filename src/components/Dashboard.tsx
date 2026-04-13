import { Play, CheckCircle2, Trophy, Dumbbell, Plus, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { WorkoutSession, WorkoutDay } from '@/types';
import { format, startOfWeek, endOfWeek, isWithinInterval } from 'date-fns';

interface DashboardProps {
  onStartWorkout: (day: WorkoutDay) => void;
  onNavigateToCustom: () => void;
  sessions: WorkoutSession[];
  workoutDays: WorkoutDay[];
}

export default function Dashboard({ onStartWorkout, onNavigateToCustom, sessions, workoutDays }: DashboardProps) {
  const today = new Date();
  const dayOfWeek = today.getDay();

  // Derive training days from all custom workouts' scheduleDays
  const trainingDays = Array.from(
    new Set(workoutDays.flatMap((d) => d.scheduleDays || []))
  ).sort();
  const isTrainingDay = trainingDays.includes(dayOfWeek);

  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 });

  const sessionsThisWeek = sessions.filter(s =>
    isWithinInterval(new Date(s.date), { start: weekStart, end: weekEnd })
  );

  // Recommend based on DB workout days
  const recommendedDay = workoutDays.length > 0
    ? workoutDays[sessionsThisWeek.length % workoutDays.length]
    : null;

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
            const isTraining = trainingDays.includes(i);
            const isTodayDay = new Date().getDay() === i;
            const dayWorkouts = workoutDays.filter((w) => w.scheduleDays?.includes(i));
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className={`w-full aspect-square rounded-xl flex flex-col items-center justify-center border ${
                    isTodayDay ? 'border-black bg-black text-white' :
                    isTraining ? 'border-gray-200 bg-white text-black' : 'border-transparent bg-gray-100 text-gray-400'
                  }`}
                >
                  <span className="text-[10px] font-bold">{day}</span>
                  {isTraining && <div className={`w-1 h-1 rounded-full mt-1 ${isTodayDay ? 'bg-white' : 'bg-black'}`} />}
                </div>
                {dayWorkouts.length > 0 && (
                  <div className="text-[8px] text-gray-400 text-center leading-tight truncate w-full">
                    {dayWorkouts.map((w) => w.title).join('、')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {trainingDays.length > 0 && (
          <p className="text-[10px] text-gray-400 mt-2 text-center uppercase tracking-widest font-bold">
            安排：{trainingDays.map((d) => '週' + ['日','一','二','三','四','五','六'][d]).join(' / ')}
          </p>
        )}
      </section>

      {workoutDays.length === 0 ? (
        <section>
          <Card className="border-none shadow-md overflow-hidden">
            <CardContent className="p-0">
              <div className="bg-gradient-to-br from-gray-900 to-black text-white p-8 text-center space-y-6">
                <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center mx-auto">
                  <Dumbbell className="w-10 h-10 text-white/70" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold">請先建立訓練</h3>
                  <p className="text-gray-400 mt-2 text-sm leading-relaxed">
                    你還沒有任何訓練計畫。<br />
                    前往「自訂菜單」建立專屬於你的訓練，<br />
                    或匯入其他人分享的菜單。
                  </p>
                </div>
                <div className="space-y-3">
                  <Button
                    onClick={onNavigateToCustom}
                    className="w-full bg-white text-black hover:bg-gray-200 font-bold py-6 rounded-xl gap-2"
                  >
                    <Plus className="w-5 h-5" /> 建立我的訓練計畫
                  </Button>
                  <button
                    onClick={onNavigateToCustom}
                    className="text-sm text-gray-400 hover:text-white transition-colors flex items-center gap-1 mx-auto"
                  >
                    或匯入現有菜單 <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="bg-gray-50 p-5 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400">快速上手</h4>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-black text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">1</div>
                  <p className="text-sm text-gray-600">點擊上方按鈕，進入自訂菜單頁面</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-black text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">2</div>
                  <p className="text-sm text-gray-600">新增菜單，設定名稱、輪數，加入動作</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-black text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">3</div>
                  <p className="text-sm text-gray-600">回到首頁，開始你的第一次訓練！</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>
      ) : (
        <>
          {recommendedDay && (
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
                      onClick={() => onStartWorkout(recommendedDay)}
                      className="w-full bg-white text-black hover:bg-gray-200 font-bold py-6 rounded-xl"
                    >
                      開始訓練
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </section>
          )}

          <section>
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">所有訓練計畫</h3>
            <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0 lg:grid-cols-3">
              {workoutDays.map((day) => (
                <Card key={day.id} className="border-none shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => onStartWorkout(day)}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center font-bold text-sm">
                        {day.title.charAt(0)}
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
        </>
      )}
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
