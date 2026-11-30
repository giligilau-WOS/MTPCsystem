# 瑪家教會教務管理系統（零月費 PWA + GAS 四庫隔離架構）

專為 51–200 人中小型教會設計的零月費、免維護主機教務協作平台，涵蓋七大模組：
1. **會友與牧養機密管理**（家庭戶主檔、小組點名、牧者專屬機密探訪紀錄、分級代禱）
2. **奉獻雙人覆核與財務會計**（不可刪改沖銷、繁中收據 PDF 自動套版、國稅局申報 CSV、委員會預算管控）
3. **場地與財物雙軌借用**（場地衝突檢查、婚喪緊急優先覆寫、財物數量池庫存防超借、領出與歸還點檢異常自動轉報修）
4. **每週事奉排班與調班**（防撞班、自助調班、一鍵複製主日週報名單、週四 Email 提醒）
5. **各委員會工作管理**（屆期無痛換屆交接、會議紀錄轉任務、一鍵連動場地預約與預算執行率）
6. **婚喪喜慶特殊臨時聚會引擎**（多場次內外地點、群組公告文一鍵產出、治喪結案自動排入牧者 30 天關懷）
7. **長執同工事工負擔評估**（四維加權點數、治喪 1.5 倍情緒壓力與 30 天緩衝、色盲友善紅黃綠燈軟性攔截、個人安息減量）

---

## 專案目錄結構

```text
majia-church-admin/
├── index.html              # PWA 前端主入口（無填入正式端點時自動啟用展示模式）
├── manifest.json           # PWA 設定檔（手機可「加入主畫面」）
├── sw.js                   # Service Worker（靜態殼層快取與離線支援）
├── css/tokens.css          # WCAG 2.2 AAA 語意色碼、長輩大字與負擔燈號樣式
├── js/apiService.js        # 前端統一 API 抽象層（全系統 28 條 API 契約）
├── js/app.js               # 前端互動介面（場地、財物點交、事奉排班與負擔燈號）
├── assets/                 # 192×192 與 512×512 PNG 教會桌面圖示
├── gas-backend/            # Google Apps Script 後端 6 支完整原始碼
├── docs/SCHEMA.md          # 四庫 31 表完整欄位與隔離規範文件
└── .gitignore              # 嚴防真實試算表、報稅 CSV 與密鑰被誤推上公開 Repo
```

---

## 快速部署與換屆交接步驟

### 步驟一：建立 Google Apps Script 後端（務必使用「教會公用帳號」）
1. 登入瑪家教會公用 Google 帳號（建議申請免費的 **Google Workspace 非營利版**），開啟 [script.new](https://script.new)。
2. 將 `gas-backend/` 內的 6 支 `.gs` 檔案全部複製建立到同一個 GAS 專案中：
   - `InitDatabase.gs`
   - `Code.gs`（已整合全部 28 條 API 路由）
   - `WorkloadAndBackup.gs`
   - `MemberPastoral.gs`
   - `Finance.gs`
   - `CommitteeEvents.gs`
3. 上方函式選單選擇 **`initMajiaChurchSystem`** 執行一次，完成雲端硬碟目錄、4 份實體隔離試算表與 31 張分頁建置（並會自動將執行帳號寫入 `User_Auth` 最高管理員）。
4. 確認雲端硬碟內 `01_核心資料庫` 的 4 份試算表維持 **「僅限教會公用帳號存取（未對外公開）」**。

### 步驟二：設定 OAuth 與排程並部署 Web App
1. 於 Google Cloud Console 建立 OAuth 2.0 網頁用戶端 ID，在「**已授權的 JavaScript 來源**」填入 `https://<你的GitHub帳號>.github.io`（不含子路徑與結尾斜線）。
2. 回到 GAS 編輯器左側「**專案設定 → 指令碼屬性**」，手動新增兩筆屬性：
   - `GOOGLE_CLIENT_ID`：填入上一步取得的 OAuth 用戶端 ID
   - `CHURCH_CALENDAR_ID`：（選填）教會公用 Google 日曆 ID
3. 執行一次 **`installSystemTriggers`**，啟用每日 03:00 負擔重算、09:00 財物逾期／週四服事提醒與每週一四庫快照備份。
4. 點擊右上角「**部署 → 新增部署作業 → 網頁應用程式**」：
   - 執行身分：`我（教會公用帳號）`
   - 誰可以存取：`所有人`（後端 `verifyAuth_()` 會強制驗 Google Token 與 `User_Auth` 白名單）
5. 複製產生的 `/exec` 網址。

### 步驟三：推送至 GitHub 並啟用 GitHub Pages
1. 編輯 `js/apiService.js` 頂部的 `CONFIG.GAS_ENDPOINT` 與 `CONFIG.GOOGLE_CLIENT_ID`。
2. 將整個專案推送到 GitHub 公開儲存庫（如 `majia-church-admin`）。
3. 進入 GitHub Repo 的 **Settings → Pages**，設定 Source 為 `Deploy from a branch`、`main`、`/ (root)` 儲存。
4. 等待約 1 分鐘即可開啟 `https://<你的GitHub帳號>.github.io/majia-church-admin/` 正式使用。

> **資安提醒**：永遠不要將任何教會真實名冊、奉獻報稅 CSV、收據 PDF、試算表 ID 或 OAuth Client Secret 放入此公開 GitHub 儲存庫。
