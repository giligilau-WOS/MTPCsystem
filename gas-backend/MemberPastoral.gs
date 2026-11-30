/**
 * 瑪家教會教務管理系統 - 會友基本名冊、RBAC 管理與牧養機密模組
 */

function handleGetDirectory_(actor, payload) {
  const memberDb = openDb_('DB_MEMBER_ID');
  const members = sheetToObjects_(memberDb.getSheetByName('Members'));
  const families = sheetToObjects_(memberDb.getSheetByName('Families'));
  const groups = sheetToObjects_(memberDb.getSheetByName('Cell_Groups'));

  const isFullAccess = actor.roles.some(function(r) {
    return ['ADMIN', 'PASTOR'].indexOf(r) !== -1;
  });
  const isFinance = actor.roles.some(function(r) {
    return ['FINANCE_CLERK', 'FINANCE_REVIEWER'].indexOf(r) !== -1;
  });

  if (!isFullAccess && isFinance) {
    return {
      members: members.map(function(m) {
        return { member_id: m.member_id, family_id: m.family_id, full_name: m.full_name, email: m.email };
      }),
      families: [],
      groups: []
    };
  }

  let visibleMembers = members;
  if (!isFullAccess) {
    const me = members.filter(function(m) { return m.member_id === actor.memberId; })[0];
    const myGroupIds = groups
      .filter(function(g) { return g.leader_member_id === actor.memberId || actor.scopeIds.indexOf(g.group_id) !== -1; })
      .map(function(g) { return g.group_id; });

    visibleMembers = members.filter(function(m) {
      if (m.member_id === actor.memberId) return true;
      if (me && m.family_id && m.family_id === me.family_id) return true;
      if (myGroupIds.length > 0 && myGroupIds.indexOf(m.cell_group_id) !== -1) return true;
      return false;
    });
  }

  const visibleFamilyIds = {};
  visibleMembers.forEach(function(m) { if (m.family_id) visibleFamilyIds[m.family_id] = true; });

  return {
    members: visibleMembers,
    families: families.filter(function(f) { return isFullAccess || visibleFamilyIds[f.family_id]; }),
    groups: groups.filter(function(g) { return toBool_(g.is_active); })
  };
}

function handleSaveFamily_(actor, payload) {
  requireRole_(actor, ['ADMIN', 'PASTOR']);
  const sheet = openDb_('DB_MEMBER_ID').getSheetByName('Families');
  const nowStr = nowIso_();
  let familyId = payload.family_id;

  const record = {
    family_name: String(payload.family_name || '').trim(),
    head_member_id: payload.head_member_id || '',
    address: String(payload.address || '').trim(),
    home_phone: String(payload.home_phone || '').trim(),
    pastoral_zone: String(payload.pastoral_zone || '').trim(),
    is_active: payload.is_active !== false,
    updated_at: nowStr
  };
  if (!record.family_name) throw new Error('FAMILY_NAME_REQUIRED');

  if (familyId && findRowObj_(sheet, 'family_id', familyId)) {
    updateRowByKey_(sheet, 'family_id', familyId, record);
  } else {
    familyId = generateId_('FAM');
    record.family_id = familyId;
    appendObject_(sheet, record);
  }

  writeAuditLog_(actor, 'DB_Member', 'Families', familyId, payload.family_id ? 'UPDATE' : 'CREATE', '更新家庭戶基本資料');
  return { family_id: familyId };
}

function handleSaveMember_(actor, payload) {
  const isAdmin = actor.roles.indexOf('ADMIN') !== -1 || actor.roles.indexOf('PASTOR') !== -1;
  const isSelf = payload.member_id && payload.member_id === actor.memberId;
  if (!isAdmin && !isSelf) throw new Error('FORBIDDEN: 僅幹事、牧者或本人可修改資料');

  const sheet = openDb_('DB_MEMBER_ID').getSheetByName('Members');
  const nowStr = nowIso_();
  let memberId = payload.member_id;

  if (!isAdmin && isSelf) {
    updateRowByKey_(sheet, 'member_id', memberId, {
      mobile: String(payload.mobile || '').trim(),
      email: String(payload.email || '').trim().toLowerCase(),
      updated_at: nowStr
    });
    writeAuditLog_(actor, 'DB_Member', 'Members', memberId, 'UPDATE', '會友自助更新聯絡方式');
    return { member_id: memberId };
  }

  const record = {
    family_id: payload.family_id || '',
    family_role: payload.family_role || '會友',
    full_name: String(payload.full_name || '').trim(),
    gender: payload.gender || '',
    birth_date: String(payload.birth_date || ''),
    mobile: String(payload.mobile || '').trim(),
    email: String(payload.email || '').trim().toLowerCase(),
    church_status: payload.church_status || '陪餐',
    church_title: payload.church_title || '會友',
    baptism_date: String(payload.baptism_date || ''),
    cell_group_id: payload.cell_group_id || '',
    service_tags: Array.isArray(payload.service_tags) ? payload.service_tags.join(',') : String(payload.service_tags || ''),
    updated_at: nowStr
  };
  if (!record.full_name) throw new Error('MEMBER_NAME_REQUIRED');

  if (memberId && findRowObj_(sheet, 'member_id', memberId)) {
    updateRowByKey_(sheet, 'member_id', memberId, record);
  } else {
    memberId = generateId_('MEM');
    record.member_id = memberId;
    appendObject_(sheet, record);
  }

  recomputeWorkloadForMembers_([memberId]);
  writeAuditLog_(actor, 'DB_Member', 'Members', memberId, payload.member_id ? 'UPDATE' : 'CREATE', '會友名冊異動');
  return { member_id: memberId };
}

function handleUpsertUserAuth_(actor, payload) {
  requireRole_(actor, ['ADMIN']);
  const sheet = openDb_('DB_MEMBER_ID').getSheetByName('User_Auth');
  const email = String(payload.auth_email || '').toLowerCase().trim();
  if (!email) throw new Error('EMAIL_REQUIRED');

  const rolesStr = Array.isArray(payload.roles) ? payload.roles.join(',') : String(payload.roles || 'MEMBER');
  const scopeStr = Array.isArray(payload.scope_ids) ? payload.scope_ids.join(',') : String(payload.scope_ids || '');
  const record = {
    auth_email: email,
    member_id: payload.member_id || '',
    roles: rolesStr.toUpperCase(),
    scope_ids: scopeStr,
    last_login_at: '',
    is_active: payload.is_active !== false
  };

  if (findRowObj_(sheet, 'auth_email', email, true)) {
    delete record.last_login_at;
    updateRowByKey_(sheet, 'auth_email', email, record);
  } else {
    appendObject_(sheet, record);
  }

  writeAuditLog_(actor, 'DB_Member', 'User_Auth', email, 'ROLE_CHANGE', '設定系統角色=' + record.roles + ', 啟用=' + record.is_active);
  return { auth_email: email, roles: record.roles };
}

function handleRecordAttendance_(actor, payload) {
  requireRole_(actor, ['ADMIN', 'PASTOR', 'ROSTER_LEAD', 'COMMITTEE_CHAIR', 'MEMBER']);
  const records = Array.isArray(payload.records) ? payload.records : [];
  if (records.length === 0) throw new Error('EMPTY_ATTENDANCE');

  const sheet = openDb_('DB_PASTORAL_ID').getSheetByName('Group_Attendance');
  const meetingDate = String(payload.meeting_date || todayIso_());
  const meetingType = String(payload.meeting_type || '主日');
  const groupId = String(payload.group_id || '');

  const rows = records.map(function(r) {
    return [
      generateId_('ATT'),
      meetingDate,
      meetingType,
      groupId,
      r.member_id,
      r.status || '出席',
      actor.memberId
    ];
  });
  sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);

  writeAuditLog_(actor, 'DB_Pastoral', 'Group_Attendance', meetingDate + '_' + groupId, 'CREATE', '點名登錄筆數=' + rows.length);
  return { inserted: rows.length };
}

function handleGetPastoralNotes_(actor, payload) {
  requireRole_(actor, ['PASTOR']);
  const notes = sheetToObjects_(openDb_('DB_PASTORAL_ID').getSheetByName('Pastoral_Notes'));
  return notes.filter(function(n) {
    if (payload.member_id && n.member_id !== payload.member_id) return false;
    if (payload.family_id && n.family_id !== payload.family_id) return false;
    if (payload.followup_status && n.followup_status !== payload.followup_status) return false;
    return true;
  });
}

function handleSavePastoralNote_(actor, payload) {
  requireRole_(actor, ['PASTOR']);
  const sheet = openDb_('DB_PASTORAL_ID').getSheetByName('Pastoral_Notes');
  let noteId = payload.note_id;

  const record = {
    member_id: payload.member_id || '',
    family_id: payload.family_id || '',
    visit_date: String(payload.visit_date || todayIso_()),
    category: payload.category || '家庭探訪',
    content: String(payload.content || '').trim(),
    ref_event_id: payload.ref_event_id || '',
    followup_date: String(payload.followup_date || ''),
    followup_status: payload.followup_status || (payload.followup_date ? '待追蹤' : '已完成'),
    author_member_id: actor.memberId
  };
  if (!record.content) throw new Error('CONTENT_REQUIRED');

  if (noteId && findRowObj_(sheet, 'note_id', noteId)) {
    updateRowByKey_(sheet, 'note_id', noteId, record);
  } else {
    noteId = generateId_('PAS');
    record.note_id = noteId;
    appendObject_(sheet, record);
  }

  writeAuditLog_(actor, 'DB_Pastoral', 'Pastoral_Notes', noteId, payload.note_id ? 'UPDATE' : 'CREATE', '牧養探訪紀錄異動（內容已脫敏）');
  return { note_id: noteId };
}

function handleGetPrayerRequests_(actor) {
  const isPastor = actor.roles.indexOf('PASTOR') !== -1;
  const me = getMemberById_(actor.memberId);
  const myGroup = me ? me.cell_group_id : '';
  const allMembers = sheetToObjects_(openDb_('DB_MEMBER_ID').getSheetByName('Members'));
  const memberGroupMap = {};
  allMembers.forEach(function(m) { memberGroupMap[m.member_id] = m.cell_group_id; });

  const prayers = sheetToObjects_(openDb_('DB_PASTORAL_ID').getSheetByName('Prayer_Requests'));
  return prayers.filter(function(p) {
    if (p.status === '已歸檔' && !isPastor) return false;
    if (p.member_id === actor.memberId || isPastor) return true;
    if (p.privacy_level === 'CHURCH_PUBLIC') return true;
    if (p.privacy_level === 'GROUP_ONLY' && myGroup && memberGroupMap[p.member_id] === myGroup) return true;
    return false;
  });
}

function handleSubmitPrayerRequest_(actor, payload) {
  const sheet = openDb_('DB_PASTORAL_ID').getSheetByName('Prayer_Requests');
  const prayerId = generateId_('PRY');
  const privacy = ['PASTOR_ONLY', 'GROUP_ONLY', 'CHURCH_PUBLIC'].indexOf(payload.privacy_level) !== -1
    ? payload.privacy_level
    : 'PASTOR_ONLY';

  appendObject_(sheet, {
    prayer_id: prayerId,
    member_id: actor.memberId,
    privacy_level: privacy,
    content: String(payload.content || '').trim(),
    status: '代禱中',
    created_at: nowIso_()
  });

  writeAuditLog_(actor, 'DB_Pastoral', 'Prayer_Requests', prayerId, 'CREATE', '提交代禱事項，權限層級=' + privacy);
  return { prayer_id: prayerId };
}
