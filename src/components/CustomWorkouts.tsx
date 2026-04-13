import { useState, useRef, useCallback } from 'react';
import type React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus, Trash2, Play, Pencil, X, Save, Timer, Hash, ChevronDown, ChevronUp,
  Download, Upload, Copy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { WorkoutDay } from '@/types';
import { createCustomWorkout, updateCustomWorkout, deleteCustomWorkout } from '@/lib/api';

interface CustomWorkoutsProps {
  customDays: WorkoutDay[];
  publicDays: WorkoutDay[];
  onRefresh: () => void;
  onStartWorkout: (day: WorkoutDay) => void;
}

type ExerciseForm = {
  name: string;
  target: string;
  type: 'reps' | 'duration';
  reps: string;
  duration: string;
};

const INPUT_CLS = 'w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-black/10';
const EX_INPUT_CLS = 'w-full px-2 py-1.5 rounded-lg border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-black/10';
const DAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'];

const emptyExercise = (): ExerciseForm => ({
  name: '', target: '', type: 'reps', reps: '', duration: '',
});

/** Serialize a WorkoutDay for JSON export (strips internal fields) */
function serializeDay(day: WorkoutDay) {
  return {
    title: day.title,
    subtitle: day.subtitle,
    rounds: day.rounds,
    restBetweenRounds: day.restBetweenRounds,
    ...(day.scheduleDays?.length ? { scheduleDays: day.scheduleDays } : {}),
    exercises: day.exercises.map((e) => ({
      name: e.name,
      target: e.target,
      ...(e.reps ? { reps: e.reps } : {}),
      ...(e.duration ? { duration: e.duration } : {}),
    })),
  };
}

function downloadJson(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function CustomWorkouts({ customDays, publicDays, onRefresh, onStartWorkout }: CustomWorkoutsProps) {
  const [editing, setEditing] = useState<WorkoutDay | null>(null);
  const [isNew, setIsNew] = useState(false);

  // Editor state
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [rounds, setRounds] = useState(4);
  const [rest, setRest] = useState(60);
  const [scheduleDays, setScheduleDays] = useState<number[]>([]);
  const [exercises, setExercises] = useState<ExerciseForm[]>([emptyExercise()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  const openNew = () => {
    setEditing(null);
    setIsNew(true);
    setTitle('');
    setSubtitle('');
    setRounds(4);
    setRest(60);
    setScheduleDays([]);
    setExercises([emptyExercise()]);
    setError('');
  };

  const openEdit = (day: WorkoutDay) => {
    // 公用菜單 → 自動 fork 成新菜單
    if (day.isPublic) {
      setEditing(null);
      setIsNew(true);
    } else {
      setEditing(day);
      setIsNew(false);
    }
    setTitle(day.title + (day.isPublic ? '（自訂）' : ''));
    setSubtitle(day.subtitle);
    setRounds(day.rounds);
    setRest(day.restBetweenRounds);
    setScheduleDays(day.scheduleDays || []);
    setExercises(
      day.exercises.map((e) => ({
        name: e.name,
        target: e.target,
        type: e.duration ? 'duration' as const : 'reps' as const,
        reps: e.reps || '',
        duration: e.duration ? String(e.duration) : '',
      })),
    );
    setError('');
  };

  const closeEditor = () => { setEditing(null); setIsNew(false); };

  const updateExercise = (i: number, field: keyof ExerciseForm, value: string) => {
    setExercises((prev) => prev.map((ex, idx) => (idx === i ? { ...ex, [field]: value } : ex)));
  };

  const removeExercise = (i: number) => {
    setExercises((prev) => prev.filter((_, idx) => idx !== i));
  };

  const moveExercise = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= exercises.length) return;
    setExercises((prev) => {
      const arr = [...prev];
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return arr;
    });
  };

  const toggleScheduleDay = useCallback((day: number) => {
    setScheduleDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  }, []);

  const handleSave = async () => {
    setError('');
    const validExercises = exercises.filter((e) => e.name.trim() && e.target.trim());
    if (!title.trim()) { setError('請輸入菜單名稱'); return; }
    if (validExercises.length === 0) { setError('請至少新增一個動作'); return; }

    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim(),
      rounds,
      restBetweenRounds: rest,
      scheduleDays: scheduleDays.length > 0 ? scheduleDays : undefined,
      exercises: validExercises.map((e) => ({
        name: e.name.trim(),
        target: e.target.trim(),
        reps: e.type === 'reps' ? e.reps || undefined : undefined,
        duration: e.type === 'duration' ? Number(e.duration) || undefined : undefined,
      })),
    };

    setSaving(true);
    try {
      if (isNew) {
        await createCustomWorkout(payload);
      } else if (editing) {
        await updateCustomWorkout(editing.id, payload);
      }
      closeEditor();
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('確定要刪除此菜單？')) return;
    try {
      await deleteCustomWorkout(id);
      onRefresh();
    } catch { /* ignore */ }
  };

  const handleExportAll = () => downloadJson(customDays.map(serializeDay), 'fittrack-workouts.json');
  const handleExportOne = (day: WorkoutDay) => downloadJson([serializeDay(day)], `fittrack-${day.title}.json`);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setError('');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const items = Array.isArray(parsed) ? parsed : [parsed];

      for (const item of items) {
        if (!item.title || !Array.isArray(item.exercises) || item.exercises.length === 0) {
          throw new Error('格式錯誤：每個菜單需要 title 和 exercises');
        }
        await createCustomWorkout({
          title: item.title,
          subtitle: item.subtitle || '',
          rounds: item.rounds || 4,
          restBetweenRounds: item.restBetweenRounds || 60,
          scheduleDays: item.scheduleDays || undefined,
          exercises: item.exercises.map((ex: any) => ({
            name: ex.name,
            target: ex.target,
            reps: ex.reps || undefined,
            duration: ex.duration || undefined,
          })),
        });
      }
      onRefresh();
    } catch (err: any) {
      setError(err.message || '匯入失敗');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const showEditor = isNew || editing !== null;

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">自訂菜單</h2>
          <p className="text-gray-500">打造專屬於你的訓練計畫</p>
        </div>
        {!showEditor && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={importing} className="gap-1">
              <Upload className="w-3.5 h-3.5" /> 匯入
            </Button>
            {customDays.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExportAll} className="gap-1">
                <Download className="w-3.5 h-3.5" /> 匯出全部
              </Button>
            )}
            <Button onClick={openNew} className="bg-black text-white rounded-xl gap-1" size="sm">
              <Plus className="w-3.5 h-3.5" /> 新增
            </Button>
          </div>
        )}
      </header>
      <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleFileChange} />

      <AnimatePresence mode="wait">
        {showEditor ? (
          <motion.div key="editor" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <Card className="border-none shadow-md">
              <CardContent className="p-5 space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold">{isNew ? '新增菜單' : '編輯菜單'}</h3>
                  <Button variant="ghost" size="icon" onClick={closeEditor}><X className="w-5 h-5" /></Button>
                </div>

                <div className="space-y-3">
                  <EditorField label="菜單名稱">
                    <input value={title} onChange={(e) => setTitle(e.target.value)} className={INPUT_CLS} placeholder="例：上半身肌力日" />
                  </EditorField>
                  <EditorField label="副標題（選填）">
                    <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className={INPUT_CLS} placeholder="例：強化胸肌與三頭" />
                  </EditorField>
                  <div className="grid grid-cols-2 gap-3">
                    <EditorField label="輪數">
                      <input type="number" min={1} max={20} value={rounds} onChange={(e) => setRounds(Number(e.target.value))} className={INPUT_CLS} />
                    </EditorField>
                    <EditorField label="輪間休息（秒）">
                      <input type="number" min={0} max={300} step={10} value={rest} onChange={(e) => setRest(Number(e.target.value))} className={INPUT_CLS} />
                    </EditorField>
                  </div>

                  <EditorField label="訓練時間安排">
                    <div className="flex gap-2">
                      {DAY_LABELS.map((label, i) => (
                        <button key={i} type="button" onClick={() => toggleScheduleDay(i)}
                          className={`flex-1 aspect-square rounded-xl flex items-center justify-center text-xs font-bold border transition-colors ${
                            scheduleDays.includes(i) ? 'bg-black text-white border-black' : 'bg-gray-50 text-gray-400 border-gray-200 hover:border-gray-300'
                          }`}>{label}</button>
                      ))}
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1">選擇每週訓練日，會同步顯示在首頁課表</p>
                  </EditorField>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400">動作列表</label>
                    <Button variant="ghost" size="sm" onClick={() => setExercises((p) => [...p, emptyExercise()])} className="gap-1 text-xs">
                      <Plus className="w-3 h-3" /> 新增動作
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {exercises.map((ex, i) => (
                      <ExerciseEditor key={i} index={i} exercise={ex} total={exercises.length}
                        onUpdate={updateExercise} onRemove={removeExercise} onMove={moveExercise} />
                    ))}
                  </div>
                </div>

                {error && <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</div>}

                <Button onClick={handleSave} disabled={saving} className="w-full bg-black text-white py-5 rounded-xl font-bold gap-2">
                  <Save className="w-4 h-4" /> {saving ? '儲存中...' : '儲存菜單'}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <motion.div key="list" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            {/* 公用菜單 */}
            {publicDays.length > 0 && (
              <section className="mb-6">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">公用模板</h3>
                <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
                  {publicDays.map((day) => (
                    <PublicWorkoutCard key={`pub-${day.id}`} day={day}
                      onStart={() => onStartWorkout(day)}
                      onFork={() => openEdit(day)} />
                  ))}
                </div>
              </section>
            )}

            {/* 個人自訂菜單 */}
            <section>
              <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">我的菜單</h3>
              {customDays.length === 0 ? (
                <div className="py-12 text-center space-y-4">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                    <Plus className="w-8 h-8 text-gray-300" />
                  </div>
                  <p className="text-gray-400">尚無自訂菜單，點擊右上角新增</p>
                </div>
              ) : (
                <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
                  {customDays.map((day) => (
                    <WorkoutCard key={day.id} day={day}
                      onStart={() => onStartWorkout(day)} onEdit={() => openEdit(day)}
                      onExport={() => handleExportOne(day)} onDelete={() => handleDelete(day.id)} />
                  ))}
                </div>
              )}
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


/* ── Sub-components ── */

function EditorField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-1 block">{label}</label>
      {children}
    </div>
  );
}

function PublicWorkoutCard({ day, onStart, onFork }: {
  key?: React.Key;
  day: WorkoutDay; onStart: () => void; onFork: () => void;
}) {
  return (
    <Card className="border-none shadow-sm border-l-4 border-l-blue-400">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="font-bold flex items-center gap-2">
              {day.title}
              <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-blue-300 text-blue-500">模板</Badge>
            </div>
            {day.subtitle && <div className="text-xs text-gray-500">{day.subtitle}</div>}
          </div>
          <Badge variant="secondary">{day.exercises.length} 動作 · {day.rounds} 輪</Badge>
        </div>
        {day.scheduleDays && day.scheduleDays.length > 0 && (
          <div className="flex gap-1 mb-3">
            {DAY_LABELS.map((label, i) => (
              <span key={i} className={`text-[9px] font-bold w-5 h-5 rounded-md flex items-center justify-center ${
                day.scheduleDays!.includes(i) ? 'bg-black text-white' : 'bg-gray-100 text-gray-300'
              }`}>{label}</span>
            ))}
          </div>
        )}
        <div className="space-y-1 mb-3">
          {day.exercises.slice(0, 3).map((ex, i) => (
            <div key={i} className="flex items-center gap-2 text-sm text-gray-500">
              <div className="w-1.5 h-1.5 bg-gray-300 rounded-full" />
              <span>{ex.name}</span>
              <span className="ml-auto font-mono text-xs opacity-60">{ex.target}</span>
            </div>
          ))}
          {day.exercises.length > 3 && (
            <div className="text-[10px] text-gray-400 uppercase tracking-widest">
              及其他 {day.exercises.length - 3} 個動作
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <Button onClick={onStart} className="flex-1 bg-black text-white rounded-xl gap-1">
            <Play className="w-4 h-4" /> 開始訓練
          </Button>
          <Button variant="outline" size="icon" onClick={onFork} title="以此模板建立自訂菜單">
            <Copy className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function WorkoutCard({ day, onStart, onEdit, onExport, onDelete }: {
  key?: React.Key;
  day: WorkoutDay; onStart: () => void; onEdit: () => void; onExport: () => void; onDelete: () => void;
}) {
  return (
    <Card className="border-none shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="font-bold">{day.title}</div>
            {day.subtitle && <div className="text-xs text-gray-500">{day.subtitle}</div>}
          </div>
          <Badge variant="secondary">{day.exercises.length} 動作 · {day.rounds} 輪</Badge>
        </div>
        {day.scheduleDays && day.scheduleDays.length > 0 && (
          <div className="flex gap-1 mb-3">
            {DAY_LABELS.map((label, i) => (
              <span key={i} className={`text-[9px] font-bold w-5 h-5 rounded-md flex items-center justify-center ${
                day.scheduleDays!.includes(i) ? 'bg-black text-white' : 'bg-gray-100 text-gray-300'
              }`}>{label}</span>
            ))}
          </div>
        )}
        <div className="space-y-1 mb-3">
          {day.exercises.slice(0, 3).map((ex, i) => (
            <div key={i} className="flex items-center gap-2 text-sm text-gray-500">
              <div className="w-1.5 h-1.5 bg-gray-300 rounded-full" />
              <span>{ex.name}</span>
              <span className="ml-auto font-mono text-xs opacity-60">{ex.target}</span>
            </div>
          ))}
          {day.exercises.length > 3 && (
            <div className="text-[10px] text-gray-400 uppercase tracking-widest">
              及其他 {day.exercises.length - 3} 個動作
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <Button onClick={onStart} className="flex-1 bg-black text-white rounded-xl gap-1">
            <Play className="w-4 h-4" /> 開始訓練
          </Button>
          <Button variant="outline" size="icon" onClick={onExport} title="匯出"><Download className="w-4 h-4" /></Button>
          <Button variant="outline" size="icon" onClick={onEdit}><Pencil className="w-4 h-4" /></Button>
          <Button variant="outline" size="icon" onClick={onDelete}><Trash2 className="w-4 h-4 text-red-400" /></Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ExerciseEditor({ index, exercise, total, onUpdate, onRemove, onMove }: {
  key?: React.Key;
  index: number; exercise: ExerciseForm; total: number;
  onUpdate: (i: number, field: keyof ExerciseForm, value: string) => void;
  onRemove: (i: number) => void;
  onMove: (i: number, dir: -1 | 1) => void;
}) {
  return (
    <div className="bg-gray-50 rounded-xl p-3 space-y-2 border border-gray-100">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-gray-400">動作 {index + 1}</span>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon-xs" onClick={() => onMove(index, -1)} disabled={index === 0}>
            <ChevronUp className="w-3 h-3" />
          </Button>
          <Button variant="ghost" size="icon-xs" onClick={() => onMove(index, 1)} disabled={index === total - 1}>
            <ChevronDown className="w-3 h-3" />
          </Button>
          <Button variant="ghost" size="icon-xs" onClick={() => onRemove(index)} disabled={total <= 1}>
            <Trash2 className="w-3 h-3 text-red-400" />
          </Button>
        </div>
      </div>
      <input value={exercise.name} onChange={(e) => onUpdate(index, 'name', e.target.value)}
        className={EX_INPUT_CLS} placeholder="動作名稱" />
      <div className="grid grid-cols-2 gap-2">
        <input value={exercise.target} onChange={(e) => onUpdate(index, 'target', e.target.value)}
          className="px-2 py-1.5 rounded-lg border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
          placeholder="目標（如 15次）" />
        <div className="flex gap-1">
          {(['reps', 'duration'] as const).map((t) => (
            <button key={t} onClick={() => onUpdate(index, 'type', t)}
              className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                exercise.type === t ? 'bg-black text-white border-black' : 'bg-white text-gray-500 border-gray-200'
              }`}>
              {t === 'reps' ? <><Hash className="w-3 h-3" /> 次數</> : <><Timer className="w-3 h-3" /> 計時</>}
            </button>
          ))}
        </div>
      </div>
      {exercise.type === 'reps' ? (
        <input value={exercise.reps} onChange={(e) => onUpdate(index, 'reps', e.target.value)}
          className={EX_INPUT_CLS} placeholder="次數（如 15）" />
      ) : (
        <input type="number" value={exercise.duration} onChange={(e) => onUpdate(index, 'duration', e.target.value)}
          className={EX_INPUT_CLS} placeholder="秒數（如 30）" />
      )}
    </div>
  );
}
