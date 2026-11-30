/**
 * 瑪家教會教務管理系統 - 四檔分離 31 張分頁自動初始化腳本
 * 執行入口：initMajiaChurchSystem()
 * 重要提醒：請務必使用「教會公用 Google 帳號」或「Google Workspace 非營利版帳號」執行
 */

const SYSTEM_CONFIG = {
  ROOT_FOLDER_NAME: '瑪家教會教務系統_正式環境',
  SUBFOLDERS: {
    DB_FOLDER_ID: '01_核心資料庫',
    RECEIPTS_FOLDER_ID: '02_奉獻收據PDF歸檔',
    ATTACHMENTS_FOLDER_ID: '03_會議紀錄與核銷憑證',
    BACKUP_FOLDER_ID: '04_每週自動備份'
  },
  TIMEZONE: 'Asia/Taipei',
  LOCALE: 'zh_TW',
  HEADER_BG: '#1E425E',
  HEADER_FG: '#FFFFFF',
  TEXT_COLUMN_PATTERNS: [
    /_id$/, /_ids$/, /_date$/, /_datetime$/, /_at$/, /_until$/,
    /^mobile$/, /^home_phone$/, /^national_id$/, /^asset_code$/,
    /^term_year$/, /^fiscal_year$/, /^account_code$/, /^fund_code$/
  ],
  NUMERIC_COLUMN_PATTERNS: [
    /amount$/, /_qty$/, /^capacity$/, /^item_count$/, /^qty_requested$/, /^buffer_days$/
  ]
};

const DB_SCHEMAS = [
  {
    propKey: 'DB_MEMBER_ID',
    fileName: 'DB_Member_瑪家教會會友與權限庫',
    tabColorDefault: '#1E425E',
    sheets: [
      {
        name: 'Families',
        headers: ['family_id', 'family_name', 'head_member_id', 'address', 'home_phone', 'pastoral_zone', 'is_active', 'updated_at'],
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Members',
        headers: ['member_id', 'family_id', 'family_role', 'full_name', 'gender', 'birth_date', 'mobile', 'email', 'church_status', 'church_title', 'baptism_date', 'cell_group_id', 'service_tags', 'updated_at'],
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Cell_Groups',
        headers: ['group_id', 'group_name', 'leader_member_id', 'meeting_schedule', 'is_active'],
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'User_Auth',
        headers: ['auth_email', 'member_id', 'roles', 'scope_ids', 'last_login_at', 'is_active'],
        tabColor: '#784308',
        protectMode: 'OWNER_ONLY_SHEET'
      }
    ]
  },
  {
    propKey: 'DB_PASTORAL_ID',
    fileName: 'DB_Pastoral_瑪家教會牧養機密庫',
    tabColorDefault: '#991515',
    sheets: [
      {
        name: 'Group_Attendance',
        headers: ['att_id', 'meeting_date', 'meeting_type', 'group_id', 'member_id', 'status', 'recorded_by'],
        tabColor: '#1E425E',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Pastoral_Notes',
        headers: ['note_id', 'member_id', 'family_id', 'visit_date', 'category', 'content', 'ref_event_id', 'followup_date', 'followup_status', 'author_member_id'],
        tabColor: '#991515',
        protectMode: 'OWNER_ONLY_SHEET'
      },
      {
        name: 'Prayer_Requests',
        headers: ['prayer_id', 'member_id', 'privacy_level', 'content', 'status', 'created_at'],
        tabColor: '#784308',
        protectMode: 'HEADER_ONLY'
      }
    ]
  },
  {
    propKey: 'DB_FINANCE_ID',
    fileName: 'DB_Finance_瑪家教會奉獻與財務庫',
    tabColorDefault: '#991515',
    sheets: [
      {
        name: 'Offering_Batches',
        headers: ['batch_id', 'offering_date', 'batch_title', 'total_amount', 'item_count', 'entered_by', 'reviewed_by', 'status', 'locked_at'],
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Offering_Items',
        headers: ['item_id', 'batch_id', 'member_id', 'donor_name', 'fund_code', 'amount', 'payment_method', 'ref_event_id', 'entry_type', 'ref_item_id', 'receipt_id', 'note'],
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Donor_Tax_Profiles',
        headers: ['member_id', 'tax_receipt_name', 'national_id', 'receipt_pref', 'delivery_pref'],
        protectMode: 'OWNER_ONLY_SHEET'
      },
      {
        name: 'Receipts_Log',
        headers: ['receipt_id', 'fiscal_year', 'member_id', 'receipt_type', 'total_amount', 'pdf_drive_file_id', 'issued_at', 'emailed_at', 'status', 'void_reason'],
        protectMode: 'OWNER_ONLY_SHEET'
      },
      {
        name: 'Committee_Budgets',
        headers: ['budget_id', 'fiscal_year', 'committee_id', 'allocated_amount', 'spent_amount', 'remaining_amount', 'updated_at'],
        tabColor: '#784308',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Accounting_Ledger',
        headers: ['ledger_id', 'tx_date', 'tx_type', 'account_code', 'committee_id', 'ref_event_id', 'asset_id', 'description', 'amount', 'voucher_drive_id', 'approved_by', 'status'],
        protectMode: 'HEADER_ONLY'
      }
    ]
  },
  {
    propKey: 'DB_OPERATIONS_ID',
    fileName: 'DB_Operations_瑪家教會事工運作與稽核庫',
    tabColorDefault: '#0D5C46',
    sheets: [
      {
        name: 'Venues',
        headers: ['venue_id', 'name', 'capacity', 'fixed_facilities', 'requires_approval', 'is_active'],
        tabColor: '#0D5C46',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Assets_Catalog',
        headers: ['asset_id', 'asset_code', 'category', 'name', 'tracking_mode', 'total_qty', 'usable_qty', 'custodian_committee_id', 'storage_location', 'allow_external_loan', 'condition_status', 'note'],
        tabColor: '#0D5C46',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Bookings',
        headers: ['booking_id', 'venue_id', 'applicant_member_id', 'committee_id', 'session_id', 'title', 'start_datetime', 'end_datetime', 'priority_level', 'status', 'gcal_event_id', 'approved_by', 'updated_at'],
        tabColor: '#0D5C46',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Asset_Loans',
        headers: ['loan_id', 'asset_id', 'qty_requested', 'applicant_member_id', 'committee_id', 'linked_booking_id', 'session_id', 'usage_scope', 'external_location', 'pickup_datetime', 'due_return_datetime', 'actual_checkout_at', 'checkout_by', 'actual_return_at', 'return_checked_by', 'return_condition', 'damage_note', 'linked_repair_task_id', 'status'],
        tabColor: '#0D5C46',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Weekly_Roster',
        headers: ['roster_id', 'service_date', 'service_slot', 'session_id', 'role_name', 'member_id', 'count_in_quota', 'status', 'reminded_at'],
        tabColor: '#1E425E',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Unavailable_Dates',
        headers: ['unavail_id', 'member_id', 'start_date', 'end_date', 'reason_note'],
        tabColor: '#1E425E',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Swap_Requests',
        headers: ['swap_id', 'roster_id', 'from_member_id', 'to_member_id', 'status', 'created_at', 'resolved_at'],
        tabColor: '#1E425E',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Committees',
        headers: ['committee_id', 'name', 'description', 'drive_folder_id', 'is_active'],
        tabColor: '#354570',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Committee_Members',
        headers: ['cm_id', 'term_year', 'committee_id', 'member_id', 'position', 'is_active'],
        tabColor: '#354570',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Meeting_Minutes',
        headers: ['minute_id', 'committee_id', 'meeting_date', 'attendee_ids', 'summary', 'doc_drive_url', 'recorded_by'],
        tabColor: '#354570',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Committee_Tasks',
        headers: ['task_id', 'committee_id', 'minute_id', 'title', 'owner_member_id', 'due_date', 'status', 'linked_booking_id'],
        tabColor: '#354570',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Special_Events',
        headers: ['event_id', 'category', 'title', 'family_id', 'lead_contact_id', 'status', 'wrapup_flags'],
        tabColor: '#784308',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Event_Sessions',
        headers: ['session_id', 'event_id', 'session_title', 'start_datetime', 'end_datetime', 'location_type', 'venue_id', 'external_address', 'map_url'],
        tabColor: '#784308',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Roster_Templates',
        headers: ['template_id', 'category', 'default_sessions', 'default_roles', 'default_assets'],
        tabColor: '#784308',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Workload_Weights',
        headers: ['weight_id', 'source_type', 'item_key', 'base_points', 'stress_multiplier', 'buffer_days'],
        tabColor: '#B45309',
        protectMode: 'HEADER_ONLY'
      },
      {
        name: 'Member_Capacity',
        headers: ['member_id', 'capacity_ratio', 'sabbatical_until', 'private_note', 'updated_by', 'updated_at'],
        tabColor: '#B45309',
        protectMode: 'OWNER_ONLY_SHEET'
      },
      {
        name: 'Workload_Summary',
        headers: ['member_id', 'member_name', 'service_tags', 'committee_pts', 'weekly_pts_30d', 'special_weighted_pts', 'total_score', 'effective_cap', 'load_pct', 'consecutive_weeks', 'traffic_light', 'last_computed_at'],
        tabColor: '#B45309',
        protectMode: 'OWNER_ONLY_SHEET'
      },
      {
        name: 'Audit_Log',
        headers: ['log_id', 'timestamp', 'actor_email', 'actor_role', 'db_zone', 'target_table', 'target_id', 'action_type', 'diff_summary'],
        tabColor: '#991515',
        protectMode: 'OWNER_ONLY_SHEET'
      }
    ]
  }
];

function initMajiaChurchSystem() {
  const props = PropertiesService.getScriptProperties();

  if (props.getProperty('DB_OPERATIONS_ID')) {
    Logger.log('偵測到系統已初始化！若確定要重新建置，請先手動執行 resetStoredIdsOnly() 後再重跑。');
    printSystemConfig();
    return;
  }

  const nowStr = Utilities.formatDate(new Date(), SYSTEM_CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm');
  const ownerEmail = Session.getEffectiveUser().getEmail();

  const rootFolder = DriveApp.createFolder(SYSTEM_CONFIG.ROOT_FOLDER_NAME);
  props.setProperty('ROOT_FOLDER_ID', rootFolder.getId());

  const folderIds = {};
  Object.keys(SYSTEM_CONFIG.SUBFOLDERS).forEach(function(key) {
    const sub = rootFolder.createFolder(SYSTEM_CONFIG.SUBFOLDERS[key]);
    folderIds[key] = sub.getId();
    props.setProperty(key, sub.getId());
  });

  const dbFolder = DriveApp.getFolderById(folderIds.DB_FOLDER_ID);
  let totalSheetCount = 0;

  DB_SCHEMAS.forEach(function(dbDef) {
    const ss = SpreadsheetApp.create(dbDef.fileName);
    ss.setSpreadsheetTimeZone(SYSTEM_CONFIG.TIMEZONE);
    ss.setSpreadsheetLocale(SYSTEM_CONFIG.LOCALE);

    DriveApp.getFileById(ss.getId()).moveTo(dbFolder);
    props.setProperty(dbDef.propKey, ss.getId());

    const defaultSheet = ss.getSheets()[0];

    dbDef.sheets.forEach(function(sheetDef) {
      const sheet = ss.insertSheet(sheetDef.name);
      setupSheetStructure_(sheet, sheetDef, dbDef.tabColorDefault);
      applySheetProtection_(sheet, sheetDef.protectMode);
      totalSheetCount++;
    });

    if (ss.getSheets().length > 1) {
      ss.deleteSheet(defaultSheet);
    }

    Logger.log('已建立 ' + dbDef.fileName + '（' + dbDef.sheets.length + ' 張分頁）ID: ' + ss.getId());
  });

  seedInitialDefaults_(props, ownerEmail, nowStr);

  Logger.log('========================================');
  Logger.log('瑪家教會系統初始化完成！共建立 4 份隔離資料庫、' + totalSheetCount + ' 張分頁。');
  printSystemConfig();
}

function setupSheetStructure_(sheet, sheetDef, defaultTabColor) {
  const headers = sheetDef.headers;
  const colCount = headers.length;

  sheet.setTabColor(sheetDef.tabColor || defaultTabColor);

  const headerRange = sheet.getRange(1, 1, 1, colCount);
  headerRange.setValues([headers]);
  headerRange
    .setBackground(SYSTEM_CONFIG.HEADER_BG)
    .setFontColor(SYSTEM_CONFIG.HEADER_FG)
    .setFontWeight('bold')
    .setFontFamily('Noto Sans TC')
    .setFontSize(10)
    .setVerticalAlignment('middle');

  sheet.setRowHeight(1, 32);
  sheet.setFrozenRows(1);

  const maxCols = sheet.getMaxColumns();
  if (maxCols > colCount) {
    sheet.deleteColumns(colCount + 1, maxCols - colCount);
  }

  const dataRowCount = sheet.getMaxRows() - 1;
  headers.forEach(function(colName, idx) {
    const colIndex = idx + 1;
    const dataRange = sheet.getRange(2, colIndex, dataRowCount, 1);

    const isTextCol = SYSTEM_CONFIG.TEXT_COLUMN_PATTERNS.some(function(re) {
      return re.test(colName);
    });
    const isNumCol = SYSTEM_CONFIG.NUMERIC_COLUMN_PATTERNS.some(function(re) {
      return re.test(colName);
    });

    if (isTextCol) {
      dataRange.setNumberFormat('@');
    } else if (isNumCol) {
      dataRange.setNumberFormat('#,##0');
    }

    const width = colName.length > 16 ? 170 : (colName.indexOf('note') !== -1 || colName.indexOf('content') !== -1 || colName.indexOf('summary') !== -1 ? 240 : 135);
    sheet.setColumnWidth(colIndex, width);
  });
}

function applySheetProtection_(sheet, mode) {
  const me = Session.getEffectiveUser();
  let protection;

  if (mode === 'OWNER_ONLY_SHEET') {
    protection = sheet.protect().setDescription('系統保護：僅允許教會系統公用帳號透過 GAS 寫入');
  } else {
    protection = sheet.getRange(1, 1, 1, sheet.getLastColumn())
      .protect()
      .setDescription('系統保護：鎖定英文欄位標題列，請勿修改或重排');
  }

  protection.addEditor(me);
  protection.removeEditors(protection.getEditors());
  if (protection.canDomainEdit()) {
    protection.setDomainEdit(false);
  }
}

function seedInitialDefaults_(props, ownerEmail, nowStr) {
  const memberSS = SpreadsheetApp.openById(props.getProperty('DB_MEMBER_ID'));
  const opsSS = SpreadsheetApp.openById(props.getProperty('DB_OPERATIONS_ID'));

  memberSS.getSheetByName('User_Auth').appendRow([
    ownerEmail, 'MEM-0001', 'ADMIN', 'ALL', nowStr, true
  ]);

  const committees = [
    ['CMT-01', '禮拜委員會', '主日禮拜、聖禮典、特別節期與詩班事奉', '', true],
    ['CMT-02', '教育委員會', '主日學、門徒裝備、小組教材與講座', '', true],
    ['CMT-03', '關懷宣教委員會', '會友探訪、婚喪關懷、社區宣教與慈惠', '', true],
    ['CMT-04', '總務委員會', '場地管理、教會財物保管、建築修繕與安全', '', true],
    ['CMT-05', '財務委員會', '奉獻點收、雙人覆核、預算編列與報稅收據', '', true],
    ['CMT-06', '影音資訊委員會', '音控、投影、直播錄影與系統設備維護', '', true],
    ['CMT-07', '青年團契委員會', '青少年與社青團契聚會及營會', '', true]
  ];
  appendRows_(opsSS.getSheetByName('Committees'), committees);

  const venues = [
    ['VEN-01', '主堂', 180, '冷氣、固定主音響系統、投影大銀幕、鋼琴', true, true],
    ['VEN-02', '副堂', 60, '冷氣、白板、固定壁掛螢幕', true, true],
    ['VEN-03', '教育館教室 A', 25, '冷氣、白板', false, true],
    ['VEN-04', '交誼廳與廚房', 40, '冷氣、大型冰箱、固定流理台', true, true]
  ];
  appendRows_(opsSS.getSheetByName('Venues'), venues);

  const assets = [
    ['AST-AV-001', 'MJ-AV-001', '影音視聽', '行動充電式音箱 A 組（含雙無線麥）', 'SERIALIZED', 1, 1, 'CMT-06', '音控室下櫃', true, 'GOOD', '外借請確認充飽電並附上充電線'],
    ['AST-AV-002', 'MJ-AV-002', '影音視聽', '可攜式投影機與腳架布幕', 'SERIALIZED', 1, 1, 'CMT-06', '音控室下櫃', true, 'GOOD', '含 HDMI 轉接頭組'],
    ['AST-FN-001', 'MJ-FN-001', '桌椅帳篷', '白色折疊椅', 'QUANTITY', 80, 80, 'CMT-04', '副堂儲藏室 A 區', true, 'GOOD', '歸還請擦拭乾淨並堆疊整齊'],
    ['AST-FN-002', 'MJ-FN-002', '桌椅帳篷', '長型折疊桌（6尺）', 'QUANTITY', 12, 12, 'CMT-04', '副堂儲藏室 A 區', true, 'GOOD', ''],
    ['AST-FN-003', 'MJ-FN-003', '桌椅帳篷', '3×3 公尺快速帳篷', 'QUANTITY', 4, 4, 'CMT-04', '一樓車庫側架', true, 'GOOD', '雨天使用後須晾乾再收袋'],
    ['AST-KT-001', 'MJ-KT-001', '廚房餐飲', '不鏽鋼大型保溫茶桶（20L）', 'QUANTITY', 3, 3, 'CMT-04', '廚房層架', true, 'GOOD', '歸還請徹底清洗瀝乾']
  ];
  appendRows_(opsSS.getSheetByName('Assets_Catalog'), assets);

  const templates = [
    ['TPL-FUNERAL', 'FUNERAL', '入殮禮拜,家庭慰問禮拜(第1晚),家庭慰問禮拜(第2晚),家庭慰問禮拜(第3晚),告別追思禮拜', '主禮,司儀,慰詩詩班,司琴,簽名招待,交通引導,茶水備餐', 'AST-AV-001:1,AST-FN-001:20,AST-FN-002:2,AST-KT-001:1'],
    ['TPL-WEDDING', 'WEDDING', '婚禮彩排,結婚感恩禮拜', '證婚主禮,司儀,司琴,婚禮詩班,音控,投影,收禮招待,花藝場佈', 'AST-FN-002:4'],
    ['TPL-THANKS', 'THANKSGIVING', '家庭感恩禮拜（入厝／彌月／祝壽）', '主禮,領詩敬拜,簡易伴奏,關懷同工', 'AST-AV-001:1'],
    ['TPL-CONF', 'CONFERENCE', '特別培靈會／聯合聚會', '司會,敬拜主領,司琴,音控,投影,招待,愛餐整理', 'AST-AV-002:1,AST-KT-001:2']
  ];
  appendRows_(opsSS.getSheetByName('Roster_Templates'), templates);

  const weights = [
    ['WGT-01', 'CHURCH_TITLE', '長老', 2, 1.0, 0],
    ['WGT-02', 'CHURCH_TITLE', '執事', 2, 1.0, 0],
    ['WGT-03', 'COMMITTEE', 'CHAIR', 5, 1.0, 0],
    ['WGT-04', 'COMMITTEE', 'VICE', 4, 1.0, 0],
    ['WGT-05', 'COMMITTEE', 'MEMBER', 3, 1.0, 0],
    ['WGT-06', 'ROSTER_ROLE', '司會', 3, 1.0, 0],
    ['WGT-07', 'ROSTER_ROLE', '司琴', 3, 1.0, 0],
    ['WGT-08', 'ROSTER_ROLE', '敬拜主領', 3, 1.0, 0],
    ['WGT-09', 'ROSTER_ROLE', '音控', 2, 1.0, 0],
    ['WGT-10', 'ROSTER_ROLE', '投影', 2, 1.0, 0],
    ['WGT-11', 'ROSTER_ROLE', '主日學教員', 2, 1.0, 0],
    ['WGT-12', 'ROSTER_ROLE', '招待', 1, 1.0, 0],
    ['WGT-13', 'ROSTER_ROLE', '司獻', 1, 1.0, 0],
    ['WGT-14', 'ROSTER_ROLE', '愛餐整理', 1, 1.0, 0],
    ['WGT-15', 'SPECIAL_EVENT', 'FUNERAL', 2, 1.5, 30],
    ['WGT-16', 'SPECIAL_EVENT', 'WEDDING', 2, 1.2, 14],
    ['WGT-17', 'SPECIAL_EVENT', 'THANKSGIVING', 1, 1.0, 0]
  ];
  appendRows_(opsSS.getSheetByName('Workload_Weights'), weights);

  opsSS.getSheetByName('Audit_Log').appendRow([
    'AUD-INIT-000001', nowStr, ownerEmail, 'ADMIN', 'ALL_ZONES',
    'SYSTEM', 'INIT_4DB_31SHEETS', 'CREATE',
    '完成四檔實體隔離試算表（共 31 張分頁）與預設參數初始化'
  ]);
}

function appendRows_(sheet, rows) {
  if (!rows || rows.length === 0) return;
  sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
}

function printSystemConfig() {
  const props = PropertiesService.getScriptProperties().getProperties();
  const keys = [
    'ROOT_FOLDER_ID', 'DB_FOLDER_ID', 'RECEIPTS_FOLDER_ID',
    'ATTACHMENTS_FOLDER_ID', 'BACKUP_FOLDER_ID',
    'DB_MEMBER_ID', 'DB_PASTORAL_ID', 'DB_FINANCE_ID', 'DB_OPERATIONS_ID'
  ];

  Logger.log('--- 瑪家教會系統設定清單 ---');
  keys.forEach(function(k) {
    const id = props[k] || '(尚未建立)';
    const url = k.indexOf('DB_') === 0 && k !== 'DB_FOLDER_ID' && props[k]
      ? 'https://docs.google.com/spreadsheets/d/' + id
      : (props[k] ? 'https://drive.google.com/drive/folders/' + id : '');
    Logger.log(k + ' = ' + id + (url ? ' | ' + url : ''));
  });
}

function resetStoredIdsOnly() {
  PropertiesService.getScriptProperties().deleteAllProperties();
  Logger.log('已清除 ScriptProperties 紀錄，可重新執行 initMajiaChurchSystem()。');
}
