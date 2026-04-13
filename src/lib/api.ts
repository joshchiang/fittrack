const API_BASE = '';

let cachedPublicKey: CryptoKey | null = null;
let cachedPublicKeyPem: string | null = null;

/** Fetch RSA public key from server and import as CryptoKey */
async function getPublicKey(): Promise<CryptoKey> {
  if (cachedPublicKey) return cachedPublicKey;

  const res = await fetch(`${API_BASE}/api/auth/public-key`);
  const { publicKey: pem } = await res.json();
  cachedPublicKeyPem = pem;

  const binaryDer = pemToArrayBuffer(pem);
  cachedPublicKey = await crypto.subtle.importKey(
    'spki',
    binaryDer,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt'],
  );
  return cachedPublicKey;
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const b64 = pem.replace(/-----[^-]+-----/g, '').replace(/\s/g, '');
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

/** Encrypt password with RSA-OAEP using server's public key */
async function encryptPassword(password: string): Promise<string> {
  const key = await getPublicKey();
  const encoded = new TextEncoder().encode(password);
  const encrypted = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, key, encoded);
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

// --- API calls ---

async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getToken();
  return fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
}

export async function login(username: string, password: string) {
  const encryptedPassword = await encryptPassword(password);
  const res = await authFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, encryptedPassword }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '登入失敗');
  setAuth(data.token, data.user);
  return data;
}

export async function register(username: string, email: string, password: string, name?: string) {
  const encryptedPassword = await encryptPassword(password);
  const res = await authFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, email, encryptedPassword, name }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '註冊失敗');
  return data;
}

export async function fetchSessions() {
  const res = await authFetch('/api/sessions');
  if (!res.ok) throw new Error('無法取得訓練紀錄');
  return res.json();
}

export async function saveSessionToServer(session: {
  dayId: number;
  duration: number;
  roundsCompleted: number;
  completedExercises: string[];
}) {
  const res = await authFetch('/api/sessions', {
    method: 'POST',
    body: JSON.stringify(session),
  });
  if (!res.ok) throw new Error('無法儲存訓練紀錄');
  return res.json();
}

// --- Custom Workouts ---

export async function fetchCustomWorkouts() {
  const res = await authFetch('/api/workouts');
  if (!res.ok) throw new Error('無法取得自訂菜單');
  return res.json();
}

export async function createCustomWorkout(workout: {
  title: string;
  subtitle?: string;
  rounds?: number;
  restBetweenRounds?: number;
  scheduleDays?: number[];
  exercises: { name: string; target: string; reps?: string; duration?: number; description?: string }[];
}) {
  const res = await authFetch('/api/workouts', {
    method: 'POST',
    body: JSON.stringify(workout),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '建立失敗');
  return data;
}

export async function updateCustomWorkout(id: number, workout: {
  title: string;
  subtitle?: string;
  rounds?: number;
  restBetweenRounds?: number;
  scheduleDays?: number[];
  exercises: { name: string; target: string; reps?: string; duration?: number; description?: string }[];
}) {
  const res = await authFetch(`/api/workouts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(workout),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '更新失敗');
  return data;
}

export async function deleteCustomWorkout(id: number) {
  const res = await authFetch(`/api/workouts/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '刪除失敗');
  return data;
}

// --- Body Measurements ---

export async function fetchBodyProfile() {
  const res = await authFetch('/api/measurements/profile');
  if (!res.ok) throw new Error('無法取得身體資料');
  return res.json();
}

export async function updateBodyProfile(data: { height?: number; gender?: 'male' | 'female'; birthDate?: string }) {
  const res = await authFetch('/api/measurements/profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('更新失敗');
  return res.json();
}

export async function fetchMeasurements() {
  const res = await authFetch('/api/measurements');
  if (!res.ok) throw new Error('無法取得測量紀錄');
  return res.json();
}

export async function saveMeasurement(data: {
  date: string;
  weight?: number;
  bodyFat?: number;
  visceralFat?: number;
  muscleMass?: number;
}) {
  const res = await authFetch('/api/measurements', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('儲存失敗');
  return res.json();
}

export async function deleteMeasurement(id: number) {
  const res = await authFetch(`/api/measurements/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('刪除失敗');
  return res.json();
}
