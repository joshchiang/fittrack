import { WorkoutDay } from './types';

export const WORKOUT_PLAN: WorkoutDay[] = [
  {
    id: 1,
    title: "Day 1: 全身＋代謝",
    subtitle: "偏燃脂 + 基礎肌力",
    rounds: 4,
    restBetweenRounds: 60,
    exercises: [
      { id: "d1-1", name: "深蹲 (徒手)", target: "15次", reps: "15" },
      { id: "d1-2", name: "伏地挺身", target: "10-15次", reps: "12" },
      { id: "d1-3", name: "登山者 (Mountain Climber)", target: "30秒", duration: 30 },
      { id: "d1-4", name: "臀橋", target: "15次", reps: "15" },
      { id: "d1-5", name: "平板支撐 (Plank)", target: "30-45秒", duration: 45 },
    ]
  },
  {
    id: 2,
    title: "Day 2: 上半身＋核心",
    subtitle: "強化胸、手臂、核心",
    rounds: 4,
    restBetweenRounds: 60,
    exercises: [
      { id: "d2-1", name: "伏地挺身 (可抬腳)", target: "8-12次", reps: "10" },
      { id: "d2-2", name: "窄距伏地挺身", target: "6-10次", reps: "8" },
      { id: "d2-3", name: "反向撐椅 (Dips)", target: "10-12次", reps: "11" },
      { id: "d2-4", name: "仰臥抬腿", target: "12-15次", reps: "13" },
      { id: "d2-5", name: "俄羅斯轉體 (Russian Twist)", target: "20次", reps: "20" },
    ]
  },
  {
    id: 3,
    title: "Day 3: 下半身＋爆發",
    subtitle: "提升代謝、降低內臟脂肪",
    rounds: 4,
    restBetweenRounds: 60,
    exercises: [
      { id: "d3-1", name: "弓箭步", target: "12次/腳", reps: "24" },
      { id: "d3-2", name: "跳深蹲", target: "10次", reps: "10" },
      { id: "d3-3", name: "單腳臀橋", target: "10次/腳", reps: "20" },
      { id: "d3-4", name: "高抬腿跑", target: "30秒", duration: 30 },
      { id: "d3-5", name: "側平板", target: "30秒/邊", duration: 60 },
    ]
  }
];

export const DIET_PRINCIPLES = [
  {
    title: "蛋白質拉高",
    content: "體重 × 1.6～2g（約 125g/天）。來源：雞胸、蛋、豆腐、魚。"
  },
  {
    title: "減少攝取",
    content: "含糖飲料 ❌、宵夜 ❌、精緻澱粉（白麵包、甜點）減量。"
  },
  {
    title: "澱粉攝取時機",
    content: "放在「運動前後」吃，效果最好。"
  }
];

export const EXPECTED_RESULTS = [
  { period: "4 週", result: "體脂 ↓ 2–3%" },
  { period: "8 週", result: "內臟脂肪明顯下降" },
  { period: "12 週", result: "接近 18–20%" }
];
