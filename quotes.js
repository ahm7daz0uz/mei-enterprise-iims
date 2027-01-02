function formatValidityDaysLabel(days) {
  const n = Math.floor(Number(days));
  return (!isNaN(n) && n > 0) ? `${n} يوم` : "بدون";
}

function getSalutationParts(salutation, customer) {
  const isSingle = (salutation || "").toString().trim() === "السيد";
  const prefix   = isSingle ? "السيد" : "السادة";
  const suffix   = isSingle ? "المحترم،،،" : "المحترمين،،،";
  const cust     = (customer || "").toString().trim();
  return {
    salutation: prefix,
    rightText:  cust ? `${prefix}/ ${cust}` : `${prefix}/`,
    leftText:   suffix,
    greeting:   "تحية طيبة وبعد ،،،"
  };
}

function isPrqDirectModeActive() {
  return Boolean(state.permissions && state.permissions.canCreateDirectQuote && state.prqCart.directQuote);
}

function calcPrqAutoUnitPrice(costEgp, ratio, currency, usdRate) {
  if (typeof calcAutoUnitPrice === "function") {
    return calcAutoUnitPrice(costEgp, ratio, currency, usdRate);
  }
  const c = Number(costEgp) || 0;
  const r = Number(ratio) || 0.75;
  if (c <= 0 || r <= 0) return 0;
  const egp = c / r;
  if (currency === "USD") {
    const rate = Number(usdRate) || 52;
    return rate > 0 ? roundMoney(egp / rate) : 0;
  }
  return roundMoney(egp);
}

function ensurePrqItemPricingFields(ci) {
  const live     = state.inventoryMap.get(ci.code);
  const origCost = live ? (Number(live.costEgp) || 0) : (Number(ci.origCost) || 0);
  if (ci.origCost === undefined) ci.origCost = origCost;
  if (ci.usedCost === undefined || isNaN(Number(ci.usedCost))) ci.usedCost = origCost;
  if (!ci.ratio || Number(ci.ratio) <= 0) ci.ratio = Number(state.prqCart.defaultRatio) || 0.75;
  if (!ci.pricingMode) ci.pricingMode = ci.usedCost > 0 ? "auto" : "manual";
  if (ci.pricingMode === "auto") {
    ci.unitPrice = calcPrqAutoUnitPrice(ci.usedCost, ci.ratio, state.prqCart.currency || "EGP", state.prqCart.usdRate || 52);
  } else if (ci.unitPrice === undefined || isNaN(Number(ci.unitPrice))) {
    ci.unitPrice = 0;
  }
}

function onPrqDirectModeChange() {
  const chk = document.getElementById("chkPrqDirectQuote");
  state.prqCart.directQuote = Boolean(state.permissions.canCreateDirectQuote && chk && chk.checked);

  if (state.prqCart.directQuote) {
    (state.prqCart.items || []).forEach(ensurePrqItemPricingFields);
  }

  syncPrqDirectModeUI();
  savePrqDraftToStorage();
  renderPrqCart();
}

function syncPrqDirectModeUI() {
  const isDirect   = isPrqDirectModeActive();
  const curr       = state.prqCart.currency || "EGP";
  const wrap       = document.getElementById("prqDirectPricingWrap");
  const usdWrap    = document.getElementById("prqUsdRateWrap");
  const heading    = document.getElementById("prqFormHeading");
  const submitBtn  = document.getElementById("btnSubmitPrq");
  const simpleSum  = document.getElementById("prqSimpleSummary");
  const directBox  = document.getElementById("prqDirectTotalsBox");
  const selCostBdg = document.getElementById("prqSelCostBadge");
  const selCostWrp = document.getElementById("prqSelCostWrap");

  if (wrap)       wrap.style.display       = isDirect ? "block" : "none";
  if (usdWrap)    usdWrap.style.display    = (isDirect && curr === "USD") ? "block" : "none";
  if (simpleSum)  simpleSum.style.display  = isDirect ? "none" : "flex";
  if (directBox)  directBox.style.display  = isDirect ? "grid" : "none";
  if (selCostBdg) selCostBdg.style.display = isDirect ? "inline-block" : "none";
  if (selCostWrp) selCostWrp.style.display = isDirect ? "block" : "none";

  if (heading) {
    heading.textContent = isDirect ? "🏷️ إصدار عرض أسعار معتمد مباشر" : "🏷️ إنشاء طلب عرض أسعار جديد";
  }
  if (submitBtn) {
    submitBtn.textContent = isDirect ? "✅ إصدار واعتماد عرض الأسعار" : "📤 إرسال طلب عرض الأسعار";
  }

  ["thPrqCartCost", "thPrqCartRatio", "thPrqCartPrice", "thPrqCartTotal"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = isDirect ? "table-cell" : "none";
  });
  const thPrice = document.getElementById("thPrqCartPrice");
  if (thPrice) thPrice.textContent = `سعر البيع (${curr})`;

  highlightPrqRatioButtons(Number(state.prqCart.defaultRatio) || 0.75);
  onPrqAdminRoutingChange();
}

function onPrqAdminRoutingChange() {
  const chkS = document.getElementById("chkPrqSendSales");
  const chkF = document.getElementById("chkPrqSendFinance");
  const ind  = document.getElementById("prqAdminRouteIndicator");
  if (!chkS || !chkF) return;

  state.prqCart.sendToSales   = Boolean(chkS.checked);
  state.prqCart.sendToFinance = Boolean(chkF.checked);

  if (ind) {
    if (state.prqCart.sendToSales && state.prqCart.sendToFinance) {
      ind.style.background = "#ecfdf5";
      ind.style.color      = "#0f766e";
      ind.textContent      = "سيظهر عرض الأسعار ويُرسل إشعار به إلى إدارة المبيعات والإدارة المالية معاً.";
    } else if (state.prqCart.sendToSales) {
      ind.style.background = "#eef2ff";
      ind.style.color      = "#3730a3";
      ind.textContent      = "سيُرسل عرض الأسعار إلى إدارة المبيعات فقط (مخفي عن الإدارة المالية).";
    } else if (state.prqCart.sendToFinance) {
      ind.style.background = "#ecfeff";
      ind.style.color      = "#155e75";
      ind.textContent      = "سيُرسل عرض الأسعار إلى الإدارة المالية فقط (مخفي عن إدارة المبيعات).";
    } else {
      ind.style.background = "#f1f5f9";
      ind.style.color      = "#475569";
      ind.textContent      = "حفظ داخلي لدى مسؤول النظام فقط بدون إرسال للأقسام (يمكن التوجيه لاحقاً من السجل).";
    }
  }
  savePrqDraftToStorage();
}

function onPrqUsdRateChange() {
  const rate = Number(document.getElementById("prqUsdRateInput")?.value);
  state.prqCart.usdRate = (!isNaN(rate) && rate > 0) ? rate : (state.settings.defaultUsdRate || 52);

  if (isPrqDirectModeActive() && state.prqCart.currency === "USD") {
    state.prqCart.items.forEach(it => {
      if (it.pricingMode === "auto") {
        it.unitPrice = calcPrqAutoUnitPrice(it.usedCost, it.ratio, "USD", state.prqCart.usdRate);
      }
    });
    renderPrqCart();
  }
  savePrqDraftToStorage();
}

function setPrqDefaultRatio(val) {
  const r = Number(val);
  if (isNaN(r) || r <= 0) return;
  state.prqCart.defaultRatio = r;
  const inp = document.getElementById("prqCustomRatioInput");
  if (inp) inp.value = r;
  highlightPrqRatioButtons(r);
  applyPrqDefaultRatioToAuto(r);
}

function onPrqCustomRatioInput() {
  const r = Number(document.getElementById("prqCustomRatioInput")?.value);
  if (isNaN(r) || r <= 0) return;
  state.prqCart.defaultRatio = r;
  highlightPrqRatioButtons(r);
  applyPrqDefaultRatioToAuto(r);
}

function highlightPrqRatioButtons(r) {
  document.querySelectorAll("#prqRatioBar .pill-btn").forEach(btn => {
    btn.classList.toggle("ratio-active", Math.abs(Number(btn.dataset.ratio) - r) < 0.0001);
  });
}

function applyPrqDefaultRatioToAuto(r) {
  if (!isPrqDirectModeActive()) return;
  state.prqCart.items.forEach(it => {
    ensurePrqItemPricingFields(it);
    if (it.pricingMode === "auto") {
      it.ratio     = r;
      it.unitPrice = calcPrqAutoUnitPrice(it.usedCost, r, state.prqCart.currency || "EGP", state.prqCart.usdRate || 52);
    }
  });
  savePrqDraftToStorage();
  renderPrqCart();
}

function setPrqSalutation(sal) {
  const clean = sal === "السيد" ? "السيد" : "السادة";
  state.prqCart.salutation = clean;
  document.getElementById("btnPrqSalPlural")?.classList.toggle("active", clean === "السادة");
  document.getElementById("btnPrqSalSingle")?.classList.toggle("active", clean === "السيد");
  savePrqDraftToStorage();
}

function setPrqValidityPreset(days) {
  const n = Math.max(0, Math.min(3650, Math.floor(Number(days) || 0)));
  state.prqCart.validityDays = n;
  const inp = document.getElementById("prqValidityInput");
  if (inp) inp.value = n;
  highlightPrqValidityButtons(n);
  savePrqDraftToStorage();
}

function onPrqValidityInput() {
  const raw = Math.floor(Number(document.getElementById("prqValidityInput")?.value));
  const n   = (!isNaN(raw) && raw > 0) ? Math.min(3650, raw) : 0;
  state.prqCart.validityDays = n;
  highlightPrqValidityButtons(n);
  savePrqDraftToStorage();
}

function highlightPrqValidityButtons(days) {
  document.querySelectorAll("#prqValidityBar .pill-btn").forEach(btn => {
    btn.classList.toggle("active", Number(btn.dataset.days) === Number(days));
  });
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
  const oldCurr = state.prqCart.currency || "EGP";
  const newCurr = curr === "USD" ? "USD" : "EGP";
  const rate    = Number(state.prqCart.usdRate) || Number(state.settings.defaultUsdRate) || 52;
  state.prqCart.currency = newCurr;

  const btnEgp = document.getElementById("btnPrqCurrEGP");
  const btnUsd = document.getElementById("btnPrqCurrUSD");
  if (btnEgp) btnEgp.classList.toggle("active", newCurr === "EGP");
  if (btnUsd) btnUsd.classList.toggle("active", newCurr === "USD");

  if (isPrqDirectModeActive() && oldCurr !== newCurr) {
    state.prqCart.items.forEach(it => {
      ensurePrqItemPricingFields(it);
      if (it.pricingMode === "auto") {
        it.unitPrice = calcPrqAutoUnitPrice(it.usedCost, it.ratio, newCurr, rate);
      } else if (rate > 0 && it.unitPrice > 0) {
        it.unitPrice = (newCurr === "USD")
          ? roundMoney(it.unitPrice / rate)
          : roundMoney(it.unitPrice * rate);
      }
    });
  }

  syncPrqDirectModeUI();
  savePrqDraftToStorage();
  renderPrqCart();
}

function savePrqField() {
  state.prqCart.customer    = (document.getElementById("prqCustomerInput")?.value || "").trim();
  state.prqCart.openingText = document.getElementById("prqOpeningText")?.value || DEFAULT_PRQ_OPENING_TEXT;
  state.prqCart.notes       = document.getElementById("prqNotes")?.value || "";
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
  if (!state.prqCart.usdRate)      state.prqCart.usdRate      = state.settings.defaultUsdRate || 52;
  if (!state.prqCart.defaultRatio) state.prqCart.defaultRatio = state.settings.defaultRatio || 0.75;
  if (!state.prqCart.salutation)   state.prqCart.salutation   = "السادة";
  if (!state.prqCart.openingText)  state.prqCart.openingText  = DEFAULT_PRQ_OPENING_TEXT;

  const custEl  = document.getElementById("prqCustomerInput");
  const openEl  = document.getElementById("prqOpeningText");
  const notesEl = document.getElementById("prqNotes");
  const usdEl   = document.getElementById("prqUsdRateInput");
  const ratioEl = document.getElementById("prqCustomRatioInput");
  const valEl   = document.getElementById("prqValidityInput");
  const chkDir  = document.getElementById("chkPrqDirectQuote");
  const chkS    = document.getElementById("chkPrqSendSales");
  const chkF    = document.getElementById("chkPrqSendFinance");

  if (custEl)  custEl.value   = state.prqCart.customer || "";
  if (openEl)  openEl.value   = state.prqCart.openingText || DEFAULT_PRQ_OPENING_TEXT;
  if (notesEl) notesEl.value  = state.prqCart.notes || "";
  if (usdEl)   usdEl.value    = state.prqCart.usdRate;
  if (ratioEl) ratioEl.value  = state.prqCart.defaultRatio;
  if (valEl)   valEl.value    = Number(state.prqCart.validityDays) || 0;
  if (chkDir)  chkDir.checked = Boolean(state.permissions.canCreateDirectQuote && state.prqCart.directQuote);
  if (chkS)    chkS.checked   = state.prqCart.sendToSales !== false;
  if (chkF)    chkF.checked   = state.prqCart.sendToFinance !== false;

  setPrqSalutation(state.prqCart.salutation);
  highlightPrqValidityButtons(Number(state.prqCart.validityDays) || 0);
  setPrqCurrency(state.prqCart.currency || "EGP");
  syncPrqDirectModeUI();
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

  const isDirect = isPrqDirectModeActive();
  const live     = state.inventoryMap.get(code);
  const costEgp  = live ? (Number(live.costEgp) || 0) : (Number(item.costEgp) || 0);

  state.selectedItem.PRQ = item;
  document.getElementById("prqAcList").style.display   = "none";
  document.getElementById("prqItemSearch").value       = "";
  document.getElementById("prqSelCode").textContent    = `كود المنتج: ${item.code}`;
  document.getElementById("prqSelOldCode").textContent = ` (قديم: ${item.oldCode || "-"})`;
  document.getElementById("prqSelDivBadge").innerHTML  = renderDivisionBadge(item.division);
  document.getElementById("prqSelDesc").textContent    = item.desc;
  document.getElementById("prqSelQty").value           = 1;

  const costBadge = document.getElementById("prqSelCostBadge");
  const costWrap  = document.getElementById("prqSelCostWrap");
  const costInput = document.getElementById("prqSelCostInput");
  if (costBadge) {
    costBadge.style.display = isDirect ? "inline-block" : "none";
    costBadge.textContent   = costEgp > 0 ? `التكلفة: ${formatMoney(costEgp)} EGP` : "غير مسعر (0)";
  }
  if (costWrap)  costWrap.style.display = isDirect ? "block" : "none";
  if (costInput) costInput.value        = (isDirect && costEgp > 0) ? costEgp : "";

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

  const rawCost = isPrqDirectModeActive() ? document.getElementById("prqSelCostInput")?.value : "";
  addBulkItemsToPrqCart([{ code: item.code, qty: roundQty(qty), customCost: rawCost }]);

  state.selectedItem.PRQ = null;
  document.getElementById("prqSelectedBox").style.display = "none";
  document.getElementById("prqItemSearch")?.focus();
}

function addBulkItemsToPrqCart(itemsList) {
  let added     = 0;
  const skipped = [];
  const ratio   = Number(state.prqCart.defaultRatio) || 0.75;
  const curr    = state.prqCart.currency || "EGP";
  const rate    = Number(state.prqCart.usdRate) || 52;

  (itemsList || []).forEach(entry => {
    const rec = state.priceCatalogMap.get(entry.code);
    if (!rec) { skipped.push(entry.code); return; }

    const live     = state.inventoryMap.get(rec.code);
    const origCost = live ? (Number(live.costEgp) || 0) : (Number(rec.costEgp) || 0);
    const usedCost = (entry.customCost !== undefined && entry.customCost !== null && entry.customCost !== "" && !isNaN(Number(entry.customCost)) && Number(entry.customCost) >= 0)
      ? roundMoney(Number(entry.customCost))
      : origCost;

    const existing = state.prqCart.items.find(c => c.code === rec.code);
    if (existing) {
      existing.qty = roundQty(existing.qty + entry.qty);
      if (isPrqDirectModeActive() && usedCost !== existing.usedCost && entry.customCost !== undefined && entry.customCost !== "") {
        existing.usedCost = usedCost;
        if (existing.pricingMode === "auto") {
          existing.unitPrice = calcPrqAutoUnitPrice(usedCost, existing.ratio || ratio, curr, rate);
        }
      }
    } else {
      const unitPrice = calcPrqAutoUnitPrice(usedCost, ratio, curr, rate);
      state.prqCart.items.push({
        code:        rec.code,
        qty:         roundQty(entry.qty),
        origCost:    origCost,
        usedCost:    usedCost,
        ratio:       ratio,
        pricingMode: usedCost > 0 ? "auto" : "manual",
        unitPrice:   unitPrice
      });
    }
    added++;
  });

  savePrqDraftToStorage();
  renderPrqCart();
  return { added, skipped };
}

function updatePrqItemQty(code, rawVal) {
  updatePrqRowField(code, "qty", rawVal);
}

function updatePrqRowField(code, field, rawVal) {
  hideAlert("prqCreateAlert");
  const row = state.prqCart.items.find(c => c.code === code);
  if (!row) return;
  const val = Number(rawVal);

  if (field === "qty") {
    if (isNaN(val) || val <= 0) {
      showAlert("prqCreateAlert", "يجب أن تكون الكمية أكبر من صفر.");
      renderPrqCart();
      return;
    }
    row.qty = roundQty(val);
  } else if (field === "usedCost") {
    if (isNaN(val) || val < 0) { renderPrqCart(); return; }
    ensurePrqItemPricingFields(row);
    row.usedCost    = roundMoney(val);
    row.pricingMode = "auto";
    row.unitPrice   = calcPrqAutoUnitPrice(row.usedCost, row.ratio, state.prqCart.currency || "EGP", state.prqCart.usdRate || 52);
  } else if (field === "ratio") {
    if (isNaN(val) || val <= 0 || val > 2) { renderPrqCart(); return; }
    ensurePrqItemPricingFields(row);
    row.ratio       = val;
    row.pricingMode = "auto";
    row.unitPrice   = calcPrqAutoUnitPrice(row.usedCost, row.ratio, state.prqCart.currency || "EGP", state.prqCart.usdRate || 52);
  } else if (field === "unitPrice") {
    if (isNaN(val) || val <= 0) { renderPrqCart(); return; }
    ensurePrqItemPricingFields(row);
    row.pricingMode = "manual";
    row.unitPrice   = roundMoney(val);
  }

  savePrqDraftToStorage();
  renderPrqCart();
}

function resetPrqRowToAuto(code) {
  const row = state.prqCart.items.find(c => c.code === code);
  if (!row) return;
  ensurePrqItemPricingFields(row);
  row.pricingMode = "auto";
  row.ratio       = Number(state.prqCart.defaultRatio) || 0.75;
  row.unitPrice   = calcPrqAutoUnitPrice(row.usedCost, row.ratio, state.prqCart.currency || "EGP", state.prqCart.usdRate || 52);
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
  if (!confirm("هل ترغب في تفريغ جميع الأصناف من مسودة عرض الأسعار الحالية؟")) return;
  state.prqCart.items = [];
  savePrqDraftToStorage();
  renderPrqCart();
}

function renderPrqCart() {
  const tbody = document.getElementById("prqCartBody");
  if (!tbody) return;

  const isDirect   = isPrqDirectModeActive();
  const curr       = state.prqCart.currency || "EGP";
  const sym        = curr === "USD" ? "$" : "EGP";
  const rate       = Number(state.prqCart.usdRate) || 52;
  const items      = state.prqCart.items || [];
  const colSpan    = isDirect ? 10 : 6;
  let totalQty     = 0;
  let totalCostEgp = 0;
  let grandTotal   = 0;

  if (items.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      colSpan,
      "🏷️",
      "قائمة عرض الأسعار فارغة حالياً",
      "ابحث بالأعلى بالكود الجديد أو القديم أو كلمة من الوصف، أو استخدم زري «إضافة كود» أو «إضافة مجموعة أكواد»."
    );
  } else {
    tbody.innerHTML = items.map(ci => {
      const rec      = state.priceCatalogMap.get(ci.code) || { oldCode: "-", desc: "صنف غير مسجل أو خارج قطاعك", division: "" };
      const safeCode = escapeAttr(ci.code);
      totalQty      += Number(ci.qty) || 0;

      let pricingCols = "";
      if (isDirect) {
        ensurePrqItemPricingFields(ci);
        const lineTotal    = roundMoney(ci.unitPrice * ci.qty);
        const unitPriceEgp = (curr === "USD") ? (ci.unitPrice * rate) : ci.unitPrice;
        const isBelowCost  = ci.usedCost > 0 && ci.unitPrice > 0 && unitPriceEgp < ci.usedCost;
        const needsPrice   = !ci.unitPrice || ci.unitPrice <= 0;

        totalCostEgp += roundMoney(ci.usedCost * ci.qty);
        grandTotal   += lineTotal;

        pricingCols = `
          <td style="text-align:center;">
            <input type="number" class="num-input-inline" value="${ci.usedCost}" min="0" step="any" onchange="updatePrqRowField('${safeCode}', 'usedCost', this.value)">
          </td>
          <td style="text-align:center;">
            <input type="number" class="qty-input-inline" value="${ci.ratio}" min="0.05" max="2" step="0.01" onchange="updatePrqRowField('${safeCode}', 'ratio', this.value)">
          </td>
          <td style="text-align:center;">
            <input type="number" class="num-input-inline" style="${isBelowCost || needsPrice ? "border-color:var(--danger); background:#fef2f2;" : ""}" value="${ci.unitPrice}" min="0.01" step="any" onchange="updatePrqRowField('${safeCode}', 'unitPrice', this.value)">
            ${ci.pricingMode === "manual" ? `<div><span class="manual-tag">يدوي <button type="button" style="border:none; background:none; color:var(--primary-red); cursor:pointer; font-weight:800; padding:0;" title="استعادة التسعير التلقائي" onclick="resetPrqRowToAuto('${safeCode}')">↺</button></span></div>` : ""}
            ${isBelowCost ? `<div class="loss-warn">⚠️ أقل من التكلفة</div>` : ""}
            ${needsPrice ? `<div class="loss-warn">أدخل السعر</div>` : ""}
          </td>
          <td class="money-cell" style="font-weight:800; color:var(--primary-blue);">${formatMoney(lineTotal)}</td>
        `;
      }

      return `
        <tr>
          <td class="code-cell"><span class="serial-ltr">${escapeHtml(ci.code)}</span></td>
          <td class="old-code-cell">${escapeHtml(rec.oldCode || "-")}</td>
          <td style="text-align:center;">${renderDivisionBadge(rec.division)}</td>
          <td class="desc-cell" style="min-width:170px; font-size:12.5px;">${escapeHtml(truncateText(rec.desc, 100))}</td>
          <td style="text-align:center;">
            <input type="number" class="qty-input-inline" value="${ci.qty}" min="1" step="any" onchange="updatePrqRowField('${safeCode}', 'qty', this.value)">
          </td>
          ${pricingCols}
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

  if (isDirect) {
    const sumCount = document.getElementById("prqSumItemsCount");
    const sumCost  = document.getElementById("prqSumCost");
    const sumFinal = document.getElementById("prqSumFinal");
    if (sumCount) sumCount.textContent = `${items.length} صنف / ${roundQty(totalQty)} قطعة`;
    if (sumCost)  sumCost.textContent  = `${formatMoney(roundMoney(totalCostEgp))} EGP`;
    if (sumFinal) sumFinal.textContent = `${formatMoney(roundMoney(grandTotal))} ${sym}`;
  }
}

async function submitPriceRequest() {
  if (state.isBusy) return;
  hideAlert("prqCreateAlert");

  const customer     = (document.getElementById("prqCustomerInput")?.value || "").trim();
  const notes        = (document.getElementById("prqNotes")?.value || "").trim();
  const openingText  = (document.getElementById("prqOpeningText")?.value || "").trim() || DEFAULT_PRQ_OPENING_TEXT;
  const currency     = state.prqCart.currency || "EGP";
  const salutation   = state.prqCart.salutation === "السيد" ? "السيد" : "السادة";
  const rawValDays   = Math.floor(Number(document.getElementById("prqValidityInput")?.value));
  const validityDays = (!isNaN(rawValDays) && rawValDays > 0) ? Math.min(3650, rawValDays) : 0;
  const items        = state.prqCart.items || [];
  const isDirect     = isPrqDirectModeActive();
  const isDev        = state.permissions.department === "DEV";

  if (!customer) {
    showAlert("prqCreateAlert", "يرجى تحديد اسم الجهة أو العميل (حقل إلزامي) قبل المتابعة.");
    document.getElementById("prqCustomerInput")?.focus();
    return;
  }
  if (items.length === 0) {
    showAlert("prqCreateAlert", "قائمة الأصناف فارغة؛ يرجى إضافة صنف واحد على الأقل.");
    return;
  }

  if (isDirect) {
    for (let it of items) {
      ensurePrqItemPricingFields(it);
      if (!it.unitPrice || it.unitPrice <= 0) {
        showAlert("prqCreateAlert", `سعر البيع للمنتج (${it.code}) غير محدد؛ يرجى إدخال التكلفة أو سعر البيع يدوياً.`);
        return;
      }
    }
  }

  const totalPieces = roundQty(items.reduce((s, it) => s + (Number(it.qty) || 0), 0));
  const currLabel   = currency === "USD" ? "دولار أمريكي (USD)" : "جنيه مصري (EGP)";
  const valLabel    = formatValidityDaysLabel(validityDays);
  let routeLine     = "";
  if (isDev) {
    const targets = [];
    if (state.prqCart.sendToSales)   targets.push("إدارة المبيعات");
    if (state.prqCart.sendToFinance) targets.push("الإدارة المالية");
    routeLine = `\n• التوجيه: ${targets.length > 0 ? targets.join(" و") : "بدون إرسال للأقسام (حفظ داخلي)"}`;
  }

  const confirmHead = isDirect ? "تأكيد إصدار واعتماد عرض الأسعار المباشر؟" : "تأكيد إرسال طلب عرض الأسعار؟";
  if (!confirm(`${confirmHead}\n• الجهة / العميل: ${customer}\n• العملة: ${currLabel} | الصلاحية: ${valLabel}\n• عدد الأصناف: ${items.length} صنف (${totalPieces} قطعة)${routeLine}`)) {
    return;
  }

  const submitBtn = document.getElementById("btnSubmitPrq");
  if (submitBtn) submitBtn.disabled = true;

  startSteppedLoader("priceRequest");
  try {
    const reqBody = {
      action:       "createPriceRequest",
      userName:     state.user.name,
      pin:          state.pin,
      customer:     customer,
      currency:     currency,
      notes:        notes,
      directQuote:  isDirect,
      exchangeRate: currency === "USD" ? Number(state.prqCart.usdRate || 52) : 1,
      defaultRatio: Number(state.prqCart.defaultRatio || 0.75),
      validityDays: validityDays,
      salutation:   salutation,
      openingText:  openingText,
      items:        isDirect
        ? items.map(it => ({
            code:        it.code,
            qty:         it.qty,
            usedCost:    it.usedCost,
            ratio:       it.ratio,
            pricingMode: it.pricingMode,
            unitPrice:   it.unitPrice
          }))
        : items.map(it => ({ code: it.code, qty: it.qty }))
    };

    if (isDev) {
      reqBody.sendToSales   = Boolean(state.prqCart.sendToSales);
      reqBody.sendToFinance = Boolean(state.prqCart.sendToFinance);
    }

    const res = await apiPost(reqBody);

    if (!res.ok) {
      if (res.authError) { handleLogout(false); return; }
      showAlert("prqCreateAlert", res.error || "تعذر إرسال طلب عرض الأسعار.");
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

    if (isDirect && res.requestId) {
      openPriceReqPrintModalById(res.requestId);
    }
  } catch (err) {
    showAlert("prqCreateAlert", "تعذر الاتصال بالخادم أثناء تنفيذ الطلب، يرجى المحاولة مجدداً.");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
    stopSteppedLoader();
  }
}

function clonePriceReqToCart(requestId) {
  const target = (requestId || "").toString().trim();
  const prq    = (state.priceRequests || []).find(r => (r.requestId || "").trim() === target);
  if (!prq) return;

  if (state.prqCart.items.length > 0 && !confirm(`توجد أصناف حالياً في مسودة عرض الأسعار؛ هل تريد استبدالها بأصناف الطلب (${prq.requestId})؟`)) {
    return;
  }

  const ratio = Number(prq.defaultRatio) || Number(state.settings.defaultRatio) || 0.75;
  const curr  = prq.currency === "USD" ? "USD" : "EGP";
  const rate  = (curr === "USD" && Number(prq.exchangeRate) > 1)
    ? Number(prq.exchangeRate)
    : (Number(state.settings.defaultUsdRate) || 52);

  state.prqCart.customer     = prq.customer || "";
  state.prqCart.currency     = curr;
  state.prqCart.usdRate      = rate;
  state.prqCart.defaultRatio = ratio;
  state.prqCart.validityDays = Number(prq.validityDays) || 0;
  state.prqCart.salutation   = prq.salutation === "السيد" ? "السيد" : "السادة";
  state.prqCart.openingText  = prq.openingText || DEFAULT_PRQ_OPENING_TEXT;
  state.prqCart.notes        = prq.notes || "";
  state.prqCart.items        = (prq.items || []).map(it => {
    const live     = state.inventoryMap.get(it.code);
    const origCost = live ? (Number(live.costEgp) || 0) : (Number(it.origCost) || 0);
    const usedCost = Number(it.usedCost) || origCost;
    return {
      code:        it.code,
      qty:         Number(it.qty) || 1,
      origCost:    origCost,
      usedCost:    usedCost,
      ratio:       Number(it.itemRatio) || ratio,
      pricingMode: (it.pricingMode === "يدوي" || it.pricingMode === "manual") ? "manual" : (usedCost > 0 ? "auto" : "manual"),
      unitPrice:   Number(it.unitPrice) || calcPrqAutoUnitPrice(usedCost, Number(it.itemRatio) || ratio, curr, rate)
    };
  });

  savePrqDraftToStorage();
  switchTab("price-reqs");
  restorePrqDraftUI();
  window.scrollTo({ top: 0, behavior: "smooth" });
  showToast(`تم تكرار أصناف وبيانات عرض الأسعار (${prq.requestId}) داخل المسودة بنجاح.`);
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

  if (summary) summary.textContent = `إجمالي العروض والطلبات المعروضة: ${list.length}`;

  if (list.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      8,
      "📑",
      "لا توجد طلبات أو عروض أسعار مطابقة لمعايير التصفية الحالية",
      "يمكنك إنشاء طلب أو عرض أسعار جديد بالأعلى ليصل فوراً للجهة المختصة."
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

    const primaryBtn = `<button type="button" class="btn ${isPriced ? "btn-teal" : "btn-outline"} btn-xs" onclick="openPriceReqPrintModalById('${safeId}')">${isPriced ? "👁️ معاينة العرض" : "👁️ التفاصيل"}</button>`;
    const menuItems  = [];
    if (isPriced) {
      menuItems.push({ icon: "💾", label: "حفظ PDF مباشر", onClick: () => savePriceRequestByIdPdf(prq.requestId) });
    }
    if (state.permissions.canCreatePriceRequests) {
      menuItems.push({ icon: "📋", label: "تكرار الطلب", onClick: () => clonePriceReqToCart(prq.requestId) });
    }
    if (state.permissions.canRoutePriceRequests) {
      menuItems.push({ icon: "🔀", label: "توجيه للأقسام", onClick: () => openRoutePriceReqModal(prq.requestId) });
    }
    menuItems.push({ icon: "📊", label: "تصدير Excel", cls: "item-excel", onClick: () => exportPriceRequestByIdExcel(prq.requestId) });
    menuItems.push({ icon: "🕒", label: "سجل التدقيق والعمليات", onClick: () => openAuditTimeline(prq.requestId, "") });

    return `
      <tr>
        <td class="code-cell">
          <a href="javascript:void(0)" class="doc-link serial-ltr" onclick="openPriceReqPrintModalById('${safeId}')" title="انقر لمعاينة عرض الأسعار">
            ${escapeHtml(prq.requestId)}
          </a>
        </td>
        <td style="text-align:center;">${renderDivisionBadge(prq.division)}</td>
        <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(prq.date, prq.time))}</td>
        <td>
          <strong>${escapeHtml(prq.customer)}</strong>
          <div class="approver-sub">مقدم الطلب: ${escapeHtml(prq.requester)} • الصلاحية: ${escapeHtml(formatValidityDaysLabel(prq.validityDays))}</div>
        </td>
        <td style="text-align:center; font-weight:700;">${(prq.items || []).length} صنف / ${totalPieces} قطعة</td>
        <td class="money-cell">${totalCell}</td>
        <td>
          ${renderPriceReqStatusBadge(prq.status, prq.pricedBy, prq.pricedAt, prq.salesNotes)}
          ${state.permissions.canRoutePriceRequests ? renderPrqRoutingBadges(prq) : ""}
        </td>
        <td style="text-align:center;">${renderActionMenuCell(primaryBtn, `prql_${prq.requestId}`, menuItems)}</td>
      </tr>
    `;
  }).join("");
}

function applyPriceReqHeaderPreviewFields(prq) {
  if (!prq) return;
  const salParts = getSalutationParts(prq.salutation, prq.customer);
  const opening  = (prq.openingText || "").trim() || DEFAULT_PRQ_OPENING_TEXT;

  const valEl   = document.getElementById("prqPrintValidity");
  const rightEl = document.getElementById("prqPrintSalRight");
  const leftEl  = document.getElementById("prqPrintSalLeft");
  const openEl  = document.getElementById("prqPrintOpeningText");

  if (valEl)   valEl.textContent   = formatValidityDaysLabel(prq.validityDays);
  if (rightEl) rightEl.textContent = salParts.rightText;
  if (leftEl)  leftEl.textContent  = salParts.leftText;
  if (openEl)  openEl.textContent  = opening;
}

function onPrqQuickEditChange() {
  const prq = state.currentPrintedPriceReq;
  if (!prq) return;

  const salEl  = document.getElementById("prqQuickSalutation");
  const valEl  = document.getElementById("prqQuickValidity");
  const openEl = document.getElementById("prqQuickOpening");

  prq.salutation   = (salEl && salEl.value === "السيد") ? "السيد" : "السادة";
  const rawDays    = Math.floor(Number(valEl ? valEl.value : 0));
  prq.validityDays = (!isNaN(rawDays) && rawDays > 0) ? Math.min(3650, rawDays) : 0;
  prq.openingText  = (openEl && openEl.value.trim()) ? openEl.value.trim() : DEFAULT_PRQ_OPENING_TEXT;

  applyPriceReqHeaderPreviewFields(prq);
}

function openPriceReqPrintModalById(requestId) {
  const target = (requestId || "").toString().trim();
  const prq    = (state.priceRequests || []).find(r => (r.requestId || "").trim() === target);
  if (!prq) {
    showToast("تعذر العثور على عرض الأسعار المطلوب؛ يرجى الضغط على «مزامنة فورية».", true);
    return;
  }
  openPriceReqPrintModal(prq);
}

function openPriceReqPrintModal(prq) {
  if (!prq) return;
  const copy = Object.assign({}, prq, {
    validityDays: Number(prq.validityDays) || 0,
    salutation:   prq.salutation === "السيد" ? "السيد" : "السادة",
    openingText:  (prq.openingText || "").trim() || DEFAULT_PRQ_OPENING_TEXT
  });
  state.currentPrintedPriceReq = copy;

  const docEl = document.getElementById("priceReqDocContent");
  if (docEl) docEl.dataset.landscape = "0";

  const showOld = getDefaultShowOldCode();
  const chkOld  = document.getElementById("chkPrqShowOldCode");
  if (chkOld) chkOld.checked = showOld;
  toggleDocOldCode("priceReqDocContent", showOld);
  updatePdfFolderLabels();

  const qSal  = document.getElementById("prqQuickSalutation");
  const qVal  = document.getElementById("prqQuickValidity");
  const qOpen = document.getElementById("prqQuickOpening");
  if (qSal)  qSal.value  = copy.salutation;
  if (qVal)  qVal.value  = copy.validityDays;
  if (qOpen) qOpen.value = copy.openingText;

  const isPriced = copy.status === "تم التسعير";
  const sym      = copy.currency === "USD" ? "$" : "EGP";

  document.getElementById("prqPrintTitle").textContent    = isPriced ? "عرض أسعار معتمد" : "طلب عرض أسعار";
  document.getElementById("prqPrintId").textContent       = copy.requestId;
  document.getElementById("prqPrintDivision").textContent = copy.division || "مشترك";
  document.getElementById("prqPrintCustomer").textContent = copy.customer;
  document.getElementById("prqPrintCurrency").textContent = copy.currency === "USD" ? "دولار أمريكي (USD)" : "جنيه مصري (EGP)";
  document.getElementById("prqPrintDate").textContent     = copy.date;
  document.getElementById("prqPrintTime").textContent     = formatTime12h(copy.time);

  const stEl    = document.getElementById("prqPrintStatus");
  let statusCls = "status-progress";
  if (isPriced) statusCls = "status-completed";
  else if (copy.status === "تم رفض الطلب") statusCls = "status-rejected";
  stEl.textContent = copy.status;
  stEl.className   = `doc-status-pill ${statusCls}`;

  applyPriceReqHeaderPreviewFields(copy);

  document.getElementById("prqPrintUnitHeader").textContent  = `سعر الوحدة (${sym})`;
  document.getElementById("prqPrintTotalHeader").textContent = `الإجمالي (${sym})`;

  let totalQty   = 0;
  const rowsHtml = (copy.items || []).map((it, idx) => {
    totalQty += Number(it.qty) || 0;
    const unitTxt  = isPriced ? formatMoney(it.unitPrice) : "-";
    const totalTxt = isPriced ? formatMoney(it.lineTotal) : "-";
    return `
      <tr>
        <td class="doc-seq">${idx + 1}</td>
        <td class="doc-num" style="color:var(--primary-blue);">${escapeHtml(it.code)}</td>
        <td class="doc-num col-old-code" style="color:var(--text-muted);">${escapeHtml(it.oldCode || "-")}</td>
        <td class="doc-desc">${escapeHtml(it.desc)}</td>
        <td class="doc-num">${it.qty}</td>
        <td class="doc-num money-cell">${unitTxt}</td>
        <td class="doc-num money-cell" style="color:var(--primary-blue);">${totalTxt}</td>
      </tr>
    `;
  });

  renderSplitTableItems("prqPrintItemsBody", "prqPrintLastItemBody", rowsHtml);

  document.getElementById("prqPrintLinesCount").textContent = (copy.items || []).length;
  document.getElementById("prqPrintQtyCount").textContent   = roundQty(totalQty);
  document.getElementById("prqPrintGrandTotal").textContent = isPriced ? `${formatMoney(copy.grandTotal)} ${sym}` : "بانتظار التسعير";
  document.getElementById("prqPrintTafqeet").textContent    = isPriced
    ? tafqeetArabic(copy.grandTotal, copy.currency)
    : "لم يتم اعتماد الأسعار بعد.";

  renderDocNumberedNotes("prqPrintNotesWrap", "prqPrintNotesList", [copy.notes || "", copy.salesNotes || ""]);
  renderSafeQRCode("prqPrintQrContainer");
  document.getElementById("priceReqPrintModal").style.display = "flex";
}

function buildPriceReqDocExportConfig(prq, showOldCode) {
  const isPriced = prq.status === "تم التسعير";
  const sym      = prq.currency === "USD" ? "USD" : "EGP";
  const symLabel = prq.currency === "USD" ? "$" : "EGP";
  const currText = prq.currency === "USD" ? "دولار أمريكي (USD)" : "جنيه مصري (EGP)";
  const items    = prq.items || [];
  const totalQty = roundQty(items.reduce((s, it) => s + (Number(it.qty) || 0), 0));
  const salParts = getSalutationParts(prq.salutation, prq.customer);
  const opening  = (prq.openingText || "").trim() || DEFAULT_PRQ_OPENING_TEXT;

  const columns = [
    { header: "م",          key: "idx",  width: 7,  pdfWidth: 32, align: "center", bold: true },
    { header: "كود المنتج", key: "code", width: 16, pdfWidth: 64, align: "center", bold: true }
  ];
  if (showOldCode) {
    columns.push({ header: "كود المنتج القديم", key: "oldCode", width: 16, pdfWidth: 68, align: "center" });
  }
  columns.push(
    { header: "الوصف",               key: "desc",      width: showOldCode ? 46 : 62, pdfWidth: "*", align: "right"  },
    { header: "الكمية",              key: "qty",       width: 10, pdfWidth: 40, align: "center", bold: true },
    { header: `سعر الوحدة (${sym})`, key: "unitPrice", width: 16, pdfWidth: 64, align: "center", numFmt: "#,##0.00" },
    { header: `الإجمالي (${sym})`,   key: "lineTotal", width: 18, pdfWidth: 70, align: "center", bold: true, numFmt: "#,##0.00" }
  );

  return {
    fileNameBase:   `MEi_PriceQuote_${prq.requestId}`,
    sheetName:      "عرض الأسعار",
    deptLabel:      "إدارة المبيعات",
    docTitle:       isPriced ? "عرض أسعار معتمد" : "طلب عرض أسعار",
    docId:          prq.requestId,
    rightAccentHex: "#0e7490",
    rightInfoRows: [
      { label: "القسم",          value: prq.division || "مشترك" },
      { label: "الجهة / العميل", value: prq.customer || "-", emphasis: true },
      { label: "العملة",         value: currText }
    ],
    leftInfoRows: [
      { label: "التاريخ",       value: prq.date || "-" },
      { label: "الوقت",         value: formatTime12h(prq.time) || "-" },
      { label: "صلاحية العرض", value: formatValidityDaysLabel(prq.validityDays) },
      { label: "حالة العرض",   value: prq.status || "-" }
    ],
    salutationBlock: {
      rightText:   salParts.rightText,
      leftText:    salParts.leftText,
      greeting:    salParts.greeting,
      openingText: opening
    },
    notesList: [prq.notes || "", prq.salesNotes || ""],
    columns:   columns,
    rows: items.map((it, idx) => ({
      idx:       idx + 1,
      code:      it.code,
      oldCode:   it.oldCode || "-",
      desc:      it.desc,
      qty:       Number(it.qty) || 0,
      unitPrice: isPriced ? (Number(it.unitPrice) || 0) : "-",
      lineTotal: isPriced ? (Number(it.lineTotal) || 0) : "-"
    })),
    tafqeetText:      isPriced ? tafqeetArabic(prq.grandTotal, prq.currency) : "لم يتم اعتماد الأسعار بعد.",
    summaryTotalText: isPriced ? `${formatMoney(prq.grandTotal)} ${symLabel}` : "بانتظار التسعير",
    linesCount:       items.length,
    totalQty:         totalQty,
    signatures:       ["إدارة المبيعات", "الإدارة المالية", "العضو المنتدب التنفيذي"]
  };
}

function saveCurrentPriceRequestPdf() {
  const prq = state.currentPrintedPriceReq;
  if (!prq) {
    showToast("لا يوجد عرض أسعار مفتوح للحفظ حالياً.", true);
    return;
  }
  const chk     = document.getElementById("chkPrqShowOldCode");
  const showOld = chk ? Boolean(chk.checked) : getDefaultShowOldCode();
  const cfg     = buildPriceReqDocExportConfig(prq, showOld);
  generateOfficialDocPdf(Object.assign({}, cfg, { fileName: `${cfg.fileNameBase}.pdf` }));
}

function savePriceRequestByIdPdf(requestId) {
  const target = (requestId || "").toString().trim();
  const prq    = (state.priceRequests || []).find(r => (r.requestId || "").trim() === target);
  if (!prq) {
    showToast("تعذر العثور على عرض الأسعار المطلوب.", true);
    return;
  }
  const cfg = buildPriceReqDocExportConfig(prq, getDefaultShowOldCode());
  generateOfficialDocPdf(Object.assign({}, cfg, { fileName: `${cfg.fileNameBase}.pdf` }));
}

function exportCurrentPriceRequestExcel() {
  if (!state.currentPrintedPriceReq) return;
  const chk     = document.getElementById("chkPrqShowOldCode");
  const showOld = chk ? Boolean(chk.checked) : getDefaultShowOldCode();
  exportPriceRequestToExcel(state.currentPrintedPriceReq, showOld);
}

function exportPriceRequestByIdExcel(requestId) {
  const target = (requestId || "").toString().trim();
  const prq    = (state.priceRequests || []).find(r => (r.requestId || "").trim() === target);
  if (prq) exportPriceRequestToExcel(prq, getDefaultShowOldCode());
}

function exportPriceRequestToExcel(prq, showOldCode) {
  const useOld = (showOldCode === undefined) ? getDefaultShowOldCode() : Boolean(showOldCode);
  const cfg    = buildPriceReqDocExportConfig(prq, useOld);
  exportOfficialDocExcel(Object.assign({}, cfg, { fileName: `${cfg.fileNameBase}.xlsx` }));
}