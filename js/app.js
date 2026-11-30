import { apiService, CONFIG } from './apiService.js';

/* ============================================================================
 * 1. 內建零 Emoji 向量圖示庫（Lucide 風格，統一 stroke-width="2"）
 * ============================================================================ */
const ICONS = {
  home: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9 21v-6h6v6"/></svg>',
  building: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></svg>',
  calendar: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  users: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  settings: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>',
  type: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
  checkCircle: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>',
  alertTriangle: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
  shieldAlert: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>',
  moon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  package: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16.5 9.4-9-5.19"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
  copy: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
  clock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  wrench: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
  x: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>'
};

function icon(name) {
  return `<span class="inline-flex items-center shrink-0" aria-hidden="true">${ICONS[name] || ''}</span>`;
}

/* ============================================================================
 * 2. 狀態管理（自動支援 Demo 展示模式 & 正式 GAS 連線模式）
 * ============================================================================ */
const state = {
  isLiveMode: apiService.isConfigured(),
  loggedIn: !apiService.isConfigured(), // 展示模式預設直接進入
  activeNav: 'home',
  venueSubTab: 'venues', // venues | assets | approvals
  assetCategory: '全部',
  assetPickup: '2026-12-05 09:00',
  assetReturn: '2026-12-06 17:00',
  assetCart: {}, // { asset_id: qty }
  actor: {
    email: 'admin@majia-church.demo',
    memberId: 'MEM-0004',
    name: '張美惠',
    roles: ['ADMIN', 'ROSTER_LEAD']
  },
  venues: [
    { venue_id: 'VEN-01', name: '主堂', capacity: 180, fixed_facilities: '冷氣、固定主音響、大銀幕、鋼琴', requires_approval: true },
    { venue_id: 'VEN-02', name: '副堂', capacity: 60, fixed_facilities: '冷氣、白板、壁掛螢幕', requires_approval: true },
    { venue_id: 'VEN-03', name: '教育館教室 A', capacity: 25, fixed_facilities: '冷氣、白板', requires_approval: false },
    { venue_id: 'VEN-04', name: '交誼廳與廚房', capacity: 40, fixed_facilities: '冷氣、大冰箱、流理台', requires_approval: true }
  ],
  assets: [
    { asset_id: 'AST-AV-001', asset_code: 'MJ-AV-001', category: '影音視聽', name: '行動充電式音箱 A 組（含雙無線麥）', tracking_mode: 'SERIALIZED', total_qty: 1, usable_qty: 1, storage_location: '音控室下櫃', allow_external_loan: true, condition_status: 'GOOD' },
    { asset_id: 'AST-AV-002', asset_code: 'MJ-AV-002', category: '影音視聽', name: '可攜式投影機與腳架布幕', tracking_mode: 'SERIALIZED', total_qty: 1, usable_qty: 1, storage_location: '音控室下櫃', allow_external_loan: true, condition_status: 'GOOD' },
    { asset_id: 'AST-FN-001', asset_code: 'MJ-FN-001', category: '桌椅帳篷', name: '白色折疊椅', tracking_mode: 'QUANTITY', total_qty: 80, usable_qty: 80, storage_location: '副堂儲藏室 A 區', allow_external_loan: true, condition_status: 'GOOD' },
    { asset_id: 'AST-FN-002', asset_code: 'MJ-FN-002', category: '桌椅帳篷', name: '長型折疊桌（6尺）', tracking_mode: 'QUANTITY', total_qty: 12, usable_qty: 12, storage_location: '副堂儲藏室 A 區', allow_external_loan: true, condition_status: 'GOOD' },
    { asset_id: 'AST-FN-003', asset_code: 'MJ-FN-003', category: '桌椅帳篷', name: '3×3 公尺快速帳篷', tracking_mode: 'QUANTITY', total_qty: 4, usable_qty: 4, storage_location: '一樓車庫側架', allow_external_loan: true, condition_status: 'GOOD' },
    { asset_id: 'AST-KT-001', asset_code: 'MJ-KT-001', category: '廚房餐飲', name: '不鏽鋼大型保溫茶桶（20L）', tracking_mode: 'QUANTITY', total_qty: 3, usable_qty: 3, storage_location: '廚房層架', allow_external_loan: true, condition_status: 'GOOD' }
  ],
  bookings: [
    { booking_id: 'BKG-2026-001', venue_id: 'VEN-01', applicant_member_id: 'MEM-0002', applicant_name: '林志豪執事', title: '敬拜團主日預演', start_datetime: '2026-12-05 09:30', end_datetime: '2026-12-05 11:30', priority_level: 'NORMAL', status: 'APPROVED' },
    { booking_id: 'BKG-2026-002', venue_id: 'VEN-02', applicant_member_id: 'MEM-0003', applicant_name: '王淑芬執事', title: '長執月會與年度預算討論', start_datetime: '2026-12-05 14:00', end_datetime: '2026-12-05 16:00', priority_level: 'NORMAL', status: 'PENDING' }
  ],
  assetLoans: [
    { loan_id: 'LON-2026-001', asset_id: 'AST-FN-001', qty_requested: 20, applicant_member_id: 'MEM-0001', applicant_name: '陳明德長老', usage_scope: 'EXTERNAL', external_location: '瑪家村家庭慰問禮拜', pickup_datetime: '2026-12-04 17:00', due_return_datetime: '2026-12-06 18:00', status: 'CHECKED_OUT' },
    { loan_id: 'LON-2026-002', asset_id: 'AST-AV-001', qty_requested: 1, applicant_member_id: 'MEM-0005', applicant_name: '李恩典', usage_scope: 'EXTERNAL', external_location: '青年團契戶外烤肉', pickup_datetime: '2026-12-05 08:30', due_return_datetime: '2026-12-05 18:00', status: 'PENDING' }
  ],
  roster: [
    { roster_id: 'RST-01', service_date: '2026-12-06', service_slot: '主日禮拜', role_name: '司會', member_id: 'MEM-0001', status: 'SCHEDULED' },
    { roster_id: 'RST-02', service_date: '2026-12-06', service_slot: '主日禮拜', role_name: '司琴', member_id: 'MEM-0004', status: 'SCHEDULED' },
    { roster_id: 'RST-03', service_date: '2026-12-06', service_slot: '主日禮拜', role_name: '音控', member_id: 'MEM-0002', status: 'SCHEDULED' },
    { roster_id: 'RST-04', service_date: '2026-12-06', service_slot: '主日禮拜', role_name: '投影', member_id: '', status: 'SCHEDULED' },
    { roster_id: 'RST-05', service_date: '2026-12-06', service_slot: '主日禮拜', role_name: '招待', member_id: 'MEM-0003', status: 'SWAP_PENDING' },
    { roster_id: 'RST-06', service_date: '2026-12-13', service_slot: '主日禮拜', role_name: '司會', member_id: '', status: 'SCHEDULED' },
    { roster_id: 'RST-07', service_date: '2026-12-13', service_slot: '主日禮拜', role_name: '司琴', member_id: '', status: 'SCHEDULED' }
  ],
  pendingSwaps: [
    { swap_id: 'SWP-01', roster_id: 'RST-05', service_date: '2026-12-06', role_name: '招待', from_member_id: 'MEM-0003', from_name: '王淑芬執事', to_member_id: 'MEM-0004', status: 'PENDING_ACCEPT' }
  ],
  workload: [
    { member_id: 'MEM-0001', member_name: '陳明德長老', service_tags: '司會,招待,司獻', committee_pts: 7, weekly_pts_30d: 8, special_weighted_pts: 6, total_score: 21, effective_cap: 16, load_pct: 131, consecutive_weeks: 3, traffic_light: 'RED' },
    { member_id: 'MEM-0002', member_name: '林志豪執事', service_tags: '音控,投影,司會', committee_pts: 4, weekly_pts_30d: 9, special_weighted_pts: 3, total_score: 16, effective_cap: 16, load_pct: 100, consecutive_weeks: 2, traffic_light: 'RED' },
    { member_id: 'MEM-0003', member_name: '王淑芬執事', service_tags: '招待,司琴,司獻', committee_pts: 3, weekly_pts_30d: 4, special_weighted_pts: 3, total_score: 10, effective_cap: 11.2, load_pct: 89, consecutive_weeks: 2, traffic_light: 'YELLOW' },
    { member_id: 'MEM-0004', member_name: '張美惠', service_tags: '司琴,敬拜主領,招待', committee_pts: 0, weekly_pts_30d: 5, special_weighted_pts: 0, total_score: 5, effective_cap: 16, load_pct: 31, consecutive_weeks: 1, traffic_light: 'GREEN' },
    { member_id: 'MEM-0005', member_name: '李恩典', service_tags: '投影,音控,招待,司會', committee_pts: 0, weekly_pts_30d: 2, special_weighted_pts: 0, total_score: 2, effective_cap: 16, load_pct: 13, consecutive_weeks: 0, traffic_light: 'GREEN' }
  ]
};

function isStaff() {
  return state.actor.roles.some((r) => ['ADMIN', 'PASTOR', 'ROSTER_LEAD', 'COMMITTEE_CHAIR'].includes(r));
}

function getMemberName(id) {
  if (!id) return '待指派';
  const found = state.workload.find((w) => w.member_id === id);
  return found ? found.member_name : id;
}

function getVenueName(id) {
  const v = state.venues.find((x) => x.venue_id === id);
  return v ? v.name : id;
}

function getAsset(id) {
  return state.assets.find((x) => x.asset_id === id);
}

function calcAvailableQty(asset, startStr, endStr) {
  if (asset.condition_status !== 'GOOD') return 0;
  let occ = 0;
  state.assetLoans.forEach((l) => {
    if (l.asset_id !== asset.asset_id) return;
    if (!['APPROVED', 'CHECKED_OUT', 'OVERDUE'].includes(l.status)) return;
    const overlap = l.status === 'OVERDUE' || (l.pickup_datetime < endStr && l.due_return_datetime > startStr);
    if (overlap) occ += Number(l.qty_requested) || 0;
  });
  return Math.max(0, (Number(asset.usable_qty) || 0) - occ);
}

/* ============================================================================
 * 3. 四重編碼狀態徽章與回饋元件
 * ============================================================================ */
function renderWorkloadBadge(w) {
  if (!w) return '';
  if (w.traffic_light === 'SABBATH') {
    return `<span class="badge-pill badge-sabbath">${icon('moon')}<span>安息中</span></span>`;
  }
  if (w.traffic_light === 'RED') {
    return `<span class="badge-pill badge-red tabular-nums">${icon('shieldAlert')}<span>過載 ${w.load_pct}%</span></span>`;
  }
  if (w.traffic_light === 'YELLOW') {
    return `<span class="badge-pill badge-yellow tabular-nums">${icon('alertTriangle')}<span>警戒 ${w.load_pct}%</span></span>`;
  }
  return `<span class="badge-pill badge-green tabular-nums">${icon('checkCircle')}<span>充裕 ${w.load_pct}%</span></span>`;
}

function renderStatusBadge(status) {
  const map = {
    APPROVED: ['badge-green', 'checkCircle', '已核准'],
    PENDING: ['badge-yellow', 'clock', '待審核'],
    CHECKED_OUT: ['badge-primary', 'package', '外借使用中'],
    OVERDUE: ['badge-red', 'shieldAlert', '逾期未還'],
    RETURNED: ['badge-green', 'checkCircle', '已歸還結案'],
    REJECTED: ['badge-red', 'x', '已退件'],
    CONFLICT_HOLD: ['badge-accent', 'alertTriangle', '待協調移廳']
  };
  const cfg = map[status] || ['badge-primary', 'clock', status];
  return `<span class="badge-pill ${cfg[0]}">${icon(cfg[1])}<span>${cfg[2]}</span></span>`;
}

function showStatus(msg, isError = false) {
  const box = document.getElementById('live-status');
  const cls = isError ? 'bg-[#991515] text-white' : 'bg-[#1E425E] text-white';
  const el = document.createElement('div');
  el.className = `${cls} px-4 py-3 rounded-xl shadow-lg text-sm font-semibold mb-2 pointer-events-auto`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), isError ? 5500 : 3800);
}

function copyText(text, successMsg) {
  navigator.clipboard.writeText(text)
    .then(() => showStatus(successMsg))
    .catch(() => showStatus('瀏覽器不支援自動複製，請手動選取複製', true));
}

/* ============================================================================
 * 4. 導覽與長輩大字切換
 * ============================================================================ */
const NAV_ITEMS = [
  { id: 'home', label: '待辦首頁', icon: 'home' },
  { id: 'venues', label: '場地財物', icon: 'building' },
  { id: 'roster', label: '事奉排班', icon: 'users' },
  { id: 'settings', label: '系統設定', icon: 'settings' }
];

function applyFontScale(scale) {
  if (scale === 'large') {
    document.documentElement.setAttribute('data-font-scale', 'large');
  } else {
    document.documentElement.removeAttribute('data-font-scale');
  }
  localStorage.setItem('majia_font_scale', scale);
  document.querySelectorAll('.font-toggle-label').forEach((el) => {
    el.textContent = scale === 'large' ? '恢復標準字' : '切換長輩大字';
  });
}

function renderChrome() {
  const pendingCount =
    state.bookings.filter((b) => b.status === 'PENDING').length +
    state.assetLoans.filter((l) => ['PENDING', 'OVERDUE'].includes(l.status)).length;

  // 桌機側欄
  const dNav = document.getElementById('desktop-nav');
  dNav.innerHTML = NAV_ITEMS.map((item) => {
    const active = state.activeNav === item.id;
    const badge = item.id === 'venues' && isStaff() && pendingCount > 0
      ? `<span class="ml-auto badge-pill badge-yellow text-xs tabular-nums">${pendingCount}</span>` : '';
    return `
      <button type="button" data-nav="${item.id}" aria-current="${active ? 'page' : 'false'}"
        class="btn-touch w-full px-3.5 flex items-center gap-3 text-left ${active ? 'bg-[#1E425E] text-white' : 'text-[#1C252C] hover:bg-[#F2EFE9]'}">
        ${icon(item.icon)}
        <span>${item.label}</span>
        ${badge}
      </button>`;
  }).join('');

  // 手機底部導覽（4 項，強制圖示＋文字）
  const mNav = document.getElementById('mobile-nav');
  mNav.innerHTML = NAV_ITEMS.map((item) => {
    const active = state.activeNav === item.id;
    return `
      <button type="button" data-nav="${item.id}" aria-current="${active ? 'page' : 'false'}"
        class="min-h-[54px] flex flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-semibold ${active ? 'text-[#1E425E] bg-[#E8EFF5]' : 'text-[#45505B]'}">
        ${icon(item.icon)}
        <span>${item.label}</span>
      </button>`;
  }).join('');

  // 使用者資訊卡
  const roleLabel = isStaff() ? '幹事／排班負責人' : '一般服事同工';
  document.getElementById('sidebar-user-card').innerHTML = `
    <div class="font-bold text-[#1C252C]">${state.actor.name || state.actor.email}</div>
    <div class="text-xs text-[#45505B] mt-0.5">${roleLabel}</div>
  `;
  document.getElementById('mobile-mode-subtitle').textContent = state.isLiveMode ? '正式 GAS 連線' : '展示模式｜' + roleLabel;

  const banner = document.getElementById('mode-banner');
  if (state.isLiveMode && state.loggedIn) {
    banner.hidden = true;
  } else {
    banner.hidden = false;
    document.getElementById('mode-banner-text').textContent = state.isLiveMode
      ? '已設定 GAS 正式端點，請前往系統設定登入瑪家教會 Google 帳號。'
      : '目前為展示試用模式（尚未於 js/apiService.js 填入正式端點），可完整試用場地、財物點交與負擔排班功能。';
  }
}

/* ============================================================================
 * 5. 四大主視圖渲染
 * ============================================================================ */
function renderApp() {
  renderChrome();
  const main = document.getElementById('main-content');

  if (state.isLiveMode && !state.loggedIn) {
    renderLoginView(main);
    return;
  }

  if (state.activeNav === 'home') renderHomeView(main);
  else if (state.activeNav === 'venues') renderVenuesAssetsView(main);
  else if (state.activeNav === 'roster') renderRosterView(main);
  else renderSettingsView(main);
}

function renderLoginView(main) {
  main.innerHTML = `
    <section class="max-w-md mx-auto mt-10 card-surface p-6 text-center space-y-5">
      <img src="./assets/icon-192.png" alt="瑪家教會標誌" class="w-16 h-16 mx-auto rounded-2xl">
      <div>
        <h1 class="text-2xl font-bold text-[#1E425E]">瑪家教會教務管理系統</h1>
        <p class="text-[#45505B] mt-2">請使用已向教會幹事登錄的 Google 帳號登入，系統將依您的角色開放對應功能。</p>
      </div>
      <div id="google-login-btn" class="flex justify-center py-2"></div>
      <p id="login-error-msg" role="alert" class="text-sm font-semibold text-[#991515]"></p>
    </section>
  `;
  setTimeout(() => {
    try {
      apiService.initGoogleLogin(
        'google-login-btn',
        (res) => {
          applyBootstrapData(res);
          state.loggedIn = true;
          showStatus('登入成功，已同步瑪家教會最新資料');
          renderApp();
        },
        (err) => {
          const el = document.getElementById('login-error-msg');
          if (el) el.textContent = err.message || '登入驗證失敗';
        }
      );
    } catch (err) {
      const el = document.getElementById('login-error-msg');
      if (el) el.textContent = err.message;
    }
  }, 300);
}

function renderHomeView(main) {
  const myNext = state.roster.find((r) => r.member_id === state.actor.memberId);
  const mySwaps = state.pendingSwaps.filter((s) => s.to_member_id === state.actor.memberId && s.status === 'PENDING_ACCEPT');
  const myLoad = state.workload.find((w) => w.member_id === state.actor.memberId);
  const pendingBookings = state.bookings.filter((b) => b.status === 'PENDING').length;
  const pendingLoans = state.assetLoans.filter((l) => l.status === 'PENDING').length;
  const checkedOutLoans = state.assetLoans.filter((l) => ['CHECKED_OUT', 'OVERDUE'].includes(l.status)).length;

  main.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-[#1C252C]">平安，${state.actor.name || state.actor.email}</h1>
          <p class="text-[#45505B] mt-0.5">以下為您近期的服事安排與教務待辦摘要</p>
        </div>
        ${myLoad ? `<div class="flex items-center gap-2"><span class="text-sm text-[#45505B]">本月個人負荷：</span>${renderWorkloadBadge(myLoad)}</div>` : ''}
      </div>

      <!-- 我的下一場服事 -->
      <section class="card-surface p-5 border-l-4 border-l-[#1E425E]">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div class="text-sm font-semibold text-[#784308]">我的下一場主日服事</div>
            ${myNext ? `
              <h2 class="text-xl font-bold mt-1 tabular-nums">${myNext.service_date}｜${myNext.service_slot}</h2>
              <p class="text-[#45505B] mt-1">服事崗位：<strong class="text-[#1C252C]">${myNext.role_name}</strong></p>
            ` : `<p class="text-[#45505B] mt-1">近期尚未安排服事，願您享受美好的主日崇拜。</p>`}
          </div>
          ${myNext ? `
            <div class="flex flex-wrap gap-2">
              <button type="button" id="btn-download-ics" class="btn-touch btn-primary px-4 flex items-center gap-2">
                ${icon('calendar')}<span>加入手機日曆</span>
              </button>
              <button type="button" data-nav="roster" class="btn-touch btn-secondary px-4">檢視完整班表</button>
            </div>
          ` : ''}
        </div>
      </section>

      <!-- 待確認調班邀請 -->
      ${mySwaps.length > 0 ? `
        <section class="space-y-3">
          <h2 class="text-xl font-bold">待回覆調班請求</h2>
          ${mySwaps.map((s) => `
            <div class="card-surface p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div class="font-bold text-lg">${s.from_name || getMemberName(s.from_member_id)} 邀請您協助代班</div>
                <p class="text-[#45505B] mt-1 tabular-nums">${s.service_date} 主日禮拜｜崗位：<strong class="text-[#1C252C]">${s.role_name}</strong></p>
              </div>
              <div class="flex flex-wrap gap-2">
                <button type="button" data-swap-accept="${s.swap_id}" class="btn-touch btn-primary px-5">同意代班</button>
                <button type="button" data-swap-decline="${s.swap_id}" class="btn-touch btn-secondary px-4">這次不方便</button>
              </div>
            </div>
          `).join('')}
        </section>
      ` : ''}

      <!-- 幹事總務快速儀表板 -->
      ${isStaff() ? `
        <section class="space-y-3">
          <h2 class="text-xl font-bold">教會行政待辦總覽</h2>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="card-surface p-4">
              <div class="text-sm text-[#45505B]">待審核場地預約</div>
              <div class="text-3xl font-bold text-[#1E425E] mt-1 tabular-nums">${pendingBookings} 筆</div>
              <button type="button" data-open-approvals="true" class="mt-3 text-sm font-semibold text-[#1E425E] underline min-h-[36px]">前往審批</button>
            </div>
            <div class="card-surface p-4">
              <div class="text-sm text-[#45505B]">待審核財物外借</div>
              <div class="text-3xl font-bold text-[#784308] mt-1 tabular-nums">${pendingLoans} 筆</div>
              <button type="button" data-open-approvals="true" class="mt-3 text-sm font-semibold text-[#1E425E] underline min-h-[36px]">前往點交管理</button>
            </div>
            <div class="card-surface p-4">
              <div class="text-sm text-[#45505B]">目前外借中／逾期財物</div>
              <div class="text-3xl font-bold text-[#0D5C46] mt-1 tabular-nums">${checkedOutLoans} 筆</div>
              <button type="button" data-open-approvals="true" class="mt-3 text-sm font-semibold text-[#1E425E] underline min-h-[36px]">辦理歸還點檢</button>
            </div>
          </div>
        </section>
      ` : ''}
    </div>
  `;

  const icsBtn = document.getElementById('btn-download-ics');
  if (icsBtn && myNext) {
    icsBtn.addEventListener('click', () => downloadIcsFile(myNext));
  }
}

/* ============================================================================
 * 6. 場地與財物雙合一模組（場地預約／財物購物車／幹事領還點交）
 * ============================================================================ */
function renderVenuesAssetsView(main) {
  const tabs = [
    { id: 'venues', label: '場地預約' },
    { id: 'assets', label: '財物借用' }
  ];
  if (isStaff()) tabs.push({ id: 'approvals', label: '審批與領還點交' });

  main.innerHTML = `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-2xl font-bold">場地與財物借用</h1>
        <div role="tablist" class="inline-flex flex-wrap gap-2 bg-[#F2EFE9] p-1.5 rounded-xl">
          ${tabs.map((t) => `
            <button type="button" role="tab" aria-selected="${state.venueSubTab === t.id}" data-venue-tab="${t.id}"
              class="btn-touch px-4 text-sm ${state.venueSubTab === t.id ? 'bg-[#1E425E] text-white' : 'text-[#1C252C]'}">
              ${t.label}
            </button>
          `).join('')}
        </div>
      </div>
      <div id="venues-tab-body"></div>
    </div>
  `;

  const body = document.getElementById('venues-tab-body');
  if (state.venueSubTab === 'venues') renderVenueBookingTab(body);
  else if (state.venueSubTab === 'assets') renderAssetLoanTab(body);
  else renderApprovalsTab(body);
}

function renderVenueBookingTab(body) {
  body.innerHTML = `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-[#45505B]">查看教會各空間現況，申請場地時可同步勾選附借器材。</p>
        <button type="button" id="btn-open-booking-modal" class="btn-touch btn-primary px-5 flex items-center gap-2">
          ${icon('plus')}<span>申請場地借用</span>
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${state.venues.map((v) => `
          <div class="card-surface p-4 flex flex-col justify-between gap-2">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-lg font-bold text-[#1E425E]">${v.name}</h2>
              <span class="badge-pill badge-primary tabular-nums">容納 ${v.capacity} 人</span>
            </div>
            <p class="text-sm text-[#45505B]">隨廳固定設備：${v.fixed_facilities}</p>
          </div>
        `).join('')}
      </div>

      <section class="space-y-3">
        <h2 class="text-xl font-bold">近期場地預約紀錄</h2>
        <div class="space-y-3">
          ${state.bookings.map((b) => `
            <article class="card-surface p-4 flex flex-wrap items-center justify-between gap-3 ${b.priority_level === 'URGENT_OVERRIDE' ? 'border-l-4 border-l-[#784308]' : ''}">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-bold text-lg">${getVenueName(b.venue_id)}｜${b.title}</span>
                  ${renderStatusBadge(b.status)}
                  ${b.priority_level === 'URGENT_OVERRIDE' ? `<span class="badge-pill badge-accent">婚喪優先</span>` : ''}
                </div>
                <div class="text-sm text-[#45505B] mt-1 tabular-nums">
                  ${b.start_datetime} ～ ${b.end_datetime} ｜ 申請人：${b.applicant_name || getMemberName(b.applicant_member_id)}
                </div>
              </div>
              <button type="button" data-copy-booking="${b.booking_id}" class="btn-touch btn-secondary px-3.5 text-sm flex items-center gap-1.5">
                ${icon('copy')}<span>複製群組通知</span>
              </button>
            </article>
          `).join('')}
        </div>
      </section>
    </div>
  `;

  document.getElementById('btn-open-booking-modal').addEventListener('click', openBookingDialog);
}

function renderAssetLoanTab(body) {
  const categories = ['全部', ...new Set(state.assets.map((a) => a.category))];
  const filtered = state.assetCategory === '全部'
    ? state.assets
    : state.assets.filter((a) => a.category === state.assetCategory);
  const cartEntries = Object.entries(state.assetCart).filter(([, q]) => q > 0);

  body.innerHTML = `
    <div class="space-y-5">
      <!-- 領取與歸還時間選擇器（即時重算餘額） -->
      <div class="card-surface p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label for="asset-pickup" class="block font-semibold mb-1">預計領取時間</label>
          <input id="asset-pickup" type="text" class="form-field tabular-nums" value="${state.assetPickup}" placeholder="YYYY-MM-DD HH:mm">
        </div>
        <div>
          <label for="asset-return" class="block font-semibold mb-1">預計歸還時間</label>
          <input id="asset-return" type="text" class="form-field tabular-nums" value="${state.assetReturn}" placeholder="YYYY-MM-DD HH:mm">
        </div>
      </div>

      <!-- 可換行分類晶片 -->
      <div class="flex flex-wrap gap-2" role="group" aria-label="財物分類篩選">
        ${categories.map((cat) => `
          <button type="button" data-asset-cat="${cat}"
            class="btn-touch px-4 text-sm ${state.assetCategory === cat ? 'btn-primary' : 'btn-secondary'}">
            ${cat}
          </button>
        `).join('')}
      </div>

      <!-- 財物清冊卡片 -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${filtered.map((a) => {
          const avail = calcAvailableQty(a, state.assetPickup, state.assetReturn);
          const inCart = state.assetCart[a.asset_id] || 0;
          const isMaint = a.condition_status !== 'GOOD';
          return `
            <article class="card-surface p-4 flex flex-col justify-between gap-3">
              <div>
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-xs font-semibold text-[#45505B] tabular-nums">${a.asset_code}｜${a.category}</span>
                  ${isMaint
                    ? `<span class="badge-pill badge-red">${icon('wrench')}<span>維修停借</span></span>`
                    : `<span class="badge-pill ${avail > 0 ? 'badge-green' : 'badge-red'} tabular-nums">可借 ${avail} / ${a.usable_qty}</span>`}
                </div>
                <h3 class="text-lg font-bold mt-1.5">${a.name}</h3>
                <p class="text-sm text-[#45505B] mt-1">存放位置：${a.storage_location} ｜ ${a.allow_external_loan ? '允許帶離教會外借' : '限教會內部使用'}</p>
              </div>

              <div class="flex items-center justify-between pt-2 border-t border-[#D6D0C4]">
                <span class="text-sm font-semibold text-[#45505B]">借用數量</span>
                <div class="flex items-center gap-2">
                  <button type="button" data-cart-dec="${a.asset_id}" aria-label="減少 ${a.name} 數量"
                    class="btn-touch btn-secondary w-12 text-lg" ${inCart <= 0 ? 'disabled' : ''}>−</button>
                  <span class="w-10 text-center font-bold text-lg tabular-nums">${inCart}</span>
                  <button type="button" data-cart-inc="${a.asset_id}" data-max="${avail}" aria-label="增加 ${a.name} 數量"
                    class="btn-touch btn-primary w-12 text-lg" ${isMaint || inCart >= avail ? 'disabled' : ''}>＋</button>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>

      <!-- 購物車送出面板 -->
      ${cartEntries.length > 0 ? `
        <form id="asset-loan-form" class="card-surface p-5 border-2 border-[#1E425E] space-y-4">
          <h2 class="text-xl font-bold text-[#1E425E]">已選 ${cartEntries.length} 項財物，填寫外借資訊</h2>
          <ul class="space-y-1 text-sm">
            ${cartEntries.map(([id, qty]) => `<li class="tabular-nums">• ${getAsset(id)?.name || id} × <strong>${qty}</strong></li>`).join('')}
          </ul>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label for="loan-scope" class="block font-semibold mb-1">使用範圍</label>
              <select id="loan-scope" class="form-field">
                <option value="EXTERNAL">帶離教會外借</option>
                <option value="IN_CHURCH">教會內部使用</option>
              </select>
            </div>
            <div>
              <label for="loan-location" class="block font-semibold mb-1">使用地點／活動事由（外借必填）</label>
              <input id="loan-location" type="text" class="form-field" placeholder="例如：瑪家村林弟兄宅家庭感恩禮拜">
            </div>
          </div>
          <p id="loan-form-err" role="alert" class="text-sm font-semibold text-[#991515]"></p>
          <button type="submit" class="btn-touch btn-primary px-6">送出財物借用申請</button>
        </form>
      ` : ''}
    </div>
  `;

  document.getElementById('asset-pickup').addEventListener('change', (e) => {
    state.assetPickup = e.target.value.trim();
    renderApp();
  });
  document.getElementById('asset-return').addEventListener('change', (e) => {
    state.assetReturn = e.target.value.trim();
    renderApp();
  });

  const loanForm = document.getElementById('asset-loan-form');
  if (loanForm) {
    loanForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const scope = document.getElementById('loan-scope').value;
      const loc = document.getElementById('loan-location').value.trim();
      const errEl = document.getElementById('loan-form-err');
      if (scope === 'EXTERNAL' && !loc) {
        errEl.textContent = '帶離教會外借時，請填寫使用地點與事由。';
        document.getElementById('loan-location').focus();
        return;
      }
      const items = cartEntries.map(([asset_id, qty]) => ({ asset_id, qty }));
      try {
        if (state.isLiveMode) {
          await apiService.createAssetLoan({
            usage_scope: scope,
            external_location: loc,
            pickup_datetime: state.assetPickup,
            due_return_datetime: state.assetReturn,
            items
          });
          await refreshFromLive();
        } else {
          items.forEach((it) => {
            state.assetLoans.unshift({
              loan_id: 'LON-DEMO-' + Math.floor(100 + Math.random() * 900),
              asset_id: it.asset_id,
              qty_requested: it.qty,
              applicant_member_id: state.actor.memberId,
              applicant_name: state.actor.name,
              usage_scope: scope,
              external_location: loc || '教會內部',
              pickup_datetime: state.assetPickup,
              due_return_datetime: state.assetReturn,
              status: 'PENDING'
            });
          });
        }
        state.assetCart = {};
        showStatus('財物借用申請已送出，等待幹事或總務審核');
        renderApp();
      } catch (err) {
        errEl.textContent = err.message;
      }
    });
  }
}

function renderApprovalsTab(body) {
  body.innerHTML = `
    <div class="space-y-6">
      <section class="space-y-3">
        <h2 class="text-xl font-bold">場地預約審批清單</h2>
        ${state.bookings.map((b) => `
          <div class="card-surface p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <strong class="text-lg">${getVenueName(b.venue_id)}｜${b.title}</strong>
                ${renderStatusBadge(b.status)}
              </div>
              <p class="text-sm text-[#45505B] mt-1 tabular-nums">${b.start_datetime} ～ ${b.end_datetime} ｜ ${b.applicant_name || getMemberName(b.applicant_member_id)}</p>
            </div>
            <div class="flex flex-wrap gap-2">
              ${b.status === 'PENDING' ? `
                <button type="button" data-approve-booking="${b.booking_id}" class="btn-touch btn-primary px-4 text-sm">核准並同步日曆</button>
                <button type="button" data-reject-booking="${b.booking_id}" class="btn-touch btn-danger px-4 text-sm">退件</button>
              ` : ''}
              <button type="button" data-copy-booking="${b.booking_id}" class="btn-touch btn-secondary px-3.5 text-sm flex items-center gap-1.5">
                ${icon('copy')}<span>複製核准文</span>
              </button>
            </div>
          </div>
        `).join('')}
      </section>

      <section class="space-y-3">
        <h2 class="text-xl font-bold">財物借用審核、領出與歸還點檢</h2>
        ${state.assetLoans.map((l) => {
          const asset = getAsset(l.asset_id);
          return `
            <div class="card-surface p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <strong class="text-lg">${asset ? asset.name : l.asset_id} × ${l.qty_requested}</strong>
                  ${renderStatusBadge(l.status)}
                </div>
                <p class="text-sm text-[#45505B] mt-1 tabular-nums">
                  ${l.pickup_datetime} ～ ${l.due_return_datetime} ｜ ${l.applicant_name || getMemberName(l.applicant_member_id)} ｜ ${l.external_location || '教會內使用'}
                </p>
              </div>
              <div class="flex flex-wrap gap-2">
                ${l.status === 'PENDING' ? `<button type="button" data-loan-stage="${l.loan_id}:APPROVE" class="btn-touch btn-primary px-4 text-sm">核准外借</button>` : ''}
                ${l.status === 'APPROVED' ? `<button type="button" data-loan-stage="${l.loan_id}:CHECKOUT" class="btn-touch btn-primary px-4 text-sm">確認領出</button>` : ''}
                ${['CHECKED_OUT', 'OVERDUE'].includes(l.status) ? `<button type="button" data-open-return="${l.loan_id}" class="btn-touch btn-secondary px-4 text-sm">辦理歸還點檢</button>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </section>
    </div>
  `;
}

/* ============================================================================
 * 7. 每週事奉排班與長執負擔評估
 * ============================================================================ */
function renderRosterView(main) {
  const dates = [...new Set(state.roster.map((r) => r.service_date))].sort();
  const myLoad = state.workload.find((w) => w.member_id === state.actor.memberId);

  main.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold">每週事奉排班與負擔燈號</h1>
          <p class="text-[#45505B] mt-0.5">系統自動平衡長執同工負荷，紅燈過載時即時溫馨提醒</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" id="btn-copy-bulletin" class="btn-touch btn-secondary px-4 flex items-center gap-2">
            ${icon('copy')}<span>一鍵複製週報名單</span>
          </button>
          <button type="button" id="btn-open-sabbath" class="btn-touch btn-primary px-4 flex items-center gap-2">
            ${icon('moon')}<span>個人安息與減量設定</span>
          </button>
        </div>
      </div>

      ${dates.map((dt) => {
        const items = state.roster.filter((r) => r.service_date === dt);
        return `
          <section class="card-surface p-5 space-y-3">
            <div class="flex items-center justify-between border-b border-[#D6D0C4] pb-2.5">
              <h2 class="text-xl font-bold text-[#1E425E] tabular-nums">${dt} 主日禮拜</h2>
              <span class="text-sm text-[#45505B]">共 ${items.length} 項崗位</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              ${items.map((r) => {
                const w = state.workload.find((x) => x.member_id === r.member_id);
                const unassigned = !r.member_id;
                return `
                  <div class="p-3.5 rounded-xl border ${unassigned ? 'border-dashed border-[#767067] bg-[#FAF8F5]' : 'border-[#D6D0C4] bg-white'} flex flex-col justify-between gap-2.5">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-bold text-base">${r.role_name}</span>
                      ${w && isStaff() ? renderWorkloadBadge(w) : ''}
                    </div>
                    <div class="flex items-center justify-between gap-2">
                      <span class="${unassigned ? 'text-[#784308] font-semibold' : 'text-[#1C252C] font-medium'}">${getMemberName(r.member_id)}</span>
                      ${isStaff() ? `
                        <button type="button" data-assign-roster="${r.roster_id}" class="btn-touch btn-secondary px-3 text-sm">
                          ${unassigned ? '＋指派' : '調整'}
                        </button>
                      ` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </section>
        `;
      }).join('')}

      ${myLoad ? `
        <section class="card-surface p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="font-bold">我的個人服事負荷狀態（僅本人與牧者可見）</div>
            <p class="text-sm text-[#45505B] mt-0.5 tabular-nums">
              近 30 天累計 ${myLoad.total_score} 點 ／ 個人上限 ${myLoad.effective_cap} 點
            </p>
          </div>
          ${renderWorkloadBadge(myLoad)}
        </section>
      ` : ''}
    </div>
  `;

  document.getElementById('btn-copy-bulletin').addEventListener('click', () => {
    const firstDate = dates[0];
    const lines = [`【瑪家教會 ${firstDate} 主日服事名單】`];
    state.roster.filter((r) => r.service_date === firstDate).forEach((r) => {
      lines.push(`• ${r.role_name}：${getMemberName(r.member_id)}`);
    });
    lines.push('請服事同工提前 15 分鐘到場預備，願主賜福！');
    copyText(lines.join('\n'), '已複製主日週報名單，可直接貼入教會群組或週報');
  });

  document.getElementById('btn-open-sabbath').addEventListener('click', openCapacityDialog);
}

/* ============================================================================
 * 8. 系統設定與角色切換視圖
 * ============================================================================ */
function renderSettingsView(main) {
  main.innerHTML = `
    <div class="max-w-2xl space-y-5">
      <h1 class="text-2xl font-bold">個人與系統設定</h1>

      <section class="card-surface p-5 space-y-3">
        <h2 class="text-xl font-bold">後端連線狀態</h2>
        <p class="text-sm text-[#45505B]">
          目前模式：<strong>${state.isLiveMode ? '正式連線（Google Apps Script 四庫隔離）' : '本機展示試用模式'}</strong>
        </p>
        <p class="text-sm text-[#45505B] break-all">GAS 端點：<code>${CONFIG.GAS_ENDPOINT}</code></p>
        ${state.isLiveMode ? `
          <button type="button" id="btn-logout" class="btn-touch btn-danger px-5">登出 Google 帳號</button>
        ` : `
          <div class="pt-2 border-t border-[#D6D0C4] space-y-2">
            <div class="font-semibold">展示模式角色切換（體驗 RBAC 權限隔離）：</div>
            <div class="flex flex-wrap gap-2">
              <button type="button" data-demo-role="ADMIN" class="btn-touch ${isStaff() ? 'btn-primary' : 'btn-secondary'} px-4 text-sm">幹事／排班負責人</button>
              <button type="button" data-demo-role="MEMBER" class="btn-touch ${!isStaff() ? 'btn-primary' : 'btn-secondary'} px-4 text-sm">一般服事同工</button>
            </div>
          </div>
        `}
      </section>

      <section class="card-surface p-5 space-y-3">
        <h2 class="text-xl font-bold">閱讀字級與無障礙</h2>
        <p class="text-sm text-[#45505B]">長輩大字模式會將全站正文由 16px 等比放大至 18px，並記憶於此裝置。</p>
        <button type="button" data-action="toggle-font" class="btn-touch btn-secondary px-5 flex items-center gap-2">
          ${icon('type')}<span class="font-toggle-label">切換長輩大字</span>
        </button>
      </section>
    </div>
  `;

  const logoutBtn = document.getElementById('btn-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      apiService.logout();
      state.loggedIn = false;
      renderApp();
    });
  }
}

/* ============================================================================
 * 9. 互動彈窗（場地預約、排班與紅燈軟性攔截、財物歸還點檢、安息設定）
 * ============================================================================ */
function openDialog(html) {
  const dlg = document.getElementById('app-dialog');
  dlg.innerHTML = html;
  dlg.showModal();
  dlg.querySelectorAll('[data-close-dialog]').forEach((b) => b.addEventListener('click', () => dlg.close()));
  return dlg;
}

function openBookingDialog() {
  const dlg = openDialog(`
    <form id="booking-form" class="p-5 space-y-4">
      <div class="flex items-center justify-between border-b border-[#D6D0C4] pb-3">
        <h2 class="text-xl font-bold text-[#1E425E]">申請場地借用</h2>
        <button type="button" data-close-dialog aria-label="關閉視窗" class="btn-touch w-12 flex items-center justify-center rounded-lg hover:bg-[#F2EFE9]">${icon('x')}</button>
      </div>
      <div>
        <label for="bk-venue" class="block font-semibold mb-1">借用場地</label>
        <select id="bk-venue" class="form-field">
          ${state.venues.map((v) => `<option value="${v.venue_id}">${v.name}（容納 ${v.capacity} 人）</option>`).join('')}
        </select>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label for="bk-start" class="block font-semibold mb-1">開始時間</label>
          <input id="bk-start" type="text" class="form-field tabular-nums" value="2026-12-05 09:30">
        </div>
        <div>
          <label for="bk-end" class="block font-semibold mb-1">結束時間</label>
          <input id="bk-end" type="text" class="form-field tabular-nums" value="2026-12-05 11:30">
        </div>
      </div>
      <div id="bk-conflict-box" role="alert" hidden class="p-3.5 rounded-xl bg-[#FEECEC] text-[#991515] border border-[#991515]/30 text-sm font-semibold"></div>
      <div>
        <label for="bk-title" class="block font-semibold mb-1">聚會／活動名稱（必填）</label>
        <input id="bk-title" type="text" class="form-field" placeholder="例如：詩班聖誕節練唱">
      </div>
      ${isStaff() ? `
        <label class="flex items-center gap-2.5 p-3 rounded-xl bg-[#FDF4E0] text-[#784308] text-sm font-semibold cursor-pointer">
          <input id="bk-urgent" type="checkbox" class="w-5 h-5">
          <span>婚喪喜慶緊急優先覆寫（將標記原預約待協調移廳）</span>
        </label>
      ` : ''}
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" data-close-dialog class="btn-touch btn-secondary px-4">取消</button>
        <button type="submit" class="btn-touch btn-primary px-5">送出預約</button>
      </div>
    </form>
  `);

  const checkConflict = () => {
    const vid = document.getElementById('bk-venue').value;
    const s = document.getElementById('bk-start').value.trim();
    const e = document.getElementById('bk-end').value.trim();
    const hit = state.bookings.find((b) => b.venue_id === vid && ['APPROVED', 'PENDING'].includes(b.status) && b.start_datetime < e && b.end_datetime > s);
    const box = document.getElementById('bk-conflict-box');
    if (hit) {
      box.hidden = false;
      box.textContent = `時段衝突警告：同時段已有「${hit.title}」（${hit.start_datetime} ～ ${hit.end_datetime}）。請改選時段，或由幹事啟用婚喪緊急優先覆寫。`;
    } else {
      box.hidden = true;
    }
    return hit;
  };

  ['bk-venue', 'bk-start', 'bk-end'].forEach((id) => document.getElementById(id).addEventListener('change', checkConflict));
  checkConflict();

  document.getElementById('booking-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const title = document.getElementById('bk-title').value.trim();
    const vid = document.getElementById('bk-venue').value;
    const start = document.getElementById('bk-start').value.trim();
    const end = document.getElementById('bk-end').value.trim();
    const urgent = Boolean(document.getElementById('bk-urgent')?.checked);
    const conflict = checkConflict();

    if (!title) {
      showStatus('請填寫聚會或活動名稱', true);
      document.getElementById('bk-title').focus();
      return;
    }
    if (conflict && !urgent) {
      showStatus('此時段已有衝突，無法送出一般預約', true);
      return;
    }

    try {
      if (state.isLiveMode) {
        await apiService.createBookingWithAssets({
          venue_id: vid, title, start_datetime: start, end_datetime: end,
          priority_level: urgent ? 'URGENT_OVERRIDE' : 'NORMAL', assets: []
        });
        await refreshFromLive();
      } else {
        if (conflict && urgent) conflict.status = 'CONFLICT_HOLD';
        state.bookings.unshift({
          booking_id: 'BKG-DEMO-' + Math.floor(100 + Math.random() * 900),
          venue_id: vid, applicant_member_id: state.actor.memberId, applicant_name: state.actor.name,
          title, start_datetime: start, end_datetime: end,
          priority_level: urgent ? 'URGENT_OVERRIDE' : 'NORMAL',
          status: urgent ? 'APPROVED' : 'PENDING'
        });
      }
      dlg.close();
      showStatus(urgent ? '已以婚喪優先核准，請儘速聯繫原預約小組協調移廳' : '場地預約申請已送出');
      renderApp();
    } catch (err) {
      showStatus(err.message, true);
    }
  });
}

function openAssignDialog(rosterId) {
  const row = state.roster.find((r) => r.roster_id === rosterId);
  if (!row) return;

  const order = { GREEN: 1, YELLOW: 2, RED: 3, SABBATH: 4 };
  const candidates = state.workload
    .filter((w) => String(w.service_tags || '').includes(row.role_name))
    .sort((a, b) => (order[a.traffic_light] - order[b.traffic_light]) || (a.load_pct - b.load_pct));

  const dlg = openDialog(`
    <div class="p-5 space-y-4">
      <div class="flex items-center justify-between border-b border-[#D6D0C4] pb-3">
        <div>
          <h2 class="text-xl font-bold text-[#1E425E]">指派服事同工：${row.role_name}</h2>
          <p class="text-sm text-[#45505B] tabular-nums">${row.service_date} ${row.service_slot}（已依負擔燈號由低至高排序）</p>
        </div>
        <button type="button" data-close-dialog aria-label="關閉視窗" class="btn-touch w-12 flex items-center justify-center rounded-lg hover:bg-[#F2EFE9]">${icon('x')}</button>
      </div>
      <div class="space-y-2.5 max-h-[60vh] overflow-y-auto">
        ${candidates.map((c) => `
          <button type="button" data-pick-member="${c.member_id}"
            class="btn-touch w-full p-3.5 rounded-xl border border-[#D6D0C4] hover:bg-[#F2EFE9] flex items-center justify-between gap-2 text-left">
            <div>
              <div class="font-bold text-base">${c.member_name}</div>
              <div class="text-xs text-[#45505B] tabular-nums">近 30 天 ${c.total_score} / ${c.effective_cap} 點 ｜ 連服 ${c.consecutive_weeks} 週</div>
            </div>
            ${renderWorkloadBadge(c)}
          </button>
        `).join('')}
      </div>
    </div>
  `);

  dlg.querySelectorAll('[data-pick-member]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mid = btn.getAttribute('data-pick-member');
      const cand = candidates.find((c) => c.member_id === mid);
      if (cand && (cand.traffic_light === 'RED' || cand.traffic_light === 'SABBATH')) {
        openOverloadInterceptDialog(row, cand, candidates.filter((c) => c.traffic_light === 'GREEN'));
      } else {
        commitRosterAssign(row, mid, false);
        dlg.close();
      }
    });
  });
}

function openOverloadInterceptDialog(row, cand, greenAlts) {
  const dlg = openDialog(`
    <div class="p-5 space-y-4">
      <div class="p-4 rounded-xl bg-[#FEECEC] border border-[#991515]/30 text-[#991515]">
        <div class="flex items-center gap-2 font-bold text-lg">${icon('shieldAlert')}<span>長執同工負擔過載提醒</span></div>
        <p class="text-sm mt-1.5 leading-relaxed">
          <strong>${cand.member_name}</strong> 目前負荷達 <strong>${cand.load_pct}%</strong>（委員會 ${cand.committee_pts} 點＋輪值 ${cand.weekly_pts_30d} 點＋婚喪加權 ${cand.special_weighted_pts} 點，連服 ${cand.consecutive_weeks} 週）。為避免核心同工耗竭，建議優先改派以下綠燈同工：
        </p>
      </div>
      ${greenAlts.length > 0 ? `
        <div class="space-y-2">
          <div class="font-semibold text-sm text-[#45505B]">一鍵改派建議（綠燈充裕同工）：</div>
          ${greenAlts.slice(0, 2).map((g) => `
            <button type="button" data-alt-member="${g.member_id}" class="btn-touch btn-primary w-full px-4 flex items-center justify-between">
              <span>改派給 ${g.member_name}</span>
              <span class="text-sm tabular-nums">目前負荷 ${g.load_pct}%</span>
            </button>
          `).join('')}
        </div>
      ` : ''}
      <div class="flex flex-wrap justify-end gap-2 pt-2 border-t border-[#D6D0C4]">
        <button type="button" data-close-dialog class="btn-touch btn-secondary px-4">返回重選</button>
        <button type="button" id="btn-force-assign" class="btn-touch btn-danger px-4 text-sm">因突發狀況仍需指派</button>
      </div>
    </div>
  `);

  dlg.querySelectorAll('[data-alt-member]').forEach((b) => {
    b.addEventListener('click', () => {
      commitRosterAssign(row, b.getAttribute('data-alt-member'), false);
      dlg.close();
    });
  });
  document.getElementById('btn-force-assign').addEventListener('click', () => {
    commitRosterAssign(row, cand.member_id, true);
    dlg.close();
  });
}

async function commitRosterAssign(row, memberId, forceAssign) {
  try {
    if (state.isLiveMode) {
      await apiService.assignRoster({
        roster_id: row.roster_id,
        service_date: row.service_date,
        service_slot: row.service_slot,
        role_name: row.role_name,
        member_id: memberId,
        force_assign: forceAssign
      });
      await refreshFromLive();
    } else {
      row.member_id = memberId;
      const w = state.workload.find((x) => x.member_id === memberId);
      if (w) {
        w.weekly_pts_30d += 2;
        w.total_score = Math.round((w.committee_pts + w.weekly_pts_30d + w.special_weighted_pts) * 10) / 10;
        w.load_pct = Math.round((w.total_score / w.effective_cap) * 100);
        if (w.traffic_light !== 'SABBATH') {
          w.traffic_light = w.load_pct >= 95 ? 'RED' : (w.load_pct >= 70 ? 'YELLOW' : 'GREEN');
        }
      }
    }
    showStatus(`已將 ${row.service_date}「${row.role_name}」指派給 ${getMemberName(memberId)}`);
    renderApp();
  } catch (err) {
    showStatus(err.message, true);
  }
}

function openReturnInspectionDialog(loanId) {
  const loan = state.assetLoans.find((l) => l.loan_id === loanId);
  if (!loan) return;
  const asset = getAsset(loan.asset_id);

  const dlg = openDialog(`
    <form id="return-form" class="p-5 space-y-4">
      <div class="flex items-center justify-between border-b border-[#D6D0C4] pb-3">
        <h2 class="text-xl font-bold text-[#1E425E]">財物歸還點檢</h2>
        <button type="button" data-close-dialog aria-label="關閉視窗" class="btn-touch w-12 flex items-center justify-center rounded-lg hover:bg-[#F2EFE9]">${icon('x')}</button>
      </div>
      <p class="text-sm text-[#45505B]">品項：<strong>${asset ? asset.name : loan.asset_id}</strong> × ${loan.qty_requested} ｜ 借用人：${loan.applicant_name || getMemberName(loan.applicant_member_id)}</p>
      <fieldset class="space-y-2">
        <legend class="font-semibold mb-1">點檢狀況</legend>
        <label class="flex items-center gap-2.5 p-3 rounded-xl border border-[#D6D0C4] cursor-pointer">
          <input type="radio" name="ret_cond" value="INTACT" checked class="w-5 h-5">
          <span><strong>完好歸還</strong>（立即釋放庫存）</span>
        </label>
        <label class="flex items-center gap-2.5 p-3 rounded-xl border border-[#D6D0C4] cursor-pointer">
          <input type="radio" name="ret_cond" value="DAMAGED" class="w-5 h-5">
          <span><strong>故障損壞</strong>（自動停借並通知保管委員會報修）</span>
        </label>
        <label class="flex items-center gap-2.5 p-3 rounded-xl border border-[#D6D0C4] cursor-pointer">
          <input type="radio" name="ret_cond" value="PARTIAL_MISSING" class="w-5 h-5">
          <span><strong>缺件／短少</strong>（扣減可用數並開立追蹤任務）</span>
        </label>
      </fieldset>
      <div id="damage-detail-wrap" hidden class="space-y-2">
        <label for="damage-note" class="block font-semibold">異常說明（將同步寫入保管委員會維修任務）</label>
        <textarea id="damage-note" rows="2" class="form-field" placeholder="例如：無線麥克風 2 號無聲音、缺少電源線"></textarea>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" data-close-dialog class="btn-touch btn-secondary px-4">取消</button>
        <button type="submit" class="btn-touch btn-primary px-5">完成點檢結案</button>
      </div>
    </form>
  `);

  dlg.querySelectorAll('input[name="ret_cond"]').forEach((r) => {
    r.addEventListener('change', () => {
      document.getElementById('damage-detail-wrap').hidden = r.value === 'INTACT';
    });
  });

  document.getElementById('return-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const cond = dlg.querySelector('input[name="ret_cond"]:checked').value;
    const note = document.getElementById('damage-note').value.trim();
    try {
      if (state.isLiveMode) {
        await apiService.updateAssetLoanStage({ loan_id: loanId, stage: 'RETURN', return_condition: cond, damage_note: note });
        await refreshFromLive();
      } else {
        loan.status = 'RETURNED';
        if (cond !== 'INTACT' && asset) {
          if (asset.tracking_mode === 'SERIALIZED') {
            asset.condition_status = 'MAINTENANCE';
            asset.usable_qty = 0;
          } else {
            asset.usable_qty = Math.max(0, asset.usable_qty - 1);
          }
        }
      }
      dlg.close();
      showStatus(cond === 'INTACT' ? '已完成完好歸還點檢，庫存已釋放' : '已標記歸還異常，自動停借並於保管委員會開立維修任務');
      renderApp();
    } catch (err) {
      showStatus(err.message, true);
    }
  });
}

function openCapacityDialog() {
  const dlg = openDialog(`
    <form id="cap-form" class="p-5 space-y-4">
      <div class="flex items-center justify-between border-b border-[#D6D0C4] pb-3">
        <h2 class="text-xl font-bold text-[#1E425E]">個人承載係數與安息減量</h2>
        <button type="button" data-close-dialog aria-label="關閉視窗" class="btn-touch w-12 flex items-center justify-center rounded-lg hover:bg-[#F2EFE9]">${icon('x')}</button>
      </div>
      <p class="text-sm text-[#45505B]">家庭忙碌、輪班或需要休息時，可調整個人負荷上限或開啟安息減量，排班系統會溫馨避開。</p>
      <div>
        <label for="cap-ratio" class="block font-semibold mb-1">個人承載係數</label>
        <select id="cap-ratio" class="form-field">
          <option value="0.7">0.7 倍（家庭照顧／輪班減壓期）</option>
          <option value="1.0" selected>1.0 倍（一般標準）</option>
          <option value="1.2">1.2 倍（時間充裕／願多承擔）</option>
        </select>
      </div>
      <div>
        <label for="cap-sabbath" class="block font-semibold mb-1">安息減量截止日（選填，留空則為正常排班）</label>
        <input id="cap-sabbath" type="date" class="form-field tabular-nums">
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" data-close-dialog class="btn-touch btn-secondary px-4">取消</button>
        <button type="submit" class="btn-touch btn-primary px-5">儲存設定</button>
      </div>
    </form>
  `);

  document.getElementById('cap-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const ratio = Number(document.getElementById('cap-ratio').value);
    const sabbath = document.getElementById('cap-sabbath').value;
    try {
      if (state.isLiveMode) {
        await apiService.updateMyCapacity({ capacity_ratio: ratio, sabbatical_until: sabbath });
        await refreshFromLive();
      } else {
        const w = state.workload.find((x) => x.member_id === state.actor.memberId);
        if (w) {
          w.effective_cap = Math.round(16 * ratio * 10) / 10;
          w.load_pct = Math.round((w.total_score / w.effective_cap) * 100);
          w.traffic_light = sabbath ? 'SABBATH' : (w.load_pct >= 95 ? 'RED' : (w.load_pct >= 70 ? 'YELLOW' : 'GREEN'));
        }
      }
      dlg.close();
      showStatus(sabbath ? `已開啟安息減量至 ${sabbath}，系統將自動避開排班` : '已更新您的個人承載係數');
      renderApp();
    } catch (err) {
      showStatus(err.message, true);
    }
  });
}

/* ============================================================================
 * 10. 共用事件委派、.ics 匯出、GAS 同步與 Service Worker 註冊
 * ============================================================================ */
function downloadIcsFile(rosterItem) {
  const d = rosterItem.service_date.replace(/-/g, '');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MajiaChurch//AdminPWA//ZH',
    'BEGIN:VEVENT',
    `DTSTART;TZID=Asia/Taipei:${d}T090000`,
    `DTEND;TZID=Asia/Taipei:${d}T113000`,
    `SUMMARY:瑪家教會主日服事｜${rosterItem.role_name}`,
    `DESCRIPTION:服事時段：${rosterItem.service_slot}，請提前 15 分鐘抵達預備。`,
    'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `majia-roster-${rosterItem.service_date}.ics`;
  a.click();
  URL.revokeObjectURL(a.href);
  showStatus('已下載手機日曆檔 (.ics)，點擊即可加入行事曆提醒');
}

function applyBootstrapData(res) {
  if (!res || !res.data) return;
  if (res.actor) state.actor = { ...state.actor, ...res.actor };
  const d = res.data;
  if (Array.isArray(d.venues)) state.venues = d.venues;
  if (Array.isArray(d.assets)) state.assets = d.assets;
  if (Array.isArray(d.bookings)) state.bookings = d.bookings;
  if (Array.isArray(d.assetLoans)) state.assetLoans = d.assetLoans;
  if (Array.isArray(d.roster)) state.roster = d.roster;
  if (Array.isArray(d.pendingSwaps)) state.pendingSwaps = d.pendingSwaps;
  if (Array.isArray(d.workload)) state.workload = d.workload;
}

async function refreshFromLive() {
  const res = await apiService.getBootstrap();
  applyBootstrapData(res);
}

// 全域點擊委派
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;

  if (btn.dataset.action === 'toggle-font') {
    const cur = document.documentElement.getAttribute('data-font-scale') === 'large' ? 'normal' : 'large';
    applyFontScale(cur);
    return;
  }
  if (btn.dataset.nav) {
    state.activeNav = btn.dataset.nav;
    renderApp();
    document.getElementById('main-content').focus();
    return;
  }
  if (btn.dataset.openApprovals) {
    state.activeNav = 'venues';
    state.venueSubTab = 'approvals';
    renderApp();
    return;
  }
  if (btn.dataset.venueTab) {
    state.venueSubTab = btn.dataset.venueTab;
    renderApp();
    return;
  }
  if (btn.dataset.assetCat) {
    state.assetCategory = btn.dataset.assetCat;
    renderApp();
    return;
  }
  if (btn.dataset.cartInc) {
    const id = btn.dataset.cartInc;
    const max = Number(btn.dataset.max) || 0;
    state.assetCart[id] = Math.min(max, (state.assetCart[id] || 0) + 1);
    renderApp();
    return;
  }
  if (btn.dataset.cartDec) {
    const id = btn.dataset.cartDec;
    state.assetCart[id] = Math.max(0, (state.assetCart[id] || 0) - 1);
    renderApp();
    return;
  }
  if (btn.dataset.copyBooking) {
    const b = state.bookings.find((x) => x.booking_id === btn.dataset.copyBooking);
    if (b) {
      const txt = `【瑪家教會場地預約通知】\n場地：${getVenueName(b.venue_id)}\n事由：${b.title}\n時間：${b.start_datetime} ～ ${b.end_datetime}\n狀態：${b.status === 'APPROVED' ? '已核准' : '審核中'}`;
      copyText(txt, '已複製核准通知文，可直接貼進教會群組');
    }
    return;
  }
  if (btn.dataset.approveBooking) {
    const id = btn.dataset.approveBooking;
    if (state.isLiveMode) {
      await apiService.reviewBooking({ booking_id: id, decision: 'APPROVE' });
      await refreshFromLive();
    } else {
      const b = state.bookings.find((x) => x.booking_id === id);
      if (b) b.status = 'APPROVED';
    }
    showStatus('已核准場地預約並同步教會日曆');
    renderApp();
    return;
  }
  if (btn.dataset.rejectBooking) {
    const id = btn.dataset.rejectBooking;
    const reason = prompt('請填寫退件原因（必填）：');
    if (!reason || !reason.trim()) return;
    if (state.isLiveMode) {
      await apiService.reviewBooking({ booking_id: id, decision: 'REJECT', reason: reason.trim() });
      await refreshFromLive();
    } else {
      const b = state.bookings.find((x) => x.booking_id === id);
      if (b) b.status = 'REJECTED';
    }
    showStatus('已退件並寄出通知');
    renderApp();
    return;
  }
  if (btn.dataset.loanStage) {
    const [loanId, stage] = btn.dataset.loanStage.split(':');
    if (state.isLiveMode) {
      await apiService.updateAssetLoanStage({ loan_id: loanId, stage });
      await refreshFromLive();
    } else {
      const l = state.assetLoans.find((x) => x.loan_id === loanId);
      if (l) l.status = stage === 'APPROVE' ? 'APPROVED' : 'CHECKED_OUT';
    }
    showStatus(stage === 'APPROVE' ? '已核准財物外借，待領出' : '已完成領出點交');
    renderApp();
    return;
  }
  if (btn.dataset.openReturn) {
    openReturnInspectionDialog(btn.dataset.openReturn);
    return;
  }
  if (btn.dataset.assignRoster) {
    openAssignDialog(btn.dataset.assignRoster);
    return;
  }
  if (btn.dataset.swapAccept || btn.dataset.swapDecline) {
    const accept = Boolean(btn.dataset.swapAccept);
    const swapId = btn.dataset.swapAccept || btn.dataset.swapDecline;
    if (state.isLiveMode) {
      await apiService.respondSwap({ swap_id: swapId, accept });
      await refreshFromLive();
    } else {
      const sw = state.pendingSwaps.find((s) => s.swap_id === swapId);
      if (sw) {
        sw.status = accept ? 'APPROVED' : 'DECLINED';
        const r = state.roster.find((x) => x.roster_id === sw.roster_id);
        if (r && accept) {
          r.member_id = sw.to_member_id;
          r.status = 'SCHEDULED';
        }
      }
    }
    showStatus(accept ? '已同意代班，班表與負擔評估已即時更新' : '已婉拒此代班邀請');
    renderApp();
    return;
  }
  if (btn.dataset.demoRole) {
    state.actor.roles = btn.dataset.demoRole === 'ADMIN' ? ['ADMIN', 'ROSTER_LEAD'] : ['MEMBER'];
    if (!isStaff() && state.venueSubTab === 'approvals') state.venueSubTab = 'venues';
    showStatus(`已切換展示角色為：${isStaff() ? '幹事／排班負責人' : '一般服事同工'}`);
    renderApp();
  }
});

// 中文輸入法 IME 防誤送保護（WCAG / ux-guidelines.csv）
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) {
    e.stopPropagation();
  }
});

// 離線狀態偵測
const updateOnlineBanner = () => {
  document.getElementById('offline-banner').hidden = navigator.onLine;
};
window.addEventListener('online', updateOnlineBanner);
window.addEventListener('offline', updateOnlineBanner);

// 啟動初始化
(async function boot() {
  document.querySelectorAll('[data-icon]').forEach((el) => {
    el.innerHTML = ICONS[el.dataset.icon] || '';
  });
  applyFontScale(localStorage.getItem('majia_font_scale') || 'normal');
  updateOnlineBanner();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  if (state.isLiveMode && apiService.getToken()) {
    try {
      await refreshFromLive();
      state.loggedIn = true;
    } catch (_) {
      apiService.logout();
      state.loggedIn = false;
    }
  }
  renderApp();
})();
