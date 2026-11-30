/**
 * 瑪家教會 PWA 前端統一 API 抽象層（GitHub Pages -> GAS Web App）
 * 說明：採 text/plain 傳送 JSON 避開 GAS CORS 預檢；未來若遷移 Supabase 僅需抽換此檔
 */

export const CONFIG = {
  // 部署完 GAS Web App 與 Google OAuth 後，請填入以下兩組正式值：
  GAS_ENDPOINT: 'https://script.google.com/macros/s/AKfycbyr3cLN2Q7EMWFbdvv_X5wIi7g0NNfYsep-rxWznFb90_CWvAM17OjTSx9mtoU_WUoTPg/exec',
  GOOGLE_CLIENT_ID: '387900925502.apps.googleusercontent.com',
  TOKEN_STORAGE_KEY: 'majia_church_id_token'
};

export class MajiaApiError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'MajiaApiError';
    this.code = code;
  }
}

export const apiService = {
  /**
   * 檢查是否已填入正式 GAS 端點與 Google Client ID
   * 未填入時前端自動啟用本機展示模式（Demo Mode），方便預覽與教會同工試用
   */
  isConfigured() {
    return (
      Boolean(CONFIG.GAS_ENDPOINT) &&
      !CONFIG.GAS_ENDPOINT.includes('請替換') &&
      Boolean(CONFIG.GOOGLE_CLIENT_ID) &&
      !CONFIG.GOOGLE_CLIENT_ID.includes('請替換')
    );
  },

  initGoogleLogin(buttonContainerId, onLoginSuccess, onLoginError) {
    if (!window.google || !window.google.accounts) {
      throw new Error('Google Identity Services SDK 尚未載入');
    }
    window.google.accounts.id.initialize({
      client_id: CONFIG.GOOGLE_CLIENT_ID,
      callback: async (response) => {
        try {
          sessionStorage.setItem(CONFIG.TOKEN_STORAGE_KEY, response.credential);
          const bootstrap = await this.getBootstrap();
          if (onLoginSuccess) onLoginSuccess(bootstrap);
        } catch (err) {
          sessionStorage.removeItem(CONFIG.TOKEN_STORAGE_KEY);
          if (onLoginError) onLoginError(err);
        }
      }
    });
    const el = document.getElementById(buttonContainerId);
    if (el) {
      window.google.accounts.id.renderButton(el, {
        theme: 'outline',
        size: 'large',
        width: 280,
        text: 'signin_with',
        locale: 'zh_TW'
      });
    }
  },

  logout() {
    sessionStorage.removeItem(CONFIG.TOKEN_STORAGE_KEY);
  },

  getToken() {
    return sessionStorage.getItem(CONFIG.TOKEN_STORAGE_KEY) || '';
  },

  async _call(action, payload = {}) {
    const idToken = this.getToken();
    if (!idToken) throw new MajiaApiError('AUTH_REQUIRED', '請先使用 Google 帳號登入');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);

    try {
      const res = await fetch(CONFIG.GAS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, idToken, payload }),
        signal: controller.signal
      });
      const json = await res.json();
      if (!json.ok) {
        const raw = String(json.error || 'UNKNOWN_ERROR');
        const [code, ...rest] = raw.split(':');
        if (code.startsWith('AUTH_')) this.logout();
        throw new MajiaApiError(code.trim(), rest.join(':').trim() || raw);
      }
      return { data: json.data, actor: json.actor };
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new MajiaApiError('TIMEOUT', '伺服器回應逾時，請稍後再試');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  },

  // --- 1. 啟動、場地與財物借用 ---
  getBootstrap: () => apiService._call('getBootstrap'),
  checkVenueAvailability: (p) => apiService._call('checkVenueAvailability', p),
  getAssetAvailability: (p) => apiService._call('getAssetAvailability', p),
  createBookingWithAssets: (p) => apiService._call('createBookingWithAssets', p),
  reviewBooking: (p) => apiService._call('reviewBooking', p),
  createAssetLoan: (p) => apiService._call('createAssetLoan', p),
  updateAssetLoanStage: (p) => apiService._call('updateAssetLoanStage', p),

  // --- 2. 事奉排班、調班與負擔評估 ---
  getWorkloadCandidates: (role_name) => apiService._call('getWorkloadCandidates', { role_name }),
  assignRoster: (p) => apiService._call('assignRoster', p),
  addUnavailableDate: (p) => apiService._call('addUnavailableDate', p),
  createSwapRequest: (p) => apiService._call('createSwapRequest', p),
  respondSwap: (p) => apiService._call('respondSwap', p),
  updateMyCapacity: (p) => apiService._call('updateMyCapacity', p),

  // --- 3. 會友名冊與牧養機密 ---
  getDirectory: (p = {}) => apiService._call('getDirectory', p),
  saveFamily: (p) => apiService._call('saveFamily', p),
  saveMember: (p) => apiService._call('saveMember', p),
  upsertUserAuth: (p) => apiService._call('upsertUserAuth', p),
  recordAttendance: (p) => apiService._call('recordAttendance', p),
  getPastoralNotes: (p = {}) => apiService._call('getPastoralNotes', p),
  savePastoralNote: (p) => apiService._call('savePastoralNote', p),
  getPrayerRequests: () => apiService._call('getPrayerRequests'),
  submitPrayerRequest: (p) => apiService._call('submitPrayerRequest', p),

  // --- 4. 奉獻雙人覆核、收據 PDF、報稅與預算 ---
  createOfferingBatch: (p) => apiService._call('createOfferingBatch', p),
  reviewAndLockBatch: (batch_id) => apiService._call('reviewAndLockBatch', { batch_id }),
  reverseOfferingItem: (p) => apiService._call('reverseOfferingItem', p),
  getMyOfferings: (fiscal_year) => apiService._call('getMyOfferings', { fiscal_year }),
  saveDonorTaxProfile: (p) => apiService._call('saveDonorTaxProfile', p),
  issueOfferingReceipt: (p) => apiService._call('issueOfferingReceipt', p),
  exportTaxCsv: (fiscal_year) => apiService._call('exportTaxCsv', { fiscal_year }),
  recordExpense: (p) => apiService._call('recordExpense', p),
  getCommitteeBudgets: (fiscal_year) => apiService._call('getCommitteeBudgets', { fiscal_year }),
  getMonthlyFinanceSummary: (year_month) => apiService._call('getMonthlyFinanceSummary', { year_month }),

  // --- 5. 各委員會工作與婚喪喜慶引擎 ---
  getCommitteeWorkspace: (p = {}) => apiService._call('getCommitteeWorkspace', p),
  setCommitteeMember: (p) => apiService._call('setCommitteeMember', p),
  saveMeetingMinute: (p) => apiService._call('saveMeetingMinute', p),
  saveCommitteeTask: (p) => apiService._call('saveCommitteeTask', p),
  getSpecialEventsData: () => apiService._call('getSpecialEventsData'),
  createSpecialEvent: (p) => apiService._call('createSpecialEvent', p),
  generateEventAnnouncement: (event_id) => apiService._call('generateEventAnnouncement', { event_id }),
  closeSpecialEvent: (event_id) => apiService._call('closeSpecialEvent', { event_id })
};
