function renderSalesBillingRequests() {
  const tbody   = document.getElementById("salesReqsBody");
  const summary = document.getElementById("salesReqsSummaryText");
  if (!tbody) return;

  const q      = (document.getElementById("salesReqsSearch")?.value || "").trim().toLowerCase();
  const filter = document.getElementById("salesReqsFilterStatus")?.value || "pending";

  const list = (state.billingRequests || []).filter(req => {
    if (req.sendToSales !== "نعم") return false;
    if (filter === "pending"  && req.status !== "بانتظار إصدار الفاتورة") return false;
    if (filter === "invoiced" && req.status !== "تم إصدار الفاتورة")      return false;
    if (q) {
      const itemsText = (req.items || []).map(i => `${i.code} ${i.oldCode} ${i.desc}`).join(" ");
      const hay = `${req.permitId} ${req.entity} ${req.staff} ${req.linkedInvoiceId || ""} ${req.notes || ""} ${itemsText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (summary) summary.textContent = `إجمالي الطلبات المعروضة: ${list.length} طلب`;

  if (list.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      9,
      "📨",
      "لا توجد طلبات فوترة واردة مطابقة للحالة المحددة",
      "ستظهر هنا أذونات التسليم التي يوجّهها مدير المخازن لإدارة المبيعات لإصدار فواتيرها."
    );
    return;
  }

  tbody.innerHTML = list.map(req => {
    const safePermitId = escapeAttr(req.permitId);
    const safeInvId    = escapeAttr(req.linkedInvoiceId || "");
    const totalPieces  = roundQty((req.items || []).reduce((s, it) => s + (Number(it.qty) || 0), 0));
    const isPending    = req.status === "بانتظار إصدار الفاتورة";
    const isInvoiced   = req.status === "تم إصدار الفاتورة";
    const isCanceled   = req.status === "ملغي";

    let statusBadgeCls = "qty-low";
    if (isInvoiced) statusBadgeCls = "qty-ok";
    else if (isCanceled) statusBadgeCls = "qty-out";

    return `
      <tr style="${isCanceled ? "opacity:0.6;" : ""}">
        <td class="code-cell">
          <span class="serial-ltr">${escapeHtml(req.permitId)}</span>
          ${req.linkedInvoiceId ? `<div class="approver-sub">الفاتورة: <a href="javascript:void(0)" class="doc-link serial-ltr" onclick="reprintInvoiceById('${safeInvId}')" style="color:var(--accent-purple);">${escapeHtml(req.linkedInvoiceId)}</a></div>` : ""}
        </td>
        <td style="text-align:center;">${renderDivisionBadge(req.division)}</td>
        <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(req.date, req.time))}</td>
        <td>
          <strong>${escapeHtml(req.entity)}</strong>
          ${req.notes ? `<div class="approver-sub">${escapeHtml(truncateText(req.notes, 50))}</div>` : ""}
        </td>
        <td>${escapeHtml(req.staff)}</td>
        <td style="text-align:center; font-weight:700;">${(req.items || []).length} صنف / ${totalPieces} قطعة</td>
        <td style="text-align:center;">
          <span class="qty-badge ${req.sendToFinance === "نعم" ? "qty-info" : "qty-zero"}" style="font-size:11.5px;">
            ${req.sendToFinance === "نعم" ? "مطلوب التسجيل مالياً" : "غير محدد"}
          </span>
        </td>
        <td style="text-align:center;">
          <span class="qty-badge ${statusBadgeCls}" style="font-size:11.5px;">${escapeHtml(req.status)}</span>
          ${req.invoicedBy ? `<div class="approver-sub">بواسطة: ${escapeHtml(req.invoicedBy)}</div>` : ""}
        </td>
        <td style="text-align:center;">
          <div class="actions-wrap">
            ${isPending && state.permissions.canCreateInvoices
              ? `<button type="button" class="btn btn-purple btn-xs" onclick="convertPermitToInvoice('${safePermitId}')">🧾 تحويل إلى فاتورة</button>`
              : ""
            }
            ${isInvoiced && req.linkedInvoiceId
              ? `<button type="button" class="btn btn-primary btn-xs" onclick="reprintInvoiceById('${safeInvId}')">🖨️ الفاتورة</button>`
              : ""
            }
            <button type="button" class="btn btn-outline btn-xs" onclick="openAuditTimeline('${safePermitId}', '${safeInvId}')">🕒 السجل</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function convertPermitToInvoice(permitId) {
  const req = (state.billingRequests || []).find(r => r.permitId === permitId);
  if (!req) {
    showToast("تعذر العثور على طلب الفوترة المحدد.", true);
    return;
  }
  if (req.status === "تم إصدار الفاتورة") {
    showToast(`تم إصدار فاتورة بالفعل لهذا الإذن برقم (${req.linkedInvoiceId}).`, true);
    return;
  }
  if (req.status === "ملغي") {
    showToast("لا يمكن تحويل إذن تسليم ملغي أو معكوس إلى فاتورة.", true);
    return;
  }

  if (state.invoiceCart.items.length > 0 && state.invoiceCart.sourcePermitId !== permitId) {
    if (!confirm(`توجد أصناف حالياً في مسودة الفاتورة؛ هل تريد استبدالها بأصناف إذن التسليم رقم (${permitId})؟`)) {
      return;
    }
  }

  const ratio = state.invoiceCart.defaultRatio || state.settings.defaultRatio || 0.75;
  const curr  = state.invoiceCart.currency || "EGP";
  const rate  = state.invoiceCart.usdRate || state.settings.defaultUsdRate || 52;

  const loadedItems = (req.items || []).map(it => {
    const live      = state.inventoryMap.get(it.code);
    const costEgp   = live ? (live.costEgp || 0) : 0;
    const unitPrice = calcAutoUnitPrice(costEgp, ratio, curr, rate);
    return {
      code:        it.code,
      qty:         Number(it.qty) || 1,
      origCost:    costEgp,
      usedCost:    costEgp,
      ratio:       ratio,
      pricingMode: costEgp > 0 ? "auto" : "manual",
      unitPrice:   unitPrice
    };
  });

  state.invoiceCart.sourcePermitId  = req.permitId;
  state.invoiceCart.customer        = req.entity || "";
  state.invoiceCart.sendToWarehouse = true;
  state.invoiceCart.sendToFinance   = true;
  state.invoiceCart.notes           = req.notes
    ? `فاتورة بناءً على إذن التسليم (${req.permitId}) — ${req.notes}`
    : `فاتورة بناءً على إذن التسليم (${req.permitId})`;
  state.invoiceCart.items           = loadedItems;

  saveInvoiceDraftToStorage();
  restoreInvoiceDraftUI();
  renderInvoiceCart();
  switchTab("invoicing");
  showToast(`تم تحميل أصناف إذن التسليم (${req.permitId}) جاهزة للتسعير وإصدار الفاتورة.`);
}

function clearSourcePermitLink() {
  state.invoiceCart.sourcePermitId = "";
  saveInvoiceDraftToStorage();
  updateSourcePermitBannerUI();
  onInvRoutingChange();
  renderInvoiceCart();
}

function updateSourcePermitBannerUI() {
  const banner = document.getElementById("sourcePermitBanner");
  const txt    = document.getElementById("sourcePermitBannerText");
  const chkWh  = document.getElementById("chkSendWarehouse");
  if (!banner || !txt || !chkWh) return;

  const pid = state.invoiceCart.sourcePermitId;
  if (pid) {
    txt.innerHTML = `🔗 جاري إصدار فاتورة مرتبطة بإذن التسليم المخزني <strong class="serial-ltr">(${escapeHtml(pid)})</strong> — تم التسليم من المخازن مسبقاً ولن يتم خصم الأرصدة مرة أخرى.`;
    banner.style.display = "flex";
    chkWh.checked        = true;
    chkWh.disabled       = true;
  } else {
    banner.style.display = "none";
    chkWh.disabled       = false;
  }
}

function renderSalesPriceRequests() {
  const tbody   = document.getElementById("salesPrqBody");
  const summary = document.getElementById("salesPrqSummaryText");
  if (!tbody) return;

  const q         = (document.getElementById("salesPrqSearch")?.value || "").trim().toLowerCase();
  const filter    = document.getElementById("salesPrqStatusFilter")?.value || "pending";
  const divFilter = document.getElementById("salesPrqDivFilter")?.value || "";

  const list = (state.priceRequests || []).filter(prq => {
    if (divFilter && prq.division !== divFilter) return false;
    if (filter === "pending"  && prq.status !== "بانتظار التسعير") return false;
    if (filter === "priced"   && prq.status !== "تم التسعير")      return false;
    if (filter === "rejected" && prq.status !== "تم رفض الطلب")    return false;
    if (q) {
      const itemsText = (prq.items || []).map(i => `${i.code} ${i.oldCode} ${i.desc}`).join(" ");
      const hay = `${prq.requestId} ${prq.customer} ${prq.requester} ${prq.pricedBy || ""} ${prq.notes || ""} ${itemsText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (summary) summary.textContent = `إجمالي الطلبات المعروضة: ${list.length} طلب`;

  if (list.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      9,
      "🏷️",
      "لا توجد طلبات أسعار مطابقة لمعايير التصفية الحالية",
      "ستظهر هنا تلقائياً جميع طلبات الأسعار الواردة من الإدارة المالية لتسعيرها وإعادتها."
    );
    return;
  }

  tbody.innerHTML = list.map(prq => {
    const safeId      = escapeAttr(prq.requestId);
    const totalPieces = roundQty((prq.items || []).reduce((s, it) => s + (Number(it.qty) || 0), 0));
    const isPriced    = prq.status === "تم التسعير";
    const isPending   = prq.status === "بانتظار التسعير";
    const sym         = prq.currency === "USD" ? "$" : "EGP";

    const amountCell = isPriced
      ? `<strong class="money-cell" style="color:var(--primary-blue);">${formatMoney(prq.grandTotal)} ${sym}</strong>`
      : `<span class="qty-badge qty-info" style="font-size:11.5px;">${escapeHtml(prq.currency)}</span>`;

    return `
      <tr>
        <td class="code-cell">
          <a href="javascript:void(0)" class="doc-link serial-ltr" onclick="${isPriced ? `openPriceReqPrintModalById('${safeId}')` : `openSalesPrqPricingModal('${safeId}')`}" title="${isPriced ? "انقر لمعاينة بيان الأسعار" : "انقر لتسعير الطلب"}">
            ${escapeHtml(prq.requestId)}
          </a>
        </td>
        <td style="text-align:center;">${renderDivisionBadge(prq.division)}</td>
        <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(prq.date, prq.time))}</td>
        <td>
          <strong>${escapeHtml(prq.customer)}</strong>
          ${prq.notes ? `<div class="approver-sub">${escapeHtml(truncateText(prq.notes, 50))}</div>` : ""}
        </td>
        <td>${escapeHtml(prq.requester)}</td>
        <td style="text-align:center; font-weight:700;">${(prq.items || []).length} صنف / ${totalPieces} قطعة</td>
        <td class="money-cell">${amountCell}</td>
        <td>${renderPriceReqStatusBadge(prq.status, prq.pricedBy, prq.pricedAt, prq.salesNotes)}</td>
        <td style="text-align:center;">
          <div class="actions-wrap">
            ${!isPriced && state.permissions.canPriceRequests
              ? `<button type="button" class="btn btn-teal btn-xs" onclick="openSalesPrqPricingModal('${safeId}')">${isPending ? "💰 تسعير الطلب" : "🔁 إعادة التسعير"}</button>`
              : `<button type="button" class="btn btn-outline btn-xs" onclick="openSalesPrqPricingModal('${safeId}')">👁️ التفاصيل</button>`
            }
            ${isPriced && state.permissions.canCreateInvoices
              ? `<button type="button" class="btn btn-primary btn-xs" onclick="convertPriceReqToInvoice('${safeId}')">🧾 تحويل لفاتورة</button>`
              : ""
            }
            ${isPriced ? `<button type="button" class="btn btn-purple btn-xs" onclick="openPriceReqPrintModalById('${safeId}')">🖨️ البيان</button>` : ""}
            <button type="button" class="btn btn-excel btn-xs" onclick="exportPriceRequestByIdExcel('${safeId}')">📊 Excel</button>
            <button type="button" class="btn btn-outline btn-xs" onclick="openAuditTimeline('${safeId}', '')">🕒 السجل</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function convertPriceReqToInvoice(requestId) {
  const target = (requestId || "").toString().trim();
  const prq    = (state.priceRequests || []).find(r => (r.requestId || "").trim() === target);
  if (!prq) {
    showToast("تعذر العثور على طلب الأسعار المحدد.", true);
    return;
  }
  if (prq.status !== "تم التسعير") {
    showToast("يرجى تسعير طلب الأسعار أولاً قبل تحويله إلى فاتورة.", true);
    return;
  }
  if (state.invoiceCart.items.length > 0) {
    if (!confirm(`توجد أصناف حالياً في مسودة الفاتورة؛ هل تريد استبدالها بأصناف بيان الأسعار رقم (${prq.requestId})؟`)) {
      return;
    }
  }

  const curr     = prq.currency === "USD" ? "USD" : "EGP";
  const usdRate  = (curr === "USD" && Number(prq.exchangeRate) > 1)
    ? Number(prq.exchangeRate)
    : (Number(state.settings.defaultUsdRate) || 52);
  const defRatio = Number(prq.defaultRatio) || Number(state.settings.defaultRatio) || 0.75;

  const loadedItems = (prq.items || []).map(it => {
    const live        = state.inventoryMap.get(it.code);
    const origCost    = Number(it.origCost) || (live ? (Number(live.costEgp) || 0) : 0);
    const usedCost    = Number(it.usedCost) || origCost;
    const ratio       = Number(it.itemRatio) || defRatio;
    const pricingMode = (it.pricingMode === "يدوي" || it.pricingMode === "manual") ? "manual" : "auto";
    const unitPrice   = Number(it.unitPrice) || calcAutoUnitPrice(usedCost, ratio, curr, usdRate);

    return {
      code:        it.code,
      qty:         Number(it.qty) || 1,
      origCost:    origCost,
      usedCost:    usedCost,
      ratio:       ratio,
      pricingMode: pricingMode,
      unitPrice:   unitPrice
    };
  });

  state.invoiceCart.sourcePermitId  = "";
  state.invoiceCart.customer        = prq.customer || "";
  state.invoiceCart.currency        = curr;
  state.invoiceCart.usdRate         = usdRate;
  state.invoiceCart.defaultRatio    = defRatio;
  state.invoiceCart.sendToWarehouse = true;
  state.invoiceCart.sendToFinance   = true;
  state.invoiceCart.notes           = `فاتورة بناءً على بيان الأسعار (${prq.requestId})`;
  state.invoiceCart.items           = loadedItems;

  saveInvoiceDraftToStorage();
  restoreInvoiceDraftUI();
  renderInvoiceCart();
  switchTab("invoicing");
  showToast(`تم تحميل بنود بيان الأسعار (${prq.requestId}) إلى شاشة إصدار الفاتورة بنجاح.`);
}

function openSalesPrqPricingModal(requestId) {
  const target = (requestId || "").toString().trim();
  const prq    = (state.priceRequests || []).find(r => (r.requestId || "").trim() === target);
  if (!prq) {
    showToast("تعذر العثور على طلب الأسعار المطلوب؛ يرجى الضغط على «مزامنة فورية».", true);
    return;
  }

  hideAlert("salesPrqAlert");
  const isEditable = (prq.status !== "تم التسعير") && Boolean(state.permissions.canPriceRequests);
  const curr       = prq.currency === "USD" ? "USD" : "EGP";
  const usdRate    = (curr === "USD" && Number(prq.exchangeRate) > 1)
    ? Number(prq.exchangeRate)
    : (Number(state.settings.defaultUsdRate) || 52);
  const defRatio   = Number(prq.defaultRatio) || Number(state.settings.defaultRatio) || 0.75;

  const workingItems = (prq.items || []).map(it => {
    const live     = state.inventoryMap.get(it.code);
    const origCost = Number(it.origCost) || (live ? (Number(live.costEgp) || 0) : 0);
    const usedCost = Number(it.usedCost) || origCost;
    const ratio    = Number(it.itemRatio) || defRatio;

    let pricingMode = (it.pricingMode === "يدوي" || it.pricingMode === "manual") ? "manual" : "auto";
    let unitPrice   = Number(it.unitPrice) || 0;

    if (prq.status !== "تم التسعير") {
      if (usedCost > 0) {
        pricingMode = "auto";
        unitPrice   = calcAutoUnitPrice(usedCost, ratio, curr, usdRate);
      } else {
        pricingMode = "manual";
        unitPrice   = 0;
      }
    }

    return {
      code:        it.code,
      oldCode:     it.oldCode || "-",
      desc:        it.desc,
      qty:         Number(it.qty) || 1,
      origCost:    origCost,
      usedCost:    usedCost,
      ratio:       ratio,
      pricingMode: pricingMode,
      unitPrice:   unitPrice
    };
  });

  state.activeSalesPrq = {
    requestId:    prq.requestId,
    date:         prq.date,
    time:         prq.time,
    division:     prq.division,
    customer:     prq.customer,
    requester:    prq.requester,
    status:       prq.status,
    pricedBy:     prq.pricedBy,
    pricedAt:     prq.pricedAt,
    notes:        prq.notes,
    salesNotes:   prq.salesNotes,
    currency:     curr,
    usdRate:      usdRate,
    defaultRatio: defRatio,
    isEditable:   isEditable,
    items:        workingItems
  };

  document.getElementById("salesPrqMetaSummary").innerHTML = `
    <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; align-items:center;">
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <strong>رقم الطلب:</strong>
        <span class="serial-ltr" style="color:var(--primary-red); font-weight:800;">${escapeHtml(prq.requestId)}</span>
        ${renderDivisionBadge(prq.division)}
      </div>
      <div><strong>التاريخ والوقت:</strong> ${escapeHtml(formatDateTime12h(prq.date, prq.time))}</div>
    </div>
    <div style="margin-top:4px;">
      <strong>الجهة / العميل:</strong> <span style="color:var(--primary-blue); font-weight:800;">${escapeHtml(prq.customer)}</span>
      • <strong>مقدم الطلب:</strong> ${escapeHtml(prq.requester)}
      • <strong>الحالة:</strong> ${escapeHtml(prq.status)}
    </div>
    ${prq.notes ? `<div style="margin-top:4px; color:var(--text-muted);"><strong>ملاحظات الإدارة المالية:</strong> ${escapeHtml(prq.notes)}</div>` : ""}
    ${prq.pricedBy ? `<div style="margin-top:4px; color:var(--success);"><strong>المسعّر:</strong> ${escapeHtml(prq.pricedBy)} (${escapeHtml(formatStamp12h(prq.pricedAt || ""))})</div>` : ""}
  `;

  document.getElementById("salesPrqUsdRateInput").value        = usdRate;
  document.getElementById("salesPrqCustomRatioInput").value    = defRatio;
  document.getElementById("salesPrqNotes").value               = prq.salesNotes || "";
  document.getElementById("salesPrqNotes").disabled            = !isEditable;
  document.getElementById("salesPrqControlsBar").style.display = isEditable ? "grid" : "none";
  document.getElementById("btnSalesPrqApprove").style.display  = isEditable ? "inline-flex" : "none";
  document.getElementById("btnSalesPrqReject").style.display   = isEditable ? "inline-flex" : "none";

  highlightSalesPrqRatioButtons(defRatio);
  syncSalesPrqCurrencyUI();
  renderSalesPrqModalItems();

  document.getElementById("salesPrqPricingModal").style.display = "flex";
}

function syncSalesPrqCurrencyUI() {
  const ctx = state.activeSalesPrq;
  if (!ctx) return;
  document.getElementById("btnSalesPrqCurrEGP").classList.toggle("active", ctx.currency === "EGP");
  document.getElementById("btnSalesPrqCurrUSD").classList.toggle("active", ctx.currency === "USD");
  document.getElementById("salesPrqUsdWrap").style.display     = (ctx.currency === "USD") ? "block" : "none";
  document.getElementById("thSalesPrqPriceHeader").textContent = `سعر البيع (${ctx.currency})`;
}

function setSalesPrqCurrency(newCurr) {
  const ctx = state.activeSalesPrq;
  if (!ctx || !ctx.isEditable) return;

  const oldCurr = ctx.currency;
  const rate    = Number(ctx.usdRate) || 52;
  ctx.currency  = newCurr === "USD" ? "USD" : "EGP";
  syncSalesPrqCurrencyUI();

  if (oldCurr !== ctx.currency) {
    ctx.items.forEach(it => {
      if (it.pricingMode === "auto") {
        it.unitPrice = calcAutoUnitPrice(it.usedCost, it.ratio, ctx.currency, rate);
      } else if (rate > 0 && it.unitPrice > 0) {
        it.unitPrice = (ctx.currency === "USD")
          ? roundMoney(it.unitPrice / rate)
          : roundMoney(it.unitPrice * rate);
      }
    });
  }
  renderSalesPrqModalItems();
}

function onSalesPrqUsdRateChange() {
  const ctx = state.activeSalesPrq;
  if (!ctx || !ctx.isEditable) return;

  const rate  = Number(document.getElementById("salesPrqUsdRateInput").value);
  ctx.usdRate = (!isNaN(rate) && rate > 0) ? rate : (state.settings.defaultUsdRate || 52);

  if (ctx.currency === "USD") {
    ctx.items.forEach(it => {
      if (it.pricingMode === "auto") {
        it.unitPrice = calcAutoUnitPrice(it.usedCost, it.ratio, "USD", ctx.usdRate);
      }
    });
    renderSalesPrqModalItems();
  }
}

function setSalesPrqDefaultRatio(val) {
  const ctx = state.activeSalesPrq;
  if (!ctx || !ctx.isEditable) return;
  const r = Number(val);
  if (isNaN(r) || r <= 0) return;

  ctx.defaultRatio = r;
  document.getElementById("salesPrqCustomRatioInput").value = r;
  highlightSalesPrqRatioButtons(r);
  applySalesPrqDefaultRatio(r);
}

function onSalesPrqCustomRatioInput() {
  const ctx = state.activeSalesPrq;
  if (!ctx || !ctx.isEditable) return;
  const r = Number(document.getElementById("salesPrqCustomRatioInput").value);
  if (isNaN(r) || r <= 0) return;

  ctx.defaultRatio = r;
  highlightSalesPrqRatioButtons(r);
  applySalesPrqDefaultRatio(r);
}

function highlightSalesPrqRatioButtons(r) {
  document.querySelectorAll("#salesPrqRatioBar .pill-btn").forEach(btn => {
    btn.classList.toggle("ratio-active", Math.abs(Number(btn.dataset.ratio) - r) < 0.0001);
  });
}

function applySalesPrqDefaultRatio(r) {
  const ctx = state.activeSalesPrq;
  if (!ctx) return;
  ctx.items.forEach(it => {
    if (it.pricingMode === "auto") {
      it.ratio     = r;
      it.unitPrice = calcAutoUnitPrice(it.usedCost, r, ctx.currency, ctx.usdRate);
    }
  });
  renderSalesPrqModalItems();
}

function updateSalesPrqRowField(code, field, rawVal) {
  const ctx = state.activeSalesPrq;
  if (!ctx || !ctx.isEditable) return;
  hideAlert("salesPrqAlert");

  const row = ctx.items.find(it => it.code === code);
  if (!row) return;
  const val = Number(rawVal);

  if (field === "qty") {
    if (isNaN(val) || val <= 0) { renderSalesPrqModalItems(); return; }
    row.qty = roundQty(val);
  } else if (field === "usedCost") {
    if (isNaN(val) || val < 0) { renderSalesPrqModalItems(); return; }
    row.usedCost    = roundMoney(val);
    row.pricingMode = "auto";
    row.unitPrice   = calcAutoUnitPrice(row.usedCost, row.ratio, ctx.currency, ctx.usdRate);
  } else if (field === "ratio") {
    if (isNaN(val) || val <= 0 || val > 2) { renderSalesPrqModalItems(); return; }
    row.ratio       = val;
    row.pricingMode = "auto";
    row.unitPrice   = calcAutoUnitPrice(row.usedCost, row.ratio, ctx.currency, ctx.usdRate);
  } else if (field === "unitPrice") {
    if (isNaN(val) || val <= 0) { renderSalesPrqModalItems(); return; }
    row.pricingMode = "manual";
    row.unitPrice   = roundMoney(val);
  }

  renderSalesPrqModalItems();
}

function resetSalesPrqRowToAuto(code) {
  const ctx = state.activeSalesPrq;
  if (!ctx || !ctx.isEditable) return;
  const row = ctx.items.find(it => it.code === code);
  if (!row) return;

  row.pricingMode = "auto";
  row.ratio       = ctx.defaultRatio || 0.75;
  row.unitPrice   = calcAutoUnitPrice(row.usedCost, row.ratio, ctx.currency, ctx.usdRate);
  renderSalesPrqModalItems();
}

function renderSalesPrqModalItems() {
  const ctx   = state.activeSalesPrq;
  const tbody = document.getElementById("salesPrqItemsBody");
  if (!ctx || !tbody) return;

  const curr = ctx.currency || "EGP";
  const rate = Number(ctx.usdRate) || 52;
  const dis  = ctx.isEditable ? "" : "disabled";

  tbody.innerHTML = ctx.items.map(it => {
    const safeCode     = escapeAttr(it.code);
    const lineTotal    = roundMoney(it.unitPrice * it.qty);
    const unitPriceEgp = (curr === "USD") ? (it.unitPrice * rate) : it.unitPrice;
    const isBelowCost  = it.usedCost > 0 && it.unitPrice > 0 && unitPriceEgp < it.usedCost;
    const needsPrice   = ctx.isEditable && (!it.unitPrice || it.unitPrice <= 0);

    return `
      <tr style="${needsPrice ? "background:#fffbeb;" : ""}">
        <td class="code-cell">${escapeHtml(it.code)}</td>
        <td class="old-code-cell">${escapeHtml(it.oldCode || "-")}</td>
        <td class="desc-cell" style="min-width:170px; font-size:12.5px;">${escapeHtml(truncateText(it.desc, 100))}</td>
        <td style="text-align:center;">
          <input type="number" class="qty-input-inline" value="${it.qty}" min="1" step="any" ${dis} onchange="updateSalesPrqRowField('${safeCode}', 'qty', this.value)">
        </td>
        <td style="text-align:center;">
          <input type="number" class="num-input-inline" value="${it.usedCost}" min="0" step="any" ${dis} onchange="updateSalesPrqRowField('${safeCode}', 'usedCost', this.value)">
          ${it.origCost !== it.usedCost ? `<div style="font-size:10.5px; color:var(--warning); font-weight:700;">الأصل: ${formatMoney(it.origCost)}</div>` : ""}
        </td>
        <td style="text-align:center;">
          <input type="number" class="qty-input-inline" value="${it.ratio}" min="0.05" max="2" step="0.01" ${dis} onchange="updateSalesPrqRowField('${safeCode}', 'ratio', this.value)">
        </td>
        <td style="text-align:center;">
          <input type="number" class="num-input-inline" style="${isBelowCost || needsPrice ? "border-color:var(--danger); background:#fef2f2;" : ""}" value="${it.unitPrice}" min="0.01" step="any" ${dis} onchange="updateSalesPrqRowField('${safeCode}', 'unitPrice', this.value)">
          ${it.pricingMode === "manual" && ctx.isEditable ? `
            <div>
              <span class="manual-tag">يدوي <button type="button" style="border:none; background:none; color:var(--primary-red); cursor:pointer; font-weight:800; padding:0;" title="استعادة التسعير التلقائي" onclick="resetSalesPrqRowToAuto('${safeCode}')">↺</button></span>
            </div>
          ` : ""}
          ${isBelowCost ? `<div class="loss-warn">⚠️ أقل من التكلفة</div>` : ""}
          ${needsPrice ? `<div class="loss-warn">أدخل السعر أو التكلفة</div>` : ""}
        </td>
        <td class="money-cell" style="font-weight:800; color:var(--primary-blue);">${formatMoney(lineTotal)}</td>
      </tr>
    `;
  }).join("");

  renderSalesPrqModalTotals();
}

function renderSalesPrqModalTotals() {
  const ctx = state.activeSalesPrq;
  if (!ctx) return;

  const curr = ctx.currency || "EGP";
  const sym  = curr === "USD" ? "$" : "EGP";

  let grandTotal   = 0;
  let totalCostEgp = 0;
  let totalQty     = 0;

  ctx.items.forEach(it => {
    grandTotal   += roundMoney(it.unitPrice * it.qty);
    totalCostEgp += roundMoney(it.usedCost * it.qty);
    totalQty     += Number(it.qty) || 0;
  });

  grandTotal   = roundMoney(grandTotal);
  totalCostEgp = roundMoney(totalCostEgp);

  document.getElementById("salesPrqSumCount").textContent = `${ctx.items.length} صنف / ${roundQty(totalQty)} قطعة`;
  document.getElementById("salesPrqSumCost").textContent  = `${formatMoney(totalCostEgp)} EGP`;
  document.getElementById("salesPrqSumFinal").textContent = `${formatMoney(grandTotal)} ${sym}`;
}

async function submitSalesPriceDecision(decision) {
  if (state.isBusy) return;
  const ctx = state.activeSalesPrq;
  if (!ctx || !ctx.isEditable) return;
  hideAlert("salesPrqAlert");

  const salesNotes = (document.getElementById("salesPrqNotes")?.value || "").trim();

  if (decision === "reject") {
    if (!salesNotes) {
      showAlert("salesPrqAlert", "يرجى توضيح سبب رفض طلب الأسعار قبل حفظ القرار.");
      return;
    }
    if (!confirm(`تأكيد رفض طلب الأسعار رقم (${ctx.requestId}) وإخطار الإدارة المالية بالسبب؟`)) return;
  } else {
    for (let it of ctx.items) {
      if (!it.unitPrice || it.unitPrice <= 0) {
        showAlert("salesPrqAlert", `سعر البيع للمنتج (${it.code}) غير محدد؛ يرجى إدخال التكلفة أو سعر البيع يدوياً قبل الاعتماد.`);
        return;
      }
    }
    const sym   = ctx.currency === "USD" ? "$" : "EGP";
    const total = roundMoney(ctx.items.reduce((s, it) => s + roundMoney(it.unitPrice * it.qty), 0));
    if (!confirm(`تأكيد اعتماد الأسعار لطلب رقم (${ctx.requestId}) للجهة "${ctx.customer}"؟\n• إجمالي سعر البيع النهائي: ${formatMoney(total)} ${sym}\n• سيتم إشعار الإدارة المالية فوراً بأسعار البيع فقط.`)) {
      return;
    }
  }

  startSteppedLoader("priceDecision");
  try {
    const res = await apiPost({
      action:       "decidePriceRequest",
      userName:     state.user.name,
      pin:          state.pin,
      requestId:    ctx.requestId,
      decision:     decision,
      salesNotes:   salesNotes,
      currency:     ctx.currency,
      exchangeRate: ctx.currency === "USD" ? Number(ctx.usdRate) : 1,
      defaultRatio: Number(ctx.defaultRatio),
      items:        ctx.items.map(it => ({
        code:        it.code,
        qty:         it.qty,
        usedCost:    it.usedCost,
        ratio:       it.ratio,
        pricingMode: it.pricingMode,
        unitPrice:   it.unitPrice
      }))
    });

    if (!res.ok) {
      if (res.authError) { closeModal("salesPrqPricingModal"); handleLogout(false); return; }
      showAlert("salesPrqAlert", res.error || "تعذر حفظ قرار التسعير.");
      return;
    }

    closeModal("salesPrqPricingModal");
    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);
  } catch (err) {
    showAlert("salesPrqAlert", "تعذر الاتصال بالخادم أثناء حفظ التسعير، يرجى المحاولة مجدداً.");
  } finally {
    stopSteppedLoader();
  }
}

function getInvoiceTypeLabel(code) {
  if (code === "TAX") return "ضريبي";
  if (code === "EXP") return "تصدير";
  return "محلي";
}

function setInvType(typeCode) {
  const clean = (typeCode === "TAX" || typeCode === "EXP") ? typeCode : "LOC";
  state.invoiceCart.invoiceType = clean;

  const btnLoc = document.getElementById("btnInvTypeLOC");
  const btnTax = document.getElementById("btnInvTypeTAX");
  const btnExp = document.getElementById("btnInvTypeEXP");
  if (btnLoc) btnLoc.classList.toggle("active", clean === "LOC");
  if (btnTax) btnTax.classList.toggle("active", clean === "TAX");
  if (btnExp) btnExp.classList.toggle("active", clean === "EXP");

  updateInvoiceSerialPreview();
  saveInvoiceDraftToStorage();
}

function updateInvoiceSerialPreview() {
  const el = document.getElementById("invSerialPreviewText");
  if (!el) return;

  const code     = state.invoiceCart.invoiceType || "LOC";
  const counters = (state.settings && state.settings.invoiceCounters) ? state.settings.invoiceCounters : { LOC: 0, TAX: 0, EXP: 0 };
  const nextNum  = (Number(counters[code]) || 0) + 1;
  const today    = getServerTodayStr();
  const invCode  = `INV-${code}-${today}-${nextNum}`;
  const delCode  = `DEL-${code}-${today}-${nextNum}`;

  if (state.invoiceCart.sourcePermitId) {
    el.textContent = `${invCode}  (مرتبط بـ ${state.invoiceCart.sourcePermitId})`;
  } else if (state.invoiceCart.sendToWarehouse) {
    el.textContent = `${invCode}  |  ${delCode}`;
  } else {
    el.textContent = invCode;
  }
}

function calcAutoUnitPrice(costEgp, ratio, currency, usdRate) {
  const c = Number(costEgp) || 0;
  const r = Number(ratio) || 0.75;
  if (c <= 0 || r <= 0) return 0;

  const priceEgp = c / r;
  if (currency === "USD") {
    const rate = Number(usdRate) || 52;
    return rate > 0 ? roundMoney(priceEgp / rate) : 0;
  }
  return roundMoney(priceEgp);
}

function quickAddToInvoice(code) {
  switchTab("invoicing");
  selectInvoiceItem(code);
  const qtyEl = document.getElementById("invSelQty");
  if (qtyEl) qtyEl.focus();
}

function setInvCurrency(newCurr) {
  const oldCurr = state.invoiceCart.currency || "EGP";
  const rate    = Number(state.invoiceCart.usdRate) || Number(state.settings.defaultUsdRate) || 52;
  state.invoiceCart.currency = newCurr;

  document.getElementById("btnCurrEGP").classList.toggle("active", newCurr === "EGP");
  document.getElementById("btnCurrUSD").classList.toggle("active", newCurr === "USD");
  document.getElementById("invUsdRateWrap").style.display = (newCurr === "USD") ? "block" : "none";
  document.getElementById("thInvPriceHeader").textContent = `سعر البيع (${newCurr})`;

  if (oldCurr !== newCurr) {
    state.invoiceCart.items.forEach(it => {
      if (it.pricingMode === "auto") {
        it.unitPrice = calcAutoUnitPrice(it.usedCost, it.ratio, newCurr, rate);
      } else if (rate > 0) {
        it.unitPrice = (newCurr === "USD")
          ? roundMoney(it.unitPrice / rate)
          : roundMoney(it.unitPrice * rate);
      }
    });
  }

  saveInvoiceDraftToStorage();
  renderInvoiceCart();
}

function onInvUsdRateChange() {
  const rate = Number(document.getElementById("invUsdRateInput").value);
  state.invoiceCart.usdRate = (!isNaN(rate) && rate > 0) ? rate : (state.settings.defaultUsdRate || 52);

  if (state.invoiceCart.currency === "USD") {
    state.invoiceCart.items.forEach(it => {
      if (it.pricingMode === "auto") {
        it.unitPrice = calcAutoUnitPrice(it.usedCost, it.ratio, "USD", state.invoiceCart.usdRate);
      }
    });
  }
  saveInvoiceDraftToStorage();
  renderInvoiceCart();
}

function setInvDefaultRatio(val) {
  const r = Number(val);
  if (isNaN(r) || r <= 0) return;
  state.invoiceCart.defaultRatio = r;
  document.getElementById("invCustomRatioInput").value = r;
  highlightRatioButtons(r);
  applyDefaultRatioToAutoItems(r);
}

function onInvCustomRatioInput() {
  const r = Number(document.getElementById("invCustomRatioInput").value);
  if (isNaN(r) || r <= 0) return;
  state.invoiceCart.defaultRatio = r;
  highlightRatioButtons(r);
  applyDefaultRatioToAutoItems(r);
}

function highlightRatioButtons(r) {
  document.querySelectorAll("#tab-invoicing .ratio-bar .pill-btn").forEach(btn => {
    btn.classList.toggle("ratio-active", Math.abs(Number(btn.dataset.ratio) - r) < 0.0001);
  });
}

function applyDefaultRatioToAutoItems(r) {
  state.invoiceCart.items.forEach(it => {
    if (it.pricingMode === "auto") {
      it.ratio     = r;
      it.unitPrice = calcAutoUnitPrice(it.usedCost, r, state.invoiceCart.currency, state.invoiceCart.usdRate);
    }
  });
  saveInvoiceDraftToStorage();
  renderInvoiceCart();
}

function onInvRoutingChange() {
  const isFromPermit = Boolean(state.invoiceCart.sourcePermitId);
  const wh           = isFromPermit ? true : document.getElementById("chkSendWarehouse").checked;
  const fin          = document.getElementById("chkSendFinance").checked;

  state.invoiceCart.sendToWarehouse = wh;
  state.invoiceCart.sendToFinance   = fin;

  const ind = document.getElementById("invRoutingIndicator");
  if (isFromPermit) {
    ind.style.background = "#ecfdf5";
    ind.style.color      = "#0f766e";
    ind.textContent      = fin
      ? "مرتبط بإذن تسليم مخزني مُنفّذ مسبقاً (بدون خصم مكرر) + تُرسل الفاتورة للإدارة المالية لتسجيلها."
      : "مرتبط بإذن تسليم مخزني مُنفّذ مسبقاً (بدون خصم مكرر) ودون توجيه للإدارة المالية حالياً.";
  } else if (wh && fin) {
    ind.style.background = "#ecfdf5";
    ind.style.color      = "#0f766e";
    ind.textContent      = "توجيه كامل: يُرسل طلب تسليم للمخازن (لا يُخصم الرصيد إلا بعد اعتماد التسليم)، وتُرسل الفاتورة للإدارة المالية لتسجيلها بسعر البيع فقط.";
  } else if (!wh && fin) {
    ind.style.background = "#eff6ff";
    ind.style.color      = "#11294b";
    ind.textContent      = "فاتورة مالية فقط: تُرسل بانتظار تسجيل الإدارة المالية دون إرسال طلب تسليم للمخازن.";
  } else if (wh && !fin) {
    ind.style.background = "#fffbeb";
    ind.style.color      = "#b45309";
    ind.textContent      = "طلب تسليم مخزني فقط: يُرسل بانتظار التسليم من المخازن دون توجيه الفاتورة للإدارة المالية.";
  } else {
    ind.style.background = "#f1f5f9";
    ind.style.color      = "#475569";
    ind.textContent      = "عرض سعر داخلي: يُحفظ لدى المبيعات فقط دون توجيه للمخازن أو الإدارة المالية، ويمكن توجيهه لاحقاً.";
  }

  updateInvoiceSerialPreview();
  saveInvoiceDraftToStorage();
  renderInvoiceCart();
}

function searchInvoiceItems() {
  const rawQ   = (document.getElementById("invItemSearch").value || "").trim().toLowerCase();
  const listEl = document.getElementById("invAcList");
  if (!rawQ) { listEl.style.display = "none"; return; }

  const tokens  = rawQ.split(/\s+/).filter(Boolean);
  const matches = [];
  for (let i = 0; i < state.inventory.length; i++) {
    const it  = state.inventory[i];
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
      const costText = it.costEgp > 0 ? `التكلفة: ${formatMoney(it.costEgp)} EGP` : "غير مسعر";
      return `
        <div class="ac-item" onclick="selectInvoiceItem('${safeCode}')">
          <div style="flex:1;">
            <div>
              <strong style="color:var(--primary-blue);">${escapeHtml(it.code)}</strong>
              <span class="ac-meta"> | قديم: ${escapeHtml(it.oldCode)} | <strong>${costText}</strong></span>
              ${renderDivisionBadge(it.division)}
            </div>
            <div class="ac-desc">${escapeHtml(truncateText(it.desc, 95))}</div>
          </div>
          <span class="qty-badge ${it.qty > 0 ? "qty-ok" : "qty-zero"}">متاح: ${it.qty}</span>
        </div>
      `;
    }).join("");
  }
  listEl.style.display = "block";
}

function handleInvItemSearchKey(e) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const q = (document.getElementById("invItemSearch").value || "").trim();
  if (!q) return;

  if (state.inventoryMap.has(q)) {
    selectInvoiceItem(q);
    document.getElementById("invSelQty").focus();
    return;
  }
  const oldMatches = state.inventory.filter(it => (it.oldCode || "").toLowerCase() === q.toLowerCase());
  if (oldMatches.length === 1) {
    selectInvoiceItem(oldMatches[0].code);
    document.getElementById("invSelQty").focus();
  }
}

function selectInvoiceItem(code) {
  const item = state.inventoryMap.get(code);
  if (!item) return;

  state.selectedItem.INV = item;
  document.getElementById("invAcList").style.display      = "none";
  document.getElementById("invItemSearch").value          = "";
  document.getElementById("invSelCode").textContent       = `كود المنتج: ${item.code}`;
  document.getElementById("invSelOldCode").textContent    = ` (قديم: ${item.oldCode})`;
  document.getElementById("invSelCostBadge").textContent  = item.costEgp > 0
    ? `التكلفة المسجلة: ${formatMoney(item.costEgp)} EGP`
    : "غير مسعر (التكلفة: 0)";
  document.getElementById("invSelAvail").textContent      = `المتاح: ${item.qty}`;
  document.getElementById("invSelAvail").className        = `qty-badge ${item.qty > 0 ? "qty-ok" : "qty-zero"}`;
  document.getElementById("invSelDesc").textContent       = item.desc;
  document.getElementById("invSelQty").value              = 1;
  document.getElementById("invSelCostInput").value        = item.costEgp > 0 ? item.costEgp : "";
  document.getElementById("invSelectedBox").style.display = "block";
}

function addDirectItemToInvoiceCart(code, qty, rawCost) {
  const item = state.inventoryMap.get(code);
  if (!item) return `المنتج (${code}) غير مسجل أو خارج نطاق قطاعك.`;

  const numQty = Number(qty);
  if (isNaN(numQty) || numQty <= 0) return "يرجى إدخال كمية صحيحة أكبر من صفر.";

  const usedCost = (rawCost !== undefined && rawCost !== null && rawCost !== "" && !isNaN(Number(rawCost)) && Number(rawCost) >= 0)
    ? roundMoney(Number(rawCost))
    : (item.costEgp || 0);

  const ratio     = state.invoiceCart.defaultRatio || 0.75;
  const unitPrice = calcAutoUnitPrice(usedCost, ratio, state.invoiceCart.currency, state.invoiceCart.usdRate);

  const existing = state.invoiceCart.items.find(c => c.code === item.code);
  const newQty   = roundQty((existing ? existing.qty : 0) + numQty);

  if (!state.invoiceCart.sourcePermitId && state.invoiceCart.sendToWarehouse && newQty > item.qty) {
    return `الكمية المطلوبة (${newQty}) تتجاوز الرصيد المتاح حالياً (${item.qty}) للمنتج (${item.code}). يمكنك تعديل الكمية أو إلغاء التوجيه للمخازن.`;
  }

  if (existing) {
    existing.qty = newQty;
    if (usedCost !== existing.usedCost) {
      existing.usedCost = usedCost;
      if (existing.pricingMode === "auto") {
        existing.unitPrice = calcAutoUnitPrice(usedCost, existing.ratio, state.invoiceCart.currency, state.invoiceCart.usdRate);
      }
    }
  } else {
    state.invoiceCart.items.push({
      code:        item.code,
      qty:         newQty,
      origCost:    item.costEgp || 0,
      usedCost:    usedCost,
      ratio:       ratio,
      pricingMode: usedCost > 0 ? "auto" : "manual",
      unitPrice:   unitPrice
    });
  }

  saveInvoiceDraftToStorage();
  renderInvoiceCart();
  return "";
}

function addItemToInvoiceCart() {
  hideAlert("invCreateAlert");
  const item = state.selectedItem.INV;
  if (!item) return;

  const qty     = Number(document.getElementById("invSelQty").value);
  const rawCost = document.getElementById("invSelCostInput").value;
  const errMsg  = addDirectItemToInvoiceCart(item.code, qty, rawCost);
  if (errMsg) {
    showAlert("invCreateAlert", errMsg);
    return;
  }

  state.selectedItem.INV = null;
  document.getElementById("invSelectedBox").style.display = "none";
  document.getElementById("invItemSearch").focus();
}

function addBulkItemsToInvoiceCart(itemsList) {
  const ratio      = state.invoiceCart.defaultRatio || 0.75;
  const curr       = state.invoiceCart.currency || "EGP";
  const rate       = state.invoiceCart.usdRate || 52;
  const checkStock = state.invoiceCart.sendToWarehouse && !state.invoiceCart.sourcePermitId;
  let added        = 0;
  const skipped    = [];

  itemsList.forEach(entry => {
    const live = state.inventoryMap.get(entry.code);
    if (!live) { skipped.push(entry.code); return; }

    const existing = state.invoiceCart.items.find(c => c.code === entry.code);
    const newQty   = roundQty((existing ? existing.qty : 0) + entry.qty);

    if (checkStock && newQty > live.qty) {
      skipped.push(entry.code);
      return;
    }

    const usedCost  = live.costEgp || 0;
    const unitPrice = calcAutoUnitPrice(usedCost, ratio, curr, rate);

    if (existing) {
      existing.qty = newQty;
    } else {
      state.invoiceCart.items.push({
        code:        live.code,
        qty:         newQty,
        origCost:    usedCost,
        usedCost:    usedCost,
        ratio:       ratio,
        pricingMode: usedCost > 0 ? "auto" : "manual",
        unitPrice:   unitPrice
      });
    }
    added++;
  });

  saveInvoiceDraftToStorage();
  renderInvoiceCart();
  return { added, skipped };
}

function updateInvRowField(code, field, rawVal) {
  hideAlert("invCreateAlert");
  const row = state.invoiceCart.items.find(c => c.code === code);
  if (!row) return;

  const val = Number(rawVal);

  if (field === "qty") {
    if (isNaN(val) || val <= 0) { renderInvoiceCart(); return; }
    const live = state.inventoryMap.get(code);
    if (!state.invoiceCart.sourcePermitId && state.invoiceCart.sendToWarehouse && live && val > live.qty) {
      showAlert("invCreateAlert", `الكمية (${val}) تتجاوز الرصيد المتاح بالمخزن (${live.qty}) للمنتج (${code}).`);
    }
    row.qty = roundQty(val);
  } else if (field === "usedCost") {
    if (isNaN(val) || val < 0) { renderInvoiceCart(); return; }
    row.usedCost    = roundMoney(val);
    row.pricingMode = "auto";
    row.unitPrice   = calcAutoUnitPrice(row.usedCost, row.ratio, state.invoiceCart.currency, state.invoiceCart.usdRate);
  } else if (field === "ratio") {
    if (isNaN(val) || val <= 0 || val > 2) { renderInvoiceCart(); return; }
    row.ratio       = val;
    row.pricingMode = "auto";
    row.unitPrice   = calcAutoUnitPrice(row.usedCost, row.ratio, state.invoiceCart.currency, state.invoiceCart.usdRate);
  } else if (field === "unitPrice") {
    if (isNaN(val) || val <= 0) { renderInvoiceCart(); return; }
    row.pricingMode = "manual";
    row.unitPrice   = roundMoney(val);
  }

  saveInvoiceDraftToStorage();
  renderInvoiceCart();
}

function resetInvRowToAuto(code) {
  const row = state.invoiceCart.items.find(c => c.code === code);
  if (!row) return;
  row.pricingMode = "auto";
  row.ratio       = state.invoiceCart.defaultRatio || 0.75;
  row.unitPrice   = calcAutoUnitPrice(row.usedCost, row.ratio, state.invoiceCart.currency, state.invoiceCart.usdRate);
  saveInvoiceDraftToStorage();
  renderInvoiceCart();
}

function removeInvRow(code) {
  state.invoiceCart.items = state.invoiceCart.items.filter(c => c.code !== code);
  saveInvoiceDraftToStorage();
  renderInvoiceCart();
}

function clearInvoiceCart() {
  if (state.invoiceCart.items.length === 0 && !state.invoiceCart.sourcePermitId) return;
  if (!confirm("هل ترغب في تفريغ جميع الأصناف من مسودة الفاتورة الحالية؟")) return;
  state.invoiceCart.items          = [];
  state.invoiceCart.sourcePermitId = "";
  saveInvoiceDraftToStorage();
  updateSourcePermitBannerUI();
  onInvRoutingChange();
  renderInvoiceCart();
}

function renderInvoiceCart() {
  const cart  = state.invoiceCart;
  const tbody = document.getElementById("invCartBody");
  if (!tbody) return;

  const curr         = cart.currency || "EGP";
  const rate         = Number(cart.usdRate) || 52;
  const isFromPermit = Boolean(cart.sourcePermitId);

  if (cart.items.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      9,
      "🧾",
      "سلة الفاتورة فارغة حالياً",
      "ابحث عن منتج بالأعلى بالكود الجديد أو القديم أو الوصف، أو استخدم زري «إضافة كود» أو «إضافة مجموعة أكواد»."
    );
  } else {
    tbody.innerHTML = cart.items.map(it => {
      const live         = state.inventoryMap.get(it.code) || { desc: "صنف غير مسجل أو خارج قطاعك", qty: 0 };
      const safeCode     = escapeAttr(it.code);
      const lineTotal    = roundMoney(it.unitPrice * it.qty);
      const overStock    = !isFromPermit && cart.sendToWarehouse && it.qty > live.qty;
      const unitPriceEgp = (curr === "USD") ? (it.unitPrice * rate) : it.unitPrice;
      const isBelowCost  = it.usedCost > 0 && unitPriceEgp < it.usedCost;

      return `
        <tr style="${overStock ? "background:#fef2f2;" : ""}">
          <td class="code-cell">${escapeHtml(it.code)}</td>
          <td class="desc-cell" style="min-width:165px; font-size:12.5px;">${escapeHtml(truncateText(live.desc, 95))}</td>
          <td style="text-align:center;"><span class="qty-badge ${live.qty > 0 ? "qty-ok" : "qty-zero"}">${live.qty}</span></td>
          <td style="text-align:center;">
            <input type="number" class="qty-input-inline" value="${it.qty}" min="1" step="any" onchange="updateInvRowField('${safeCode}', 'qty', this.value)">
            ${overStock ? `<div class="loss-warn">أكبر من المتاح</div>` : ""}
          </td>
          <td style="text-align:center;">
            <input type="number" class="num-input-inline" value="${it.usedCost}" min="0" step="any" onchange="updateInvRowField('${safeCode}', 'usedCost', this.value)">
            ${it.origCost !== it.usedCost ? `<div style="font-size:10.5px; color:var(--warning); font-weight:700;">الأصل: ${formatMoney(it.origCost)}</div>` : ""}
          </td>
          <td style="text-align:center;">
            <input type="number" class="qty-input-inline" value="${it.ratio}" min="0.05" max="2" step="0.01" onchange="updateInvRowField('${safeCode}', 'ratio', this.value)">
          </td>
          <td style="text-align:center;">
            <input type="number" class="num-input-inline" style="${isBelowCost ? "border-color:var(--danger); background:#fef2f2;" : ""}" value="${it.unitPrice}" min="0.01" step="any" onchange="updateInvRowField('${safeCode}', 'unitPrice', this.value)">
            ${it.pricingMode === "manual" ? `
              <div>
                <span class="manual-tag">يدوي <button type="button" style="border:none; background:none; color:var(--primary-red); cursor:pointer; font-weight:800; padding:0;" title="استعادة التسعير التلقائي" onclick="resetInvRowToAuto('${safeCode}')">↺</button></span>
              </div>
            ` : ""}
            ${isBelowCost ? `<div class="loss-warn">⚠️ أقل من التكلفة</div>` : ""}
          </td>
          <td class="money-cell" style="font-weight:800; color:var(--primary-blue);">${formatMoney(lineTotal)}</td>
          <td style="text-align:center;">
            <button type="button" class="btn btn-outline btn-xs" style="color:var(--danger);" onclick="removeInvRow('${safeCode}')">✕</button>
          </td>
        </tr>
      `;
    }).join("");
  }

  document.getElementById("badgeCartInv").textContent = cart.items.length;
  renderInvoiceTotals();
}

function renderInvoiceTotals() {
  const cart = state.invoiceCart;
  const curr = cart.currency || "EGP";
  const sym  = curr === "USD" ? "$" : "EGP";

  let grandTotal   = 0;
  let totalCostEgp = 0;
  let totalQty     = 0;

  cart.items.forEach(it => {
    grandTotal   += roundMoney(it.unitPrice * it.qty);
    totalCostEgp += roundMoney(it.usedCost * it.qty);
    totalQty     += Number(it.qty) || 0;
  });

  grandTotal   = roundMoney(grandTotal);
  totalCostEgp = roundMoney(totalCostEgp);

  document.getElementById("invSumItemsCount").textContent = `${cart.items.length} صنف / ${roundQty(totalQty)} قطعة`;
  document.getElementById("invSumCost").textContent       = `${formatMoney(totalCostEgp)} EGP`;
  document.getElementById("invSumFinal").textContent      = `${formatMoney(grandTotal)} ${sym}`;
}

function saveInvField() {
  state.invoiceCart.customer = (document.getElementById("invCustomerInput").value || "").trim();
  state.invoiceCart.notes    = document.getElementById("invNotes").value || "";
  saveInvoiceDraftToStorage();
}

function saveInvoiceDraftToStorage() {
  try { localStorage.setItem(INV_DRAFT_STORAGE_KEY, JSON.stringify(state.invoiceCart)); } catch (e) {}
}

function loadInvoiceDraftFromStorage() {
  try {
    const raw = localStorage.getItem(INV_DRAFT_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.items)) {
      state.invoiceCart = Object.assign(state.invoiceCart, parsed);
    }
  } catch (e) {}
}

function restoreInvoiceDraftUI() {
  const cart = state.invoiceCart;
  if (!cart.defaultRatio) cart.defaultRatio = state.settings.defaultRatio || 0.75;
  if (!cart.usdRate)      cart.usdRate      = state.settings.defaultUsdRate || 52;
  if (!cart.invoiceType)  cart.invoiceType  = "LOC";

  const custEl  = document.getElementById("invCustomerInput");
  const notesEl = document.getElementById("invNotes");
  const usdEl   = document.getElementById("invUsdRateInput");
  const ratioEl = document.getElementById("invCustomRatioInput");
  const chkWh   = document.getElementById("chkSendWarehouse");
  const chkFin  = document.getElementById("chkSendFinance");

  if (custEl)  custEl.value   = cart.customer || "";
  if (notesEl) notesEl.value  = cart.notes || "";
  if (usdEl)   usdEl.value    = cart.usdRate;
  if (ratioEl) ratioEl.value  = cart.defaultRatio;
  if (chkWh)   chkWh.checked  = Boolean(cart.sendToWarehouse);
  if (chkFin)  chkFin.checked = Boolean(cart.sendToFinance);

  updateSourcePermitBannerUI();
  setInvType(cart.invoiceType);
  highlightRatioButtons(cart.defaultRatio);
  setInvCurrency(cart.currency || "EGP");
  onInvRoutingChange();
}

async function submitInvoice() {
  if (state.isBusy) return;
  hideAlert("invCreateAlert");
  const cart         = state.invoiceCart;
  const customer     = (document.getElementById("invCustomerInput").value || "").trim();
  const isFromPermit = Boolean(cart.sourcePermitId);
  const invTypeCode  = cart.invoiceType || "LOC";
  const invTypeLabel = getInvoiceTypeLabel(invTypeCode);

  if (!customer) {
    showAlert("invCreateAlert", "يرجى إدخال اسم العميل أو الجهة أو اختياره من الاقتراحات.");
    return;
  }
  if (cart.items.length === 0) {
    showAlert("invCreateAlert", "سلة الفاتورة فارغة؛ يرجى إضافة صنف واحد على الأقل.");
    return;
  }

  for (let it of cart.items) {
    if (!it.unitPrice || it.unitPrice <= 0) {
      showAlert("invCreateAlert", `سعر البيع للمنتج (${it.code}) غير محدد؛ يرجى إدخال التكلفة أو سعر البيع يدوياً.`);
      return;
    }
    const live = state.inventoryMap.get(it.code);
    if (!isFromPermit && cart.sendToWarehouse && live && it.qty > live.qty) {
      showAlert("invCreateAlert", `الكمية المطلوبة للمنتج (${it.code}) تتجاوز الرصيد المتاح حالياً (${live.qty}).`);
      return;
    }
  }

  const whTxt = isFromPermit
    ? `مرتبط بإذن التسليم (${cart.sourcePermitId}) — تم التسليم مسبقاً بدون خصم مكرر`
    : (cart.sendToWarehouse ? "إرسال طلب تسليم بانتظار التسليم من المخازن (لن يُخصم الرصيد قبل الاعتماد)" : "بدون توجيه للمخازن");
  const finTxt = cart.sendToFinance ? "إرسال الفاتورة بانتظار تسجيل الإدارة المالية" : "بدون توجيه للإدارة المالية";

  if (!confirm(`تأكيد إصدار واعتماد فاتورة بيع (${invTypeLabel}) لجهة "${customer}" بعملة (${cart.currency})؟\n• ${whTxt}\n• ${finTxt}`)) {
    return;
  }

  const submitBtn = document.getElementById("btnSubmitInvoice");
  if (submitBtn) submitBtn.disabled = true;

  startSteppedLoader("invoice");
  try {
    const res = await apiPost({
      action:          "createInvoice",
      userName:        state.user.name,
      pin:             state.pin,
      invoiceType:     invTypeCode,
      customer:        customer,
      currency:        cart.currency,
      exchangeRate:    cart.currency === "USD" ? Number(cart.usdRate) : 1,
      defaultRatio:    Number(cart.defaultRatio),
      sendToWarehouse: isFromPermit ? true : cart.sendToWarehouse,
      sendToFinance:   cart.sendToFinance,
      sourcePermitId:  cart.sourcePermitId || "",
      notes:           (document.getElementById("invNotes").value || "").trim(),
      items:           cart.items.map(it => ({
        code:        it.code,
        qty:         it.qty,
        usedCost:    it.usedCost,
        ratio:       it.ratio,
        pricingMode: it.pricingMode,
        unitPrice:   it.unitPrice
      }))
    });

    if (!res.ok) {
      if (res.authError) { handleLogout(false); return; }
      showAlert("invCreateAlert", res.error || "تعذر إصدار الفاتورة.");
      return;
    }

    state.invoiceCart.items          = [];
    state.invoiceCart.notes          = "";
    state.invoiceCart.sourcePermitId = "";
    document.getElementById("invNotes").value = "";
    saveInvoiceDraftToStorage();
    updateSourcePermitBannerUI();
    onInvRoutingChange();

    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);

    showToast(res.message);
    if (res.invoice) openInvoicePrintModal(res.invoice);
  } catch (err) {
    showAlert("invCreateAlert", "تعذر الاتصال بالخادم أثناء إصدار الفاتورة، يرجى المحاولة مجدداً.");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
    stopSteppedLoader();
  }
}

function resetInvoicesListFilters() {
  ["invListSearch", "invListType", "invListCurrency", "invListWhStatus", "invListFinStatus", "invListDiv", "invListDateFrom", "invListDateTo"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  renderInvoicesList();
}

function matchesWarehouseFilter(actualStatus, selectedFilter) {
  if (!selectedFilter) return true;
  if (actualStatus === selectedFilter) return true;
  if (selectedFilter === "بانتظار التسليم من المخازن" && actualStatus === "بانتظار الصرف من المخازن") return true;
  if (selectedFilter === "تم التسليم من المخازن"     && actualStatus === "تم الصرف من المخازن")     return true;
  if (selectedFilter === "تم رفض التسليم"            && actualStatus === "تم رفض الصرف")            return true;
  return false;
}

function getFilteredInvoicesList() {
  const q          = (document.getElementById("invListSearch")?.value || "").trim().toLowerCase();
  const typeFilter = document.getElementById("invListType")?.value || "";
  const curr       = document.getElementById("invListCurrency")?.value || "";
  const whStatus   = document.getElementById("invListWhStatus")?.value || "";
  const finStatus  = document.getElementById("invListFinStatus")?.value || "";
  const divFilter  = document.getElementById("invListDiv")?.value || "";
  const dateFrom   = document.getElementById("invListDateFrom")?.value || "";
  const dateTo     = document.getElementById("invListDateTo")?.value || "";

  return (state.invoices || []).filter(inv => {
    if (typeFilter && (inv.invoiceType || "محلي") !== typeFilter) return false;
    if (curr       && inv.currency !== curr)                      return false;
    if (whStatus   && !matchesWarehouseFilter(inv.warehouseStatus, whStatus)) return false;
    if (finStatus  && inv.financeStatus !== finStatus)            return false;
    if (divFilter  && inv.division !== divFilter)                 return false;
    if (dateFrom   && inv.date < dateFrom)                        return false;
    if (dateTo     && inv.date > dateTo)                          return false;
    if (q) {
      const itemsText = (inv.items || []).map(i => `${i.code} ${i.oldCode} ${i.desc}`).join(" ");
      const hay = `${inv.invoiceId} ${inv.linkedOutId} ${inv.customer} ${inv.issuer} ${inv.invoiceType || ""} ${itemsText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderInvoicesList() {
  const p        = state.permissions;
  const filtered = getFilteredInvoicesList();
  const tbody    = document.getElementById("invoicesListBody");
  if (!tbody) return;

  document.getElementById("invListSummaryText").textContent = `إجمالي الفواتير المعروضة: ${filtered.length} فاتورة`;

  if (filtered.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      8,
      "📑",
      "لا توجد فواتير مطابقة لمعايير التصفية الحالية",
      "يمكنك تعديل الفلاتر بالأعلى أو إصدار فاتورة جديدة من تبويب «إصدار فاتورة»."
    );
    return;
  }

  tbody.innerHTML = filtered.map(inv => {
    const safeId     = escapeAttr(inv.invoiceId);
    const safeOutId  = escapeAttr(inv.linkedOutId && inv.linkedOutId !== "-" ? inv.linkedOutId : "");
    const isCanceled = inv.status === "ملغاة";
    const sym        = inv.currency === "USD" ? "$" : "EGP";

    const whRejected    = inv.warehouseStatus === "تم رفض التسليم" || inv.warehouseStatus === "تم رفض الصرف";
    const needsWhRoute  = inv.sendToWarehouse !== "نعم" || whRejected;
    const needsFinRoute = inv.sendToFinance   !== "نعم" || inv.financeStatus === "تم رفض الفاتورة";
    const canRouteLater = p.canRouteInvoices  && !isCanceled && (needsWhRoute || needsFinRoute);
    const canCancel     = p.canCancelInvoices && !isCanceled;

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
        <td>
          <strong>${escapeHtml(inv.customer)}</strong>
          <div class="approver-sub">بواسطة: ${escapeHtml(inv.issuer)}</div>
        </td>
        <td class="money-cell" style="font-weight:800; color:var(--primary-blue);">${formatMoney(inv.finalTotal)} ${sym}</td>
        <td>${renderApprovalBadgeHtml(inv.warehouseStatus, inv.warehouseApprover, inv.warehouseApprovedAt, inv.warehouseNotes)}</td>
        <td>${renderApprovalBadgeHtml(inv.financeStatus, inv.financeApprover, inv.financeApprovedAt, inv.financeNotes)}</td>
        <td style="text-align:center;">
          <div class="actions-wrap">
            <button type="button" class="btn btn-purple btn-xs" onclick="reprintInvoiceById('${safeId}')">🖨️ الفاتورة</button>
            <button type="button" class="btn btn-excel btn-xs" onclick="exportInvoiceByIdExcel('${safeId}')">📊 Excel</button>
            <button type="button" class="btn btn-outline btn-xs" onclick="openAuditTimeline('${safeId}', '${safeOutId}')">🕒 السجل</button>
            ${canRouteLater ? `<button type="button" class="btn btn-outline btn-xs" onclick="openRouteInvoiceModal('${safeId}')">🔀 توجيه</button>` : ""}
            ${canCancel ? `<button type="button" class="btn btn-outline btn-xs" style="color:var(--primary-red); border-color:#fecaca;" onclick="openCancelInvoiceModal('${safeId}')">⛔ إلغاء</button>` : ""}
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function openRouteInvoiceModal(invoiceId) {
  const inv = state.invoices.find(i => i.invoiceId === invoiceId);
  if (!inv) return;

  state.pendingRouteInvoiceId = invoiceId;
  hideAlert("routeInvAlert");

  const whRejected = inv.warehouseStatus === "تم رفض التسليم" || inv.warehouseStatus === "تم رفض الصرف";
  const alreadyWh  = inv.sendToWarehouse === "نعم" && !whRejected;
  const alreadyFin = inv.sendToFinance   === "نعم" && inv.financeStatus !== "تم رفض الفاتورة";
  const sym        = inv.currency === "USD" ? "$" : "EGP";

  document.getElementById("routeInvSummary").innerHTML = `
    <div><strong>رقم الفاتورة:</strong> <span class="serial-ltr">${escapeHtml(inv.invoiceId)}</span> ${renderInvoiceTypeBadge(inv.invoiceTypeCode || inv.invoiceType)} ${renderDivisionBadge(inv.division)}</div>
    <div><strong>العميل / الجهة:</strong> ${escapeHtml(inv.customer)} • <strong>إجمالي سعر البيع النهائي:</strong> <span class="money-cell" style="font-weight:800;">${formatMoney(inv.finalTotal)} ${sym}</span></div>
  `;

  const whRow  = document.getElementById("routeWhRow");
  const finRow = document.getElementById("routeFinRow");
  const chkWh  = document.getElementById("chkRouteWhLater");
  const chkFin = document.getElementById("chkRouteFinLater");

  whRow.style.display  = alreadyWh  ? "none" : "flex";
  finRow.style.display = alreadyFin ? "none" : "flex";
  chkWh.checked        = !alreadyWh;
  chkFin.checked       = !alreadyFin;

  document.getElementById("routeInvoiceModal").style.display = "flex";
}

async function confirmRouteInvoice() {
  if (state.isBusy) return;
  hideAlert("routeInvAlert");
  const sendToWarehouse = document.getElementById("routeWhRow").style.display  !== "none" && document.getElementById("chkRouteWhLater").checked;
  const sendToFinance   = document.getElementById("routeFinRow").style.display !== "none" && document.getElementById("chkRouteFinLater").checked;

  if (!sendToWarehouse && !sendToFinance) {
    showAlert("routeInvAlert", "يرجى اختيار جهة واحدة على الأقل للتوجيه.");
    return;
  }

  startSteppedLoader("route");
  try {
    const res = await apiPost({
      action:          "routeInvoice",
      userName:        state.user.name,
      pin:             state.pin,
      invoiceId:       state.pendingRouteInvoiceId,
      sendToWarehouse: sendToWarehouse,
      sendToFinance:   sendToFinance
    });

    if (!res.ok) {
      if (res.authError) { closeModal("routeInvoiceModal"); handleLogout(false); return; }
      showAlert("routeInvAlert", res.error || "تعذر توجيه الفاتورة.");
      return;
    }

    closeModal("routeInvoiceModal");
    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);
  } catch (err) {
    showAlert("routeInvAlert", "تعذر الاتصال بالخادم أثناء توجيه الفاتورة، يرجى المحاولة مجدداً.");
  } finally {
    stopSteppedLoader();
  }
}

function openCancelInvoiceModal(invoiceId) {
  const inv = state.invoices.find(i => i.invoiceId === invoiceId);
  if (!inv) return;

  state.pendingCancelInvoiceId = invoiceId;
  hideAlert("cancelInvAlert");
  document.getElementById("cancelInvReason").value = "";

  const sym       = inv.currency === "USD" ? "$" : "EGP";
  const delivered = inv.warehouseStatus === "تم التسليم من المخازن" || inv.warehouseStatus === "تم الصرف من المخازن";
  const whNote    = (delivered && inv.linkedOutId && inv.linkedOutId !== "-")
    ? `<div style="margin-top:6px; font-weight:800; color:var(--danger);">⚠️ تم التسليم الفعلي لهذه الفاتورة من المخازن (<span class="serial-ltr">${escapeHtml(inv.linkedOutId)}</span>) — سيقوم النظام تلقائياً بعكس إذن التسليم وإعادة الكميات إلى المخزون.</div>`
    : "";

  document.getElementById("cancelInvSummary").innerHTML = `
    <div><strong>رقم الفاتورة:</strong> <span class="serial-ltr">${escapeHtml(inv.invoiceId)}</span></div>
    <div><strong>العميل / الجهة:</strong> ${escapeHtml(inv.customer)} • <strong>إجمالي سعر البيع النهائي:</strong> <span class="money-cell" style="font-weight:800;">${formatMoney(inv.finalTotal)} ${sym}</span></div>
    ${whNote}
  `;

  document.getElementById("cancelInvoiceModal").style.display = "flex";
  document.getElementById("cancelInvReason").focus();
}

async function confirmCancelInvoice() {
  if (state.isBusy) return;
  hideAlert("cancelInvAlert");
  const reason = (document.getElementById("cancelInvReason").value || "").trim();
  if (!reason) {
    showAlert("cancelInvAlert", "يرجى كتابة سبب إلغاء الفاتورة للتوثيق.");
    return;
  }

  startSteppedLoader("cancel");
  try {
    const res = await apiPost({
      action:    "cancelInvoice",
      userName:  state.user.name,
      pin:       state.pin,
      invoiceId: state.pendingCancelInvoiceId,
      reason:    reason
    });

    if (!res.ok) {
      if (res.authError) { closeModal("cancelInvoiceModal"); handleLogout(false); return; }
      showAlert("cancelInvAlert", res.error || "تعذر إلغاء الفاتورة.");
      return;
    }

    closeModal("cancelInvoiceModal");
    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);
  } catch (err) {
    showAlert("cancelInvAlert", "تعذر الاتصال بالخادم أثناء إلغاء الفاتورة، يرجى المحاولة مجدداً.");
  } finally {
    stopSteppedLoader();
  }
}

function reprintInvoiceById(invoiceId) {
  const target = (invoiceId || "").toString().trim();
  const inv    = (state.invoices || []).find(i => (i.invoiceId || "").trim() === target);
  if (!inv) {
    showToast("تعذر العثور على بيانات الفاتورة المطلوبة؛ يرجى الضغط على «مزامنة فورية».", true);
    return;
  }
  openInvoicePrintModal(inv);
}

function openInvoicePrintModal(inv) {
  if (!inv) return;
  state.currentPrintedInvoice = inv;

  const sym        = inv.currency === "USD" ? "$" : "EGP";
  const isProforma = inv.sendToWarehouse !== "نعم" && inv.sendToFinance !== "نعم";
  const lifecycle  = getInvoiceLifecycle(inv);

  document.getElementById("invPrintTitle").textContent    = isProforma ? "عرض سعر / فاتورة مبدئية" : "فاتورة بيع";
  document.getElementById("invPrintId").textContent       = inv.invoiceId;
  document.getElementById("invPrintDate").textContent     = inv.date;
  document.getElementById("invPrintTime").textContent     = formatTime12h(inv.time);
  document.getElementById("invPrintCustomer").textContent = inv.customer;
  document.getElementById("invPrintType").textContent     = inv.invoiceType || "محلي";
  document.getElementById("invPrintCurrency").textContent = inv.currency === "USD" ? "دولار أمريكي (USD)" : "جنيه مصري (EGP)";
  document.getElementById("invPrintIssuer").textContent   = inv.issuer;

  const stEl = document.getElementById("invPrintStatus");
  stEl.textContent = lifecycle.label;
  stEl.className   = `doc-status-pill ${lifecycle.statusClass}`;

  const whText  = inv.warehouseApprover ? `${inv.warehouseStatus} (${inv.warehouseApprover})` : (inv.warehouseStatus || "غير موجه");
  const finText = inv.financeApprover   ? `${inv.financeStatus} (${inv.financeApprover})`     : (inv.financeStatus   || "غير موجه");
  document.getElementById("invPrintWhBadge").textContent  = whText;
  document.getElementById("invPrintFinBadge").textContent = finText;

  const hasLinkedOut  = Boolean(inv.linkedOutId && inv.linkedOutId !== "-");
  const linkedBadgeEl = document.getElementById("invPrintLinkedOutBadge");
  if (linkedBadgeEl) {
    if (hasLinkedOut) {
      linkedBadgeEl.innerHTML     = `<span>إذن التسليم المرتبط:</span> <span class="serial-ltr">${escapeHtml(inv.linkedOutId)}</span>`;
      linkedBadgeEl.style.display = "inline-flex";
    } else {
      linkedBadgeEl.innerHTML     = "";
      linkedBadgeEl.style.display = "none";
    }
  }
  document.getElementById("btnPrintLinkedOutFromInv").style.display = hasLinkedOut ? "inline-flex" : "none";

  const notesWrap = document.getElementById("invPrintNotesWrap");
  if (inv.notes) {
    document.getElementById("invPrintNotes").textContent = inv.notes;
    notesWrap.style.display = "block";
  } else {
    notesWrap.style.display = "none";
  }

  document.getElementById("invPrintUnitHeader").textContent  = `سعر الوحدة (${sym})`;
  document.getElementById("invPrintTotalHeader").textContent = `الإجمالي (${sym})`;

  let totalQty = 0;
  document.getElementById("invPrintItemsBody").innerHTML = (inv.items || []).map((it, idx) => {
    totalQty += Number(it.qty) || 0;
    return `
      <tr>
        <td class="doc-num">${idx + 1}</td>
        <td class="doc-num" style="color:var(--primary-blue);">${escapeHtml(it.code)}</td>
        <td class="doc-num" style="color:var(--text-muted);">${escapeHtml(it.oldCode || "-")}</td>
        <td class="doc-desc">${escapeHtml(it.desc)}</td>
        <td class="doc-num">${it.qty}</td>
        <td class="doc-num money-cell">${formatMoney(it.unitPrice)}</td>
        <td class="doc-num money-cell" style="color:var(--primary-blue);">${formatMoney(it.lineTotal)}</td>
      </tr>
    `;
  }).join("");

  document.getElementById("invPrintLinesCount").textContent = (inv.items || []).length;
  document.getElementById("invPrintQtyCount").textContent   = roundQty(totalQty);
  document.getElementById("invPrintGrandTotal").textContent = `${formatMoney(inv.finalTotal)} ${sym}`;
  document.getElementById("invPrintTafqeet").textContent    = tafqeetArabic(inv.finalTotal, inv.currency);

  renderSafeQRCode("invPrintQrContainer", `${inv.invoiceId} | ${inv.date} | ${formatMoney(inv.finalTotal)} ${inv.currency}`);
  document.getElementById("invoicePrintModal").style.display = "flex";
}

function printLinkedOutFromCurrentInvoice() {
  const inv = state.currentPrintedInvoice;
  if (!inv || !inv.linkedOutId || inv.linkedOutId === "-") return;

  closeModal("invoicePrintModal");
  openPermitPrintModal({
    permitId:  inv.linkedOutId,
    typeLabel: "إذن تسليم مخزني",
    date:      inv.date,
    time:      inv.time,
    entity:    inv.customer,
    staff:     inv.warehouseApprover || "بانتظار التسليم من المخازن",
    refPermit: inv.invoiceId,
    status:    inv.warehouseStatus || "بانتظار التسليم من المخازن",
    notes:     inv.warehouseNotes || inv.notes || `صادر بناءً على الفاتورة رقم (${inv.invoiceId})`,
    items:     (inv.items || []).map(it => ({
      code: it.code, oldCode: it.oldCode, desc: it.desc, qty: it.qty
    }))
  });
}

function exportCurrentInvoiceExcel() {
  if (!state.currentPrintedInvoice) return;
  exportInvoiceToExcel(state.currentPrintedInvoice);
}

function exportInvoiceByIdExcel(invoiceId) {
  const target = (invoiceId || "").toString().trim();
  const inv    = (state.invoices || []).find(i => (i.invoiceId || "").trim() === target);
  if (inv) exportInvoiceToExcel(inv);
}

function exportInvoiceToExcel(inv) {
  const sym        = inv.currency === "USD" ? "USD" : "EGP";
  const isProforma = inv.sendToWarehouse !== "نعم" && inv.sendToFinance !== "نعم";
  const docTitle   = isProforma ? "عرض سعر / فاتورة مبدئية" : "فاتورة بيع";
  const lifecycle  = getInvoiceLifecycle(inv);
  const totalQty   = roundQty((inv.items || []).reduce((s, it) => s + (Number(it.qty) || 0), 0));

  const whLine  = inv.warehouseApprover ? `${inv.warehouseStatus} (${inv.warehouseApprover})` : (inv.warehouseStatus || "غير موجه");
  const finLine = inv.financeApprover   ? `${inv.financeStatus} (${inv.financeApprover})`     : (inv.financeStatus   || "غير موجه");

  const metaLines = [
    `رقم الفاتورة: ${inv.invoiceId}   |   التصنيف: ${inv.invoiceType || "محلي"}   |   التاريخ: ${inv.date}   |   الوقت: ${formatTime12h(inv.time)}   |   الحالة: ${lifecycle.label}` +
      (inv.linkedOutId && inv.linkedOutId !== "-" ? `   |   إذن التسليم المرتبط: ${inv.linkedOutId}` : ""),
    `العميل / الجهة: ${inv.customer}   |   القسم: ${inv.division || "-"}   |   العملة: ${sym}   |   مُصدر الفاتورة: ${inv.issuer}`,
    `موقف المخازن: ${whLine}   |   موقف الإدارة المالية: ${finLine}`,
    `إجمالي المبلغ كتابةً: ${tafqeetArabic(inv.finalTotal, inv.currency)}`
  ];

  const rows = (inv.items || []).map((it, idx) => ({
    idx:       idx + 1,
    code:      it.code,
    oldCode:   it.oldCode || "-",
    desc:      it.desc,
    qty:       Number(it.qty) || 0,
    unitPrice: Number(it.unitPrice) || 0,
    lineTotal: Number(it.lineTotal) || 0
  }));

  exportExcelRTL({
    fileName:    `MEi_Invoice_${inv.invoiceId}.xlsx`,
    sheetName:   "الفاتورة",
    titleBanner: `${docTitle} — مجموعة المحمدين للتجارة والاستيراد والتصدير (MEi Group)`,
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
      desc:      "",
      qty:       totalQty,
      unitPrice: sym,
      lineTotal: Number(inv.finalTotal) || 0
    }
  });
}

function exportAllInvoicesSummaryExcel() {
  const filtered = getFilteredInvoicesList();
  const today    = getServerTodayStr();
  const cols = [
    { header: "رقم الفاتورة",             key: "invoiceId",         width: 24, align: "center" },
    { header: "التصنيف",                  key: "invoiceType",       width: 12, align: "center" },
    { header: "إذن التسليم المرتبط",      key: "linkedOutId",       width: 24, align: "center" },
    { header: "القسم",                    key: "division",          width: 14, align: "center" },
    { header: "التاريخ",                  key: "date",              width: 14, align: "center" },
    { header: "الوقت",                    key: "time12",            width: 14, align: "center" },
    { header: "العميل / الجهة",           key: "customer",          width: 24, align: "right"  },
    { header: "العملة",                   key: "currency",          width: 10, align: "center" },
    { header: "إجمالي سعر البيع النهائي", key: "finalTotal",        width: 22, align: "center", numFmt: "#,##0.00" },
    { header: "مُصدر الفاتورة",           key: "issuer",            width: 18, align: "center" },
    { header: "موقف المخازن",             key: "warehouseStatus",   width: 24, align: "center" },
    { header: "معتمد المخازن",            key: "warehouseApprover", width: 18, align: "center" },
    { header: "موقف الإدارة المالية",     key: "financeStatus",     width: 26, align: "center" },
    { header: "معتمد الإدارة المالية",    key: "financeApprover",   width: 18, align: "center" },
    { header: "حالة الدورة",              key: "lifecycleLabel",    width: 16, align: "center" }
  ];

  if (state.permissions.canSeeCost) {
    cols.splice(8, 0,
      { header: "إجمالي التكلفة (EGP)", key: "totalCostEgp", width: 18, align: "center", numFmt: "#,##0.00" }
    );
  }

  exportExcelRTL({
    fileName:    `MEi_Invoices_Register_${today}.xlsx`,
    sheetName:   "سجل الفواتير",
    titleBanner: `سجل الفواتير وحالات الاعتماد — مجموعة المحمدين للتجارة والاستيراد والتصدير (${today})`,
    columns:     cols,
    rows:        filtered.map(inv => Object.assign({}, inv, {
      invoiceType:    inv.invoiceType || "محلي",
      time12:         formatTime12h(inv.time),
      lifecycleLabel: getInvoiceLifecycle(inv).label
    }))
  });
}