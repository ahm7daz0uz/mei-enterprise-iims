(function () {
  const mount = document.getElementById("modalsMountDocs");
  if (!mount) return;

  function buildLetterheadHtml(deptId, deptLabel, qrId) {
    return `
      <thead class="print-repeat-head">
        <tr>
          <td>
            <div class="doc-accent-strip"></div>
            <div class="doc-letterhead">
              <div class="doc-brand-block">
                <img src="logo.jpg" alt="MEi Group" onerror="this.style.display='none'">
                <div class="doc-brand-text">
                  <div class="doc-brand-ar">مجموعة المحمدين للتجارة والإستيراد والتصدير</div>
                  <div class="doc-brand-en">MEi Group</div>
                  <div class="doc-brand-dept" id="${deptId}">${deptLabel}</div>
                </div>
              </div>
              <div class="doc-left-meta">
                <div class="doc-contact-groups">
                  <div class="doc-contact-group">
                    <div class="doc-contact-line">
                      <span class="doc-contact-ico"><svg viewBox="0 0 24 24" fill="#e11d48"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg></span>
                      <span>Factory: Fakous, Sharqia, Egypt</span>
                    </div>
                    <div class="doc-contact-line">
                      <span class="doc-contact-ico"><svg viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg></span>
                      <span>Website: <a href="https://meigroup.shop/" target="_blank" rel="noopener noreferrer">www.meigroup.shop</a></span>
                    </div>
                    <div class="doc-contact-line">
                      <span class="doc-contact-ico"><svg viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></span>
                      <span>Email: <a href="mailto:info@mei-uniform.com">info@mei-uniform.com</a></span>
                    </div>
                  </div>
                  <div class="doc-contact-group">
                    <div class="doc-contact-line">
                      <span class="doc-contact-ico"><svg viewBox="0 0 24 24" fill="#be123c"><path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2z"/></svg></span>
                      <span>Tel: +20 55 397 0049</span>
                    </div>
                    <div class="doc-contact-line">
                      <span class="doc-contact-ico"><svg viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="2"><path d="M6 9V4h12v5"/><rect x="4" y="9" width="16" height="9" rx="2"/><path d="M8 14h8M8 18v2h8v-2"/></svg></span>
                      <span>Fax: +20 55 397 7363</span>
                    </div>
                    <div class="doc-contact-line">
                      <span class="doc-contact-ico"><svg viewBox="0 0 24 24" fill="none" stroke="#1e3a8a" stroke-width="2"><rect x="7" y="2" width="10" height="20" rx="2"/><circle cx="12" cy="18" r="1" fill="#1e3a8a"/></svg></span>
                      <span>Mobile: +20 10 5557 7220</span>
                    </div>
                  </div>
                </div>
                <div class="permit-qr-box"><div id="${qrId}"></div></div>
              </div>
            </div>
          </td>
        </tr>
      </thead>
    `;
  }

  mount.innerHTML = `
    <div class="modal-overlay" id="priceReqPrintModal" onclick="if(event.target===this) closeModal('priceReqPrintModal')">
      <div class="modal-box">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--accent-prq);">🏷️ معاينة وحفظ عرض الأسعار</h3>
          <div class="header-actions">
            <button type="button" class="btn btn-pdf-direct btn-sm" onclick="saveCurrentPriceRequestPdf()">💾 حفظ PDF مباشر</button>
            <button type="button" class="btn btn-excel btn-sm" id="btnExportPrqExcel" data-excel-export="doc" onclick="exportCurrentPriceRequestExcel()">📊 تحميل Excel</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="copyCurrentDocSummary('prq')" title="نسخ ملخص نصي جاهز للواتساب أو التليجرام">📋 نسخ ملخص</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="triggerCleanPrint('priceReqDocContent')">🖨️ طباعة ورقية</button>
            <button type="button" class="modal-close" onclick="closeModal('priceReqPrintModal')">×</button>
          </div>
        </div>

        <div class="doc-preview-toolbar">
          <label class="doc-toggle-chip">
            <input type="checkbox" id="chkPrqShowOldCode" checked onchange="toggleDocOldCode('priceReqDocContent', this.checked)">
            <span>إظهار كود المنتج القديم</span>
          </label>
          <div class="pdf-folder-bar">
            <button type="button" class="btn btn-outline btn-xs" onclick="pickDefaultPdfFolder()">📁 اختيار مجلد الحفظ</button>
            <span class="pdf-folder-chip" data-pdf-folder-label>المجلد: التنزيلات الافتراضية</span>
          </div>
        </div>

        <div class="doc-quick-edit-bar">
          <div class="doc-quick-edit-grid">
            <div class="form-group">
              <label for="prqQuickSalutation">صيغة المخاطبة:</label>
              <select id="prqQuickSalutation" onchange="onPrqQuickEditChange()">
                <option value="السادة">السادة / المحترمين</option>
                <option value="السيد">السيد / المحترم</option>
              </select>
            </div>
            <div class="form-group">
              <label for="prqQuickValidity">صلاحية العرض (0 = بدون):</label>
              <input type="number" id="prqQuickValidity" min="0" max="3650" step="1" value="0" oninput="onPrqQuickEditChange()">
            </div>
            <div class="form-group">
              <label for="prqQuickOpening">الجملة الافتتاحية قبل الجدول:</label>
              <input type="text" id="prqQuickOpening" oninput="onPrqQuickEditChange()">
            </div>
          </div>
        </div>

        <div id="priceReqDocContent">
          <div class="printable-doc">
            <table class="print-layout-shell">
              ${buildLetterheadHtml("prqPrintDeptLabel", "إدارة المبيعات", "prqPrintQrContainer")}
              <tbody>
                <tr>
                  <td>
                    <div class="doc-title-wrap">
                      <div class="doc-title-center-box">
                        <div class="permit-doc-type" id="prqPrintTitle">عرض أسعار معتمد</div>
                        <div class="permit-doc-id doc-id-copyable" id="prqPrintId" title="اضغط لنسخ رقم العرض" onclick="copyTextToClipboard(this.textContent)">PRQ-2026-12-30-01</div>
                      </div>
                    </div>

                    <div class="doc-info-grid">
                      <div class="doc-info-card accent-teal">
                        <div class="doc-info-row">
                          <span class="doc-info-label">القسم:</span>
                          <span class="doc-info-value" id="prqPrintDivision"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">الجهة / العميل:</span>
                          <span class="doc-info-value emphasis" id="prqPrintCustomer"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">العملة:</span>
                          <span class="doc-info-value" id="prqPrintCurrency"></span>
                        </div>
                      </div>
                      <div class="doc-info-card">
                        <div class="doc-info-row">
                          <span class="doc-info-label">التاريخ:</span>
                          <span class="doc-info-value serial-ltr" id="prqPrintDate"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">الوقت:</span>
                          <span class="doc-info-value" id="prqPrintTime"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">صلاحية العرض:</span>
                          <span class="doc-info-value" id="prqPrintValidity">بدون</span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">حالة العرض:</span>
                          <span id="prqPrintStatus" class="doc-status-pill"></span>
                        </div>
                      </div>
                    </div>

                    <div class="doc-salutation-box" id="prqPrintSalutationBox">
                      <div class="doc-salutation-top">
                        <span id="prqPrintSalRight">السادة/</span>
                        <span id="prqPrintSalLeft">المحترمين،،،</span>
                      </div>
                      <div class="doc-salutation-greeting">تحية طيبة وبعد ،،،</div>
                      <div class="doc-salutation-opening" id="prqPrintOpeningText">نتشرف نحن شركة المحمدين للتجارة والإستيراد والتصدير بأن نرسل لكم بياناً بعرض سعر المنتجات الآتية:</div>
                    </div>

                    <table class="doc-table">
                      <colgroup>
                        <col style="width:6%;">
                        <col style="width:11%;">
                        <col class="col-old-code" style="width:13%;">
                        <col style="width:auto;">
                        <col style="width:7%;">
                        <col style="width:15%;">
                        <col style="width:14%;">
                      </colgroup>
                      <thead>
                        <tr>
                          <th class="th-nowrap">م</th>
                          <th class="th-nowrap">كود المنتج</th>
                          <th class="th-nowrap col-old-code">كود المنتج القديم</th>
                          <th>الوصف</th>
                          <th class="th-nowrap">الكمية</th>
                          <th class="th-nowrap" id="prqPrintUnitHeader">سعر الوحدة</th>
                          <th class="th-nowrap" id="prqPrintTotalHeader">الإجمالي</th>
                        </tr>
                      </thead>
                      <tbody id="prqPrintItemsBody"></tbody>
                    </table>

                    <div class="doc-closing-bundle">
                      <table class="doc-table doc-closing-item-table">
                        <colgroup>
                          <col style="width:6%;">
                          <col style="width:11%;">
                          <col class="col-old-code" style="width:13%;">
                          <col style="width:auto;">
                          <col style="width:7%;">
                          <col style="width:15%;">
                          <col style="width:14%;">
                        </colgroup>
                        <tbody id="prqPrintLastItemBody"></tbody>
                      </table>

                      <div class="inv-print-totals" id="prqPrintTotalsWrap">
                        <div class="tafqeet-box">
                          <div style="font-size:12px; color:var(--text-muted); margin-bottom:4px;">إجمالي المبلغ كتابةً:</div>
                          <div id="prqPrintTafqeet"></div>
                          <div style="margin-top:8px; font-size:12px; color:var(--text-muted);">
                            إجمالي عدد الأصناف: <strong id="prqPrintLinesCount">0</strong> • إجمالي القطع: <strong id="prqPrintQtyCount">0</strong>
                          </div>
                        </div>

                        <div class="grand-total-box">
                          <div class="grand-total-label">إجمالي سعر البيع النهائي</div>
                          <div class="grand-total-val" id="prqPrintGrandTotal">0.00 EGP</div>
                        </div>
                      </div>

                      <div class="doc-numbered-notes" id="prqPrintNotesWrap" style="display:none;">
                        <div class="doc-numbered-notes-title">الملاحظات والشروط:</div>
                        <ol class="doc-notes-list" id="prqPrintNotesList"></ol>
                      </div>

                      <div class="doc-bottom-section">
                        <div class="permit-signatures">
                          <div class="sig-box">
                            <div>إدارة المبيعات</div>
                            <div class="sig-line"></div>
                          </div>
                          <div class="sig-box">
                            <div>الإدارة المالية</div>
                            <div class="sig-line"></div>
                          </div>
                          <div class="sig-box">
                            <div>العضو المنتدب التنفيذي</div>
                            <div class="sig-line"></div>
                          </div>
                        </div>

                        <div class="doc-footer-credit">تم التطوير بواسطة م. أحمد عزوز - قسم التطوير - مجموعة المحمدين للتجارة والاستيراد والتصدير (MEi Group)</div>
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="printModal" onclick="if(event.target===this) closeModal('printModal')">
      <div class="modal-box">
        <div class="modal-header">
          <h3 class="card-title">🖨️ معاينة وحفظ الإذن المخزني</h3>
          <div class="header-actions">
            <button type="button" class="btn btn-pdf-direct btn-sm" onclick="saveCurrentPermitPdf()">💾 حفظ PDF مباشر</button>
            <button type="button" class="btn btn-excel btn-sm" id="btnExportPermitExcel" data-excel-export="doc" onclick="exportCurrentPermitExcel()">📊 تصدير الإذن Excel</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="copyCurrentDocSummary('permit')" title="نسخ ملخص نصي جاهز للواتساب أو التليجرام">📋 نسخ ملخص</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="triggerCleanPrint('printDocContent')">🖨️ طباعة ورقية</button>
            <button type="button" class="modal-close" onclick="closeModal('printModal')">×</button>
          </div>
        </div>

        <div class="doc-preview-toolbar">
          <label class="doc-toggle-chip">
            <input type="checkbox" id="chkPermitShowOldCode" checked onchange="toggleDocOldCode('printDocContent', this.checked)">
            <span>إظهار كود المنتج القديم</span>
          </label>
          <div class="pdf-folder-bar">
            <button type="button" class="btn btn-outline btn-xs" onclick="pickDefaultPdfFolder()">📁 اختيار مجلد الحفظ</button>
            <span class="pdf-folder-chip" data-pdf-folder-label>المجلد: التنزيلات الافتراضية</span>
          </div>
        </div>

        <div id="printDocContent">
          <div class="printable-doc">
            <table class="print-layout-shell">
              ${buildLetterheadHtml("printDeptLabel", "إدارة المخازن والمستودعات", "printQrContainer")}
              <tbody>
                <tr>
                  <td>
                    <div class="doc-title-wrap">
                      <div class="doc-title-center-box">
                        <div class="permit-doc-type" id="printTypeLabel">إذن تسليم مخزني</div>
                        <div class="permit-doc-id doc-id-copyable" id="printPermitId" title="اضغط لنسخ رقم الإذن" onclick="copyTextToClipboard(this.textContent)">DEL-LOC-2026-12-30-1</div>
                        <div id="printRefWrap" class="doc-linked-permit" style="display:none;">
                          <span>المرجع المرتبط:</span> <span id="printRef" class="serial-ltr"></span>
                        </div>
                      </div>
                    </div>

                    <div class="doc-info-grid">
                      <div class="doc-info-card">
                        <div class="doc-info-row">
                          <span class="doc-info-label">القسم:</span>
                          <span class="doc-info-value" id="printDivision"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">التاريخ:</span>
                          <span class="doc-info-value serial-ltr" id="printDate"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">الوقت:</span>
                          <span class="doc-info-value" id="printTime"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">الجهة / العميل:</span>
                          <span class="doc-info-value emphasis" id="printEntity"></span>
                        </div>
                      </div>
                      <div class="doc-info-card accent-red">
                        <div class="doc-info-row">
                          <span class="doc-info-label">مسؤول المخازن:</span>
                          <span class="doc-info-value" id="printStaff"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">حالة الإذن:</span>
                          <span id="printStatus" class="doc-status-pill"></span>
                        </div>
                        <div class="doc-info-row" id="printRefRow" style="display:none;">
                          <span class="doc-info-label">المرجع المرتبط:</span>
                          <span class="doc-info-value serial-ltr" id="printRefCardVal"></span>
                        </div>
                      </div>
                    </div>

                    <table class="doc-table">
                      <colgroup>
                        <col style="width:6%;">
                        <col style="width:14%;">
                        <col class="col-old-code" style="width:16%;">
                        <col style="width:auto;">
                        <col style="width:10%;">
                      </colgroup>
                      <thead>
                        <tr>
                          <th class="th-nowrap">م</th>
                          <th class="th-nowrap">كود المنتج</th>
                          <th class="th-nowrap col-old-code">كود المنتج القديم</th>
                          <th>الوصف</th>
                          <th class="th-nowrap">الكمية</th>
                        </tr>
                      </thead>
                      <tbody id="printItemsBody"></tbody>
                    </table>

                    <div class="doc-closing-bundle">
                      <table class="doc-table doc-closing-item-table">
                        <colgroup>
                          <col style="width:6%;">
                          <col style="width:14%;">
                          <col class="col-old-code" style="width:16%;">
                          <col style="width:auto;">
                          <col style="width:10%;">
                        </colgroup>
                        <tbody id="printLastItemBody"></tbody>
                      </table>

                      <div class="doc-permit-summary">
                        <span>إجمالي عدد الأصناف: <strong id="printTotalLines">0</strong></span>
                        <span>إجمالي عدد القطع: <strong id="printTotalQty" style="color:var(--primary-red); font-size:15px;">0</strong></span>
                      </div>

                      <div class="doc-receiver-box">
                        <div>اسم المستلم: ........................</div>
                        <div>رقم الهوية / الهاتف: ................</div>
                        <div>توقيع الاستلام: ......................</div>
                      </div>

                      <div class="doc-numbered-notes" id="printNotesWrap" style="display:none;">
                        <div class="doc-numbered-notes-title">الملاحظات والشروط:</div>
                        <ol class="doc-notes-list" id="printNotesList"></ol>
                      </div>

                      <div class="doc-bottom-section">
                        <div class="permit-signatures">
                          <div class="sig-box">
                            <div>مسؤول المخازن</div>
                            <div class="sig-line"></div>
                          </div>
                          <div class="sig-box">
                            <div>مدير المفروشات</div>
                            <div class="sig-line"></div>
                          </div>
                          <div class="sig-box">
                            <div>العضو المنتدب التنفيذي</div>
                            <div class="sig-line"></div>
                          </div>
                        </div>

                        <div class="doc-footer-credit">تم التطوير بواسطة م. أحمد عزوز - قسم التطوير - مجموعة المحمدين للتجارة والاستيراد والتصدير (MEi Group)</div>
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="invoicePrintModal" onclick="if(event.target===this) closeModal('invoicePrintModal')">
      <div class="modal-box">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--accent-purple);">🧾 معاينة وحفظ الفاتورة الرسمية</h3>
          <div class="header-actions">
            <button type="button" class="btn btn-pdf-direct btn-sm" onclick="saveCurrentInvoicePdf()">💾 حفظ PDF مباشر</button>
            <button type="button" class="btn btn-excel btn-sm" id="btnExportSingleInvExcel" data-excel-export="doc" onclick="exportCurrentInvoiceExcel()">📊 تصدير الفاتورة Excel</button>
            <button type="button" class="btn btn-outline btn-sm" id="btnPrintLinkedOutFromInv" style="display:none;" onclick="printLinkedOutFromCurrentInvoice()">📦 نسخة إذن التسليم</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="copyCurrentDocSummary('invoice')" title="نسخ ملخص نصي جاهز للواتساب أو التليجرام">📋 نسخ ملخص</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="triggerCleanPrint('invoiceDocContent')">🖨️ طباعة ورقية</button>
            <button type="button" class="modal-close" onclick="closeModal('invoicePrintModal')">×</button>
          </div>
        </div>

        <div class="doc-preview-toolbar">
          <label class="doc-toggle-chip">
            <input type="checkbox" id="chkInvShowOldCode" checked onchange="toggleDocOldCode('invoiceDocContent', this.checked)">
            <span>إظهار كود المنتج القديم</span>
          </label>
          <div class="pdf-folder-bar">
            <button type="button" class="btn btn-outline btn-xs" onclick="pickDefaultPdfFolder()">📁 اختيار مجلد الحفظ</button>
            <span class="pdf-folder-chip" data-pdf-folder-label>المجلد: التنزيلات الافتراضية</span>
          </div>
        </div>

        <div id="invoiceDocContent">
          <div class="printable-doc">
            <table class="print-layout-shell">
              ${buildLetterheadHtml("invPrintDeptLabel", "إدارة المبيعات", "invPrintQrContainer")}
              <tbody>
                <tr>
                  <td>
                    <div class="doc-title-wrap">
                      <div class="doc-title-center-box">
                        <div class="permit-doc-type" id="invPrintTitle">فاتورة بيع</div>
                        <div class="permit-doc-id doc-id-copyable" id="invPrintId" title="اضغط لنسخ رقم الفاتورة" onclick="copyTextToClipboard(this.textContent)">INV-LOC-2026-12-30-1</div>
                        <div id="invPrintLinkedOutBadge" class="doc-linked-permit" style="display:none;"></div>
                      </div>
                    </div>

                    <div class="doc-info-grid">
                      <div class="doc-info-card">
                        <div class="doc-info-row">
                          <span class="doc-info-label">القسم:</span>
                          <span class="doc-info-value" id="invPrintDivision"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">التاريخ:</span>
                          <span class="doc-info-value serial-ltr" id="invPrintDate"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">الوقت:</span>
                          <span class="doc-info-value" id="invPrintTime"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">التصنيف:</span>
                          <span class="doc-info-value" id="invPrintType"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">العملة:</span>
                          <span class="doc-info-value" id="invPrintCurrency"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">السادة / العميل:</span>
                          <span class="doc-info-value emphasis" id="invPrintCustomer"></span>
                        </div>
                      </div>
                      <div class="doc-info-card accent-red">
                        <div class="doc-info-row">
                          <span class="doc-info-label">مُصدر الفاتورة:</span>
                          <span class="doc-info-value" id="invPrintIssuer"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">حالة الفاتورة:</span>
                          <span id="invPrintStatus" class="doc-status-pill"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">موقف المخازن:</span>
                          <span class="doc-info-value" id="invPrintWhBadge"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">موقف الإدارة المالية:</span>
                          <span class="doc-info-value" id="invPrintFinBadge"></span>
                        </div>
                      </div>
                    </div>

                    <table class="doc-table">
                      <colgroup>
                        <col style="width:6%;">
                        <col style="width:11%;">
                        <col class="col-old-code" style="width:13%;">
                        <col style="width:auto;">
                        <col style="width:7%;">
                        <col style="width:15%;">
                        <col style="width:14%;">
                      </colgroup>
                      <thead>
                        <tr>
                          <th class="th-nowrap">م</th>
                          <th class="th-nowrap">كود المنتج</th>
                          <th class="th-nowrap col-old-code">كود المنتج القديم</th>
                          <th>الوصف</th>
                          <th class="th-nowrap">الكمية</th>
                          <th class="th-nowrap" id="invPrintUnitHeader">سعر الوحدة</th>
                          <th class="th-nowrap" id="invPrintTotalHeader">الإجمالي</th>
                        </tr>
                      </thead>
                      <tbody id="invPrintItemsBody"></tbody>
                    </table>

                    <div class="doc-closing-bundle">
                      <table class="doc-table doc-closing-item-table">
                        <colgroup>
                          <col style="width:6%;">
                          <col style="width:11%;">
                          <col class="col-old-code" style="width:13%;">
                          <col style="width:auto;">
                          <col style="width:7%;">
                          <col style="width:15%;">
                          <col style="width:14%;">
                        </colgroup>
                        <tbody id="invPrintLastItemBody"></tbody>
                      </table>

                      <div class="inv-print-totals">
                        <div class="tafqeet-box">
                          <div style="font-size:12px; color:var(--text-muted); margin-bottom:4px;">إجمالي المبلغ كتابةً:</div>
                          <div id="invPrintTafqeet"></div>
                          <div style="margin-top:8px; font-size:12px; color:var(--text-muted);">
                            إجمالي عدد الأصناف: <strong id="invPrintLinesCount">0</strong> • إجمالي القطع: <strong id="invPrintQtyCount">0</strong>
                          </div>
                        </div>

                        <div class="grand-total-box">
                          <div class="grand-total-label">إجمالي سعر البيع النهائي</div>
                          <div class="grand-total-val" id="invPrintGrandTotal">0.00 EGP</div>
                        </div>
                      </div>

                      <div class="doc-numbered-notes" id="invPrintNotesWrap" style="display:none;">
                        <div class="doc-numbered-notes-title">الملاحظات والشروط:</div>
                        <ol class="doc-notes-list" id="invPrintNotesList"></ol>
                      </div>

                      <div class="doc-bottom-section">
                        <div class="permit-signatures">
                          <div class="sig-box">
                            <div>إدارة المبيعات</div>
                            <div class="sig-line"></div>
                          </div>
                          <div class="sig-box">
                            <div>الإدارة المالية</div>
                            <div class="sig-line"></div>
                          </div>
                          <div class="sig-box">
                            <div>العضو المنتدب التنفيذي</div>
                            <div class="sig-line"></div>
                          </div>
                        </div>

                        <div class="doc-footer-credit">تم التطوير بواسطة م. أحمد عزوز - قسم التطوير - مجموعة المحمدين للتجارة والاستيراد والتصدير (MEi Group)</div>
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="conReportPrintModal" onclick="if(event.target===this) closeModal('conReportPrintModal')">
      <div class="modal-box modal-xl">
        <div class="modal-header">
          <h3 class="card-title" style="color:var(--accent-con);">🧵 معاينة وحفظ تقرير الاستهلاك</h3>
          <div class="header-actions">
            <button type="button" class="btn btn-pdf-direct btn-sm" onclick="saveCurrentConReportPdf()">💾 حفظ PDF مباشر</button>
            <button type="button" class="btn btn-excel btn-sm" id="btnExportConReportExcel" data-excel-export="doc" onclick="exportCurrentConReportExcel()">📊 تصدير التقرير Excel</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="copyCurrentDocSummary('con')" title="نسخ ملخص نصي جاهز للواتساب أو التليجرام">📋 نسخ ملخص</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="triggerCleanPrint('conReportDocContent')">🖨️ طباعة ورقية</button>
            <button type="button" class="modal-close" onclick="closeModal('conReportPrintModal')">×</button>
          </div>
        </div>

        <div class="doc-preview-toolbar">
          <label class="doc-toggle-chip">
            <input type="checkbox" id="chkConShowOldCode" checked onchange="toggleDocOldCode('conReportDocContent', this.checked)">
            <span>إظهار كود المنتج القديم</span>
          </label>
          <div class="pdf-folder-bar">
            <button type="button" class="btn btn-outline btn-xs" onclick="pickDefaultPdfFolder()">📁 اختيار مجلد الحفظ</button>
            <span class="pdf-folder-chip" data-pdf-folder-label>المجلد: التنزيلات الافتراضية</span>
          </div>
        </div>

        <div id="conReportDocContent">
          <div class="printable-doc">
            <table class="print-layout-shell">
              ${buildLetterheadHtml("conPrintDeptLabel", "إستهلاكات المفروشات", "conPrintQrContainer")}
              <tbody>
                <tr>
                  <td>
                    <div class="doc-title-wrap">
                      <div class="doc-title-center-box">
                        <div class="permit-doc-type" id="conPrintTitle">تقرير استهلاك</div>
                        <div class="permit-doc-id doc-id-copyable" id="conPrintId" title="اضغط لنسخ رقم التقرير" onclick="copyTextToClipboard(this.textContent)">CON-2026-12-31-01</div>
                      </div>
                    </div>

                    <div class="doc-info-grid">
                      <div class="doc-info-card accent-con">
                        <div class="doc-info-row">
                          <span class="doc-info-label">القسم:</span>
                          <span class="doc-info-value" id="conPrintDivision">Nefertity</span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">مقدم الطلب:</span>
                          <span class="doc-info-value emphasis" id="conPrintRequester"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">مسؤول الاستهلاكات:</span>
                          <span class="doc-info-value" id="conPrintOfficer"></span>
                        </div>
                      </div>
                      <div class="doc-info-card">
                        <div class="doc-info-row">
                          <span class="doc-info-label">توقيت الطلب:</span>
                          <span class="doc-info-value" id="conPrintRequestAt"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">توقيت الاعتماد:</span>
                          <span class="doc-info-value" id="conPrintCompletedAt"></span>
                        </div>
                        <div class="doc-info-row">
                          <span class="doc-info-label">حالة التقرير:</span>
                          <span id="conPrintStatus" class="doc-status-pill"></span>
                        </div>
                      </div>
                    </div>

                    <table class="doc-table" id="conPrintMainTable">
                      <colgroup id="conPrintColGroup"></colgroup>
                      <thead id="conPrintThead"></thead>
                      <tbody id="conPrintItemsBody"></tbody>
                    </table>

                    <div class="doc-closing-bundle">
                      <table class="doc-table doc-closing-item-table" id="conPrintLastTable">
                        <colgroup id="conPrintLastColGroup"></colgroup>
                        <tbody id="conPrintLastItemBody"></tbody>
                      </table>

                      <div class="doc-numbered-notes" id="conPrintNotesWrap" style="display:none;">
                        <div class="doc-numbered-notes-title">الملاحظات والشروط:</div>
                        <ol class="doc-notes-list" id="conPrintNotesList"></ol>
                      </div>

                      <div class="doc-bottom-section">
                        <div class="permit-signatures">
                          <div class="sig-box">
                            <div>مقدم الطلب</div>
                            <div class="sig-line"></div>
                          </div>
                          <div class="sig-box">
                            <div>مسؤول الاستهلاكات</div>
                            <div class="sig-line"></div>
                          </div>
                          <div class="sig-box">
                            <div>العضو المنتدب التنفيذي</div>
                            <div class="sig-line"></div>
                          </div>
                        </div>

                        <div class="doc-footer-credit">تم التطوير بواسطة م. أحمد عزوز - قسم التطوير - مجموعة المحمدين للتجارة والاستيراد والتصدير (MEi Group)</div>
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
})();