<div align="center">

# 🏋️ FitTrack — 週期性徒手減脂訓練

行動優先的徒手訓練追蹤器，支援自訂菜單、引導式訓練模式、身體數據追蹤與飲食建議。

</div>

## 功能總覽

### 🔐 帳號系統
- 註冊 / 登入，密碼透過 RSA-OAEP 加密傳輸，後端以 SHA-256 + bcrypt 儲存
- JWT (RS256) 認證，所有 API 皆需 Bearer Token
- 新用戶自動建立三組預設訓練菜單（全身代謝 / 上半身核心 / 下半身爆發）

### 🏠 首頁儀表板
- 顯示今日日期、是否為訓練日
- 總訓練次數與連續訓練天數統計
- 一週課表視覺化，依自訂菜單的排程日自動標示
- 今日推薦訓練卡片，可一鍵開始
- 所有訓練計畫列表

### ⏱️ 引導式訓練模式
- 全螢幕沉浸式介面，逐動作引導
- 支援「次數型」與「計時型」兩種動作
- 計時動作附圓形倒數計時器，可暫停 / 重置
- 輪間休息倒數（可跳過）
- 即時進度條與輪數顯示
- 訓練完成後自動記錄並跳轉至紀錄頁

### 📋 自訂菜單
- 新增 / 編輯 / 刪除訓練菜單
- 每個菜單可設定名稱、副標題、輪數、輪間休息秒數
- 動作支援次數或計時模式，可排序、新增、刪除
- 指定每週訓練日（週日～週六），同步顯示於首頁課表
- JSON 匯入 / 匯出，方便分享或備份菜單

### 📊 訓練紀錄
- 依時間倒序列出所有訓練紀錄
- 每筆紀錄顯示訓練名稱、日期時間、時長、完成輪數、動作數

### 📏 身體測量
- 基本資料管理：身高、性別、出生日期（自動計算年齡）
- 記錄體重、體脂率、內臟脂肪、肌肉含量
- 同一日期自動覆蓋（upsert）
- 最新數據卡片含趨勢指標（上升 / 下降 / 持平）
- 歷史紀錄列表，支援刪除

### 🥗 飲食與預期
- 核心飲食原則（蛋白質攝取、減少精緻澱粉、澱粉時機）
- 預期成果時間表（4 / 8 / 12 週目標）
- 常見訓練錯誤提醒

---

## 技術架構

| 層級 | 技術 |
|------|------|
| 前端 | React 19 + TypeScript 5.8 + Vite 6 |
| 樣式 | Tailwind CSS 4 + shadcn/ui + motion (Framer Motion) |
| 後端 | Express 4 + TypeScript (tsx) |
| 資料庫 | MySQL 8.0+ (mysql2) |
| 認證 | RSA-OAEP 密碼加密 + JWT RS256 |

### 專案結構

```
├── server/             # Express API 伺服器
│   ├── auth.ts         # 註冊 / 登入 / 公鑰端點
│   ├── sessions.ts     # 訓練紀錄 CRUD
│   ├── workouts.ts     # 自訂菜單 CRUD
│   ├── measurements.ts # 身體測量 CRUD
│   ├── middleware.ts    # JWT 驗證中介層
│   └── seed-defaults.ts# 新用戶預設菜單
├── src/                # React 前端
│   ├── components/     # 功能元件
│   ├── lib/            # API 客戶端、localStorage 工具
│   ├── types.ts        # 共用型別
│   └── constants.ts    # 飲食原則、預期成果
├── doc/sql/            # 資料庫 Schema 與種子資料
└── etc/                # RSA 金鑰對
```

---

## 快速開始

### 前置需求
- Node.js 18+
- MySQL 8.0+

### 1. 安裝依賴

```bash
npm install
```

### 2. 設定環境變數

複製 `.env.example` 為 `.env`，填入資料庫連線資訊：

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=fittrack
JWT_EXPIRES_IN=24h
GEMINI_API_KEY=your_key   # 選填
```

### 3. 建立資料庫

```bash
mysql -u root -p < doc/sql/001_schema.sql
mysql -u root -p < doc/sql/002_seed.sql   # 選填：匯入測試帳號
```

### 4. 啟動開發伺服器

```bash
npm run dev
```

開發伺服器預設在 `http://localhost:3000` 啟動。

### 5. 正式部署

```bash
npm run start   # 建置前端 + 啟動 Express 伺服器
```

---

## 常用指令

| 指令 | 說明 |
|------|------|
| `npm run dev` | 啟動 Vite 開發伺服器 (port 3000) |
| `npm run build` | 建置前端 |
| `npm run preview` | 預覽建置結果 |
| `npm run server` | 僅啟動後端 API |
| `npm run start` | 建置 + 啟動完整應用 |
| `npm run lint` | TypeScript 型別檢查 |
| `npm run clean` | 清除 dist/ |

---

## API 端點

| 方法 | 路徑 | 說明 | 認證 |
|------|------|------|------|
| GET | `/api/auth/public-key` | 取得 RSA 公鑰 | ✗ |
| POST | `/api/auth/register` | 註冊 | ✗ |
| POST | `/api/auth/login` | 登入 | ✗ |
| GET | `/api/sessions` | 取得訓練紀錄 | ✓ |
| POST | `/api/sessions` | 新增訓練紀錄 | ✓ |
| GET | `/api/workouts` | 取得自訂菜單 | ✓ |
| POST | `/api/workouts` | 新增菜單 | ✓ |
| PUT | `/api/workouts/:id` | 更新菜單 | ✓ |
| DELETE | `/api/workouts/:id` | 刪除菜單 | ✓ |
| GET | `/api/measurements/profile` | 取得身體基本資料 | ✓ |
| PUT | `/api/measurements/profile` | 更新身體基本資料 | ✓ |
| GET | `/api/measurements` | 取得測量紀錄 | ✓ |
| POST | `/api/measurements` | 新增/更新測量 | ✓ |
| DELETE | `/api/measurements/:id` | 刪除測量紀錄 | ✓ |

---

## 授權

Private project.
