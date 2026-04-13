export type Exercise = {
  id: string;
  name: string;
  target: string;
  reps?: string;
  duration?: number; // in seconds
  description?: string;
};

export type WorkoutDay = {
  id: number;
  title: string;
  subtitle: string;
  exercises: Exercise[];
  rounds: number;
  restBetweenRounds: number; // in seconds
  scheduleDays?: number[]; // weekday numbers: 0=Sun, 1=Mon, ..., 6=Sat
  isPublic?: boolean; // true = 公用模板，不可直接編輯/刪除
};

export type WorkoutSession = {
  id: string;
  dayId: number;
  date: string;
  duration: number; // total duration in seconds
  roundsCompleted: number;
  completedExercises: string[]; // exercise ids
};

export type UserProfile = {
  name: string;
  startDate: string;
  remindersEnabled: boolean;
  reminderTime: string;
};
