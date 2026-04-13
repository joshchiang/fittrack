import { useState, useEffect, useMemo, useCallback } from 'react';
import type React from 'react';
import { Ruler, TrendingDown, TrendingUp, Minus, Trash2, User, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  fetchBodyProfile, updateBodyProfile,
  fetchMeasurements, saveMeasurement, deleteMeasurement,
} from '@/lib/api';

type BodyProfile = { height: number | null; gender: 'male' | 'female' | null; birthDate: string | null };
type Measurement = {
  id: number; date: string;
  weight: number | null; bodyFat: number | null;
  visceralFat: number | null; muscleMass: number | null;
};

type MeasurementField = 'weight' | 'bodyFat' | 'visceralFat' | 'muscleMass';

const INPUT_CLS = 'w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-black/10';

const STAT_FIELDS: { label: string; unit: string; field: MeasurementField }[] = [
  { label: '體重', unit: 'kg', field: 'weight' },
  { label: '體脂率', unit: '%', field: 'bodyFat' },
  { label: '內臟脂肪', unit: '', field: 'visceralFat' },
  { label: '肌肉含量', unit: '%', field: 'muscleMass' },
];

function calcAge(birthDate: string): number {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

function getTrend(measurements: Measurement[], field: MeasurementField) {
  if (measurements.length < 2) return null;
  const curr = measurements[0][field];
  const prev = measurements[1][field];
  if (curr == null || prev == null) return null;
  const diff = curr - prev;
  if (Math.abs(diff) < 0.1) return { icon: Minus, color: 'text-gray-400', value: '持平' };
  const positive = diff > 0;
  const goodUp = field === 'muscleMass';
  return {
    icon: positive ? TrendingUp : TrendingDown,
    color: (positive === goodUp) ? 'text-green-500' : 'text-red-400',
    value: `${positive ? '+' : ''}${diff.toFixed(1)}`,
  };
}

/* ── Reusable field component ── */

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-bold text-gray-400 mb-1 block">{label}</label>
      {children}
    </div>
  );
}

function NumericInput({ value, onChange, placeholder, step = '0.1' }: {
  value: string; onChange: (v: string) => void; placeholder: string; step?: string;
}) {
  return (
    <input type="number" step={step} value={value}
      onChange={(e) => onChange(e.target.value)}
      className={INPUT_CLS} placeholder={placeholder} />
  );
}

/* ── Main component ── */

export default function BodyTracker() {
  const [profile, setProfile] = useState<BodyProfile>({ height: null, gender: null, birthDate: null });
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [loading, setLoading] = useState(true);

  // Form
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [weight, setWeight] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [visceralFat, setVisceralFat] = useState('');
  const [muscleMass, setMuscleMass] = useState('');
  const [height, setHeight] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | ''>('');
  const [birthDate, setBirthDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showProfileEdit, setShowProfileEdit] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, m] = await Promise.all([fetchBodyProfile(), fetchMeasurements()]);
      setProfile(p);
      setMeasurements(m);
      setHeight(p.height ? String(p.height) : '');
      setGender(p.gender || '');
      setBirthDate(p.birthDate || '');
    } catch { /* offline fallback */ }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSaveProfile = async () => {
    try {
      await updateBodyProfile({
        height: height ? Number(height) : undefined,
        gender: gender || undefined,
        birthDate: birthDate || undefined,
      });
      setProfile({
        height: height ? Number(height) : null,
        gender: gender || null,
        birthDate: birthDate || null,
      });
      setShowProfileEdit(false);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSaveMeasurement = async () => {
    setError('');
    if (!weight && !bodyFat && !visceralFat && !muscleMass) {
      setError('請至少填寫一項數據');
      return;
    }
    setSaving(true);
    try {
      await saveMeasurement({
        date,
        weight: weight ? Number(weight) : undefined,
        bodyFat: bodyFat ? Number(bodyFat) : undefined,
        visceralFat: visceralFat ? Number(visceralFat) : undefined,
        muscleMass: muscleMass ? Number(muscleMass) : undefined,
      });
      await load();
      setWeight(''); setBodyFat(''); setVisceralFat(''); setMuscleMass('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('確定刪除此筆紀錄？')) return;
    try {
      await deleteMeasurement(id);
      setMeasurements((prev) => prev.filter((m) => m.id !== id));
    } catch { /* ignore */ }
  };

  const trends = useMemo(
    () => Object.fromEntries(STAT_FIELDS.map((s) => [s.field, getTrend(measurements, s.field)])) as Record<MeasurementField, ReturnType<typeof getTrend>>,
    [measurements],
  );

  const latest = measurements[0] ?? null;

  if (loading) return <div className="py-20 text-center text-gray-400">載入中...</div>;

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-3xl font-bold tracking-tight">身體測量</h2>
        <p className="text-gray-500">追蹤你的身體變化</p>
      </header>

      {/* Body Profile */}
      <Card className="border-none shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">基本資料</h3>
            <Button variant="ghost" size="sm" onClick={() => setShowProfileEdit(!showProfileEdit)} className="text-xs">
              {showProfileEdit ? '取消' : '編輯'}
            </Button>
          </div>
          {showProfileEdit ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <FormField label="身高 (cm)">
                  <NumericInput value={height} onChange={setHeight} placeholder="172" step="1" />
                </FormField>
                <FormField label="性別">
                  <div className="flex gap-2">
                    {(['male', 'female'] as const).map((g) => (
                      <button key={g} onClick={() => setGender(g)}
                        className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-colors ${gender === g ? 'bg-black text-white border-black' : 'bg-gray-50 text-gray-500 border-gray-200'}`}>
                        {g === 'male' ? '男' : '女'}
                      </button>
                    ))}
                  </div>
                </FormField>
              </div>
              <FormField label="出生日期">
                <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className={INPUT_CLS} />
              </FormField>
              <Button onClick={handleSaveProfile} className="w-full bg-black text-white rounded-xl">儲存</Button>
            </div>
          ) : (
            <div className="flex gap-6 flex-wrap">
              {[
                { icon: Ruler, text: profile.height ? `${profile.height} cm` : '未設定' },
                { icon: User, text: profile.gender === 'male' ? '男' : profile.gender === 'female' ? '女' : '未設定' },
                { icon: Calendar, text: profile.birthDate ? `${calcAge(profile.birthDate)} 歲` : '未設定' },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-gray-400" />
                  <span className="text-sm font-medium">{text}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Latest Stats */}
      {latest && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {STAT_FIELDS.map(({ label, unit, field }) => {
            const trend = trends[field];
            return (
              <Card key={field} className="border-none shadow-sm">
                <CardContent className="p-3 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold mb-1">{label}</div>
                  <div className="text-xl font-bold">
                    {latest[field] != null ? `${latest[field]}${unit}` : '-'}
                  </div>
                  {trend && (
                    <div className={`flex items-center justify-center gap-1 text-xs mt-1 ${trend.color}`}>
                      <trend.icon className="w-3 h-3" />
                      <span>{trend.value}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Measurement */}
      <Card className="border-none shadow-md">
        <CardContent className="p-5 space-y-4">
          <h3 className="font-bold">新增測量</h3>
          <FormField label="日期">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={INPUT_CLS} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="體重 (kg)">
              <NumericInput value={weight} onChange={setWeight} placeholder="79.0" />
            </FormField>
            <FormField label="體脂率 (%)">
              <NumericInput value={bodyFat} onChange={setBodyFat} placeholder="26.0" />
            </FormField>
            <FormField label="內臟脂肪">
              <NumericInput value={visceralFat} onChange={setVisceralFat} placeholder="13" />
            </FormField>
            <FormField label="肌肉含量 (%)">
              <NumericInput value={muscleMass} onChange={setMuscleMass} placeholder="33.0" />
            </FormField>
          </div>
          {error && <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</div>}
          <Button onClick={handleSaveMeasurement} disabled={saving} className="w-full bg-black text-white py-5 rounded-xl font-bold">
            {saving ? '儲存中...' : '記錄今日數據'}
          </Button>
        </CardContent>
      </Card>

      {/* History */}
      {measurements.length > 0 && (
        <section>
          <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">歷史紀錄</h3>
          <div className="space-y-2 md:grid md:grid-cols-2 md:gap-3 md:space-y-0">
            {measurements.map((m) => (
              <Card key={m.id} className="border-none shadow-sm">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-gray-500">{m.date}</span>
                    <Button variant="ghost" size="icon-xs" onClick={() => handleDelete(m.id)}>
                      <Trash2 className="w-3 h-3 text-red-400" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    {STAT_FIELDS.map(({ label, unit, field }) => (
                      <div key={field}>
                        <div className="text-gray-400">{label.slice(0, 2)}</div>
                        <div className="font-bold">{m[field] != null ? `${m[field]}${unit}` : '-'}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
