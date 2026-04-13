import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Scale, Ruler, TrendingDown, TrendingUp, Minus, Plus, Trash2, User, Calendar,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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

export default function BodyTracker() {
  const [profile, setProfile] = useState<BodyProfile>({ height: null, gender: null, birthDate: null });
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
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

  const load = async () => {
    try {
      const [p, m] = await Promise.all([fetchBodyProfile(), fetchMeasurements()]);
      setProfile(p);
      setMeasurements(m);
      setHeight(p.height ? String(p.height) : '');
      setGender(p.gender || '');
      setBirthDate(p.birthDate || '');
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSaveProfile = async () => {
    try {
      await updateBodyProfile({
        height: height ? Number(height) : undefined,
        gender: gender as 'male' | 'female' || undefined,
        birthDate: birthDate || undefined,
      });
      setProfile({ height: height ? Number(height) : null, gender: gender as any || null, birthDate: birthDate || null });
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
      // Reset form values but keep date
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
      setMeasurements(prev => prev.filter(m => m.id !== id));
    } catch { /* ignore */ }
  };

  // Trend calculation
  const getTrend = (field: keyof Measurement) => {
    if (measurements.length < 2) return null;
    const curr = measurements[0][field] as number | null;
    const prev = measurements[1][field] as number | null;
    if (curr == null || prev == null) return null;
    const diff = curr - prev;
    if (Math.abs(diff) < 0.1) return { icon: Minus, color: 'text-gray-400', value: '持平' };
    return diff > 0
      ? { icon: TrendingUp, color: field === 'muscleMass' ? 'text-green-500' : 'text-red-400', value: `+${diff.toFixed(1)}` }
      : { icon: TrendingDown, color: field === 'muscleMass' ? 'text-red-400' : 'text-green-500', value: diff.toFixed(1) };
  };

  const latest = measurements[0] || null;

  if (loading) return <div className="py-20 text-center text-gray-400">載入中...</div>;

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-3xl font-bold tracking-tight">身體測量</h2>
        <p className="text-gray-500">追蹤你的身體變化</p>
      </header>

      {/* Body Profile Card */}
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
                <div>
                  <label className="text-xs font-bold text-gray-400 mb-1 block">身高 (cm)</label>
                  <input type="number" value={height} onChange={e => setHeight(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
                    placeholder="172" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 mb-1 block">性別</label>
                  <div className="flex gap-2">
                    <button onClick={() => setGender('male')}
                      className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-colors ${gender === 'male' ? 'bg-black text-white border-black' : 'bg-gray-50 text-gray-500 border-gray-200'}`}>
                      男
                    </button>
                    <button onClick={() => setGender('female')}
                      className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-colors ${gender === 'female' ? 'bg-black text-white border-black' : 'bg-gray-50 text-gray-500 border-gray-200'}`}>
                      女
                    </button>
                  </div>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 mb-1 block">出生日期</label>
                <input type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-black/10" />
              </div>
              <Button onClick={handleSaveProfile} className="w-full bg-black text-white rounded-xl">儲存</Button>
            </div>
          ) : (
            <div className="flex gap-6 flex-wrap">
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4 text-gray-400" />
                <span className="text-sm font-medium">{profile.height ? `${profile.height} cm` : '未設定'}</span>
              </div>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-gray-400" />
                <span className="text-sm font-medium">{profile.gender === 'male' ? '男' : profile.gender === 'female' ? '女' : '未設定'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span className="text-sm font-medium">{profile.birthDate ? `${calcAge(profile.birthDate)} 歲` : '未設定'}</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Latest Stats */}
      {latest && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: '體重', value: latest.weight, unit: 'kg', field: 'weight' as const },
            { label: '體脂率', value: latest.bodyFat, unit: '%', field: 'bodyFat' as const },
            { label: '內臟脂肪', value: latest.visceralFat, unit: '', field: 'visceralFat' as const },
            { label: '肌肉含量', value: latest.muscleMass, unit: '%', field: 'muscleMass' as const },
          ].map((item) => {
            const trend = getTrend(item.field);
            return (
              <Card key={item.field} className="border-none shadow-sm">
                <CardContent className="p-3 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold mb-1">{item.label}</div>
                  <div className="text-xl font-bold">
                    {item.value != null ? `${item.value}${item.unit}` : '-'}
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

      {/* Add Measurement Form */}
      <Card className="border-none shadow-md">
        <CardContent className="p-5 space-y-4">
          <h3 className="font-bold">新增測量</h3>
          <div>
            <label className="text-xs font-bold text-gray-400 mb-1 block">日期</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-black/10" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-gray-400 mb-1 block">體重 (kg)</label>
              <input type="number" step="0.1" value={weight} onChange={e => setWeight(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
                placeholder="79.0" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 mb-1 block">體脂率 (%)</label>
              <input type="number" step="0.1" value={bodyFat} onChange={e => setBodyFat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
                placeholder="26.0" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 mb-1 block">內臟脂肪</label>
              <input type="number" step="0.1" value={visceralFat} onChange={e => setVisceralFat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
                placeholder="13" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 mb-1 block">肌肉含量 (%)</label>
              <input type="number" step="0.1" value={muscleMass} onChange={e => setMuscleMass(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
                placeholder="33.0" />
            </div>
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
                    <div>
                      <div className="text-gray-400">體重</div>
                      <div className="font-bold">{m.weight != null ? `${m.weight}` : '-'}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">體脂</div>
                      <div className="font-bold">{m.bodyFat != null ? `${m.bodyFat}%` : '-'}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">內臟</div>
                      <div className="font-bold">{m.visceralFat != null ? `${m.visceralFat}` : '-'}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">肌肉</div>
                      <div className="font-bold">{m.muscleMass != null ? `${m.muscleMass}%` : '-'}</div>
                    </div>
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

function calcAge(birthDate: string): number {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}
