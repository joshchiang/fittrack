import { WorkoutSession, UserProfile } from '../types';

const SESSIONS_KEY = 'fittrack_sessions';
const PROFILE_KEY = 'fittrack_profile';

function getJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const storage = {
  getSessions: (): WorkoutSession[] => getJson(SESSIONS_KEY, []),

  saveSession: (session: WorkoutSession) => {
    const sessions = storage.getSessions();
    sessions.push(session);
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  },

  getProfile: (): UserProfile | null => getJson(PROFILE_KEY, null),

  saveProfile: (profile: UserProfile) => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  },
};
