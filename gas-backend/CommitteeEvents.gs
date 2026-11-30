/**
 * 瑪家教會教務管理系統 - 各委員會工作管理與婚喪喜慶特殊臨時聚會引擎
 */

function handleGetCommitteeWorkspace_(actor, payload) {
  const ops = openDb_('DB_OPERATIONS_ID');
  const year = String(payload.term_year || todayIso_().slice(0, 4));
  const committees = sheetToObjects_(ops.getSheetByName('Committees')).filter(function(c) { return toBool_(c.is_active); });
  const members = sheetToObjects_(ops.getSheetByName('Committee_Members')).filter(function(m) {
    return String(m.term_year) === year && toBool_(m.is_active);
  });
  const minutes = sheetToObjects_(ops.getSheetByName('Meeting_Minutes')).filter(function(m) {
    return !payload.committee_id || m.committee_id === payload.committee_id;
  });
  const tasks = sheetToObjects_(ops.getSheetByName('Committee_Tasks')).filter(function(t) {
    return !payload.committee_id || t.committee_id === payload.committee_id;
  });

  return { term_year: year, committees: committees, committee_members: members, minutes: minutes, tasks: tasks };
}

function handleSetCommitteeMember_(actor, payload) {
  requireRole_(actor, ['ADMIN', 'PASTOR']);
  const sheet = openDb_('DB_OPERATIONS_ID').getSheetByName('Committee_Members');
  const cmId = payload.cm_id || generateId_('CM');
  const record = {
    cm_id: cmId,
    term_year: String(payload.term_year || todayIso_().slice(0, 4)),
    committee_id: payload.committee_id,
    member_id: payload.member_id,
    position: payload.position || 'MEMBER',
    is_active: payload.is_active !== false
  };

  if (payload.cm_id && findRowObj_(sheet, 'cm_id', cmId)) {
    updateRowByKey_(sheet, 'cm_id', cmId, record);
  } else {
    appendObject_(sheet, record);
  }

  recomputeWorkloadForMembers_([record.member_id]);
  writeAuditLog_(actor, 'DB_Operations', 'Committee_Members', cmId, 'UPDATE', '委員會=' + record.committee_id + ', 職位=' + record.position);
  return { cm_id: cmId };
}

function handleSaveMeetingMinute_(actor, payload) {
  requireRole_(actor, ['ADMIN', 'PASTOR', 'COMMITTEE_CHAIR']);
  const ops = openDb_('DB_OPERATIONS_ID');
  const minuteId = generateId_('MIN');

  appendObject_(ops.getSheetByName('Meeting_Minutes'), {
    minute_id: minuteId,
    committee_id: payload.committee_id,
    meeting_date: String(payload.meeting_date || todayIso_()),
    attendee_ids: Array.isArray(payload.attendee_ids) ? payload.attendee_ids.join(',') : String(payload.attendee_ids || ''),
    summary: String(payload.summary || '').trim(),
    doc_drive_url: String(payload.doc_drive_url || '').trim(),
    recorded_by: actor.memberId
  });

  const createdTaskIds = [];
  if (Array.isArray(payload.action_items)) {
    const taskSheet = ops.getSheetByName('Committee_Tasks');
    payload.action_items.forEach(function(item) {
      if (!item.title) return;
      const tid = generateId_('TSK');
      appendObject_(taskSheet, {
        task_id: tid,
        committee_id: payload.committee_id,
        minute_id: minuteId,
        title: String(item.title).trim(),
        owner_member_id: item.owner_member_id || '',
        due_date: String(item.due_date || ''),
        status: 'PLANNING',
        linked_booking_id: ''
      });
      createdTaskIds.push(tid);
    });
  }

  writeAuditLog_(actor, 'DB_Operations', 'Meeting_Minutes', minuteId, 'CREATE', '登錄會議紀錄並轉任務數=' + createdTaskIds.length);
  return { minute_id: minuteId, created_task_ids: createdTaskIds };
}

function handleSaveCommitteeTask_(actor, payload) {
  requireRole_(actor, ['ADMIN', 'PASTOR', 'COMMITTEE_CHAIR', 'MEMBER']);
  const ops = openDb_('DB_OPERATIONS_ID');
  const taskSheet = ops.getSheetByName('Committee_Tasks');
  let taskId = payload.task_id;
  let linkedBookingId = payload.linked_booking_id || '';

  if (payload.auto_booking && payload.auto_booking.venue_id) {
    const bRes = handleCreateBookingWithAssets_(actor, {
      venue_id: payload.auto_booking.venue_id,
      committee_id: payload.committee_id,
      title: payload.title,
      start_datetime: payload.auto_booking.start_datetime,
      end_datetime: payload.auto_booking.end_datetime,
      assets: payload.auto_booking.assets || []
    });
    linkedBookingId = bRes.booking_id;
  }

  const record = {
    committee_id: payload.committee_id,
    minute_id: payload.minute_id || '',
    title: String(payload.title || '').trim(),
    owner_member_id: payload.owner_member_id || '',
    due_date: String(payload.due_date || ''),
    status: payload.status || 'PLANNING',
    linked_booking_id: linkedBookingId
  };

  if (taskId && findRowObj_(taskSheet, 'task_id', taskId)) {
    updateRowByKey_(taskSheet, 'task_id', taskId, record);
  } else {
    taskId = generateId_('TSK');
    record.task_id = taskId;
    appendObject_(taskSheet, record);
  }

  return { task_id: taskId, linked_booking_id: linkedBookingId };
}

function handleGetSpecialEventsData_() {
  const ops = openDb_('DB_OPERATIONS_ID');
  return {
    templates: sheetToObjects_(ops.getSheetByName('Roster_Templates')),
    events: sheetToObjects_(ops.getSheetByName('Special_Events')),
    sessions: sheetToObjects_(ops.getSheetByName('Event_Sessions'))
  };
}

function handleCreateSpecialEvent_(actor, payload) {
  requireRole_(actor, ['ADMIN', 'PASTOR', 'ROSTER_LEAD']);
  const ops = openDb_('DB_OPERATIONS_ID');
  const eventId = generateId_('EVT');
  const category = payload.category || 'THANKSGIVING';

  appendObject_(ops.getSheetByName('Special_Events'), {
    event_id: eventId,
    category: category,
    title: String(payload.title || '').trim(),
    family_id: payload.family_id || '',
    lead_contact_id: payload.lead_contact_id || actor.memberId,
    status: 'ACTIVE',
    wrapup_flags: ''
  });

  const sessionSheet = ops.getSheetByName('Event_Sessions');
  const rosterSheet = ops.getSheetByName('Weekly_Roster');
  const sessionsInput = Array.isArray(payload.sessions) ? payload.sessions : [];
  const createdSessions = [];
  const affectedMembers = {};
  const displacedAll = [];

  sessionsInput.forEach(function(s) {
    const sessionId = generateId_('SES');
    const locType = s.location_type === 'INTERNAL' ? 'INTERNAL' : 'EXTERNAL';

    appendObject_(sessionSheet, {
      session_id: sessionId,
      event_id: eventId,
      session_title: String(s.session_title || payload.title).trim(),
      start_datetime: s.start_datetime,
      end_datetime: s.end_datetime,
      location_type: locType,
      venue_id: locType === 'INTERNAL' ? (s.venue_id || '') : '',
      external_address: locType === 'EXTERNAL' ? String(s.external_address || '') : '',
      map_url: locType === 'EXTERNAL' ? String(s.map_url || '') : ''
    });

    if (locType === 'INTERNAL' && s.venue_id) {
      const bRes = handleCreateBookingWithAssets_(actor, {
        venue_id: s.venue_id,
        session_id: sessionId,
        title: payload.title + ' - ' + (s.session_title || ''),
        start_datetime: s.start_datetime,
        end_datetime: s.end_datetime,
        priority_level: s.urgent_override ? 'URGENT_OVERRIDE' : 'NORMAL',
        assets: s.assets || []
      });
      if (bRes.displaced_bookings && bRes.displaced_bookings.length) {
        displacedAll.push.apply(displacedAll, bRes.displaced_bookings);
      }
    } else if (locType === 'EXTERNAL' && Array.isArray(s.assets) && s.assets.length > 0) {
      handleCreateAssetLoan_(actor, {
        session_id: sessionId,
        usage_scope: 'EXTERNAL',
        external_location: s.external_address || payload.title,
        pickup_datetime: s.start_datetime,
        due_return_datetime: s.end_datetime,
        items: s.assets
      });
    }

    const roles = Array.isArray(s.roles) ? s.roles : [];
    const serviceDate = String(s.start_datetime || '').slice(0, 10);
    roles.forEach(function(r) {
      appendObject_(rosterSheet, {
        roster_id: generateId_('RST'),
        service_date: serviceDate,
        service_slot: s.session_title || payload.title,
        session_id: sessionId,
        role_name: r.role_name,
        member_id: r.member_id || '',
        count_in_quota: r.count_in_quota === true,
        status: 'SCHEDULED',
        reminded_at: ''
      });
      if (r.member_id) affectedMembers[r.member_id] = true;
    });

    createdSessions.push(sessionId);
  });

  const memberIds = Object.keys(affectedMembers);
  if (memberIds.length > 0) recomputeWorkloadForMembers_(memberIds);

  writeAuditLog_(actor, 'DB_Operations', 'Special_Events', eventId, 'CREATE', '建立臨時聚會專案(' + category + ')，場次數=' + createdSessions.length);
  return { event_id: eventId, session_ids: createdSessions, displaced_bookings: displacedAll };
}

function handleGenerateEventAnnouncement_(payload) {
  const ops = openDb_('DB_OPERATIONS_ID');
  const ev = findRowObj_(ops.getSheetByName('Special_Events'), 'event_id', payload.event_id);
  if (!ev) throw new Error('EVENT_NOT_FOUND');

  const sessions = sheetToObjects_(ops.getSheetByName('Event_Sessions')).filter(function(s) { return s.event_id === ev.event_id; });
  const roster = sheetToObjects_(ops.getSheetByName('Weekly_Roster'));
  const venueMap = {};
  sheetToObjects_(ops.getSheetByName('Venues')).forEach(function(v) { venueMap[v.venue_id] = v.name; });
  const memberMap = {};
  sheetToObjects_(openDb_('DB_MEMBER_ID').getSheetByName('Members')).forEach(function(m) { memberMap[m.member_id] = m.full_name; });

  const lines = [
    '【瑪家教會聚會通知】' + ev.title,
    '━━━━━━━━━━━━━━━━'
  ];

  sessions.forEach(function(s, idx) {
    const locText = s.location_type === 'INTERNAL'
      ? ('瑪家教會 ' + (venueMap[s.venue_id] || s.venue_id))
      : (s.external_address + (s.map_url ? '\n  地圖導航：' + s.map_url : ''));

    lines.push((idx + 1) + '. ' + s.session_title);
    lines.push('  時間：' + s.start_datetime + ' ～ ' + String(s.end_datetime).slice(11));
    lines.push('  地點：' + locText);

    const sRoles = roster.filter(function(r) { return r.session_id === s.session_id; });
    if (sRoles.length > 0) {
      const roleStr = sRoles.map(function(r) {
        return r.role_name + '：' + (memberMap[r.member_id] || '待定');
      }).join('｜');
      lines.push('  服事：' + roleStr);
    }
    lines.push('');
  });

  lines.push('請參與服事同工提前 15 分鐘抵達預備，願主平安與大家同在！');
  return { event_id: ev.event_id, announcement_text: lines.join('\n') };
}

function handleCloseSpecialEvent_(actor, payload) {
  requireRole_(actor, ['ADMIN', 'PASTOR']);
  const ops = openDb_('DB_OPERATIONS_ID');
  const evSheet = ops.getSheetByName('Special_Events');
  const ev = findRowObj_(evSheet, 'event_id', payload.event_id);
  if (!ev) throw new Error('EVENT_NOT_FOUND');

  let autoPastoralNoteId = '';
  const checklist = [];

  if (ev.category === 'FUNERAL') {
    checklist.push('請幹事至會友名冊確認安息註記（church_status = 安息）');
    checklist.push('請財務確認追思感恩奉獻與慰問金已掛帳至 ' + ev.event_id);

    autoPastoralNoteId = generateId_('PAS');
    appendObject_(openDb_('DB_PASTORAL_ID').getSheetByName('Pastoral_Notes'), {
      note_id: autoPastoralNoteId,
      member_id: '',
      family_id: ev.family_id || '',
      visit_date: todayIso_(),
      category: '喪後追蹤',
      content: '【系統結案自動排程】「' + ev.title + '」已圓滿結案，提醒牧者於一個月後再次探訪關懷家屬。',
      ref_event_id: ev.event_id,
      followup_date: addDaysIso_(new Date(), 30),
      followup_status: '待追蹤',
      author_member_id: actor.memberId
    });
  } else if (ev.category === 'WEDDING') {
    checklist.push('請幹事確認雙方婚姻狀態並視需要建立新家庭戶（Families）');
    checklist.push('請財務確認場地維護奉獻與結婚感恩奉獻已掛帳至 ' + ev.event_id);
  } else if (ev.category === 'THANKSGIVING') {
    checklist.push('若為彌月感恩，請於家庭戶新增新生兒資料；若為入厝，請更新家庭地址');
  }

  updateRowByKey_(evSheet, 'event_id', ev.event_id, {
    status: 'CLOSED',
    wrapup_flags: 'CLOSED_AT_' + todayIso_() + (autoPastoralNoteId ? '|PASTORAL_' + autoPastoralNoteId : '')
  });

  writeAuditLog_(actor, 'DB_Operations', 'Special_Events', ev.event_id, 'UPDATE', '臨時聚會結案，自動牧養追蹤=' + (autoPastoralNoteId || '無'));
  return { event_id: ev.event_id, status: 'CLOSED', auto_pastoral_note_id: autoPastoralNoteId, checklist: checklist };
}

function handleAddUnavailableDate_(actor, payload) {
  validateDateRange_(payload.start_date + ' 00:00', payload.end_date + ' 23:59');
  const unavailId = generateId_('UNA');
  appendObject_(openDb_('DB_OPERATIONS_ID').getSheetByName('Unavailable_Dates'), {
    unavail_id: unavailId,
    member_id: actor.memberId,
    start_date: String(payload.start_date),
    end_date: String(payload.end_date),
    reason_note: String(payload.reason_note || '').trim()
  });
  return { unavail_id: unavailId };
}

function handleCreateSwapRequest_(actor, payload) {
  const ops = openDb_('DB_OPERATIONS_ID');
  const rosterSheet = ops.getSheetByName('Weekly_Roster');
  const r = findRowObj_(rosterSheet, 'roster_id', payload.roster_id);
  if (!r) throw new Error('ROSTER_NOT_FOUND');
  if (r.member_id !== actor.memberId && actor.roles.indexOf('ADMIN') === -1) {
    throw new Error('FORBIDDEN: 僅原排定同工或幹事可發起調班');
  }
  if (!payload.to_member_id || payload.to_member_id === r.member_id) {
    throw new Error('INVALID_SWAP_TARGET');
  }

  const swapId = generateId_('SWP');
  appendObject_(ops.getSheetByName('Swap_Requests'), {
    swap_id: swapId,
    roster_id: r.roster_id,
    from_member_id: r.member_id,
    to_member_id: payload.to_member_id,
    status: 'PENDING_ACCEPT',
    created_at: nowIso_(),
    resolved_at: ''
  });
  updateRowByKey_(rosterSheet, 'roster_id', r.roster_id, { status: 'SWAP_PENDING' });

  const target = getMemberById_(payload.to_member_id);
  const from = getMemberById_(r.member_id);
  if (target && target.email) {
    MailApp.sendEmail(
      target.email,
      '【瑪家教會調班請求】' + r.service_date + ' ' + r.role_name,
      target.full_name + ' 平安：\n\n' + (from ? from.full_name : '同工') +
      ' 邀請您協助代班 ' + r.service_date + '「' + r.service_slot + '」的【' + r.role_name + '】服事。\n請登入瑪家教會系統待辦首頁回覆「同意代班」或「這次不方便」，謝謝！'
    );
  }

  return { swap_id: swapId, status: 'PENDING_ACCEPT' };
}
