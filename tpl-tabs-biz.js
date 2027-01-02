(function () {
  const mount = document.getElementById("tabsMountBiz");
  if (!mount) return;

  mount.innerHTML = `
    <section id="tab-invoicing" class="tab-panel" style="display:none;">
      <div class="source-permit-banner" id="sourcePermitBanner">
        <div id="sourcePermitBannerText"></div>
        <button type="button" class="btn btn-outline btn-xs" onclick="clearSourcePermitLink()">✕ إلغاء الربط والبدء بفاتورة جديدة</button>
      </div>

      <div class="invoice-grid">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title" style="color:var(--accent-purple);">🧾 بيانات الفاتورة والتسعير</h2>
            <span class="draft-badge">مسودة محفوظة تلقائياً</span>
          </div>

          <div id="invCreateAlert" class="alert-box alert-error"></div>

          <div class="form-group">
            <label>مُصدر الفاتورة:</label>
            <input type="text" id="invIssuerDisplay" disabled style="font-weight:700; color:var(--primary-blue);">
          </div>

          <div class="form-group">
            <label>تصنيف الفاتورة (السريال التراكمي):</label>
            <div class="mode-switch purple tri" style="margin-bottom:4px;">
              <button type="button" id="btnInvTypeLOC" class="active" onclick="setInvType('LOC')">محلي (LOC)</button>
              <button type="button" id="btnInvTypeTAX" onclick="setInvType('TAX')">ضريبي (TAX)</button>
              <button type="button" id="btnInvTypeEXP" onclick="setInvType('EXP')">تصدير (EXP)</button>
            </div>
            <div id="invSerialPreviewText" style="font-size:11.5px; color:var(--text-muted); font-weight:700; direction:ltr; text-align:right;"></div>
          </div>

          <div class="form-group">
            <label for="invCustomerInput">اسم العميل / الجهة:</label>
            <input type="text" id="invCustomerInput" list="entitiesDatalist" placeholder="اختر من الاقتراحات أو اكتب اسم الجهة..." oninput="saveInvField()" autocomplete="off">
          </div>

          <div class="form-group">
            <label>عملة الفاتورة:</label>
            <div class="mode-switch purple" style="margin-bottom:8px;">
              <button type="button" id="btnCurrEGP" class="active" onclick="setInvCurrency('EGP')">جنيه مصري (EGP)</button>
              <button type="button" id="btnCurrUSD" onclick="setInvCurrency('USD')">دولار أمريكي (USD)</button>
            </div>
            <div id="invUsdRateWrap" style="display:none; background:#eef2ff; padding:10px 12px; border-radius:8px; border:1px solid #c7d2fe;">
              <label for="invUsdRateInput" style="margin-bottom:4px; color:var(--accent-purple);">سعر صرف الدولار الأمريكي:</label>
              <input type="number" id="invUsdRateInput" min="1" step="0.01" value="52" oninput="onInvUsdRateChange()">
            </div>
          </div>

          <div class="form-group" id="invRatioGroup">
            <label>معامل التسعير (التكلفة ÷ النسبة):</label>
            <div class="ratio-bar">
              <button type="button" class="pill-btn" data-ratio="0.50" onclick="setInvDefaultRatio(0.50)">0.50</button>
              <button type="button" class="pill-btn" data-ratio="0.70" onclick="setInvDefaultRatio(0.70)">0.70</button>
              <button type="button" class="pill-btn ratio-active" data-ratio="0.75" onclick="setInvDefaultRatio(0.75)">0.75 (افتراضي)</button>
              <button type="button" class="pill-btn" data-ratio="0.80" onclick="setInvDefaultRatio(0.80)">0.80</button>
            </div>
            <input type="number" id="invCustomRatioInput" min="0.05" max="2" step="0.01" value="0.75" placeholder="أو أدخل معامل تسعير مخصص..." oninput="onInvCustomRatioInput()">
          </div>

          <div class="routing-box">
            <div style="font-size:13.5px; font-weight:800; color:var(--primary-blue); margin-bottom:6px;">
              🔀 توجيه الفاتورة للاعتماد:
            </div>
            <label class="check-row" id="invWhCheckLabel">
              <input type="checkbox" id="chkSendWarehouse" checked onchange="onInvRoutingChange()">
              <span>إرسال للمخازن كطلب تسليم (لا يُخصم الرصيد إلا بعد اعتماد التسليم)</span>
            </label>
            <label class="check-row">
              <input type="checkbox" id="chkSendFinance" checked onchange="onInvRoutingChange()">
              <span>إرسال للإدارة المالية لتسجيل الفاتورة (بسعر البيع فقط)</span>
            </label>
            <div id="invRoutingIndicator" class="route-status-pill"></div>
          </div>

          <div class="form-group">
            <label for="invNotes">ملاحظات وشروط الفاتورة (كل سطر يُرقّم تلقائياً 1، 2، 3...):</label>
            <textarea id="invNotes" rows="3" placeholder="اكتب كل ملاحظة أو شرط في سطر مستقل ليتم ترقيمها تلقائياً قبل التوقيعات..." oninput="saveInvField()"></textarea>
          </div>

          <button type="button" class="btn btn-purple btn-block" id="btnSubmitInvoice" onclick="submitInvoice()" style="padding:13px; font-size:15px;">
            ✅ إصدار واعتماد الفاتورة
          </button>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🛒 بنود الفاتورة والتسعير</h2>
            <div class="header-actions">
              <button type="button" class="btn btn-purple btn-sm" onclick="openSingleAddModal('INV')">➕ إضافة كود</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="openBulkAddModal('INV')">📥 إضافة مجموعة أكواد</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="clearInvoiceCart()">🗑️ تفريغ السلة</button>
            </div>
          </div>

          <div class="autocomplete-wrap">
            <label for="invItemSearch">البحث عن منتج وإضافته (يدعم قارئ الباركود):</label>
            <input type="text" id="invItemSearch" placeholder="ابحث بكود المنتج، كود المنتج القديم، أو الوصف..." oninput="searchInvoiceItems()" onkeydown="handleInvItemSearchKey(event)" autocomplete="off">
            <div class="autocomplete-list" id="invAcList"></div>
          </div>

          <div class="selected-item-box" id="invSelectedBox" style="border-color:var(--accent-purple);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <strong style="color:var(--primary-blue);" id="invSelCode"></strong>
                <span style="color:var(--text-muted); font-size:12.5px;" id="invSelOldCode"></span>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <span class="qty-badge qty-adj" id="invSelCostBadge"></span>
                <span class="qty-badge qty-ok" id="invSelAvail"></span>
              </div>
            </div>
            <div style="font-size:13px; margin-top:6px; color:var(--text-main);" id="invSelDesc"></div>
            <div class="selected-item-row">
              <div style="flex:1; min-width:110px;">
                <label style="margin-bottom:4px;">الكمية:</label>
                <input type="number" id="invSelQty" min="1" step="any" value="1" onkeydown="if(event.key==='Enter'){ event.preventDefault(); addItemToInvoiceCart(); }">
              </div>
              <div style="flex:1; min-width:130px;" id="invSelCostWrap">
                <label style="margin-bottom:4px;">التكلفة المعتمدة (EGP):</label>
                <input type="number" id="invSelCostInput" min="0" step="any" placeholder="التكلفة..." onkeydown="if(event.key==='Enter'){ event.preventDefault(); addItemToInvoiceCart(); }">
              </div>
              <button type="button" class="btn btn-purple" onclick="addItemToInvoiceCart()">➕ إضافة للفاتورة</button>
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>كود المنتج</th>
                  <th>الوصف</th>
                  <th style="text-align:center;">المتاح</th>
                  <th style="text-align:center;">الكمية</th>
                  <th style="text-align:center;" id="thInvCartCost">التكلفة (EGP)</th>
                  <th style="text-align:center;" id="thInvCartRatio">النسبة</th>
                  <th style="text-align:center;" id="thInvPriceHeader">سعر البيع (EGP)</th>
                  <th style="text-align:center;">الإجمالي</th>
                  <th style="text-align:center;">حذف</th>
                </tr>
              </thead>
              <tbody id="invCartBody"></tbody>
            </table>
          </div>

          <div class="invoice-totals-box">
            <div class="inv-total-item">
              <div class="inv-total-label">عدد الأصناف / القطع</div>
              <div class="inv-total-val" id="invSumItemsCount" style="direction:rtl; font-size:16px;">0 صنف / 0 قطعة</div>
            </div>
            <div class="inv-total-item cost-card" id="invTotalCostCard">
              <div class="inv-total-label">إجمالي التكلفة (EGP)</div>
              <div class="inv-total-val" id="invSumCost" style="color:#9a3412;">0.00 EGP</div>
            </div>
            <div class="inv-total-item highlight">
              <div class="inv-total-label">إجمالي سعر البيع النهائي</div>
              <div class="inv-total-val" id="invSumFinal">0.00 EGP</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="tab-invoices" class="tab-panel" style="display:none;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">📑 سجل الفواتير ومتابعة التسليم والتسجيل المالي</h2>
          <div class="header-actions">
            <span id="invListSummaryText" style="font-size:13px; color:var(--text-muted); font-weight:700;"></span>
            <button type="button" class="btn btn-excel btn-sm" data-excel-export="bulk" onclick="exportAllInvoicesSummaryExcel()">📊 تصدير سجل الفواتير Excel</button>
          </div>
        </div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="invListSearch" placeholder="ابحث برقم الفاتورة، رقم إذن التسليم، اسم العميل، كود المنتج، أو الوصف..." oninput="debounceUi('invList', renderInvoicesList)">
        </div>

        <div class="filters-grid">
          <div class="form-group">
            <label for="invListType">تصنيف الفاتورة:</label>
            <select id="invListType" onchange="renderInvoicesList()">
              <option value="">الكل</option>
              <option value="محلي">محلي (LOC)</option>
              <option value="ضريبي">ضريبي (TAX)</option>
              <option value="تصدير">تصدير (EXP)</option>
            </select>
          </div>
          <div class="form-group">
            <label for="invListCurrency">العملة:</label>
            <select id="invListCurrency" onchange="renderInvoicesList()">
              <option value="">الكل</option>
              <option value="EGP">جنيه مصري (EGP)</option>
              <option value="USD">دولار أمريكي (USD)</option>
            </select>
          </div>
          <div class="form-group">
            <label for="invListWhStatus">موقف المخازن:</label>
            <select id="invListWhStatus" onchange="renderInvoicesList()">
              <option value="">الكل</option>
              <option value="بانتظار التسليم من المخازن">بانتظار التسليم من المخازن</option>
              <option value="تم التسليم من المخازن">تم التسليم من المخازن</option>
              <option value="تم رفض التسليم">تم رفض التسليم</option>
              <option value="غير موجه">غير موجه</option>
            </select>
          </div>
          <div class="form-group">
            <label for="invListFinStatus">موقف الإدارة المالية:</label>
            <select id="invListFinStatus" onchange="renderInvoicesList()">
              <option value="">الكل</option>
              <option value="بانتظار تسجيل الفاتورة">بانتظار تسجيل الفاتورة</option>
              <option value="تم تسجيل الفاتورة">تم تسجيل الفاتورة</option>
              <option value="تم رفض الفاتورة">تم رفض الفاتورة</option>
              <option value="غير موجه">غير موجه</option>
            </select>
          </div>
          <div class="form-group" id="invListDivWrap" style="display:none;">
            <label for="invListDiv">القسم:</label>
            <select id="invListDiv" onchange="renderInvoicesList()">
              <option value="">الكل</option>
              <option value="Nefertity">المفروشات (Nefertity)</option>
              <option value="MEi">الملابس (MEi)</option>
              <option value="مشترك">مشترك</option>
            </select>
          </div>
          <div class="form-group">
            <label for="invListDateFrom">من تاريخ:</label>
            <input type="date" id="invListDateFrom" onchange="renderInvoicesList()">
          </div>
          <div class="form-group">
            <label for="invListDateTo">إلى تاريخ:</label>
            <input type="date" id="invListDateTo" onchange="renderInvoicesList()">
          </div>
          <div class="form-group" style="display:flex; align-items:flex-end;">
            <button type="button" class="btn btn-outline btn-block" onclick="resetInvoicesListFilters()">🔄 مسح الفلاتر</button>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table-compact">
            <thead>
              <tr>
                <th>رقم الفاتورة</th>
                <th style="text-align:center;">القسم</th>
                <th>التاريخ والوقت</th>
                <th>العميل / الجهة</th>
                <th style="text-align:center;">إجمالي سعر البيع النهائي</th>
                <th>موقف المخازن</th>
                <th>موقف الإدارة المالية</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="invoicesListBody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="tab-sales-reqs" class="tab-panel" style="display:none;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title" style="color:var(--accent-amber);">📨 طلبات إصدار الفواتير الواردة (المخازن والإدارة المالية)</h2>
          <span id="salesReqsSummaryText" style="font-size:13px; color:var(--text-muted); font-weight:700;"></span>
        </div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="salesReqsSearch" placeholder="ابحث برقم الطلب أو إذن التسليم، الجهة، مقدم الطلب، كود المنتج، أو الوصف..." oninput="debounceUi('salesReqs', renderSalesBillingRequests)">
        </div>

        <div class="filters-grid">
          <div class="form-group">
            <label for="salesReqsFilterStatus">حالة طلب الفوترة:</label>
            <select id="salesReqsFilterStatus" onchange="renderSalesBillingRequests()">
              <option value="pending" selected>بانتظار إصدار الفاتورة</option>
              <option value="invoiced">تم إصدار الفاتورة</option>
              <option value="all">جميع الطلبات</option>
            </select>
          </div>
          <div class="form-group">
            <label for="salesReqsSourceFilter">مصدر الطلب:</label>
            <select id="salesReqsSourceFilter" onchange="renderSalesBillingRequests()">
              <option value="">كل المصادر</option>
              <option value="الإدارة المالية">الإدارة المالية (BREQ)</option>
              <option value="إدارة المخازن">إدارة المخازن (DEL)</option>
            </select>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table-compact">
            <thead>
              <tr>
                <th>رقم الطلب / الإذن</th>
                <th style="text-align:center;">المصدر</th>
                <th style="text-align:center;">القسم</th>
                <th>التاريخ والوقت</th>
                <th>الجهة / العميل</th>
                <th>المسؤول / مقدم الطلب</th>
                <th style="text-align:center;">الأصناف / القطع</th>
                <th style="text-align:center;">التصنيف / العملة</th>
                <th style="text-align:center;">حالة الطلب</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="salesReqsBody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="tab-sales-prq-incoming" class="tab-panel" style="display:none;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title" style="color:var(--accent-prq);">🏷️ طلبات الأسعار الواردة (بانتظار التسعير)</h2>
          <span id="salesPrqIncSummaryText" style="font-size:13px; color:var(--text-muted); font-weight:700;"></span>
        </div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="salesPrqIncSearch" placeholder="ابحث برقم الطلب (PRQ)، اسم الجهة، مقدم الطلب، كود المنتج، أو الوصف..." oninput="debounceUi('salesPrqInc', renderSalesPrqIncoming)">
        </div>

        <div class="filters-grid" id="salesPrqIncDivWrap" style="display:none;">
          <div class="form-group">
            <label for="salesPrqIncDivFilter">القسم:</label>
            <select id="salesPrqIncDivFilter" onchange="renderSalesPrqIncoming()">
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
                <th>رقم الطلب</th>
                <th style="text-align:center;">القسم</th>
                <th>التاريخ والوقت</th>
                <th>الجهة / العميل</th>
                <th>مقدم الطلب</th>
                <th style="text-align:center;">الأصناف / القطع</th>
                <th style="text-align:center;">العملة المطلوبة</th>
                <th style="text-align:center;">الحالة</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="salesPrqIncBody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="tab-sales-prq" class="tab-panel" style="display:none;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title" style="color:var(--accent-prq);">🏷️ سجل طلبات وعروض الأسعار</h2>
          <span id="salesPrqSummaryText" style="font-size:13px; color:var(--text-muted); font-weight:700;"></span>
        </div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="salesPrqSearch" placeholder="ابحث برقم عرض الأسعار (PRQ)، اسم الجهة، مقدم الطلب، المسعّر، كود المنتج، أو الوصف..." oninput="debounceUi('salesPrq', renderSalesPriceRequests)">
        </div>

        <div class="filters-grid">
          <div class="form-group">
            <label for="salesPrqStatusFilter">حالة العرض:</label>
            <select id="salesPrqStatusFilter" onchange="renderSalesPriceRequests()">
              <option value="all" selected>جميع الطلبات والعروض</option>
              <option value="pending">بانتظار التسعير</option>
              <option value="priced">تم التسعير (عرض أسعار معتمد)</option>
              <option value="rejected">تم رفض الطلب</option>
            </select>
          </div>
          <div class="form-group" id="salesPrqDivWrap" style="display:none;">
            <label for="salesPrqDivFilter">القسم:</label>
            <select id="salesPrqDivFilter" onchange="renderSalesPriceRequests()">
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
                <th>رقم العرض</th>
                <th style="text-align:center;">القسم</th>
                <th>التاريخ والوقت</th>
                <th>الجهة / العميل</th>
                <th>مقدم الطلب</th>
                <th style="text-align:center;">الأصناف / القطع</th>
                <th style="text-align:center;">العملة / الإجمالي</th>
                <th style="text-align:center;">الحالة والتوجيه</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="salesPrqBody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="tab-fin-incoming" class="tab-panel" style="display:none;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title" style="color:var(--accent-teal);">💼 طلبات الفوترة الواردة (بانتظار تسجيل الإدارة المالية)</h2>
          <div class="header-actions">
            <span id="finIncSummaryText" style="font-size:13px; color:var(--text-muted); font-weight:700;"></span>
            <button type="button" class="btn btn-outline btn-sm" onclick="switchTab('finance')">📑 فتح سجل طلبات الفوترة</button>
          </div>
        </div>

        <div class="fin-incoming-banner" id="finIncTotalsBanner" style="display:none;">
          <span id="finIncTotalsText"></span>
        </div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="finIncSearch" placeholder="ابحث برقم الفاتورة، رقم إذن التسليم، العميل، المُصدر، كود المنتج، أو الوصف..." oninput="debounceUi('finInc', renderFinanceIncoming)">
        </div>

        <div class="filters-grid">
          <div class="form-group">
            <label for="finIncTypeFilter">تصنيف الفاتورة:</label>
            <select id="finIncTypeFilter" onchange="renderFinanceIncoming()">
              <option value="">الكل</option>
              <option value="محلي">محلي (LOC)</option>
              <option value="ضريبي">ضريبي (TAX)</option>
              <option value="تصدير">تصدير (EXP)</option>
            </select>
          </div>
          <div class="form-group">
            <label for="finIncCurrencyFilter">العملة:</label>
            <select id="finIncCurrencyFilter" onchange="renderFinanceIncoming()">
              <option value="">الكل</option>
              <option value="EGP">جنيه مصري (EGP)</option>
              <option value="USD">دولار أمريكي (USD)</option>
            </select>
          </div>
          <div class="form-group" id="finIncDivWrap" style="display:none;">
            <label for="finIncDivFilter">القسم:</label>
            <select id="finIncDivFilter" onchange="renderFinanceIncoming()">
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
                <th>رقم الفاتورة</th>
                <th style="text-align:center;">القسم</th>
                <th>التاريخ والوقت</th>
                <th>العميل / المُصدر</th>
                <th style="text-align:center;">قيمة الفاتورة</th>
                <th>موقف المخازن</th>
                <th>موقف الإدارة المالية</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="finIncomingBody"></tbody>
          </table>
        </div>
      </div>

      <div class="card" id="finBillingNoticesCard" style="display:none;">
        <div class="card-header">
          <h2 class="card-title" style="color:var(--accent-amber);">🔔 أذونات تسليم مخزنية مُبلّغ عنها للإدارة المالية (بانتظار إصدار الفاتورة من المبيعات)</h2>
        </div>
        <div class="table-wrap">
          <table class="table-compact">
            <thead>
              <tr>
                <th>رقم إذن التسليم</th>
                <th style="text-align:center;">القسم</th>
                <th>التاريخ والوقت</th>
                <th>الجهة / العميل</th>
                <th>مسؤول المخازن</th>
                <th style="text-align:center;">الأصناف / القطع</th>
                <th style="text-align:center;">الحالة</th>
                <th style="text-align:center;">السجل</th>
              </tr>
            </thead>
            <tbody id="finBillingNoticesBody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="tab-finance" class="tab-panel" style="display:none;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title" style="color:var(--accent-teal);">📑 سجل طلبات الفوترة — متابعة التسجيل والتحصيل والمطابقة</h2>
          <div class="header-actions">
            <span id="finSummaryText" style="font-size:13px; color:var(--text-muted); font-weight:700;"></span>
            <button type="button" class="btn btn-teal btn-sm" data-excel-export="bulk" onclick="exportFinanceDetailedItemsExcel()">📋 تصدير تفصيلي بالأصناف Excel</button>
            <button type="button" class="btn btn-excel btn-sm" data-excel-export="bulk" onclick="exportFinanceInvoicesExcel()">📊 تصدير سجل الإدارة المالية Excel</button>
          </div>
        </div>

        <div class="fin-live-totals-bar" id="finLiveTotalsBar">
          <div class="fin-live-stat stat-egp">
            <div class="fin-live-label">إجمالي الفواتير المفلترة (جنيه)</div>
            <div class="fin-live-val" id="finLiveEgpTotal">0.00 EGP</div>
            <div class="fin-live-sub" id="finLiveEgpSub">عدد فواتير الجنيه: 0</div>
          </div>
          <div class="fin-live-stat stat-usd">
            <div class="fin-live-label">إجمالي الفواتير المفلترة (دولار)</div>
            <div class="fin-live-val" id="finLiveUsdTotal">$0.00</div>
            <div class="fin-live-sub" id="finLiveUsdSub">عدد فواتير الدولار: 0</div>
          </div>
          <div class="fin-live-stat stat-pend">
            <div class="fin-live-label">موقف التسجيل (للمعروض)</div>
            <div class="fin-live-val" id="finLiveStatusCount" style="direction:rtl; font-size:16px;">0 معلّق / 0 مسجّل</div>
            <div class="fin-live-sub">مع استبعاد الفواتير الملغاة</div>
          </div>
          <div class="fin-live-stat stat-uncl">
            <div class="fin-live-label">المتبقي غير المُحصّل (للمعروض)</div>
            <div class="fin-live-val" id="finLiveUncollectedVal" style="font-size:15px;">0.00 EGP</div>
            <div class="fin-live-sub" id="finLiveUncollectedSub">فواتير لم تُحصّل بالكامل: 0</div>
          </div>
        </div>

        <div class="fin-quick-pills" id="finQuickPillsBar">
          <span style="font-size:12px; font-weight:800; color:var(--accent-teal); margin-left:4px;">⚡ تصفية سريعة:</span>
          <button type="button" class="pill-btn fin-pill active" data-qfilter="all" onclick="setFinanceQuickFilter('all')">📋 الكل</button>
          <button type="button" class="pill-btn fin-pill" data-qfilter="pending" onclick="setFinanceQuickFilter('pending')">⏳ بانتظار التسجيل</button>
          <button type="button" class="pill-btn fin-pill" data-qfilter="approved" onclick="setFinanceQuickFilter('approved')">✅ تم التسجيل</button>
          <button type="button" class="pill-btn fin-pill" data-qfilter="tax" onclick="setFinanceQuickFilter('tax')">🧾 ضريبي فقط</button>
          <button type="button" class="pill-btn fin-pill" data-qfilter="exp" onclick="setFinanceQuickFilter('exp')">🌍 تصدير فقط</button>
          <button type="button" class="pill-btn fin-pill" data-qfilter="uncollected" onclick="setFinanceQuickFilter('uncollected')">💳 غير مُحصّل / جزئي</button>
          <button type="button" class="pill-btn fin-pill" data-qfilter="delivered_unrecorded" onclick="setFinanceQuickFilter('delivered_unrecorded')">📦 مُسلّم ولم يُسجّل</button>
        </div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="finSearch" placeholder="ابحث برقم الفاتورة، رقم القيد المحاسبي، رقم إذن التسليم، العميل، كود المنتج، أو الملاحظات..." oninput="debounceUi('finPortal', renderFinancePortal)">
        </div>

        <div class="filters-grid">
          <div class="form-group">
            <label for="finInvTypeFilter">تصنيف الفاتورة:</label>
            <select id="finInvTypeFilter" onchange="onFinanceManualFilterChange()">
              <option value="">الكل</option>
              <option value="محلي">محلي (LOC)</option>
              <option value="ضريبي">ضريبي (TAX)</option>
              <option value="تصدير">تصدير (EXP)</option>
            </select>
          </div>
          <div class="form-group">
            <label for="finCurrency">العملة:</label>
            <select id="finCurrency" onchange="onFinanceManualFilterChange()">
              <option value="">الكل</option>
              <option value="EGP">جنيه مصري (EGP)</option>
              <option value="USD">دولار أمريكي (USD)</option>
            </select>
          </div>
          <div class="form-group">
            <label for="finStatusFilter">موقف الإدارة المالية:</label>
            <select id="finStatusFilter" onchange="onFinanceManualFilterChange()">
              <option value="" selected>الكل</option>
              <option value="بانتظار تسجيل الفاتورة">بانتظار تسجيل الفاتورة</option>
              <option value="تم تسجيل الفاتورة">تم تسجيل الفاتورة</option>
              <option value="تم رفض الفاتورة">تم رفض الفاتورة</option>
              <option value="ملغاة">ملغاة</option>
            </select>
          </div>
          <div class="form-group">
            <label for="finCollectionFilter">حالة التحصيل والسداد:</label>
            <select id="finCollectionFilter" onchange="onFinanceManualFilterChange()">
              <option value="">الكل</option>
              <option value="uncollected">غير مُحصّل أو جزئي</option>
              <option value="لم يُحصّل">لم يُحصّل</option>
              <option value="تحصيل جزئي">تحصيل جزئي</option>
              <option value="تم التحصيل بالكامل">تم التحصيل بالكامل</option>
            </select>
          </div>
          <div class="form-group">
            <label for="finReconcileFilter">مطابقة المخازن والمالية:</label>
            <select id="finReconcileFilter" onchange="onFinanceManualFilterChange()">
              <option value="">الكل</option>
              <option value="delivered_unrecorded">مُسلّم مخزنياً ولم يُسجّل مالياً</option>
              <option value="recorded_undelivered">مُسجّل مالياً ولم يُسلّم مخزنياً</option>
              <option value="matched">مكتمل المطابقة (مُسلّم ومُسجّل)</option>
            </select>
          </div>
          <div class="form-group" id="finDivWrap" style="display:none;">
            <label for="finDivFilter">القسم:</label>
            <select id="finDivFilter" onchange="onFinanceManualFilterChange()">
              <option value="">الكل</option>
              <option value="Nefertity">المفروشات (Nefertity)</option>
              <option value="MEi">الملابس (MEi)</option>
              <option value="مشترك">مشترك</option>
            </select>
          </div>
          <div class="form-group">
            <label for="finDateFrom">من تاريخ:</label>
            <input type="date" id="finDateFrom" onchange="onFinanceManualFilterChange()">
          </div>
          <div class="form-group">
            <label for="finDateTo">إلى تاريخ:</label>
            <input type="date" id="finDateTo" onchange="onFinanceManualFilterChange()">
          </div>
          <div class="form-group" style="display:flex; align-items:flex-end;">
            <button type="button" class="btn btn-outline btn-block" onclick="resetFinanceFilters()">🔄 عرض الكل / مسح</button>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table-compact">
            <thead>
              <tr>
                <th>رقم الفاتورة</th>
                <th style="text-align:center;">القسم</th>
                <th>التاريخ والوقت</th>
                <th>العميل / المُصدر</th>
                <th style="text-align:center;">قيمة الفاتورة</th>
                <th style="text-align:center;">رقم القيد</th>
                <th>موقف المخازن</th>
                <th>موقف الإدارة المالية</th>
                <th style="text-align:center;">التحصيل والسداد</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="financeInvoicesBody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="tab-fin-billing-req" class="tab-panel" style="display:none;">
      <div class="breq-grid">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title" style="color:var(--accent-amber);">📨 إرسال طلب فوترة إلى إدارة المبيعات</h2>
            <span class="draft-badge">مسودة محفوظة تلقائياً</span>
          </div>

          <div id="breqCreateAlert" class="alert-box alert-error"></div>

          <div class="form-group">
            <label>مقدم الطلب (الإدارة المالية):</label>
            <input type="text" id="breqRequesterDisplay" disabled style="font-weight:700; color:var(--primary-blue);">
          </div>

          <div class="form-group">
            <label for="breqCustomerInput">اسم الجهة / العميل (إلزامي):</label>
            <input type="text" id="breqCustomerInput" list="entitiesDatalist" placeholder="اختر من الاقتراحات أو اكتب اسم العميل..." oninput="saveBreqField()" autocomplete="off">
          </div>

          <div class="form-group">
            <label>تصنيف الفاتورة المطلوب:</label>
            <div class="mode-switch amber tri" style="margin-bottom:0;">
              <button type="button" id="btnBreqTypeLOC" class="active" onclick="setBreqType('LOC')">محلي (LOC)</button>
              <button type="button" id="btnBreqTypeTAX" onclick="setBreqType('TAX')">ضريبي (TAX)</button>
              <button type="button" id="btnBreqTypeEXP" onclick="setBreqType('EXP')">تصدير (EXP)</button>
            </div>
          </div>

          <div class="form-group">
            <label>العملة المطلوبة:</label>
            <div class="mode-switch teal" style="margin-bottom:0;">
              <button type="button" id="btnBreqCurrEGP" class="active" onclick="setBreqCurrency('EGP')">جنيه مصري (EGP)</button>
              <button type="button" id="btnBreqCurrUSD" onclick="setBreqCurrency('USD')">دولار أمريكي (USD)</button>
            </div>
          </div>

          <div class="form-group">
            <label for="breqNotes">ملاحظات وتفاصيل الطلب لإدارة المبيعات:</label>
            <textarea id="breqNotes" rows="3" placeholder="مثال: فاتورة أمر توريد رقم ... أو شروط التسليم..." oninput="saveBreqField()"></textarea>
          </div>

          <button type="button" class="btn btn-warning btn-block" id="btnSubmitBreq" onclick="submitFinanceBillingRequest()" style="padding:13px; font-size:15px;">
            📤 إرسال طلب الفوترة للمبيعات
          </button>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🛒 أصناف طلب الفوترة</h2>
            <div class="header-actions">
              <button type="button" class="btn btn-warning btn-sm" onclick="openSingleAddModal('BREQ')">➕ إضافة كود</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="openBulkAddModal('BREQ')">📥 إضافة مجموعة أكواد</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="clearBreqCart()">🗑️ تفريغ القائمة</button>
            </div>
          </div>

          <div class="autocomplete-wrap">
            <label for="breqItemSearch">البحث وإضافة صنف (بكود المنتج، كود المنتج القديم، أو الوصف):</label>
            <input type="text" id="breqItemSearch" placeholder="اكتب كود المنتج الجديد أو القديم أو كلمة من الوصف..." oninput="searchBreqItems()" onkeydown="handleBreqSearchKey(event)" autocomplete="off">
            <div class="autocomplete-list" id="breqAcList"></div>
          </div>

          <div class="selected-item-box" id="breqSelectedBox" style="border-color:var(--accent-amber);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <strong style="color:var(--primary-blue);" id="breqSelCode"></strong>
                <span style="color:var(--text-muted); font-size:12.5px;" id="breqSelOldCode"></span>
              </div>
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                <span class="qty-badge qty-ok" id="breqSelAvail"></span>
                <div id="breqSelDivBadge"></div>
              </div>
            </div>
            <div style="font-size:13px; margin-top:6px; color:var(--text-main);" id="breqSelDesc"></div>
            <div class="selected-item-row">
              <div style="flex:1; min-width:130px;">
                <label style="margin-bottom:4px;">الكمية المطلوبة للفوترة:</label>
                <input type="number" id="breqSelQty" min="1" step="any" value="1" onkeydown="if(event.key==='Enter'){ event.preventDefault(); addItemToBreqCart(); }">
              </div>
              <button type="button" class="btn btn-warning" onclick="addItemToBreqCart()">➕ إضافة لطلب الفوترة</button>
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>كود المنتج</th>
                  <th>كود قديم</th>
                  <th style="text-align:center;">القسم</th>
                  <th>الوصف</th>
                  <th style="text-align:center;">المتاح</th>
                  <th style="text-align:center;">الكمية المطلوبة</th>
                  <th style="text-align:center;">حذف</th>
                </tr>
              </thead>
              <tbody id="breqCartBody"></tbody>
            </table>
          </div>

          <div class="cart-summary">
            <div>عدد الأصناف: <strong id="breqTotalLines">0</strong></div>
            <div>إجمالي القطع المطلوبة: <strong id="breqTotalQty" style="color:var(--accent-amber); font-size:16px;">0</strong></div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title" style="color:var(--primary-blue);">📑 سجل طلبات الفوترة المُرسلة من الإدارة المالية</h2>
          <span id="breqListSummaryText" style="font-size:13px; color:var(--text-muted); font-weight:700;"></span>
        </div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="breqListSearch" placeholder="ابحث برقم الطلب (BREQ)، العميل، رقم الفاتورة الصادرة، أو كود المنتج..." oninput="debounceUi('breqList', renderFinBillingRequestsList)">
        </div>

        <div class="filters-grid">
          <div class="form-group">
            <label for="breqListStatusFilter">حالة الطلب:</label>
            <select id="breqListStatusFilter" onchange="renderFinBillingRequestsList()">
              <option value="">الكل</option>
              <option value="بانتظار إصدار الفاتورة">بانتظار إصدار الفاتورة</option>
              <option value="تم إصدار الفاتورة">تم إصدار الفاتورة</option>
            </select>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table-compact">
            <thead>
              <tr>
                <th>رقم الطلب</th>
                <th style="text-align:center;">القسم</th>
                <th>التاريخ والوقت</th>
                <th>الجهة / العميل</th>
                <th style="text-align:center;">التصنيف / العملة</th>
                <th style="text-align:center;">الأصناف / القطع</th>
                <th style="text-align:center;">الحالة والفاتورة المرتبطة</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="breqListBody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="tab-price-reqs" class="tab-panel" style="display:none;">
      <div class="prq-grid">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title" id="prqFormHeading" style="color:var(--accent-prq);">🏷️ إنشاء طلب عرض أسعار جديد</h2>
            <span class="draft-badge">مسودة محفوظة تلقائياً</span>
          </div>

          <div id="prqCreateAlert" class="alert-box alert-error"></div>

          <div class="form-group">
            <label>مقدم الطلب / المُصدر:</label>
            <input type="text" id="prqRequesterDisplay" disabled style="font-weight:700; color:var(--primary-blue);">
          </div>

          <div id="prqAdminControlsWrap" style="display:none;">
            <div class="routing-box" style="background:#eef2ff; border-color:#c7d2fe;">
              <label class="check-row" style="padding:2px 0;">
                <input type="checkbox" id="chkPrqDirectQuote" onchange="onPrqDirectModeChange()">
                <span>إصدار كعرض أسعار معتمد ومسعّر مباشرة (بواسطة مسؤول النظام)</span>
              </label>
            </div>

            <div id="prqDirectPricingWrap" style="display:none;">
              <div class="form-group" id="prqUsdRateWrap" style="display:none; background:#eef2ff; padding:10px 12px; border-radius:8px; border:1px solid #c7d2fe;">
                <label for="prqUsdRateInput" style="margin-bottom:4px; color:var(--accent-purple);">سعر صرف الدولار الأمريكي:</label>
                <input type="number" id="prqUsdRateInput" min="1" step="0.01" value="52" oninput="onPrqUsdRateChange()">
              </div>
              <div class="form-group">
                <label>معامل التسعير المباشر (التكلفة ÷ النسبة):</label>
                <div class="ratio-bar" id="prqRatioBar">
                  <button type="button" class="pill-btn" data-ratio="0.50" onclick="setPrqDefaultRatio(0.50)">0.50</button>
                  <button type="button" class="pill-btn" data-ratio="0.70" onclick="setPrqDefaultRatio(0.70)">0.70</button>
                  <button type="button" class="pill-btn ratio-active" data-ratio="0.75" onclick="setPrqDefaultRatio(0.75)">0.75</button>
                  <button type="button" class="pill-btn" data-ratio="0.80" onclick="setPrqDefaultRatio(0.80)">0.80</button>
                </div>
                <input type="number" id="prqCustomRatioInput" min="0.05" max="2" step="0.01" value="0.75" oninput="onPrqCustomRatioInput()">
              </div>
            </div>

            <div class="routing-box" id="prqAdminRoutingBox">
              <div style="font-size:13px; font-weight:800; color:var(--primary-blue); margin-bottom:6px;">
                🔀 توجيه عرض الأسعار إلى الأقسام:
              </div>
              <label class="check-row">
                <input type="checkbox" id="chkPrqSendSales" checked onchange="onPrqAdminRoutingChange()">
                <span>إرسال إلى إدارة المبيعات</span>
              </label>
              <label class="check-row">
                <input type="checkbox" id="chkPrqSendFinance" checked onchange="onPrqAdminRoutingChange()">
                <span>إرسال إلى الإدارة المالية</span>
              </label>
              <div id="prqAdminRouteIndicator" class="route-status-pill"></div>
            </div>
          </div>

          <div class="form-group">
            <label for="prqCustomerInput">اسم الجهة / العميل (إلزامي):</label>
            <input type="text" id="prqCustomerInput" list="entitiesDatalist" placeholder="اختر من الاقتراحات أو اكتب اسم الجهة..." oninput="savePrqField()" autocomplete="off">
          </div>

          <div class="form-group">
            <label>صيغة المخاطبة في العرض:</label>
            <div class="mode-switch teal" style="margin-bottom:0;">
              <button type="button" id="btnPrqSalPlural" class="active" onclick="setPrqSalutation('السادة')">السادة / المحترمين</button>
              <button type="button" id="btnPrqSalSingle" onclick="setPrqSalutation('السيد')">السيد / المحترم</button>
            </div>
          </div>

          <div class="form-group">
            <label>العملة المطلوبة لعرض الأسعار:</label>
            <div class="mode-switch teal" style="margin-bottom:0;">
              <button type="button" id="btnPrqCurrEGP" class="active" onclick="setPrqCurrency('EGP')">جنيه مصري (EGP)</button>
              <button type="button" id="btnPrqCurrUSD" onclick="setPrqCurrency('USD')">دولار أمريكي (USD)</button>
            </div>
          </div>

          <div class="form-group">
            <label for="prqValidityInput">صلاحية العرض بالأيام (0 = بدون):</label>
            <div class="validity-bar" id="prqValidityBar">
              <button type="button" class="pill-btn active" data-days="0" onclick="setPrqValidityPreset(0)">0 (بدون)</button>
              <button type="button" class="pill-btn" data-days="7" onclick="setPrqValidityPreset(7)">7 يوم</button>
              <button type="button" class="pill-btn" data-days="15" onclick="setPrqValidityPreset(15)">15 يوم</button>
              <button type="button" class="pill-btn" data-days="30" onclick="setPrqValidityPreset(30)">30 يوم</button>
            </div>
            <input type="number" id="prqValidityInput" min="0" max="3650" step="1" value="0" placeholder="أدخل عدد الأيام أو 0 لبدون..." oninput="onPrqValidityInput()">
          </div>

          <div class="form-group">
            <label for="prqOpeningText">الجملة الافتتاحية قبل الجدول (قابلة للتعديل):</label>
            <textarea id="prqOpeningText" rows="2" oninput="savePrqField()">نتشرف نحن شركة المحمدين للتجارة والإستيراد والتصدير بأن نرسل لكم بياناً بعرض سعر المنتجات الآتية:</textarea>
          </div>

          <div class="form-group">
            <label for="prqNotes">ملاحظات وشروط إضافية (كل سطر يُرقّم تلقائياً 1، 2، 3...):</label>
            <textarea id="prqNotes" rows="3" placeholder="اكتب كل ملاحظة أو شرط في سطر مستقل ليتم ترقيمها تلقائياً قبل التوقيعات..." oninput="savePrqField()"></textarea>
          </div>

          <button type="button" class="btn btn-teal btn-block" id="btnSubmitPrq" onclick="submitPriceRequest()" style="padding:13px; font-size:15px;">
            📤 إرسال طلب عرض الأسعار
          </button>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🛒 أصناف عرض الأسعار</h2>
            <div class="header-actions">
              <button type="button" class="btn btn-teal btn-sm" onclick="openSingleAddModal('PRQ')">➕ إضافة كود</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="openBulkAddModal('PRQ')">📥 إضافة مجموعة أكواد</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="clearPrqCart()">🗑️ تفريغ القائمة</button>
            </div>
          </div>

          <div class="autocomplete-wrap">
            <label for="prqItemSearch">البحث وإضافة صنف (بكود المنتج، كود المنتج القديم، أو أي كلمة من الوصف):</label>
            <input type="text" id="prqItemSearch" placeholder="اكتب كود المنتج الجديد أو القديم أو كلمة من الوصف..." oninput="searchPrqItems()" onkeydown="handlePrqSearchKey(event)" autocomplete="off">
            <div class="autocomplete-list" id="prqAcList"></div>
          </div>

          <div class="selected-item-box" id="prqSelectedBox" style="border-color:var(--accent-teal);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <strong style="color:var(--primary-blue);" id="prqSelCode"></strong>
                <span style="color:var(--text-muted); font-size:12.5px;" id="prqSelOldCode"></span>
              </div>
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                <span class="qty-badge qty-adj" id="prqSelCostBadge" style="display:none;"></span>
                <div id="prqSelDivBadge"></div>
              </div>
            </div>
            <div style="font-size:13px; margin-top:6px; color:var(--text-main);" id="prqSelDesc"></div>
            <div class="selected-item-row">
              <div style="flex:1; min-width:120px;">
                <label style="margin-bottom:4px;">الكمية المطلوبة (افتراضي 1):</label>
                <input type="number" id="prqSelQty" min="1" step="any" value="1" onkeydown="if(event.key==='Enter'){ event.preventDefault(); addItemToPrqCart(); }">
              </div>
              <div style="flex:1; min-width:130px; display:none;" id="prqSelCostWrap">
                <label style="margin-bottom:4px;">التكلفة المعتمدة (EGP):</label>
                <input type="number" id="prqSelCostInput" min="0" step="any" placeholder="التكلفة..." onkeydown="if(event.key==='Enter'){ event.preventDefault(); addItemToPrqCart(); }">
              </div>
              <button type="button" class="btn btn-teal" onclick="addItemToPrqCart()">➕ إضافة للعرض</button>
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>كود المنتج</th>
                  <th>كود المنتج القديم</th>
                  <th style="text-align:center;">القسم</th>
                  <th>الوصف</th>
                  <th style="text-align:center;">الكمية</th>
                  <th style="text-align:center; display:none;" id="thPrqCartCost">التكلفة (EGP)</th>
                  <th style="text-align:center; display:none;" id="thPrqCartRatio">النسبة</th>
                  <th style="text-align:center; display:none;" id="thPrqCartPrice">سعر البيع</th>
                  <th style="text-align:center; display:none;" id="thPrqCartTotal">الإجمالي</th>
                  <th style="text-align:center;">حذف</th>
                </tr>
              </thead>
              <tbody id="prqCartBody"></tbody>
            </table>
          </div>

          <div class="cart-summary" id="prqSimpleSummary">
            <div>عدد الأصناف المطلوبة: <strong id="prqTotalLines">0</strong></div>
            <div>إجمالي القطع: <strong id="prqTotalQty" style="color:var(--accent-teal); font-size:16px;">0</strong></div>
          </div>

          <div class="invoice-totals-box" id="prqDirectTotalsBox" style="display:none;">
            <div class="inv-total-item">
              <div class="inv-total-label">عدد الأصناف / القطع</div>
              <div class="inv-total-val" id="prqSumItemsCount" style="direction:rtl; font-size:16px;">0 صنف / 0 قطعة</div>
            </div>
            <div class="inv-total-item cost-card">
              <div class="inv-total-label">إجمالي التكلفة (EGP)</div>
              <div class="inv-total-val" id="prqSumCost" style="color:#9a3412;">0.00 EGP</div>
            </div>
            <div class="inv-total-item highlight">
              <div class="inv-total-label">إجمالي سعر البيع النهائي</div>
              <div class="inv-total-val" id="prqSumFinal">0.00 EGP</div>
            </div>
          </div>
        </div>
      </div>

      <div class="card" id="prqListCard">
        <div class="card-header">
          <h2 class="card-title" style="color:var(--primary-blue);">📑 سجل طلبات وعروض الأسعار المعتمدة</h2>
          <span id="prqListSummaryText" style="font-size:13px; color:var(--text-muted); font-weight:700;"></span>
        </div>

        <div class="top-search-bar">
          <span class="top-search-icon">🔍</span>
          <input type="text" class="top-search-input" id="prqListSearch" placeholder="ابحث برقم عرض الأسعار (PRQ)، اسم الجهة، المسعّر، كود المنتج، أو الوصف..." oninput="debounceUi('prqList', renderPriceRequestsList)">
        </div>

        <div class="filters-grid">
          <div class="form-group">
            <label for="prqListStatusFilter">حالة العرض:</label>
            <select id="prqListStatusFilter" onchange="renderPriceRequestsList()">
              <option value="">الكل</option>
              <option value="بانتظار التسعير">بانتظار التسعير</option>
              <option value="تم التسعير">تم التسعير (عرض أسعار معتمد)</option>
              <option value="تم رفض الطلب">تم رفض الطلب</option>
            </select>
          </div>
          <div class="form-group">
            <label for="prqListCurrFilter">العملة:</label>
            <select id="prqListCurrFilter" onchange="renderPriceRequestsList()">
              <option value="">الكل</option>
              <option value="EGP">جنيه مصري (EGP)</option>
              <option value="USD">دولار أمريكي (USD)</option>
            </select>
          </div>
          <div class="form-group" id="prqListDivWrap" style="display:none;">
            <label for="prqListDivFilter">القسم:</label>
            <select id="prqListDivFilter" onchange="renderPriceRequestsList()">
              <option value="">الكل</option>
              <option value="Nefertity">المفروشات (Nefertity)</option>
              <option value="MEi">الملابس (MEi)</option>
              <option value="مشترك">مشترك</option>
            </select>
          </div>
          <div class="form-group" style="display:flex; align-items:flex-end;">
            <button type="button" class="btn btn-outline btn-block" onclick="resetPriceRequestsFilters()">🔄 مسح الفلاتر</button>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table-compact">
            <thead>
              <tr>
                <th>رقم العرض</th>
                <th style="text-align:center;">القسم</th>
                <th>التاريخ والوقت</th>
                <th>الجهة / العميل</th>
                <th style="text-align:center;">الأصناف / القطع</th>
                <th style="text-align:center;">إجمالي عرض الأسعار</th>
                <th>الحالة والمسعّر</th>
                <th style="text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="prqListBody"></tbody>
          </table>
        </div>
      </div>
    </section>
  `;
})();