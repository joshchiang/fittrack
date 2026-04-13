// --- Crypto helpers ---

let cachedPublicKey: CryptoKey | null = null;

async function getPublicKey(): Promise<CryptoKey> {
  if (cachedPublicKey) return cachedPublicKey;

  const res = await fetch('/api/auth/public-key');
  const { publicKey: pem } = await res.json();

  const b64 = pem.replace(/-----[^-]+-----/g, '').replace(/\s/g, '');
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

  cachedPublicKey = await crypto.subtle.importKey(
    'spki', bytes.buffer,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false, ['encrypt'],
  );
  return cachedPublicKey;
}

async function encryptPassword(password: string): Promise<string> {
  const key = await getPublicKey();
  const encrypted = await crypto.subtle.encrypt(
    { name: 'RSA-OAEP' }, key, new TextEncoder().encode(password),
  );
  return btoa(String.fromCharCode(...new Uint8Array(encrypted)));
}

// --- Token management ---

const TOKEN_KEY = 'fittrack_token';
const USER_KEY = 'fittrack_user';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser(): { id: number; username: string } | null {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setAuth(token: string, user: { id: number; username: string }) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function isLoggedIn(): boolean {
  return !!getToken();
}

// --- Core fetch wrapper ---

async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers as Record<string, string>,
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return fetch(url, { ...options, headers });
}

/** Fetch JSON with automatic error handling */
async function api<T = any>(url: string, options?: RequestInit, errorMsg?: string): Promise<T> {
  const res = await authFetch(url, options ?? {});
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || errorMsg || '請求失敗');
  return data;
}

function post<T = any>(url: string, body: unknown, errorMsg?: string): Promise<T> {
  return api(url, { method: 'POST', body: JSON.stringify(body) }, errorMsg);
}

function put<T = any>(url: string, body: unknown, errorMsg?: string): Promise<T> {
  return api(url, { method: 'PUT', body: JSON.stringify(body) }, errorMsg);
}

function del<T = any>(url: string, errorMsg?: string): Promise<T> {
  return api(url, { method: 'DELETE' }, errorMsg);
}

// --- Auth ---

export async function login(username: string, password: string) {
  const encryptedPassword = await encryptPassword(password);
  const data = await post('/api/auth/login', { username, encryptedPassword }, '登入失敗');
  setAuth(data.token, data.user);
  return data;
}

export async function register(username: string, email: string, password: string, name?: string) {
  const encryptedPassword = await encryptPassword(password);
  return post('/api/auth/register', { username, email, encryptedPassword, name }, '註冊失敗');
}

// --- Sessions ---

export function fetchSessions() {
  return api('/api/sessions', undefined, '無法取得訓練紀錄');
}

export function saveSessionToServer(session: {
  dayId: number; duration: number; roundsCompleted: number; completedExercises: string[];
}) {
  return post('/api/sessions', session, '無法儲存訓練紀錄');
}

// --- Custom Workouts ---

type WorkoutPayload = {
  title: string;
  subtitle?: string;
  rounds?: number;
  restBetweenRounds?: number;
  scheduleDays?: number[];
  exercises: { name: string; target: string; reps?: string; duration?: number; description?: string }[];
};

export function fetchCustomWorkouts() {
  return api('/api/workouts', undefined, '無法取得自訂菜單');
}

export function fetchPublicWorkouts() {
  return api('/api/public-workouts', undefined, '無法取得公用菜單');
}

export function createCustomWorkout(workout: WorkoutPayload) {
  return post('/api/workouts', workout, '建立失敗');
}

export function updateCustomWorkout(id: number, workout: WorkoutPayload) {
  return put(`/api/workouts/${id}`, workout, '更新失敗');
}

export function deleteCustomWorkout(id: number) {
  return del(`/api/workouts/${id}`, '刪除失敗');
}

// --- Body Measurements ---

export function fetchBodyProfile() {
  return api('/api/measurements/profile', undefined, '無法取得身體資料');
}

export function updateBodyProfile(data: { height?: number; gender?: 'male' | 'female'; birthDate?: string }) {
  return put('/api/measurements/profile', data, '更新失敗');
}

export function fetchMeasurements() {
  return api('/api/measurements', undefined, '無法取得測量紀錄');
}

export function saveMeasurement(data: {
  date: string; weight?: number; bodyFat?: number; visceralFat?: number; muscleMass?: number;
}) {
  return post('/api/measurements', data, '儲存失敗');
}

export function deleteMeasurement(id: number) {
  return del(`/api/measurements/${id}`, '刪除失敗');
}
