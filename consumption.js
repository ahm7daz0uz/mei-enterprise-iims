const _conSuggestionsCache   = { entry: new Map(), send: new Map() };
const CON_ENTRY_DRAFT_PREFIX = "MEI_IMS_CON_ENTRY_DRAFT_V732_";

function normalizeConFiberName(name) {
  if (typeof normalizeFiberLabelClient === "function") {
    return normalizeFiberLabelClient(name);
  }
  return (name || "").toString().trim();
}

function getDefaultFibersSafe(itemObj) {
  if (typeof detectDefaultFibersForProduct === "function") {
    return detectDefaultFibersForProduct(itemObj);
  }
  return [];
}

function getSuggestionsSafe(itemObj, sessionItems) {
  if (typeof findConsumptionSuggestionsForItem === "function") {
    const res = findConsumptionSuggestionsForItem(itemObj, sessionItems);
    if (res && Array.isArray(res.items)) return res;
  }
  return {
    items:          [],
    hasExact:       false,
    hasConflict:    false,
    autoApplicable: false,
    autoSuggestion: null
  };
}

function hasSavedConsumptionForCode(code) {
  if (!code || !state.consumptionsByCode || !state.consumptionsByCode[code]) return false;
  const rec    = state.consumptionsByCode[code];
  const hasFab = Array.isArray(rec.fabrics) && rec.fabrics.some(f => f && (f.name || "").trim() && Number(f.qty) > 0);
  const hasFib = Array.isArray(rec.fibers)  && rec.fibers.some(f => f && (f.name || "").trim() && Number(f.qty) > 0);
  return hasFab || hasFib;
}

function renderConSearchStatusPill(code) {
  return hasSavedConsumptionForCode(code)
    ? `<span class="con-status-pill has-con">✅ له استهلاك</span>`
    : `<span class="con-status-pill no-con">⏳ بدون استهلاك</span>`;
}

function getConEntryDraftKey(requestId) {
  return CON_ENTRY_DRAFT_PREFIX + (requestId || "");
}

function setConEntryDraftBadgeVisible(visible) {
  const badge = document.getElementById("conEntryDraftBadge");
  if (badge) badge.style.display = visible ? "inline-flex" : "none";
}

function saveConEntryLocalDraft() {
  const ctx = state.activeConEntry;
  if (!ctx || !ctx.isEditable || !ctx.requestId) return;
  try {
    const payload = {
      savedAt:      Date.now(),
      officerNotes: ctx.officerNotes || "",
      items:        (ctx.items || []).map(it => ({
        code:        it.code,
        officerNote: it.officerNote || "",
        fabrics:     Array.isArray(it.fabrics) ? it.fabrics : [],
        fibers:      Array.isArray(it.fibers)  ? it.fibers  : []
      }))
    };
    localStorage.setItem(getConEntryDraftKey(ctx.requestId), JSON.stringify(payload));
    state.hasUnsavedConEntry = true;
    setConEntryDraftBadgeVisible(true);
  } catch (e) {}
}

function loadConEntryLocalDraft(requestId) {
  if (!requestId) return null;
  try {
    const raw = localStorage.getItem(getConEntryDraftKey(requestId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.items)) return parsed;
  } catch (e) {}
  return null;
}

function clearConEntryLocalDraft(requestId) {
  if (requestId) {
    try { localStorage.removeItem(getConEntryDraftKey(requestId)); } catch (e) {}
  }
  state.hasUnsavedConEntry = false;
  setConEntryDraftBadgeVisible(false);
}

function closeConEntryModal() {
  const ctx = state.activeConEntry;
  if (state.hasUnsavedConEntry && ctx && ctx.isEditable) {
    const ok = confirm("لديك تعديلات محلية لم تُحفظ على الخادم بعد (مسودتك محفوظة تلقائياً على هذا الجهاز ويمكنك استكمالها لاحقاً).\nهل تريد إغلاق النافذة الآن؟");
    if (!ok) return;
  }
  state.hasUnsavedConEntry = false;
  closeModal("conEntryModal");
}

function onConEntrySearchInput() {
  if (typeof debounceUi === "function") {
    debounceUi("conEntrySearch", renderConEntryCards, 160);
  } else {
    renderConEntryCards();
  }
}

function onConEntryOfficerNotesInput() {
  const ctx = state.activeConEntry;
  if (!ctx || !ctx.isEditable) return;
  ctx.officerNotes = document.getElementById("conEntryOfficerNotes")?.value || "";
  saveConEntryLocalDraft();
}

function saveConDraftField() {
  state.conCart.notes = document.getElementById("conNotes")?.value || "";
  saveConDraftToStorage();
}

function saveConDraftToStorage() {
  try { localStorage.setItem(CON_DRAFT_STORAGE_KEY, JSON.stringify(state.conCart)); } catch (e) {}
}

function loadConDraftFromStorage() {
  try {
    const raw = localStorage.getItem(CON_DRAFT_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.items)) {
      state.conCart = Object.assign(state.conCart, parsed);
    }
  } catch (e) {}
}

function restoreConDraftUI() {
  const notesEl = document.getElementById("conNotes");
  if (notesEl) notesEl.value = state.conCart.notes || "";
  renderConCart();
}

function getNefertityInventoryItems() {
  return (state.inventory || []).filter(it => it.division === "Nefertity");
}

function quickAddToCon(code) {
  const item = state.inventoryMap.get(code);
  if (!item || item.division !== "Nefertity") {
    showToast("طلبات الاستهلاك مخصصة لمنتجات المفروشات (Nefertity) فقط.", true);
    return;
  }
  switchTab("consumption");
  selectConItem(code);
  document.getElementById("conSelNote")?.focus();
}

function searchConItems() {
  const rawQ   = (document.getElementById("conItemSearch")?.value || "").trim().toLowerCase();
  const listEl = document.getElementById("conAcList");
  if (!listEl) return;
  if (!rawQ) { listEl.style.display = "none"; return; }

  const tokens  = rawQ.split(/\s+/).filter(Boolean);
  const list    = getNefertityInventoryItems();
  const matches = [];

  for (let i = 0; i < list.length; i++) {
    const it  = list[i];
    const hay = it._searchHay || `${it.code} ${it.oldCode} ${it.desc}`.toLowerCase();
    if (tokens.every(t => hay.includes(t))) {
      matches.push(it);
      if (matches.length >= 25) break;
    }
  }

  if (matches.length === 0) {
    listEl.innerHTML = `<div style="padding:12px; text-align:center; color:var(--text-muted); font-size:13px;">لا توجد منتجات مفروشات (Nefertity) مطابقة</div>`;
  } else {
    listEl.innerHTML = matches.map(it => {
      const safeCode = escapeAttr(it.code);
      return `
        <div class="ac-item" onclick="selectConItem('${safeCode}')">
          <div style="flex:1;">
            <div>
              <strong style="color:var(--primary-blue);">${escapeHtml(it.code)}</strong>
              <span class="ac-meta"> | كود قديم: ${escapeHtml(it.oldCode || "-")}</span>
            </div>
            <div class="ac-desc">${escapeHtml(truncateText(it.desc, 100))}</div>
          </div>
          <div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px; flex-shrink:0;">
            ${renderConSearchStatusPill(it.code)}
            <span class="qty-badge ${it.qty > 0 ? "qty-ok" : "qty-zero"}">الرصيد: ${it.qty}</span>
          </div>
        </div>
      `;
    }).join("");
  }
  listEl.style.display = "block";
}

function handleConSearchKey(e) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const q = (document.getElementById("conItemSearch")?.value || "").trim();
  if (!q) return;

  const list  = getNefertityInventoryItems();
  const exact = list.find(it => it.code === q);
  if (exact) {
    selectConItem(exact.code);
    document.getElementById("conSelNote")?.focus();
    return;
  }

  const oldMatches = list.filter(it => (it.oldCode || "").toLowerCase() === q.toLowerCase());
  if (oldMatches.length === 1) {
    selectConItem(oldMatches[0].code);
    document.getElementById("conSelNote")?.focus();
  }
}

function selectConItem(code) {
  const item = state.inventoryMap.get(code);
  if (!item || item.division !== "Nefertity") return;

  state.selectedItem.CON = item;
  document.getElementById("conAcList").style.display      = "none";
  document.getElementById("conItemSearch").value          = "";
  document.getElementById("conSelCode").textContent       = `كود المنتج: ${item.code}`;
  document.getElementById("conSelOldCode").textContent    = ` (قديم: ${item.oldCode || "-"})`;
  document.getElementById("conSelAvail").textContent      = `الرصيد: ${item.qty}`;
  document.getElementById("conSelAvail").className        = `qty-badge ${item.qty > 0 ? "qty-ok" : "qty-zero"}`;
  document.getElementById("conSelDesc").textContent       = item.desc;
  document.getElementById("conSelNote").value             = "";
  document.getElementById("conSelectedBox").style.display = "block";
}

function addItemToConCart() {
  hideAlert("conCreateAlert");
  const item = state.selectedItem.CON;
  if (!item) return;

  const note = (document.getElementById("conSelNote")?.value || "").trim();
  addBulkItemsToConCart([{ code: item.code, requesterNote: note }]);

  state.selectedItem.CON = null;
  document.getElementById("conSelectedBox").style.display = "none";
  document.getElementById("conItemSearch")?.focus();
}

function addBulkItemsToConCart(itemsList) {
  let added     = 0;
  const skipped = [];

  (itemsList || []).forEach(entry => {
    const rec = state.inventoryMap.get(entry.code);
    if (!rec || rec.division !== "Nefertity") {
      skipped.push(entry.code);
      return;
    }
    const note     = (entry.requesterNote || entry.note || "").trim();
    const existing = state.conCart.items.find(c => c.code === rec.code);
    if (existing) {
      if (note) existing.requesterNote = existing.requesterNote ? `${existing.requesterNote} | ${note}` : note;
    } else {
      state.conCart.items.push({ code: rec.code, requesterNote: note });
      added++;
    }
  });

  saveConDraftToStorage();
  renderConCart();
  return { added, skipped };
}

function updateConCartNote(code, val) {
  const row = state.conCart.items.find(c => c.code === code);
  if (!row) return;
  row.requesterNote = (val || "").trim();
  saveConDraftToStorage();
}

function removeConCartItem(code) {
  state.conCart.items = state.conCart.items.filter(c => c.code !== code);
  saveConDraftToStorage();
  renderConCart();
}

function clearConCart() {
  if (state.conCart.items.length === 0) return;
  if (!confirm("هل ترغب في تفريغ جميع المنتجات من مسودة طلب الاستهلاك الحالية؟")) return;
  state.conCart.items = [];
  saveConDraftToStorage();
  renderConCart();
}

function renderConCart() {
  const tbody = document.getElementById("conCartBody");
  if (!tbody) return;

  const items = state.conCart.items || [];
  if (items.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      5,
      "🧵",
      "قائمة طلب الاستهلاك فارغة حالياً",
      "ابحث عن منتج مفروشات بالأعلى أو اضغط «⚡ إرسال كل غير المسعّر دفعة واحدة»."
    );
  } else {
    tbody.innerHTML = items.map(ci => {
      const rec      = state.inventoryMap.get(ci.code) || { oldCode: "-", desc: "منتج غير مسجل" };
      const safeCode = escapeAttr(ci.code);
      return `
        <tr>
          <td class="code-cell"><span class="serial-ltr">${escapeHtml(ci.code)}</span></td>
          <td class="old-code-cell">${escapeHtml(rec.oldCode || "-")}</td>
          <td class="desc-cell" style="min-width:190px; font-size:12.5px;">${escapeHtml(truncateText(rec.desc, 110))}</td>
          <td>
            <input type="text" class="note-input-inline" value="${escapeAttr(ci.requesterNote || "")}" placeholder="ملاحظة على المنتج..." onchange="updateConCartNote('${safeCode}', this.value)">
          </td>
          <td style="text-align:center;">
            <button type="button" class="btn btn-outline btn-xs" style="color:var(--danger);" onclick="removeConCartItem('${safeCode}')">✕</button>
          </td>
        </tr>
      `;
    }).join("");
  }

  const linesEl = document.getElementById("conTotalLines");
  const badgeEl = document.getElementById("badgeCartCon");
  if (linesEl) linesEl.textContent = items.length;
  if (badgeEl) badgeEl.textContent = items.length;
}

async function submitConsumptionRequest() {
  if (state.isBusy) return;
  hideAlert("conCreateAlert");

  const notes = (document.getElementById("conNotes")?.value || "").trim();
  const items = state.conCart.items || [];

  if (items.length === 0) {
    showAlert("conCreateAlert", "قائمة المنتجات فارغة؛ يرجى إضافة منتج مفروشات واحد على الأقل.");
    return;
  }

  if (!confirm(`تأكيد إرسال طلب استهلاكات المفروشات لعدد (${items.length}) منتج إلى مسؤول الاستهلاكات؟`)) {
    return;
  }

  const btn = document.getElementById("btnSubmitConReq");
  if (btn) btn.disabled = true;

  startSteppedLoader("consumptionRequest");
  try {
    const res = await apiPost({
      action:   "createConsumptionRequest",
      userName: state.user.name,
      pin:      state.pin,
      notes:    notes,
      items:    items.map(it => ({ code: it.code, requesterNote: it.requesterNote || "" }))
    });

    if (!res.ok) {
      if (res.authError) { handleLogout(false); return; }
      showAlert("conCreateAlert", res.error || "تعذر إرسال طلب الاستهلاك.");
      return;
    }

    state.conCart.items = [];
    state.conCart.notes = "";
    const notesEl = document.getElementById("conNotes");
    if (notesEl) notesEl.value = "";
    saveConDraftToStorage();

    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);
  } catch (err) {
    showAlert("conCreateAlert", "تعذر الاتصال بالخادم أثناء إرسال طلب الاستهلاك.");
  } finally {
    if (btn) btn.disabled = false;
    stopSteppedLoader();
  }
}

function openBulkUnpricedConModal() {
  if (!state.permissions.canCreateConsumptionRequests) return;
  hideAlert("unpricedConAlert");

  const inStockRadio = document.querySelector('input[name="unpricedConScope"][value="inStock"]');
  const chkExcl      = document.getElementById("chkUnpricedExcludeExisting");
  const notesEl      = document.getElementById("unpricedNotesInput");
  if (inStockRadio) inStockRadio.checked = true;
  if (chkExcl)      chkExcl.checked      = true;
  if (notesEl)      notesEl.value        = "";

  refreshBulkUnpricedConPreview();
  document.getElementById("bulkUnpricedConModal").style.display = "flex";
}

function refreshBulkUnpricedConPreview() {
  hideAlert("unpricedConAlert");
  const scopeRadio      = document.querySelector('input[name="unpricedConScope"]:checked');
  const scope           = scopeRadio ? scopeRadio.value : "inStock";
  const excludeExisting = Boolean(document.getElementById("chkUnpricedExcludeExisting")?.checked);

  const existingCodes = new Set();
  (state.consumptionRequests || []).forEach(con => {
    (con.items || []).forEach(it => {
      if (it.code) existingCodes.add(it.code);
    });
  });

  const unpricedAll = getNefertityInventoryItems().filter(it => {
    if (it.hasPrice || (Number(it.costEgp) || 0) > 0) return false;
    if (scope === "inStock" && (Number(it.qty) || 0) <= 0) return false;
    return true;
  });

  const readyItems  = [];
  let excludedCount = 0;

  unpricedAll.forEach(it => {
    if (excludeExisting && existingCodes.has(it.code)) {
      excludedCount++;
      return;
    }
    readyItems.push(it);
  });

  state.bulkUnpricedReadyItems = readyItems;

  document.getElementById("unpricedStatTotal").textContent    = unpricedAll.length.toLocaleString("en-US");
  document.getElementById("unpricedStatExcluded").textContent = excludedCount.toLocaleString("en-US");
  document.getElementById("unpricedStatReady").textContent    = readyItems.length.toLocaleString("en-US");

  const tbody   = document.getElementById("unpricedPreviewBody");
  const btnLoad = document.getElementById("btnLoadUnpricedToCart");
  const btnSend = document.getElementById("btnSendUnpricedDirect");
  if (btnLoad) btnLoad.disabled = readyItems.length === 0;
  if (btnSend) btnSend.disabled = readyItems.length === 0;

  if (!tbody) return;
  if (readyItems.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      4,
      "✅",
      "لا توجد أصناف غير مسعّرة متبقية للإرسال ضمن النطاق المحدد",
      excludedCount > 0 ? "جميع الأصناف غير المسعّرة موجودة بالفعل في طلبات استهلاك سابقة." : ""
    );
    return;
  }

  const maxShow = 150;
  const slice   = readyItems.slice(0, maxShow);
  let html      = slice.map(it => `
    <tr>
      <td class="code-cell"><span class="serial-ltr">${escapeHtml(it.code)}</span></td>
      <td class="old-code-cell">${escapeHtml(it.oldCode || "-")}</td>
      <td class="desc-cell" style="font-size:12px;">${escapeHtml(truncateText(it.desc, 95))}</td>
      <td style="text-align:center;"><span class="qty-badge ${it.qty > 0 ? "qty-ok" : "qty-zero"}">${it.qty}</span></td>
    </tr>
  `).join("");

  if (readyItems.length > maxShow) {
    html += `
      <tr>
        <td colspan="4" style="text-align:center; font-size:12px; font-weight:700; color:var(--primary-blue); background:#eff6ff;">
          ... ويوجد (${readyItems.length - maxShow}) صنف إضافي سيتم شمولهم جميعاً عند التحميل أو الإرسال
        </td>
      </tr>
    `;
  }
  tbody.innerHTML = html;
}

function loadBulkUnpricedToConCart() {
  const ready = state.bulkUnpricedReadyItems || [];
  if (ready.length === 0) return;

  const extraNotes = (document.getElementById("unpricedNotesInput")?.value || "").trim();
  const res        = addBulkItemsToConCart(ready.map(it => ({ code: it.code, requesterNote: "" })));

  if (extraNotes) {
    state.conCart.notes = state.conCart.notes ? `${state.conCart.notes}\n${extraNotes}` : extraNotes;
    const notesEl = document.getElementById("conNotes");
    if (notesEl) notesEl.value = state.conCart.notes;
    saveConDraftToStorage();
  }

  closeModal("bulkUnpricedConModal");
  switchTab("consumption");
  showToast(`تم تحميل (${res.added}) صنف غير مسعّر إلى سلة طلب الاستهلاك للمراجعة.`);
}

async function sendBulkUnpricedDirectly() {
  if (state.isBusy) return;
  hideAlert("unpricedConAlert");

  const ready = state.bulkUnpricedReadyItems || [];
  if (ready.length === 0) return;

  const notes = (document.getElementById("unpricedNotesInput")?.value || "").trim()
    || "دفعة منتجات المفروشات غير المسعّرة لتحديد استهلاكات القماش والفايبر";

  if (!confirm(`تأكيد إرسال طلب استهلاكات مباشر لعدد (${ready.length}) منتج غير مسعّر إلى مسؤول استهلاكات المفروشات؟`)) {
    return;
  }

  const btn = document.getElementById("btnSendUnpricedDirect");
  if (btn) btn.disabled = true;

  startSteppedLoader("consumptionRequest");
  try {
    const res = await apiPost({
      action:   "createConsumptionRequest",
      userName: state.user.name,
      pin:      state.pin,
      notes:    notes,
      items:    ready.map(it => ({ code: it.code, requesterNote: "" }))
    });

    if (!res.ok) {
      if (res.authError) { closeModal("bulkUnpricedConModal"); handleLogout(false); return; }
      showAlert("unpricedConAlert", res.error || "تعذر إرسال طلب الاستهلاك.");
      return;
    }

    closeModal("bulkUnpricedConModal");
    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);
  } catch (err) {
    showAlert("unpricedConAlert", "تعذر الاتصال بالخادم أثناء إرسال طلب الاستهلاك.");
  } finally {
    if (btn) btn.disabled = false;
    stopSteppedLoader();
  }
}

function isConItemFilled(it) {
  if (!it) return false;
  const hasFab = Array.isArray(it.fabrics) && it.fabrics.some(f => f && (f.name || "").trim() && Number(f.qty) > 0);
  const hasFib = Array.isArray(it.fibers)  && it.fibers.some(f => f && (f.name || "").trim() && Number(f.qty) > 0);
  const hasN   = Boolean((it.officerNote || "").trim());
  return hasFab || hasFib || hasN;
}

function countConFilledItems(con) {
  const items = (con && con.items) ? con.items : [];
  let filled  = 0;
  items.forEach(it => { if (isConItemFilled(it)) filled++; });
  return { filled: filled, total: items.length };
}

function renderConAdminList() {
  const tbody   = document.getElementById("conAdminListBody");
  const summary = document.getElementById("conAdminSummaryText");
  if (!tbody) return;

  const list = state.consumptionRequests || [];
  if (summary) summary.textContent = `إجمالي طلبات الاستهلاك: ${list.length}`;

  if (list.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      6,
      "🧵",
      "لم يتم إرسال أي طلبات استهلاك بعد",
      "أضف منتجات مفروشات بالأعلى أو استخدم زر «⚡ إرسال كل غير المسعّر دفعة واحدة»."
    );
    return;
  }

  tbody.innerHTML = list.map(con => {
    const safeId = escapeAttr(con.requestId);
    const prog   = countConFilledItems(con);
    const isDone = con.status === "تم تحديد الاستهلاك";

    const primaryBtn = isDone
      ? `<button type="button" class="btn btn-con btn-xs" onclick="openConReportPrintModalById('${safeId}')">🖨️ تقرير الاستهلاك</button>`
      : `<button type="button" class="btn btn-primary btn-xs" onclick="openConEntryModal('${safeId}')">✏️ تعبئة / متابعة</button>`;

    const menuItems = [];
    if (isDone) {
      menuItems.push({ icon: "💾", label: "حفظ PDF مباشر", onClick: () => saveConReportByIdPdf(con.requestId) });
      menuItems.push({ icon: "📊", label: "تصدير التقرير Excel", cls: "item-excel", onClick: () => exportConReportByIdExcel(con.requestId) });
      menuItems.push({ icon: "✏️", label: "تعديل بيانات الاستهلاك", onClick: () => openConEntryModal(con.requestId) });
    } else {
      menuItems.push({ icon: "👁️", label: "معاينة التقرير المبدئي", onClick: () => openConReportPrintModalById(con.requestId) });
    }
    menuItems.push({ icon: "🕒", label: "سجل التدقيق والعمليات", onClick: () => openAuditTimeline(con.requestId, "") });

    return `
      <tr>
        <td class="code-cell">
          <div class="code-copy-wrap">
            <a href="javascript:void(0)" class="doc-link serial-ltr" onclick="${isDone ? `openConReportPrintModalById('${safeId}')` : `openConEntryModal('${safeId}')`}">
              ${escapeHtml(con.requestId)}
            </a>
            <button type="button" class="copy-mini-btn" title="نسخ رقم الطلب" onclick="copyTextToClipboard('${safeId}', 'رقم الطلب'); event.stopPropagation();">📋</button>
          </div>
        </td>
        <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(con.date, con.time))}</td>
        <td>
          <strong>${escapeHtml(con.requester)}</strong>
          ${con.requesterNotes ? `<div class="approver-sub">${escapeHtml(truncateText(con.requesterNotes, 55))}</div>` : ""}
        </td>
        <td style="text-align:center; font-weight:700;">
          ${prog.total} منتج
          <div class="approver-sub">مستكمل: ${prog.filled} / ${prog.total}</div>
        </td>
        <td style="text-align:center;">${renderConsumptionStatusBadge(con.status, con.officerName, con.completedAt)}</td>
        <td style="text-align:center;">${renderActionMenuCell(primaryBtn, `conadm_${con.requestId}`, menuItems)}</td>
      </tr>
    `;
  }).join("");
}

function renderConIncoming() {
  const tbody   = document.getElementById("conIncBody");
  const summary = document.getElementById("conIncSummaryText");
  if (!tbody) return;

  const q    = (document.getElementById("conIncSearch")?.value || "").trim().toLowerCase();
  const list = (state.consumptionRequests || []).filter(con => {
    if (con.status === "تم تحديد الاستهلاك") return false;
    if (q) {
      const itemsTxt = (con.items || []).map(i => `${i.code} ${i.oldCode} ${i.desc}`).join(" ");
      const hay = `${con.requestId} ${con.requester} ${con.requesterNotes || ""} ${itemsTxt}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (summary) summary.textContent = `إجمالي الطلبات المعلّقة / قيد العمل: ${list.length}`;

  if (list.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      6,
      "🧵",
      "لا توجد طلبات استهلاك واردة بانتظار التحديد حالياً",
      "سيصلك إشعار صوتي فوري بمجرد إرسال طلب استهلاكات جديد من قسم التطوير."
    );
    return;
  }

  tbody.innerHTML = list.map(con => {
    const safeId = escapeAttr(con.requestId);
    const prog   = countConFilledItems(con);

    const primaryBtn = `<button type="button" class="btn btn-con btn-xs" onclick="openConEntryModal('${safeId}')">${con.status === "جاري العمل" ? "▶️ متابعة التعبئة" : "🧵 تحديد الاستهلاك"}</button>`;
    const menuItems  = [
      { icon: "👁️", label: "معاينة مبدئية للتقرير", onClick: () => openConReportPrintModalById(con.requestId) },
      { icon: "🕒", label: "سجل التدقيق والعمليات", onClick: () => openAuditTimeline(con.requestId, "") }
    ];

    return `
      <tr>
        <td class="code-cell">
          <div class="code-copy-wrap">
            <a href="javascript:void(0)" class="doc-link serial-ltr" onclick="openConEntryModal('${safeId}')">${escapeHtml(con.requestId)}</a>
            <button type="button" class="copy-mini-btn" title="نسخ رقم الطلب" onclick="copyTextToClipboard('${safeId}', 'رقم الطلب'); event.stopPropagation();">📋</button>
          </div>
        </td>
        <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(con.date, con.time))}</td>
        <td>
          <strong>${escapeHtml(con.requester)}</strong>
          ${con.requesterNotes ? `<div class="approver-sub">${escapeHtml(truncateText(con.requesterNotes, 60))}</div>` : ""}
        </td>
        <td style="text-align:center; font-weight:700;">
          ${prog.total} منتج
          <div class="approver-sub">مستكمل: ${prog.filled} / ${prog.total}</div>
        </td>
        <td style="text-align:center;">${renderConsumptionStatusBadge(con.status, con.officerName, con.completedAt)}</td>
        <td style="text-align:center;">${renderActionMenuCell(primaryBtn, `coninc_${con.requestId}`, menuItems)}</td>
      </tr>
    `;
  }).join("");
}

function renderConReports() {
  const tbody   = document.getElementById("conRepBody");
  const summary = document.getElementById("conRepSummaryText");
  if (!tbody) return;

  const q    = (document.getElementById("conRepSearch")?.value || "").trim().toLowerCase();
  const list = (state.consumptionRequests || []).filter(con => {
    if (con.status !== "تم تحديد الاستهلاك") return false;
    if (q) {
      const itemsTxt = (con.items || []).map(i => `${i.code} ${i.oldCode} ${i.desc}`).join(" ");
      const hay = `${con.requestId} ${con.requester} ${con.officerName || ""} ${con.requesterNotes || ""} ${con.officerNotes || ""} ${itemsTxt}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (summary) summary.textContent = `إجمالي تقارير الاستهلاك المعتمدة: ${list.length}`;

  if (list.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      7,
      "📑",
      "لا توجد تقارير استهلاك معتمدة مطابقة للبحث حالياً",
      "ستظهر هنا تلقائياً جميع تقارير الاستهلاك فور اعتمادها وإرسالها."
    );
    return;
  }

  tbody.innerHTML = list.map(con => {
    const safeId     = escapeAttr(con.requestId);
    const primaryBtn = `<button type="button" class="btn btn-con btn-xs" onclick="openConReportPrintModalById('${safeId}')">🖨️ معاينة التقرير</button>`;
    const menuItems  = [
      { icon: "💾", label: "حفظ PDF مباشر", onClick: () => saveConReportByIdPdf(con.requestId) },
      { icon: "📊", label: "تصدير التقرير Excel", cls: "item-excel", onClick: () => exportConReportByIdExcel(con.requestId) },
      { icon: "🕒", label: "سجل التدقيق والعمليات", onClick: () => openAuditTimeline(con.requestId, "") }
    ];
    if (state.permissions.department === "DEV") {
      menuItems.push({ icon: "✏️", label: "تعديل التقرير", onClick: () => openConEntryModal(con.requestId) });
    }

    return `
      <tr>
        <td class="code-cell">
          <div class="code-copy-wrap">
            <a href="javascript:void(0)" class="doc-link serial-ltr" onclick="openConReportPrintModalById('${safeId}')">${escapeHtml(con.requestId)}</a>
            <button type="button" class="copy-mini-btn" title="نسخ رقم التقرير" onclick="copyTextToClipboard('${safeId}', 'رقم التقرير'); event.stopPropagation();">📋</button>
          </div>
        </td>
        <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(con.date, con.time))}</td>
        <td>${escapeHtml(con.requester)}</td>
        <td><strong>${escapeHtml(con.officerName || "-")}</strong></td>
        <td style="text-align:center; font-weight:700;">${(con.items || []).length} منتج</td>
        <td style="text-align:center;">${renderConsumptionStatusBadge(con.status, con.officerName, con.completedAt)}</td>
        <td style="text-align:center;">${renderActionMenuCell(primaryBtn, `conrep_${con.requestId}`, menuItems)}</td>
      </tr>
    `;
  }).join("");
}

function getConModeItemsRef(mode) {
  if (mode === "send") return state.conSendCart.items || [];
  return (state.activeConEntry && state.activeConEntry.items) ? state.activeConEntry.items : [];
}

function renderSingleConSuggestionCardHtml(mode, itemIdx, sg, sIdx) {
  const isNear   = sg.matchLevel === "near";
  const badgeTxt = isNear ? `تشابه ${sg.score}%` : "تطابق تام 100%";
  const oldTag   = (sg.oldCode && sg.oldCode !== "-")
    ? `<span class="con-suggest-old-pill">قديم: ${escapeHtml(sg.oldCode)}</span>`
    : "";
  const sessTag  = sg.fromSession
    ? `<span class="con-suggest-session-pill">من الطلب الحالي</span>`
    : "";

  const chipsHtml = [
    ...(sg.fabrics || []).map(f => `<span class="con-suggest-chip"><span class="con-suggest-chip-name" dir="auto">${escapeHtml(f.name)}</span><span class="con-suggest-chip-val" dir="rtl"><span class="serial-ltr">${roundQty(f.qty)}</span> ${escapeHtml(f.unit || "متر")}</span></span>`),
    ...(sg.fibers  || []).map(f => `<span class="con-suggest-chip is-fiber"><span class="con-suggest-chip-name" dir="auto">${escapeHtml(normalizeConFiberName(f.name))}</span><span class="con-suggest-chip-val" dir="rtl"><span class="serial-ltr">${roundQty(f.qty)}</span> ${escapeHtml(f.unit || "كيلو")}</span></span>`)
  ].join("");

  const diffHtml = isNear && Array.isArray(sg.diffLabels) && sg.diffLabels.length > 0
    ? `<div class="con-suggest-diff-bar">⚖️ الفرق عن المنتج الحالي: <strong>${escapeHtml(sg.diffLabels.join(" ، "))}</strong></div>`
    : `<div class="con-suggest-note">${escapeHtml(sg.reasonText || "")}</div>`;

  return `
    <div class="con-suggest-box ${isNear ? "is-near" : ""}">
      <div class="con-suggest-head">
        <div class="con-suggest-title">
          <span class="con-suggest-badge">${badgeTxt}</span>
          <span>💡 منتج مشابه كود:</span>
          <span class="con-suggest-code-pill">${escapeHtml(sg.code)}</span>
          ${oldTag}
          ${sessTag}
        </div>
        <button type="button" class="btn ${isNear ? "btn-warning" : "btn-success"} btn-xs" onclick="applyConSuggestion('${mode}', ${itemIdx}, ${sIdx})">⚡ تطبيق المقترح</button>
      </div>
      ${sg.desc ? `<div class="con-suggest-desc">${escapeHtml(sg.desc)}</div>` : ""}
      <div class="con-suggest-items">${chipsHtml}</div>
      ${diffHtml}
    </div>
  `;
}

function buildConSuggestionsHtml(mode, it, itemIdx, allItems) {
  const cacheMap = _conSuggestionsCache[mode];
  const res      = getSuggestionsSafe(it, allItems);
  cacheMap.set(itemIdx, res);

  const prefix   = mode === "send" ? "conSendCard" : "conCard";
  const existing = (mode === "send" && state.consumptionsByCode && state.consumptionsByCode[it.code])
    ? state.consumptionsByCode[it.code]
    : null;

  let html = "";

  if (existing && !isConItemFilled(it)) {
    const eFabs = (existing.fabrics || []).filter(f => f && f.name && Number(f.qty) > 0);
    const eFibs = (existing.fibers  || []).filter(f => f && f.name && Number(f.qty) > 0);
    if (eFabs.length > 0 || eFibs.length > 0) {
      const chips = [
        ...eFabs.map(f => `<span class="con-suggest-chip"><span class="con-suggest-chip-name" dir="auto">${escapeHtml(f.name)}</span><span class="con-suggest-chip-val" dir="rtl"><span class="serial-ltr">${roundQty(f.qty)}</span> ${escapeHtml(f.unit || "متر")}</span></span>`),
        ...eFibs.map(f => `<span class="con-suggest-chip is-fiber"><span class="con-suggest-chip-name" dir="auto">${escapeHtml(normalizeConFiberName(f.name))}</span><span class="con-suggest-chip-val" dir="rtl"><span class="serial-ltr">${roundQty(f.qty)}</span> ${escapeHtml(f.unit || "كيلو")}</span></span>`)
      ].join("");
      html += `
        <div class="con-suggest-box">
          <div class="con-suggest-head">
            <div class="con-suggest-title">
              <span class="con-suggest-badge">مسجّل سابقاً</span>
              <span>هذا المنتج له استهلاك مسجل حالياً (يمكنك تحميله وتعديله):</span>
            </div>
            <button type="button" class="btn btn-success btn-xs" onclick="loadExistingConIntoCard('${mode}', ${itemIdx})">📥 تحميل الاستهلاك الحالي</button>
          </div>
          <div class="con-suggest-items">${chips}</div>
        </div>
      `;
    }
  }

  const list = res.items || [];
  if (list.length === 0) return html;

  const conflictBanner = res.hasConflict
    ? `<div class="con-suggest-conflict-banner">⚠️ توجد قيم استهلاك مختلفة بين الأكواد المتطابقة (${list.length} منتجات) — يُرجى مراجعة الأوصاف واختيار الأدق.</div>`
    : "";

  const visibleLimit = 3;
  const primaryCards = list.slice(0, visibleLimit).map((sg, idx) => renderSingleConSuggestionCardHtml(mode, itemIdx, sg, idx)).join("");

  let extraBlock = "";
  if (list.length > visibleLimit) {
    const extraCount = list.length - visibleLimit;
    const extraCards = list.slice(visibleLimit).map((sg, idx) => renderSingleConSuggestionCardHtml(mode, itemIdx, sg, idx + visibleLimit)).join("");
    extraBlock = `
      <div id="${prefix}SugExtra_${itemIdx}" class="con-suggest-extra-list" style="display:none;">${extraCards}</div>
      <button type="button" id="${prefix}SugToggle_${itemIdx}" class="con-suggest-toggle-btn" onclick="toggleExtraConSuggestions('${mode}', ${itemIdx}, ${extraCount})">
        🔽 عرض باقي المطابقات (+${extraCount})
      </button>
    `;
  }

  html += `
    <div class="con-suggest-group">
      ${conflictBanner}
      ${primaryCards}
      ${extraBlock}
    </div>
  `;
  return html;
}

function toggleExtraConSuggestions(mode, itemIdx, extraCount) {
  const prefix = mode === "send" ? "conSendCard" : "conCard";
  const box    = document.getElementById(`${prefix}SugExtra_${itemIdx}`);
  const btn    = document.getElementById(`${prefix}SugToggle_${itemIdx}`);
  if (!box || !btn) return;
  const isOpen      = box.style.display === "flex";
  box.style.display = isOpen ? "none" : "flex";
  btn.textContent   = isOpen ? `🔽 عرض باقي المطابقات (+${extraCount})` : "🔼 إخفاء المطابقات الإضافية";
}

function updateBatchApplyExactButton(mode) {
  const btnId = mode === "send" ? "btnApplyAllExactSend" : "btnApplyAllExactEntry";
  const btn   = document.getElementById(btnId);
  if (!btn) return;

  if (mode === "entry" && (!state.activeConEntry || !state.activeConEntry.isEditable)) {
    btn.style.display = "none";
    return;
  }

  const items = getConModeItemsRef(mode);
  let ready   = 0;
  items.forEach(it => {
    if (isConItemFilled(it)) return;
    const res = getSuggestionsSafe(it, items);
    if (res && res.autoApplicable && res.autoSuggestion) ready++;
  });

  btn.style.display = "inline-flex";
  btn.disabled      = ready === 0;
  btn.textContent   = ready > 0
    ? `⚡ تطبيق التطابقات التامة 100% (${ready})`
    : "⚡ لا توجد تطابقات تامة جاهزة";
}

function applyAllExactConSuggestions(mode) {
  if (mode === "entry" && (!state.activeConEntry || !state.activeConEntry.isEditable)) return;
  const items = getConModeItemsRef(mode);
  if (!items || items.length === 0) return;

  let appliedTotal  = 0;
  let conflictCount = 0;
  let nearCount     = 0;

  for (let pass = 0; pass < 3; pass++) {
    let appliedInPass = 0;
    items.forEach(it => {
      if (isConItemFilled(it)) return;
      const res = getSuggestionsSafe(it, items);
      if (res && res.autoApplicable && res.autoSuggestion) {
        const sg = res.autoSuggestion;
        it.fabrics = (sg.fabrics && sg.fabrics.length > 0)
          ? sg.fabrics.map(f => ({ name: f.name, qty: f.qty, unit: f.unit || "متر" }))
          : [{ name: "", qty: "", unit: "متر" }];
        it.fibers = (sg.fibers && sg.fibers.length > 0)
          ? sg.fibers.map(f => ({ name: normalizeConFiberName(f.name), qty: f.qty, unit: f.unit || "كيلو" }))
          : [];
        appliedInPass++;
        appliedTotal++;
      }
    });
    if (appliedInPass === 0) break;
  }

  items.forEach(it => {
    if (isConItemFilled(it)) return;
    const res = getSuggestionsSafe(it, items);
    if (!res || !res.items || res.items.length === 0) return;
    if (res.hasExact && res.hasConflict) conflictCount++;
    else if (!res.hasExact) nearCount++;
  });

  if (mode === "send") {
    saveConSendDraftToStorage();
    renderConSendView();
  } else {
    if (appliedTotal > 0) saveConEntryLocalDraft();
    renderConEntryCards();
  }

  if (appliedTotal === 0) {
    showToast("لا توجد منتجات فارغة بتطابق تام 100% موحّد لتطبيقها تلقائياً.", true);
    return;
  }

  let msg = `تم تطبيق التطابق التام (100%) تلقائياً على (${appliedTotal}) منتج بنجاح.`;
  if (conflictCount > 0) msg += ` • تبقّى (${conflictCount}) منتج بقيم متباينة للمراجعة اليدوية.`;
  if (nearCount > 0)     msg += ` • يوجد (${nearCount}) منتج بمقترحات تشابه قريب.`;
  showToast(msg);
}

function buildConEditableCardHtml(mode, it, itemIdx, isEditable, allItems) {
  const filled  = isConItemFilled(it);
  const disAttr = isEditable ? "" : "disabled";
  const prefix  = mode === "send" ? "conSendCard" : "conCard";

  const fabRowsHtml = (it.fabrics || []).length === 0
    ? `<div class="con-mat-empty">لا يوجد قماش مضاف — اضغط «+ إضافة قماش»</div>`
    : it.fabrics.map((f, rIdx) => `
        <div class="con-mat-row">
          <input type="text" list="fabricsDatalist" value="${escapeAttr(f.name || "")}" placeholder="اختر الخامة أو اكتب اسماً..." ${disAttr} oninput="updateConMatFieldMode('${mode}', ${itemIdx}, 'fabrics', ${rIdx}, 'name', this.value)" onchange="refreshConSiblingSuggestions('${mode}')">
          <input type="number" min="0" step="any" value="${escapeAttr(f.qty !== "" && f.qty !== undefined ? f.qty : "")}" placeholder="الكمية" ${disAttr} oninput="updateConMatFieldMode('${mode}', ${itemIdx}, 'fabrics', ${rIdx}, 'qty', this.value)" onchange="refreshConSiblingSuggestions('${mode}')">
          <select ${disAttr} onchange="updateConMatFieldMode('${mode}', ${itemIdx}, 'fabrics', ${rIdx}, 'unit', this.value); refreshConSiblingSuggestions('${mode}')">
            <option value="متر" ${f.unit !== "كيلو" ? "selected" : ""}>متر</option>
            <option value="كيلو" ${f.unit === "كيلو" ? "selected" : ""}>كيلو</option>
          </select>
          ${isEditable
            ? `<button type="button" class="btn btn-outline btn-xs" style="color:var(--danger); padding:4px 6px;" onclick="removeConMatRowMode('${mode}', ${itemIdx}, 'fabrics', ${rIdx})">✕</button>`
            : `<span></span>`
          }
        </div>
      `).join("");

  const fibRowsHtml = (it.fibers || []).length === 0
    ? `<div class="con-mat-empty">لا يوجد فايبر مضاف (اختياري)</div>`
    : it.fibers.map((f, rIdx) => `
        <div class="con-mat-row">
          <input type="text" list="fibersDatalist" value="${escapeAttr(normalizeConFiberName(f.name || ""))}" placeholder="اختر نوع الفايبر أو اكتب..." ${disAttr} oninput="updateConMatFieldMode('${mode}', ${itemIdx}, 'fibers', ${rIdx}, 'name', this.value)" onchange="refreshConSiblingSuggestions('${mode}')">
          <input type="number" min="0" step="any" value="${escapeAttr(f.qty !== "" && f.qty !== undefined ? f.qty : "")}" placeholder="الكمية" ${disAttr} oninput="updateConMatFieldMode('${mode}', ${itemIdx}, 'fibers', ${rIdx}, 'qty', this.value)" onchange="refreshConSiblingSuggestions('${mode}')">
          <select ${disAttr} onchange="updateConMatFieldMode('${mode}', ${itemIdx}, 'fibers', ${rIdx}, 'unit', this.value); refreshConSiblingSuggestions('${mode}')">
            <option value="كيلو" ${f.unit === "كيلو" || !f.unit ? "selected" : ""}>كيلو</option>
            <option value="جرام" ${f.unit === "جرام" ? "selected" : ""}>جرام</option>
            <option value="متر" ${f.unit === "متر" ? "selected" : ""}>متر</option>
          </select>
          ${isEditable
            ? `<button type="button" class="btn btn-outline btn-xs" style="color:var(--danger); padding:4px 6px;" onclick="removeConMatRowMode('${mode}', ${itemIdx}, 'fibers', ${rIdx})">✕</button>`
            : `<span></span>`
          }
        </div>
      `).join("");

  const suggestHtml = isEditable ? buildConSuggestionsHtml(mode, it, itemIdx, allItems) : "";

  return `
    <div class="con-item-card ${filled ? "is-filled" : ""}" id="${prefix}_${itemIdx}">
      <div class="con-item-card-head">
        <div class="con-item-codes">
          <span class="con-index-badge">#${itemIdx + 1}</span>
          <strong style="color:var(--primary-blue); font-size:15px;" class="serial-ltr">${escapeHtml(it.code)}</strong>
          <span style="color:var(--text-muted); font-size:12.5px; font-weight:700;">قديم: ${escapeHtml(it.oldCode || "-")}</span>
        </div>
        <div class="con-card-head-actions">
          <span id="${prefix}Badge_${itemIdx}" class="qty-badge ${filled ? "qty-ok" : "qty-low"}">${filled ? "تم تعبئته ✓" : "لم يُستكمل بعد"}</span>
          ${mode === "send"
            ? `<button type="button" class="btn btn-outline btn-xs" style="color:var(--danger);" onclick="removeConSendItem(${itemIdx})" title="إزالة المنتج من القائمة">✕ حذف</button>`
            : ""
          }
        </div>
      </div>

      <div class="con-item-desc">${escapeHtml(it.desc)}</div>
      ${it.requesterNote ? `<div class="con-item-req-note">📌 ملاحظة مقدم الطلب: ${escapeHtml(it.requesterNote)}</div>` : ""}

      <div id="${prefix}Suggest_${itemIdx}">${suggestHtml}</div>

      <div class="con-mat-grid">
        <div class="con-mat-section fabric">
          <div class="con-mat-sec-head">
            <span class="con-mat-sec-title">🧵 استهلاك القماش</span>
            ${isEditable ? `<button type="button" class="btn btn-primary btn-xs" onclick="addConMatRowMode('${mode}', ${itemIdx}, 'fabrics')">+ إضافة قماش</button>` : ""}
          </div>
          <div class="con-mat-rows">${fabRowsHtml}</div>
        </div>

        <div class="con-mat-section fiber">
          <div class="con-mat-sec-head">
            <span class="con-mat-sec-title">☁️ استهلاك الفايبر</span>
            ${isEditable ? `<button type="button" class="btn btn-teal btn-xs" onclick="addConMatRowMode('${mode}', ${itemIdx}, 'fibers')">+ إضافة فايبر</button>` : ""}
          </div>
          <div class="con-mat-rows">${fibRowsHtml}</div>
        </div>
      </div>

      <div class="form-group" style="margin-bottom:0;">
        <label style="font-size:12px; margin-bottom:4px;">ملاحظة مسؤول الاستهلاك على هذا المنتج (اختياري):</label>
        <input type="text" value="${escapeAttr(it.officerNote || "")}" placeholder="أضف ملاحظة تخص هذا المنتج إن وجدت..." ${disAttr} oninput="updateConItemOfficerNoteMode('${mode}', ${itemIdx}, this.value)">
      </div>
    </div>
  `;
}

function refreshConSiblingSuggestions(mode) {
  const items  = getConModeItemsRef(mode);
  const prefix = mode === "send" ? "conSendCard" : "conCard";
  items.forEach((it, idx) => {
    const slot = document.getElementById(`${prefix}Suggest_${idx}`);
    if (slot) slot.innerHTML = buildConSuggestionsHtml(mode, it, idx, items);
  });
  updateBatchApplyExactButton(mode);
}

function applyConSuggestion(mode, itemIdx, suggIdx) {
  const items = getConModeItemsRef(mode);
  const it    = items[itemIdx];
  const res   = _conSuggestionsCache[mode].get(itemIdx);
  const sg    = (res && Array.isArray(res.items)) ? res.items[suggIdx] : null;
  if (!it || !sg) return;

  it.fabrics = (sg.fabrics && sg.fabrics.length > 0)
    ? sg.fabrics.map(f => ({ name: f.name, qty: f.qty, unit: f.unit || "متر" }))
    : [{ name: "", qty: "", unit: "متر" }];

  it.fibers = (sg.fibers && sg.fibers.length > 0)
    ? sg.fibers.map(f => ({ name: normalizeConFiberName(f.name), qty: f.qty, unit: f.unit || "كيلو" }))
    : [];

  if (mode === "send") {
    saveConSendDraftToStorage();
    renderConSendView();
  } else {
    saveConEntryLocalDraft();
    renderConEntryCards();
  }
  showToast(`تم تطبيق الاستهلاك المقترح من المنتج (${sg.code}) على المنتج (${it.code}).`);
}

function loadExistingConIntoCard(mode, itemIdx) {
  const items = getConModeItemsRef(mode);
  const it    = items[itemIdx];
  if (!it) return;
  const existing = state.consumptionsByCode ? state.consumptionsByCode[it.code] : null;
  if (!existing) return;

  it.fabrics = (existing.fabrics && existing.fabrics.length > 0)
    ? existing.fabrics.map(f => ({ name: f.name, qty: f.qty, unit: f.unit || "متر" }))
    : [{ name: "", qty: "", unit: "متر" }];
  it.fibers = (existing.fibers && existing.fibers.length > 0)
    ? existing.fibers.map(f => ({ name: normalizeConFiberName(f.name), qty: f.qty, unit: f.unit || "كيلو" }))
    : [];

  if (mode === "send") {
    saveConSendDraftToStorage();
    renderConSendView();
  } else {
    saveConEntryLocalDraft();
    renderConEntryCards();
  }
  showToast(`تم تحميل الاستهلاك المسجل حالياً للمنتج (${it.code}).`);
}

function addConMatRowMode(mode, itemIdx, kind) {
  if (mode === "entry" && (!state.activeConEntry || !state.activeConEntry.isEditable)) return;
  const items = getConModeItemsRef(mode);
  if (!items[itemIdx]) return;
  const defaultUnit = kind === "fibers" ? "كيلو" : "متر";
  items[itemIdx][kind].push({ name: "", qty: "", unit: defaultUnit });
  if (mode === "send") {
    saveConSendDraftToStorage();
    renderConSendView();
  } else {
    saveConEntryLocalDraft();
    renderConEntryCards();
  }
}

function removeConMatRowMode(mode, itemIdx, kind, rowIdx) {
  if (mode === "entry" && (!state.activeConEntry || !state.activeConEntry.isEditable)) return;
  const items = getConModeItemsRef(mode);
  if (!items[itemIdx]) return;
  items[itemIdx][kind].splice(rowIdx, 1);
  if (mode === "send") {
    saveConSendDraftToStorage();
    renderConSendView();
  } else {
    saveConEntryLocalDraft();
    renderConEntryCards();
  }
}

function updateConMatFieldMode(mode, itemIdx, kind, rowIdx, field, val) {
  const items = getConModeItemsRef(mode);
  if (!items[itemIdx] || !items[itemIdx][kind][rowIdx]) return;
  items[itemIdx][kind][rowIdx][field] = val;
  if (field === "qty" && String(val).trim() !== "") {
    items[itemIdx][kind][rowIdx].isDefault = false;
  }
  updateConCardVisualStateMode(mode, itemIdx);
  if (mode === "send") saveConSendDraftToStorage();
  else saveConEntryLocalDraft();
}

function updateConItemOfficerNoteMode(mode, itemIdx, val) {
  const items = getConModeItemsRef(mode);
  if (!items[itemIdx]) return;
  items[itemIdx].officerNote = val;
  updateConCardVisualStateMode(mode, itemIdx);
  if (mode === "send") saveConSendDraftToStorage();
  else saveConEntryLocalDraft();
}

function updateConCardVisualStateMode(mode, itemIdx) {
  const items  = getConModeItemsRef(mode);
  if (!items[itemIdx]) return;
  const filled = isConItemFilled(items[itemIdx]);
  const prefix = mode === "send" ? "conSendCard" : "conCard";
  const cardEl = document.getElementById(`${prefix}_${itemIdx}`);
  const bdgEl  = document.getElementById(`${prefix}Badge_${itemIdx}`);
  if (cardEl) cardEl.classList.toggle("is-filled", filled);
  if (bdgEl) {
    bdgEl.className   = `qty-badge ${filled ? "qty-ok" : "qty-low"}`;
    bdgEl.textContent = filled ? "تم تعبئته ✓" : "لم يُستكمل بعد";
  }
  if (mode === "send") updateConSendProgress();
  else updateConEntryProgress();
}

function addConMatRow(itemIdx, kind) { addConMatRowMode("entry", itemIdx, kind); }
function removeConMatRow(itemIdx, kind, rowIdx) { removeConMatRowMode("entry", itemIdx, kind, rowIdx); }
function updateConMatField(itemIdx, kind, rowIdx, field, val) { updateConMatFieldMode("entry", itemIdx, kind, rowIdx, field, val); }
function updateConItemOfficerNote(itemIdx, val) { updateConItemOfficerNoteMode("entry", itemIdx, val); }

function openConEntryModal(requestId) {
  const target = (requestId || "").toString().trim();
  const con    = (state.consumptionRequests || []).find(c => (c.requestId || "").trim() === target);
  if (!con) {
    showToast("تعذر العثور على طلب الاستهلاك المطلوب؛ يرجى الضغط على «مزامنة فورية».", true);
    return;
  }

  hideAlert("conEntryAlert");
  const isEditable  = Boolean(state.permissions.canFillConsumption) && (con.status !== "تم تحديد الاستهلاك" || state.permissions.department === "DEV");
  const localDraft  = isEditable ? loadConEntryLocalDraft(con.requestId) : null;
  const draftByCode = new Map();
  if (localDraft && Array.isArray(localDraft.items)) {
    localDraft.items.forEach(di => { if (di && di.code) draftByCode.set(di.code, di); });
  }

  const clonedItems = (con.items || []).map(it => {
    const live = state.inventoryMap.get(it.code) || {};
    const dRow = draftByCode.get(it.code);

    const srcFabs = (dRow && Array.isArray(dRow.fabrics)) ? dRow.fabrics : it.fabrics;
    const srcFibs = (dRow && Array.isArray(dRow.fibers))  ? dRow.fibers  : it.fibers;

    const fabs = Array.isArray(srcFabs) && srcFabs.length > 0
      ? srcFabs.map(f => ({ name: f.name || "", qty: f.qty !== undefined ? f.qty : "", unit: f.unit || "متر" }))
      : (isEditable ? [{ name: "", qty: "", unit: "متر" }] : []);

    let fibs = Array.isArray(srcFibs) && srcFibs.length > 0
      ? srcFibs.map(f => ({ name: normalizeConFiberName(f.name || ""), qty: f.qty !== undefined ? f.qty : "", unit: f.unit || "كيلو" }))
      : [];

    if (!dRow && fibs.length === 0 && isEditable) {
      fibs = getDefaultFibersSafe({ desc: it.desc || live.desc || "", productName: live.productName || "" });
    }

    return {
      code:          it.code,
      oldCode:       it.oldCode || live.oldCode || "-",
      desc:          it.desc || live.desc || "",
      productName:   live.productName || "",
      size:          live.size || "",
      material:      live.material || "",
      requesterNote: it.requesterNote || "",
      officerNote:   dRow ? (dRow.officerNote || "") : (it.officerNote || ""),
      fabrics:       fabs,
      fibers:        fibs
    };
  });

  const restoredOfficerNotes = localDraft && typeof localDraft.officerNotes === "string"
    ? localDraft.officerNotes
    : (con.officerNotes || "");

  state.activeConEntry = {
    requestId:      con.requestId,
    date:           con.date,
    time:           con.time,
    requester:      con.requester,
    status:         con.status,
    officerName:    con.officerName,
    completedAt:    con.completedAt,
    requesterNotes: con.requesterNotes || "",
    officerNotes:   restoredOfficerNotes,
    isEditable:     isEditable,
    items:          clonedItems
  };
  state.conEntryFilter     = "all";
  state.hasUnsavedConEntry = Boolean(localDraft);
  setConEntryDraftBadgeVisible(Boolean(localDraft));

  document.getElementById("conEntryTitle").textContent = `🧵 تحديد استهلاكات القماش والفايبر — ${con.requestId}`;
  const mats = state.pricingMaterials || { fabrics: [], fibers: [] };
  document.getElementById("conEntryMetaSummary").innerHTML = `
    <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; align-items:center;">
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <strong>رقم الطلب:</strong>
        <span class="serial-ltr" style="color:var(--primary-red); font-weight:800;">${escapeHtml(con.requestId)}</span>
        ${renderDivisionBadge(con.division || "Nefertity")}
      </div>
      <div><strong>توقيت الطلب:</strong> ${escapeHtml(formatDateTime12h(con.date, con.time))}</div>
    </div>
    <div style="margin-top:4px;">
      <strong>مقدم الطلب:</strong> ${escapeHtml(con.requester)}
      • <strong>عدد المنتجات:</strong> ${clonedItems.length}
      • <strong>قائمة التسعير المتاحة:</strong> ${(mats.fabrics || []).length} خامة قماش / ${(mats.fibers || []).length} نوع فايبر
    </div>
    ${con.requesterNotes ? `<div style="margin-top:4px; color:var(--warning); font-weight:700;"><strong>ملاحظات مقدم الطلب:</strong> ${escapeHtml(con.requesterNotes)}</div>` : ""}
  `;

  const searchEl = document.getElementById("conEntrySearch");
  const notesEl  = document.getElementById("conEntryOfficerNotes");
  const btnDraft = document.getElementById("btnSaveConDraft");
  const btnDone  = document.getElementById("btnSubmitConComplete");

  if (searchEl) searchEl.value        = "";
  if (notesEl)  { notesEl.value = restoredOfficerNotes; notesEl.disabled = !isEditable; }
  if (btnDraft) btnDraft.style.display = isEditable ? "inline-flex" : "none";
  if (btnDone)  btnDone.style.display  = isEditable ? "inline-flex" : "none";

  document.querySelectorAll("#conEntryFilterBar .pill-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.cfilter === "all");
  });

  populatePricingMaterialsDatalists();
  renderConEntryCards();
  document.getElementById("conEntryModal").style.display = "flex";

  if (localDraft) {
    showToast(`تمت استعادة مسودتك المحلية المحفوظة تلقائياً للطلب (${con.requestId}).`);
  }
}

function setConEntryFilter(f) {
  state.conEntryFilter = f || "all";
  document.querySelectorAll("#conEntryFilterBar .pill-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.cfilter === state.conEntryFilter);
  });
  renderConEntryCards();
}

function updateConEntryProgress() {
  const ctx = state.activeConEntry;
  if (!ctx) return;

  const total = ctx.items.length;
  let filled  = 0;
  ctx.items.forEach(it => { if (isConItemFilled(it)) filled++; });
  const pct = total > 0 ? Math.round((filled / total) * 100) : 0;

  const txtEl  = document.getElementById("conEntryProgressText");
  const pctEl  = document.getElementById("conEntryProgressPct");
  const fillEl = document.getElementById("conEntryProgressFill");
  if (txtEl)  txtEl.textContent  = `تم استكمال ${filled} من ${total} منتج`;
  if (pctEl)  pctEl.textContent  = `${pct}%`;
  if (fillEl) fillEl.style.width = `${pct}%`;
}

function renderConEntryCards() {
  const ctx       = state.activeConEntry;
  const container = document.getElementById("conEntryCardsList");
  if (!ctx || !container) return;

  const q      = (document.getElementById("conEntrySearch")?.value || "").trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const filter = state.conEntryFilter || "all";

  _conSuggestionsCache.entry.clear();
  const cardsHtml = [];

  ctx.items.forEach((it, itemIdx) => {
    const filled = isConItemFilled(it);
    if (filter === "filled"   && !filled) return;
    if (filter === "unfilled" && filled)  return;
    if (tokens.length > 0) {
      const hay = `${it.code} ${it.oldCode} ${it.desc} ${it.requesterNote || ""}`.toLowerCase();
      if (!tokens.every(t => hay.includes(t))) return;
    }

    cardsHtml.push(buildConEditableCardHtml("entry", it, itemIdx, ctx.isEditable, ctx.items));
  });

  if (cardsHtml.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="background:#f8fafc; border:1px dashed var(--border-color); border-radius:9px;">
        <div class="empty-state-icon">🔍</div>
        <div class="empty-state-title">لا توجد منتجات مطابقة لفلتر البحث الحالي داخل الطلب</div>
      </div>
    `;
  } else {
    container.innerHTML = cardsHtml.join("");
  }

  updateConEntryProgress();
  updateBatchApplyExactButton("entry");
}

function validateAndCollectConItems(items, isDraft) {
  const payloadItems = [];
  const errors       = [];

  for (let i = 0; i < items.length; i++) {
    const it        = items[i];
    const cleanFabs = [];
    const cleanFibs = [];

    (it.fabrics || []).forEach((f, idx) => {
      const name = (f.name || "").trim();
      const rawQ = (f.qty !== undefined && f.qty !== null) ? String(f.qty).trim() : "";
      if (!name && !rawQ) return;
      if (isDraft && name && !rawQ) return;
      const qty = Number(rawQ);
      if (!name) { errors.push(`المنتج (${it.code}): يرجى اختيار نوع القماش رقم (${idx + 1}).`); return; }
      if (isNaN(qty) || qty <= 0) { errors.push(`المنتج (${it.code}): يرجى إدخال كمية صحيحة للقماش (${name}).`); return; }
      cleanFabs.push({ name: name, qty: roundQty(qty), unit: f.unit || "متر" });
    });

    (it.fibers || []).forEach((f, idx) => {
      const name = normalizeConFiberName(f.name || "");
      const rawQ = (f.qty !== undefined && f.qty !== null) ? String(f.qty).trim() : "";
      if (!name && !rawQ) return;
      if (isDraft && name && !rawQ) return;
      const qty = Number(rawQ);
      if (!name) { errors.push(`المنتج (${it.code}): يرجى اختيار نوع الفايبر رقم (${idx + 1}).`); return; }
      if (isNaN(qty) || qty <= 0) {
        errors.push(`المنتج (${it.code}): يرجى إدخال كمية صحيحة للفايبر (${name}) أو حذفه بالضغط على (✕) إذا لم ينطبق.`);
        return;
      }
      cleanFibs.push({ name: name, qty: roundQty(qty), unit: f.unit || "كيلو" });
    });

    const note = (it.officerNote || "").trim();
    if (!isDraft && cleanFabs.length === 0 && cleanFibs.length === 0 && !note) {
      errors.push(`المنتج (${it.code}): لم يتم تسجيل أي استهلاك قماش أو فايبر أو ملاحظة توضيحية.`);
    }

    payloadItems.push({
      code:        it.code,
      officerNote: note,
      fabrics:     cleanFabs,
      fibers:      cleanFibs
    });
  }

  return { payloadItems, errors };
}

async function submitConEntry(mode) {
  if (state.isBusy) return;
  const ctx = state.activeConEntry;
  if (!ctx || !ctx.isEditable) return;
  hideAlert("conEntryAlert");

  const isDraft      = mode === "draft";
  const officerNotes = (document.getElementById("conEntryOfficerNotes")?.value || "").trim();
  const { payloadItems, errors } = validateAndCollectConItems(ctx.items, isDraft);

  if (errors.length > 0) {
    showAlert("conEntryAlert", "يرجى مراجعة الملاحظات التالية قبل المتابعة:\n• " + errors.slice(0, 10).join("\n• "));
    return;
  }

  const confirmMsg = isDraft
    ? `حفظ التقدم الحالي مؤقتاً للطلب رقم (${ctx.requestId}) بحالة «جاري العمل»؟`
    : `تأكيد اعتماد وإرسال تقرير الاستهلاك النهائي رقم (${ctx.requestId}) إلى قسم التطوير؟`;
  if (!confirm(confirmMsg)) return;

  const btnDraft = document.getElementById("btnSaveConDraft");
  const btnDone  = document.getElementById("btnSubmitConComplete");
  if (btnDraft) btnDraft.disabled = true;
  if (btnDone)  btnDone.disabled  = true;

  startSteppedLoader("consumptionEntry");
  try {
    const res = await apiPost({
      action:       "submitConsumptionEntry",
      userName:     state.user.name,
      pin:          state.pin,
      requestId:    ctx.requestId,
      mode:         mode,
      officerNotes: officerNotes,
      items:        payloadItems
    });

    if (!res.ok) {
      if (res.authError) { closeModal("conEntryModal"); handleLogout(false); return; }
      showAlert("conEntryAlert", res.error || "تعذر حفظ بيانات الاستهلاك.");
      return;
    }

    const reqIdDone = ctx.requestId;
    clearConEntryLocalDraft(reqIdDone);
    closeModal("conEntryModal");
    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);

    if (!isDraft) {
      openConReportPrintModalById(reqIdDone);
    }
  } catch (err) {
    showAlert("conEntryAlert", "تعذر الاتصال بالخادم أثناء حفظ الاستهلاكات.");
  } finally {
    if (btnDraft) btnDraft.disabled = false;
    if (btnDone)  btnDone.disabled  = false;
    stopSteppedLoader();
  }
}

function saveConSendDraftField() {
  state.conSendCart.officerNotes = document.getElementById("conSendNotes")?.value || "";
  saveConSendDraftToStorage();
}

function saveConSendDraftToStorage() {
  try { localStorage.setItem(CON_SEND_DRAFT_STORAGE_KEY, JSON.stringify(state.conSendCart)); } catch (e) {}
}

function loadConSendDraftFromStorage() {
  try {
    const raw = localStorage.getItem(CON_SEND_DRAFT_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.items)) {
      state.conSendCart = Object.assign(state.conSendCart, parsed);
    }
  } catch (e) {}
}

function restoreConSendDraftUI() {
  const notesEl = document.getElementById("conSendNotes");
  if (notesEl) notesEl.value = state.conSendCart.officerNotes || "";
  renderConSendView();
}

function buildNewConSendEntry(rec, preloadExisting) {
  let fabrics = [{ name: "", qty: "", unit: "متر" }];
  let fibers  = getDefaultFibersSafe(rec);

  if (preloadExisting && state.consumptionsByCode && state.consumptionsByCode[rec.code]) {
    const ex   = state.consumptionsByCode[rec.code];
    const eFab = Array.isArray(ex.fabrics) ? ex.fabrics.filter(f => f && (f.name || "").trim() && Number(f.qty) > 0) : [];
    const eFib = Array.isArray(ex.fibers)  ? ex.fibers.filter(f => f && (f.name || "").trim() && Number(f.qty) > 0)  : [];
    if (eFab.length > 0 || eFib.length > 0) {
      fabrics = eFab.length > 0
        ? eFab.map(f => ({ name: f.name, qty: f.qty, unit: f.unit || "متر" }))
        : [{ name: "", qty: "", unit: "متر" }];
      fibers = eFib.map(f => ({ name: normalizeConFiberName(f.name), qty: f.qty, unit: f.unit || "كيلو" }));
    }
  }

  return {
    code:        rec.code,
    oldCode:     rec.oldCode || "-",
    desc:        rec.desc || "",
    productName: rec.productName || "",
    size:        rec.size || "",
    material:    rec.material || "",
    officerNote: "",
    fabrics:     fabrics,
    fibers:      fibers
  };
}

function quickAddToConSend(code) {
  const item = state.inventoryMap.get(code);
  if (!item || item.division !== "Nefertity") {
    showToast("إرسال الاستهلاكات مخصص لمنتجات المفروشات (Nefertity) فقط.", true);
    return;
  }
  const hasSaved = hasSavedConsumptionForCode(item.code);
  const existed  = (state.conSendCart.items || []).some(c => c.code === item.code);
  if (!existed) {
    addBulkItemsToConSendCart([{ code: item.code, preloadExisting: hasSaved }]);
    showToast(hasSaved
      ? `تمت إضافة المنتج (${item.code}) وتحميل استهلاكه المسجّل سابقاً للتعديل.`
      : `تمت إضافة المنتج (${item.code}) إلى شاشة إرسال استهلاكات المنتجات.`
    );
  } else {
    showToast(`المنتج (${item.code}) مضاف بالفعل في قائمة الإرسال.`);
  }
  switchTab("con-send");
  const idx = (state.conSendCart.items || []).findIndex(c => c.code === item.code);
  if (idx >= 0) {
    setTimeout(() => {
      document.getElementById(`conSendCard_${idx}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  }
}

function searchConSendItems() {
  const rawQ   = (document.getElementById("conSendItemSearch")?.value || "").trim().toLowerCase();
  const listEl = document.getElementById("conSendAcList");
  if (!listEl) return;
  if (!rawQ) { listEl.style.display = "none"; return; }

  const tokens  = rawQ.split(/\s+/).filter(Boolean);
  const list    = getNefertityInventoryItems();
  const matches = [];

  for (let i = 0; i < list.length; i++) {
    const it  = list[i];
    const hay = it._searchHay || `${it.code} ${it.oldCode} ${it.desc}`.toLowerCase();
    if (tokens.every(t => hay.includes(t))) {
      matches.push(it);
      if (matches.length >= 25) break;
    }
  }

  if (matches.length === 0) {
    listEl.innerHTML = `<div style="padding:12px; text-align:center; color:var(--text-muted); font-size:13px;">لا توجد منتجات مفروشات (Nefertity) مطابقة</div>`;
  } else {
    listEl.innerHTML = matches.map(it => {
      const safeCode = escapeAttr(it.code);
      return `
        <div class="ac-item" onclick="selectConSendItem('${safeCode}')">
          <div style="flex:1;">
            <div>
              <strong style="color:var(--primary-blue);">${escapeHtml(it.code)}</strong>
              <span class="ac-meta"> | كود قديم: ${escapeHtml(it.oldCode || "-")}</span>
            </div>
            <div class="ac-desc">${escapeHtml(truncateText(it.desc, 100))}</div>
          </div>
          <div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px; flex-shrink:0;">
            ${renderConSearchStatusPill(it.code)}
            <span class="qty-badge ${it.qty > 0 ? "qty-ok" : "qty-zero"}">الرصيد: ${it.qty}</span>
          </div>
        </div>
      `;
    }).join("");
  }
  listEl.style.display = "block";
}

function handleConSendSearchKey(e) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const q = (document.getElementById("conSendItemSearch")?.value || "").trim();
  if (!q) return;

  const list  = getNefertityInventoryItems();
  const exact = list.find(it => it.code === q);
  if (exact) {
    selectConSendItem(exact.code);
    return;
  }

  const oldMatches = list.filter(it => (it.oldCode || "").toLowerCase() === q.toLowerCase());
  if (oldMatches.length === 1) {
    selectConSendItem(oldMatches[0].code);
  }
}

function selectConSendItem(code) {
  const item = state.inventoryMap.get(code);
  if (!item || item.division !== "Nefertity") return;
  document.getElementById("conSendAcList").style.display = "none";
  document.getElementById("conSendItemSearch").value     = "";

  const hasSaved = hasSavedConsumptionForCode(item.code);
  const res      = addBulkItemsToConSendCart([{ code: item.code, preloadExisting: hasSaved }]);
  if (res.added > 0) {
    showToast(hasSaved
      ? `تمت إضافة المنتج (${item.code}) وتحميل استهلاكه المسجّل للتعديل.`
      : `تمت إضافة المنتج (${item.code}) للتعبئة المباشرة.`
    );
  } else {
    showToast(`المنتج (${item.code}) موجود بالفعل في القائمة.`);
  }
}

function addBulkItemsToConSendCart(itemsList) {
  let added     = 0;
  const skipped = [];

  (itemsList || []).forEach(entry => {
    const rec = state.inventoryMap.get(entry.code);
    if (!rec || rec.division !== "Nefertity") {
      skipped.push(entry.code);
      return;
    }
    const exists = state.conSendCart.items.some(c => c.code === rec.code);
    if (!exists) {
      const shouldPreload = entry.preloadExisting !== undefined
        ? Boolean(entry.preloadExisting)
        : hasSavedConsumptionForCode(rec.code);
      state.conSendCart.items.push(buildNewConSendEntry(rec, shouldPreload));
      added++;
    }
  });

  saveConSendDraftToStorage();
  renderConSendView();
  return { added, skipped };
}

function removeConSendItem(itemIdx) {
  state.conSendCart.items.splice(itemIdx, 1);
  saveConSendDraftToStorage();
  renderConSendView();
}

function clearConSendCart() {
  if ((state.conSendCart.items || []).length === 0) return;
  if (!confirm("هل ترغب في تفريغ جميع المنتجات من شاشة إرسال الاستهلاكات؟")) return;
  state.conSendCart.items = [];
  saveConSendDraftToStorage();
  renderConSendView();
}

function updateConSendProgress() {
  const items = state.conSendCart.items || [];
  const total = items.length;
  let filled  = 0;
  items.forEach(it => { if (isConItemFilled(it)) filled++; });
  const pct = total > 0 ? Math.round((filled / total) * 100) : 0;

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt("conSendProgressText", `تم استكمال ${filled} من ${total} منتج`);
  setTxt("conSendProgressPct",  `${pct}%`);
  setTxt("conSendTotalLines",   total);
  setTxt("conSendFilledLines",  filled);
  setTxt("badgeCartConSend",    total);

  const fillEl = document.getElementById("conSendProgressFill");
  if (fillEl) fillEl.style.width = `${pct}%`;
}

function renderConSendView() {
  const container = document.getElementById("conSendCardsList");
  if (!container) return;

  populatePricingMaterialsDatalists();
  const items = state.conSendCart.items || [];
  _conSuggestionsCache.send.clear();

  items.forEach(it => {
    const live = state.inventoryMap.get(it.code);
    if (live) {
      it.oldCode     = live.oldCode || it.oldCode || "-";
      it.desc        = live.desc || it.desc || "";
      it.productName = live.productName || it.productName || "";
      it.size        = live.size || it.size || "";
      it.material    = live.material || it.material || "";
    }
    if (!Array.isArray(it.fabrics)) it.fabrics = [{ name: "", qty: "", unit: "متر" }];
    if (!Array.isArray(it.fibers))  it.fibers  = getDefaultFibersSafe(it);
  });

  if (items.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="background:#f8fafc; border:1px dashed var(--border-color); border-radius:9px;">
        <div class="empty-state-icon">📤</div>
        <div class="empty-state-title">قائمة إرسال الاستهلاكات فارغة حالياً</div>
        <div class="empty-state-sub">ابحث عن منتج بالأعلى أو استخدم زري «➕ إضافة كود» أو «📥 إضافة مجموعة أكواد»، أو اضغط «📤 إرسال استهلاك» من تبويب أصناف المفروشات.</div>
      </div>
    `;
  } else {
    container.innerHTML = items.map((it, idx) => buildConEditableCardHtml("send", it, idx, true, items)).join("");
  }

  updateConSendProgress();
  updateBatchApplyExactButton("send");
}

async function submitDirectConsumptionReport(mode) {
  if (state.isBusy) return;
  hideAlert("conSendAlert");

  const items = state.conSendCart.items || [];
  if (items.length === 0) {
    showAlert("conSendAlert", "قائمة المنتجات فارغة؛ يرجى إضافة منتج مفروشات واحد على الأقل.");
    return;
  }

  const isDraft      = mode === "draft";
  const officerNotes = (document.getElementById("conSendNotes")?.value || "").trim();
  const { payloadItems, errors } = validateAndCollectConItems(items, isDraft);

  if (errors.length > 0) {
    showAlert("conSendAlert", "يرجى مراجعة الملاحظات التالية قبل المتابعة:\n• " + errors.slice(0, 10).join("\n• "));
    return;
  }

  const confirmMsg = isDraft
    ? `حفظ قائمة الاستهلاكات الحالية كمسودة مؤقتة بحالة «جاري العمل» لعدد (${items.length}) منتج؟`
    : `تأكيد اعتماد وإرسال تقرير الاستهلاك المباشر لعدد (${items.length}) منتج إلى قسم التطوير؟`;
  if (!confirm(confirmMsg)) return;

  const btnDraft = document.getElementById("btnSaveConSendDraft");
  const btnDone  = document.getElementById("btnSubmitConSendComplete");
  if (btnDraft) btnDraft.disabled = true;
  if (btnDone)  btnDone.disabled  = true;

  startSteppedLoader("consumptionEntry");
  try {
    const res = await apiPost({
      action:       "createDirectConsumptionReport",
      userName:     state.user.name,
      pin:          state.pin,
      mode:         mode,
      officerNotes: officerNotes,
      items:        payloadItems
    });

    if (!res.ok) {
      if (res.authError) { handleLogout(false); return; }
      showAlert("conSendAlert", res.error || "تعذر إرسال تقرير الاستهلاك.");
      return;
    }

    state.conSendCart.items        = [];
    state.conSendCart.officerNotes = "";
    const notesEl = document.getElementById("conSendNotes");
    if (notesEl) notesEl.value = "";
    saveConSendDraftToStorage();

    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);

    if (!isDraft && res.requestId) {
      openConReportPrintModalById(res.requestId);
    }
  } catch (err) {
    showAlert("conSendAlert", "تعذر الاتصال بالخادم أثناء إرسال تقرير الاستهلاك.");
  } finally {
    if (btnDraft) btnDraft.disabled = false;
    if (btnDone)  btnDone.disabled  = false;
    stopSteppedLoader();
  }
}

function formatConMatCellText(entry, isFiber) {
  if (!entry || !entry.name) return "-";
  const cleanName = isFiber ? normalizeConFiberName(entry.name) : entry.name;
  const qtyStr    = (entry.qty !== undefined && entry.qty !== "") ? roundQty(entry.qty) : "";
  return `${cleanName}\n${qtyStr} ${entry.unit || ""}`.trim();
}

function computeConReportStructure(con) {
  const items    = (con && con.items) ? con.items : [];
  let maxFabrics = 0;
  let maxFibers  = 0;
  let hasNotes   = false;

  items.forEach(it => {
    const fabs = Array.isArray(it.fabrics) ? it.fabrics.filter(f => f && f.name && Number(f.qty) > 0) : [];
    const fibs = Array.isArray(it.fibers)  ? it.fibers.filter(f => f && f.name && Number(f.qty) > 0)  : [];
    if (fabs.length > maxFabrics) maxFabrics = fabs.length;
    if (fibs.length > maxFibers)  maxFibers  = fibs.length;
    if ((it.requesterNote || "").trim() || (it.officerNote || "").trim()) hasNotes = true;
  });

  return { maxFabrics, maxFibers, hasNotes };
}

function openConReportPrintModalById(requestId) {
  const target = (requestId || "").toString().trim();
  const con    = (state.consumptionRequests || []).find(c => (c.requestId || "").trim() === target);
  if (!con) {
    showToast("تعذر العثور على تقرير الاستهلاك المطلوب؛ يرجى الضغط على «مزامنة فورية».", true);
    return;
  }
  openConReportPrintModal(con);
}

function openConReportPrintModal(con) {
  if (!con) return;
  state.currentPrintedConReport = Object.assign({}, con, {
    officer: con.officerName || ""
  });

  const showOld = getDefaultShowOldCode();
  const chkOld  = document.getElementById("chkConShowOldCode");
  if (chkOld) chkOld.checked = showOld;
  toggleDocOldCode("conReportDocContent", showOld);
  updatePdfFolderLabels();

  const meta           = computeConReportStructure(con);
  const items          = con.items || [];
  const totalColsCount = 4 + meta.maxFabrics + meta.maxFibers + (meta.hasNotes ? 1 : 0);

  const docEl = document.getElementById("conReportDocContent");
  if (docEl) docEl.dataset.landscape = totalColsCount > 7 ? "1" : "0";

  const deptEl = document.getElementById("conPrintDeptLabel");
  if (deptEl) deptEl.textContent = "إستهلاكات المفروشات";

  document.getElementById("conPrintId").textContent          = con.requestId;
  document.getElementById("conPrintDivision").textContent    = con.division || "Nefertity";
  document.getElementById("conPrintRequester").textContent   = con.requester || "-";
  document.getElementById("conPrintOfficer").textContent     = con.officerName || "بانتظار التحديد";
  document.getElementById("conPrintRequestAt").textContent   = formatDateTime12h(con.date, con.time) || "-";
  document.getElementById("conPrintCompletedAt").textContent = con.completedAt ? formatStamp12h(con.completedAt) : "-";

  const stEl    = document.getElementById("conPrintStatus");
  let statusCls = "status-progress";
  if (con.status === "تم تحديد الاستهلاك") statusCls = "status-completed";
  stEl.textContent = con.status || "بانتظار تحديد الاستهلاك";
  stEl.className   = `doc-status-pill ${statusCls}`;

  const matColWidth = totalColsCount > 8 ? "11%" : "13%";
  const colTags     = [
    `<col style="width:5%;">`,
    `<col style="width:10%;">`,
    `<col class="col-old-code" style="width:10%;">`,
    `<col style="width:auto;">`
  ];
  const thTags = [
    `<th class="th-nowrap">م</th>`,
    `<th class="th-nowrap">كود المنتج</th>`,
    `<th class="th-nowrap col-old-code">كود المنتج القديم</th>`,
    `<th>الوصف</th>`
  ];

  for (let i = 1; i <= meta.maxFabrics; i++) {
    colTags.push(`<col style="width:${matColWidth};">`);
    thTags.push(`<th class="th-nowrap">قماش ${i}</th>`);
  }
  for (let i = 1; i <= meta.maxFibers; i++) {
    colTags.push(`<col style="width:${matColWidth};">`);
    thTags.push(`<th class="th-nowrap">فايبر ${i}</th>`);
  }
  if (meta.hasNotes) {
    colTags.push(`<col style="width:14%;">`);
    thTags.push(`<th>ملاحظات</th>`);
  }

  const colGroupHtml = colTags.join("");
  document.getElementById("conPrintColGroup").innerHTML     = colGroupHtml;
  document.getElementById("conPrintLastColGroup").innerHTML = colGroupHtml;
  document.getElementById("conPrintThead").innerHTML        = `<tr>${thTags.join("")}</tr>`;

  const rowsHtml = items.map((it, idx) => {
    const fabs = Array.isArray(it.fabrics) ? it.fabrics.filter(f => f && f.name && Number(f.qty) > 0) : [];
    const fibs = Array.isArray(it.fibers)  ? it.fibers.filter(f => f && f.name && Number(f.qty) > 0)  : [];

    let matCells = "";
    for (let i = 0; i < meta.maxFabrics; i++) {
      const f = fabs[i];
      matCells += f
        ? `<td style="text-align:center; line-height:1.45; font-size:11.2px;"><strong dir="auto" style="color:var(--primary-blue); unicode-bidi:isolate; display:inline-block;">${escapeHtml(f.name)}</strong><div style="color:var(--primary-red); font-weight:800;"><span class="serial-ltr">${roundQty(f.qty)}</span> ${escapeHtml(f.unit || "متر")}</div></td>`
        : `<td style="text-align:center; color:var(--text-muted);">-</td>`;
    }
    for (let i = 0; i < meta.maxFibers; i++) {
      const f = fibs[i];
      matCells += f
        ? `<td style="text-align:center; line-height:1.45; font-size:11.2px;"><strong dir="auto" style="color:var(--accent-teal); unicode-bidi:isolate; display:inline-block;">${escapeHtml(normalizeConFiberName(f.name))}</strong><div style="color:var(--primary-blue); font-weight:800;"><span class="serial-ltr">${roundQty(f.qty)}</span> ${escapeHtml(f.unit || "كيلو")}</div></td>`
        : `<td style="text-align:center; color:var(--text-muted);">-</td>`;
    }

    let noteCell = "";
    if (meta.hasNotes) {
      const parts = [];
      if ((it.requesterNote || "").trim()) parts.push(`الطلب: ${it.requesterNote.trim()}`);
      if ((it.officerNote || "").trim())   parts.push(it.officerNote.trim());
      noteCell = `<td style="text-align:center; font-size:11px; line-height:1.45;">${parts.length > 0 ? escapeHtml(parts.join("\n")) : "-"}</td>`;
    }

    return `
      <tr>
        <td class="doc-seq">${idx + 1}</td>
        <td class="doc-num" style="color:var(--primary-blue);">${escapeHtml(it.code)}</td>
        <td class="doc-num col-old-code" style="color:var(--text-muted);">${escapeHtml(it.oldCode || "-")}</td>
        <td class="doc-desc">${escapeHtml(it.desc)}</td>
        ${matCells}
        ${noteCell}
      </tr>
    `;
  });

  renderSplitTableItems("conPrintItemsBody", "conPrintLastItemBody", rowsHtml);
  renderDocNumberedNotes("conPrintNotesWrap", "conPrintNotesList", [con.requesterNotes || "", con.officerNotes || ""]);
  renderSafeQRCode("conPrintQrContainer");
  document.getElementById("conReportPrintModal").style.display = "flex";
}

function buildConReportExportConfig(con, showOldCode) {
  const meta    = computeConReportStructure(con);
  const items   = con.items || [];
  const columns = [
    { header: "م",          key: "idx",  width: 6,  pdfWidth: 30, align: "center", bold: true },
    { header: "كود المنتج", key: "code", width: 15, pdfWidth: 64, align: "center", bold: true }
  ];
  if (showOldCode) {
    columns.push({ header: "كود المنتج القديم", key: "oldCode", width: 15, pdfWidth: 64, align: "center" });
  }
  columns.push({ header: "الوصف", key: "desc", width: 38, pdfWidth: "*", align: "right" });

  for (let i = 1; i <= meta.maxFabrics; i++) {
    columns.push({ header: `قماش ${i}`, key: `fab_${i}`, width: 18, pdfWidth: 84, align: "center" });
  }
  for (let i = 1; i <= meta.maxFibers; i++) {
    columns.push({ header: `فايبر ${i}`, key: `fib_${i}`, width: 17, pdfWidth: 78, align: "center" });
  }
  if (meta.hasNotes) {
    columns.push({ header: "ملاحظات", key: "itemNotes", width: 22, pdfWidth: 92, align: "center" });
  }

  const rows = items.map((it, idx) => {
    const fabs = Array.isArray(it.fabrics) ? it.fabrics.filter(f => f && f.name && Number(f.qty) > 0) : [];
    const fibs = Array.isArray(it.fibers)  ? it.fibers.filter(f => f && f.name && Number(f.qty) > 0)  : [];
    const r    = {
      idx:     idx + 1,
      code:    it.code,
      oldCode: it.oldCode || "-",
      desc:    it.desc
    };
    for (let i = 1; i <= meta.maxFabrics; i++) {
      r[`fab_${i}`] = formatConMatCellText(fabs[i - 1], false);
    }
    for (let i = 1; i <= meta.maxFibers; i++) {
      r[`fib_${i}`] = formatConMatCellText(fibs[i - 1], true);
    }
    if (meta.hasNotes) {
      const parts = [];
      if ((it.requesterNote || "").trim()) parts.push(`الطلب: ${it.requesterNote.trim()}`);
      if ((it.officerNote || "").trim())   parts.push(it.officerNote.trim());
      r.itemNotes = parts.length > 0 ? parts.join("\n") : "-";
    }
    return r;
  });

  return {
    fileNameBase:   `MEi_Consumption_${con.requestId}`,
    sheetName:      "تقرير الاستهلاك",
    deptLabel:      "إستهلاكات المفروشات",
    docTitle:       "تقرير استهلاك",
    docId:          con.requestId,
    orientation:    columns.length > 7 ? "landscape" : "portrait",
    rightAccentHex: "#881337",
    rightInfoRows: [
      { label: "القسم",             value: con.division || "Nefertity" },
      { label: "مقدم الطلب",        value: con.requester || "-", emphasis: true },
      { label: "مسؤول الاستهلاكات", value: con.officerName || "بانتظار التحديد" }
    ],
    leftInfoRows: [
      { label: "توقيت الطلب",    value: formatDateTime12h(con.date, con.time) || "-" },
      { label: "توقيت الاعتماد", value: con.completedAt ? formatStamp12h(con.completedAt) : "-" },
      { label: "حالة التقرير",   value: con.status || "-" }
    ],
    notesList:     [con.requesterNotes || "", con.officerNotes || ""],
    columns:       columns,
    rows:          rows,
    isConsumption: true,
    linesCount:    items.length,
    signatures:    ["مقدم الطلب", "مسؤول الاستهلاكات", "العضو المنتدب التنفيذي"]
  };
}

function saveCurrentConReportPdf() {
  const con = state.currentPrintedConReport;
  if (!con) {
    showToast("لا يوجد تقرير استهلاك مفتوح للحفظ حالياً.", true);
    return;
  }
  const chk     = document.getElementById("chkConShowOldCode");
  const showOld = chk ? Boolean(chk.checked) : getDefaultShowOldCode();
  const cfg     = buildConReportExportConfig(con, showOld);
  generateOfficialDocPdf(Object.assign({}, cfg, { fileName: `${cfg.fileNameBase}.pdf` }));
}

function saveConReportByIdPdf(requestId) {
  const target = (requestId || "").toString().trim();
  const con    = (state.consumptionRequests || []).find(c => (c.requestId || "").trim() === target);
  if (!con) {
    showToast("تعذر العثور على تقرير الاستهلاك المطلوب.", true);
    return;
  }
  const cfg = buildConReportExportConfig(con, getDefaultShowOldCode());
  generateOfficialDocPdf(Object.assign({}, cfg, { fileName: `${cfg.fileNameBase}.pdf` }));
}

function exportCurrentConReportExcel() {
  if (!state.currentPrintedConReport) return;
  const chk     = document.getElementById("chkConShowOldCode");
  const showOld = chk ? Boolean(chk.checked) : getDefaultShowOldCode();
  exportConReportToExcel(state.currentPrintedConReport, showOld);
}

function exportConReportByIdExcel(requestId) {
  const target = (requestId || "").toString().trim();
  const con    = (state.consumptionRequests || []).find(c => (c.requestId || "").trim() === target);
  if (con) exportConReportToExcel(con, getDefaultShowOldCode());
}

function exportConReportToExcel(con, showOldCode) {
  const useOld = (showOldCode === undefined) ? getDefaultShowOldCode() : Boolean(showOldCode);
  const cfg    = buildConReportExportConfig(con, useOld);
  exportOfficialDocExcel(Object.assign({}, cfg, { fileName: `${cfg.fileNameBase}.xlsx` }));
}