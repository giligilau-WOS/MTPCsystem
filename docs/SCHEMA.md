# 瑪家教會教務管理系統 — 四檔實體隔離資料庫 Schema（共 31 張分頁）

本系統採 **四份實體獨立 Google Sheets** 隔離設計，將一般教務運作、牧養機密與奉獻財務徹底分庫存放。

## 全系統工程規範
1. **文字前綴主鍵（PK）**：所有 ID 強制帶英文前綴（`MEM-`、`FAM-`、`BKG-`、`LON-`、`BAT-` 等）並鎖定純文字 `@` 格式，避免去零或轉成日期。
2. **統一 ISO 時間**：日期為 `YYYY-MM-DD`，日期時間為 `YYYY-MM-DD HH:mm`（`Asia/Taipei`）。
3. **軟刪除與不可刪改**：不直接刪除試算表資料列；財務鎖帳明細嚴禁修改，有誤僅能新增負數 `REVERSAL` 沖銷分錄。
4. **報稅證號物理隔離**：身分證字號與統編僅存於 `DB_Finance.Donor_Tax_Profiles`，不出現於會友庫與稽核日誌。

---

## 檔案一：`DB_Member`（4 張分頁｜中敏感度）
- **`Families`**：`family_id` (PK), `family_name`, `head_member_id`, `address`, `home_phone`, `pastoral_zone`, `is_active`, `updated_at`
- **`Members`**：`member_id` (PK), `family_id`, `family_role`, `full_name`, `gender`, `birth_date`, `mobile`, `email`, `church_status`, `church_title`, `baptism_date`, `cell_group_id`, `service_tags`, `updated_at`
- **`Cell_Groups`**：`group_id` (PK), `group_name`, `leader_member_id`, `meeting_schedule`, `is_active`
- **`User_Auth`**：`auth_email` (PK), `member_id`, `roles`, `scope_ids`, `last_login_at`, `is_active`

## 檔案二：`DB_Pastoral`（3 張分頁｜極高敏感度）
- **`Group_Attendance`**：`att_id` (PK), `meeting_date`, `meeting_type`, `group_id`, `member_id`, `status`, `recorded_by`
- **`Pastoral_Notes`**（嚴格限 `PASTOR` 角色讀寫）：`note_id` (PK), `member_id`, `family_id`, `visit_date`, `category`, `content`, `ref_event_id`, `followup_date`, `followup_status`, `author_member_id`
- **`Prayer_Requests`**：`prayer_id` (PK), `member_id`, `privacy_level`, `content`, `status`, `created_at`

## 檔案三：`DB_Finance`（6 張分頁｜極高敏感度）
- **`Offering_Batches`**：`batch_id` (PK), `offering_date`, `batch_title`, `total_amount`, `item_count`, `entered_by`, `reviewed_by`, `status`, `locked_at`
- **`Offering_Items`**：`item_id` (PK), `batch_id`, `member_id`, `donor_name`, `fund_code`, `amount`, `payment_method`, `ref_event_id`, `entry_type`, `ref_item_id`, `receipt_id`, `note`
- **`Donor_Tax_Profiles`**：`member_id` (PK), `tax_receipt_name`, `national_id`, `receipt_pref`, `delivery_pref`
- **`Receipts_Log`**：`receipt_id` (PK), `fiscal_year`, `member_id`, `receipt_type`, `total_amount`, `pdf_drive_file_id`, `issued_at`, `emailed_at`, `status`, `void_reason`
- **`Committee_Budgets`**：`budget_id` (PK), `fiscal_year`, `committee_id`, `allocated_amount`, `spent_amount`, `remaining_amount`, `updated_at`
- **`Accounting_Ledger`**：`ledger_id` (PK), `tx_date`, `tx_type`, `account_code`, `committee_id`, `ref_event_id`, `asset_id`, `description`, `amount`, `voucher_drive_id`, `approved_by`, `status`

## 檔案四：`DB_Operations`（18 張分頁｜低～中敏感度）
### A. 場地與財物借用（4 張）
- **`Venues`**：`venue_id`, `name`, `capacity`, `fixed_facilities`, `requires_approval`, `is_active`
- **`Assets_Catalog`**：`asset_id`, `asset_code`, `category`, `name`, `tracking_mode` (`SERIALIZED`/`QUANTITY`), `total_qty`, `usable_qty`, `custodian_committee_id`, `storage_location`, `allow_external_loan`, `condition_status`, `note`
- **`Bookings`**：`booking_id`, `venue_id`, `applicant_member_id`, `committee_id`, `session_id`, `title`, `start_datetime`, `end_datetime`, `priority_level`, `status`, `gcal_event_id`, `approved_by`, `updated_at`
- **`Asset_Loans`**：`loan_id`, `asset_id`, `qty_requested`, `applicant_member_id`, `committee_id`, `linked_booking_id`, `session_id`, `usage_scope`, `external_location`, `pickup_datetime`, `due_return_datetime`, `actual_checkout_at`, `checkout_by`, `actual_return_at`, `return_checked_by`, `return_condition`, `damage_note`, `linked_repair_task_id`, `status`

### B. 每週事奉排班（3 張）
- **`Weekly_Roster`**：`roster_id`, `service_date`, `service_slot`, `session_id`, `role_name`, `member_id`, `count_in_quota`, `status`, `reminded_at`
- **`Unavailable_Dates`**：`unavail_id`, `member_id`, `start_date`, `end_date`, `reason_note`
- **`Swap_Requests`**：`swap_id`, `roster_id`, `from_member_id`, `to_member_id`, `status`, `created_at`, `resolved_at`

### C. 各委員會工作管理（4 張）
- **`Committees`**：`committee_id`, `name`, `description`, `drive_folder_id`, `is_active`
- **`Committee_Members`**：`cm_id`, `term_year`, `committee_id`, `member_id`, `position`, `is_active`
- **`Meeting_Minutes`**：`minute_id`, `committee_id`, `meeting_date`, `attendee_ids`, `summary`, `doc_drive_url`, `recorded_by`
- **`Committee_Tasks`**：`task_id`, `committee_id`, `minute_id`, `title`, `owner_member_id`, `due_date`, `status`, `linked_booking_id`

### D. 婚喪喜慶臨時聚會引擎（3 張）
- **`Special_Events`**：`event_id`, `category`, `title`, `family_id`, `lead_contact_id`, `status`, `wrapup_flags`
- **`Event_Sessions`**：`session_id`, `event_id`, `session_title`, `start_datetime`, `end_datetime`, `location_type`, `venue_id`, `external_address`, `map_url`
- **`Roster_Templates`**：`template_id`, `category`, `default_sessions`, `default_roles`, `default_assets`

### E. 長執負擔評估、預計算快取與系統稽核（4 張）
- **`Workload_Weights`**：`weight_id`, `source_type`, `item_key`, `base_points`, `stress_multiplier`, `buffer_days`
- **`Member_Capacity`**：`member_id`, `capacity_ratio`, `sabbatical_until`, `private_note`, `updated_by`, `updated_at`
- **`Workload_Summary`**（單人即時＋每日 03:00 全量重算快取）：`member_id`, `member_name`, `service_tags`, `committee_pts`, `weekly_pts_30d`, `special_weighted_pts`, `total_score`, `effective_cap`, `load_pct`, `consecutive_weeks`, `traffic_light`, `last_computed_at`
- **`Audit_Log`**（唯加脫敏稽核日誌）：`log_id`, `timestamp`, `actor_email`, `actor_role`, `db_zone`, `target_table`, `target_id`, `action_type`, `diff_summary`
