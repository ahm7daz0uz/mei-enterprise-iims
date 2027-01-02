(function () {
  const mount = document.getElementById("modalsMountOps");
  if (!mount) return;

  mount.innerHTML = `
    <div class="modal-overlay" id="changePinModal" onclick="if(event.target===this) closeModal('changePinModal')">
      <div class="modal-box modal-sm">
        <div class="modal-header">
          <h3 class="card-title">🔑 تغيير رمز الدخول الشخصي (PIN)</h3>
          <button type="button" class="modal-close" onclick="closeModal('changePinModal')">×</button>
        </div>
        <div id="changePinAlert" class="alert-box alert-error"></div>
        <form onsubmit="submitChangePin(event)">
          <div class="form-group">
            <label for="oldPinInput">رمز الدخول الحالي:</label>
            <input type="password" id="oldPinInput" inputmode="numeric" required placeholder="أدخل رمز الدخول الحالي..." autocomplete="current-password">
          </div>
          <div class="form-group">
            <label for="newPinInput">رمز الدخول الجديد (4 رموز على الأقل بدون مسافات):</label>
            <input type="password" id="newPinInput" inputmode="numeric" required placeholder="أدخل رمز الدخول الجديد..." autocomplete="new-password">
          </div>
          <div class="form-group">
            <label for="confirmPinInput">تأكيد رمز الدخول الجديد:</label>
            <input type="password" id="confirmPinInput" inputmode="numeric" required placeholder="أعد إدخال رمز الدخول الجديد..." autocomplete="new-password">
          </div>
          <div style="display:flex; gap:10px; justify-content:flex-end;">
            <button type="button" class="btn btn-outline" onclick="closeModal('changePinModal')">إلغاء</button>
            <button type="submit" class="btn btn-primary" id="btnSubmitChangePin">✅ حفظ الرمز الجديد</button>
          </div>
        </form>
      </div>
    </div>

    <div class="modal-overlay" id="systemHealthModal" onclick="if(event.target===this) closeModal('systemHealthModal')">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--success);">🟢 مراقبة المتصلين حالياً وكوتة جوجل اليومية</h3>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-success btn-sm" onclick="refreshSystemHealth()">🔄 تحديث لحظي</button>
            <button type="button" class="modal-close" onclick="closeModal('systemHealthModal')">×</button>
          </div>
        </div>
        <div id="healthAlert" class="alert-box alert-error"></div>
        <div class="health-kpi-grid" id="healthKpiGrid"></div>
        <div class="quota-panel" id="quotaPanel">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <strong style="color:var(--primary-blue); font-size:14px;">📊 استهلاك كوتة التشغيل اليومية التقديرية (Apps Script)</strong>
            <span id="quotaSummaryText" style="font-size:12.5px; font-weight:800; color:var(--primary-blue);"></span>
          </div>
          <div class="quota-bar-track">
            <div class="quota-bar-fill fill-ok" id="quotaBarFill"></div>
          </div>
          <div class="quota-stats-row" id="quotaStatsRow"></div>
          <div style="font-size:11.5px; color:var(--text-muted); margin-top:8px; line-height:1.55;">
            يتم قياس الزمن التنفيذي الفعلي لكل طلب على الخادم مقارنةً بسقف 90 دقيقة تشغيل يومياً (يتصفّر تلقائياً منتصف ليل القاهرة).
          </div>
        </div>
        <div style="font-size:14px; font-weight:800; color:var(--primary-blue); margin-bottom:8px;">👥 حالة اتصال المستخدمين</div>
        <div class="table-wrap">
          <table class="table-compact">
            <thead>
              <tr>
                <th>المستخدم</th>
                <th>المسمى الوظيفي</th>
                <th style="text-align:center;">الحالة</th>
                <th style="text-align:center;">الشاشة المفتوحة</th>
                <th style="text-align:center;">آخر ظهور</th>
              </tr>
            </thead>
            <tbody id="healthUsersBody"></tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="centralAuditModal" onclick="if(event.target===this) closeModal('centralAuditModal')">
      <div class="modal-box modal-xl">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--primary-blue);">🛡️ سجل التدقيق والعمليات المركزي — مسؤول النظام</h3>
          <div class="header-actions">
            <button type="button" class="btn btn-outline btn-sm" id="btnLoadOlderAuditModal" style="display:none;" onclick="loadOlderHistoryData()">📥 تحميل السجل الأقدم</button>
            <button type="button" class="btn btn-excel btn-sm" data-excel-export="bulk" onclick="exportCentralAuditExcel()">📊 تصدير سجل التدقيق Excel</button>
            <button type="button" class="modal-close" onclick="closeModal('centralAuditModal')">×</button>
          </div>
        </div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="centralAuditSearch" placeholder="ابحث برقم المستند، المرجع، العملية، اسم الموظف، الحالة، أو الملاحظات..." oninput="onCentralAuditFilterChange()">
        </div>

        <div class="filters-grid">
          <div class="form-group">
            <label for="centralAuditUser">المستخدم:</label>
            <select id="centralAuditUser" onchange="renderCentralAuditTable()">
              <option value="">جميع المستخدمين</option>
            </select>
          </div>
          <div class="form-group">
            <label for="centralAuditDiv">القطاع:</label>
            <select id="centralAuditDiv" onchange="renderCentralAuditTable()">
              <option value="">الكل</option>
              <option value="Nefertity">Nefertity</option>
              <option value="MEi">MEi</option>
              <option value="مشترك">مشترك</option>
              <option value="ALL">عام (النظام)</option>
            </select>
          </div>
          <div class="form-group">
            <label for="centralAuditDateFrom">من تاريخ:</label>
            <input type="date" id="centralAuditDateFrom" onchange="renderCentralAuditTable()">
          </div>
          <div class="form-group">
            <label for="centralAuditDateTo">إلى تاريخ:</label>
            <input type="date" id="centralAuditDateTo" onchange="renderCentralAuditTable()">
          </div>
          <div class="form-group" style="display:flex; align-items:flex-end;">
            <button type="button" class="btn btn-outline btn-block" onclick="resetCentralAuditFilters()">🔄 مسح الفلاتر</button>
          </div>
        </div>

        <div style="margin-bottom:10px; font-size:13px; color:var(--text-muted); font-weight:700;" id="centralAuditSummary">إجمالي العمليات: 0</div>

        <div class="table-wrap" style="max-height:54vh; overflow-y:auto;">
          <table class="table-compact">
            <thead>
              <tr>
                <th>التاريخ والوقت</th>
                <th>المستند / المرجع</th>
                <th style="text-align:center;">القطاع</th>
                <th>العملية</th>
                <th style="text-align:center;">الحالة</th>
                <th>المستخدم والدور</th>
                <th>الملاحظات</th>
              </tr>
            </thead>
            <tbody id="centralAuditBody"></tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="adminSettingsModal">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--primary-blue);">⚙️ لوحة تحكم وصلاحيات المنظومة — مسؤول النظام</h3>
          <button type="button" class="modal-close" onclick="closeModal('adminSettingsModal')">×</button>
        </div>
        <div id="adminSetAlert" class="alert-box alert-error"></div>

        <div class="admin-section-box">
          <div class="admin-section-title">💰 1. سعر البيع المبدئي للإدارة المالية</div>
          <div class="toggle-switch-row">
            <div>
              <div style="font-size:13.5px; font-weight:800; color:var(--primary-blue);">إظهار سعر البيع المبدئي في جرد الإدارة المالية</div>
              <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">عند الإيقاف يُخفى العمود تماماً عن جميع حسابات الإدارة المالية</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="chkFinShowInitPrice" checked onchange="updateAdminSettingsPreview()">
              <span class="slider"></span>
            </label>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label for="inputFinPriceRatio">نسبة التسعير المبدئي للتكلفة (سعر البيع المبدئي = التكلفة ÷ النسبة):</label>
            <div class="ratio-bar" id="finSetRatioBar">
              <button type="button" class="pill-btn" data-ratio="0.50" onclick="setFinPricingRatioPreset(0.50)">0.50</button>
              <button type="button" class="pill-btn" data-ratio="0.65" onclick="setFinPricingRatioPreset(0.65)">0.65</button>
              <button type="button" class="pill-btn" data-ratio="0.70" onclick="setFinPricingRatioPreset(0.70)">0.70</button>
              <button type="button" class="pill-btn" data-ratio="0.75" onclick="setFinPricingRatioPreset(0.75)">0.75</button>
              <button type="button" class="pill-btn" data-ratio="0.80" onclick="setFinPricingRatioPreset(0.80)">0.80</button>
            </div>
            <input type="number" id="inputFinPriceRatio" min="0.06" max="2" step="0.01" value="0.75" oninput="updateAdminSettingsPreview()">
            <div class="fin-preview-box" id="finSetPreviewBox"></div>
          </div>
        </div>

        <div class="admin-section-box">
          <div class="admin-section-title">🔒 2. التحكم في ظهور التكلفة لإدارة المبيعات</div>
          <div class="toggle-switch-row" style="margin-bottom:0;">
            <div>
              <div style="font-size:13.5px; font-weight:800; color:var(--primary-blue);">إظهار عمود وقيم التكلفة (EGP) لمديري المبيعات</div>
              <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">عند الإيقاف تُحجب التكلفة على مستوى الخادم عن المبيعات في الجرد والفواتير وعروض الأسعار</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="chkShowCostToSales" checked>
              <span class="slider"></span>
            </label>
          </div>
        </div>

        <div class="admin-section-box">
          <div class="admin-section-title">🏷️ 3. صلاحية طلبات وعروض الأسعار لمديري المبيعات</div>
          <div class="admin-radio-list">
            <label class="admin-radio-item">
              <input type="radio" name="salesPrqModeRadio" value="receive_only" checked>
              <div>
                <div class="admin-radio-title">استقبال وتسعير فقط</div>
                <div class="admin-radio-desc">تستقبل المبيعات طلبات المالية وتعتمد تسعيرها (الوضع الافتراضي).</div>
              </div>
            </label>
            <label class="admin-radio-item">
              <input type="radio" name="salesPrqModeRadio" value="send_only">
              <div>
                <div class="admin-radio-title">إرسال طلبات تسعير فقط</div>
                <div class="admin-radio-desc">ترسل المبيعات طلبات تسعير لمسؤول النظام دون صلاحية التسعير.</div>
              </div>
            </label>
            <label class="admin-radio-item">
              <input type="radio" name="salesPrqModeRadio" value="both">
              <div>
                <div class="admin-radio-title">إرسال واستقبال معاً</div>
                <div class="admin-radio-desc">تتمكن المبيعات من إرسال طلبات تسعير واستقبال وتسعير الطلبات الواردة.</div>
              </div>
            </label>
            <label class="admin-radio-item">
              <input type="radio" name="salesPrqModeRadio" value="admin_only">
              <div>
                <div class="admin-radio-title">حصري لمسؤول النظام فقط</div>
                <div class="admin-radio-desc">إيقاف إصدار وتسعير عروض الأسعار عن المبيعات وحصرها بمسؤول النظام مع خيارات التوجيه.</div>
              </div>
            </label>
          </div>
        </div>

        <div class="admin-section-box">
          <div class="admin-section-title">⏱️ 4. مدة المزامنة التلقائية والمطبوعات</div>
          <div class="form-group">
            <label for="inputAutoSyncSec">الفاصل الزمني للفحص التلقائي للتحديثات والإشعارات (من 10 إلى 300 ثانية):</label>
            <div class="ratio-bar" id="autoSyncPresetBar">
              <button type="button" class="pill-btn" data-sec="10" onclick="setAutoSyncPreset(10)">10 ثوانٍ</button>
              <button type="button" class="pill-btn" data-sec="15" onclick="setAutoSyncPreset(15)">15 ثانية</button>
              <button type="button" class="pill-btn" data-sec="30" onclick="setAutoSyncPreset(30)">30 ثانية</button>
              <button type="button" class="pill-btn" data-sec="45" onclick="setAutoSyncPreset(45)">45 ثانية</button>
              <button type="button" class="pill-btn" data-sec="60" onclick="setAutoSyncPreset(60)">60 ثانية</button>
            </div>
            <input type="number" id="inputAutoSyncSec" min="10" max="300" step="1" value="15" oninput="highlightAutoSyncPresets()">
          </div>
          <div class="toggle-switch-row" style="margin-bottom:0;">
            <div>
              <div style="font-size:13.5px; font-weight:800; color:var(--primary-blue);">إظهار «كود المنتج القديم» افتراضياً في المطبوعات والـ PDF والـ Excel</div>
              <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">يمكن للمستخدم أيضاً التبديل الفوري لإظهاره أو إخفائه داخل شاشة معاينة كل مستند</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="chkShowOldCodeDefault" checked>
              <span class="slider"></span>
            </label>
          </div>
        </div>

        <div class="admin-section-box">
          <div class="admin-section-head-row">
            <div class="admin-section-title" style="margin:0;">📊 5. التحكم في صلاحية تصدير ملفات Excel حسب الوظيفة</div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn btn-success btn-xs" onclick="setAllExcelExportPermissions(true)">✅ تفعيل الكل</button>
              <button type="button" class="btn btn-danger btn-xs" onclick="setAllExcelExportPermissions(false)">⛔ إيقاف الكل</button>
            </div>
          </div>
          <div style="font-size:12px; color:var(--text-muted); margin-bottom:10px; line-height:1.55;">
            يمكنك التحكم بشكل مستقل لكل وظيفة بين <strong>تصدير المستندات الفردية</strong> (إذن / فاتورة / عرض سعر / تقرير) و<strong>التقارير الجماعية</strong> (الجرد / النواقص / الأرشيف / السجلات) دون التأثير على PDF أو الطباعة. مسؤول النظام يحتفظ بالصلاحية دائماً.
          </div>

          <div class="excel-perms-grid">
            <div class="excel-perm-card">
              <div class="excel-perm-card-title">📦 إدارة المخازن</div>
              <div class="excel-perm-row">
                <div>
                  <div class="excel-perm-lbl">المستندات الفردية</div>
                  <div class="excel-perm-sub">أذونات التسليم والإضافة والمرتجع</div>
                </div>
                <label class="switch switch-sm">
                  <input type="checkbox" id="chkExcelWarehouseDocs" checked>
                  <span class="slider"></span>
                </label>
              </div>
              <div class="excel-perm-row">
                <div>
                  <div class="excel-perm-lbl">الجرد والتقارير الجماعية</div>
                  <div class="excel-perm-sub">الجرد الكامل، النواقص، سجل الأرشيف</div>
                </div>
                <label class="switch switch-sm">
                  <input type="checkbox" id="chkExcelWarehouseBulk" checked>
                  <span class="slider"></span>
                </label>
              </div>
            </div>

            <div class="excel-perm-card">
              <div class="excel-perm-card-title">🧾 إدارة المبيعات</div>
              <div class="excel-perm-row">
                <div>
                  <div class="excel-perm-lbl">المستندات الفردية</div>
                  <div class="excel-perm-sub">الفواتير وعروض الأسعار الفردية</div>
                </div>
                <label class="switch switch-sm">
                  <input type="checkbox" id="chkExcelSalesDocs" checked>
                  <span class="slider"></span>
                </label>
              </div>
              <div class="excel-perm-row">
                <div>
                  <div class="excel-perm-lbl">الجرد والتقارير الجماعية</div>
                  <div class="excel-perm-sub">الجرد، النواقص، سجل الفواتير والعروض</div>
                </div>
                <label class="switch switch-sm">
                  <input type="checkbox" id="chkExcelSalesBulk" checked>
                  <span class="slider"></span>
                </label>
              </div>
            </div>

            <div class="excel-perm-card">
              <div class="excel-perm-card-title">💼 الإدارة المالية</div>
              <div class="excel-perm-row">
                <div>
                  <div class="excel-perm-lbl">المستندات الفردية</div>
                  <div class="excel-perm-sub">الفواتير وعروض الأسعار الفردية</div>
                </div>
                <label class="switch switch-sm">
                  <input type="checkbox" id="chkExcelFinanceDocs" checked>
                  <span class="slider"></span>
                </label>
              </div>
              <div class="excel-perm-row">
                <div>
                  <div class="excel-perm-lbl">الجرد والتقارير الجماعية</div>
                  <div class="excel-perm-sub">الجرد، فواتير إجمالي وتفصيلي</div>
                </div>
                <label class="switch switch-sm">
                  <input type="checkbox" id="chkExcelFinanceBulk" checked>
                  <span class="slider"></span>
                </label>
              </div>
            </div>

            <div class="excel-perm-card">
              <div class="excel-perm-card-title">🧵 مسؤول إستهلاكات المفروشات</div>
              <div class="excel-perm-row">
                <div>
                  <div class="excel-perm-lbl">المستندات الفردية</div>
                  <div class="excel-perm-sub">تقارير الاستهلاك المعتمدة</div>
                </div>
                <label class="switch switch-sm">
                  <input type="checkbox" id="chkExcelConsumptionDocs" checked>
                  <span class="slider"></span>
                </label>
              </div>
              <div class="excel-perm-row">
                <div>
                  <div class="excel-perm-lbl">الجرد والتقارير الجماعية</div>
                  <div class="excel-perm-sub">جدول أصناف واستهلاكات المفروشات</div>
                </div>
                <label class="switch switch-sm">
                  <input type="checkbox" id="chkExcelConsumptionBulk" checked>
                  <span class="slider"></span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div style="display:flex; gap:10px; justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="closeModal('adminSettingsModal')">إلغاء</button>
          <button type="button" class="btn btn-primary" id="btnSaveAdminSettings" onclick="saveAdminSettings()">✅ حفظ وتطبيق الإعدادات</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="routePriceReqModal" onclick="if(event.target===this) closeModal('routePriceReqModal')">
      <div class="modal-box modal-sm">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--accent-prq);">🔀 توجيه عرض الأسعار للأقسام</h3>
          <button type="button" class="modal-close" onclick="closeModal('routePriceReqModal')">×</button>
        </div>
        <div id="routePrqAlert" class="alert-box alert-error"></div>
        <div id="routePrqSummary" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:8px; padding:12px 14px; margin-bottom:14px; font-size:13.5px; line-height:1.7;"></div>
        <div class="routing-box">
          <label class="check-row">
            <input type="checkbox" id="chkRoutePrqSales">
            <span>إظهار / إرسال عرض الأسعار لإدارة المبيعات</span>
          </label>
          <label class="check-row">
            <input type="checkbox" id="chkRoutePrqFinance">
            <span>إظهار / إرسال عرض الأسعار للإدارة المالية</span>
          </label>
        </div>
        <div style="display:flex; gap:10px; justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="closeModal('routePriceReqModal')">إلغاء</button>
          <button type="button" class="btn btn-teal" id="btnConfirmRoutePrq" onclick="confirmRoutePriceRequest()">✅ حفظ التوجيه</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="itemCardModal" onclick="if(event.target===this) closeModal('itemCardModal')">
      <div class="modal-box">
        <div class="modal-header">
          <h3 class="card-title">📋 كارت حركة الصنف التفصيلي</h3>
          <button type="button" class="modal-close" onclick="closeModal('itemCardModal')">×</button>
        </div>
        <div id="itemCardSummary" style="background:#f8fafc; padding:14px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:16px;"></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>رقم الإذن</th><th>النوع</th><th>التاريخ والوقت</th><th>الجهة / السبب</th><th>المسؤول</th>
                <th style="text-align:center;">قبل</th><th style="text-align:center;">الحركة</th><th style="text-align:center;">بعد</th>
              </tr>
            </thead>
            <tbody id="itemCardHistoryBody"></tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="singleAddModal" onclick="if(event.target===this) closeModal('singleAddModal')">
      <div class="modal-box modal-sm">
        <div class="modal-header">
          <h3 class="card-title" id="singleAddTitle">➕ إضافة كود سريع</h3>
          <button type="button" class="modal-close" onclick="closeModal('singleAddModal')">×</button>
        </div>
        <div id="singleAddAlert" class="alert-box alert-error"></div>

        <div class="autocomplete-wrap">
          <label for="singleAddInput">أدخل كود المنتج (الجديد أو القديم) أو ابحث بالوصف:</label>
          <input type="text" id="singleAddInput" placeholder="اكتب الكود أو امسح الباركود..." oninput="searchSingleAddItems()" onkeydown="handleSingleAddKey(event)" autocomplete="off">
          <div class="autocomplete-list" id="singleAddAcList"></div>
        </div>

        <div id="singleAddPreview" style="display:none; background:#f8fafc; border:1.5px solid var(--primary-blue); border-radius:8px; padding:12px 14px; margin-bottom:14px; font-size:13px;"></div>

        <div class="form-group" id="singleAddQtyWrap">
          <label for="singleAddQty">الكمية:</label>
          <input type="number" id="singleAddQty" min="1" step="any" value="1" onkeydown="if(event.key==='Enter'){ event.preventDefault(); confirmSingleAddCode(); }">
        </div>

        <div class="form-group" id="singleAddCostWrap" style="display:none;">
          <label for="singleAddCostInput">التكلفة المعتمدة (EGP — اختياري للتعديل):</label>
          <input type="number" id="singleAddCostInput" min="0" step="any" placeholder="التكلفة المسجلة تلقائياً..." onkeydown="if(event.key==='Enter'){ event.preventDefault(); confirmSingleAddCode(); }">
        </div>

        <div class="form-group" id="singleAddNoteWrap" style="display:none;">
          <label for="singleAddNoteInput">ملاحظة على المنتج (اختياري):</label>
          <input type="text" id="singleAddNoteInput" placeholder="أضف ملاحظة لمسؤول الاستهلاك..." onkeydown="if(event.key==='Enter'){ event.preventDefault(); confirmSingleAddCode(); }">
        </div>

        <div style="display:flex; gap:10px; justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="closeModal('singleAddModal')">إلغاء</button>
          <button type="button" class="btn btn-primary" id="btnConfirmSingleAdd" onclick="confirmSingleAddCode()">➕ إضافة للسلة</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="bulkAddModal" data-dirty-guard="1">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <h3 class="card-title" id="bulkAddTitle">📥 إضافة مجموعة أكواد دفعة واحدة</h3>
          <button type="button" class="modal-close" onclick="closeModal('bulkAddModal')">×</button>
        </div>
        <div id="bulkAddAlert" class="alert-box alert-error"></div>
        <div id="bulkAddHintBox" style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px; padding:12px 14px; font-size:13px; color:var(--primary-blue); margin-bottom:14px; line-height:1.7;">
          الصق قائمة الأكواد هنا (كل كود في سطر، أو انسخ عمودين من Excel: <strong>كود المنتج</strong> ثم <strong>الكمية</strong>).<br>
          يدعم النظام <strong>كود المنتج الجديد</strong> و<strong>كود المنتج القديم</strong> تلقائياً؛ وفي حال عدم كتابة كمية تُحتسب تلقائياً <strong>(1)</strong>.
        </div>
        <div class="form-group">
          <label for="bulkAddTextarea">قائمة الأكواد:</label>
          <textarea id="bulkAddTextarea" rows="7" placeholder="مثال:&#10;60702&#10;60703  5&#10;60604, 10" style="direction:ltr; text-align:right; font-family:monospace; font-size:14px;" oninput="previewBulkCodes()"></textarea>
        </div>
        <div id="bulkPreviewBox" style="display:none; margin-bottom:16px;">
          <div id="bulkPreviewSummary" style="font-size:13px; font-weight:700; margin-bottom:8px;"></div>
          <div class="table-wrap" style="max-height:240px; overflow-y:auto;">
            <table>
              <thead>
                <tr>
                  <th>الكود المُدخل / المطابق</th><th>الوصف</th><th id="thBulkAvailCol" style="text-align:center;">المتاح</th>
                  <th id="thBulkQtyCol" style="text-align:center;">الكمية</th><th style="text-align:center;">حالة الفحص</th>
                </tr>
              </thead>
              <tbody id="bulkPreviewBody"></tbody>
            </table>
          </div>
        </div>
        <div style="display:flex; gap:10px; justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="closeModal('bulkAddModal')">إلغاء</button>
          <button type="button" class="btn btn-primary" id="btnConfirmBulkAdd" disabled onclick="confirmBulkAddCodes()">➕ إضافة الأكواد الصالحة</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="stockAdjModal" data-dirty-guard="1">
      <div class="modal-box modal-sm">
        <div class="modal-header">
          <h3 class="card-title">⚖️ تنفيذ تسوية جردية (عجز / زيادة / تالف)</h3>
          <button type="button" class="modal-close" onclick="closeModal('stockAdjModal')">×</button>
        </div>

        <div id="stkAlert" class="alert-box alert-error"></div>

        <div class="autocomplete-wrap">
          <label for="stkItemSearch">اختر المنتج المطلوب تسوية رصيده:</label>
          <input type="text" id="stkItemSearch" placeholder="ابحث بكود المنتج، كود المنتج القديم، أو الوصف..." oninput="searchStockAdjItems()" autocomplete="off">
          <div class="autocomplete-list" id="stkAcList"></div>
        </div>

        <div id="stkSelectedSummary" style="display:none; background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px; padding:10px 14px; margin-bottom:14px; font-size:13px;"></div>

        <div class="form-group">
          <label>طريقة إدخال التسوية:</label>
          <div class="mode-switch" style="margin-bottom:0;">
            <button type="button" id="btnStkModeTarget" class="active" onclick="setStockAdjMode('target')">الرصيد الفعلي بعد الجرد</button>
            <button type="button" id="btnStkModeDelta" onclick="setStockAdjMode('delta')">قيمة الفرق (+/-)</button>
          </div>
        </div>

        <div class="form-group">
          <label for="stkValueInput" id="stkValueLabel">الرصيد الفعلي الموجود بالمخزن:</label>
          <input type="number" id="stkValueInput" step="any" placeholder="أدخل الرقم..." oninput="updateStockAdjPreview()">
        </div>

        <div class="stk-preview-box" id="stkPreviewBox">
          <div class="stk-preview-grid">
            <div class="stk-stat">
              <div class="stk-stat-label">الرصيد بالنظام قبل</div>
              <div class="stk-stat-val" id="stkPrevBefore">0</div>
            </div>
            <div class="stk-stat">
              <div class="stk-stat-label">فرق التسوية</div>
              <div class="stk-stat-val" id="stkPrevDelta">0</div>
            </div>
            <div class="stk-stat">
              <div class="stk-stat-label">الرصيد الجديد بعد</div>
              <div class="stk-stat-val" id="stkPrevAfter">0</div>
            </div>
          </div>
        </div>

        <div class="form-group">
          <label for="stkReasonType">تصنيف التسوية:</label>
          <select id="stkReasonType">
            <option value="عجز جرد">عجز جرد</option>
            <option value="زيادة جرد">زيادة جرد</option>
            <option value="تالف / هالك">تالف / هالك</option>
            <option value="تسوية جردية">تسوية جردية عامة</option>
          </select>
        </div>

        <div class="form-group">
          <label for="stkNotes">تفاصيل وسبب التسوية (إلزامي للتوثيق):</label>
          <textarea id="stkNotes" rows="2" placeholder="مثال: جرد شهري لمخزن المفروشات..."></textarea>
        </div>

        <div style="display:flex; gap:10px; justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="closeModal('stockAdjModal')">إلغاء</button>
          <button type="button" class="btn btn-primary" onclick="submitStockAdjustment()">✅ اعتماد التسوية الجردية</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="auditTimelineModal" onclick="if(event.target===this) closeModal('auditTimelineModal')">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <h3 class="card-title" id="auditTimelineTitle">🕒 سجل التدقيق والعمليات الكامل</h3>
          <button type="button" class="modal-close" onclick="closeModal('auditTimelineModal')">×</button>
        </div>
        <div id="auditTimelineSummary" style="background:#f8fafc; border:1px solid var(--border-color); border-radius:8px; padding:12px 14px; margin-bottom:16px; font-size:13.5px; line-height:1.7;"></div>
        <div id="auditTimelineContainer"></div>
      </div>
    </div>

    <div class="modal-overlay" id="whDecisionModal" data-dirty-guard="1">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--primary-red);">📦 مراجعة واعتماد التسليم بالمخازن</h3>
          <button type="button" class="modal-close" onclick="closeModal('whDecisionModal')">×</button>
        </div>
        <div id="whDecAlert" class="alert-box alert-error"></div>
        <div id="whDecSummary" style="background:#f8fafc; border:1px solid var(--border-color); border-radius:8px; padding:12px 14px; margin-bottom:14px; font-size:13.5px; line-height:1.7;"></div>

        <div class="table-wrap" style="margin-bottom:14px;">
          <table>
            <thead>
              <tr>
                <th>كود المنتج</th><th>كود المنتج القديم</th><th>الوصف</th>
                <th style="text-align:center;">المتاح حالياً</th><th style="text-align:center;">الكمية المطلوبة</th>
              </tr>
            </thead>
            <tbody id="whDecItemsBody"></tbody>
          </table>
        </div>

        <div class="form-group">
          <label for="whDecNotes">ملاحظات التسليم (اختيارية عند الاعتماد — وإلزامية لتوضيح السبب عند الرفض):</label>
          <textarea id="whDecNotes" rows="2" placeholder="أضف ملاحظات التسليم أو سبب الرفض..."></textarea>
        </div>

        <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" onclick="closeModal('whDecisionModal')">إغلاق</button>
          <button type="button" class="btn btn-danger" id="btnWhReject" onclick="submitWarehouseDecision('reject')">⛔ تم رفض التسليم</button>
          <button type="button" class="btn btn-success" id="btnWhApprove" onclick="submitWarehouseDecision('approve')">✅ تم التسليم من المخازن</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="finDecisionModal" data-dirty-guard="1">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--accent-teal);">💼 مراجعة وتسجيل الفاتورة — الإدارة المالية</h3>
          <button type="button" class="modal-close" onclick="closeModal('finDecisionModal')">×</button>
        </div>
        <div id="finDecAlert" class="alert-box alert-error"></div>
        <div id="finDecSummary" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:8px; padding:12px 14px; margin-bottom:14px; font-size:13.5px; line-height:1.7;"></div>

        <div class="table-wrap" style="margin-bottom:14px;">
          <table>
            <thead>
              <tr>
                <th>كود المنتج</th><th>الوصف</th><th style="text-align:center;">الكمية</th>
                <th style="text-align:center;">سعر البيع</th><th style="text-align:center;">الإجمالي</th>
              </tr>
            </thead>
            <tbody id="finDecItemsBody"></tbody>
          </table>
        </div>

        <div class="form-group">
          <label for="finDecAccountingRef">رقم القيد المحاسبي / المرجع المالي (اختياري ومستقل للبحث):</label>
          <input type="text" id="finDecAccountingRef" style="direction:ltr; text-align:right;">
        </div>

        <div class="form-group">
          <label for="finDecNotes">ملاحظات الإدارة المالية (اختيارية عند التسجيل — وإلزامية لتوضيح السبب عند الرفض):</label>
          <textarea id="finDecNotes" rows="2" placeholder="أضف ملاحظات المراجعة أو سبب رفض الفاتورة..."></textarea>
        </div>

        <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" onclick="closeModal('finDecisionModal')">إغلاق</button>
          <button type="button" class="btn btn-danger" id="btnFinReject" onclick="submitFinanceDecision('reject')">⛔ تم رفض الفاتورة</button>
          <button type="button" class="btn btn-teal" id="btnFinApprove" onclick="submitFinanceDecision('approve')">✅ تم تسجيل الفاتورة</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="finCollectionModal" data-dirty-guard="1">
      <div class="modal-box modal-sm">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--accent-teal);">💳 متابعة التحصيل والسداد</h3>
          <button type="button" class="modal-close" onclick="closeModal('finCollectionModal')">×</button>
        </div>
        <div id="finCollAlert" class="alert-box alert-error"></div>
        <div id="finCollSummary" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:8px; padding:12px 14px; margin-bottom:14px; font-size:13px; line-height:1.7;"></div>

        <div class="form-group">
          <label for="finCollAccRef">رقم القيد المحاسبي / المرجع المالي:</label>
          <input type="text" id="finCollAccRef" style="direction:ltr; text-align:right;">
        </div>

        <div class="form-group">
          <label for="finCollStatus">حالة التحصيل:</label>
          <select id="finCollStatus" onchange="onFinCollStatusChange()">
            <option value="لم يُحصّل">لم يُحصّل</option>
            <option value="تحصيل جزئي">تحصيل جزئي</option>
            <option value="تم التحصيل بالكامل">تم التحصيل بالكامل</option>
          </select>
        </div>

        <div class="form-group" id="finCollAmountWrap">
          <label for="finCollAmount">المبلغ المُحصّل حتى الآن:</label>
          <input type="number" id="finCollAmount" min="0" step="0.01" placeholder="0.00" oninput="updateFinCollRemainingHint()">
          <div id="finCollRemainingHint" style="font-size:12px; font-weight:700; color:var(--primary-red); margin-top:4px;"></div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
          <div class="form-group">
            <label for="finCollMethod">طريقة السداد:</label>
            <select id="finCollMethod">
              <option value="">غير محدد</option>
              <option value="نقدي">نقدي</option>
              <option value="تحويل بنكي">تحويل بنكي</option>
              <option value="شيك">شيك</option>
              <option value="أخرى">أخرى</option>
            </select>
          </div>
          <div class="form-group">
            <label for="finCollDate">تاريخ السداد:</label>
            <input type="date" id="finCollDate">
          </div>
        </div>

        <div class="form-group">
          <label for="finCollNotes">ملاحظات التحصيل (رقم الشيك / التحويل):</label>
          <textarea id="finCollNotes" rows="2" placeholder="أضف تفاصيل السداد أو التحويل..."></textarea>
        </div>

        <div style="display:flex; gap:10px; justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="closeModal('finCollectionModal')">إغلاق</button>
          <button type="button" class="btn btn-teal" id="btnSaveFinCollection" onclick="submitFinanceCollection()">✅ حفظ موقف التحصيل</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="salesPrqPricingModal" data-dirty-guard="1">
      <div class="modal-box modal-xl">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--accent-prq);">🏷️ تسعير واعتماد عرض الأسعار</h3>
          <button type="button" class="modal-close" onclick="closeModal('salesPrqPricingModal')">×</button>
        </div>

        <div id="salesPrqAlert" class="alert-box alert-error"></div>
        <div id="salesPrqMetaSummary" style="background:#f8fafc; border:1px solid var(--border-color); border-radius:8px; padding:12px 14px; margin-bottom:14px; font-size:13.5px; line-height:1.7;"></div>

        <div class="prq-pricing-toolbar" id="salesPrqControlsBar">
          <div class="form-group">
            <label>عملة التسعير:</label>
            <div class="mode-switch purple" style="margin-bottom:0;">
              <button type="button" id="btnSalesPrqCurrEGP" class="active" onclick="setSalesPrqCurrency('EGP')">جنيه مصري (EGP)</button>
              <button type="button" id="btnSalesPrqCurrUSD" onclick="setSalesPrqCurrency('USD')">دولار أمريكي (USD)</button>
            </div>
          </div>

          <div class="form-group" id="salesPrqUsdWrap" style="display:none;">
            <label for="salesPrqUsdRateInput">سعر صرف الدولار الأمريكي:</label>
            <input type="number" id="salesPrqUsdRateInput" min="1" step="0.01" value="52" oninput="onSalesPrqUsdRateChange()">
          </div>

          <div class="form-group">
            <label for="salesPrqSalutation">صيغة المخاطبة:</label>
            <select id="salesPrqSalutation">
              <option value="السادة">السادة / المحترمين</option>
              <option value="السيد">السيد / المحترم</option>
            </select>
          </div>

          <div class="form-group">
            <label for="salesPrqValidityInput">صلاحية العرض بالأيام (0 = بدون):</label>
            <input type="number" id="salesPrqValidityInput" min="0" max="3650" step="1" value="0">
          </div>

          <div class="form-group" id="salesPrqRatioWrap" style="grid-column: span 2;">
            <label>معامل التسعير الافتراضي (التكلفة ÷ النسبة):</label>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              <div class="ratio-bar" id="salesPrqRatioBar" style="margin-bottom:0;">
                <button type="button" class="pill-btn" data-ratio="0.50" onclick="setSalesPrqDefaultRatio(0.50)">0.50</button>
                <button type="button" class="pill-btn" data-ratio="0.70" onclick="setSalesPrqDefaultRatio(0.70)">0.70</button>
                <button type="button" class="pill-btn ratio-active" data-ratio="0.75" onclick="setSalesPrqDefaultRatio(0.75)">0.75</button>
                <button type="button" class="pill-btn" data-ratio="0.80" onclick="setSalesPrqDefaultRatio(0.80)">0.80</button>
              </div>
              <input type="number" id="salesPrqCustomRatioInput" min="0.05" max="2" step="0.01" value="0.75" style="width:95px; text-align:center; font-weight:700;" oninput="onSalesPrqCustomRatioInput()">
            </div>
          </div>

          <div class="form-group" style="grid-column: 1 / -1;">
            <label for="salesPrqOpeningText">الجملة الافتتاحية قبل الجدول:</label>
            <input type="text" id="salesPrqOpeningText" value="نتشرف نحن شركة المحمدين للتجارة والإستيراد والتصدير بأن نرسل لكم بياناً بعرض سعر المنتجات الآتية:">
          </div>
        </div>

        <div class="routing-box" id="salesPrqAdminRouteWrap" style="display:none;">
          <div style="font-size:13px; font-weight:800; color:var(--primary-blue); margin-bottom:4px;">🔀 توجيه عرض الأسعار بعد الاعتماد (مسؤول النظام):</div>
          <div style="display:flex; gap:18px; flex-wrap:wrap;">
            <label class="check-row" style="padding:3px 0;">
              <input type="checkbox" id="chkSalesPrqRouteSales" checked>
              <span>إرسال إلى إدارة المبيعات</span>
            </label>
            <label class="check-row" style="padding:3px 0;">
              <input type="checkbox" id="chkSalesPrqRouteFinance" checked>
              <span>إرسال إلى الإدارة المالية</span>
            </label>
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>كود المنتج</th>
                <th>كود قديم</th>
                <th>الوصف</th>
                <th style="text-align:center;">الكمية</th>
                <th style="text-align:center;" id="thSalesPrqCost">التكلفة (EGP)</th>
                <th style="text-align:center;" id="thSalesPrqRatio">النسبة</th>
                <th style="text-align:center;" id="thSalesPrqPriceHeader">سعر البيع (EGP)</th>
                <th style="text-align:center;">الإجمالي</th>
              </tr>
            </thead>
            <tbody id="salesPrqItemsBody"></tbody>
          </table>
        </div>

        <div class="prq-summary-strip">
          <div class="inv-total-item">
            <div class="inv-total-label">عدد الأصناف / القطع</div>
            <div class="inv-total-val" id="salesPrqSumCount" style="direction:rtl; font-size:15.5px;">0 صنف / 0 قطعة</div>
          </div>
          <div class="inv-total-item cost-card" id="salesPrqCostCard">
            <div class="inv-total-label">إجمالي التكلفة (EGP)</div>
            <div class="inv-total-val" id="salesPrqSumCost" style="color:#9a3412;">0.00 EGP</div>
          </div>
          <div class="inv-total-item highlight">
            <div class="inv-total-label">إجمالي سعر البيع النهائي</div>
            <div class="inv-total-val" id="salesPrqSumFinal">0.00 EGP</div>
          </div>
        </div>

        <div class="form-group">
          <label for="salesPrqNotes">ملاحظات وشروط التسعير (كل سطر يُرقّم تلقائياً 1، 2، 3... — وإلزامية عند الرفض):</label>
          <textarea id="salesPrqNotes" rows="3" placeholder="مثال:&#10;الأسعار غير شاملة ضريبة القيمة المضافة"></textarea>
        </div>

        <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" onclick="closeModal('salesPrqPricingModal')">إغلاق</button>
          <button type="button" class="btn btn-danger" id="btnSalesPrqReject" onclick="submitSalesPriceDecision('reject')">⛔ رفض الطلب</button>
          <button type="button" class="btn btn-teal" id="btnSalesPrqApprove" onclick="submitSalesPriceDecision('approve')">✅ اعتماد عرض الأسعار</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="routeInvoiceModal" onclick="if(event.target===this) closeModal('routeInvoiceModal')">
      <div class="modal-box modal-sm">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--accent-purple);">🔀 توجيه الفاتورة للأقسام</h3>
          <button type="button" class="modal-close" onclick="closeModal('routeInvoiceModal')">×</button>
        </div>
        <div id="routeInvAlert" class="alert-box alert-error"></div>
        <div id="routeInvSummary" style="background:#eef2ff; border:1px solid #c7d2fe; border-radius:8px; padding:12px 14px; margin-bottom:16px; font-size:13.5px; line-height:1.7;"></div>
        <div class="routing-box">
          <label class="check-row" id="routeWhRow">
            <input type="checkbox" id="chkRouteWhLater">
            <span>إرسال للمخازن (بانتظار التسليم من المخازن)</span>
          </label>
          <label class="check-row" id="routeFinRow">
            <input type="checkbox" id="chkRouteFinLater">
            <span>إرسال للإدارة المالية (بانتظار تسجيل الفاتورة)</span>
          </label>
        </div>
        <div style="display:flex; gap:10px; justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="closeModal('routeInvoiceModal')">إلغاء</button>
          <button type="button" class="btn btn-purple" onclick="confirmRouteInvoice()">✅ تأكيد التوجيه</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="cancelInvoiceModal" onclick="if(event.target===this) closeModal('cancelInvoiceModal')">
      <div class="modal-box modal-sm">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--primary-red);">⛔ تأكيد إلغاء الفاتورة</h3>
          <button type="button" class="modal-close" onclick="closeModal('cancelInvoiceModal')">×</button>
        </div>
        <div id="cancelInvAlert" class="alert-box alert-error"></div>
        <div id="cancelInvSummary" style="background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:14px; margin-bottom:16px; font-size:13.5px; line-height:1.7;"></div>
        <div class="form-group">
          <label for="cancelInvReason">سبب إلغاء الفاتورة (إلزامي للتوثيق):</label>
          <textarea id="cancelInvReason" rows="3" placeholder="اكتب سبب الإلغاء..."></textarea>
        </div>
        <div style="display:flex; gap:10px; justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="closeModal('cancelInvoiceModal')">تراجع</button>
          <button type="button" class="btn btn-danger" onclick="confirmCancelInvoice()">⛔ تأكيد الإلغاء</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="reversalModal" onclick="if(event.target===this) closeModal('reversalModal')">
      <div class="modal-box modal-sm">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--primary-red);">↩️ تأكيد عكس الإذن المخزني</h3>
          <button type="button" class="modal-close" onclick="closeModal('reversalModal')">×</button>
        </div>
        <div id="revAlert" class="alert-box alert-error"></div>
        <div id="revPermitSummary" style="background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:14px; margin-bottom:16px; font-size:13.5px; line-height:1.7;"></div>
        <div class="form-group">
          <label for="revReasonInput">سبب عكس الإذن (إلزامي للتوثيق):</label>
          <textarea id="revReasonInput" rows="3" placeholder="اكتب سبب العكس..."></textarea>
        </div>
        <div style="display:flex; gap:10px; justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="closeModal('reversalModal')">إلغاء</button>
          <button type="button" class="btn btn-danger" onclick="confirmPermitReversal()">✅ تنفيذ العكس وإرجاع الأرصدة</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="bulkUnpricedConModal" onclick="if(event.target===this) closeModal('bulkUnpricedConModal')">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--accent-con);">⚡ إرسال كل الأصناف غير المسعّرة لمسؤول الاستهلاكات</h3>
          <button type="button" class="modal-close" onclick="closeModal('bulkUnpricedConModal')">×</button>
        </div>
        <div id="unpricedConAlert" class="alert-box alert-error"></div>

        <div class="admin-section-box" style="margin-bottom:12px;">
          <div class="admin-section-title">🎯 تحديد نطاق الأصناف غير المسعّرة (Nefertity)</div>
          <div class="admin-radio-list" style="margin-bottom:10px;">
            <label class="admin-radio-item">
              <input type="radio" name="unpricedConScope" value="inStock" checked onchange="refreshBulkUnpricedConPreview()">
              <div>
                <div class="admin-radio-title">المتوفر بالمخزون فقط (رصيد > 0)</div>
                <div class="admin-radio-desc">الأصناف غير المسعّرة التي لها رصيد متاح فعلياً حالياً</div>
              </div>
            </label>
            <label class="admin-radio-item">
              <input type="radio" name="unpricedConScope" value="all" onchange="refreshBulkUnpricedConPreview()">
              <div>
                <div class="admin-radio-title">جميع أصناف المفروشات غير المسعّرة</div>
                <div class="admin-radio-desc">يشمل كل الأصناف غير المسعّرة بما فيها التي رصيدها صفر</div>
              </div>
            </label>
          </div>
          <label class="check-row" style="padding:4px 0 0;">
            <input type="checkbox" id="chkUnpricedExcludeExisting" checked onchange="refreshBulkUnpricedConPreview()">
            <span>استبعاد الأصناف الموجودة بالفعل في طلبات استهلاك معلّقة أو جاري العمل عليها أو معتمدة سابقاً</span>
          </label>
        </div>

        <div class="unpriced-stat-grid">
          <div class="unpriced-stat-card">
            <div class="unpriced-stat-val" id="unpricedStatTotal">0</div>
            <div class="unpriced-stat-lbl">إجمالي غير المسعّر بالنطاق</div>
          </div>
          <div class="unpriced-stat-card">
            <div class="unpriced-stat-val" id="unpricedStatExcluded" style="color:var(--warning);">0</div>
            <div class="unpriced-stat-lbl">مستبعد لوجود طلب سابق</div>
          </div>
          <div class="unpriced-stat-card">
            <div class="unpriced-stat-val" id="unpricedStatReady" style="color:var(--success);">0</div>
            <div class="unpriced-stat-lbl">جاهز للإرسال الآن</div>
          </div>
        </div>

        <div class="table-wrap" style="max-height:210px; overflow-y:auto; margin-bottom:12px;">
          <table class="table-compact">
            <thead>
              <tr>
                <th>كود المنتج</th><th>كود قديم</th><th>الوصف</th><th style="text-align:center;">الرصيد</th>
              </tr>
            </thead>
            <tbody id="unpricedPreviewBody"></tbody>
          </table>
        </div>

        <div class="form-group">
          <label for="unpricedNotesInput">ملاحظات عامة للطلب (اختياري):</label>
          <textarea id="unpricedNotesInput" rows="2" placeholder="مثال: استهلاكات دفعة المنتجات غير المسعّرة..."></textarea>
        </div>

        <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" onclick="closeModal('bulkUnpricedConModal')">إلغاء</button>
          <button type="button" class="btn btn-primary" id="btnLoadUnpricedToCart" onclick="loadBulkUnpricedToConCart()">📥 تحميلها للسلة للمراجعة</button>
          <button type="button" class="btn btn-con" id="btnSendUnpricedDirect" onclick="sendBulkUnpricedDirectly()">🚀 إرسالها فوراً في طلب واحد</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="conEntryModal" data-dirty-guard="1">
      <div class="modal-box modal-xl">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <h3 class="card-title" id="conEntryTitle" style="color:var(--accent-con);">🧵 تحديد استهلاكات القماش والفايبر</h3>
            <span id="conEntryDraftBadge" class="draft-badge" style="display:none;">💾 مسودة محلية محفوظة تلقائياً</span>
          </div>
          <button type="button" class="modal-close" onclick="closeConEntryModal()">×</button>
        </div>

        <div id="conEntryAlert" class="alert-box alert-error"></div>
        <div id="conEntryMetaSummary" style="background:#f8fafc; border:1px solid var(--border-color); border-radius:8px; padding:12px 14px; margin-bottom:12px; font-size:13.5px; line-height:1.7;"></div>

        <div class="con-progress-box">
          <div class="con-progress-head">
            <span id="conEntryProgressText">تم استكمال 0 من 0 منتج</span>
            <span id="conEntryProgressPct" style="color:var(--success);">0%</span>
          </div>
          <div class="con-progress-track">
            <div class="con-progress-fill" id="conEntryProgressFill"></div>
          </div>
        </div>

        <div class="con-entry-toolbar">
          <div style="flex:1; min-width:220px;">
            <input type="text" id="conEntrySearch" placeholder="🔍 بحث سريع داخل الطلب بالكود الجديد أو القديم أو الوصف..." oninput="onConEntrySearchInput()">
          </div>
          <button type="button" class="btn btn-success btn-sm" id="btnApplyAllExactEntry" style="display:none;" disabled onclick="applyAllExactConSuggestions('entry')">⚡ تطبيق التطابقات التامة 100%</button>
          <div class="filter-pills" id="conEntryFilterBar">
            <button type="button" class="pill-btn con-pill active" data-cfilter="all" onclick="setConEntryFilter('all')">الكل</button>
            <button type="button" class="pill-btn con-pill" data-cfilter="unfilled" onclick="setConEntryFilter('unfilled')">لم يُستكمل بعد</button>
            <button type="button" class="pill-btn con-pill" data-cfilter="filled" onclick="setConEntryFilter('filled')">تم تعبئته</button>
          </div>
        </div>

        <div class="con-entry-cards-list" id="conEntryCardsList"></div>

        <div class="form-group">
          <label for="conEntryOfficerNotes">ملاحظات عامة على تقرير الاستهلاك (كل سطر يُرقّم تلقائياً):</label>
          <textarea id="conEntryOfficerNotes" rows="2" placeholder="أضف أي ملاحظات عامة على التقرير..." oninput="onConEntryOfficerNotesInput()"></textarea>
        </div>

        <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" onclick="closeConEntryModal()">إغلاق</button>
          <button type="button" class="btn btn-primary" id="btnSaveConDraft" onclick="submitConEntry('draft')">💾 حفظ التقدم مؤقتاً</button>
          <button type="button" class="btn btn-con" id="btnSubmitConComplete" onclick="submitConEntry('complete')">✅ إرسال واعتماد تقرير الاستهلاك</button>
        </div>
      </div>
    </div>
  `;
})();