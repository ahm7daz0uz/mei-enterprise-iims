function resetFinanceFilters() {
  ["finSearch", "finInvTypeFilter", "finCurrency", "finStatusFilter", "finDivFilter", "finDateFrom", "finDateTo"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  renderFinancePortal();
}

function getFilteredFinanceInvoices() {
  const q          = (document.getElementById("finSearch")?.value || "").trim().toLowerCase();
  const typeFilter = document.getElementById("finInvTypeFilter")?.value || "";
  const curr       = document.getElementById("finCurrency")?.value || "";
  const status     = document.getElementById("finStatusFilter")?.value || "";
  const divFilter  = document.getElementById("finDivFilter")?.value || "";
  const dateFrom   = document.getElementById("finDateFrom")?.value || "";
  const dateTo     = document.getElementById("finDateTo")?.value || "";

  return (state.invoices || []).filter(inv => {
    if (inv.sendToFinance !== "نعم") return false;
    if (typeFilter && (inv.invoiceType || "محلي") !== typeFilter) return false;
    if (curr       && inv.currency !== curr)                      return false;
    if (divFilter  && inv.division !== divFilter)                 return false;

    if (status) {
      if (status === "ملغاة") {
        if (inv.status !== "ملغاة" && inv.financeStatus !== "ملغاة") return false;
      } else {
        if (inv.status === "ملغاة" || inv.financeStatus !== status) return false;
      }
    }

    if (dateFrom && inv.date < dateFrom) return false;
    if (dateTo   && inv.date > dateTo)   return false;

    if (q) {
      const itemsText = (inv.items || []).map(i => `${i.code} ${i.oldCode} ${i.desc}`).join(" ");
      const hay = `${inv.invoiceId} ${inv.linkedOutId} ${inv.customer} ${inv.issuer} ${inv.invoiceType || ""} ${inv.financeNotes || ""} ${itemsText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

function renderFinancePortal() {
  const tbody   = document.getElementById("financeInvoicesBody");
  const summary = document.getElementById("finSummaryText");
  if (!tbody) return;

  const filtered  = getFilteredFinanceInvoices();
  const canReview = Boolean(state.permissions.canFinanceReview);

  if (summary) {
    summary.textContent = `إجمالي الفواتير المعروضة: ${filtered.length} فاتورة`;
  }

  if (filtered.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      9,
      "💼",
      "لا توجد فواتير مطابقة لمعايير التصفية الحالية",
      "ستظهر هنا تلقائياً جميع الفواتير الموجهة من إدارة المبيعات للمراجعة والتسجيل المالي."
    );
  } else {
    tbody.innerHTML = filtered.map(inv => {
      const safeId     = escapeAttr(inv.invoiceId);
      const safeOutId  = escapeAttr(inv.linkedOutId && inv.linkedOutId !== "-" ? inv.linkedOutId : "");
      const isCanceled = inv.status === "ملغاة";
      const isPending  = !isCanceled && inv.financeStatus === "بانتظار تسجيل الفاتورة";
      const sym        = inv.currency === "USD" ? "$" : "EGP";

      return `
        <tr style="${isCanceled ? "opacity:0.6;" : ""}">
          <td class="code-cell">
            <a href="javascript:void(0)" class="doc-link serial-ltr" onclick="reprintInvoiceById('${safeId}')" title="انقر لفتح ومعاينة الفاتورة الرسمية">
              ${escapeHtml(inv.invoiceId)}
            </a>
            ${inv.linkedOutId && inv.linkedOutId !== "-" ? `<div class="approver-sub">إذن تسليم: <span class="serial-ltr">${escapeHtml(inv.linkedOutId)}</span></div>` : ""}
            <div style="margin-top:4px; display:flex; gap:4px; flex-wrap:wrap; justify-content:flex-end;">
              ${renderInvoiceTypeBadge(inv.invoiceTypeCode || inv.invoiceType)}
              ${renderInvoiceLifecycleBadge(inv)}
            </div>
          </td>
          <td style="text-align:center;">${renderDivisionBadge(inv.division)}</td>
          <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(inv.date, inv.time))}</td>
          <td><strong>${escapeHtml(inv.customer)}</strong></td>
          <td>${escapeHtml(inv.issuer)}</td>
          <td class="money-cell" style="font-weight:800; color:var(--primary-blue);">${formatMoney(inv.finalTotal)} ${sym}</td>
          <td>${renderApprovalBadgeHtml(inv.warehouseStatus, inv.warehouseApprover, inv.warehouseApprovedAt, inv.warehouseNotes)}</td>
          <td>${renderApprovalBadgeHtml(inv.financeStatus, inv.financeApprover, inv.financeApprovedAt, inv.financeNotes)}</td>
          <td style="text-align:center;">
            <div class="actions-wrap">
              ${canReview && isPending
                ? `<button type="button" class="btn btn-teal btn-xs" onclick="openFinanceDecisionModal('${safeId}')">✅ تسجيل / مراجعة</button>`
                : `<button type="button" class="btn btn-outline btn-xs" onclick="openFinanceDecisionModal('${safeId}')">👁️ التفاصيل</button>`
              }
              <button type="button" class="btn btn-purple btn-xs" onclick="reprintInvoiceById('${safeId}')">🖨️ الفاتورة</button>
              <button type="button" class="btn btn-excel btn-xs" onclick="exportInvoiceByIdExcel('${safeId}')">📊 Excel</button>
              <button type="button" class="btn btn-outline btn-xs" onclick="openAuditTimeline('${safeId}', '${safeOutId}')">🕒 السجل</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  renderFinanceBillingNotices();
}

function renderFinanceBillingNotices() {
  const card  = document.getElementById("finBillingNoticesCard");
  const tbody = document.getElementById("finBillingNoticesBody");
  if (!card || !tbody) return;

  const divFilter = document.getElementById("finDivFilter")?.value || "";
  const pendingNotices = (state.billingRequests || []).filter(req => {
    if (req.sendToFinance !== "نعم") return false;
    if (req.status === "تم إصدار الفاتورة" || req.status === "ملغي") return false;
    if (divFilter && req.division !== divFilter) return false;
    return true;
  });

  if (pendingNotices.length === 0) {
    card.style.display = "none";
    return;
  }

  card.style.display = "block";
  tbody.innerHTML = pendingNotices.map(req => {
    const safePermitId = escapeAttr(req.permitId);
    const totalPieces  = roundQty((req.items || []).reduce((s, it) => s + (Number(it.qty) || 0), 0));

    return `
      <tr>
        <td class="code-cell"><span class="serial-ltr">${escapeHtml(req.permitId)}</span></td>
        <td style="text-align:center;">${renderDivisionBadge(req.division)}</td>
        <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(req.date, req.time))}</td>
        <td>
          <strong>${escapeHtml(req.entity)}</strong>
          ${req.notes ? `<div class="approver-sub">${escapeHtml(truncateText(req.notes, 55))}</div>` : ""}
        </td>
        <td>${escapeHtml(req.staff)}</td>
        <td style="text-align:center; font-weight:700;">${(req.items || []).length} صنف / ${totalPieces} قطعة</td>
        <td style="text-align:center;">
          <span class="qty-badge qty-low" style="font-size:11.5px;">${escapeHtml(req.status)}</span>
        </td>
        <td style="text-align:center;">
          <button type="button" class="btn btn-outline btn-xs" onclick="openAuditTimeline('${safePermitId}', '')">🕒 السجل</button>
        </td>
      </tr>
    `;
  }).join("");
}

function openFinanceDecisionModal(invoiceId) {
  const target = (invoiceId || "").toString().trim();
  const inv    = (state.invoices || []).find(i => (i.invoiceId || "").trim() === target);
  if (!inv) {
    showToast("تعذر العثور على الفاتورة المطلوبة؛ يرجى الضغط على «مزامنة فورية».", true);
    return;
  }

  state.pendingFinDecisionInvId = inv.invoiceId;
  hideAlert("finDecAlert");

  const sym           = inv.currency === "USD" ? "$" : "EGP";
  const lifecycle     = getInvoiceLifecycle(inv);
  const isCanceled    = inv.status === "ملغاة";
  const isRecorded    = inv.financeStatus === "تم تسجيل الفاتورة";
  const canTakeAction = Boolean(state.permissions.canFinanceReview) && !isCanceled && !isRecorded;

  const whStatusLine = inv.warehouseApprover
    ? `${inv.warehouseStatus} (${inv.warehouseApprover})`
    : (inv.warehouseStatus || "غير موجه");

  document.getElementById("finDecSummary").innerHTML = `
    <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; align-items:center;">
      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
        <strong>رقم الفاتورة:</strong>
        <span class="serial-ltr" style="color:var(--primary-red); font-weight:800;">${escapeHtml(inv.invoiceId)}</span>
        ${renderInvoiceTypeBadge(inv.invoiceTypeCode || inv.invoiceType)}
        ${renderDivisionBadge(inv.division)}
        ${renderInvoiceLifecycleBadge(inv)}
      </div>
      <div><strong>التاريخ والوقت:</strong> ${escapeHtml(formatDateTime12h(inv.date, inv.time))}</div>
    </div>
    <div style="margin-top:4px;">
      <strong>العميل / الجهة:</strong> ${escapeHtml(inv.customer)}
      • <strong>مُصدر الفاتورة:</strong> ${escapeHtml(inv.issuer)}
    </div>
    <div style="margin-top:4px;">
      <strong>إجمالي سعر البيع النهائي:</strong> <span class="money-cell" style="color:var(--primary-blue); font-weight:800;">${formatMoney(inv.finalTotal)} ${sym}</span>
      • <strong>موقف المخازن:</strong> ${escapeHtml(whStatusLine)}
    </div>
    <div style="margin-top:4px;">
      <strong>موقف الإدارة المالية:</strong> ${escapeHtml(inv.financeStatus)}
      ${inv.financeApprover ? ` — بواسطة <strong>${escapeHtml(inv.financeApprover)}</strong> (${escapeHtml(formatStamp12h(inv.financeApprovedAt || ""))})` : ""}
      • <strong>حالة الدورة:</strong> ${escapeHtml(lifecycle.label)}
    </div>
    ${inv.notes ? `<div style="margin-top:4px; color:var(--text-muted);"><strong>ملاحظات الفاتورة:</strong> ${escapeHtml(inv.notes)}</div>` : ""}
  `;

  document.getElementById("finDecItemsBody").innerHTML = (inv.items || []).map(it => `
    <tr>
      <td class="code-cell"><span class="serial-ltr">${escapeHtml(it.code)}</span></td>
      <td class="desc-cell" style="min-width:170px; font-size:12.5px;">${escapeHtml(it.desc)}</td>
      <td style="text-align:center; font-weight:700;">${it.qty}</td>
      <td class="money-cell" style="font-weight:700;">${formatMoney(it.unitPrice)} ${sym}</td>
      <td class="money-cell" style="font-weight:800; color:var(--primary-blue);">${formatMoney(it.lineTotal)} ${sym}</td>
    </tr>
  `).join("");

  const notesEl   = document.getElementById("finDecNotes");
  const approveEl = document.getElementById("btnFinApprove");
  const rejectEl  = document.getElementById("btnFinReject");

  notesEl.value           = inv.financeNotes || "";
  notesEl.disabled        = !canTakeAction;
  approveEl.style.display = canTakeAction ? "inline-flex" : "none";
  rejectEl.style.display  = canTakeAction ? "inline-flex" : "none";

  document.getElementById("finDecisionModal").style.display = "flex";
}

async function submitFinanceDecision(decision) {
  if (state.isBusy) return;
  hideAlert("finDecAlert");
  const invoiceId = state.pendingFinDecisionInvId;
  const notes     = (document.getElementById("finDecNotes").value || "").trim();

  if (decision === "reject" && !notes) {
    showAlert("finDecAlert", "يرجى توضيح سبب رفض الفاتورة قبل حفظ القرار.");
    return;
  }

  const confirmMsg = decision === "approve"
    ? `تأكيد اعتماد وتسجيل الفاتورة رقم (${invoiceId}) في سجلات الإدارة المالية؟`
    : `تأكيد رفض الفاتورة رقم (${invoiceId}) وإخطار إدارة المبيعات بالسبب المذكور؟`;
  if (!confirm(confirmMsg)) return;

  const approveEl = document.getElementById("btnFinApprove");
  const rejectEl  = document.getElementById("btnFinReject");
  if (approveEl) approveEl.disabled = true;
  if (rejectEl)  rejectEl.disabled  = true;

  startSteppedLoader("financeDecision");
  try {
    const res = await apiPost({
      action:    "decideFinanceInvoice",
      userName:  state.user.name,
      pin:       state.pin,
      invoiceId: invoiceId,
      decision:  decision,
      notes:     notes
    });

    if (!res.ok) {
      if (res.authError) { closeModal("finDecisionModal"); handleLogout(false); return; }
      showAlert("finDecAlert", res.error || "تعذر تثبيت القرار المالي.");
      return;
    }

    closeModal("finDecisionModal");
    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);
  } catch (err) {
    showAlert("finDecAlert", "تعذر الاتصال بالخادم أثناء تثبيت القرار المالي، يرجى المحاولة مجدداً.");
  } finally {
    if (approveEl) approveEl.disabled = false;
    if (rejectEl)  rejectEl.disabled  = false;
    stopSteppedLoader();
  }
}

function quickAddToPriceReq(code) {
  switchTab("price-reqs");
  selectPrqItem(code);
  const qtyEl = document.getElementById("prqSelQty");
  if (qtyEl) {
    qtyEl.focus();
    qtyEl.select();
  }
}

function setPrqCurrency(curr) {
  state.prqCart.currency = curr === "USD" ? "USD" : "EGP";
  const btnEgp = document.getElementById("btnPrqCurrEGP");
  const btnUsd = document.getElementById("btnPrqCurrUSD");
  if (btnEgp) btnEgp.classList.toggle("active", state.prqCart.currency === "EGP");
  if (btnUsd) btnUsd.classList.toggle("active", state.prqCart.currency === "USD");
  savePrqDraftToStorage();
}

function savePrqField() {
  state.prqCart.customer = (document.getElementById("prqCustomerInput")?.value || "").trim();
  state.prqCart.notes    = document.getElementById("prqNotes")?.value || "";
  savePrqDraftToStorage();
}

function savePrqDraftToStorage() {
  try { localStorage.setItem(PRQ_DRAFT_STORAGE_KEY, JSON.stringify(state.prqCart)); } catch (e) {}
}

function loadPrqDraftFromStorage() {
  try {
    const raw = localStorage.getItem(PRQ_DRAFT_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.items)) {
      state.prqCart = Object.assign(state.prqCart, parsed);
    }
  } catch (e) {}
}

function restorePrqDraftUI() {
  const custEl  = document.getElementById("prqCustomerInput");
  const notesEl = document.getElementById("prqNotes");
  if (custEl)  custEl.value  = state.prqCart.customer || "";
  if (notesEl) notesEl.value = state.prqCart.notes || "";
  setPrqCurrency(state.prqCart.currency || "EGP");
  renderPrqCart();
}

function searchPrqItems() {
  const rawQ   = (document.getElementById("prqItemSearch")?.value || "").trim().toLowerCase();
  const listEl = document.getElementById("prqAcList");
  if (!listEl) return;
  if (!rawQ) { listEl.style.display = "none"; return; }

  const tokens  = rawQ.split(/\s+/).filter(Boolean);
  const catalog = getPriceCatalogItems();
  const matches = [];

  for (let i = 0; i < catalog.length; i++) {
    const it  = catalog[i];
    const hay = `${it.code} ${it.oldCode} ${it.desc}`.toLowerCase();
    if (tokens.every(t => hay.includes(t))) {
      matches.push(it);
      if (matches.length >= 25) break;
    }
  }

  if (matches.length === 0) {
    listEl.innerHTML = `<div style="padding:12px; text-align:center; color:var(--text-muted); font-size:13px;">لا توجد أصناف مطابقة داخل نطاق قطاعك</div>`;
  } else {
    listEl.innerHTML = matches.map(it => {
      const safeCode = escapeAttr(it.code);
      return `
        <div class="ac-item" onclick="selectPrqItem('${safeCode}')">
          <div style="flex:1;">
            <div>
              <strong style="color:var(--primary-blue);">${escapeHtml(it.code)}</strong>
              <span class="ac-meta"> | كود قديم: ${escapeHtml(it.oldCode || "-")}</span>
            </div>
            <div class="ac-desc">${escapeHtml(truncateText(it.desc, 100))}</div>
          </div>
          ${renderDivisionBadge(it.division)}
        </div>
      `;
    }).join("");
  }
  listEl.style.display = "block";
}

function handlePrqSearchKey(e) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const q = (document.getElementById("prqItemSearch")?.value || "").trim();
  if (!q) return;

  if (state.priceCatalogMap.has(q)) {
    selectPrqItem(q);
    document.getElementById("prqSelQty")?.focus();
    return;
  }

  const catalog    = getPriceCatalogItems();
  const oldMatches = catalog.filter(it => (it.oldCode || "").toLowerCase() === q.toLowerCase());
  if (oldMatches.length === 1) {
    selectPrqItem(oldMatches[0].code);
    document.getElementById("prqSelQty")?.focus();
  }
}

function selectPrqItem(code) {
  const item = state.priceCatalogMap.get(code);
  if (!item) return;

  state.selectedItem.PRQ = item;
  document.getElementById("prqAcList").style.display      = "none";
  document.getElementById("prqItemSearch").value          = "";
  document.getElementById("prqSelCode").textContent       = `كود المنتج: ${item.code}`;
  document.getElementById("prqSelOldCode").textContent    = ` (قديم: ${item.oldCode || "-"})`;
  document.getElementById("prqSelDivBadge").innerHTML     = renderDivisionBadge(item.division);
  document.getElementById("prqSelDesc").textContent       = item.desc;
  document.getElementById("prqSelQty").value              = 1;
  document.getElementById("prqSelectedBox").style.display = "block";
}

function addItemToPrqCart() {
  hideAlert("prqCreateAlert");
  const item = state.selectedItem.PRQ;
  if (!item) return;

  const qty = Number(document.getElementById("prqSelQty")?.value);
  if (isNaN(qty) || qty <= 0) {
    showAlert("prqCreateAlert", "يرجى إدخال كمية صحيحة أكبر من صفر.");
    return;
  }

  const existing = state.prqCart.items.find(c => c.code === item.code);
  if (existing) existing.qty = roundQty(existing.qty + qty);
  else state.prqCart.items.push({ code: item.code, qty: roundQty(qty) });

  state.selectedItem.PRQ = null;
  document.getElementById("prqSelectedBox").style.display = "none";
  document.getElementById("prqItemSearch")?.focus();
  savePrqDraftToStorage();
  renderPrqCart();
}

function addBulkItemsToPrqCart(itemsList) {
  let added     = 0;
  const skipped = [];

  (itemsList || []).forEach(entry => {
    const rec = state.priceCatalogMap.get(entry.code);
    if (!rec) { skipped.push(entry.code); return; }

    const existing = state.prqCart.items.find(c => c.code === rec.code);
    if (existing) existing.qty = roundQty(existing.qty + entry.qty);
    else state.prqCart.items.push({ code: rec.code, qty: roundQty(entry.qty) });
    added++;
  });

  savePrqDraftToStorage();
  renderPrqCart();
  return { added, skipped };
}

function updatePrqItemQty(code, rawVal) {
  hideAlert("prqCreateAlert");
  const qty = Number(rawVal);
  const row = state.prqCart.items.find(c => c.code === code);
  if (!row) return;
  if (isNaN(qty) || qty <= 0) {
    showAlert("prqCreateAlert", "يجب أن تكون الكمية أكبر من صفر.");
    renderPrqCart();
    return;
  }
  row.qty = roundQty(qty);
  savePrqDraftToStorage();
  renderPrqCart();
}

function removePrqItem(code) {
  state.prqCart.items = state.prqCart.items.filter(c => c.code !== code);
  savePrqDraftToStorage();
  renderPrqCart();
}

function clearPrqCart() {
  if (state.prqCart.items.length === 0) return;
  if (!confirm("هل ترغب في تفريغ جميع الأصناف من مسودة طلب الأسعار الحالية؟")) return;
  state.prqCart.items = [];
  savePrqDraftToStorage();
  renderPrqCart();
}

function renderPrqCart() {
  const tbody = document.getElementById("prqCartBody");
  if (!tbody) return;

  const items  = state.prqCart.items || [];
  let totalQty = 0;

  if (items.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      6,
      "🏷️",
      "قائمة طلب الأسعار فارغة حالياً",
      "ابحث بالأعلى بالكود الجديد أو القديم أو كلمة من الوصف، أو استخدم زري «إضافة كود» أو «إضافة مجموعة أكواد»."
    );
  } else {
    tbody.innerHTML = items.map(ci => {
      const rec      = state.priceCatalogMap.get(ci.code) || { oldCode: "-", desc: "صنف غير مسجل أو خارج قطاعك", division: "" };
      const safeCode = escapeAttr(ci.code);
      totalQty      += Number(ci.qty) || 0;

      return `
        <tr>
          <td class="code-cell"><span class="serial-ltr">${escapeHtml(ci.code)}</span></td>
          <td class="old-code-cell">${escapeHtml(rec.oldCode || "-")}</td>
          <td style="text-align:center;">${renderDivisionBadge(rec.division)}</td>
          <td class="desc-cell" style="min-width:190px; font-size:12.5px;">${escapeHtml(truncateText(rec.desc, 110))}</td>
          <td style="text-align:center;">
            <input type="number" class="qty-input-inline" value="${ci.qty}" min="1" step="any" onchange="updatePrqItemQty('${safeCode}', this.value)">
          </td>
          <td style="text-align:center;">
            <button type="button" class="btn btn-outline btn-xs" style="color:var(--danger);" onclick="removePrqItem('${safeCode}')">✕</button>
          </td>
        </tr>
      `;
    }).join("");
  }

  const linesEl = document.getElementById("prqTotalLines");
  const qtyEl   = document.getElementById("prqTotalQty");
  const badgeEl = document.getElementById("badgeCartPrq");
  if (linesEl) linesEl.textContent = items.length;
  if (qtyEl)   qtyEl.textContent   = roundQty(totalQty);
  if (badgeEl) badgeEl.textContent = items.length;
}

async function submitPriceRequest() {
  if (state.isBusy) return;
  hideAlert("prqCreateAlert");
  const customer = (document.getElementById("prqCustomerInput")?.value || "").trim();
  const notes    = (document.getElementById("prqNotes")?.value || "").trim();
  const currency = state.prqCart.currency || "EGP";
  const items    = state.prqCart.items || [];

  if (!customer) {
    showAlert("prqCreateAlert", "يرجى تحديد اسم الجهة أو العميل (حقل إلزامي) قبل إرسال طلب الأسعار.");
    document.getElementById("prqCustomerInput")?.focus();
    return;
  }
  if (items.length === 0) {
    showAlert("prqCreateAlert", "قائمة الأصناف فارغة؛ يرجى إضافة صنف واحد على الأقل.");
    return;
  }

  const totalPieces = roundQty(items.reduce((s, it) => s + (Number(it.qty) || 0), 0));
  const currLabel   = currency === "USD" ? "دولار أمريكي (USD)" : "جنيه مصري (EGP)";
  if (!confirm(`تأكيد إرسال طلب أسعار إلى إدارة المبيعات؟\n• الجهة / العميل: ${customer}\n• العملة المطلوبة: ${currLabel}\n• عدد الأصناف: ${items.length} صنف (${totalPieces} قطعة)`)) {
    return;
  }

  const submitBtn = document.getElementById("btnSubmitPrq");
  if (submitBtn) submitBtn.disabled = true;

  startSteppedLoader("priceRequest");
  try {
    const res = await apiPost({
      action:   "createPriceRequest",
      userName: state.user.name,
      pin:      state.pin,
      customer: customer,
      currency: currency,
      notes:    notes,
      items:    items.map(it => ({ code: it.code, qty: it.qty }))
    });

    if (!res.ok) {
      if (res.authError) { handleLogout(false); return; }
      showAlert("prqCreateAlert", res.error || "تعذر إرسال طلب الأسعار.");
      return;
    }

    state.prqCart.items = [];
    state.prqCart.notes = "";
    const notesEl = document.getElementById("prqNotes");
    if (notesEl) notesEl.value = "";
    savePrqDraftToStorage();

    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);
  } catch (err) {
    showAlert("prqCreateAlert", "تعذر الاتصال بالخادم أثناء إرسال طلب الأسعار، يرجى المحاولة مجدداً.");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
    stopSteppedLoader();
  }
}

function resetPriceRequestsFilters() {
  ["prqListSearch", "prqListStatusFilter", "prqListCurrFilter", "prqListDivFilter"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  renderPriceRequestsList();
}

function renderPriceRequestsList() {
  const tbody   = document.getElementById("prqListBody");
  const summary = document.getElementById("prqListSummaryText");
  if (!tbody) return;

  const q         = (document.getElementById("prqListSearch")?.value || "").trim().toLowerCase();
  const status    = document.getElementById("prqListStatusFilter")?.value || "";
  const curr      = document.getElementById("prqListCurrFilter")?.value || "";
  const divFilter = document.getElementById("prqListDivFilter")?.value || "";

  const list = (state.priceRequests || []).filter(prq => {
    if (status    && prq.status   !== status)    return false;
    if (curr      && prq.currency !== curr)      return false;
    if (divFilter && prq.division !== divFilter) return false;
    if (q) {
      const itemsTxt = (prq.items || []).map(i => `${i.code} ${i.oldCode} ${i.desc}`).join(" ");
      const hay = `${prq.requestId} ${prq.customer} ${prq.requester} ${prq.pricedBy || ""} ${prq.notes || ""} ${prq.salesNotes || ""} ${itemsTxt}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (summary) summary.textContent = `إجمالي الطلبات المعروضة: ${list.length} طلب`;

  if (list.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      8,
      "📑",
      "لا توجد طلبات أسعار مطابقة لمعايير التصفية الحالية",
      "يمكنك إنشاء طلب أسعار جديد بالأعلى ليصل فوراً إلى إدارة المبيعات للتسعير."
    );
    return;
  }

  tbody.innerHTML = list.map(prq => {
    const safeId      = escapeAttr(prq.requestId);
    const totalPieces = roundQty((prq.items || []).reduce((s, it) => s + (Number(it.qty) || 0), 0));
    const isPriced    = prq.status === "تم التسعير";
    const sym         = prq.currency === "USD" ? "$" : "EGP";

    const totalCell = isPriced
      ? `<strong class="money-cell" style="color:var(--primary-blue);">${formatMoney(prq.grandTotal)} ${sym}</strong>`
      : `<span style="color:var(--text-muted); font-size:12.5px; font-weight:700;">${prq.status === "تم رفض الطلب" ? "مرفوض" : `بانتظار التسعير (${prq.currency})`}</span>`;

    return `
      <tr>
        <td class="code-cell">
          <a href="javascript:void(0)" class="doc-link serial-ltr" onclick="openPriceReqPrintModalById('${safeId}')" title="انقر لمعاينة بيان الأسعار">
            ${escapeHtml(prq.requestId)}
          </a>
        </td>
        <td style="text-align:center;">${renderDivisionBadge(prq.division)}</td>
        <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(prq.date, prq.time))}</td>
        <td>
          <strong>${escapeHtml(prq.customer)}</strong>
          <div class="approver-sub">مقدم الطلب: ${escapeHtml(prq.requester)}</div>
        </td>
        <td style="text-align:center; font-weight:700;">${(prq.items || []).length} صنف / ${totalPieces} قطعة</td>
        <td class="money-cell">${totalCell}</td>
        <td>${renderPriceReqStatusBadge(prq.status, prq.pricedBy, prq.pricedAt, prq.salesNotes)}</td>
        <td style="text-align:center;">
          <div class="actions-wrap">
            <button type="button" class="btn ${isPriced ? "btn-teal" : "btn-outline"} btn-xs" onclick="openPriceReqPrintModalById('${safeId}')">${isPriced ? "👁️ عرض الأسعار" : "👁️ التفاصيل"}</button>
            <button type="button" class="btn btn-excel btn-xs" onclick="exportPriceRequestByIdExcel('${safeId}')">📊 Excel</button>
            <button type="button" class="btn btn-outline btn-xs" onclick="openAuditTimeline('${safeId}', '')">🕒 السجل</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function openPriceReqPrintModalById(requestId) {
  const target = (requestId || "").toString().trim();
  const prq    = (state.priceRequests || []).find(r => (r.requestId || "").trim() === target);
  if (!prq) {
    showToast("تعذر العثور على طلب الأسعار المطلوب؛ يرجى الضغط على «مزامنة فورية».", true);
    return;
  }
  openPriceReqPrintModal(prq);
}

function openPriceReqPrintModal(prq) {
  if (!prq) return;
  state.currentPrintedPriceReq = prq;

  const isPriced = prq.status === "تم التسعير";
  const sym      = prq.currency === "USD" ? "$" : "EGP";

  document.getElementById("prqPrintTitle").textContent     = isPriced ? "بيان أسعار معتمد" : "طلب أسعار";
  document.getElementById("prqPrintId").textContent        = prq.requestId;
  document.getElementById("prqPrintDate").textContent      = prq.date;
  document.getElementById("prqPrintTime").textContent      = formatTime12h(prq.time);
  document.getElementById("prqPrintCustomer").textContent  = prq.customer;
  document.getElementById("prqPrintDivision").textContent  = prq.division || "-";
  document.getElementById("prqPrintCurrency").textContent  = prq.currency === "USD" ? "دولار أمريكي (USD)" : "جنيه مصري (EGP)";
  document.getElementById("prqPrintRequester").textContent = prq.requester;
  document.getElementById("prqPrintPricedBy").textContent  = prq.pricedBy
    ? `${prq.pricedBy}${prq.pricedAt ? ` (${formatStamp12h(prq.pricedAt)})` : ""}`
    : "بانتظار رد إدارة المبيعات";

  const stEl    = document.getElementById("prqPrintStatus");
  let statusCls = "status-progress";
  if (isPriced) statusCls = "status-completed";
  else if (prq.status === "تم رفض الطلب") statusCls = "status-rejected";
  stEl.textContent = prq.status;
  stEl.className   = `doc-status-pill ${statusCls}`;

  const notesArr = [];
  if (prq.notes)      notesArr.push(`الإدارة المالية: ${prq.notes}`);
  if (prq.salesNotes) notesArr.push(`إدارة المبيعات: ${prq.salesNotes}`);
  const notesWrap = document.getElementById("prqPrintNotesWrap");
  if (notesArr.length > 0) {
    document.getElementById("prqPrintNotes").textContent = notesArr.join("  |  ");
    notesWrap.style.display = "block";
  } else {
    notesWrap.style.display = "none";
  }

  document.getElementById("prqPrintUnitHeader").textContent  = `سعر الوحدة (${sym})`;
  document.getElementById("prqPrintTotalHeader").textContent = `الإجمالي (${sym})`;

  let totalQty = 0;
  document.getElementById("prqPrintItemsBody").innerHTML = (prq.items || []).map((it, idx) => {
    totalQty += Number(it.qty) || 0;
    const unitTxt  = isPriced ? formatMoney(it.unitPrice) : "-";
    const totalTxt = isPriced ? formatMoney(it.lineTotal) : "-";
    return `
      <tr>
        <td class="doc-num">${idx + 1}</td>
        <td class="doc-num" style="color:var(--primary-blue);">${escapeHtml(it.code)}</td>
        <td class="doc-num" style="color:var(--text-muted);">${escapeHtml(it.oldCode || "-")}</td>
        <td class="doc-desc">${escapeHtml(it.desc)}</td>
        <td class="doc-num">${it.qty}</td>
        <td class="doc-num money-cell">${unitTxt}</td>
        <td class="doc-num money-cell" style="color:var(--primary-blue);">${totalTxt}</td>
      </tr>
    `;
  }).join("");

  document.getElementById("prqPrintLinesCount").textContent = (prq.items || []).length;
  document.getElementById("prqPrintQtyCount").textContent   = roundQty(totalQty);
  document.getElementById("prqPrintGrandTotal").textContent = isPriced ? `${formatMoney(prq.grandTotal)} ${sym}` : "بانتظار التسعير";
  document.getElementById("prqPrintTafqeet").textContent    = isPriced
    ? tafqeetArabic(prq.grandTotal, prq.currency)
    : "لم يتم اعتماد الأسعار من إدارة المبيعات بعد.";

  renderSafeQRCode("prqPrintQrContainer", `${prq.requestId} | ${prq.date} | ${isPriced ? formatMoney(prq.grandTotal) + " " + prq.currency : "PENDING"}`);
  document.getElementById("priceReqPrintModal").style.display = "flex";
}

function exportCurrentPriceRequestExcel() {
  if (!state.currentPrintedPriceReq) return;
  exportPriceRequestToExcel(state.currentPrintedPriceReq);
}

function exportPriceRequestByIdExcel(requestId) {
  const target = (requestId || "").toString().trim();
  const prq    = (state.priceRequests || []).find(r => (r.requestId || "").trim() === target);
  if (prq) exportPriceRequestToExcel(prq);
}

function exportPriceRequestToExcel(prq) {
  const isPriced = prq.status === "تم التسعير";
  const sym      = prq.currency === "USD" ? "USD" : "EGP";
  const totalQty = roundQty((prq.items || []).reduce((s, it) => s + (Number(it.qty) || 0), 0));

  const metaLines = [
    `رقم طلب الأسعار: ${prq.requestId}   |   التاريخ: ${prq.date}   |   الوقت: ${formatTime12h(prq.time)}   |   الحالة: ${prq.status}`,
    `الجهة / العميل: ${prq.customer}   |   القسم: ${prq.division || "-"}   |   العملة: ${sym}`,
    `مقدم الطلب (الإدارة المالية): ${prq.requester}   |   المسعّر (إدارة المبيعات): ${prq.pricedBy || "بانتظار التسعير"}${prq.pricedAt ? " (" + formatStamp12h(prq.pricedAt) + ")" : ""}`
  ];
  if (isPriced) {
    metaLines.push(`إجمالي المبلغ كتابةً: ${tafqeetArabic(prq.grandTotal, prq.currency)}`);
  }

  const rows = (prq.items || []).map((it, idx) => ({
    idx:       idx + 1,
    code:      it.code,
    oldCode:   it.oldCode || "-",
    desc:      it.desc,
    qty:       Number(it.qty) || 0,
    unitPrice: isPriced ? (Number(it.unitPrice) || 0) : "",
    lineTotal: isPriced ? (Number(it.lineTotal) || 0) : ""
  }));

  exportExcelRTL({
    fileName:    `MEi_PriceList_${prq.requestId}.xlsx`,
    sheetName:   "بيان الأسعار",
    titleBanner: `بيان أسعار — مجموعة المحمدين للتجارة والاستيراد والتصدير (MEi Group)`,
    metaLines:   metaLines,
    columns: [
      { header: "م",                   key: "idx",       width: 8,  align: "center" },
      { header: "كود المنتج",          key: "code",      width: 18, align: "center" },
      { header: "كود المنتج القديم",   key: "oldCode",   width: 18, align: "center" },
      { header: "الوصف",               key: "desc",      width: 52, align: "right"  },
      { header: "الكمية",              key: "qty",       width: 12, align: "center" },
      { header: `سعر الوحدة (${sym})`, key: "unitPrice", width: 18, align: "center", numFmt: "#,##0.00" },
      { header: `الإجمالي (${sym})`,   key: "lineTotal", width: 20, align: "center", numFmt: "#,##0.00" }
    ],
    rows: rows,
    summaryRow: {
      idx:       "",
      code:      "إجمالي سعر البيع النهائي",
      oldCode:   `${rows.length} صنف`,
      desc:      prq.customer,
      qty:       totalQty,
      unitPrice: sym,
      lineTotal: isPriced ? (Number(prq.grandTotal) || 0) : 0
    }
  });
}

function exportFinanceInvoicesExcel() {
  const filtered = getFilteredFinanceInvoices();
  const today    = getServerTodayStr();

  exportExcelRTL({
    fileName:    `MEi_Finance_Invoices_${today}.xlsx`,
    sheetName:   "فواتير الإدارة المالية",
    titleBanner: `سجل فواتير الإدارة المالية — مجموعة المحمدين للتجارة والاستيراد والتصدير (${today})`,
    columns: [
      { header: "رقم الفاتورة",            key: "invoiceId",         width: 24, align: "center" },
      { header: "التصنيف",                 key: "invoiceType",       width: 12, align: "center" },
      { header: "إذن التسليم المرتبط",     key: "linkedOutId",       width: 24, align: "center" },
      { header: "القسم",                   key: "division",          width: 14, align: "center" },
      { header: "التاريخ",                 key: "date",              width: 14, align: "center" },
      { header: "الوقت",                   key: "time12",            width: 14, align: "center" },
      { header: "العميل / الجهة",          key: "customer",          width: 24, align: "right"  },
      { header: "العملة",                  key: "currency",          width: 10, align: "center" },
      { header: "قيمة الفاتورة",           key: "finalTotal",        width: 18, align: "center", numFmt: "#,##0.00" },
      { header: "مُصدر الفاتورة",          key: "issuer",            width: 18, align: "center" },
      { header: "موقف المخازن",            key: "warehouseStatus",   width: 24, align: "center" },
      { header: "معتمد المخازن",           key: "warehouseApprover", width: 18, align: "center" },
      { header: "موقف الإدارة المالية",    key: "financeStatus",     width: 26, align: "center" },
      { header: "معتمد الإدارة المالية",   key: "financeApprover",   width: 18, align: "center" },
      { header: "ملاحظات الإدارة المالية", key: "financeNotes",      width: 28, align: "right"  },
      { header: "حالة الدورة",             key: "lifecycleLabel",    width: 16, align: "center" }
    ],
    rows: filtered.map(inv => ({
      invoiceId:         inv.invoiceId,
      invoiceType:       inv.invoiceType || "محلي",
      linkedOutId:       inv.linkedOutId || "-",
      division:          inv.division || "-",
      date:              inv.date,
      time12:            formatTime12h(inv.time),
      customer:          inv.customer,
      currency:          inv.currency,
      finalTotal:        Number(inv.finalTotal) || 0,
      issuer:            inv.issuer,
      warehouseStatus:   inv.warehouseStatus || "-",
      warehouseApprover: inv.warehouseApprover || "-",
      financeStatus:     inv.financeStatus || "-",
      financeApprover:   inv.financeApprover || "-",
      financeNotes:      inv.financeNotes || "",
      lifecycleLabel:    getInvoiceLifecycle(inv).label
    }))
  });
}