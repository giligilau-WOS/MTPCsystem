/**
 * 瑪家教會教務管理系統 - 奉獻雙人覆核、繁中收據 PDF、國稅局報稅匯出與委員會預算管控
 */

const FUND_LABELS = {
  TITHE: '什一奉獻',
  THANKS: '感恩奉獻',
  MISSION: '宣教奉獻',
  BUILDING: '建堂奉獻',
  CHARITY: '慈惠關懷奉獻',
  SPECIAL: '特別奉獻'
};

function handleCreateOfferingBatch_(actor, payload) {
  requireRole_(actor, ['FINANCE_CLERK', 'FINANCE_REVIEWER']);
  const finDb = openDb_('DB_FINANCE_ID');
  const batchSheet = finDb.getSheetByName('Offering_Batches');
  const itemSheet = finDb.getSheetByName('Offering_Items');

  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) throw new Error('EMPTY_OFFERING_ITEMS');

  const batchId = generateId_('BAT');
  let totalAmount = 0;

  items.forEach(function(it) {
    const amt = Math.round(Number(it.amount) || 0);
    if (amt <= 0) throw new Error('INVALID_AMOUNT: 奉獻金額須為正整數');
    totalAmount += amt;
  });

  appendObject_(batchSheet, {
    batch_id: batchId,
    offering_date: String(payload.offering_date || todayIso_()),
    batch_title: String(payload.batch_title || '主日奉獻批次').trim(),
    total_amount: totalAmount,
    item_count: items.length,
    entered_by: actor.memberId,
    reviewed_by: '',
    status: payload.submit_for_review ? 'PENDING_REVIEW' : 'DRAFT',
    locked_at: ''
  });

  items.forEach(function(it) {
    appendObject_(itemSheet, {
      item_id: generateId_('OFF'),
      batch_id: batchId,
      member_id: it.member_id || 'ANON',
      donor_name: String(it.donor_name || '無名氏').trim(),
      fund_code: FUND_LABELS[it.fund_code] ? it.fund_code : 'TITHE',
      amount: Math.round(Number(it.amount)),
      payment_method: it.payment_method || '現金',
      ref_event_id: it.ref_event_id || '',
      entry_type: 'NORMAL',
      ref_item_id: '',
      receipt_id: '',
      note: String(it.note || '')
    });
  });

  writeAuditLog_(actor, 'DB_Finance', 'Offering_Batches', batchId, 'CREATE', '建立奉獻批次，筆數=' + items.length);
  return { batch_id: batchId, item_count: items.length, total_amount: totalAmount };
}

function handleReviewAndLockBatch_(actor, payload) {
  requireRole_(actor, ['FINANCE_REVIEWER']);
  const finDb = openDb_('DB_FINANCE_ID');
  const batchSheet = finDb.getSheetByName('Offering_Batches');
  const itemSheet = finDb.getSheetByName('Offering_Items');
  const batch = findRowObj_(batchSheet, 'batch_id', payload.batch_id);

  if (!batch) throw new Error('BATCH_NOT_FOUND');
  if (batch.status === 'LOCKED') throw new Error('BATCH_ALREADY_LOCKED');
  if (batch.entered_by === actor.memberId) {
    throw new Error('DUAL_CONTROL_VIOLATION: 依據財務內控原則，覆核鎖帳同工不可與原登錄同工為同一人');
  }

  const batchItems = sheetToObjects_(itemSheet).filter(function(i) { return i.batch_id === batch.batch_id; });
  const sum = batchItems.reduce(function(acc, cur) { return acc + (Number(cur.amount) || 0); }, 0);
  if (sum !== Number(batch.total_amount)) {
    throw new Error('BATCH_AMOUNT_MISMATCH: 批次總額與明細加總不符，請重新核對');
  }

  const nowStr = nowIso_();
  updateRowByKey_(batchSheet, 'batch_id', batch.batch_id, {
    reviewed_by: actor.memberId,
    status: 'LOCKED',
    locked_at: nowStr
  });

  appendObject_(finDb.getSheetByName('Accounting_Ledger'), {
    ledger_id: generateId_('LDG'),
    tx_date: batch.offering_date,
    tx_type: 'INCOME',
    account_code: 'OFFERING_BATCH',
    committee_id: '',
    ref_event_id: '',
    asset_id: '',
    description: '奉獻批次入帳：' + batch.batch_title + '（' + batch.batch_id + '）',
    amount: sum,
    voucher_drive_id: '',
    approved_by: actor.memberId,
    status: 'LOCKED'
  });

  writeAuditLog_(actor, 'DB_Finance', 'Offering_Batches', batch.batch_id, 'LOCK_BATCH', '雙人覆核鎖帳完成，明細筆數=' + batchItems.length);
  return { batch_id: batch.batch_id, status: 'LOCKED', locked_at: nowStr };
}

function handleReverseOfferingItem_(actor, payload) {
  requireRole_(actor, ['FINANCE_REVIEWER']);
  const finDb = openDb_('DB_FINANCE_ID');
  const itemSheet = finDb.getSheetByName('Offering_Items');
  const batchSheet = finDb.getSheetByName('Offering_Batches');

  const orig = findRowObj_(itemSheet, 'item_id', payload.item_id);
  if (!orig) throw new Error('ITEM_NOT_FOUND');
  if (orig.entry_type === 'REVERSAL') throw new Error('CANNOT_REVERSE_REVERSAL');
  const reason = String(payload.reason || '').trim();
  if (!reason) throw new Error('REVERSAL_REASON_REQUIRED: 沖銷必須填寫原因');

  const alreadyReversed = sheetToObjects_(itemSheet).some(function(i) {
    return i.entry_type === 'REVERSAL' && i.ref_item_id === orig.item_id;
  });
  if (alreadyReversed) throw new Error('ITEM_ALREADY_REVERSED');

  const revId = generateId_('OFF');
  const negAmount = -Math.abs(Number(orig.amount) || 0);
  appendObject_(itemSheet, {
    item_id: revId,
    batch_id: orig.batch_id,
    member_id: orig.member_id,
    donor_name: orig.donor_name,
    fund_code: orig.fund_code,
    amount: negAmount,
    payment_method: orig.payment_method,
    ref_event_id: orig.ref_event_id,
    entry_type: 'REVERSAL',
    ref_item_id: orig.item_id,
    receipt_id: '',
    note: '沖銷原明細 ' + orig.item_id + '：' + reason
  });

  const batch = findRowObj_(batchSheet, 'batch_id', orig.batch_id);
  if (batch) {
    updateRowByKey_(batchSheet, 'batch_id', batch.batch_id, {
      total_amount: (Number(batch.total_amount) || 0) + negAmount
    });
  }

  writeAuditLog_(actor, 'DB_Finance', 'Offering_Items', revId, 'REVERSAL', '沖銷原明細=' + orig.item_id + ', 原因=' + reason);
  return { reversal_item_id: revId, ref_item_id: orig.item_id };
}

function handleGetMyOfferings_(actor, payload) {
  const year = String(payload.fiscal_year || todayIso_().slice(0, 4));
  const finDb = openDb_('DB_FINANCE_ID');
  const lockedBatches = {};
  sheetToObjects_(finDb.getSheetByName('Offering_Batches')).forEach(function(b) {
    if (b.status === 'LOCKED' && String(b.offering_date).indexOf(year) === 0) {
      lockedBatches[b.batch_id] = b.offering_date;
    }
  });

  const items = sheetToObjects_(finDb.getSheetByName('Offering_Items')).filter(function(i) {
    return i.member_id === actor.memberId && lockedBatches[i.batch_id];
  }).map(function(i) {
    return {
      item_id: i.item_id,
      offering_date: lockedBatches[i.batch_id],
      fund_code: i.fund_code,
      fund_label: FUND_LABELS[i.fund_code] || i.fund_code,
      amount: Number(i.amount),
      entry_type: i.entry_type,
      receipt_id: i.receipt_id
    };
  });

  const total = items.reduce(function(acc, cur) { return acc + cur.amount; }, 0);
  const receipts = sheetToObjects_(finDb.getSheetByName('Receipts_Log')).filter(function(r) {
    return r.member_id === actor.memberId && String(r.fiscal_year) === year && r.status === 'VALID';
  });

  return { fiscal_year: year, total_amount: total, items: items, receipts: receipts };
}

function handleSaveDonorTaxProfile_(actor, payload) {
  const isFinance = actor.roles.indexOf('FINANCE_CLERK') !== -1 || actor.roles.indexOf('FINANCE_REVIEWER') !== -1;
  const targetMemberId = (isFinance && payload.member_id) ? payload.member_id : actor.memberId;

  const sheet = openDb_('DB_FINANCE_ID').getSheetByName('Donor_Tax_Profiles');
  const record = {
    member_id: targetMemberId,
    tax_receipt_name: String(payload.tax_receipt_name || '').trim(),
    national_id: String(payload.national_id || '').trim().toUpperCase(),
    receipt_pref: payload.receipt_pref || 'ANNUAL',
    delivery_pref: payload.delivery_pref || 'EMAIL_PDF'
  };

  if (findRowObj_(sheet, 'member_id', targetMemberId)) {
    updateRowByKey_(sheet, 'member_id', targetMemberId, record);
  } else {
    appendObject_(sheet, record);
  }

  writeAuditLog_(actor, 'DB_Finance', 'Donor_Tax_Profiles', targetMemberId, 'UPDATE', '更新奉獻收據報稅偏好（證號已脫敏）');
  return { member_id: targetMemberId, receipt_pref: record.receipt_pref };
}

function handleIssueOfferingReceipt_(actor, payload) {
  requireRole_(actor, ['FINANCE_CLERK', 'FINANCE_REVIEWER']);
  const finDb = openDb_('DB_FINANCE_ID');
  const year = String(payload.fiscal_year || todayIso_().slice(0, 4));
  const memberId = String(payload.member_id || '');
  if (!memberId || memberId === 'ANON') throw new Error('INVALID_DONOR_FOR_RECEIPT');

  const lockedBatchMap = {};
  sheetToObjects_(finDb.getSheetByName('Offering_Batches')).forEach(function(b) {
    if (b.status === 'LOCKED' && String(b.offering_date).indexOf(year) === 0) {
      lockedBatchMap[b.batch_id] = b.offering_date;
    }
  });

  const itemSheet = finDb.getSheetByName('Offering_Items');
  const targetItems = sheetToObjects_(itemSheet).filter(function(i) {
    return i.member_id === memberId && lockedBatchMap[i.batch_id] && !i.receipt_id;
  });
  if (targetItems.length === 0) throw new Error('NO_UNISSUED_OFFERINGS: 該年度查無尚未開立收據的已鎖帳奉獻');

  const byFund = {};
  let grandTotal = 0;
  targetItems.forEach(function(i) {
    const amt = Number(i.amount) || 0;
    byFund[i.fund_code] = (byFund[i.fund_code] || 0) + amt;
    grandTotal += amt;
  });
  if (grandTotal <= 0) throw new Error('NON_POSITIVE_RECEIPT_TOTAL');

  const member = getMemberById_(memberId) || { full_name: targetItems[0].donor_name, email: '' };
  const taxProfile = findRowObj_(finDb.getSheetByName('Donor_Tax_Profiles'), 'member_id', memberId) || {};
  const donorTitle = taxProfile.tax_receipt_name || member.full_name;
  const receiptId = generateId_('REC');
  const rocYear = Number(year) - 1911;

  const fundRowsHtml = Object.keys(byFund).filter(function(k) { return byFund[k] !== 0; }).map(function(k) {
    return '<tr><td style="padding:8px;border:1px solid #333;">' + (FUND_LABELS[k] || k) +
      '</td><td style="padding:8px;border:1px solid #333;text-align:right;">NT$ ' +
      Number(byFund[k]).toLocaleString('zh-TW') + '</td></tr>';
  }).join('');

  const html =
    '<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><style>' +
    'body{font-family:"Noto Sans TC","Microsoft JhengHei",sans-serif;color:#1C252C;padding:32px;line-height:1.6;}' +
    'h1{text-align:center;font-size:22px;margin:0 0 4px;} .sub{text-align:center;font-size:15px;margin:0 0 20px;letter-spacing:4px;}' +
    'table{width:100%;border-collapse:collapse;margin:16px 0;} .meta td{padding:6px 4px;font-size:14px;}' +
    '.sign{margin-top:36px;display:flex;justify-content:space-between;font-size:14px;}' +
    '</style></head><body>' +
    '<h1>台灣基督長老教會 瑪家教會</h1><div class="sub">奉 獻 證 明 收 據</div>' +
    '<table class="meta"><tr><td><strong>收據編號：</strong>' + receiptId + '</td><td style="text-align:right;"><strong>開立日期：</strong>民國 ' + rocYear + ' 年度（' + todayIso_() + '）</td></tr>' +
    '<tr><td><strong>奉獻者姓名：</strong>' + donorTitle + '</td><td style="text-align:right;"><strong>身分證字號／統編：</strong>' + (taxProfile.national_id || '（未登錄）') + '</td></tr></table>' +
    '<table><thead><tr style="background:#F2EFE9;"><th style="padding:8px;border:1px solid #333;text-align:left;">奉獻科目</th><th style="padding:8px;border:1px solid #333;text-align:right;">金額（新台幣）</th></tr></thead>' +
    '<tbody>' + fundRowsHtml + '<tr><td style="padding:10px 8px;border:1px solid #333;font-weight:bold;">合計金額（大寫：' + numberToZhUpper_(grandTotal) + '）</td>' +
    '<td style="padding:10px 8px;border:1px solid #333;text-align:right;font-weight:bold;">NT$ ' + grandTotal.toLocaleString('zh-TW') + '</td></tr></tbody></table>' +
    '<p style="font-size:12px;color:#45505B;">茲收到台端上述年度奉獻款項，特立此據為憑。本收據可供綜合所得稅列舉扣除申報使用。</p>' +
    '<div class="sign"><span>教會印信：＿＿＿＿＿＿</span><span>主任牧師：＿＿＿＿＿＿</span><span>財務／經手：＿＿＿＿＿＿</span></div>' +
    '</body></html>';

  const pdfBlob = Utilities.newBlob(html, MimeType.HTML, receiptId + '.html').getAs(MimeType.PDF);
  pdfBlob.setName('瑪家教會奉獻收據_' + year + '_' + donorTitle + '_' + receiptId + '.pdf');

  const folderId = PropertiesService.getScriptProperties().getProperty('RECEIPTS_FOLDER_ID');
  const pdfFile = DriveApp.getFolderById(folderId).createFile(pdfBlob);

  targetItems.forEach(function(i) {
    updateRowByKey_(itemSheet, 'item_id', i.item_id, { receipt_id: receiptId });
  });

  let emailedAt = '';
  if (payload.send_email && member.email && taxProfile.delivery_pref !== 'PAPER') {
    MailApp.sendEmail(
      member.email,
      '【瑪家教會】' + year + ' 年度奉獻證明收據（' + receiptId + '）',
      donorTitle + ' 弟兄／姊妹平安：\n\n感謝您過去一年對瑪家教會事工的擺上與奉獻！附件為您的 ' +
      year + ' 年度奉獻證明收據 PDF，可供報稅使用。願主加倍賜福您與您的家庭！',
      { attachments: [pdfBlob] }
    );
    emailedAt = nowIso_();
  }

  appendObject_(finDb.getSheetByName('Receipts_Log'), {
    receipt_id: receiptId,
    fiscal_year: year,
    member_id: memberId,
    receipt_type: payload.receipt_type || 'ANNUAL',
    total_amount: grandTotal,
    pdf_drive_file_id: pdfFile.getId(),
    issued_at: nowIso_(),
    emailed_at: emailedAt,
    status: 'VALID',
    void_reason: ''
  });

  writeAuditLog_(actor, 'DB_Finance', 'Receipts_Log', receiptId, 'CREATE', '開立奉獻收據 PDF，對象=' + memberId + ', 寄信=' + Boolean(emailedAt));
  return { receipt_id: receiptId, pdf_drive_file_id: pdfFile.getId(), emailed_at: emailedAt };
}

function handleExportTaxCsv_(actor, payload) {
  requireRole_(actor, ['FINANCE_CLERK', 'FINANCE_REVIEWER']);
  const year = String(payload.fiscal_year || todayIso_().slice(0, 4));
  const finDb = openDb_('DB_FINANCE_ID');

  const receipts = sheetToObjects_(finDb.getSheetByName('Receipts_Log')).filter(function(r) {
    return String(r.fiscal_year) === year && r.status === 'VALID';
  });
  const taxMap = {};
  sheetToObjects_(finDb.getSheetByName('Donor_Tax_Profiles')).forEach(function(t) { taxMap[t.member_id] = t; });

  const lines = ['年度,收據編號,奉獻人姓名,身分證字號或統編,捐贈總金額,開立日期'];
  receipts.forEach(function(r) {
    const tax = taxMap[r.member_id] || {};
    const m = getMemberById_(r.member_id);
    const name = tax.tax_receipt_name || (m ? m.full_name : r.member_id);
    lines.push([
      year, r.receipt_id, '"' + name + '"', tax.national_id || '', r.total_amount, String(r.issued_at).slice(0, 10)
    ].join(','));
  });

  writeAuditLog_(actor, 'DB_Finance', 'Receipts_Log', 'TAX_CSV_' + year, 'UPDATE', '匯出年度國稅局報稅清冊，總筆數=' + receipts.length);
  return { filename: '瑪家教會_' + year + '_綜所稅捐贈申報清冊.csv', csv: '\uFEFF' + lines.join('\n') };
}

function handleRecordExpense_(actor, payload) {
  requireRole_(actor, ['FINANCE_CLERK', 'FINANCE_REVIEWER']);
  const finDb = openDb_('DB_FINANCE_ID');
  const amt = Math.round(Number(payload.amount) || 0);
  if (amt <= 0) throw new Error('INVALID_EXPENSE_AMOUNT');

  const ledgerId = generateId_('LDG');
  const txDate = String(payload.tx_date || todayIso_());
  appendObject_(finDb.getSheetByName('Accounting_Ledger'), {
    ledger_id: ledgerId,
    tx_date: txDate,
    tx_type: 'EXPENSE',
    account_code: String(payload.account_code || 'GENERAL_EXPENSE'),
    committee_id: payload.committee_id || '',
    ref_event_id: payload.ref_event_id || '',
    asset_id: payload.asset_id || '',
    description: String(payload.description || '').trim(),
    amount: amt,
    voucher_drive_id: payload.voucher_drive_id || '',
    approved_by: actor.memberId,
    status: 'PAID'
  });

  if (payload.committee_id) {
    recalcCommitteeBudget_(finDb, txDate.slice(0, 4), payload.committee_id);
  }

  writeAuditLog_(actor, 'DB_Finance', 'Accounting_Ledger', ledgerId, 'CREATE', '登錄支出核銷，委員會=' + (payload.committee_id || '無'));
  return { ledger_id: ledgerId };
}

function handleGetCommitteeBudgets_(actor, payload) {
  requireRole_(actor, ['ADMIN', 'PASTOR', 'FINANCE_CLERK', 'FINANCE_REVIEWER', 'COMMITTEE_CHAIR']);
  const year = String(payload.fiscal_year || todayIso_().slice(0, 4));
  const finDb = openDb_('DB_FINANCE_ID');
  const budgets = sheetToObjects_(finDb.getSheetByName('Committee_Budgets')).filter(function(b) {
    return String(b.fiscal_year) === year;
  });

  const canViewAll = actor.roles.some(function(r) {
    return ['ADMIN', 'PASTOR', 'FINANCE_CLERK', 'FINANCE_REVIEWER'].indexOf(r) !== -1;
  });
  if (canViewAll) return budgets;

  const myCommittees = sheetToObjects_(openDb_('DB_OPERATIONS_ID').getSheetByName('Committee_Members'))
    .filter(function(c) { return c.member_id === actor.memberId && toBool_(c.is_active) && c.position === 'CHAIR'; })
    .map(function(c) { return c.committee_id; });

  return budgets.filter(function(b) { return myCommittees.indexOf(b.committee_id) !== -1; });
}

function handleGetMonthlyFinanceSummary_(actor, payload) {
  requireRole_(actor, ['PASTOR', 'ADMIN', 'FINANCE_CLERK', 'FINANCE_REVIEWER']);
  const monthPrefix = String(payload.year_month || todayIso_().slice(0, 7));
  const finDb = openDb_('DB_FINANCE_ID');

  const lockedBatches = {};
  sheetToObjects_(finDb.getSheetByName('Offering_Batches')).forEach(function(b) {
    if (b.status === 'LOCKED' && String(b.offering_date).indexOf(monthPrefix) === 0) {
      lockedBatches[b.batch_id] = true;
    }
  });

  const incomeByFund = {};
  let totalIncome = 0;
  sheetToObjects_(finDb.getSheetByName('Offering_Items')).forEach(function(i) {
    if (!lockedBatches[i.batch_id]) return;
    const amt = Number(i.amount) || 0;
    incomeByFund[i.fund_code] = (incomeByFund[i.fund_code] || 0) + amt;
    totalIncome += amt;
  });

  const expenseByAccount = {};
  let totalExpense = 0;
  sheetToObjects_(finDb.getSheetByName('Accounting_Ledger')).forEach(function(l) {
    if (l.tx_type !== 'EXPENSE' || String(l.tx_date).indexOf(monthPrefix) !== 0) return;
    const amt = Number(l.amount) || 0;
    expenseByAccount[l.account_code] = (expenseByAccount[l.account_code] || 0) + amt;
    totalExpense += amt;
  });

  return {
    year_month: monthPrefix,
    total_income: totalIncome,
    total_expense: totalExpense,
    net_balance: totalIncome - totalExpense,
    income_by_fund: incomeByFund,
    expense_by_account: expenseByAccount
  };
}

function recalcCommitteeBudget_(finDb, fiscalYear, committeeId) {
  const budgetSheet = finDb.getSheetByName('Committee_Budgets');
  const budgets = sheetToObjects_(budgetSheet);
  const target = budgets.filter(function(b) {
    return String(b.fiscal_year) === String(fiscalYear) && b.committee_id === committeeId;
  })[0];
  if (!target) return;

  const spent = sheetToObjects_(finDb.getSheetByName('Accounting_Ledger'))
    .filter(function(l) {
      return l.tx_type === 'EXPENSE' && l.committee_id === committeeId && String(l.tx_date).indexOf(fiscalYear) === 0;
    })
    .reduce(function(acc, cur) { return acc + (Number(cur.amount) || 0); }, 0);

  updateRowByKey_(budgetSheet, 'budget_id', target.budget_id, {
    spent_amount: spent,
    remaining_amount: (Number(target.allocated_amount) || 0) - spent,
    updated_at: nowIso_()
  });
}

function numberToZhUpper_(num) {
  const digits = ['零', '壹', '貳', '參', '肆', '伍', '陸', '柒', '捌', '玖'];
  const units = ['', '拾', '佰', '仟'];
  const bigUnits = ['', '萬', '億'];
  let n = Math.floor(Math.abs(Number(num) || 0));
  if (n === 0) return '新台幣零元整';

  let res = '';
  let sectionIdx = 0;
  while (n > 0) {
    let section = n % 10000;
    let secStr = '';
    let zeroFlag = false;
    for (let i = 0; i < 4 && section > 0; i++) {
      const d = section % 10;
      if (d === 0) {
        if (!zeroFlag && secStr) secStr = '零' + secStr;
        zeroFlag = true;
      } else {
        secStr = digits[d] + units[i] + secStr;
        zeroFlag = false;
      }
      section = Math.floor(section / 10);
    }
    if (secStr) res = secStr + bigUnits[sectionIdx] + res;
    n = Math.floor(n / 10000);
    sectionIdx++;
  }
  return '新台幣' + res.replace(/零+/g, '零').replace(/零$/, '') + '元整';
}
