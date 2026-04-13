import { WorkoutSession, UserProfile } from '../types';

const SESSIONS_KEY = 'fittrack_sessions';
const PROFILE_KEY = 'fittrack_profile';

export const storage = {
  getSessions: (): WorkoutSession[] => {
    const data = localStorage.getItem(SESSIONS_KEY);
    return data ? JSON.parse(data) : [];
  },
  saveSession: (session: WorkoutSession) => {
    const sessions = storage.getSessions();
    sessions.push(session);
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  },
  getProfile: (): UserProfile | null => {
    const data = localStorage.getItem(PROFILE_KEY);
    return data ? JSON.parse(data) : null;
  },
  saveProfile: (profile: UserProfile) => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  }
};
