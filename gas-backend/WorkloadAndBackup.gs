/**
 * 瑪家教會教務管理系統 - 長執負擔快取引擎、每日提醒與每週自動備份
 * 首次設定：手動執行一次 installSystemTriggers() 即可自動掛載三組定時排程
 */

function installSystemTriggers() {
  ScriptApp.getProjectTriggers().forEach(function(t) {
    ScriptApp.deleteTrigger(t);
  });

  ScriptApp.newTrigger('runNightlyWorkloadSync')
    .timeBased().everyDays(1).atHour(3).create();

  ScriptApp.newTrigger('runDailyMorningTasks')
    .timeBased().everyDays(1).atHour(9).create();

  ScriptApp.newTrigger('runWeeklyBackup')
    .timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(3).nearMinute(30).create();

  Logger.log('已完成註冊 3 組自動化排程！');
}

function runNightlyWorkloadSync() {
  const count = recomputeWorkloadForMembers_(null).length;
  writeAuditLog_(
    { email: 'SYSTEM_SCHEDULER', primaryRole: 'SYSTEM' },
    'DB_Operations', 'Workload_Summary', 'ALL', 'UPDATE',
    '夜間全量重算負擔快取，共更新 ' + count + ' 位同工'
  );
}

function recomputeWorkloadForMembers_(targetMemberIds) {
  const memberDb = openDb_('DB_MEMBER_ID');
  const opsDb = openDb_('DB_OPERATIONS_ID');

  const today = todayIso_();
  const rollingStart = addDaysIso_(new Date(), -30);
  const currentYear = today.slice(0, 4);
  const standardCap = Number(PropertiesService.getScriptProperties().getProperty('WORKLOAD_STANDARD_CAP')) || API_CONST.STANDARD_MONTHLY_CAP;

  const allMembers = sheetToObjects_(memberDb.getSheetByName('Members')).filter(function(m) {
    return ['轉出', '安息'].indexOf(m.church_status) === -1;
  });
  const targetMembers = Array.isArray(targetMemberIds)
    ? allMembers.filter(function(m) { return targetMemberIds.indexOf(m.member_id) !== -1; })
    : allMembers;

  if (targetMembers.length === 0) return [];

  const weights = sheetToObjects_(opsDb.getSheetByName('Workload_Weights'));
  const weightMap = {};
  weights.forEach(function(w) {
    weightMap[w.source_type + ':' + w.item_key] = {
      pts: Number(w.base_points) || 0,
      mult: Number(w.stress_multiplier) || 1.0,
      bufferDays: Number(w.buffer_days) || 0
    };
  });

  const cmRows = sheetToObjects_(opsDb.getSheetByName('Committee_Members')).filter(function(c) {
    return toBool_(c.is_active) && String(c.term_year) === currentYear;
  });
  const rosterRows = sheetToObjects_(opsDb.getSheetByName('Weekly_Roster'));
  const sessionMap = {};
  sheetToObjects_(opsDb.getSheetByName('Event_Sessions')).forEach(function(s) { sessionMap[s.session_id] = s; });
  const eventMap = {};
  sheetToObjects_(opsDb.getSheetByName('Special_Events')).forEach(function(ev) { eventMap[ev.event_id] = ev; });

  const capacityMap = {};
  sheetToObjects_(opsDb.getSheetByName('Member_Capacity')).forEach(function(c) { capacityMap[c.member_id] = c; });

  const nowStr = nowIso_();
  const computedList = targetMembers.map(function(m) {
    const mid = m.member_id;

    let committeePts = 0;
    const titleW = weightMap['CHURCH_TITLE:' + m.church_title];
    if (titleW) committeePts += titleW.pts;

    cmRows.forEach(function(c) {
      if (c.member_id === mid) {
        const cw = weightMap['COMMITTEE:' + c.position];
        committeePts += cw ? cw.pts : 3;
      }
    });

    let weeklyPts = 0;
    let specialWeightedPts = 0;
    const serviceWeeksSet = {};

    rosterRows.forEach(function(r) {
      if (r.member_id !== mid || !r.service_date) return;

      if (r.session_id && sessionMap[r.session_id]) {
        const ev = eventMap[sessionMap[r.session_id].event_id];
        const cat = ev ? ev.category : 'THANKSGIVING';
        const sw = weightMap['SPECIAL_EVENT:' + cat] || { pts: 1, mult: 1.0, bufferDays: 0 };
        const windowDays = Math.max(30, sw.bufferDays);
        const cutoff = addDaysIso_(new Date(), -windowDays);
        if (r.service_date >= cutoff && r.service_date <= addDaysIso_(new Date(), 7)) {
          specialWeightedPts += sw.pts * sw.mult;
        }
      } else {
        if (r.service_date >= rollingStart && r.service_date <= addDaysIso_(new Date(), 7)) {
          const rw = weightMap['ROSTER_ROLE:' + r.role_name] || { pts: 1 };
          weeklyPts += rw.pts;
        }
        serviceWeeksSet[getWeekKey_(r.service_date)] = true;
      }
    });

    const consecutiveWeeks = calcConsecutiveWeeks_(serviceWeeksSet, today);
    const totalScore = Math.round((committeePts + weeklyPts + specialWeightedPts) * 10) / 10;

    const cap = capacityMap[mid] || {};
    const ratio = Number(cap.capacity_ratio) || 1.0;
    const effectiveCap = Math.round(standardCap * ratio * 10) / 10;
    const loadPct = effectiveCap > 0 ? Math.round((totalScore / effectiveCap) * 100) : 0;
    const isSabbath = cap.sabbatical_until && String(cap.sabbatical_until) >= today;

    let light = 'GREEN';
    if (isSabbath) {
      light = 'SABBATH';
    } else if (loadPct >= 95 || consecutiveWeeks >= 3) {
      light = 'RED';
    } else if (loadPct >= 70) {
      light = 'YELLOW';
    }

    return {
      member_id: mid,
      member_name: m.full_name,
      service_tags: m.service_tags || '',
      committee_pts: committeePts,
      weekly_pts_30d: weeklyPts,
      special_weighted_pts: Math.round(specialWeightedPts * 10) / 10,
      total_score: totalScore,
      effective_cap: effectiveCap,
      load_pct: loadPct,
      consecutive_weeks: consecutiveWeeks,
      traffic_light: light,
      last_computed_at: nowStr
    };
  });

  const summarySheet = opsDb.getSheetByName('Workload_Summary');
  if (Array.isArray(targetMemberIds)) {
    computedList.forEach(function(item) {
      const updated = updateRowByKey_(summarySheet, 'member_id', item.member_id, item);
      if (!updated) appendObject_(summarySheet, item);
    });
  } else {
    const headers = summarySheet.getRange(1, 1, 1, summarySheet.getLastColumn()).getValues()[0];
    if (summarySheet.getLastRow() > 1) {
      summarySheet.getRange(2, 1, summarySheet.getLastRow() - 1, headers.length).clearContent();
    }
    const matrix = computedList.map(function(item) {
      return headers.map(function(h) { return item.hasOwnProperty(h) ? item[h] : ''; });
    });
    if (matrix.length > 0) {
      summarySheet.getRange(2, 1, matrix.length, headers.length).setValues(matrix);
    }
  }

  return computedList;
}

function getWeekKey_(dateStr) {
  const d = new Date(dateStr + 'T00:00:00+08:00');
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  return Utilities.formatDate(d, API_CONST.TZ, 'yyyy-MM-dd');
}

function calcConsecutiveWeeks_(weekSet, todayStr) {
  let streak = 0;
  let cursor = new Date(todayStr + 'T00:00:00+08:00');
  for (let i = 0; i < 8; i++) {
    const key = getWeekKey_(Utilities.formatDate(cursor, API_CONST.TZ, 'yyyy-MM-dd'));
    if (weekSet[key]) {
      streak++;
      cursor = new Date(cursor.getTime() - 7 * 86400000);
    } else if (i === 0) {
      cursor = new Date(cursor.getTime() - 7 * 86400000);
    } else {
      break;
    }
  }
  return streak;
}

function runDailyMorningTasks() {
  checkAssetDueAndOverdue_();
  const now = new Date();
  if (now.getDay() === 4) {
    sendThursdayRosterReminders_();
  }
}

function checkAssetDueAndOverdue_() {
  const ops = openDb_('DB_OPERATIONS_ID');
  const loanSheet = ops.getSheetByName('Asset_Loans');
  const assetsMap = {};
  sheetToObjects_(ops.getSheetByName('Assets_Catalog')).forEach(function(a) { assetsMap[a.asset_id] = a; });

  const nowStr = nowIso_();
  const todayStr = todayIso_();
  const loans = sheetToObjects_(loanSheet);

  loans.forEach(function(l) {
    if (l.status !== 'CHECKED_OUT' && l.status !== 'OVERDUE') return;
    const asset = assetsMap[l.asset_id] || { name: l.asset_id, storage_location: '教會儲藏室' };
    const borrower = getMemberById_(l.applicant_member_id);

    if (l.due_return_datetime < nowStr) {
      if (l.status !== 'OVERDUE') {
        updateRowByKey_(loanSheet, 'loan_id', l.loan_id, { status: 'OVERDUE' });
      }
      if (borrower && borrower.email) {
        MailApp.sendEmail(
          borrower.email,
          '【瑪家教會財物逾期歸還提醒】' + asset.name,
          borrower.full_name + ' 平安：\n\n您借用的「' + asset.name + '」（數量：' + l.qty_requested +
          '，單號：' + l.loan_id + '）原定歸還時間為 ' + l.due_return_datetime +
          '，目前尚未完成點檢歸還。\n請儘速歸還至【' + asset.storage_location + '】並通知教會幹事或總務同工點收，謝謝您的配合！'
        );
      }
    } else if (String(l.due_return_datetime).slice(0, 10) === todayStr && borrower && borrower.email) {
      MailApp.sendEmail(
        borrower.email,
        '【瑪家教會財物今日歸還提醒】' + asset.name,
        borrower.full_name + ' 平安：\n\n提醒您今日（' + l.due_return_datetime + ' 前）需歸還借用財物「' +
        asset.name + '」（數量：' + l.qty_requested + '），歸還位置：【' + asset.storage_location + '】。謝謝您！'
      );
    }
  });
}

function sendThursdayRosterReminders_() {
  const ops = openDb_('DB_OPERATIONS_ID');
  const rosterSheet = ops.getSheetByName('Weekly_Roster');
  const targetSunday = addDaysIso_(new Date(), 3);
  const rows = sheetToObjects_(rosterSheet).filter(function(r) {
    return r.service_date === targetSunday && r.member_id && !r.reminded_at && r.status === 'SCHEDULED';
  });

  const nowStr = nowIso_();
  rows.forEach(function(r) {
    const m = getMemberById_(r.member_id);
    if (!m || !m.email) return;

    MailApp.sendEmail(
      m.email,
      '【瑪家教會主日事奉提醒】' + targetSunday + ' ' + r.role_name,
      m.full_name + ' 弟兄／姊妹平安：\n\n提醒您本週主日（' + targetSunday + '）於「' +
      r.service_slot + '」安排擔任【' + r.role_name + '】服事。\n若臨時不克前往，請儘早透過瑪家教會系統發起調班或聯繫事工負責人。\n\n願主賜福您忠心的擺上！'
    );
    updateRowByKey_(rosterSheet, 'roster_id', r.roster_id, { reminded_at: nowStr });
  });
}

function runWeeklyBackup() {
  const props = PropertiesService.getScriptProperties();
  const backupRootId = props.getProperty('BACKUP_FOLDER_ID');
  if (!backupRootId) throw new Error('BACKUP_FOLDER_NOT_FOUND');

  const backupRoot = DriveApp.getFolderById(backupRootId);
  const stamp = todayIso_();
  const snapFolder = backupRoot.createFolder('Backup_' + stamp);

  const dbKeys = ['DB_MEMBER_ID', 'DB_PASTORAL_ID', 'DB_FINANCE_ID', 'DB_OPERATIONS_ID'];
  let copiedCount = 0;

  dbKeys.forEach(function(key) {
    const fileId = props.getProperty(key);
    if (!fileId) return;
    const src = DriveApp.getFileById(fileId);
    src.makeCopy(src.getName() + '_' + stamp, snapFolder);
    copiedCount++;
  });

  const folders = [];
  const iter = backupRoot.getFolders();
  while (iter.hasNext()) {
    const f = iter.next();
    if (f.getName().indexOf('Backup_') === 0) folders.push(f);
  }
  folders.sort(function(a, b) { return b.getName().localeCompare(a.getName()); });
  for (let i = 8; i < folders.length; i++) {
    folders[i].setTrashed(true);
  }

  writeAuditLog_(
    { email: 'SYSTEM_SCHEDULER', primaryRole: 'SYSTEM' },
    'ALL_ZONES', 'BACKUP', snapFolder.getId(), 'BACKUP',
    '完成每週四庫隔離快照備份（共 ' + copiedCount + ' 份檔案），保留近 8 週紀錄'
  );
}
