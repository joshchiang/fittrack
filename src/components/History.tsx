import { format } from 'date-fns';
import { Trophy, Calendar, Clock, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { WorkoutSession, WorkoutDay } from '@/types';

interface HistoryProps {
  sessions: WorkoutSession[];
  workoutDays: WorkoutDay[];
}

export default function History({ sessions, workoutDays }: HistoryProps) {
  const sortedSessions = [...sessions].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    return `${mins} 分鐘`;
  };

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-3xl font-bold tracking-tight">訓練紀錄</h2>
        <p className="text-gray-500">回顧你的進步與汗水</p>
      </header>

      {sortedSessions.length === 0 ? (
        <div className="py-20 text-center space-y-4">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
            <Calendar className="w-8 h-8 text-gray-300" />
          </div>
          <p className="text-gray-400">尚無紀錄，開始你的第一次訓練吧！</p>
        </div>
      ) : (
        <div className="space-y-4 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
          {sortedSessions.map((session) => {
            const day = workoutDays.find(d => d.id === session.dayId);
            return (
              <Card key={session.id} className="border-none shadow-sm overflow-hidden">
                <CardContent className="p-0">
                  <div className="p-4 flex items-center justify-between border-b border-gray-50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-black text-white rounded-xl flex items-center justify-center font-bold">
                        {session.dayId}
                      </div>
                      <div>
                        <div className="font-bold">{day?.title || "未知訓練"}</div>
                        <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                          {format(new Date(session.date), 'yyyy/MM/dd HH:mm')}
                        </div>
                      </div>
                    </div>
                    <Trophy className="w-5 h-5 text-yellow-500" />
                  </div>
                  <div className="grid grid-cols-3 divide-x divide-gray-50 bg-gray-50/50">
                    <div className="p-3 text-center">
                      <div className="text-xs text-gray-400 mb-1">時長</div>
                      <div className="text-sm font-bold">{formatDuration(session.duration)}</div>
                    </div>
                    <div className="p-3 text-center">
                      <div className="text-xs text-gray-400 mb-1">輪數</div>
                      <div className="text-sm font-bold">{session.roundsCompleted} 輪</div>
                    </div>
                    <div className="p-3 text-center">
                      <div className="text-xs text-gray-400 mb-1">動作</div>
                      <div className="text-sm font-bold">{session.completedExercises.length} 個</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
