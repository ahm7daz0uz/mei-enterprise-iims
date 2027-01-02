(function () {
  const mount = document.getElementById("tabsMountOps");
  if (!mount) return;

  mount.innerHTML = `
    <section id="tab-inventory" class="tab-panel" style="display:none;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title" id="invCardTitle">📦 جرد ومتابعة أرصدة المخزون المتاح</h2>
          <div class="header-actions">
            <span style="font-size:13px; color:var(--text-muted); font-weight:700;">
              المعروض: <strong id="invFilteredCount" style="color:var(--primary-blue);">0</strong> صنف
            </span>
            <button type="button" class="btn btn-con btn-sm" id="btnOpenBulkUnpricedConTop" style="display:none;" onclick="openBulkUnpricedConModal()">⚡ إرسال غير المسعّر للاستهلاك</button>
            <button type="button" class="btn btn-primary btn-sm" id="btnOpenStockAdjTop" style="display:none;" onclick="openStockAdjModal('')">⚖️ تسوية جردية</button>
            <button type="button" class="btn btn-warning btn-sm" id="btnExportLowStockExcel" data-excel-export="bulk" onclick="exportLowStockExcel()">⚠️ تصدير النواقص Excel</button>
            <button type="button" class="btn btn-excel btn-sm" id="btnExportInventoryExcel" data-excel-export="bulk" onclick="exportInventoryExcel()">📊 تصدير الجرد Excel</button>
          </div>
        </div>

        <div id="oldCodeDupAlert" class="alert-box alert-warning"></div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="invSearch" placeholder="ابحث بكود المنتج، كود المنتج القديم، أو الوصف (يدعم قارئ الباركود — اختصار Ctrl+K)..." oninput="onInvSearchInput()" onkeydown="handleInvSearchKey(event)">
        </div>

        <div class="toolbar">
          <div class="filter-pills">
            <button type="button" class="pill-btn" data-filter="all" onclick="setInvFilter('all')">جميع الأصناف</button>
            <button type="button" class="pill-btn active" data-filter="inStock" onclick="setInvFilter('inStock')">المتوفر فقط</button>
            <button type="button" class="pill-btn" data-filter="byQty" onclick="setInvFilter('byQty')">حسب الكمية</button>
            <button type="button" class="pill-btn" data-filter="low" onclick="setInvFilter('low')">رصيد منخفض</button>
            <button type="button" class="pill-btn" data-filter="zero" onclick="setInvFilter('zero')">غير متوفر</button>
            <button type="button" class="pill-btn" data-filter="unpriced" onclick="setInvFilter('unpriced')">غير مسعر</button>
            <button type="button" class="pill-btn" data-filter="hasCon" style="display:none;" onclick="setInvFilter('hasCon')">🧵 له استهلاك</button>
            <button type="button" class="pill-btn" data-filter="noCon" style="display:none;" onclick="setInvFilter('noCon')">⏳ بدون استهلاك</button>
          </div>
          <div id="invDivFilterWrap" style="display:none; min-width:205px;">
            <select id="invDivisionFilter" onchange="onInvSearchInput(true)">
              <option value="">جميع الأقسام (Nefertity + MEi)</option>
              <option value="Nefertity">قسم المفروشات (Nefertity)</option>
              <option value="MEi">قسم الملابس (MEi)</option>
            </select>
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th id="thInvSelectCol" style="width:38px; text-align:center;">
                  <input type="checkbox" id="chkInvSelectAll" onchange="toggleInvSelectAll(this.checked)" title="تحديد / إلغاء تحديد كل أصناف الصفحة">
                </th>
                <th class="sortable-th" data-sort="code" onclick="toggleInvSort('code')">كود المنتج <span class="sort-ind"></span></th>
                <th class="sortable-th" data-sort="oldCode" onclick="toggleInvSort('oldCode')">كود المنتج القديم <span class="sort-ind"></span></th>
                <th style="text-align:center;">القسم</th>
                <th class="sortable-th" data-sort="desc" onclick="toggleInvSort('desc')">الوصف <span class="sort-ind"></span></th>
                <th id="thInvCostCol" class="sortable-th" data-sort="costEgp" onclick="toggleInvSort('costEgp')" style="text-align:center; display:none;">التكلفة (EGP) <span class="sort-ind"></span></th>
                <th id="thInvFinInitPriceCol" class="sortable-th" data-sort="initialSalePrice" onclick="toggleInvSort('initialSalePrice')" style="text-align:center; display:none;">سعر البيع المبدئي (EGP) <span class="sort-ind"></span></th>
                <th class="sortable-th" data-sort="qty" onclick="toggleInvSort('qty')" style="text-align:center;">الكمية المتاحة <span class="sort-ind"></span></th>
                <th id="thInvConsumptionCol" style="display:none;">الاستهلاكات</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="invTableBody"></tbody>
          </table>
        </div>

        <div class="pagination">
          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <span id="invPageInfo">صفحة 1 من 1</span>
            <label style="display:inline-flex; align-items:center; gap:6px; margin:0; font-size:12.5px; color:var(--text-muted); font-weight:700;">
              <span>عرض:</span>
              <select id="invPageSizeSelect" class="page-size-select" onchange="changeInvPageSize(this.value)">
                <option value="25">25</option>
                <option value="50" selected>50</option>
                <option value="100">100</option>
                <option value="200">200</option>
              </select>
            </label>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" id="btnPrevPage" onclick="changeInvPage(-1)">السابق</button>
            <button type="button" class="btn btn-outline btn-sm" id="btnNextPage" onclick="changeInvPage(1)">التالي</button>
          </div>
        </div>
      </div>

      <div id="invBatchBar" class="batch-action-bar" style="display:none;">
        <div class="batch-bar-info">
          <span class="batch-count-badge" id="invBatchCount">0</span>
          <span>صنف محدد للإرسال الجماعي</span>
        </div>
        <div class="batch-bar-actions" id="invBatchActions"></div>
        <button type="button" class="btn btn-outline btn-sm" onclick="clearInvSelection()">✕ إلغاء التحديد</button>
      </div>
    </section>

    <section id="tab-wh-orders" class="tab-panel" style="display:none;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title" style="color:var(--primary-red);">🔔 أذونات التسليم الواردة من إدارة المبيعات</h2>
          <span id="whOrdersSummaryText" style="font-size:13px; color:var(--text-muted); font-weight:700;"></span>
        </div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="whOrdersSearch" placeholder="ابحث برقم إذن التسليم، رقم الفاتورة، الجهة، كود المنتج، أو الوصف..." oninput="debounceUi('whOrders', renderWarehouseOrders)">
        </div>

        <div class="filters-grid">
          <div class="form-group">
            <label for="whOrdersFilterStatus">حالة التسليم بالمخازن:</label>
            <select id="whOrdersFilterStatus" onchange="renderWarehouseOrders()">
              <option value="pending" selected>بانتظار التسليم من المخازن</option>
              <option value="approved">تم التسليم من المخازن</option>
              <option value="rejected">تم رفض التسليم</option>
              <option value="all">جميع الطلبات</option>
            </select>
          </div>
          <div class="form-group" id="whOrdersDivWrap" style="display:none;">
            <label for="whOrdersFilterDiv">القسم:</label>
            <select id="whOrdersFilterDiv" onchange="renderWarehouseOrders()">
              <option value="">الكل</option>
              <option value="Nefertity">المفروشات (Nefertity)</option>
              <option value="MEi">الملابس (MEi)</option>
              <option value="مشترك">مشترك</option>
            </select>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table-compact">
            <thead>
              <tr>
                <th>رقم إذن التسليم</th>
                <th>مرجع الفاتورة</th>
                <th style="text-align:center;">القسم</th>
                <th>التاريخ والوقت</th>
                <th>الجهة / العميل</th>
                <th style="text-align:center;">الأصناف / القطع</th>
                <th>موقف المخازن</th>
                <th>موقف الإدارة المالية</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="whOrdersBody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="tab-out" class="tab-panel" style="display:none;">
      <div class="permit-grid">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title" style="color:var(--primary-red);">📤 بيانات إذن التسليم المخزني</h2>
            <span class="draft-badge">مسودة محفوظة تلقائياً</span>
          </div>

          <div id="outAlert" class="alert-box alert-error"></div>

          <div class="form-group">
            <label>مسؤول المخازن:</label>
            <input type="text" id="outStaffDisplay" disabled style="font-weight:700; color:var(--primary-blue);">
          </div>

          <div class="form-group">
            <label for="outEntityInput">اسم الجهة المستلمة:</label>
            <input type="text" id="outEntityInput" list="entitiesDatalist" placeholder="اختر من الاقتراحات أو اكتب جهة جديدة..." oninput="saveCartField('OUT')" autocomplete="off">
          </div>

          <div class="routing-box">
            <div style="font-size:13.5px; font-weight:800; color:var(--primary-blue); margin-bottom:6px;">
              🔀 إشعار الأقسام الأخرى (اختياري):
            </div>
            <label class="check-row">
              <input type="checkbox" id="chkOutSendSales" onchange="onOutRoutingChange()">
              <span>إرسال للمبيعات لطلب إصدار فاتورة بيع</span>
            </label>
            <label class="check-row">
              <input type="checkbox" id="chkOutSendFinance" onchange="onOutRoutingChange()">
              <span>إرسال للإدارة المالية لمتابعة تسجيل الفاتورة</span>
            </label>
            <div id="outRoutingIndicator" class="route-status-pill" style="display:none;"></div>
          </div>

          <div class="form-group">
            <label for="outNotes">ملاحظات / رقم مرجعي (كل سطر يُرقّم تلقائياً 1، 2، 3...):</label>
            <textarea id="outNotes" rows="3" placeholder="اكتب كل ملاحظة في سطر مستقل ليتم ترقيمها تلقائياً قبل التوقيعات..." oninput="saveCartField('OUT')"></textarea>
          </div>

          <button type="button" class="btn btn-danger btn-block" id="btnSubmitOut" onclick="submitPermit('OUT')" style="padding:13px; font-size:15px;">
            ✅ اعتماد إذن التسليم وتحديث المخزون
          </button>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🛒 أصناف إذن التسليم</h2>
            <div class="header-actions">
              <button type="button" class="btn btn-danger btn-sm" onclick="openSingleAddModal('OUT')">➕ إضافة كود</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="openBulkAddModal('OUT')">📥 إضافة مجموعة أكواد</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="clearCart('OUT')">🗑️ تفريغ السلة</button>
            </div>
          </div>

          <div class="autocomplete-wrap">
            <label for="outItemSearch">البحث عن منتج وإضافته (يدعم قارئ الباركود):</label>
            <input type="text" id="outItemSearch" placeholder="ابحث بكود المنتج، كود المنتج القديم، أو الوصف..." oninput="searchPermitItems('OUT')" onkeydown="handlePermitSearchKey(event, 'OUT')" autocomplete="off">
            <div class="autocomplete-list" id="outAcList"></div>
          </div>

          <div class="selected-item-box" id="outSelectedBox">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <strong style="color:var(--primary-blue);" id="outSelCode"></strong>
                <span style="color:var(--text-muted); font-size:12.5px;" id="outSelOldCode"></span>
              </div>
              <span class="qty-badge qty-ok" id="outSelAvail"></span>
            </div>
            <div style="font-size:13px; margin-top:6px; color:var(--text-main);" id="outSelDesc"></div>
            <div class="selected-item-row">
              <div style="flex:1; min-width:130px;">
                <label style="margin-bottom:4px;">الكمية المطلوب تسليمها:</label>
                <input type="number" id="outSelQty" min="1" step="any" placeholder="أدخل الكمية..." onkeydown="if(event.key==='Enter'){ event.preventDefault(); addItemToCart('OUT'); }">
              </div>
              <button type="button" class="btn btn-danger" onclick="addItemToCart('OUT')">➕ إضافة للسلة</button>
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>كود المنتج</th>
                  <th>الوصف</th>
                  <th style="text-align:center;">المتاح</th>
                  <th style="text-align:center;">الكمية المُسلّمة</th>
                  <th style="text-align:center;">حذف</th>
                </tr>
              </thead>
              <tbody id="outCartBody"></tbody>
            </table>
          </div>

          <div class="cart-summary">
            <div>عدد الأصناف: <strong id="outTotalLines">0</strong></div>
            <div>إجمالي القطع المُسلّمة: <strong id="outTotalQty" style="color:var(--primary-red); font-size:16px;">0</strong></div>
          </div>
        </div>
      </div>
    </section>

    <section id="tab-in" class="tab-panel" style="display:none;">
      <div class="permit-grid">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title" style="color:var(--success);">📥 بيانات الإضافة / المرتجع</h2>
            <span class="draft-badge">مسودة محفوظة تلقائياً</span>
          </div>

          <div class="mode-switch green">
            <button type="button" id="btnModeIn" class="active" onclick="setInMode('IN')">📥 إضافة (توريد / إنتاج)</button>
            <button type="button" id="btnModeRet" onclick="setInMode('RET')">↩️ مرتجع من جهة</button>
          </div>

          <div id="inAlert" class="alert-box alert-error"></div>

          <div class="form-group">
            <label>مسؤول المخازن:</label>
            <input type="text" id="inStaffDisplay" disabled style="font-weight:700; color:var(--primary-blue);">
          </div>

          <div class="form-group">
            <label for="inEntityInput" id="inEntityLabel">جهة التوريد / مصدر الإضافة:</label>
            <input type="text" id="inEntityInput" list="entitiesDatalist" placeholder="اختر من الاقتراحات أو اكتب جهة جديدة..." oninput="saveCartField('IN')" autocomplete="off">
          </div>

          <div class="form-group" id="inRefPermitGroup" style="display:none;">
            <label for="inRefPermit">رقم إذن التسليم الأصلي (اختياري للمرتجع):</label>
            <input type="text" id="inRefPermit" placeholder="مثال: DEL-LOC-2026-12-28-1" style="direction:ltr; text-align:right;" oninput="saveCartField('IN')">
          </div>

          <div class="form-group">
            <label for="inNotes">ملاحظات (كل سطر يُرقّم تلقائياً 1، 2، 3...):</label>
            <textarea id="inNotes" rows="3" placeholder="اكتب كل ملاحظة في سطر مستقل ليتم ترقيمها تلقائياً قبل التوقيعات..." oninput="saveCartField('IN')"></textarea>
          </div>

          <button type="button" class="btn btn-success btn-block" id="btnSubmitIn" onclick="submitPermit('IN')" style="padding:13px; font-size:15px;">
            ✅ اعتماد الإضافة وتحديث المخزون
          </button>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🛒 أصناف الإضافة / المرتجع</h2>
            <div class="header-actions">
              <button type="button" class="btn btn-success btn-sm" onclick="openSingleAddModal('IN')">➕ إضافة كود</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="openBulkAddModal('IN')">📥 إضافة مجموعة أكواد</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="clearCart('IN')">🗑️ تفريغ السلة</button>
            </div>
          </div>

          <div class="autocomplete-wrap">
            <label for="inItemSearch">البحث عن منتج وإضافته (يدعم قارئ الباركود):</label>
            <input type="text" id="inItemSearch" placeholder="ابحث بكود المنتج، كود المنتج القديم، أو الوصف..." oninput="searchPermitItems('IN')" onkeydown="handlePermitSearchKey(event, 'IN')" autocomplete="off">
            <div class="autocomplete-list" id="inAcList"></div>
          </div>

          <div class="selected-item-box" id="inSelectedBox" style="border-color:var(--success);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <strong style="color:var(--primary-blue);" id="inSelCode"></strong>
                <span style="color:var(--text-muted); font-size:12.5px;" id="inSelOldCode"></span>
              </div>
              <span class="qty-badge qty-ok" id="inSelAvail"></span>
            </div>
            <div style="font-size:13px; margin-top:6px; color:var(--text-main);" id="inSelDesc"></div>
            <div class="selected-item-row">
              <div style="flex:1; min-width:130px;">
                <label style="margin-bottom:4px;">الكمية المراد إضافتها:</label>
                <input type="number" id="inSelQty" min="1" step="any" placeholder="أدخل الكمية..." onkeydown="if(event.key==='Enter'){ event.preventDefault(); addItemToCart('IN'); }">
              </div>
              <button type="button" class="btn btn-success" onclick="addItemToCart('IN')">➕ إضافة للسلة</button>
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>كود المنتج</th>
                  <th>الوصف</th>
                  <th style="text-align:center;">الرصيد الحالي</th>
                  <th style="text-align:center;">الكمية المضافة</th>
                  <th style="text-align:center;">حذف</th>
                </tr>
              </thead>
              <tbody id="inCartBody"></tbody>
            </table>
          </div>

          <div class="cart-summary">
            <div>عدد الأصناف: <strong id="inTotalLines">0</strong></div>
            <div>إجمالي القطع المضافة: <strong id="inTotalQty" style="color:var(--success); font-size:16px;">0</strong></div>
          </div>
        </div>
      </div>
    </section>

    <section id="tab-archive" class="tab-panel" style="display:none;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">📋 أرشيف الأذونات وسجل حركات المخزون</h2>
          <div class="header-actions">
            <div class="mode-switch inline-switch">
              <button type="button" id="btnArchModePermits" class="active" onclick="setArchiveViewMode('permits')">📄 مجمّع بالأذونات</button>
              <button type="button" id="btnArchModeLines" onclick="setArchiveViewMode('lines')">📋 مفصّل بالأصناف</button>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="btnLoadOlderLogs" style="display:none;" onclick="loadOlderHistoryData()">📥 تحميل السجل الأقدم</button>
            <button type="button" class="btn btn-primary btn-sm" id="btnOpenStockAdjArch" style="display:none;" onclick="openStockAdjModal('')">⚖️ تسوية جردية</button>
            <button type="button" class="btn btn-excel btn-sm" data-excel-export="bulk" onclick="exportLogsExcel()">📊 تصدير السجل Excel</button>
          </div>
        </div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="archSearch" placeholder="ابحث برقم الإذن، كود المنتج، كود المنتج القديم، الوصف، أو الجهة..." oninput="onArchiveFilterChange()">
        </div>

        <div class="filters-grid">
          <div class="form-group">
            <label for="archType">نوع الحركة:</label>
            <select id="archType" onchange="onArchiveFilterChange(true)">
              <option value="">الكل</option>
              <option value="إذن تسليم">إذن تسليم</option>
              <option value="إذن إضافة">إذن إضافة (توريد)</option>
              <option value="إذن مرتجع">إذن مرتجع</option>
              <option value="تسوية جردية">تسوية جردية</option>
              <option value="عكس إذن">عكس إذن</option>
            </select>
          </div>
          <div class="form-group">
            <label for="archEntity">الجهة:</label>
            <select id="archEntity" onchange="onArchiveFilterChange(true)"><option value="">كل الجهات</option></select>
          </div>
          <div class="form-group">
            <label for="archStaff">المسؤول:</label>
            <select id="archStaff" onchange="onArchiveFilterChange(true)"><option value="">كل المسؤولين</option></select>
          </div>
          <div class="form-group">
            <label for="archStatus">الحالة:</label>
            <select id="archStatus" onchange="onArchiveFilterChange(true)">
              <option value="">الكل</option>
              <option value="معتمد">معتمد</option>
              <option value="تم عكسه">تم عكسه</option>
            </select>
          </div>
          <div class="form-group">
            <label for="archDateFrom">من تاريخ:</label>
            <input type="date" id="archDateFrom" onchange="onArchiveFilterChange(true)">
          </div>
          <div class="form-group">
            <label for="archDateTo">إلى تاريخ:</label>
            <input type="date" id="archDateTo" onchange="onArchiveFilterChange(true)">
          </div>
          <div class="form-group" style="display:flex; align-items:flex-end;">
            <button type="button" class="btn btn-outline btn-block" onclick="resetArchiveFilters()">🔄 مسح الفلاتر</button>
          </div>
        </div>

        <div style="margin-bottom:12px; font-size:13px; color:var(--text-muted); font-weight:700; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
          <span id="archSummaryText">إجمالي السجلات: 0</span>
          <span id="archNetSummary"></span>
        </div>

        <div class="table-wrap" id="archPermitsTableWrap">
          <table class="table-compact">
            <thead>
              <tr>
                <th>رقم الإذن</th>
                <th>النوع</th>
                <th style="text-align:center;">القسم</th>
                <th>التاريخ والوقت</th>
                <th>الجهة / السبب</th>
                <th>المسؤول</th>
                <th style="text-align:center;">الأصناف / القطع</th>
                <th style="text-align:center;">الحالة</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="archPermitsBody"></tbody>
          </table>
        </div>

        <div class="table-wrap" id="archLinesTableWrap" style="display:none;">
          <table class="table-compact">
            <thead>
              <tr>
                <th>رقم الإذن</th>
                <th>النوع</th>
                <th>التاريخ والوقت</th>
                <th>كود المنتج</th>
                <th>الوصف</th>
                <th style="text-align:center;">قبل</th>
                <th style="text-align:center;">الحركة</th>
                <th style="text-align:center;">بعد</th>
                <th>الجهة</th>
                <th>المسؤول</th>
                <th style="text-align:center;">الحالة</th>
              </tr>
            </thead>
            <tbody id="archLinesBody"></tbody>
          </table>
        </div>

        <div class="pagination">
          <div id="archPageInfo">صفحة 1 من 1</div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" id="btnArchPrev" onclick="changeArchPage(-1)">السابق</button>
            <button type="button" class="btn btn-outline btn-sm" id="btnArchNext" onclick="changeArchPage(1)">التالي</button>
          </div>
        </div>
      </div>
    </section>

    <section id="tab-consumption" class="tab-panel" style="display:none;">
      <div class="con-grid">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title" style="color:var(--accent-con);">🧵 إرسال طلب استهلاك مفروشات</h2>
            <span class="draft-badge">مسودة محفوظة</span>
          </div>

          <div id="conCreateAlert" class="alert-box alert-error"></div>

          <div class="form-group">
            <label>مقدم الطلب:</label>
            <input type="text" id="conRequesterDisplay" disabled style="font-weight:700; color:var(--primary-blue);">
          </div>

          <div class="form-group">
            <label for="conNotes">ملاحظات عامة على الطلب (كل سطر يُرقّم تلقائياً):</label>
            <textarea id="conNotes" rows="3" placeholder="مثال: استهلاكات أصناف المفروشات الجديدة للتسعير..." oninput="saveConDraftField()"></textarea>
          </div>

          <button type="button" class="btn btn-warning btn-block" onclick="openBulkUnpricedConModal()" style="margin-bottom:10px;">
            ⚡ إرسال كل غير المسعّر دفعة واحدة
          </button>

          <button type="button" class="btn btn-con btn-block" id="btnSubmitConReq" onclick="submitConsumptionRequest()" style="padding:13px; font-size:15px;">
            📤 إرسال طلب الاستهلاك
          </button>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🛒 منتجات طلب الاستهلاك (Nefertity)</h2>
            <div class="header-actions">
              <button type="button" class="btn btn-con btn-sm" onclick="openSingleAddModal('CON')">➕ إضافة كود</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="openBulkAddModal('CON')">📥 إضافة مجموعة أكواد</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="clearConCart()">🗑️ تفريغ القائمة</button>
            </div>
          </div>

          <div class="autocomplete-wrap">
            <label for="conItemSearch">البحث عن منتج مفروشات وإضافته:</label>
            <input type="text" id="conItemSearch" placeholder="ابحث بكود المنتج، كود المنتج القديم، أو الوصف..." oninput="searchConItems()" onkeydown="handleConSearchKey(event)" autocomplete="off">
            <div class="autocomplete-list" id="conAcList"></div>
          </div>

          <div class="selected-item-box" id="conSelectedBox" style="border-color:var(--accent-con);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <strong style="color:var(--primary-blue);" id="conSelCode"></strong>
                <span style="color:var(--text-muted); font-size:12.5px;" id="conSelOldCode"></span>
              </div>
              <span class="qty-badge qty-ok" id="conSelAvail"></span>
            </div>
            <div style="font-size:13px; margin-top:6px; color:var(--text-main);" id="conSelDesc"></div>
            <div class="selected-item-row">
              <div style="flex:1; min-width:200px;">
                <label style="margin-bottom:4px;">ملاحظة على المنتج (اختياري):</label>
                <input type="text" id="conSelNote" placeholder="مثال: لحاف + ملاية فقط..." onkeydown="if(event.key==='Enter'){ event.preventDefault(); addItemToConCart(); }">
              </div>
              <button type="button" class="btn btn-con" onclick="addItemToConCart()">➕ إضافة للطلب</button>
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>كود المنتج</th>
                  <th>كود قديم</th>
                  <th>الوصف</th>
                  <th>ملاحظة مقدم الطلب</th>
                  <th style="text-align:center;">حذف</th>
                </tr>
              </thead>
              <tbody id="conCartBody"></tbody>
            </table>
          </div>

          <div class="cart-summary">
            <div>عدد المنتجات في الطلب: <strong id="conTotalLines">0</strong></div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title" style="color:var(--primary-blue);">📋 متابعة طلبات الاستهلاك المرسلة</h2>
          <span id="conAdminSummaryText" style="font-size:13px; color:var(--text-muted); font-weight:700;"></span>
        </div>
        <div class="table-wrap">
          <table class="table-compact">
            <thead>
              <tr>
                <th>رقم الطلب</th>
                <th>التاريخ والوقت</th>
                <th>مقدم الطلب</th>
                <th style="text-align:center;">عدد المنتجات</th>
                <th style="text-align:center;">الحالة والمسؤول</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="conAdminListBody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="tab-con-incoming" class="tab-panel" style="display:none;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title" style="color:var(--accent-con);">🧵 طلبات الاستهلاك الواردة (بانتظار تحديد الخامات والفايبر)</h2>
          <span id="conIncSummaryText" style="font-size:13px; color:var(--text-muted); font-weight:700;"></span>
        </div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="conIncSearch" placeholder="ابحث برقم الطلب (CON)، مقدم الطلب، كود المنتج، أو الوصف..." oninput="debounceUi('conInc', renderConIncoming)">
        </div>

        <div class="table-wrap">
          <table class="table-compact">
            <thead>
              <tr>
                <th>رقم الطلب</th>
                <th>التاريخ والوقت</th>
                <th>مقدم الطلب</th>
                <th style="text-align:center;">عدد المنتجات</th>
                <th style="text-align:center;">الحالة</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="conIncBody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="tab-con-send" class="tab-panel" style="display:none;">
      <div class="con-send-grid">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title" style="color:var(--accent-con);">📤 إرسال إستهلاكات منتجات</h2>
            <span class="draft-badge">مسودة محفوظة</span>
          </div>

          <div id="conSendAlert" class="alert-box alert-error"></div>

          <div class="form-group">
            <label>مسؤول الاستهلاكات:</label>
            <input type="text" id="conSendOfficerDisplay" disabled style="font-weight:700; color:var(--primary-blue);">
          </div>

          <div class="con-progress-box">
            <div class="con-progress-head">
              <span id="conSendProgressText">تم استكمال 0 من 0 منتج</span>
              <span id="conSendProgressPct" style="color:var(--success);">0%</span>
            </div>
            <div class="con-progress-track">
              <div class="con-progress-fill" id="conSendProgressFill"></div>
            </div>
          </div>

          <div class="form-group">
            <label for="conSendNotes">ملاحظات عامة على التقرير (كل سطر يُرقّم تلقائياً):</label>
            <textarea id="conSendNotes" rows="3" placeholder="أضف أي ملاحظات عامة على تقرير الاستهلاك..." oninput="saveConSendDraftField()"></textarea>
          </div>

          <button type="button" class="btn btn-primary btn-block" id="btnSaveConSendDraft" onclick="submitDirectConsumptionReport('draft')" style="margin-bottom:10px;">
            💾 حفظ كمسودة مؤقتة
          </button>

          <button type="button" class="btn btn-con btn-block" id="btnSubmitConSendComplete" onclick="submitDirectConsumptionReport('complete')" style="padding:13px; font-size:15px;">
            ✅ إرسال واعتماد تقرير الاستهلاك
          </button>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🧵 منتجات التقرير وتعبئة الاستهلاكات (Nefertity)</h2>
            <div class="header-actions">
              <button type="button" class="btn btn-success btn-sm" id="btnApplyAllExactSend" disabled onclick="applyAllExactConSuggestions('send')">⚡ تطبيق التطابقات التامة 100%</button>
              <button type="button" class="btn btn-con btn-sm" onclick="openSingleAddModal('CON_SEND')">➕ إضافة كود</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="openBulkAddModal('CON_SEND')">📥 إضافة مجموعة أكواد</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="clearConSendCart()">🗑️ تفريغ القائمة</button>
            </div>
          </div>

          <div class="autocomplete-wrap">
            <label for="conSendItemSearch">البحث عن منتج مفروشات وإضافته للتعبئة المباشرة:</label>
            <input type="text" id="conSendItemSearch" placeholder="ابحث بكود المنتج، كود المنتج القديم، أو الوصف..." oninput="searchConSendItems()" onkeydown="handleConSendSearchKey(event)" autocomplete="off">
            <div class="autocomplete-list" id="conSendAcList"></div>
          </div>

          <div class="con-send-cards-list" id="conSendCardsList"></div>

          <div class="cart-summary">
            <div>عدد المنتجات في القائمة: <strong id="conSendTotalLines">0</strong></div>
            <div>المستكمل: <strong id="conSendFilledLines" style="color:var(--success); font-size:15.5px;">0</strong></div>
          </div>
        </div>
      </div>
    </section>

    <section id="tab-con-reports" class="tab-panel" style="display:none;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title" style="color:var(--accent-con);">📑 سجل تقارير الاستهلاك المعتمدة</h2>
          <span id="conRepSummaryText" style="font-size:13px; color:var(--text-muted); font-weight:700;"></span>
        </div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="conRepSearch" placeholder="ابحث برقم التقرير (CON)، مسؤول الاستهلاكات، كود المنتج، أو الوصف..." oninput="debounceUi('conRep', renderConReports)">
        </div>

        <div class="table-wrap">
          <table class="table-compact">
            <thead>
              <tr>
                <th>رقم التقرير</th>
                <th>التاريخ والوقت</th>
                <th>مقدم الطلب</th>
                <th>مسؤول الاستهلاكات</th>
                <th style="text-align:center;">عدد المنتجات</th>
                <th style="text-align:center;">الحالة</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="conRepBody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="tab-analytics" class="tab-panel" style="display:none;">
      <div class="card" style="padding:16px 22px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <h2 class="card-title">📊 لوحة تحليلات حركة المخزون والأصناف الراكدة</h2>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <label for="analyticsDaysSelect" style="margin:0;">الفترة الزمنية:</label>
            <select id="analyticsDaysSelect" style="width:auto; min-width:150px;" onchange="renderAnalytics()">
              <option value="7">آخر 7 أيام</option>
              <option value="15">آخر 15 يوماً</option>
              <option value="30" selected>آخر 30 يوماً</option>
              <option value="90">آخر 90 يوماً</option>
              <option value="365">آخر سنة</option>
            </select>
          </div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="chart-card">
          <div class="card-header" style="margin-bottom:12px;"><h3 class="card-title">📈 الوارد مقابل المُسلّم يومياً</h3></div>
          <div class="chart-container"><canvas id="chartInVsOut"></canvas><div class="empty-chart-msg" id="emptyInVsOut">لا توجد حركات خلال الفترة المحددة</div></div>
        </div>
        <div class="chart-card">
          <div class="card-header" style="margin-bottom:12px;"><h3 class="card-title">🔥 أكثر 10 أصناف تسليماً</h3></div>
          <div class="chart-container"><canvas id="chartTopItems"></canvas><div class="empty-chart-msg" id="emptyTopItems">لا توجد عمليات تسليم خلال الفترة المحددة</div></div>
        </div>
        <div class="chart-card">
          <div class="card-header" style="margin-bottom:12px;"><h3 class="card-title">🏢 توزيع التسليمات حسب الجهات</h3></div>
          <div class="chart-container"><canvas id="chartEntities"></canvas><div class="empty-chart-msg" id="emptyEntities">لا توجد عمليات تسليم خلال الفترة المحددة</div></div>
        </div>
        <div class="chart-card">
          <div class="card-header" style="margin-bottom:12px;"><h3 class="card-title">👤 حجم الحركات حسب المسؤول</h3></div>
          <div class="chart-container"><canvas id="chartStaff"></canvas><div class="empty-chart-msg" id="emptyStaff">لا توجد حركات خلال الفترة المحددة</div></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">🧊 تقرير الأصناف الراكدة (متوفرة بالمخزون ولم يُسلّم منها)</h2>
          <div class="header-actions">
            <label for="stagnantDaysInput" style="margin:0; font-size:13px;">مدة الركود (أيام):</label>
            <input type="number" id="stagnantDaysInput" min="1" value="30" style="width:80px; padding:6px 10px; text-align:center; font-weight:700;" onchange="renderStagnantReport()">
            <button type="button" class="btn btn-excel btn-sm" data-excel-export="bulk" onclick="exportStagnantExcel()">📊 تصدير الراكد Excel</button>
          </div>
        </div>
        <div style="margin-bottom:12px; font-size:13.5px; color:var(--text-muted); font-weight:700;">
          عدد الأصناف الراكدة: <strong id="stagnantCount" style="color:var(--primary-red);">0</strong> صنف
          • إجمالي القطع الراكدة: <strong id="stagnantTotalQty" style="color:var(--primary-blue);">0</strong> قطعة
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>كود المنتج</th>
                <th>كود المنتج القديم</th>
                <th style="text-align:center;">القسم</th>
                <th>الوصف</th>
                <th style="text-align:center;">الرصيد الراكد</th>
                <th style="text-align:center;">تاريخ آخر تسليم</th>
                <th style="text-align:center;">حالة الركود</th>
                <th style="text-align:center;">الكارت</th>
              </tr>
            </thead>
            <tbody id="stagnantTableBody"></tbody>
          </table>
        </div>
        <div class="pagination">
          <div id="stagnantPageInfo">صفحة 1 من 1</div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" id="btnStagPrev" onclick="changeStagPage(-1)">السابق</button>
            <button type="button" class="btn btn-outline btn-sm" id="btnStagNext" onclick="changeStagPage(1)">التالي</button>
          </div>
        </div>
      </div>
    </section>
  `;
})();