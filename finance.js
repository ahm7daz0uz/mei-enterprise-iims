function highlightFinanceQuickPill(qfilter) {
  document.querySelectorAll("#finQuickPillsBar .pill-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.qfilter === qfilter);
  });
}

function setFinanceQuickFilter(qfilter) {
  state.finQuickFilter = qfilter || "all";

  const typeEl = document.getElementById("finInvTypeFilter");
  const currEl = document.getElementById("finCurrency");
  const statEl = document.getElementById("finStatusFilter");
  const collEl = document.getElementById("finCollectionFilter");
  const recEl  = document.getElementById("finReconcileFilter");

  if (typeEl) typeEl.value = "";
  if (currEl) currEl.value = "";
  if (statEl) statEl.value = "";
  if (collEl) collEl.value = "";
  if (recEl)  recEl.value  = "";

  if (qfilter === "pending") {
    if (statEl) statEl.value = "بانتظار تسجيل الفاتورة";
  } else if (qfilter === "approved") {
    if (statEl) statEl.value = "تم تسجيل الفاتورة";
  } else if (qfilter === "tax") {
    if (typeEl) typeEl.value = "ضريبي";
  } else if (qfilter === "exp") {
    if (typeEl) typeEl.value = "تصدير";
  } else if (qfilter === "uncollected") {
    if (collEl) collEl.value = "uncollected";
  } else if (qfilter === "delivered_unrecorded") {
    if (recEl) recEl.value = "delivered_unrecorded";
  }

  highlightFinanceQuickPill(state.finQuickFilter);
  renderFinancePortal();
}

function onFinanceManualFilterChange() {
  const typeVal = document.getElementById("finInvTypeFilter")?.value || "";
  const currVal = document.getElementById("finCurrency")?.value || "";
  const statVal = document.getElementById("finStatusFilter")?.value || "";
  const collVal = document.getElementById("finCollectionFilter")?.value || "";
  const recVal  = document.getElementById("finReconcileFilter")?.value || "";
  const divVal  = document.getElementById("finDivFilter")?.value || "";
  const dFrom   = document.getElementById("finDateFrom")?.value || "";
  const dTo     = document.getElementById("finDateTo")?.value || "";

  if (!typeVal && !currVal && !statVal && !collVal && !recVal && !divVal && !dFrom && !dTo) {
    state.finQuickFilter = "all";
    highlightFinanceQuickPill("all");
  } else {
    state.finQuickFilter = "";
    highlightFinanceQuickPill("");
  }
  renderFinancePortal();
}

function resetFinanceFilters() {
  ["finSearch", "finInvTypeFilter", "finCurrency", "finStatusFilter", "finCollectionFilter", "finReconcileFilter", "finDivFilter", "finDateFrom", "finDateTo"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  state.finQuickFilter = "all";
  highlightFinanceQuickPill("all");
  renderFinancePortal();
}

function isInvoiceWhDeliveredForFinance(inv) {
  return inv.warehouseStatus === "تم التسليم من المخازن" || inv.warehouseStatus === "تم الصرف من المخازن";
}

function getFilteredFinanceIncoming() {
  const q          = (document.getElementById("finIncSearch")?.value || "").trim().toLowerCase();
  const typeFilter = document.getElementById("finIncTypeFilter")?.value || "";
  const curr       = document.getElementById("finIncCurrencyFilter")?.value || "";
  const divFilter  = document.getElementById("finIncDivFilter")?.value || "";

  return (state.invoices || []).filter(inv => {
    if (inv.sendToFinance !== "نعم") return false;
    if (inv.status === "ملغاة") return false;
    if (inv.financeStatus !== "بانتظار تسجيل الفاتورة") return false;
    if (typeFilter && (inv.invoiceType || "محلي") !== typeFilter) return false;
    if (curr       && inv.currency !== curr)                      return false;
    if (divFilter  && inv.division !== divFilter)                 return false;

    if (q) {
      const itemsText = (inv.items || []).map(i => `${i.code} ${i.oldCode} ${i.desc}`).join(" ");
      const hay = `${inv.invoiceId} ${inv.linkedOutId} ${inv.customer} ${inv.issuer} ${inv.invoiceType || ""} ${inv.notes || ""} ${itemsText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

function renderFinanceIncoming() {
  const tbody   = document.getElementById("finIncomingBody");
  const summary = document.getElementById("finIncSummaryText");
  const banner  = document.getElementById("finIncTotalsBanner");
  const bText   = document.getElementById("finIncTotalsText");
  if (!tbody) return;

  const list      = getFilteredFinanceIncoming();
  const canReview = Boolean(state.permissions.canFinanceReview);

  if (summary) {
    summary.textContent = `إجمالي الطلبات الواردة بانتظار التسجيل: ${list.length} فاتورة`;
  }

  let egpSum = 0, egpCnt = 0;
  let usdSum = 0, usdCnt = 0;
  list.forEach(inv => {
    const val = Number(inv.finalTotal) || 0;
    if (inv.currency === "USD") { usdSum += val; usdCnt++; }
    else                        { egpSum += val; egpCnt++; }
  });

  if (banner && bText) {
    if (list.length === 0) {
      banner.style.display = "none";
    } else {
      const parts = [];
      if (egpCnt > 0) parts.push(`جنيه: ${formatMoney(roundMoney(egpSum))} EGP (${egpCnt})`);
      if (usdCnt > 0) parts.push(`دولار: $${formatMoney(roundMoney(usdSum))} (${usdCnt})`);
      bText.textContent    = `إجمالي الفواتير الواردة بانتظار التسجيل: ${parts.join("  •  ")}`;
      banner.style.display = "flex";
    }
  }

  if (list.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      8,
      "✅",
      "لا توجد فواتير واردة بانتظار التسجيل حالياً",
      "تمت مراجعة جميع الفواتير الواردة، ويمكنك متابعة السجل الكامل من تبويب «📑 سجل طلبات الفوترة»."
    );
  } else {
    tbody.innerHTML = list.map(inv => {
      const safeId     = escapeAttr(inv.invoiceId);
      const outIdClean = (inv.linkedOutId && inv.linkedOutId !== "-") ? inv.linkedOutId : "";
      const sym        = inv.currency === "USD" ? "$" : "EGP";

      const primaryBtn = canReview
        ? `<button type="button" class="btn btn-teal btn-xs" onclick="openFinanceDecisionModal('${safeId}')">✅ تسجيل</button>`
        : `<button type="button" class="btn btn-purple btn-xs" onclick="reprintInvoiceById('${safeId}')">🖨️ الفاتورة</button>`;

      const menuItems = [
        { icon: "🖨️", label: "معاينة الفاتورة", onClick: () => reprintInvoiceById(inv.invoiceId) }
      ];
      if (canReview) {
        menuItems.push({ icon: "💳", label: "متابعة التحصيل والسداد", cls: "item-success", onClick: () => openFinanceCollectionModal(inv.invoiceId) });
      }
      menuItems.push({ icon: "💾", label: "حفظ PDF مباشر", onClick: () => saveInvoiceByIdPdf(inv.invoiceId) });
      menuItems.push({ icon: "📊", label: "تصدير Excel", cls: "item-excel", onClick: () => exportInvoiceByIdExcel(inv.invoiceId) });
      menuItems.push({ icon: "🕒", label: "سجل التدقيق والعمليات", onClick: () => openAuditTimeline(inv.invoiceId, outIdClean) });

      return `
        <tr>
          <td class="code-cell">
            <a href="javascript:void(0)" class="doc-link serial-ltr" onclick="reprintInvoiceById('${safeId}')" title="انقر لفتح ومعاينة الفاتورة الرسمية">
              ${escapeHtml(inv.invoiceId)}
            </a>
            ${outIdClean ? `<div class="approver-sub">إذن تسليم: <span class="serial-ltr">${escapeHtml(outIdClean)}</span></div>` : ""}
            <div style="margin-top:4px; display:flex; gap:4px; flex-wrap:wrap; justify-content:flex-end;">
              ${renderInvoiceTypeBadge(inv.invoiceTypeCode || inv.invoiceType)}
              ${renderInvoiceLifecycleBadge(inv)}
            </div>
          </td>
          <td style="text-align:center;">${renderDivisionBadge(inv.division)}</td>
          <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(inv.date, inv.time))}</td>
          <td>
            <strong>${escapeHtml(inv.customer)}</strong>
            <div class="approver-sub">مُصدر: ${escapeHtml(inv.issuer)}</div>
          </td>
          <td class="money-cell" style="font-weight:800; color:var(--primary-blue);">${formatMoney(inv.finalTotal)} ${sym}</td>
          <td>${renderApprovalBadgeHtml(inv.warehouseStatus, inv.warehouseApprover, inv.warehouseApprovedAt, inv.warehouseNotes)}</td>
          <td>${renderApprovalBadgeHtml(inv.financeStatus, inv.financeApprover, inv.financeApprovedAt, inv.financeNotes)}</td>
          <td style="text-align:center;">${renderActionMenuCell(primaryBtn, `fininc_${inv.invoiceId}`, menuItems)}</td>
        </tr>
      `;
    }).join("");
  }

  renderFinanceBillingNotices();
}

function getFilteredFinanceInvoices() {
  const q          = (document.getElementById("finSearch")?.value || "").trim().toLowerCase();
  const typeFilter = document.getElementById("finInvTypeFilter")?.value || "";
  const curr       = document.getElementById("finCurrency")?.value || "";
  const status     = document.getElementById("finStatusFilter")?.value || "";
  const collFilter = document.getElementById("finCollectionFilter")?.value || "";
  const recFilter  = document.getElementById("finReconcileFilter")?.value || "";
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

    if (collFilter) {
      if (inv.status === "ملغاة") return false;
      const colSt = inv.collectionStatus || "لم يُحصّل";
      if (collFilter === "uncollected") {
        if (colSt === "تم التحصيل بالكامل") return false;
      } else if (colSt !== collFilter) {
        return false;
      }
    }

    if (recFilter) {
      if (inv.status === "ملغاة") return false;
      const whDone  = isInvoiceWhDeliveredForFinance(inv);
      const finDone = inv.financeStatus === "تم تسجيل الفاتورة";
      if (recFilter === "delivered_unrecorded" && !(whDone && !finDone)) return false;
      if (recFilter === "recorded_undelivered" && !(finDone && !whDone)) return false;
      if (recFilter === "matched"              && !(whDone && finDone))  return false;
    }

    if (dateFrom && inv.date < dateFrom) return false;
    if (dateTo   && inv.date > dateTo)   return false;

    if (q) {
      const itemsText = (inv.items || []).map(i => `${i.code} ${i.oldCode} ${i.desc}`).join(" ");
      const hay = `${inv.invoiceId} ${inv.linkedOutId} ${inv.accountingRef || ""} ${inv.customer} ${inv.issuer} ${inv.invoiceType || ""} ${inv.financeNotes || ""} ${inv.collectionNotes || ""} ${inv.paymentMethod || ""} ${itemsText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

function updateFinanceLiveTotalsBar(filtered) {
  let egpTotal = 0, egpCount = 0;
  let usdTotal = 0, usdCount = 0;
  let pendCnt  = 0, recCnt   = 0;
  let unclEgp  = 0, unclUsd  = 0, unclCnt = 0;

  (filtered || []).forEach(inv => {
    if (inv.status === "ملغاة") return;
    const total = Number(inv.finalTotal) || 0;
    const paid  = Number(inv.collectedAmount) || 0;
    const colSt = inv.collectionStatus || "لم يُحصّل";

    if (inv.currency === "USD") { usdTotal += total; usdCount++; }
    else                        { egpTotal += total; egpCount++; }

    if (inv.financeStatus === "بانتظار تسجيل الفاتورة") pendCnt++;
    if (inv.financeStatus === "تم تسجيل الفاتورة")      recCnt++;

    if (colSt !== "تم التحصيل بالكامل") {
      const rem = Math.max(0, roundMoney(total - paid));
      if (rem > 0) {
        unclCnt++;
        if (inv.currency === "USD") unclUsd += rem;
        else                        unclEgp += rem;
      }
    }
  });

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt("finLiveEgpTotal",    `${formatMoney(roundMoney(egpTotal))} EGP`);
  setTxt("finLiveEgpSub",      `عدد فواتير الجنيه: ${egpCount}`);
  setTxt("finLiveUsdTotal",    `$${formatMoney(roundMoney(usdTotal))}`);
  setTxt("finLiveUsdSub",      `عدد فواتير الدولار: ${usdCount}`);
  setTxt("finLiveStatusCount", `${pendCnt} معلّق / ${recCnt} مسجّل`);

  let unclValStr = `${formatMoney(roundMoney(unclEgp))} EGP`;
  if (unclEgp > 0 && unclUsd > 0) {
    unclValStr = `${formatMoney(roundMoney(unclEgp))} EGP | $${formatMoney(roundMoney(unclUsd))}`;
  } else if (unclUsd > 0) {
    unclValStr = `$${formatMoney(roundMoney(unclUsd))}`;
  }
  setTxt("finLiveUncollectedVal", unclValStr);
  setTxt("finLiveUncollectedSub", `فواتير لم تُحصّل بالكامل: ${unclCnt}`);
}

function renderFinancePortal() {
  const tbody   = document.getElementById("financeInvoicesBody");
  const summary = document.getElementById("finSummaryText");
  if (!tbody) return;

  highlightFinanceQuickPill(state.finQuickFilter || "");

  const filtered  = getFilteredFinanceInvoices();
  const canReview = Boolean(state.permissions.canFinanceReview);

  updateFinanceLiveTotalsBar(filtered);

  if (summary) {
    summary.textContent = `إجمالي الفواتير المعروضة: ${filtered.length} فاتورة`;
  }

  if (filtered.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      10,
      "📑",
      "لا توجد فواتير مطابقة لمعايير التصفية الحالية",
      "يمكنك التبديل بين أزرار التصفية السريعة بالأعلى أو الضغط على «📋 الكل» لعرض جميع الفواتير."
    );
  } else {
    tbody.innerHTML = filtered.map(inv => {
      const safeId     = escapeAttr(inv.invoiceId);
      const outIdClean = (inv.linkedOutId && inv.linkedOutId !== "-") ? inv.linkedOutId : "";
      const isCanceled = inv.status === "ملغاة";
      const isPending  = !isCanceled && inv.financeStatus === "بانتظار تسجيل الفاتورة";
      const sym        = inv.currency === "USD" ? "$" : "EGP";

      const primaryBtn = (canReview && isPending)
        ? `<button type="button" class="btn btn-teal btn-xs" onclick="openFinanceDecisionModal('${safeId}')">✅ تسجيل</button>`
        : `<button type="button" class="btn btn-purple btn-xs" onclick="reprintInvoiceById('${safeId}')">🖨️ الفاتورة</button>`;

      const menuItems = [];
      if (canReview && isPending) {
        menuItems.push({ icon: "🖨️", label: "معاينة الفاتورة", onClick: () => reprintInvoiceById(inv.invoiceId) });
      } else {
        menuItems.push({ icon: "👁️", label: "تفاصيل الفاتورة والقيد", onClick: () => openFinanceDecisionModal(inv.invoiceId) });
      }
      if (canReview && !isCanceled) {
        menuItems.push({ icon: "💳", label: "متابعة التحصيل والسداد", cls: "item-success", onClick: () => openFinanceCollectionModal(inv.invoiceId) });
      }
      menuItems.push({ icon: "💾", label: "حفظ PDF مباشر", onClick: () => saveInvoiceByIdPdf(inv.invoiceId) });
      menuItems.push({ icon: "📊", label: "تصدير Excel", cls: "item-excel", onClick: () => exportInvoiceByIdExcel(inv.invoiceId) });
      menuItems.push({ icon: "🕒", label: "سجل التدقيق والعمليات", onClick: () => openAuditTimeline(inv.invoiceId, outIdClean) });

      const accRefCell = inv.accountingRef
        ? `<span class="acc-ref-chip">${escapeHtml(inv.accountingRef)}</span>`
        : `<span style="color:var(--text-muted); font-size:11.5px;">-</span>`;

      return `
        <tr style="${isCanceled ? "opacity:0.6;" : ""}">
          <td class="code-cell">
            <a href="javascript:void(0)" class="doc-link serial-ltr" onclick="reprintInvoiceById('${safeId}')" title="انقر لفتح ومعاينة الفاتورة الرسمية">
              ${escapeHtml(inv.invoiceId)}
            </a>
            ${outIdClean ? `<div class="approver-sub">إذن تسليم: <span class="serial-ltr">${escapeHtml(outIdClean)}</span></div>` : ""}
            <div style="margin-top:4px; display:flex; gap:4px; flex-wrap:wrap; justify-content:flex-end;">
              ${renderInvoiceTypeBadge(inv.invoiceTypeCode || inv.invoiceType)}
              ${renderInvoiceLifecycleBadge(inv)}
            </div>
          </td>
          <td style="text-align:center;">${renderDivisionBadge(inv.division)}</td>
          <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(inv.date, inv.time))}</td>
          <td>
            <strong>${escapeHtml(inv.customer)}</strong>
            <div class="approver-sub">مُصدر: ${escapeHtml(inv.issuer)}</div>
          </td>
          <td class="money-cell" style="font-weight:800; color:var(--primary-blue);">${formatMoney(inv.finalTotal)} ${sym}</td>
          <td style="text-align:center;">${accRefCell}</td>
          <td>${renderApprovalBadgeHtml(inv.warehouseStatus, inv.warehouseApprover, inv.warehouseApprovedAt, inv.warehouseNotes)}</td>
          <td>${renderApprovalBadgeHtml(inv.financeStatus, inv.financeApprover, inv.financeApprovedAt, inv.financeNotes)}</td>
          <td style="text-align:center;">${renderCollectionBadge(inv)}</td>
          <td style="text-align:center;">${renderActionMenuCell(primaryBtn, `fin_${inv.invoiceId}`, menuItems)}</td>
        </tr>
      `;
    }).join("");
  }
}

function renderFinanceBillingNotices() {
  const card  = document.getElementById("finBillingNoticesCard");
  const tbody = document.getElementById("finBillingNoticesBody");
  if (!card || !tbody) return;

  const divFilter      = document.getElementById("finIncDivFilter")?.value || "";
  const pendingNotices = (state.billingRequests || []).filter(req => {
    const isFinReq = req.permitId.startsWith("BREQ-") || req.sourceDept === "الإدارة المالية";
    if (isFinReq) return false;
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
    ${inv.accountingRef ? `<div style="margin-top:4px;"><strong>رقم القيد المحاسبي:</strong> <span class="acc-ref-chip">${escapeHtml(inv.accountingRef)}</span></div>` : ""}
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

  const accRefEl  = document.getElementById("finDecAccountingRef");
  const notesEl   = document.getElementById("finDecNotes");
  const approveEl = document.getElementById("btnFinApprove");
  const rejectEl  = document.getElementById("btnFinReject");

  if (accRefEl) { accRefEl.value = inv.accountingRef || ""; accRefEl.disabled = !canTakeAction; }
  notesEl.value           = inv.financeNotes || "";
  notesEl.disabled        = !canTakeAction;
  approveEl.style.display = canTakeAction ? "inline-flex" : "none";
  rejectEl.style.display  = canTakeAction ? "inline-flex" : "none";

  document.getElementById("finDecisionModal").style.display = "flex";
}

async function submitFinanceDecision(decision) {
  if (state.isBusy) return;
  hideAlert("finDecAlert");
  const invoiceId     = state.pendingFinDecisionInvId;
  const notes         = (document.getElementById("finDecNotes")?.value || "").trim();
  const accountingRef = (document.getElementById("finDecAccountingRef")?.value || "").trim();

  if (decision === "reject" && !notes) {
    showAlert("finDecAlert", "يرجى توضيح سبب رفض الفاتورة قبل حفظ القرار.");
    return;
  }

  const confirmMsg = decision === "approve"
    ? `تأكيد اعتماد وتسجيل الفاتورة رقم (${invoiceId}) في سجلات الإدارة المالية؟${accountingRef ? `\n• رقم القيد المحاسبي: ${accountingRef}` : ""}`
    : `تأكيد رفض الفاتورة رقم (${invoiceId}) وإخطار إدارة المبيعات بالسبب المذكور؟`;
  if (!confirm(confirmMsg)) return;

  const approveEl = document.getElementById("btnFinApprove");
  const rejectEl  = document.getElementById("btnFinReject");
  if (approveEl) approveEl.disabled = true;
  if (rejectEl)  rejectEl.disabled  = true;

  startSteppedLoader("financeDecision");
  try {
    const res = await apiPost({
      action:        "decideFinanceInvoice",
      userName:      state.user.name,
      pin:           state.pin,
      invoiceId:     invoiceId,
      decision:      decision,
      notes:         notes,
      accountingRef: accountingRef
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

function openFinanceCollectionModal(invoiceId) {
  const target = (invoiceId || "").toString().trim();
  const inv    = (state.invoices || []).find(i => (i.invoiceId || "").trim() === target);
  if (!inv) {
    showToast("تعذر العثور على الفاتورة المطلوبة.", true);
    return;
  }

  state.pendingFinCollectionInvId = inv.invoiceId;
  hideAlert("finCollAlert");

  const sym = inv.currency === "USD" ? "$" : "EGP";
  document.getElementById("finCollSummary").innerHTML = `
    <div><strong>رقم الفاتورة:</strong> <span class="serial-ltr" style="color:var(--primary-red); font-weight:800;">${escapeHtml(inv.invoiceId)}</span> ${renderInvoiceTypeBadge(inv.invoiceTypeCode || inv.invoiceType)}</div>
    <div><strong>العميل / الجهة:</strong> ${escapeHtml(inv.customer)}</div>
    <div><strong>إجمالي الفاتورة:</strong> <strong class="money-cell" style="color:var(--primary-blue);">${formatMoney(inv.finalTotal)} ${sym}</strong></div>
  `;

  document.getElementById("finCollAccRef").value = inv.accountingRef || "";
  document.getElementById("finCollStatus").value = inv.collectionStatus || "لم يُحصّل";
  document.getElementById("finCollAmount").value = Number(inv.collectedAmount) > 0 ? Number(inv.collectedAmount) : "";
  document.getElementById("finCollMethod").value = inv.paymentMethod || "";
  document.getElementById("finCollDate").value   = inv.paymentDate || getServerTodayStr();
  document.getElementById("finCollNotes").value  = inv.collectionNotes || "";

  onFinCollStatusChange();
  document.getElementById("finCollectionModal").style.display = "flex";
}

function onFinCollStatusChange() {
  const inv    = (state.invoices || []).find(i => i.invoiceId === state.pendingFinCollectionInvId);
  const st     = document.getElementById("finCollStatus")?.value || "لم يُحصّل";
  const amtEl  = document.getElementById("finCollAmount");
  const wrapEl = document.getElementById("finCollAmountWrap");
  if (!amtEl || !wrapEl) return;

  if (st === "لم يُحصّل") {
    wrapEl.style.display = "none";
    amtEl.value          = "0";
  } else if (st === "تم التحصيل بالكامل") {
    wrapEl.style.display = "block";
    if (inv) amtEl.value = roundMoney(inv.finalTotal);
  } else {
    wrapEl.style.display = "block";
    if (!amtEl.value || Number(amtEl.value) <= 0 || (inv && Number(amtEl.value) >= Number(inv.finalTotal))) {
      amtEl.value = "";
    }
  }
  updateFinCollRemainingHint();
}

function updateFinCollRemainingHint() {
  const inv    = (state.invoices || []).find(i => i.invoiceId === state.pendingFinCollectionInvId);
  const hintEl = document.getElementById("finCollRemainingHint");
  if (!inv || !hintEl) return;

  const sym  = inv.currency === "USD" ? "$" : "EGP";
  const paid = Math.max(0, Number(document.getElementById("finCollAmount")?.value) || 0);
  const rem  = roundMoney((Number(inv.finalTotal) || 0) - paid);

  if (rem < -0.01) {
    hintEl.style.color = "var(--danger)";
    hintEl.textContent = `⚠️ المبلغ المُدخل أكبر من قيمة الفاتورة بمقدار ${formatMoney(Math.abs(rem))} ${sym}`;
  } else if (rem <= 0.01) {
    hintEl.style.color = "var(--success)";
    hintEl.textContent = `✅ تم سداد قيمة الفاتورة بالكامل (المتبقي: 0.00 ${sym})`;
  } else {
    hintEl.style.color = "var(--warning)";
    hintEl.textContent = `المبلغ المتبقي غير المُحصّل: ${formatMoney(rem)} ${sym}`;
  }
}

async function submitFinanceCollection() {
  if (state.isBusy) return;
  hideAlert("finCollAlert");

  const invoiceId        = state.pendingFinCollectionInvId;
  const inv              = (state.invoices || []).find(i => i.invoiceId === invoiceId);
  const collectionStatus = document.getElementById("finCollStatus")?.value || "لم يُحصّل";
  const accountingRef    = (document.getElementById("finCollAccRef")?.value || "").trim();
  const collectedAmount  = Number(document.getElementById("finCollAmount")?.value) || 0;
  const paymentMethod    = document.getElementById("finCollMethod")?.value || "";
  const paymentDate      = document.getElementById("finCollDate")?.value || "";
  const collectionNotes  = (document.getElementById("finCollNotes")?.value || "").trim();

  if (collectionStatus === "تحصيل جزئي") {
    if (collectedAmount <= 0) {
      showAlert("finCollAlert", "يرجى إدخال المبلغ المُحصّل الجزئي بقيمة أكبر من صفر.");
      return;
    }
    if (inv && collectedAmount > Number(inv.finalTotal) + 0.01) {
      showAlert("finCollAlert", "المبلغ المُحصّل لا يمكن أن يتجاوز إجمالي قيمة الفاتورة.");
      return;
    }
  }

  const saveBtn = document.getElementById("btnSaveFinCollection");
  if (saveBtn) saveBtn.disabled = true;

  startSteppedLoader("collection");
  try {
    const res = await apiPost({
      action:           "updateFinanceCollection",
      userName:         state.user.name,
      pin:              state.pin,
      invoiceId:        invoiceId,
      collectionStatus: collectionStatus,
      collectedAmount:  collectionStatus === "لم يُحصّل" ? 0 : (collectionStatus === "تم التحصيل بالكامل" && inv ? inv.finalTotal : collectedAmount),
      paymentMethod:    paymentMethod,
      paymentDate:      paymentDate,
      collectionNotes:  collectionNotes,
      accountingRef:    accountingRef
    });

    if (!res.ok) {
      if (res.authError) { closeModal("finCollectionModal"); handleLogout(false); return; }
      showAlert("finCollAlert", res.error || "تعذر حفظ موقف التحصيل.");
      return;
    }

    closeModal("finCollectionModal");
    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);
  } catch (err) {
    showAlert("finCollAlert", "تعذر الاتصال بالخادم أثناء حفظ موقف التحصيل.");
  } finally {
    if (saveBtn) saveBtn.disabled = false;
    stopSteppedLoader();
  }
}

function quickAddToBreq(code) {
  switchTab("fin-billing-req");
  selectBreqItem(code);
  const qtyEl = document.getElementById("breqSelQty");
  if (qtyEl) {
    qtyEl.focus();
    qtyEl.select();
  }
}

function setBreqType(typeCode) {
  const clean = (typeCode === "TAX" || typeCode === "EXP") ? typeCode : "LOC";
  state.breqCart.invoiceType = clean;
  document.getElementById("btnBreqTypeLOC")?.classList.toggle("active", clean === "LOC");
  document.getElementById("btnBreqTypeTAX")?.classList.toggle("active", clean === "TAX");
  document.getElementById("btnBreqTypeEXP")?.classList.toggle("active", clean === "EXP");
  saveBreqDraftToStorage();
}

function setBreqCurrency(curr) {
  const clean = curr === "USD" ? "USD" : "EGP";
  state.breqCart.currency = clean;
  document.getElementById("btnBreqCurrEGP")?.classList.toggle("active", clean === "EGP");
  document.getElementById("btnBreqCurrUSD")?.classList.toggle("active", clean === "USD");
  saveBreqDraftToStorage();
}

function saveBreqField() {
  state.breqCart.customer = (document.getElementById("breqCustomerInput")?.value || "").trim();
  state.breqCart.notes    = document.getElementById("breqNotes")?.value || "";
  saveBreqDraftToStorage();
}

function saveBreqDraftToStorage() {
  try { localStorage.setItem(BREQ_DRAFT_STORAGE_KEY, JSON.stringify(state.breqCart)); } catch (e) {}
}

function loadBreqDraftFromStorage() {
  try {
    const raw = localStorage.getItem(BREQ_DRAFT_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.items)) {
      state.breqCart = Object.assign(state.breqCart, parsed);
    }
  } catch (e) {}
}

function restoreBreqDraftUI() {
  const custEl  = document.getElementById("breqCustomerInput");
  const notesEl = document.getElementById("breqNotes");
  if (custEl)  custEl.value  = state.breqCart.customer || "";
  if (notesEl) notesEl.value = state.breqCart.notes || "";
  setBreqType(state.breqCart.invoiceType || "LOC");
  setBreqCurrency(state.breqCart.currency || "EGP");
  renderBreqCart();
}

function searchBreqItems() {
  const rawQ   = (document.getElementById("breqItemSearch")?.value || "").trim().toLowerCase();
  const listEl = document.getElementById("breqAcList");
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
        <div class="ac-item" onclick="selectBreqItem('${safeCode}')">
          <div style="flex:1;">
            <div>
              <strong style="color:var(--primary-blue);">${escapeHtml(it.code)}</strong>
              <span class="ac-meta"> | كود قديم: ${escapeHtml(it.oldCode || "-")}</span>
              ${renderDivisionBadge(it.division)}
            </div>
            <div class="ac-desc">${escapeHtml(truncateText(it.desc, 100))}</div>
          </div>
          <span class="qty-badge ${it.qty > 0 ? "qty-ok" : "qty-zero"}">متاح: ${it.qty}</span>
        </div>
      `;
    }).join("");
  }
  listEl.style.display = "block";
}

function handleBreqSearchKey(e) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const q = (document.getElementById("breqItemSearch")?.value || "").trim();
  if (!q) return;

  if (state.priceCatalogMap.has(q)) {
    selectBreqItem(q);
    document.getElementById("breqSelQty")?.focus();
    return;
  }

  const catalog    = getPriceCatalogItems();
  const oldMatches = catalog.filter(it => (it.oldCode || "").toLowerCase() === q.toLowerCase());
  if (oldMatches.length === 1) {
    selectBreqItem(oldMatches[0].code);
    document.getElementById("breqSelQty")?.focus();
  }
}

function selectBreqItem(code) {
  const item = state.priceCatalogMap.get(code) || state.inventoryMap.get(code);
  if (!item) return;

  state.selectedItem.BREQ = item;
  document.getElementById("breqAcList").style.display      = "none";
  document.getElementById("breqItemSearch").value          = "";
  document.getElementById("breqSelCode").textContent       = `كود المنتج: ${item.code}`;
  document.getElementById("breqSelOldCode").textContent    = ` (قديم: ${item.oldCode || "-"})`;
  document.getElementById("breqSelAvail").textContent      = `المتاح: ${item.qty}`;
  document.getElementById("breqSelAvail").className        = `qty-badge ${item.qty > 0 ? "qty-ok" : "qty-zero"}`;
  document.getElementById("breqSelDivBadge").innerHTML     = renderDivisionBadge(item.division);
  document.getElementById("breqSelDesc").textContent       = item.desc;
  document.getElementById("breqSelQty").value              = 1;
  document.getElementById("breqSelectedBox").style.display = "block";
}

function addItemToBreqCart() {
  hideAlert("breqCreateAlert");
  const item = state.selectedItem.BREQ;
  if (!item) return;

  const qty = Number(document.getElementById("breqSelQty")?.value);
  if (isNaN(qty) || qty <= 0) {
    showAlert("breqCreateAlert", "يرجى إدخال كمية صحيحة أكبر من صفر.");
    return;
  }

  addBulkItemsToBreqCart([{ code: item.code, qty: roundQty(qty) }]);
  state.selectedItem.BREQ = null;
  document.getElementById("breqSelectedBox").style.display = "none";
  document.getElementById("breqItemSearch")?.focus();
}

function addBulkItemsToBreqCart(itemsList) {
  let added     = 0;
  const skipped = [];

  (itemsList || []).forEach(entry => {
    const rec = state.priceCatalogMap.get(entry.code) || state.inventoryMap.get(entry.code);
    if (!rec) { skipped.push(entry.code); return; }

    const existing = state.breqCart.items.find(c => c.code === rec.code);
    if (existing) {
      existing.qty = roundQty(existing.qty + entry.qty);
    } else {
      state.breqCart.items.push({ code: rec.code, qty: roundQty(entry.qty) });
    }
    added++;
  });

  saveBreqDraftToStorage();
  renderBreqCart();
  return { added, skipped };
}

function updateBreqItemQty(code, rawVal) {
  hideAlert("breqCreateAlert");
  const row = state.breqCart.items.find(c => c.code === code);
  if (!row) return;
  const val = Number(rawVal);
  if (isNaN(val) || val <= 0) {
    showAlert("breqCreateAlert", "يجب أن تكون الكمية أكبر من صفر.");
    renderBreqCart();
    return;
  }
  row.qty = roundQty(val);
  saveBreqDraftToStorage();
  renderBreqCart();
}

function removeBreqItem(code) {
  state.breqCart.items = state.breqCart.items.filter(c => c.code !== code);
  saveBreqDraftToStorage();
  renderBreqCart();
}

function clearBreqCart() {
  if (state.breqCart.items.length === 0) return;
  if (!confirm("هل ترغب في تفريغ جميع الأصناف من مسودة طلب الفوترة؟")) return;
  state.breqCart.items = [];
  saveBreqDraftToStorage();
  renderBreqCart();
}

function renderBreqCart() {
  const tbody = document.getElementById("breqCartBody");
  if (!tbody) return;

  const items  = state.breqCart.items || [];
  let totalQty = 0;

  if (items.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      7,
      "📨",
      "قائمة طلب الفوترة فارغة حالياً",
      "ابحث بالأعلى بالكود الجديد أو القديم أو الوصف، أو استخدم زري «إضافة كود» أو «إضافة مجموعة أكواد»."
    );
  } else {
    tbody.innerHTML = items.map(ci => {
      const rec      = state.priceCatalogMap.get(ci.code) || state.inventoryMap.get(ci.code) || { oldCode: "-", desc: "صنف غير مسجل أو خارج قطاعك", division: "", qty: 0 };
      const safeCode = escapeAttr(ci.code);
      totalQty      += Number(ci.qty) || 0;

      return `
        <tr>
          <td class="code-cell"><span class="serial-ltr">${escapeHtml(ci.code)}</span></td>
          <td class="old-code-cell">${escapeHtml(rec.oldCode || "-")}</td>
          <td style="text-align:center;">${renderDivisionBadge(rec.division)}</td>
          <td class="desc-cell" style="min-width:170px; font-size:12.5px;">${escapeHtml(truncateText(rec.desc, 100))}</td>
          <td style="text-align:center;"><span class="qty-badge ${rec.qty > 0 ? "qty-ok" : "qty-zero"}">${rec.qty}</span></td>
          <td style="text-align:center;">
            <input type="number" class="qty-input-inline" value="${ci.qty}" min="1" step="any" onchange="updateBreqItemQty('${safeCode}', this.value)">
          </td>
          <td style="text-align:center;">
            <button type="button" class="btn btn-outline btn-xs" style="color:var(--danger);" onclick="removeBreqItem('${safeCode}')">✕</button>
          </td>
        </tr>
      `;
    }).join("");
  }

  const linesEl = document.getElementById("breqTotalLines");
  const qtyEl   = document.getElementById("breqTotalQty");
  const badgeEl = document.getElementById("badgeCartBreq");
  if (linesEl) linesEl.textContent = items.length;
  if (qtyEl)   qtyEl.textContent   = roundQty(totalQty);
  if (badgeEl) badgeEl.textContent = items.length;
}

async function submitFinanceBillingRequest() {
  if (state.isBusy) return;
  hideAlert("breqCreateAlert");

  const customer    = (document.getElementById("breqCustomerInput")?.value || "").trim();
  const notes       = (document.getElementById("breqNotes")?.value || "").trim();
  const invoiceType = state.breqCart.invoiceType || "LOC";
  const currency    = state.breqCart.currency || "EGP";
  const items       = state.breqCart.items || [];

  if (!customer) {
    showAlert("breqCreateAlert", "يرجى تحديد اسم الجهة أو العميل قبل إرسال طلب الفوترة.");
    document.getElementById("breqCustomerInput")?.focus();
    return;
  }
  if (items.length === 0) {
    showAlert("breqCreateAlert", "قائمة الأصناف فارغة؛ يرجى إضافة صنف واحد على الأقل.");
    return;
  }

  const totalPieces = roundQty(items.reduce((s, it) => s + (Number(it.qty) || 0), 0));
  const typeLabel   = (typeof getInvoiceTypeLabel === "function") ? getInvoiceTypeLabel(invoiceType) : invoiceType;
  if (!confirm(`تأكيد إرسال طلب الفوترة إلى إدارة المبيعات؟\n• العميل / الجهة: ${customer}\n• التصنيف: ${typeLabel} | العملة: ${currency}\n• عدد الأصناف: ${items.length} صنف (${totalPieces} قطعة)`)) {
    return;
  }

  const btn = document.getElementById("btnSubmitBreq");
  if (btn) btn.disabled = true;

  startSteppedLoader("billingRequest");
  try {
    const res = await apiPost({
      action:      "createFinanceBillingRequest",
      userName:    state.user.name,
      pin:         state.pin,
      customer:    customer,
      invoiceType: invoiceType,
      currency:    currency,
      notes:       notes,
      items:       items.map(it => ({ code: it.code, qty: it.qty }))
    });

    if (!res.ok) {
      if (res.authError) { handleLogout(false); return; }
      showAlert("breqCreateAlert", res.error || "تعذر إرسال طلب الفوترة.");
      return;
    }

    state.breqCart.items = [];
    state.breqCart.notes = "";
    const notesEl = document.getElementById("breqNotes");
    if (notesEl) notesEl.value = "";
    saveBreqDraftToStorage();

    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);
  } catch (err) {
    showAlert("breqCreateAlert", "تعذر الاتصال بالخادم أثناء إرسال طلب الفوترة.");
  } finally {
    if (btn) btn.disabled = false;
    stopSteppedLoader();
  }
}

function cloneBillingReqToCart(requestId) {
  const req = (state.billingRequests || []).find(r => r.permitId === requestId);
  if (!req) return;
  if (state.breqCart.items.length > 0 && !confirm(`توجد أصناف حالياً في مسودة طلب الفوترة؛ هل تريد استبدالها بأصناف الطلب (${requestId})؟`)) {
    return;
  }

  state.breqCart.customer    = req.entity || "";
  state.breqCart.invoiceType = req.invoiceTypeCode || "LOC";
  state.breqCart.currency    = (req.currency || "EGP") === "USD" ? "USD" : "EGP";
  state.breqCart.notes       = req.notes || "";
  state.breqCart.items       = (req.items || []).map(it => ({ code: it.code, qty: Number(it.qty) || 1 }));

  saveBreqDraftToStorage();
  restoreBreqDraftUI();
  window.scrollTo({ top: 0, behavior: "smooth" });
  showToast(`تم نسخ أصناف وبيانات طلب الفوترة (${requestId}) إلى المسودة بنجاح.`);
}

function renderFinBillingRequestsList() {
  const tbody   = document.getElementById("breqListBody");
  const summary = document.getElementById("breqListSummaryText");
  if (!tbody) return;

  const q      = (document.getElementById("breqListSearch")?.value || "").trim().toLowerCase();
  const status = document.getElementById("breqListStatusFilter")?.value || "";

  const list = (state.billingRequests || []).filter(req => {
    const isFinReq = req.permitId.startsWith("BREQ-") || req.sourceDept === "الإدارة المالية";
    if (!isFinReq) return false;
    if (status && req.status !== status) return false;
    if (q) {
      const itemsText = (req.items || []).map(i => `${i.code} ${i.oldCode} ${i.desc}`).join(" ");
      const hay = `${req.permitId} ${req.entity} ${req.staff} ${req.linkedInvoiceId || ""} ${req.notes || ""} ${itemsText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (summary) summary.textContent = `إجمالي طلبات الفوترة المالية: ${list.length}`;

  if (list.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      8,
      "📨",
      "لا توجد طلبات فوترة مالية مرسلة حتى الآن",
      "يمكنك إنشاء طلب فوترة جديد بالأعلى ليصل فوراً لإدارة المبيعات."
    );
    return;
  }

  tbody.innerHTML = list.map(req => {
    const safeId      = escapeAttr(req.permitId);
    const safeInvId   = escapeAttr(req.linkedInvoiceId || "");
    const totalPieces = roundQty((req.items || []).reduce((s, it) => s + (Number(it.qty) || 0), 0));
    const isInvoiced  = req.status === "تم إصدار الفاتورة";

    const primaryBtn = isInvoiced && req.linkedInvoiceId
      ? `<button type="button" class="btn btn-purple btn-xs" onclick="reprintInvoiceById('${safeInvId}')">🖨️ الفاتورة</button>`
      : `<button type="button" class="btn btn-outline btn-xs" onclick="cloneBillingReqToCart('${safeId}')">📋 تكرار الطلب</button>`;

    const menuItems = [];
    if (isInvoiced && req.linkedInvoiceId) {
      menuItems.push({ icon: "📋", label: "تكرار نفس الطلب", onClick: () => cloneBillingReqToCart(req.permitId) });
    }
    menuItems.push({ icon: "🕒", label: "سجل التدقيق والعمليات", onClick: () => openAuditTimeline(req.permitId, req.linkedInvoiceId || "") });

    return `
      <tr>
        <td class="code-cell"><span class="serial-ltr">${escapeHtml(req.permitId)}</span></td>
        <td style="text-align:center;">${renderDivisionBadge(req.division)}</td>
        <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(req.date, req.time))}</td>
        <td>
          <strong>${escapeHtml(req.entity)}</strong>
          <div class="approver-sub">بواسطة: ${escapeHtml(req.staff)}</div>
        </td>
        <td style="text-align:center;">
          ${renderInvoiceTypeBadge(req.invoiceTypeCode || req.invoiceType)}
          <span class="qty-badge qty-info" style="font-size:10.8px; min-width:36px;">${escapeHtml(req.currency || "EGP")}</span>
        </td>
        <td style="text-align:center; font-weight:700;">${(req.items || []).length} صنف / ${totalPieces} قطعة</td>
        <td style="text-align:center;">
          <span class="qty-badge ${isInvoiced ? "qty-ok" : "qty-low"}" style="font-size:11.5px;">${escapeHtml(req.status)}</span>
          ${req.linkedInvoiceId ? `<div class="approver-sub">الفاتورة: <a href="javascript:void(0)" class="doc-link serial-ltr" onclick="reprintInvoiceById('${safeInvId}')" style="color:var(--accent-purple);">${escapeHtml(req.linkedInvoiceId)}</a></div>` : ""}
        </td>
        <td style="text-align:center;">${renderActionMenuCell(primaryBtn, `breql_${req.permitId}`, menuItems)}</td>
      </tr>
    `;
  }).join("");
}

function exportFinanceInvoicesExcel() {
  const filtered = getFilteredFinanceInvoices();
  const today    = getServerTodayStr();

  exportExcelRTL({
    fileName:    `MEi_Finance_Invoices_${today}.xlsx`,
    sheetName:   "فواتير الإدارة المالية",
    titleBanner: `سجل فواتير الإدارة المالية والتحصيل — مجموعة المحمدين للتجارة والاستيراد والتصدير (${today})`,
    columns: [
      { header: "رقم الفاتورة",            key: "invoiceId",         width: 24, align: "center" },
      { header: "التصنيف",                 key: "invoiceType",       width: 12, align: "center" },
      { header: "إذن التسليم المرتبط",     key: "linkedOutId",       width: 24, align: "center" },
      { header: "رقم القيد المحاسبي",      key: "accountingRef",     width: 18, align: "center" },
      { header: "القسم",                   key: "division",          width: 14, align: "center" },
      { header: "التاريخ",                 key: "date",              width: 14, align: "center" },
      { header: "الوقت",                   key: "time12",            width: 14, align: "center" },
      { header: "العميل / الجهة",          key: "customer",          width: 24, align: "right"  },
      { header: "العملة",                  key: "currency",          width: 10, align: "center" },
      { header: "قيمة الفاتورة",           key: "finalTotal",        width: 18, align: "center", numFmt: "#,##0.00" },
      { header: "المبلغ المُحصّل",         key: "collectedAmount",   width: 18, align: "center", numFmt: "#,##0.00" },
      { header: "المتبقي",                 key: "remainingAmount",   width: 18, align: "center", numFmt: "#,##0.00" },
      { header: "حالة التحصيل",            key: "collectionStatus",  width: 18, align: "center" },
      { header: "طريقة السداد",            key: "paymentMethod",     width: 16, align: "center" },
      { header: "تاريخ السداد",            key: "paymentDate",       width: 14, align: "center" },
      { header: "مُصدر الفاتورة",          key: "issuer",            width: 18, align: "center" },
      { header: "موقف المخازن",            key: "warehouseStatus",   width: 24, align: "center" },
      { header: "موقف الإدارة المالية",    key: "financeStatus",     width: 26, align: "center" },
      { header: "ملاحظات الإدارة المالية", key: "financeNotes",      width: 26, align: "right"  },
      { header: "ملاحظات التحصيل",         key: "collectionNotes",   width: 26, align: "right"  },
      { header: "حالة الدورة",             key: "lifecycleLabel",    width: 16, align: "center" }
    ],
    rows: filtered.map(inv => {
      const total = Number(inv.finalTotal) || 0;
      const paid  = Number(inv.collectedAmount) || 0;
      return {
        invoiceId:        inv.invoiceId,
        invoiceType:      inv.invoiceType || "محلي",
        linkedOutId:      inv.linkedOutId || "-",
        accountingRef:    inv.accountingRef || "-",
        division:         inv.division || "-",
        date:             inv.date,
        time12:           formatTime12h(inv.time),
        customer:         inv.customer,
        currency:         inv.currency,
        finalTotal:       total,
        collectedAmount:  paid,
        remainingAmount:  inv.status === "ملغاة" ? 0 : Math.max(0, roundMoney(total - paid)),
        collectionStatus: inv.collectionStatus || "لم يُحصّل",
        paymentMethod:    inv.paymentMethod || "-",
        paymentDate:      inv.paymentDate || "-",
        issuer:           inv.issuer,
        warehouseStatus:  inv.warehouseStatus || "-",
        financeStatus:    inv.financeStatus || "-",
        financeNotes:     inv.financeNotes || "",
        collectionNotes:  inv.collectionNotes || "",
        lifecycleLabel:   getInvoiceLifecycle(inv).label
      };
    })
  });
}

function exportFinanceDetailedItemsExcel() {
  const filtered = getFilteredFinanceInvoices();
  const today    = getServerTodayStr();
  const rows     = [];

  filtered.forEach(inv => {
    (inv.items || []).forEach(it => {
      rows.push({
        invoiceId:        inv.invoiceId,
        invoiceType:      inv.invoiceType || "محلي",
        accountingRef:    inv.accountingRef || "-",
        date:             inv.date,
        division:         inv.division || "-",
        customer:         inv.customer,
        code:             it.code,
        oldCode:          it.oldCode || "-",
        desc:             it.desc,
        qty:              Number(it.qty) || 0,
        currency:         inv.currency,
        unitPrice:        Number(it.unitPrice) || 0,
        lineTotal:        Number(it.lineTotal) || 0,
        financeStatus:    inv.financeStatus || "-",
        collectionStatus: inv.collectionStatus || "لم يُحصّل",
        paymentMethod:    inv.paymentMethod || "-",
        paymentDate:      inv.paymentDate || "-"
      });
    });
  });

  if (rows.length === 0) {
    showToast("لا توجد بنود أصناف متاحة للتصدير ضمن الفلاتر الحالية.", true);
    return;
  }

  exportExcelRTL({
    fileName:    `MEi_Finance_Detailed_Items_${today}.xlsx`,
    sheetName:   "تفصيلي فواتير المالية",
    titleBanner: `التقرير التفصيلي لبنود فواتير الإدارة المالية — مجموعة المحمدين (${today})`,
    columns: [
      { header: "رقم الفاتورة",         key: "invoiceId",        width: 24, align: "center" },
      { header: "التصنيف",              key: "invoiceType",      width: 12, align: "center" },
      { header: "رقم القيد المحاسبي",   key: "accountingRef",    width: 18, align: "center" },
      { header: "التاريخ",              key: "date",             width: 14, align: "center" },
      { header: "القسم",                key: "division",         width: 13, align: "center" },
      { header: "العميل / الجهة",       key: "customer",         width: 24, align: "right"  },
      { header: "كود المنتج",           key: "code",             width: 16, align: "center" },
      { header: "كود المنتج القديم",    key: "oldCode",          width: 16, align: "center" },
      { header: "الوصف",                key: "desc",             width: 44, align: "right"  },
      { header: "الكمية",               key: "qty",              width: 10, align: "center" },
      { header: "العملة",               key: "currency",         width: 10, align: "center" },
      { header: "سعر الوحدة",           key: "unitPrice",        width: 15, align: "center", numFmt: "#,##0.00" },
      { header: "إجمالي السطر",         key: "lineTotal",        width: 16, align: "center", numFmt: "#,##0.00" },
      { header: "موقف الإدارة المالية", key: "financeStatus",    width: 24, align: "center" },
      { header: "حالة التحصيل",         key: "collectionStatus", width: 18, align: "center" },
      { header: "طريقة السداد",         key: "paymentMethod",    width: 15, align: "center" },
      { header: "تاريخ السداد",         key: "paymentDate",      width: 14, align: "center" }
    ],
    rows: rows
  });
}