/**
 * 瑪家教會教務管理系統 - 核心 API 閘道、RBAC 與場地／財物防超借引擎
 * 已整合全系統 7 大模組共 28 條 API 路由，需與其餘 5 支 .gs 檔案置於同一 GAS 專案
 */

const API_CONST = {
  TZ: 'Asia/Taipei',
  LOCK_TIMEOUT_MS: 10000,
  STANDARD_MONTHLY_CAP: 16
};

function doGet() {
  return jsonResponse_({
    ok: true,
    service: 'Majia Church Admin API',
    version: '1.0.0',
    timestamp: nowIso_()
  });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: 'EMPTY_BODY' });
    }

    const req = JSON.parse(e.postData.contents);
    const action = String(req.action || '');
    const payload = req.payload || {};

    const actor = verifyAuth_(req.idToken);

    let data;
    switch (action) {
      // --- 1. 啟動、場地與財物借用 ---
      case 'getBootstrap':
        data = handleGetBootstrap_(actor);
        break;
      case 'checkVenueAvailability':
        data = handleCheckVenueAvailability_(payload);
        break;
      case 'getAssetAvailability':
        data = handleGetAssetAvailability_(payload);
        break;
      case 'createBookingWithAssets':
        data = withScriptLock_(function() { return handleCreateBookingWithAssets_(actor, payload); });
        break;
      case 'reviewBooking':
        requireRole_(actor, ['ADMIN', 'PASTOR']);
        data = withScriptLock_(function() { return handleReviewBooking_(actor, payload); });
        break;
      case 'createAssetLoan':
        data = withScriptLock_(function() { return handleCreateAssetLoan_(actor, payload); });
        break;
      case 'updateAssetLoanStage':
        requireRole_(actor, ['ADMIN', 'COMMITTEE_CHAIR']);
        data = withScriptLock_(function() { return handleUpdateAssetLoanStage_(actor, payload); });
        break;

      // --- 2. 每週事奉排班、調班與負擔評估 ---
      case 'getWorkloadCandidates':
        requireRole_(actor, ['ADMIN', 'PASTOR', 'ROSTER_LEAD', 'COMMITTEE_CHAIR']);
        data = handleGetWorkloadCandidates_(payload);
        break;
      case 'assignRoster':
        requireRole_(actor, ['ADMIN', 'PASTOR', 'ROSTER_LEAD', 'COMMITTEE_CHAIR']);
        data = withScriptLock_(function() { return handleAssignRoster_(actor, payload); });
        break;
      case 'addUnavailableDate':
        data = withScriptLock_(function() { return handleAddUnavailableDate_(actor, payload); });
        break;
      case 'createSwapRequest':
        data = withScriptLock_(function() { return handleCreateSwapRequest_(actor, payload); });
        break;
      case 'respondSwap':
        data = withScriptLock_(function() { return handleRespondSwap_(actor, payload); });
        break;
      case 'updateMyCapacity':
        data = withScriptLock_(function() { return handleUpdateMyCapacity_(actor, payload); });
        break;

      // --- 3. 會友與牧養機密模組（MemberPastoral.gs）---
      case 'getDirectory':
        data = handleGetDirectory_(actor, payload);
        break;
      case 'saveFamily':
        data = withScriptLock_(function() { return handleSaveFamily_(actor, payload); });
        break;
      case 'saveMember':
        data = withScriptLock_(function() { return handleSaveMember_(actor, payload); });
        break;
      case 'upsertUserAuth':
        data = withScriptLock_(function() { return handleUpsertUserAuth_(actor, payload); });
        break;
      case 'recordAttendance':
        data = withScriptLock_(function() { return handleRecordAttendance_(actor, payload); });
        break;
      case 'getPastoralNotes':
        data = handleGetPastoralNotes_(actor, payload);
        break;
      case 'savePastoralNote':
        data = withScriptLock_(function() { return handleSavePastoralNote_(actor, payload); });
        break;
      case 'getPrayerRequests':
        data = handleGetPrayerRequests_(actor);
        break;
      case 'submitPrayerRequest':
        data = withScriptLock_(function() { return handleSubmitPrayerRequest_(actor, payload); });
        break;

      // --- 4. 奉獻與財務會計模組（Finance.gs）---
      case 'createOfferingBatch':
        data = withScriptLock_(function() { return handleCreateOfferingBatch_(actor, payload); });
        break;
      case 'reviewAndLockBatch':
        data = withScriptLock_(function() { return handleReviewAndLockBatch_(actor, payload); });
        break;
      case 'reverseOfferingItem':
        data = withScriptLock_(function() { return handleReverseOfferingItem_(actor, payload); });
        break;
      case 'getMyOfferings':
        data = handleGetMyOfferings_(actor, payload);
        break;
      case 'saveDonorTaxProfile':
        data = withScriptLock_(function() { return handleSaveDonorTaxProfile_(actor, payload); });
        break;
      case 'issueOfferingReceipt':
        data = withScriptLock_(function() { return handleIssueOfferingReceipt_(actor, payload); });
        break;
      case 'exportTaxCsv':
        data = handleExportTaxCsv_(actor, payload);
        break;
      case 'recordExpense':
        data = withScriptLock_(function() { return handleRecordExpense_(actor, payload); });
        break;
      case 'getCommitteeBudgets':
        data = handleGetCommitteeBudgets_(actor, payload);
        break;
      case 'getMonthlyFinanceSummary':
        data = handleGetMonthlyFinanceSummary_(actor, payload);
        break;

      // --- 5. 各委員會工作與婚喪喜慶專案引擎（CommitteeEvents.gs）---
      case 'getCommitteeWorkspace':
        data = handleGetCommitteeWorkspace_(actor, payload);
        break;
      case 'setCommitteeMember':
        data = withScriptLock_(function() { return handleSetCommitteeMember_(actor, payload); });
        break;
      case 'saveMeetingMinute':
        data = withScriptLock_(function() { return handleSaveMeetingMinute_(actor, payload); });
        break;
      case 'saveCommitteeTask':
        data = withScriptLock_(function() { return handleSaveCommitteeTask_(actor, payload); });
        break;
      case 'getSpecialEventsData':
        data = handleGetSpecialEventsData_();
        break;
      case 'createSpecialEvent':
        data = withScriptLock_(function() { return handleCreateSpecialEvent_(actor, payload); });
        break;
      case 'generateEventAnnouncement':
        data = handleGenerateEventAnnouncement_(payload);
        break;
      case 'closeSpecialEvent':
        data = withScriptLock_(function() { return handleCloseSpecialEvent_(actor, payload); });
        break;

      default:
        throw new Error('UNKNOWN_ACTION: ' + action);
    }

    return jsonResponse_({ ok: true, data: data, actor: sanitizeActor_(actor) });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}

/* ============================================================================
 * 1. 身分驗證與 RBAC 權限閘道
 * ============================================================================ */

function verifyAuth_(idToken) {
  if (!idToken) throw new Error('AUTH_REQUIRED: 缺少登入憑證');

  const props = PropertiesService.getScriptProperties();
  const expectedAud = props.getProperty('GOOGLE_CLIENT_ID');

  const res = UrlFetchApp.fetch(
    'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken),
    { muteHttpExceptions: true }
  );
  if (res.getResponseCode() !== 200) {
    throw new Error('AUTH_INVALID_TOKEN: 登入憑證已過期或無效，請重新登入');
  }

  const tokenInfo = JSON.parse(res.getContentText());
  if (tokenInfo.email_verified !== 'true' && tokenInfo.email_verified !== true) {
    throw new Error('AUTH_UNVERIFIED_EMAIL');
  }
  if (expectedAud && tokenInfo.aud !== expectedAud) {
    throw new Error('AUTH_AUD_MISMATCH');
  }

  const email = String(tokenInfo.email || '').toLowerCase().trim();
  const authSheet = openDb_('DB_MEMBER_ID').getSheetByName('User_Auth');
  const authRow = findRowObj_(authSheet, 'auth_email', email, true);

  if (!authRow || !toBool_(authRow.is_active)) {
    throw new Error('AUTH_NOT_REGISTERED: 此帳號尚未開通瑪家教會系統權限，請洽教會幹事');
  }

  const roles = String(authRow.roles || 'MEMBER')
    .split(',')
    .map(function(r) { return r.trim().toUpperCase(); })
    .filter(Boolean);

  return {
    email: email,
    memberId: authRow.member_id,
    roles: roles,
    primaryRole: roles[0] || 'MEMBER',
    scopeIds: String(authRow.scope_ids || '').split(',').map(function(s) { return s.trim(); }).filter(Boolean)
  };
}

function requireRole_(actor, allowedRoles) {
  const ok = actor.roles.some(function(r) { return allowedRoles.indexOf(r) !== -1; });
  if (!ok) {
    throw new Error('FORBIDDEN: 您的角色無權執行此操作');
  }
}

function sanitizeActor_(actor) {
  return { email: actor.email, memberId: actor.memberId, roles: actor.roles };
}

/* ============================================================================
 * 2. 場地預約、衝突檢查與緊急覆寫
 * ============================================================================ */

function handleGetBootstrap_(actor) {
  const ops = openDb_('DB_OPERATIONS_ID');
  const isStaff = actor.roles.some(function(r) {
    return ['ADMIN', 'PASTOR', 'ROSTER_LEAD', 'COMMITTEE_CHAIR'].indexOf(r) !== -1;
  });

  const venues = sheetToObjects_(ops.getSheetByName('Venues')).filter(function(v) { return toBool_(v.is_active); });
  const assets = sheetToObjects_(ops.getSheetByName('Assets_Catalog'));
  const bookings = sheetToObjects_(ops.getSheetByName('Bookings')).filter(function(b) {
    return b.status !== 'CANCELLED' && b.status !== 'REJECTED';
  });
  const loans = sheetToObjects_(ops.getSheetByName('Asset_Loans')).filter(function(l) {
    return ['CANCELLED', 'REJECTED'].indexOf(l.status) === -1;
  });
  const roster = sheetToObjects_(ops.getSheetByName('Weekly_Roster'));
  const swaps = sheetToObjects_(ops.getSheetByName('Swap_Requests')).filter(function(s) {
    return s.status === 'PENDING_ACCEPT' && (s.to_member_id === actor.memberId || s.from_member_id === actor.memberId || isStaff);
  });

  const allWorkload = sheetToObjects_(ops.getSheetByName('Workload_Summary'));
  const workload = isStaff
    ? allWorkload
    : allWorkload.filter(function(w) { return w.member_id === actor.memberId; });

  return {
    venues: venues,
    assets: assets,
    bookings: bookings,
    assetLoans: loans,
    roster: roster,
    pendingSwaps: swaps,
    workload: workload
  };
}

function handleCheckVenueAvailability_(payload) {
  const ops = openDb_('DB_OPERATIONS_ID');
  const conflicts = findVenueConflicts_(
    ops.getSheetByName('Bookings'),
    payload.venue_id,
    payload.start_datetime,
    payload.end_datetime
  );
  return { available: conflicts.length === 0, conflicts: conflicts };
}

function handleCreateBookingWithAssets_(actor, payload) {
  validateDateRange_(payload.start_datetime, payload.end_datetime);
  const ops = openDb_('DB_OPERATIONS_ID');
  const bookingSheet = ops.getSheetByName('Bookings');
  const priority = payload.priority_level === 'URGENT_OVERRIDE' ? 'URGENT_OVERRIDE' : 'NORMAL';

  if (priority === 'URGENT_OVERRIDE') {
    requireRole_(actor, ['ADMIN', 'PASTOR']);
  }

  const conflicts = findVenueConflicts_(bookingSheet, payload.venue_id, payload.start_datetime, payload.end_datetime);
  const displacedBookings = [];

  if (conflicts.length > 0) {
    if (priority !== 'URGENT_OVERRIDE') {
      throw new Error('VENUE_CONFLICT: 該時段已有預約（' + conflicts[0].title + ' ' + conflicts[0].start_datetime + '）');
    }
    conflicts.forEach(function(c) {
      updateRowByKey_(bookingSheet, 'booking_id', c.booking_id, {
        status: 'CONFLICT_HOLD',
        updated_at: nowIso_()
      });
      displacedBookings.push({
        booking_id: c.booking_id,
        title: c.title,
        applicant_member_id: c.applicant_member_id,
        start_datetime: c.start_datetime
      });
    });
  }

  const requestedAssets = Array.isArray(payload.assets) ? payload.assets : [];
  if (requestedAssets.length > 0) {
    verifyAssetBatchAvailability_(ops, requestedAssets, payload.start_datetime, payload.end_datetime, 'IN_CHURCH');
  }

  const bookingId = generateId_('BKG');
  const initStatus = priority === 'URGENT_OVERRIDE' ? 'APPROVED' : 'PENDING';
  const newBooking = {
    booking_id: bookingId,
    venue_id: payload.venue_id,
    applicant_member_id: payload.applicant_member_id || actor.memberId,
    committee_id: payload.committee_id || '',
    session_id: payload.session_id || '',
    title: String(payload.title || '').trim(),
    start_datetime: payload.start_datetime,
    end_datetime: payload.end_datetime,
    priority_level: priority,
    status: initStatus,
    gcal_event_id: '',
    approved_by: initStatus === 'APPROVED' ? actor.memberId : '',
    updated_at: nowIso_()
  };
  appendObject_(bookingSheet, newBooking);

  const createdLoanIds = [];
  const loanSheet = ops.getSheetByName('Asset_Loans');
  requestedAssets.forEach(function(item) {
    const loanId = generateId_('LON');
    appendObject_(loanSheet, {
      loan_id: loanId,
      asset_id: item.asset_id,
      qty_requested: Number(item.qty),
      applicant_member_id: newBooking.applicant_member_id,
      committee_id: newBooking.committee_id,
      linked_booking_id: bookingId,
      session_id: newBooking.session_id,
      usage_scope: 'IN_CHURCH',
      external_location: '',
      pickup_datetime: payload.start_datetime,
      due_return_datetime: payload.end_datetime,
      actual_checkout_at: '',
      checkout_by: '',
      actual_return_at: '',
      return_checked_by: '',
      return_condition: '',
      damage_note: '',
      linked_repair_task_id: '',
      status: initStatus
    });
    createdLoanIds.push(loanId);
  });

  if (initStatus === 'APPROVED') {
    const gcalId = syncBookingToCalendar_(newBooking);
    if (gcalId) updateRowByKey_(bookingSheet, 'booking_id', bookingId, { gcal_event_id: gcalId });
  }

  writeAuditLog_(
    actor, 'DB_Operations', 'Bookings', bookingId,
    priority === 'URGENT_OVERRIDE' ? 'URGENT_OVERRIDE' : 'CREATE',
    '場地=' + payload.venue_id + ', 附借財物筆數=' + createdLoanIds.length +
      (displacedBookings.length ? ', 受影響原預約數=' + displacedBookings.length : '')
  );

  return {
    booking_id: bookingId,
    status: initStatus,
    created_loan_ids: createdLoanIds,
    displaced_bookings: displacedBookings
  };
}

function handleReviewBooking_(actor, payload) {
  const ops = openDb_('DB_OPERATIONS_ID');
  const bookingSheet = ops.getSheetByName('Bookings');
  const loanSheet = ops.getSheetByName('Asset_Loans');
  const booking = findRowObj_(bookingSheet, 'booking_id', payload.booking_id);
  if (!booking) throw new Error('BOOKING_NOT_FOUND');

  const decision = payload.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
  if (decision === 'REJECTED' && !String(payload.reason || '').trim()) {
    throw new Error('REJECT_REASON_REQUIRED: 退件時必須填寫原因');
  }

  let gcalId = booking.gcal_event_id || '';
  if (decision === 'APPROVED') {
    const conflicts = findVenueConflicts_(bookingSheet, booking.venue_id, booking.start_datetime, booking.end_datetime, booking.booking_id);
    if (conflicts.length > 0) {
      throw new Error('VENUE_CONFLICT_ON_APPROVE: 時段已被其他核准預約佔用');
    }
    gcalId = syncBookingToCalendar_(booking) || '';
  }

  updateRowByKey_(bookingSheet, 'booking_id', booking.booking_id, {
    status: decision,
    approved_by: actor.memberId,
    gcal_event_id: gcalId,
    updated_at: nowIso_()
  });

  const linkedLoans = sheetToObjects_(loanSheet).filter(function(l) {
    return l.linked_booking_id === booking.booking_id && l.status === 'PENDING';
  });
  linkedLoans.forEach(function(l) {
    updateRowByKey_(loanSheet, 'loan_id', l.loan_id, { status: decision });
  });

  sendBookingDecisionEmail_(booking, decision, payload.reason || '');

  writeAuditLog_(
    actor, 'DB_Operations', 'Bookings', booking.booking_id, 'UPDATE',
    '審批結果=' + decision + ', 同步財物單數=' + linkedLoans.length
  );

  return { booking_id: booking.booking_id, status: decision, gcal_event_id: gcalId };
}

/* ============================================================================
 * 3. 財物庫存池防超借、領出與歸還點檢
 * ============================================================================ */

function handleGetAssetAvailability_(payload) {
  validateDateRange_(payload.pickup_datetime, payload.due_return_datetime);
  const ops = openDb_('DB_OPERATIONS_ID');
  const assets = sheetToObjects_(ops.getSheetByName('Assets_Catalog'));
  const loans = sheetToObjects_(ops.getSheetByName('Asset_Loans'));

  return assets.map(function(a) {
    const availableQty = calcAssetAvailableQty_(a, loans, payload.pickup_datetime, payload.due_return_datetime);
    return {
      asset_id: a.asset_id,
      asset_code: a.asset_code,
      category: a.category,
      name: a.name,
      tracking_mode: a.tracking_mode,
      usable_qty: Number(a.usable_qty) || 0,
      available_qty: availableQty,
      storage_location: a.storage_location,
      allow_external_loan: toBool_(a.allow_external_loan),
      condition_status: a.condition_status
    };
  });
}

function handleCreateAssetLoan_(actor, payload) {
  validateDateRange_(payload.pickup_datetime, payload.due_return_datetime);
  const ops = openDb_('DB_OPERATIONS_ID');
  const usageScope = payload.usage_scope === 'EXTERNAL' ? 'EXTERNAL' : 'IN_CHURCH';
  if (usageScope === 'EXTERNAL' && !String(payload.external_location || '').trim()) {
    throw new Error('EXTERNAL_LOCATION_REQUIRED: 外借財物須填寫使用地點');
  }

  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) throw new Error('EMPTY_ASSET_ITEMS');

  verifyAssetBatchAvailability_(ops, items, payload.pickup_datetime, payload.due_return_datetime, usageScope);

  const loanSheet = ops.getSheetByName('Asset_Loans');
  const createdIds = [];
  items.forEach(function(item) {
    const loanId = generateId_('LON');
    appendObject_(loanSheet, {
      loan_id: loanId,
      asset_id: item.asset_id,
      qty_requested: Number(item.qty),
      applicant_member_id: payload.applicant_member_id || actor.memberId,
      committee_id: payload.committee_id || '',
      linked_booking_id: payload.linked_booking_id || '',
      session_id: payload.session_id || '',
      usage_scope: usageScope,
      external_location: payload.external_location || '',
      pickup_datetime: payload.pickup_datetime,
      due_return_datetime: payload.due_return_datetime,
      actual_checkout_at: '',
      checkout_by: '',
      actual_return_at: '',
      return_checked_by: '',
      return_condition: '',
      damage_note: '',
      linked_repair_task_id: '',
      status: 'PENDING'
    });
    createdIds.push(loanId);
  });

  writeAuditLog_(
    actor, 'DB_Operations', 'Asset_Loans', createdIds.join(','), 'CREATE',
    '獨立財物申請筆數=' + createdIds.length + ', 範圍=' + usageScope
  );
  return { created_loan_ids: createdIds, status: 'PENDING' };
}

function handleUpdateAssetLoanStage_(actor, payload) {
  const ops = openDb_('DB_OPERATIONS_ID');
  const loanSheet = ops.getSheetByName('Asset_Loans');
  const assetSheet = ops.getSheetByName('Assets_Catalog');
  const loan = findRowObj_(loanSheet, 'loan_id', payload.loan_id);
  if (!loan) throw new Error('LOAN_NOT_FOUND');

  const stage = String(payload.stage || '').toUpperCase();
  const nowStr = nowIso_();
  let repairTaskId = '';

  if (stage === 'APPROVE') {
    verifyAssetBatchAvailability_(
      ops,
      [{ asset_id: loan.asset_id, qty: Number(loan.qty_requested) }],
      loan.pickup_datetime,
      loan.due_return_datetime,
      loan.usage_scope,
      loan.loan_id
    );
    updateRowByKey_(loanSheet, 'loan_id', loan.loan_id, { status: 'APPROVED' });

  } else if (stage === 'REJECT') {
    updateRowByKey_(loanSheet, 'loan_id', loan.loan_id, {
      status: 'REJECTED',
      damage_note: String(payload.reason || '')
    });

  } else if (stage === 'CHECKOUT') {
    if (loan.status !== 'APPROVED') throw new Error('INVALID_STAGE: 僅已核准單據可辦理領出');
    updateRowByKey_(loanSheet, 'loan_id', loan.loan_id, {
      status: 'CHECKED_OUT',
      actual_checkout_at: nowStr,
      checkout_by: actor.memberId
    });

  } else if (stage === 'RETURN') {
    if (['CHECKED_OUT', 'OVERDUE'].indexOf(loan.status) === -1) {
      throw new Error('INVALID_STAGE: 該單據尚未領出');
    }
    const condition = payload.return_condition || 'INTACT';
    const damageNote = String(payload.damage_note || '').trim();
    const damagedQty = Math.max(1, Number(payload.damaged_qty || 1));

    if (condition !== 'INTACT') {
      const asset = findRowObj_(assetSheet, 'asset_id', loan.asset_id);
      if (asset) {
        if (asset.tracking_mode === 'SERIALIZED') {
          updateRowByKey_(assetSheet, 'asset_id', asset.asset_id, {
            condition_status: 'MAINTENANCE',
            usable_qty: 0
          });
        } else {
          const nextUsable = Math.max(0, (Number(asset.usable_qty) || 0) - damagedQty);
          updateRowByKey_(assetSheet, 'asset_id', asset.asset_id, { usable_qty: nextUsable });
        }

        repairTaskId = generateId_('TSK');
        appendObject_(ops.getSheetByName('Committee_Tasks'), {
          task_id: repairTaskId,
          committee_id: asset.custodian_committee_id || 'CMT-04',
          minute_id: '',
          title: '【財物歸還異常】' + asset.name + '（' + condition + '｜源自 ' + loan.loan_id + '）' + (damageNote ? '：' + damageNote : ''),
          owner_member_id: '',
          due_date: addDaysIso_(new Date(), 7),
          status: 'PLANNING',
          linked_booking_id: loan.linked_booking_id || ''
        });
      }
    }

    updateRowByKey_(loanSheet, 'loan_id', loan.loan_id, {
      status: 'RETURNED',
      actual_return_at: nowStr,
      return_checked_by: actor.memberId,
      return_condition: condition,
      damage_note: damageNote,
      linked_repair_task_id: repairTaskId
    });
  } else {
    throw new Error('UNKNOWN_LOAN_STAGE');
  }

  writeAuditLog_(
    actor, 'DB_Operations', 'Asset_Loans', loan.loan_id, 'UPDATE',
    '點交階段=' + stage + (repairTaskId ? ', 自動開立報修任務=' + repairTaskId : '')
  );

  return { loan_id: loan.loan_id, stage: stage, linked_repair_task_id: repairTaskId };
}

/* ============================================================================
 * 4. 每週事奉排班、調班與即時單人負擔快取連動
 * ============================================================================ */

function handleAssignRoster_(actor, payload) {
  const ops = openDb_('DB_OPERATIONS_ID');
  const rosterSheet = ops.getSheetByName('Weekly_Roster');
  const unavailSheet = ops.getSheetByName('Unavailable_Dates');

  const targetMemberId = payload.member_id;
  const serviceDate = payload.service_date;

  const existing = sheetToObjects_(rosterSheet).filter(function(r) {
    return r.member_id === targetMemberId &&
      r.service_date === serviceDate &&
      r.service_slot === payload.service_slot &&
      r.roster_id !== payload.roster_id;
  });
  if (existing.length > 0 && !payload.force_assign) {
    throw new Error('ROSTER_CONFLICT: 該同工於同時段已擔任「' + existing[0].role_name + '」');
  }

  const unavail = sheetToObjects_(unavailSheet).some(function(u) {
    return u.member_id === targetMemberId && serviceDate >= u.start_date && serviceDate <= u.end_date;
  });
  if (unavail && !payload.force_assign) {
    throw new Error('MEMBER_UNAVAILABLE: 該同工已登記此日無法服事');
  }

  let rosterId = payload.roster_id;
  let oldMemberId = '';
  if (rosterId) {
    const prev = findRowObj_(rosterSheet, 'roster_id', rosterId);
    if (prev) oldMemberId = prev.member_id;
    updateRowByKey_(rosterSheet, 'roster_id', rosterId, {
      member_id: targetMemberId,
      status: 'SCHEDULED'
    });
  } else {
    rosterId = generateId_('RST');
    appendObject_(rosterSheet, {
      roster_id: rosterId,
      service_date: serviceDate,
      service_slot: payload.service_slot || '主日禮拜',
      session_id: payload.session_id || '',
      role_name: payload.role_name,
      member_id: targetMemberId,
      count_in_quota: payload.count_in_quota !== false,
      status: 'SCHEDULED',
      reminded_at: ''
    });
  }

  const affected = [targetMemberId];
  if (oldMemberId && oldMemberId !== targetMemberId) affected.push(oldMemberId);
  const updatedWorkloads = recomputeWorkloadForMembers_(affected);

  writeAuditLog_(
    actor, 'DB_Operations', 'Weekly_Roster', rosterId, 'UPDATE',
    '指派日期=' + serviceDate + ', 崗位=' + payload.role_name + ', 同工=' + targetMemberId
  );

  return { roster_id: rosterId, updated_workloads: updatedWorkloads };
}

function handleRespondSwap_(actor, payload) {
  const ops = openDb_('DB_OPERATIONS_ID');
  const swapSheet = ops.getSheetByName('Swap_Requests');
  const rosterSheet = ops.getSheetByName('Weekly_Roster');
  const swap = findRowObj_(swapSheet, 'swap_id', payload.swap_id);

  if (!swap || swap.status !== 'PENDING_ACCEPT') throw new Error('SWAP_NOT_PENDING');
  if (swap.to_member_id !== actor.memberId && actor.roles.indexOf('ADMIN') === -1) {
    throw new Error('FORBIDDEN: 僅受託代班人或幹事可回覆此調班申請');
  }

  const accept = payload.accept === true;
  updateRowByKey_(swapSheet, 'swap_id', swap.swap_id, {
    status: accept ? 'APPROVED' : 'DECLINED',
    resolved_at: nowIso_()
  });

  let updatedWorkloads = [];
  if (accept) {
    updateRowByKey_(rosterSheet, 'roster_id', swap.roster_id, {
      member_id: swap.to_member_id,
      status: 'SCHEDULED'
    });
    updatedWorkloads = recomputeWorkloadForMembers_([swap.from_member_id, swap.to_member_id]);
  } else {
    updateRowByKey_(rosterSheet, 'roster_id', swap.roster_id, { status: 'SCHEDULED' });
  }

  writeAuditLog_(
    actor, 'DB_Operations', 'Swap_Requests', swap.swap_id, 'UPDATE',
    '調班結果=' + (accept ? 'APPROVED' : 'DECLINED')
  );

  return { swap_id: swap.swap_id, accepted: accept, updated_workloads: updatedWorkloads };
}

function handleGetWorkloadCandidates_(payload) {
  const ops = openDb_('DB_OPERATIONS_ID');
  const roleName = String(payload.role_name || '').trim();
  const list = sheetToObjects_(ops.getSheetByName('Workload_Summary'));

  const filtered = roleName
    ? list.filter(function(w) {
        return String(w.service_tags || '').split(',').map(function(t) { return t.trim(); }).indexOf(roleName) !== -1;
      })
    : list;

  const order = { GREEN: 1, YELLOW: 2, RED: 3, SABBATH: 4 };
  filtered.sort(function(a, b) {
    const oa = order[a.traffic_light] || 9;
    const ob = order[b.traffic_light] || 9;
    return oa !== ob ? oa - ob : (Number(a.load_pct) - Number(b.load_pct));
  });
  return filtered;
}

function handleUpdateMyCapacity_(actor, payload) {
  const ops = openDb_('DB_OPERATIONS_ID');
  const capSheet = ops.getSheetByName('Member_Capacity');
  const targetId = (payload.member_id && (actor.roles.indexOf('PASTOR') !== -1 || actor.roles.indexOf('ADMIN') !== -1))
    ? payload.member_id
    : actor.memberId;

  const existing = findRowObj_(capSheet, 'member_id', targetId);
  const record = {
    member_id: targetId,
    capacity_ratio: Math.min(1.5, Math.max(0.5, Number(payload.capacity_ratio || 1.0))),
    sabbatical_until: String(payload.sabbatical_until || ''),
    private_note: String(payload.private_note || ''),
    updated_by: actor.memberId,
    updated_at: nowIso_()
  };

  if (existing) {
    updateRowByKey_(capSheet, 'member_id', targetId, record);
  } else {
    appendObject_(capSheet, record);
  }

  const updated = recomputeWorkloadForMembers_([targetId]);
  writeAuditLog_(actor, 'DB_Operations', 'Member_Capacity', targetId, 'UPDATE', '更新個人承載係數或安息區間');
  return { updated_workload: updated[0] || null };
}

/* ============================================================================
 * 5. 核心演算法與共用語法工具
 * ============================================================================ */

function findVenueConflicts_(bookingSheet, venueId, startStr, endStr, excludeBookingId) {
  return sheetToObjects_(bookingSheet).filter(function(b) {
    if (excludeBookingId && b.booking_id === excludeBookingId) return false;
    if (b.venue_id !== venueId) return false;
    if (['APPROVED', 'PENDING'].indexOf(b.status) === -1) return false;
    return isTimeOverlap_(b.start_datetime, b.end_datetime, startStr, endStr);
  });
}

function verifyAssetBatchAvailability_(ops, items, startStr, endStr, usageScope, excludeLoanId) {
  const assetSheet = ops.getSheetByName('Assets_Catalog');
  const loanSheet = ops.getSheetByName('Asset_Loans');
  const assets = sheetToObjects_(assetSheet);
  const loans = sheetToObjects_(loanSheet);

  items.forEach(function(req) {
    const qty = Number(req.qty);
    if (!qty || qty <= 0) throw new Error('INVALID_QTY: 借用數量須大於 0');

    const asset = assets.filter(function(a) { return a.asset_id === req.asset_id; })[0];
    if (!asset) throw new Error('ASSET_NOT_FOUND: ' + req.asset_id);
    if (asset.condition_status !== 'GOOD') {
      throw new Error('ASSET_UNAVAILABLE: 「' + asset.name + '」目前維修或停借中');
    }
    if (usageScope === 'EXTERNAL' && !toBool_(asset.allow_external_loan)) {
      throw new Error('EXTERNAL_NOT_ALLOWED: 「' + asset.name + '」限教會內部使用，不可外借');
    }

    const avail = calcAssetAvailableQty_(asset, loans, startStr, endStr, excludeLoanId);
    if (qty > avail) {
      throw new Error('INSUFFICIENT_ASSET: 「' + asset.name + '」該時段僅剩 ' + avail + ' 件可借');
    }
  });
}

function calcAssetAvailableQty_(asset, allLoans, startStr, endStr, excludeLoanId) {
  if (asset.condition_status !== 'GOOD') return 0;
  const usable = Number(asset.usable_qty) || 0;
  let occupied = 0;

  allLoans.forEach(function(l) {
    if (excludeLoanId && l.loan_id === excludeLoanId) return;
    if (l.asset_id !== asset.asset_id) return;
    if (['APPROVED', 'CHECKED_OUT', 'OVERDUE'].indexOf(l.status) === -1) return;
    if (l.status === 'OVERDUE' || isTimeOverlap_(l.pickup_datetime, l.due_return_datetime, startStr, endStr)) {
      occupied += Number(l.qty_requested) || 0;
    }
  });

  return Math.max(0, usable - occupied);
}

function syncBookingToCalendar_(booking) {
  const calId = PropertiesService.getScriptProperties().getProperty('CHURCH_CALENDAR_ID');
  if (!calId) return '';
  try {
    const cal = CalendarApp.getCalendarById(calId);
    if (!cal) return '';
    const applicant = getMemberById_(booking.applicant_member_id);
    const options = {
      description: '瑪家教會場地預約單號：' + booking.booking_id + '\n狀態：已核准',
      sendInvites: true
    };
    if (applicant && applicant.email) options.guests = applicant.email;

    const ev = cal.createEvent(
      '【場地】' + booking.title,
      parseIsoDate_(booking.start_datetime),
      parseIsoDate_(booking.end_datetime),
      options
    );
    return ev.getId();
  } catch (e) {
    Logger.log('日曆同步略過：' + e.message);
    return '';
  }
}

function sendBookingDecisionEmail_(booking, decision, reason) {
  const applicant = getMemberById_(booking.applicant_member_id);
  if (!applicant || !applicant.email) return;
  const statusZh = decision === 'APPROVED' ? '已核准' : '已退件';
  const subject = '【瑪家教會場地預約】' + booking.title + ' — ' + statusZh;
  const body =
    applicant.full_name + ' 弟兄／姊妹平安：\n\n' +
    '您的場地預約申請（單號：' + booking.booking_id + '）審批結果為：【' + statusZh + '】。\n' +
    '• 事由：' + booking.title + '\n' +
    '• 時段：' + booking.start_datetime + ' ～ ' + booking.end_datetime + '\n' +
    (reason ? '• 幹事說明：' + reason + '\n' : '') +
    '\n願神賜福您的服事！\n瑪家教會教務管理系統（自動發送）';
  MailApp.sendEmail(applicant.email, subject, body);
}

function writeAuditLog_(actor, dbZone, targetTable, targetId, actionType, diffSummary) {
  const logSheet = openDb_('DB_OPERATIONS_ID').getSheetByName('Audit_Log');
  logSheet.appendRow([
    generateId_('AUD'),
    nowIso_(),
    actor.email || 'SYSTEM',
    actor.primaryRole || 'SYSTEM',
    dbZone,
    targetTable,
    String(targetId || ''),
    actionType,
    String(diffSummary || '').slice(0, 240)
  ]);
}

/* ============================================================================
 * 6. 試算表動態讀寫與通用工具函式
 * ============================================================================ */

function openDb_(propKey) {
  const id = PropertiesService.getScriptProperties().getProperty(propKey);
  if (!id) throw new Error('DB_NOT_INITIALIZED: 找不到 ' + propKey);
  return SpreadsheetApp.openById(id);
}

function getMemberById_(memberId) {
  if (!memberId) return null;
  const sheet = openDb_('DB_MEMBER_ID').getSheetByName('Members');
  return findRowObj_(sheet, 'member_id', memberId);
}

function withScriptLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(API_CONST.LOCK_TIMEOUT_MS);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function sheetToObjects_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const values = sheet.getRange(1, 1, lastRow, sheet.getLastColumn()).getValues();
  const headers = values[0];
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (row.every(function(c) { return c === '' || c === null; })) continue;
    const obj = {};
    for (let j = 0; j < headers.length; j++) obj[headers[j]] = row[j];
    out.push(obj);
  }
  return out;
}

function findRowObj_(sheet, keyCol, keyVal, caseInsensitive) {
  const rows = sheetToObjects_(sheet);
  const target = caseInsensitive ? String(keyVal).toLowerCase().trim() : String(keyVal);
  for (let i = 0; i < rows.length; i++) {
    const v = caseInsensitive ? String(rows[i][keyCol]).toLowerCase().trim() : String(rows[i][keyCol]);
    if (v === target) return rows[i];
  }
  return null;
}

function appendObject_(sheet, obj) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const row = headers.map(function(h) { return obj.hasOwnProperty(h) ? obj[h] : ''; });
  sheet.appendRow(row);
}

function updateRowByKey_(sheet, keyCol, keyVal, patch) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const pkIdx = headers.indexOf(keyCol);
  if (pkIdx === -1) return false;

  const colVals = sheet.getRange(2, pkIdx + 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < colVals.length; i++) {
    if (String(colVals[i][0]) === String(keyVal)) {
      const rowNum = i + 2;
      const currentRow = sheet.getRange(rowNum, 1, 1, headers.length).getValues()[0];
      headers.forEach(function(h, idx) {
        if (patch.hasOwnProperty(h)) currentRow[idx] = patch[h];
      });
      sheet.getRange(rowNum, 1, 1, headers.length).setValues([currentRow]);
      return true;
    }
  }
  return false;
}

function isTimeOverlap_(startA, endA, startB, endB) {
  return String(startA) < String(endB) && String(endA) > String(startB);
}

function validateDateRange_(startStr, endStr) {
  if (!startStr || !endStr || String(startStr) >= String(endStr)) {
    throw new Error('INVALID_TIME_RANGE: 結束時間必須晚於開始時間');
  }
}

function parseIsoDate_(str) {
  return new Date(String(str).replace(' ', 'T') + ':00+08:00');
}

function nowIso_() {
  return Utilities.formatDate(new Date(), API_CONST.TZ, 'yyyy-MM-dd HH:mm');
}

function todayIso_() {
  return Utilities.formatDate(new Date(), API_CONST.TZ, 'yyyy-MM-dd');
}

function addDaysIso_(dateObj, days) {
  const d = new Date(dateObj.getTime() + days * 86400000);
  return Utilities.formatDate(d, API_CONST.TZ, 'yyyy-MM-dd');
}

function generateId_(prefix) {
  const stamp = Utilities.formatDate(new Date(), API_CONST.TZ, 'yyyyMMddHHmmss');
  const rand = Math.floor(100 + Math.random() * 900);
  return prefix + '-' + stamp + '-' + rand;
}

function toBool_(v) {
  return v === true || String(v).toUpperCase() === 'TRUE';
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
