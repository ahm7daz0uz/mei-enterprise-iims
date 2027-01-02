let _lastArchDropSig = "";
let _loadingChartJs  = false;

function onInvSearchInput(immediate) {
  state.invPage = 1;
  if (immediate === true || typeof debounceUi !== "function") {
    renderInventory();
  } else {
    debounceUi("invSearch", renderInventory, 180);
  }
}

function setInvFilter(filter) {
  state.invFilter = filter;
  state.invPage   = 1;
  document.querySelectorAll("#tab-inventory .pill-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.filter === filter);
  });
  renderInventory();
}

function toggleInvSort(col) {
  if (!col) return;
  if (state.invSortCol === col) {
    if (state.invSortDir === "asc") state.invSortDir = "desc";
    else {
      state.invSortCol = "";
      state.invSortDir = "asc";
    }
  } else {
    state.invSortCol = col;
    state.invSortDir = (col === "qty" || col === "costEgp" || col === "initialSalePrice") ? "desc" : "asc";
  }
  state.invPage = 1;
  renderInventory();
}

function updateInvSortHeadersUI() {
  document.querySelectorAll("#tab-inventory th.sortable-th").forEach(th => {
    const col    = th.dataset.sort || "";
    const ind    = th.querySelector(".sort-ind");
    const active = Boolean(state.invSortCol && state.invSortCol === col);
    th.classList.toggle("sort-active", active);
    if (ind) {
      ind.textContent = active ? (state.invSortDir === "asc" ? " ▲" : " ▼") : "";
    }
  });
}

function changeInvPageSize(rawVal) {
  const num = parseInt(rawVal, 10);
  if (!isNaN(num) && num >= 10 && num <= 500) {
    state.invPageSize = num;
    state.invPage     = 1;
    renderInventory();
  }
}

function toggleInvRowSelect(code, checked) {
  if (!code) return;
  if (checked) state.invSelectedCodes.add(code);
  else state.invSelectedCodes.delete(code);
  syncInvSelectAllCheckbox();
  updateInvBatchBar();
}

function toggleInvSelectAll(checked) {
  const boxes = document.querySelectorAll("#invTableBody .inv-row-chk");
  boxes.forEach(cb => {
    cb.checked = Boolean(checked);
    const code = cb.dataset.code || "";
    if (!code) return;
    if (checked) state.invSelectedCodes.add(code);
    else state.invSelectedCodes.delete(code);
  });
  updateInvBatchBar();
}

function syncInvSelectAllCheckbox() {
  const selectAll = document.getElementById("chkInvSelectAll");
  if (!selectAll) return;
  const boxes = Array.from(document.querySelectorAll("#invTableBody .inv-row-chk"));
  if (boxes.length === 0) {
    selectAll.checked       = false;
    selectAll.indeterminate = false;
    return;
  }
  const checkedCnt        = boxes.filter(b => b.checked).length;
  selectAll.checked       = checkedCnt === boxes.length;
  selectAll.indeterminate = checkedCnt > 0 && checkedCnt < boxes.length;
}

function clearInvSelection() {
  state.invSelectedCodes.clear();
  document.querySelectorAll("#invTableBody .inv-row-chk").forEach(cb => { cb.checked = false; });
  const selectAll = document.getElementById("chkInvSelectAll");
  if (selectAll) {
    selectAll.checked       = false;
    selectAll.indeterminate = false;
  }
  updateInvBatchBar();
}

function updateInvBatchBar() {
  const bar     = document.getElementById("invBatchBar");
  const cntEl   = document.getElementById("invBatchCount");
  const actsEl  = document.getElementById("invBatchActions");
  if (!bar || !cntEl || !actsEl) return;

  const validCodes = [];
  state.invSelectedCodes.forEach(c => {
    if (state.inventoryMap.has(c)) validCodes.push(c);
  });
  if (validCodes.length !== state.invSelectedCodes.size) {
    state.invSelectedCodes = new Set(validCodes);
  }

  const count = state.invSelectedCodes.size;
  if (count === 0) {
    bar.style.display = "none";
    return;
  }

  cntEl.textContent = count;
  const p    = state.permissions || {};
  const btns = [];

  if (p.department === "CONSUMPTION") {
    if (p.canSubmitDirectConsumption) {
      btns.push(`<button type="button" class="btn btn-con btn-sm" onclick="sendSelectedInvTo('CON_SEND')">📤 إرسال للاستهلاك المباشر</button>`);
    }
  } else if (p.department === "SALES") {
    if (p.canCreateInvoices) {
      btns.push(`<button type="button" class="btn btn-purple btn-sm" onclick="sendSelectedInvTo('INV')">🧾 إرسال للفاتورة</button>`);
    }
    if (p.canCreatePriceRequests) {
      btns.push(`<button type="button" class="btn btn-teal btn-sm" onclick="sendSelectedInvTo('PRQ')">🏷️ إرسال لعرض الأسعار</button>`);
    }
  } else if (p.department === "FINANCE") {
    if (p.canCreateBillingRequests) {
      btns.push(`<button type="button" class="btn btn-warning btn-sm" onclick="sendSelectedInvTo('BREQ')">📨 لطلب الفوترة</button>`);
    }
    if (p.canCreatePriceRequests) {
      btns.push(`<button type="button" class="btn btn-teal btn-sm" onclick="sendSelectedInvTo('PRQ')">🏷️ لعرض الأسعار</button>`);
    }
  } else {
    if (p.canWarehouseOps) {
      btns.push(`<button type="button" class="btn btn-danger btn-sm" onclick="sendSelectedInvTo('OUT')">📤 لإذن تسليم</button>`);
      btns.push(`<button type="button" class="btn btn-success btn-sm" onclick="sendSelectedInvTo('IN')">📥 لإضافة / مرتجع</button>`);
    }
    if (p.canCreateInvoices) {
      btns.push(`<button type="button" class="btn btn-purple btn-sm" onclick="sendSelectedInvTo('INV')">🧾 للفاتورة</button>`);
    }
    if (p.canCreatePriceRequests) {
      btns.push(`<button type="button" class="btn btn-teal btn-sm" onclick="sendSelectedInvTo('PRQ')">🏷️ لعرض الأسعار</button>`);
    }
    if (p.canCreateBillingRequests) {
      btns.push(`<button type="button" class="btn btn-warning btn-sm" onclick="sendSelectedInvTo('BREQ')">📨 لطلب الفوترة</button>`);
    }
    if (p.canCreateConsumptionRequests) {
      btns.push(`<button type="button" class="btn btn-con btn-sm" onclick="sendSelectedInvTo('CON')">🧵 لطلب استهلاك</button>`);
    }
    if (p.canSubmitDirectConsumption) {
      btns.push(`<button type="button" class="btn btn-primary btn-sm" onclick="sendSelectedInvTo('CON_SEND')">📤 إرسال استهلاك</button>`);
    }
  }

  if (btns.length === 0) {
    bar.style.display = "none";
    return;
  }

  actsEl.innerHTML  = btns.join("");
  bar.style.display = "flex";
}

function sendSelectedInvTo(target) {
  const codes = Array.from(state.invSelectedCodes).filter(c => state.inventoryMap.has(c));
  if (codes.length === 0) {
    showToast("يرجى تحديد صنف واحد على الأقل أولاً.", true);
    return;
  }

  let res       = { added: 0, skipped: [] };
  let targetTab = "inventory";

  if (target === "CON" || target === "CON_SEND") {
    const nefCodes = codes.filter(c => {
      const it = state.inventoryMap.get(c);
      return it && it.division === "Nefertity";
    });
    if (nefCodes.length === 0) {
      showToast("الأصناف المحددة لا تحتوي على منتجات مفروشات (Nefertity).", true);
      return;
    }
    const items = nefCodes.map(c => ({ code: c, requesterNote: "" }));
    if (target === "CON" && typeof addBulkItemsToConCart === "function") {
      res       = addBulkItemsToConCart(items);
      targetTab = "consumption";
    } else if (target === "CON_SEND" && typeof addBulkItemsToConSendCart === "function") {
      res       = addBulkItemsToConSendCart(items);
      targetTab = "con-send";
    }
  } else {
    const items = codes.map(c => ({ code: c, qty: 1 }));
    if ((target === "OUT" || target === "IN") && typeof addBulkItemsToPermitCart === "function") {
      res       = addBulkItemsToPermitCart(target, items);
      targetTab = target === "OUT" ? "out" : "in";
    } else if (target === "INV" && typeof addBulkItemsToInvoiceCart === "function") {
      res       = addBulkItemsToInvoiceCart(items);
      targetTab = "invoicing";
    } else if (target === "PRQ" && typeof addBulkItemsToPrqCart === "function") {
      res       = addBulkItemsToPrqCart(items);
      targetTab = "price-reqs";
    } else if (target === "BREQ" && typeof addBulkItemsToBreqCart === "function") {
      res       = addBulkItemsToBreqCart(items);
      targetTab = "fin-billing-req";
    }
  }

  clearInvSelection();
  switchTab(targetTab);
  if (res.skipped && res.skipped.length > 0) {
    showToast(`تم إرسال (${res.added}) صنف، وتم تجاوز (${res.skipped.length}) لعدم كفاية الرصيد أو وجود ملاحظة.`, true);
  } else {
    showToast(`تم إرسال (${res.added}) صنف محدد إلى القائمة بنجاح.`);
  }
}

function formatOldCodeCellHtml(oldCode) {
  const clean = (oldCode || "").toString().trim();
  if (!clean || clean === "-") return `<span style="color:var(--text-muted);">-</span>`;
  const parts = clean.split(/[\s,،\/]+/).map(s => s.trim()).filter(Boolean);
  if (parts.length <= 1) {
    const safe = escapeAttr(clean);
    return `<span class="old-code-single" title="اضغط لنسخ الكود القديم" onclick="copyTextToClipboard('${safe}', 'الكود القديم')">${escapeHtml(clean)}</span>`;
  }
  return `<div class="old-code-multi">${parts.map(p => `<span class="old-code-chip" title="اضغط لنسخ الكود" onclick="copyTextToClipboard('${escapeAttr(p)}', 'الكود القديم')">${escapeHtml(p)}</span>`).join("")}</div>`;
}

function getInventoryConsumptionData(code) {
  const rec = (state.consumptionsByCode && code) ? state.consumptionsByCode[code] : null;
  if (!rec) return { fabrics: [], fibers: [] };
  const fabrics = Array.isArray(rec.fabrics)
    ? rec.fabrics.filter(f => f && (f.name || "").trim() && Number(f.qty) > 0)
    : [];
  const fibers = Array.isArray(rec.fibers)
    ? rec.fibers
        .filter(f => f && (f.name || "").trim() && Number(f.qty) > 0)
        .map(f => ({
          name: typeof normalizeFiberLabelClient === "function" ? normalizeFiberLabelClient(f.name) : f.name,
          qty:  f.qty,
          unit: f.unit || "كيلو"
        }))
    : [];
  return { fabrics, fibers };
}

function hasInventoryConsumption(code) {
  const data = getInventoryConsumptionData(code);
  return data.fabrics.length > 0 || data.fibers.length > 0;
}

function renderInventoryConsumptionCell(item) {
  if (!item || item.division !== "Nefertity") {
    return `<td class="inv-con-cell"><span class="inv-con-empty">-</span></td>`;
  }
  const data = getInventoryConsumptionData(item.code);
  if (data.fabrics.length === 0 && data.fibers.length === 0) {
    return `<td class="inv-con-cell"><span class="inv-con-empty">غير مسجل</span></td>`;
  }

  const rows = [];
  data.fabrics.forEach(f => {
    rows.push(`
      <div class="inv-con-row">
        <span class="inv-con-name" dir="auto">${escapeHtml(f.name)}</span>
        <span class="inv-con-val" dir="rtl"><span class="serial-ltr">${roundQty(f.qty)}</span> ${escapeHtml(f.unit || "متر")}</span>
      </div>
    `);
  });
  data.fibers.forEach(f => {
    rows.push(`
      <div class="inv-con-row is-fiber">
        <span class="inv-con-name" dir="auto">${escapeHtml(f.name)}</span>
        <span class="inv-con-val" dir="rtl"><span class="serial-ltr">${roundQty(f.qty)}</span> ${escapeHtml(f.unit || "كيلو")}</span>
      </div>
    `);
  });

  return `<td class="inv-con-cell"><div class="inv-con-list">${rows.join("")}</div></td>`;
}

function formatInventoryConsumptionPlainText(item) {
  if (!item || item.division !== "Nefertity") return "-";
  const data  = getInventoryConsumptionData(item.code);
  const lines = [];
  data.fabrics.forEach(f => lines.push(`${f.name}: ${roundQty(f.qty)} ${f.unit || "متر"}`));
  data.fibers.forEach(f  => lines.push(`${f.name}: ${roundQty(f.qty)} ${f.unit || "كيلو"}`));
  return lines.length > 0 ? lines.join("\n") : "غير مسجل";
}

function getFilteredInventory() {
  const rawQ       = (document.getElementById("invSearch")?.value || "").trim().toLowerCase();
  const tokens     = rawQ ? rawQ.split(/\s+/).filter(Boolean) : [];
  const divFilter  = document.getElementById("invDivisionFilter")?.value || "";
  const threshold  = state.settings.lowStockThreshold || 5;
  const showConCol = typeof shouldShowInventoryConsumptionCol === "function" && shouldShowInventoryConsumptionCol();

  const list = (state.inventory || []).filter(item => {
    if (divFilter && item.division !== divFilter) return false;
    if (state.invFilter === "inStock"  && item.qty <= 0) return false;
    if (state.invFilter === "byQty"    && item.qty <= 0) return false;
    if (state.invFilter === "low"      && !(item.qty > 0 && item.qty <= threshold)) return false;
    if (state.invFilter === "zero"     && item.qty > 0) return false;
    if (state.invFilter === "unpriced" && !(item.qty > 0 && !item.hasPrice)) return false;
    if (state.invFilter === "hasCon"   && !(item.division === "Nefertity" && hasInventoryConsumption(item.code))) return false;
    if (state.invFilter === "noCon"    && !(item.division === "Nefertity" && !hasInventoryConsumption(item.code))) return false;
    if (tokens.length === 0) return true;
    const baseHay = item._searchHay || `${item.code} ${item.oldCode} ${item.desc}`.toLowerCase();
    if (tokens.every(t => baseHay.includes(t))) return true;
    if (showConCol && item.division === "Nefertity") {
      const cData = getInventoryConsumptionData(item.code);
      if (cData.fabrics.length > 0 || cData.fibers.length > 0) {
        const fullHay = `${baseHay} ${cData.fabrics.map(f => f.name).join(" ")} ${cData.fibers.map(f => f.name).join(" ")}`.toLowerCase();
        return tokens.every(t => fullHay.includes(t));
      }
    }
    return false;
  });

  if (state.invSortCol) {
    const col = state.invSortCol;
    const dir = state.invSortDir === "desc" ? -1 : 1;
    list.sort((a, b) => {
      if (col === "qty" || col === "costEgp" || col === "initialSalePrice") {
        return ((Number(a[col]) || 0) - (Number(b[col]) || 0)) * dir;
      }
      const va = (a[col] || "").toString();
      const vb = (b[col] || "").toString();
      return va.localeCompare(vb, "ar", { numeric: true }) * dir;
    });
  } else if (state.invFilter === "byQty") {
    list.sort((a, b) => (Number(b.qty) || 0) - (Number(a.qty) || 0));
  }

  return list;
}

function renderInventory() {
  const q           = (document.getElementById("invSearch")?.value || "").trim().toLowerCase();
  const filtered    = getFilteredInventory();
  const threshold   = state.settings.lowStockThreshold || 5;
  const p           = state.permissions;
  const showFinInit = shouldShowFinanceInitialPriceCol();
  const showConCol  = typeof shouldShowInventoryConsumptionCol === "function" && shouldShowInventoryConsumptionCol();

  updateDynamicColumnHeaders();
  updateInvSortHeadersUI();

  const pageSizeSel = document.getElementById("invPageSizeSelect");
  if (pageSizeSel && Number(pageSizeSel.value) !== state.invPageSize) {
    pageSizeSel.value = String(state.invPageSize);
  }

  if (q && q !== "-") {
    const exactOldMatches = state.inventory.filter(it => (it.oldCode || "").toLowerCase() === q);
    if (exactOldMatches.length > 1) {
      showAlert(
        "oldCodeDupAlert",
        `تنبيه: كود المنتج القديم (${q}) مرتبط بعدد (${exactOldMatches.length}) أصناف مختلفة؛ يرجى اختيار كود المنتج الدقيق قبل التنفيذ.`
      );
    } else {
      hideAlert("oldCodeDupAlert");
    }
  } else {
    hideAlert("oldCodeDupAlert");
  }

  document.getElementById("invFilteredCount").textContent = filtered.length.toLocaleString("en-US");
  const totalPages = Math.max(1, Math.ceil(filtered.length / state.invPageSize));
  if (state.invPage > totalPages) state.invPage = totalPages;

  const start   = (state.invPage - 1) * state.invPageSize;
  const slice   = filtered.slice(start, start + state.invPageSize);
  const tbody   = document.getElementById("invTableBody");
  const colSpan = 7 + (p.canSeeCost ? 1 : 0) + (showFinInit ? 1 : 0) + (showConCol ? 1 : 0);

  if (slice.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      colSpan,
      "📦",
      "لا توجد أصناف مطابقة لمعايير البحث أو التصفية الحالية",
      "جرّب تغيير الفلتر المحدد أو تعديل كلمات البحث بالأعلى."
    );
  } else {
    tbody.innerHTML = slice.map(item => {
      const badgeCls   = item.qty <= 0 ? "qty-zero" : (item.qty <= threshold ? "qty-low" : "qty-ok");
      const safeCode   = escapeAttr(item.code);
      const isSelected = state.invSelectedCodes.has(item.code);
      const itemHasCon = (item.division === "Nefertity") && hasInventoryConsumption(item.code);

      const costCell = p.canSeeCost
        ? `<td style="text-align:center; font-weight:700; color:${item.costEgp > 0 ? "var(--primary-blue)" : "var(--warning)"}; direction:ltr;">${item.costEgp > 0 ? formatMoney(item.costEgp) : "غير مسعر"}</td>`
        : "";

      const finInitCell = showFinInit
        ? `<td style="text-align:center; font-weight:800; color:${(item.initialSalePrice || 0) > 0 ? "var(--accent-teal)" : "var(--warning)"}; direction:ltr;">${(item.initialSalePrice || 0) > 0 ? formatMoney(item.initialSalePrice) : "غير مسعر"}</td>`
        : "";

      const conCell = showConCol ? renderInventoryConsumptionCell(item) : "";

      let primaryBtn  = "";
      const moreItems = [];

      if (p.department === "SALES" && p.canCreateInvoices) {
        primaryBtn = `<button type="button" class="btn btn-purple btn-xs" onclick="quickAddToInvoice('${safeCode}')">🧾 للفاتورة</button>`;
        if (p.canCreatePriceRequests) {
          moreItems.push({ icon: "🏷️", label: "إضافة لعرض الأسعار", onClick: () => quickAddToPriceReq(item.code) });
        }
      } else if (p.department === "FINANCE") {
        const finBtns = [];
        if (p.canCreateBillingRequests) {
          finBtns.push(`<button type="button" class="btn btn-warning btn-xs" onclick="quickAddToBreq('${safeCode}')">📨 لطلب الفوترة</button>`);
        }
        if (p.canCreatePriceRequests) {
          finBtns.push(`<button type="button" class="btn btn-teal btn-xs" onclick="quickAddToPriceReq('${safeCode}')">🏷️ لعرض الأسعار</button>`);
        }
        primaryBtn = finBtns.join("");
      } else if (p.department === "CONSUMPTION") {
        if (p.canSubmitDirectConsumption && item.division === "Nefertity") {
          primaryBtn = itemHasCon
            ? `<button type="button" class="btn btn-con-edit btn-xs" onclick="quickAddToConSend('${safeCode}')">✏️ تعديل استهلاك</button>`
            : `<button type="button" class="btn btn-con btn-xs" onclick="quickAddToConSend('${safeCode}')">📤 إرسال استهلاك</button>`;
        } else {
          primaryBtn = `<span style="color:var(--text-muted); font-size:11.5px; font-weight:700;">للعرض فقط</span>`;
        }
      } else if (p.canWarehouseOps) {
        primaryBtn = item.qty > 0
          ? `<button type="button" class="btn btn-danger btn-xs" onclick="quickAddToPermit('${safeCode}', 'OUT')">📤 تسليم</button>`
          : `<button type="button" class="btn btn-success btn-xs" onclick="quickAddToPermit('${safeCode}', 'IN')">📥 إضافة</button>`;
        if (item.qty > 0) {
          moreItems.push({ icon: "📥", label: "إضافة / مرتجع", cls: "item-success", onClick: () => quickAddToPermit(item.code, "IN") });
        }
        if (p.canCreateInvoices) {
          moreItems.push({ icon: "🧾", label: "إضافة للفاتورة", onClick: () => quickAddToInvoice(item.code) });
        }
        if (p.canCreateBillingRequests) {
          moreItems.push({ icon: "📨", label: "إضافة لطلب الفوترة", onClick: () => quickAddToBreq(item.code) });
        }
        if (p.canCreatePriceRequests) {
          moreItems.push({ icon: "🏷️", label: "إضافة لعرض الأسعار", onClick: () => quickAddToPriceReq(item.code) });
        }
        if (p.canCreateConsumptionRequests && item.division === "Nefertity") {
          moreItems.push({ icon: "🧵", label: "إضافة لطلب الاستهلاك", onClick: () => quickAddToCon(item.code) });
        }
        if (p.canSubmitDirectConsumption && item.division === "Nefertity") {
          moreItems.push({
            icon: itemHasCon ? "✏️" : "📤",
            label: itemHasCon ? "تعديل استهلاك مباشر" : "إرسال استهلاك مباشر",
            onClick: () => quickAddToConSend(item.code)
          });
        }
        if (p.canViewWarehouseLogs) {
          moreItems.push({ icon: "📋", label: "كارت حركة الصنف", onClick: () => openItemCard(item.code) });
        }
        if (p.canStockAdjust) {
          moreItems.push({ divider: true });
          moreItems.push({ icon: "⚖️", label: "تسوية جردية", onClick: () => openStockAdjModal(item.code) });
        }
      } else if (p.canViewWarehouseLogs) {
        primaryBtn = `<button type="button" class="btn btn-outline btn-xs" onclick="openItemCard('${safeCode}')">📋 الكارت</button>`;
      }

      const actionsCellHtml = renderActionMenuCell(primaryBtn, `inv_${item.code}`, moreItems);

      return `
        <tr class="${isSelected ? "row-selected" : ""}">
          <td style="text-align:center;">
            <input type="checkbox" class="inv-row-chk" data-code="${safeCode}" ${isSelected ? "checked" : ""} onchange="toggleInvRowSelect('${safeCode}', this.checked)">
          </td>
          <td class="code-cell">
            <div class="code-copy-wrap">
              <span>${escapeHtml(item.code)}</span>
              <button type="button" class="copy-mini-btn" title="نسخ كود المنتج" onclick="copyTextToClipboard('${safeCode}', 'كود المنتج'); event.stopPropagation();">📋</button>
            </div>
          </td>
          <td class="old-code-cell">${formatOldCodeCellHtml(item.oldCode)}</td>
          <td style="text-align:center;">${renderDivisionBadge(item.division)}</td>
          <td class="desc-cell">${escapeHtml(item.desc)}</td>
          ${costCell}
          ${finInitCell}
          <td style="text-align:center;"><span class="qty-badge ${badgeCls}">${item.qty}</span></td>
          ${conCell}
          <td style="text-align:center;">${actionsCellHtml}</td>
        </tr>
      `;
    }).join("");
  }

  document.getElementById("invPageInfo").textContent = `صفحة ${state.invPage} من ${totalPages}`;
  document.getElementById("btnPrevPage").disabled    = state.invPage <= 1;
  document.getElementById("btnNextPage").disabled    = state.invPage >= totalPages;
  syncInvSelectAllCheckbox();
  updateInvBatchBar();
}

function changeInvPage(delta) {
  state.invPage += delta;
  renderInventory();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function handleInvSearchKey(e) {
  if (e.key !== "Enter") return;
  const q = e.target.value.trim();
  if (q && state.inventoryMap.has(q) && state.permissions.canViewWarehouseLogs) {
    openItemCard(q);
  }
}

function quickAddToPermit(code, kind) {
  switchTab(kind === "OUT" ? "out" : "in");
  selectPermitItem(kind, code);
  const qtyEl = document.getElementById(kind === "OUT" ? "outSelQty" : "inSelQty");
  if (qtyEl) qtyEl.focus();
}

function openItemCard(code) {
  const item = state.inventoryMap.get(code);
  if (!item) return;

  document.getElementById("itemCardSummary").innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:8px;">
      <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
        <span style="font-size:16px; font-weight:800; color:var(--primary-blue);">كود المنتج: ${escapeHtml(item.code)}</span>
        <span style="font-size:13.5px; color:var(--text-muted); font-weight:700;">قديم: ${escapeHtml(item.oldCode)}</span>
        ${renderDivisionBadge(item.division)}
      </div>
      <span class="qty-badge ${item.qty > 0 ? "qty-ok" : "qty-zero"}" style="font-size:15px;">الرصيد المتاح حالياً: ${item.qty}</span>
    </div>
    <div style="font-size:13.5px; line-height:1.6;">${escapeHtml(item.desc)}</div>
  `;

  const history = (state.logs || []).filter(l => l.code === code);
  const tbody   = document.getElementById("itemCardHistoryBody");

  if (history.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(8, "📋", "لا توجد حركات مسجلة لهذا الصنف حتى الآن", "");
  } else {
    tbody.innerHTML = history.map(h => {
      const deltaColor = h.delta < 0 ? "var(--primary-red)" : "var(--success)";
      const deltaText  = h.delta > 0 ? `+${h.delta}` : `${h.delta}`;
      return `
        <tr style="${h.status === "تم عكسه" ? "opacity:0.55; text-decoration:line-through;" : ""}">
          <td class="code-cell">${escapeHtml(h.permitId)}</td>
          <td><span class="qty-badge ${getPermitBadgeClass(h.permitId)}" style="font-size:11.5px;">${escapeHtml(h.typeLabel)}</span></td>
          <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(h.date, h.time))}</td>
          <td>${escapeHtml(h.entity)}</td>
          <td>${escapeHtml(h.staff)}</td>
          <td style="text-align:center;">${h.beforeQty}</td>
          <td style="text-align:center; font-weight:800; color:${deltaColor}; direction:ltr;">${deltaText}</td>
          <td style="text-align:center; font-weight:800;">${h.afterQty}</td>
        </tr>
      `;
    }).join("");
  }

  document.getElementById("itemCardModal").style.display = "flex";
}

function isWhPendingStatus(s)  { return s === "بانتظار التسليم من المخازن" || s === "بانتظار الصرف من المخازن"; }
function isWhApprovedStatus(s) { return s === "تم التسليم من المخازن" || s === "تم الصرف من المخازن"; }
function isWhRejectedStatus(s) { return s === "تم رفض التسليم" || s === "تم رفض الصرف"; }

function renderWarehouseOrders() {
  const q         = (document.getElementById("whOrdersSearch")?.value || "").trim().toLowerCase();
  const filter    = document.getElementById("whOrdersFilterStatus")?.value || "pending";
  const divFilter = document.getElementById("whOrdersFilterDiv")?.value || "";

  const list = (state.warehouseOrders || []).filter(o => {
    if (divFilter && o.division !== divFilter) return false;
    if (filter === "pending"  && (!isWhPendingStatus(o.warehouseStatus) || o.status === "ملغاة")) return false;
    if (filter === "approved" && !isWhApprovedStatus(o.warehouseStatus)) return false;
    if (filter === "rejected" && !isWhRejectedStatus(o.warehouseStatus)) return false;
    if (q) {
      const itemsText = (o.items || []).map(i => `${i.code} ${i.oldCode} ${i.desc}`).join(" ");
      const hay = `${o.linkedOutId} ${o.invoiceId} ${o.customer} ${o.issuer} ${o.invoiceType || ""} ${itemsText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  document.getElementById("whOrdersSummaryText").textContent = `إجمالي الطلبات المعروضة: ${list.length} طلب`;
  const tbody = document.getElementById("whOrdersBody");

  if (list.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      9,
      "🔔",
      "لا توجد طلبات تسليم مطابقة للحالة المحددة حالياً",
      "ستظهر هنا تلقائياً جميع أذونات التسليم الموجهة من إدارة المبيعات فور إصدار الفواتير."
    );
    return;
  }

  tbody.innerHTML = list.map(o => {
    const safeInvId   = escapeAttr(o.invoiceId);
    const safeOutId   = escapeAttr(o.linkedOutId || "");
    const totalPieces = roundQty((o.items || []).reduce((s, it) => s + (Number(it.qty) || 0), 0));
    const isPending   = isWhPendingStatus(o.warehouseStatus) && o.status !== "ملغاة";
    const isCanceled  = o.status === "ملغاة";

    const primaryBtn = isPending
      ? `<button type="button" class="btn btn-success btn-xs" onclick="openWarehouseDecisionModal('${safeInvId}')">✅ اعتماد التسليم</button>`
      : `<button type="button" class="btn btn-primary btn-xs" onclick="printWarehouseOrderSlip('${safeInvId}')">🖨️ معاينة الإذن</button>`;

    const menuItems = [];
    if (!isPending) {
      menuItems.push({ icon: "👁️", label: "عرض التفاصيل", onClick: () => openWarehouseDecisionModal(o.invoiceId) });
    } else {
      menuItems.push({ icon: "🖨️", label: "معاينة الإذن", onClick: () => printWarehouseOrderSlip(o.invoiceId) });
    }
    menuItems.push({ icon: "💾", label: "حفظ PDF مباشر", onClick: () => saveWarehouseOrderSlipPdf(o.invoiceId) });
    menuItems.push({ icon: "📊", label: "تصدير الإذن Excel", cls: "item-excel", onClick: () => exportWarehouseOrderSlipExcel(o.invoiceId) });
    menuItems.push({ icon: "🕒", label: "سجل التدقيق والعمليات", onClick: () => openAuditTimeline(o.linkedOutId || o.invoiceId, o.invoiceId) });

    return `
      <tr style="${isCanceled ? "opacity:0.6;" : ""}">
        <td class="code-cell">
          <div class="code-copy-wrap">
            <a href="javascript:void(0)" class="doc-link" onclick="printWarehouseOrderSlip('${safeInvId}')" title="انقر لمعاينة إذن التسليم">
              ${escapeHtml(o.linkedOutId || "-")}
            </a>
            ${o.linkedOutId ? `<button type="button" class="copy-mini-btn" title="نسخ رقم الإذن" onclick="copyTextToClipboard('${safeOutId}', 'رقم الإذن'); event.stopPropagation();">📋</button>` : ""}
          </div>
        </td>
        <td class="old-code-cell">
          ${escapeHtml(o.invoiceId)}
          <div style="margin-top:3px;">${renderInvoiceTypeBadge(o.invoiceTypeCode || o.invoiceType)}</div>
        </td>
        <td style="text-align:center;">${renderDivisionBadge(o.division)}</td>
        <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(o.date, o.time))}</td>
        <td>
          <strong>${escapeHtml(o.customer)}</strong>
          <div class="approver-sub">مُصدر الفاتورة: ${escapeHtml(o.issuer)}</div>
        </td>
        <td style="text-align:center; font-weight:700;">${(o.items || []).length} صنف / ${totalPieces} قطعة</td>
        <td>${renderApprovalBadgeHtml(o.warehouseStatus, o.warehouseApprover, o.warehouseApprovedAt, o.warehouseNotes)}</td>
        <td>${renderApprovalBadgeHtml(o.financeStatus, o.financeApprover, o.financeApprovedAt, "")}</td>
        <td style="text-align:center;">${renderActionMenuCell(primaryBtn, `who_${o.invoiceId}`, menuItems)}</td>
      </tr>
    `;
  }).join("");
}

function openWarehouseDecisionModal(invoiceId) {
  const target = (invoiceId || "").toString().trim();
  const order  = (state.warehouseOrders || []).find(o => (o.invoiceId || "").trim() === target);
  if (!order) {
    showToast("تعذر العثور على طلب التسليم المطلوب؛ يرجى الضغط على «مزامنة فورية».", true);
    return;
  }

  state.pendingWhDecisionInvId = order.invoiceId;
  hideAlert("whDecAlert");

  const isPending = isWhPendingStatus(order.warehouseStatus) && order.status !== "ملغاة";
  const totalQty  = roundQty((order.items || []).reduce((s, it) => s + (Number(it.qty) || 0), 0));

  document.getElementById("whDecSummary").innerHTML = `
    <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; align-items:center;">
      <div><strong>رقم إذن التسليم:</strong> <span style="direction:ltr; display:inline-block; color:var(--primary-red); font-weight:800;">${escapeHtml(order.linkedOutId)}</span></div>
      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
        <strong>مرجع الفاتورة:</strong> <span style="direction:ltr; display:inline-block;">${escapeHtml(order.invoiceId)}</span>
        ${renderInvoiceTypeBadge(order.invoiceTypeCode || order.invoiceType)}
        ${renderDivisionBadge(order.division)}
      </div>
    </div>
    <div style="margin-top:4px;"><strong>الجهة / العميل:</strong> ${escapeHtml(order.customer)} • <strong>مُصدر الفاتورة:</strong> ${escapeHtml(order.issuer)}</div>
    <div style="margin-top:4px;"><strong>إجمالي الطلب:</strong> ${(order.items || []).length} صنف / ${totalQty} قطعة • <strong>الحالة:</strong> ${escapeHtml(order.warehouseStatus)}</div>
    ${order.notes ? `<div style="margin-top:4px; color:var(--text-muted);"><strong>ملاحظات المبيعات:</strong> ${escapeHtml(order.notes)}</div>` : ""}
    ${order.warehouseApprover ? `<div style="margin-top:4px; color:var(--success);"><strong>المسؤول عن القرار:</strong> ${escapeHtml(order.warehouseApprover)} (${escapeHtml(formatStamp12h(order.warehouseApprovedAt || ""))})</div>` : ""}
  `;

  let hasShortage = false;
  document.getElementById("whDecItemsBody").innerHTML = (order.items || []).map(it => {
    const live  = state.inventoryMap.get(it.code);
    const avail = live ? live.qty : 0;
    const short = isPending && it.qty > avail;
    if (short) hasShortage = true;

    return `
      <tr style="${short ? "background:#fef2f2;" : ""}">
        <td class="code-cell">${escapeHtml(it.code)}</td>
        <td class="old-code-cell">${escapeHtml(it.oldCode || "-")}</td>
        <td class="desc-cell" style="min-width:170px; font-size:12.5px;">${escapeHtml(it.desc)}</td>
        <td style="text-align:center;"><span class="qty-badge ${avail > 0 ? "qty-ok" : "qty-zero"}">${avail}</span></td>
        <td style="text-align:center; font-weight:800; color:${short ? "var(--danger)" : "var(--primary-blue)"};">
          ${it.qty}
          ${short ? `<div class="loss-warn">الرصيد غير كافٍ</div>` : ""}
        </td>
      </tr>
    `;
  }).join("");

  if (hasShortage) {
    showAlert("whDecAlert", "تنبيه: يوجد صنف أو أكثر بكمية مطلوبة أكبر من الرصيد المتاح حالياً؛ يمكنك مراجعة الرصيد أو اختيار «تم رفض التسليم» مع ذكر السبب.");
  }

  const notesEl   = document.getElementById("whDecNotes");
  const approveEl = document.getElementById("btnWhApprove");
  const rejectEl  = document.getElementById("btnWhReject");

  notesEl.value           = order.warehouseNotes || "";
  notesEl.disabled        = !isPending;
  approveEl.style.display = isPending ? "inline-flex" : "none";
  rejectEl.style.display  = isPending ? "inline-flex" : "none";
  approveEl.disabled      = hasShortage;

  document.getElementById("whDecisionModal").style.display = "flex";
}

async function submitWarehouseDecision(decision) {
  if (state.isBusy) return;
  hideAlert("whDecAlert");
  const invoiceId = state.pendingWhDecisionInvId;
  const notes     = (document.getElementById("whDecNotes").value || "").trim();

  if (decision === "reject" && !notes) {
    showAlert("whDecAlert", "يرجى كتابة سبب رفض التسليم قبل حفظ القرار.");
    return;
  }

  const confirmMsg = decision === "approve"
    ? "هل تؤكد تغيير الحالة إلى «تم التسليم من المخازن» وخصم الكميات فعلياً من المخزون؟"
    : "هل تؤكد تغيير الحالة إلى «تم رفض التسليم» وإخطار إدارة المبيعات بالسبب؟";
  if (!confirm(confirmMsg)) return;

  startSteppedLoader("warehouseDecision");
  try {
    const res = await apiPost({
      action:    "decideWarehouseOrder",
      userName:  state.user.name,
      pin:       state.pin,
      invoiceId: invoiceId,
      decision:  decision,
      notes:     notes
    });

    if (!res.ok) {
      if (res.authError) { closeModal("whDecisionModal"); handleLogout(false); return; }
      showAlert("whDecAlert", res.error || "تعذر تسجيل القرار.");
      return;
    }

    closeModal("whDecisionModal");
    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);

    if (decision === "approve" && res.permit) {
      openPermitPrintModal(res.permit);
    }
  } catch (err) {
    showAlert("whDecAlert", "تعذر الاتصال بالخادم، يرجى المحاولة مجدداً.");
  } finally {
    stopSteppedLoader();
  }
}

function buildPermitFromWarehouseOrder(order) {
  return {
    permitId:  order.linkedOutId || "-",
    typeLabel: "إذن تسليم مخزني",
    division:  order.division || "",
    date:      order.date,
    time:      order.time,
    entity:    order.customer,
    staff:     order.warehouseApprover || "بانتظار التسليم من المخازن",
    refPermit: order.invoiceId,
    status:    order.warehouseStatus,
    notes:     order.warehouseNotes || order.notes || "",
    items:     (order.items || []).map(it => ({
      code: it.code, oldCode: it.oldCode, desc: it.desc, qty: it.qty
    }))
  };
}

function printWarehouseOrderSlip(invoiceId) {
  const target = (invoiceId || "").toString().trim();
  const order  = (state.warehouseOrders || []).find(o => (o.invoiceId || "").trim() === target);
  if (!order) {
    showToast("تعذر العثور على بيانات إذن التسليم المطلوب.", true);
    return;
  }
  openPermitPrintModal(buildPermitFromWarehouseOrder(order));
}

function saveWarehouseOrderSlipPdf(invoiceId) {
  const target = (invoiceId || "").toString().trim();
  const order  = (state.warehouseOrders || []).find(o => (o.invoiceId || "").trim() === target);
  if (!order) return;
  const cfg = buildPermitDocExportConfig(buildPermitFromWarehouseOrder(order), getDefaultShowOldCode());
  generateOfficialDocPdf(Object.assign({}, cfg, { fileName: `${cfg.fileNameBase}.pdf` }));
}

function exportWarehouseOrderSlipExcel(invoiceId) {
  const target = (invoiceId || "").toString().trim();
  const order  = (state.warehouseOrders || []).find(o => (o.invoiceId || "").trim() === target);
  if (!order) return;
  exportPermitObjectToExcel(buildPermitFromWarehouseOrder(order), getDefaultShowOldCode());
}

function openStockAdjModal(prefillCode) {
  state.stockAdjSelectedItem = null;
  hideAlert("stkAlert");

  document.getElementById("stkItemSearch").value              = "";
  document.getElementById("stkAcList").style.display          = "none";
  document.getElementById("stkSelectedSummary").style.display = "none";
  document.getElementById("stkValueInput").value              = "";
  document.getElementById("stkPreviewBox").style.display      = "none";
  document.getElementById("stkNotes").value                   = "";
  document.getElementById("stkReasonType").value              = "عجز جرد";

  setStockAdjMode("target");

  if (prefillCode && state.inventoryMap.has(prefillCode)) {
    selectStockAdjItem(prefillCode);
  }

  document.getElementById("stockAdjModal").style.display = "flex";
  if (prefillCode) document.getElementById("stkValueInput").focus();
  else document.getElementById("stkItemSearch").focus();
}

function searchStockAdjItems() {
  const rawQ   = (document.getElementById("stkItemSearch").value || "").trim().toLowerCase();
  const listEl = document.getElementById("stkAcList");
  if (!rawQ) { listEl.style.display = "none"; return; }

  const tokens  = rawQ.split(/\s+/).filter(Boolean);
  const matches = [];
  for (let i = 0; i < state.inventory.length; i++) {
    const it  = state.inventory[i];
    const hay = it._searchHay || `${it.code} ${it.oldCode} ${it.desc}`.toLowerCase();
    if (tokens.every(t => hay.includes(t))) {
      matches.push(it);
      if (matches.length >= 20) break;
    }
  }

  if (matches.length === 0) {
    listEl.innerHTML = `<div style="padding:12px; text-align:center; color:var(--text-muted); font-size:13px;">لا توجد أصناف مطابقة</div>`;
  } else {
    listEl.innerHTML = matches.map(it => {
      const safeCode = escapeAttr(it.code);
      return `
        <div class="ac-item" onclick="selectStockAdjItem('${safeCode}')">
          <div style="flex:1;">
            <div>
              <strong style="color:var(--primary-blue);">${escapeHtml(it.code)}</strong>
              <span class="ac-meta"> | قديم: ${escapeHtml(it.oldCode)}</span>
              ${renderDivisionBadge(it.division)}
            </div>
            <div class="ac-desc">${escapeHtml(truncateText(it.desc, 85))}</div>
          </div>
          <span class="qty-badge ${it.qty > 0 ? "qty-ok" : "qty-zero"}">الرصيد: ${it.qty}</span>
        </div>
      `;
    }).join("");
  }
  listEl.style.display = "block";
}

function selectStockAdjItem(code) {
  const item = state.inventoryMap.get(code);
  if (!item) return;

  state.stockAdjSelectedItem = item;
  document.getElementById("stkAcList").style.display = "none";
  document.getElementById("stkItemSearch").value     = "";

  const box = document.getElementById("stkSelectedSummary");
  box.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
      <div>
        <strong style="color:var(--primary-blue);">كود المنتج: ${escapeHtml(item.code)}</strong>
        <span style="color:var(--text-muted);"> (قديم: ${escapeHtml(item.oldCode)})</span>
        ${renderDivisionBadge(item.division)}
      </div>
      <span class="qty-badge ${item.qty > 0 ? "qty-ok" : "qty-zero"}">الرصيد الحالي بالنظام: ${item.qty}</span>
    </div>
    <div style="margin-top:5px; color:var(--text-main);">${escapeHtml(truncateText(item.desc, 130))}</div>
  `;
  box.style.display = "block";
  updateStockAdjPreview();
  document.getElementById("stkValueInput").focus();
}

function setStockAdjMode(mode) {
  state.stockAdjMode = mode;
  document.getElementById("btnStkModeTarget").classList.toggle("active", mode === "target");
  document.getElementById("btnStkModeDelta").classList.toggle("active",  mode === "delta");
  document.getElementById("stkValueLabel").textContent = (mode === "target")
    ? "الرصيد الفعلي الموجود بالمخزن بعد الجرد:"
    : "قيمة الفرق (رقم موجب للزيادة أو سالب للعجز، مثال: -2 أو 5):";
  updateStockAdjPreview();
}

function updateStockAdjPreview() {
  const item = state.stockAdjSelectedItem;
  const raw  = document.getElementById("stkValueInput").value;
  const box  = document.getElementById("stkPreviewBox");

  if (!item || raw === "" || isNaN(Number(raw))) {
    box.style.display = "none";
    return;
  }

  const val    = Number(raw);
  const before = item.qty;
  const after  = (state.stockAdjMode === "target") ? roundQty(val) : roundQty(before + val);
  const delta  = roundQty(after - before);

  document.getElementById("stkPrevBefore").textContent = before;
  const deltaEl = document.getElementById("stkPrevDelta");
  deltaEl.textContent = delta > 0 ? `+${delta}` : `${delta}`;
  deltaEl.className   = "stk-stat-val " + (delta > 0 ? "stk-plus" : (delta < 0 ? "stk-minus" : ""));

  const afterEl = document.getElementById("stkPrevAfter");
  afterEl.textContent = after;
  afterEl.className   = "stk-stat-val " + (after < 0 ? "stk-minus" : "");

  const reasonSel = document.getElementById("stkReasonType");
  if (reasonSel && reasonSel.value !== "تالف / هالك") {
    if (delta < 0) reasonSel.value = "عجز جرد";
    else if (delta > 0) reasonSel.value = "زيادة جرد";
  }

  box.style.display = "block";
}

async function submitStockAdjustment() {
  if (state.isBusy) return;
  hideAlert("stkAlert");
  const item = state.stockAdjSelectedItem;
  if (!item) {
    showAlert("stkAlert", "يرجى اختيار المنتج المطلوب تسوية رصيده أولاً.");
    return;
  }

  const rawVal = document.getElementById("stkValueInput").value;
  if (rawVal === "" || isNaN(Number(rawVal))) {
    showAlert("stkAlert", "يرجى إدخال قيمة رقمية صحيحة للتسوية.");
    return;
  }

  const val   = Number(rawVal);
  const after = (state.stockAdjMode === "target") ? roundQty(val) : roundQty(item.qty + val);
  const delta = roundQty(after - item.qty);

  if (after < 0) {
    showAlert("stkAlert", "لا يمكن أن يكون الرصيد النهائي أقل من صفر.");
    return;
  }
  if (delta === 0) {
    showAlert("stkAlert", "الرصيد المدخل مطابق للرصيد الحالي ولا يوجد فرق للتسوية.");
    return;
  }

  const reasonType = document.getElementById("stkReasonType").value;
  const notes      = (document.getElementById("stkNotes").value || "").trim();
  if (!notes) {
    showAlert("stkAlert", "يرجى كتابة سبب وتفاصيل التسوية الجردية للتوثيق.");
    return;
  }

  const diffLabel = delta > 0 ? `+${delta}` : `${delta}`;
  if (!confirm(`تأكيد تنفيذ تسوية جردية (${reasonType}) للمنتج (${item.code})؟\n• الرصيد قبل: ${item.qty}\n• الفرق: ${diffLabel}\n• الرصيد بعد: ${after}`)) {
    return;
  }

  startSteppedLoader("stockAdj");
  try {
    const res = await apiPost({
      action:     "createStockAdjustment",
      userName:   state.user.name,
      pin:        state.pin,
      code:       item.code,
      mode:       state.stockAdjMode,
      value:      val,
      reasonType: reasonType,
      notes:      notes
    });

    if (!res.ok) {
      if (res.authError) { closeModal("stockAdjModal"); handleLogout(false); return; }
      showAlert("stkAlert", res.error || "تعذر تنفيذ التسوية الجردية.");
      return;
    }

    closeModal("stockAdjModal");
    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);
  } catch (err) {
    showAlert("stkAlert", "تعذر الاتصال بالخادم، يرجى المحاولة مجدداً.");
  } finally {
    stopSteppedLoader();
  }
}

function onOutRoutingChange() {
  const sendSales = Boolean(document.getElementById("chkOutSendSales")?.checked);
  const sendFin   = Boolean(document.getElementById("chkOutSendFinance")?.checked);
  state.carts.OUT.sendToSalesForInvoice     = sendSales;
  state.carts.OUT.sendToFinanceForRecording = sendFin;

  const ind = document.getElementById("outRoutingIndicator");
  if (ind) {
    if (sendSales && sendFin) {
      ind.style.display    = "block";
      ind.style.background = "#ecfdf5";
      ind.style.color      = "#0f766e";
      ind.textContent      = "سيُرسل إشعار لمدير المبيعات لإصدار فاتورة مرتبطة بهذا الإذن (دون خصم مكرر)، وإشعار للإدارة المالية لمتابعة تسجيل الفاتورة.";
    } else if (sendSales) {
      ind.style.display    = "block";
      ind.style.background = "#eff6ff";
      ind.style.color      = "#11294b";
      ind.textContent      = "سيظهر إذن التسليم لدى مدير المبيعات في تبويب «طلبات الفوترة الواردة» لإصدار فاتورة بيع.";
    } else if (sendFin) {
      ind.style.display    = "block";
      ind.style.background = "#fffbeb";
      ind.style.color      = "#b45309";
      ind.textContent      = "سيُرسل إشعار مباشر للإدارة المالية لمتابعة تسجيل الفاتورة الخاصة بهذا الإذن.";
    } else {
      ind.style.display = "none";
    }
  }
  saveCartsToStorage();
}

function setInMode(mode) {
  state.carts.IN.mode = mode;
  document.getElementById("btnModeIn").classList.toggle("active", mode === "IN");
  document.getElementById("btnModeRet").classList.toggle("active", mode === "RET");
  document.getElementById("inRefPermitGroup").style.display = (mode === "RET") ? "block" : "none";
  document.getElementById("inEntityLabel").textContent      = (mode === "RET") ? "الجهة المُعيدة للمرتجع:" : "جهة التوريد / مصدر الإضافة:";
  document.getElementById("btnSubmitIn").textContent        = (mode === "RET") ? "✅ اعتماد إذن المرتجع وإعادته للمخزون" : "✅ اعتماد الإضافة وتحديث المخزون";
  saveCartsToStorage();
}

function searchPermitItems(kind) {
  const prefix = kind === "OUT" ? "out" : "in";
  const rawQ   = (document.getElementById(`${prefix}ItemSearch`).value || "").trim().toLowerCase();
  const listEl = document.getElementById(`${prefix}AcList`);
  if (!rawQ) { listEl.style.display = "none"; return; }

  const tokens  = rawQ.split(/\s+/).filter(Boolean);
  const matches = [];
  for (let i = 0; i < state.inventory.length; i++) {
    const it  = state.inventory[i];
    const hay = it._searchHay || `${it.code} ${it.oldCode} ${it.desc}`.toLowerCase();
    if (tokens.every(t => hay.includes(t))) {
      matches.push(it);
      if (matches.length >= 25) break;
    }
  }

  if (matches.length === 0) {
    listEl.innerHTML = `<div style="padding:12px; text-align:center; color:var(--text-muted); font-size:13px;">لا توجد أصناف مطابقة</div>`;
  } else {
    listEl.innerHTML = matches.map(it => {
      const safeCode = escapeAttr(it.code);
      return `
        <div class="ac-item" onclick="selectPermitItem('${kind}', '${safeCode}')">
          <div style="flex:1;">
            <div>
              <strong style="color:var(--primary-blue);">${escapeHtml(it.code)}</strong>
              <span class="ac-meta"> | قديم: ${escapeHtml(it.oldCode)}</span>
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

function handlePermitSearchKey(e, kind) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const prefix = kind === "OUT" ? "out" : "in";
  const q      = (document.getElementById(`${prefix}ItemSearch`).value || "").trim();
  if (!q) return;

  if (state.inventoryMap.has(q)) {
    selectPermitItem(kind, q);
    document.getElementById(`${prefix}SelQty`).focus();
    return;
  }
  const oldMatches = state.inventory.filter(it => (it.oldCode || "").toLowerCase() === q.toLowerCase());
  if (oldMatches.length === 1) {
    selectPermitItem(kind, oldMatches[0].code);
    document.getElementById(`${prefix}SelQty`).focus();
  }
}

function selectPermitItem(kind, code) {
  const item = state.inventoryMap.get(code);
  if (!item) return;

  const prefix = kind === "OUT" ? "out" : "in";
  state.selectedItem[kind] = item;

  document.getElementById(`${prefix}AcList`).style.display      = "none";
  document.getElementById(`${prefix}ItemSearch`).value          = "";
  document.getElementById(`${prefix}SelCode`).textContent       = `كود المنتج: ${item.code}`;
  document.getElementById(`${prefix}SelOldCode`).textContent    = ` (قديم: ${item.oldCode})`;
  document.getElementById(`${prefix}SelAvail`).textContent      = `المتاح حالياً: ${item.qty}`;
  document.getElementById(`${prefix}SelAvail`).className        = `qty-badge ${item.qty > 0 ? "qty-ok" : "qty-zero"}`;
  document.getElementById(`${prefix}SelDesc`).textContent       = item.desc;
  document.getElementById(`${prefix}SelQty`).value              = "";
  document.getElementById(`${prefix}SelectedBox`).style.display = "block";
}

function addItemToCart(kind) {
  const prefix = kind === "OUT" ? "out" : "in";
  hideAlert(`${prefix}Alert`);
  const item = state.selectedItem[kind];
  if (!item) return;

  const qty = Number(document.getElementById(`${prefix}SelQty`).value);
  if (isNaN(qty) || qty <= 0) {
    showAlert(`${prefix}Alert`, "يرجى إدخال كمية صحيحة أكبر من صفر.");
    return;
  }

  const errMsg = addDirectItemToPermitCart(kind, item.code, qty);
  if (errMsg) {
    showAlert(`${prefix}Alert`, errMsg);
    return;
  }

  state.selectedItem[kind] = null;
  document.getElementById(`${prefix}SelectedBox`).style.display = "none";
  document.getElementById(`${prefix}ItemSearch`).focus();
}

function addDirectItemToPermitCart(kind, code, qty) {
  const item = state.inventoryMap.get(code);
  if (!item) return `المنتج (${code}) غير مسجل أو خارج نطاق قطاعك.`;

  const cartItems = state.carts[kind].items;
  const existing  = cartItems.find(c => c.code === item.code);
  const newTotal  = roundQty((existing ? existing.qty : 0) + Number(qty));

  if (kind === "OUT" && newTotal > item.qty) {
    return `الكمية المطلوبة (${newTotal}) تتجاوز الرصيد المتاح حالياً (${item.qty}) للمنتج (${item.code}).`;
  }

  if (existing) existing.qty = newTotal;
  else cartItems.push({ code: item.code, qty: newTotal });

  saveCartsToStorage();
  renderCart(kind);
  return "";
}

function addBulkItemsToPermitCart(kind, itemsList) {
  const cartItems = state.carts[kind].items;
  let added       = 0;
  const skipped   = [];

  itemsList.forEach(entry => {
    const live = state.inventoryMap.get(entry.code);
    if (!live) { skipped.push(entry.code); return; }

    const existing = cartItems.find(c => c.code === entry.code);
    const newTotal = roundQty((existing ? existing.qty : 0) + entry.qty);

    if (kind === "OUT" && newTotal > live.qty) {
      skipped.push(entry.code);
      return;
    }

    if (existing) existing.qty = newTotal;
    else cartItems.push({ code: entry.code, qty: newTotal });
    added++;
  });

  saveCartsToStorage();
  renderCart(kind);
  return { added, skipped };
}

function updateCartItemQty(kind, code, rawVal) {
  const prefix = kind === "OUT" ? "out" : "in";
  hideAlert(`${prefix}Alert`);
  const qty      = Number(rawVal);
  const liveItem = state.inventoryMap.get(code);
  const cartItem = state.carts[kind].items.find(c => c.code === code);
  if (!cartItem) return;

  if (isNaN(qty) || qty <= 0) {
    showAlert(`${prefix}Alert`, "يجب أن تكون الكمية أكبر من صفر.");
    renderCart(kind);
    return;
  }
  if (kind === "OUT" && liveItem && qty > liveItem.qty) {
    showAlert(`${prefix}Alert`, `الكمية (${qty}) تتجاوز الرصيد المتاح (${liveItem.qty}) للمنتج (${code}).`);
    renderCart(kind);
    return;
  }

  cartItem.qty = roundQty(qty);
  saveCartsToStorage();
  renderCart(kind);
}

function removeCartItem(kind, code) {
  state.carts[kind].items = state.carts[kind].items.filter(c => c.code !== code);
  saveCartsToStorage();
  renderCart(kind);
}

function clearCart(kind) {
  if (state.carts[kind].items.length === 0) return;
  if (!confirm("هل ترغب في تفريغ جميع الأصناف من هذه السلة؟")) return;
  state.carts[kind].items = [];
  saveCartsToStorage();
  renderCart(kind);
}

function renderCart(kind) {
  const prefix = kind === "OUT" ? "out" : "in";
  const items  = state.carts[kind].items;
  const tbody  = document.getElementById(`${prefix}CartBody`);
  if (!tbody) return;

  let totalQty = 0;

  if (items.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(
      5,
      kind === "OUT" ? "📤" : "📥",
      "السلة فارغة حالياً",
      "ابحث عن منتج بالأعلى أو استخدم زري «إضافة كود» أو «إضافة مجموعة أكواد»."
    );
  } else {
    tbody.innerHTML = items.map(ci => {
      const live      = state.inventoryMap.get(ci.code) || { desc: "صنف غير مسجل أو خارج قطاعك", qty: 0 };
      const safeCode  = escapeAttr(ci.code);
      const overStock = (kind === "OUT" && ci.qty > live.qty);
      totalQty       += ci.qty;

      return `
        <tr style="${overStock ? "background:#fef2f2;" : ""}">
          <td class="code-cell">${escapeHtml(ci.code)}</td>
          <td class="desc-cell" style="min-width:180px;">${escapeHtml(truncateText(live.desc, 110))}</td>
          <td style="text-align:center;"><span class="qty-badge ${live.qty > 0 ? "qty-ok" : "qty-zero"}">${live.qty}</span></td>
          <td style="text-align:center;">
            <input type="number" class="qty-input-inline" value="${ci.qty}" min="1" step="any" onchange="updateCartItemQty('${kind}', '${safeCode}', this.value)">
          </td>
          <td style="text-align:center;">
            <button type="button" class="btn btn-outline btn-xs" style="color:var(--danger);" onclick="removeCartItem('${kind}', '${safeCode}')">✕</button>
          </td>
        </tr>
      `;
    }).join("");
  }

  document.getElementById(`${prefix}TotalLines`).textContent = items.length;
  document.getElementById(`${prefix}TotalQty`).textContent   = roundQty(totalQty);
  document.getElementById(kind === "OUT" ? "badgeCartOut" : "badgeCartIn").textContent = items.length;
}

function saveCartField(kind) {
  const prefix = kind === "OUT" ? "out" : "in";
  state.carts[kind].entity = (document.getElementById(`${prefix}EntityInput`).value || "").trim();
  state.carts[kind].notes  = document.getElementById(`${prefix}Notes`).value || "";
  if (kind === "IN") {
    state.carts.IN.refPermit = document.getElementById("inRefPermit").value || "";
  }
  saveCartsToStorage();
}

function saveCartsToStorage() {
  try { localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(state.carts)); } catch (e) {}
}

function loadCartsFromStorage() {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.OUT && parsed.IN) {
      state.carts.OUT = Object.assign(state.carts.OUT, parsed.OUT);
      state.carts.IN  = Object.assign(state.carts.IN,  parsed.IN);
    }
  } catch (e) {}
}

function restoreCartsUI() {
  const outEnt = document.getElementById("outEntityInput");
  const outN   = document.getElementById("outNotes");
  const chkS   = document.getElementById("chkOutSendSales");
  const chkF   = document.getElementById("chkOutSendFinance");
  const inEnt  = document.getElementById("inEntityInput");
  const inN    = document.getElementById("inNotes");
  const inRef  = document.getElementById("inRefPermit");

  if (outEnt) outEnt.value = state.carts.OUT.entity || "";
  if (outN)   outN.value   = state.carts.OUT.notes || "";
  if (chkS)   chkS.checked = Boolean(state.carts.OUT.sendToSalesForInvoice);
  if (chkF)   chkF.checked = Boolean(state.carts.OUT.sendToFinanceForRecording);
  if (inEnt)  inEnt.value  = state.carts.IN.entity || "";
  if (inN)    inN.value    = state.carts.IN.notes || "";
  if (inRef)  inRef.value  = state.carts.IN.refPermit || "";

  onOutRoutingChange();
  setInMode(state.carts.IN.mode || "IN");
}

async function submitPermit(kind) {
  if (state.isBusy) return;
  const prefix = kind === "OUT" ? "out" : "in";
  hideAlert(`${prefix}Alert`);

  const cart      = state.carts[kind];
  const entity    = (document.getElementById(`${prefix}EntityInput`).value || "").trim();
  const notes     = (document.getElementById(`${prefix}Notes`).value || "").trim();
  const refPermit = (kind === "IN" && cart.mode === "RET") ? (document.getElementById("inRefPermit").value || "").trim() : "";
  const type      = (kind === "OUT") ? "DEL" : (cart.mode || "IN");

  if (!entity) {
    showAlert(`${prefix}Alert`, "يرجى إدخال اسم الجهة أو اختيارها من الاقتراحات قبل الاعتماد.");
    return;
  }
  if (cart.items.length === 0) {
    showAlert(`${prefix}Alert`, "السلة فارغة؛ يرجى إضافة صنف واحد على الأقل.");
    return;
  }

  const typeTitle = type === "DEL" ? "إذن التسليم" : (type === "RET" ? "إذن المرتجع" : "إذن الإضافة");
  let extraConfirm = "";
  if (kind === "OUT") {
    if (cart.sendToSalesForInvoice)     extraConfirm += "\n• إرسال طلب إصدار فاتورة لإدارة المبيعات";
    if (cart.sendToFinanceForRecording) extraConfirm += "\n• إرسال إشعار متابعة تسجيل للإدارة المالية";
  }

  if (!confirm(`هل تؤكد اعتماد ${typeTitle} لعدد (${cart.items.length}) صنف لجهة "${entity}"؟${extraConfirm}`)) return;

  const submitBtn = document.getElementById(kind === "OUT" ? "btnSubmitOut" : "btnSubmitIn");
  if (submitBtn) submitBtn.disabled = true;

  startSteppedLoader("permit");
  try {
    const res = await apiPost({
      action:                    "createPermit",
      userName:                  state.user.name,
      pin:                       state.pin,
      type:                      type,
      entity:                    entity,
      notes:                     notes,
      refPermit:                 refPermit,
      sendToSalesForInvoice:     kind === "OUT" && Boolean(cart.sendToSalesForInvoice),
      sendToFinanceForRecording: kind === "OUT" && Boolean(cart.sendToFinanceForRecording),
      items:                     cart.items
    });

    if (!res.ok) {
      if (res.authError) { handleLogout(false); return; }
      showAlert(`${prefix}Alert`, res.error || "تعذر اعتماد الإذن.");
      return;
    }

    state.carts[kind].items = [];
    state.carts[kind].notes = "";
    document.getElementById(`${prefix}Notes`).value = "";
    if (kind === "OUT") {
      state.carts.OUT.sendToSalesForInvoice     = false;
      state.carts.OUT.sendToFinanceForRecording = false;
      document.getElementById("chkOutSendSales").checked   = false;
      document.getElementById("chkOutSendFinance").checked = false;
      onOutRoutingChange();
    } else {
      state.carts.IN.refPermit = "";
      document.getElementById("inRefPermit").value = "";
    }
    saveCartsToStorage();

    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);

    showToast(res.message);
    if (res.permit) openPermitPrintModal(res.permit);
  } catch (err) {
    showAlert(`${prefix}Alert`, "تعذر الاتصال بالخادم، يرجى المحاولة مجدداً.");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
    stopSteppedLoader();
  }
}

function populateArchiveFilterDropdowns() {
  const entSel   = document.getElementById("archEntity");
  const staffSel = document.getElementById("archStaff");
  if (!entSel || !staffSel) return;

  const entSet   = new Set(state.entities || []);
  const staffSet = new Set();
  (state.logs || []).forEach(l => {
    if (l.entity) entSet.add(l.entity);
    if (l.staff)  staffSet.add(l.staff);
  });

  const sortedEnt   = Array.from(entSet).sort((a, b) => a.localeCompare(b, "ar"));
  const sortedStaff = Array.from(staffSet).sort((a, b) => a.localeCompare(b, "ar"));
  const sig         = `${sortedEnt.length}|${sortedStaff.length}|${sortedEnt[0] || ""}|${sortedStaff[0] || ""}`;
  if (sig === _lastArchDropSig) return;
  _lastArchDropSig = sig;

  const prevEnt   = entSel.value;
  const prevStaff = staffSel.value;

  entSel.innerHTML = `<option value="">كل الجهات</option>` +
    sortedEnt.map(e => `<option value="${escapeAttr(e)}">${escapeHtml(e)}</option>`).join("");
  staffSel.innerHTML = `<option value="">كل المسؤولين</option>` +
    sortedStaff.map(s => `<option value="${escapeAttr(s)}">${escapeHtml(s)}</option>`).join("");

  entSel.value   = prevEnt;
  staffSel.value = prevStaff;
}

function setArchiveViewMode(mode) {
  state.archViewMode = mode;
  state.archPage     = 1;
  document.getElementById("btnArchModePermits").classList.toggle("active", mode === "permits");
  document.getElementById("btnArchModeLines").classList.toggle("active",   mode === "lines");
  document.getElementById("archPermitsTableWrap").style.display = (mode === "permits") ? "block" : "none";
  document.getElementById("archLinesTableWrap").style.display   = (mode === "lines")   ? "block" : "none";
  renderArchive();
}

function onArchiveFilterChange(immediate) {
  state.archPage = 1;
  if (immediate === true || typeof debounceUi !== "function") {
    renderArchive();
  } else {
    debounceUi("archFilter", renderArchive, 180);
  }
}

function resetArchiveFilters() {
  ["archSearch", "archType", "archEntity", "archStaff", "archStatus", "archDateFrom", "archDateTo"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  state.archPage = 1;
  renderArchive();
}

function getFilteredLogs() {
  const q        = (document.getElementById("archSearch")?.value || "").trim().toLowerCase();
  const type     = document.getElementById("archType")?.value || "";
  const entity   = document.getElementById("archEntity")?.value || "";
  const staff    = document.getElementById("archStaff")?.value || "";
  const status   = document.getElementById("archStatus")?.value || "";
  const dateFrom = document.getElementById("archDateFrom")?.value || "";
  const dateTo   = document.getElementById("archDateTo")?.value || "";

  return (state.logs || []).filter(l => {
    if (type) {
      if (type === "إذن تسليم") {
        if (l.typeLabel !== "إذن تسليم" && l.typeLabel !== "إذن خروج") return false;
      } else if (type === "عكس إذن") {
        if (l.typeLabel !== "عكس إذن" && l.typeLabel !== "تسوية وعكس") return false;
      } else if (l.typeLabel !== type) {
        return false;
      }
    }
    if (entity   && l.entity !== entity) return false;
    if (staff    && l.staff  !== staff)  return false;
    if (status   && l.status !== status) return false;
    if (dateFrom && l.date < dateFrom)   return false;
    if (dateTo   && l.date > dateTo)     return false;
    if (q && !`${l.permitId} ${l.code} ${l.oldCode} ${l.desc} ${l.entity} ${l.notes}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });
}

function groupLogsIntoPermits(logsList) {
  const map = new Map();
  logsList.forEach(l => {
    if (!map.has(l.permitId)) {
      map.set(l.permitId, {
        permitId:  l.permitId,
        typeLabel: l.typeLabel === "إذن خروج" ? "إذن تسليم" : l.typeLabel,
        division:  l.division || "",
        date:      l.date,
        time:      l.time,
        entity:    l.entity,
        staff:     l.staff,
        notes:     l.notes,
        refPermit: l.refPermit,
        status:    l.status,
        items:     []
      });
    } else if (l.division && map.get(l.permitId).division && map.get(l.permitId).division !== l.division) {
      map.get(l.permitId).division = "مشترك";
    }
    map.get(l.permitId).items.push({
      code:      l.code,
      oldCode:   l.oldCode,
      desc:      l.desc,
      beforeQty: l.beforeQty,
      qty:       Math.abs(l.delta),
      delta:     l.delta,
      afterQty:  l.afterQty
    });
  });
  return Array.from(map.values());
}

function renderArchive() {
  const filteredLogs      = getFilteredLogs();
  const canReversePermits = Boolean(state.permissions.canReversePermits);

  let totalIn = 0, totalOut = 0;
  filteredLogs.forEach(l => {
    if (l.status === "تم عكسه" || l.permitId.startsWith("ADJ-") || l.permitId.startsWith("STK-")) return;
    if (l.delta > 0) totalIn  += l.delta;
    if (l.delta < 0) totalOut += Math.abs(l.delta);
  });

  document.getElementById("archNetSummary").innerHTML =
    `إجمالي الوارد (المعتمد): <strong style="color:var(--success);">+${roundQty(totalIn)}</strong> • إجمالي المُسلّم: <strong style="color:var(--primary-red);">-${roundQty(totalOut)}</strong>`;

  if (state.archViewMode === "permits") {
    const permits = groupLogsIntoPermits(filteredLogs);
    document.getElementById("archSummaryText").textContent = `عدد الأذونات المطابقة: ${permits.length} إذن (${filteredLogs.length} حركة صنف)`;

    const totalPages = Math.max(1, Math.ceil(permits.length / state.archPageSize));
    if (state.archPage > totalPages) state.archPage = totalPages;
    const slice = permits.slice((state.archPage - 1) * state.archPageSize, state.archPage * state.archPageSize);

    const tbody = document.getElementById("archPermitsBody");
    if (slice.length === 0) {
      tbody.innerHTML = renderEmptyTableRow(9, "📋", "لا توجد أذونات مطابقة للفلاتر المحددة", "");
    } else {
      tbody.innerHTML = slice.map(p => {
        const totalPieces   = roundQty(p.items.reduce((s, it) => s + it.qty, 0));
        const typeCls       = getPermitBadgeClass(p.permitId);
        const safeId        = escapeAttr(p.permitId);
        const isLinkedToInv = p.refPermit && p.refPermit.startsWith("INV-");
        const canReverse    = canReversePermits && p.status !== "تم عكسه" && !p.permitId.startsWith("ADJ-") && !isLinkedToInv;

        const primaryBtn = `<button type="button" class="btn btn-primary btn-xs" onclick="reprintPermitById('${safeId}')">🖨️ معاينة الإذن</button>`;
        const menuItems  = [
          { icon: "💾", label: "حفظ PDF مباشر", onClick: () => savePermitByIdPdf(p.permitId) },
          { icon: "📊", label: "تصدير الإذن Excel", cls: "item-excel", onClick: () => exportPermitByIdExcel(p.permitId) },
          { icon: "🕒", label: "سجل التدقيق والعمليات", onClick: () => openAuditTimeline(p.permitId, p.refPermit || "") }
        ];
        if (canReverse) {
          menuItems.push({ divider: true });
          menuItems.push({ icon: "↩️", label: "عكس الإذن وإرجاع الأرصدة", cls: "item-danger", onClick: () => openReversalModal(p.permitId) });
        }

        return `
          <tr style="${p.status === "تم عكسه" ? "opacity:0.65;" : ""}">
            <td class="code-cell">
              <div class="code-copy-wrap">
                <a href="javascript:void(0)" class="doc-link" onclick="reprintPermitById('${safeId}')" title="انقر لفتح ومعاينة الإذن">
                  ${escapeHtml(p.permitId)}
                </a>
                <button type="button" class="copy-mini-btn" title="نسخ رقم الإذن" onclick="copyTextToClipboard('${safeId}', 'رقم الإذن'); event.stopPropagation();">📋</button>
              </div>
              ${isLinkedToInv ? `<div style="font-size:10.5px; color:var(--accent-purple);">مرتبط بفاتورة: ${escapeHtml(p.refPermit)}</div>` : ""}
            </td>
            <td><span class="qty-badge ${typeCls}" style="font-size:11.5px;">${escapeHtml(p.typeLabel)}</span></td>
            <td style="text-align:center;">${renderDivisionBadge(p.division)}</td>
            <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(p.date, p.time))}</td>
            <td>${escapeHtml(p.entity)}</td>
            <td>${escapeHtml(p.staff)}</td>
            <td style="text-align:center; font-weight:700;">${p.items.length} صنف / ${totalPieces} قطعة</td>
            <td style="text-align:center;"><span class="qty-badge ${p.status === "تم عكسه" ? "qty-zero" : "qty-ok"}" style="font-size:11.5px;">${escapeHtml(p.status)}</span></td>
            <td style="text-align:center;">${renderActionMenuCell(primaryBtn, `arch_${p.permitId}`, menuItems)}</td>
          </tr>
        `;
      }).join("");
    }

    document.getElementById("archPageInfo").textContent = `صفحة ${state.archPage} من ${totalPages}`;
    document.getElementById("btnArchPrev").disabled     = state.archPage <= 1;
    document.getElementById("btnArchNext").disabled     = state.archPage >= totalPages;
  } else {
    document.getElementById("archSummaryText").textContent = `عدد سطور الحركات المطابقة: ${filteredLogs.length} حركة`;

    const totalPages = Math.max(1, Math.ceil(filteredLogs.length / state.archPageSize));
    if (state.archPage > totalPages) state.archPage = totalPages;
    const slice = filteredLogs.slice((state.archPage - 1) * state.archPageSize, state.archPage * state.archPageSize);

    const tbody = document.getElementById("archLinesBody");
    if (slice.length === 0) {
      tbody.innerHTML = renderEmptyTableRow(11, "📋", "لا توجد حركات مطابقة للفلاتر المحددة", "");
    } else {
      tbody.innerHTML = slice.map(l => {
        const deltaColor = l.delta < 0 ? "var(--primary-red)" : "var(--success)";
        const deltaText  = l.delta > 0 ? `+${l.delta}` : `${l.delta}`;
        const typeCls    = getPermitBadgeClass(l.permitId);
        return `
          <tr style="${l.status === "تم عكسه" ? "opacity:0.6; text-decoration:line-through;" : ""}">
            <td class="code-cell">${escapeHtml(l.permitId)}</td>
            <td><span class="qty-badge ${typeCls}" style="font-size:11.5px;">${escapeHtml(l.typeLabel)}</span></td>
            <td style="white-space:nowrap;">${escapeHtml(formatDateTime12h(l.date, l.time))}</td>
            <td class="code-cell">${escapeHtml(l.code)}</td>
            <td class="desc-cell" style="min-width:190px;">${escapeHtml(truncateText(l.desc, 95))}</td>
            <td style="text-align:center;">${l.beforeQty}</td>
            <td style="text-align:center; font-weight:800; color:${deltaColor}; direction:ltr;">${deltaText}</td>
            <td style="text-align:center; font-weight:800;">${l.afterQty}</td>
            <td>${escapeHtml(l.entity)}</td>
            <td>${escapeHtml(l.staff)}</td>
            <td style="text-align:center;"><span class="qty-badge ${l.status === "تم عكسه" ? "qty-zero" : "qty-ok"}" style="font-size:11.5px;">${escapeHtml(l.status)}</span></td>
          </tr>
        `;
      }).join("");
    }

    document.getElementById("archPageInfo").textContent = `صفحة ${state.archPage} من ${totalPages}`;
    document.getElementById("btnArchPrev").disabled     = state.archPage <= 1;
    document.getElementById("btnArchNext").disabled     = state.archPage >= totalPages;
  }
}

function changeArchPage(delta) {
  state.archPage += delta;
  renderArchive();
}

function openReversalModal(permitId) {
  const target = (permitId || "").toString().trim();
  const permit = groupLogsIntoPermits(state.logs).find(p => (p.permitId || "").trim() === target);
  if (!permit) return;

  state.pendingReversalPermitId = permit.permitId;
  hideAlert("revAlert");
  document.getElementById("revReasonInput").value = "";

  const totalPieces = roundQty(permit.items.reduce((s, it) => s + it.qty, 0));
  document.getElementById("revPermitSummary").innerHTML = `
    <div><strong>رقم الإذن:</strong> <span style="direction:ltr; display:inline-block; color:var(--primary-red); font-weight:800;">${escapeHtml(permit.permitId)}</span></div>
    <div><strong>النوع:</strong> ${escapeHtml(permit.typeLabel)} • <strong>الجهة:</strong> ${escapeHtml(permit.entity)}</div>
    <div><strong>التفاصيل:</strong> عدد (${permit.items.length}) صنف بإجمالي (${totalPieces}) قطعة.</div>
    <div style="margin-top:6px; font-weight:700; color:var(--danger);">سيتم إعادة الكميات إلى أرصدة المخزون وتوثيق العكس في سجل التدقيق دون حذف الإذن الأصلي.</div>
  `;

  document.getElementById("reversalModal").style.display = "flex";
  document.getElementById("revReasonInput").focus();
}

async function confirmPermitReversal() {
  if (state.isBusy) return;
  hideAlert("revAlert");
  const reason = (document.getElementById("revReasonInput").value || "").trim();
  if (!reason) {
    showAlert("revAlert", "يرجى كتابة سبب عكس الإذن للتوثيق.");
    return;
  }

  startSteppedLoader("reverse");
  try {
    const res = await apiPost({
      action:   "reversePermit",
      userName: state.user.name,
      pin:      state.pin,
      permitId: state.pendingReversalPermitId,
      reason:   reason
    });

    if (!res.ok) {
      if (res.authError) { closeModal("reversalModal"); handleLogout(false); return; }
      showAlert("revAlert", res.error || "تعذر عكس الإذن.");
      return;
    }

    closeModal("reversalModal");
    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);
  } catch (err) {
    showAlert("revAlert", "تعذر الاتصال بالخادم، يرجى المحاولة مجدداً.");
  } finally {
    stopSteppedLoader();
  }
}

function reprintPermitById(permitId) {
  const target = (permitId || "").toString().trim();
  const found  = groupLogsIntoPermits(state.logs).find(p => (p.permitId || "").trim() === target);
  if (!found) {
    showToast("تعذر العثور على بيانات الإذن المطلوب؛ يرجى الضغط على «مزامنة فورية».", true);
    return;
  }
  openPermitPrintModal(found);
}

function resolvePermitDivisionLabel(permit) {
  if (permit && permit.division) return permit.division;
  const divs = new Set();
  ((permit && permit.items) || []).forEach(it => {
    const rec = state.inventoryMap.get(it.code) || state.priceCatalogMap.get(it.code);
    if (rec && rec.division) divs.add(rec.division);
  });
  if (divs.size === 1) return Array.from(divs)[0];
  if (divs.size > 1)   return "مشترك";
  return (state.permissions && state.permissions.divisionScope && state.permissions.divisionScope !== "ALL")
    ? state.permissions.divisionScope
    : "مشترك";
}

function openPermitPrintModal(permit) {
  if (!permit) return;

  const displayType = (permit.typeLabel === "إذن خروج" || permit.typeLabel === "إذن صرف مخزني")
    ? "إذن تسليم مخزني"
    : (permit.typeLabel || "إذن تسليم مخزني");
  const divisionLabel = resolvePermitDivisionLabel(permit);

  state.currentPrintedPermit = Object.assign({}, permit, {
    type:      displayType,
    typeLabel: displayType,
    ref:       permit.refPermit || "",
    division:  divisionLabel
  });

  const docEl = document.getElementById("printDocContent");
  if (docEl) docEl.dataset.landscape = "0";

  const showOld = getDefaultShowOldCode();
  const chkOld  = document.getElementById("chkPermitShowOldCode");
  if (chkOld) chkOld.checked = showOld;
  toggleDocOldCode("printDocContent", showOld);
  updatePdfFolderLabels();

  document.getElementById("printTypeLabel").textContent = displayType;
  document.getElementById("printPermitId").textContent  = permit.permitId;
  const divEl = document.getElementById("printDivision");
  if (divEl) divEl.textContent = divisionLabel;
  document.getElementById("printDate").textContent   = permit.date;
  document.getElementById("printTime").textContent   = formatTime12h(permit.time);
  document.getElementById("printEntity").textContent = permit.entity;
  document.getElementById("printStaff").textContent  = permit.staff;

  const statusText = permit.status || "معتمد";
  const statusEl   = document.getElementById("printStatus");
  let statusCls    = "status-completed";
  if (statusText.includes("بانتظار")) statusCls = "status-progress";
  else if (statusText.includes("رفض") || statusText.includes("عكس") || statusText.includes("ملغ")) statusCls = "status-rejected";
  statusEl.textContent = statusText;
  statusEl.className   = `doc-status-pill ${statusCls}`;

  const refWrap    = document.getElementById("printRefWrap");
  const refRow     = document.getElementById("printRefRow");
  const refCardVal = document.getElementById("printRefCardVal");
  if (permit.refPermit && permit.refPermit !== "-") {
    document.getElementById("printRef").textContent = permit.refPermit;
    if (refWrap)    refWrap.style.display  = "inline-flex";
    if (refRow)     refRow.style.display   = "flex";
    if (refCardVal) refCardVal.textContent = permit.refPermit;
  } else {
    if (refWrap) refWrap.style.display = "none";
    if (refRow)  refRow.style.display  = "none";
  }

  let totalQty = 0;
  const rowsHtml = (permit.items || []).map((it, idx) => {
    totalQty += Number(it.qty) || 0;
    return `
      <tr>
        <td class="doc-seq">${idx + 1}</td>
        <td class="doc-num" style="color:var(--primary-blue);">${escapeHtml(it.code)}</td>
        <td class="doc-num col-old-code" style="color:var(--text-muted);">${escapeHtml(it.oldCode || "-")}</td>
        <td class="doc-desc">${escapeHtml(it.desc)}</td>
        <td class="doc-num" style="font-size:13px;">${it.qty}</td>
      </tr>
    `;
  });

  renderSplitTableItems("printItemsBody", "printLastItemBody", rowsHtml);

  document.getElementById("printTotalLines").textContent = (permit.items || []).length;
  document.getElementById("printTotalQty").textContent   = roundQty(totalQty);

  renderDocNumberedNotes("printNotesWrap", "printNotesList", permit.notes || "");
  renderSafeQRCode("printQrContainer");
  document.getElementById("printModal").style.display = "flex";
}

function buildPermitDocExportConfig(permit, showOldCode) {
  const items    = permit.items || [];
  const totalQty = roundQty(items.reduce((s, it) => s + (Number(it.qty) || 0), 0));
  const leftRows = [
    { label: "مسؤول المخازن", value: permit.staff || "-" },
    { label: "حالة الإذن",    value: permit.status || "معتمد" }
  ];
  if (permit.refPermit && permit.refPermit !== "-") {
    leftRows.push({ label: "المرجع المرتبط", value: permit.refPermit });
  }

  const columns = [
    { header: "م",          key: "idx",  width: 7,  pdfWidth: 34, align: "center", bold: true },
    { header: "كود المنتج", key: "code", width: 18, pdfWidth: 74, align: "center", bold: true }
  ];
  if (showOldCode) {
    columns.push({ header: "كود المنتج القديم", key: "oldCode", width: 18, pdfWidth: 78, align: "center" });
  }
  columns.push(
    { header: "الوصف",  key: "desc", width: showOldCode ? 50 : 66, pdfWidth: "*", align: "right"  },
    { header: "الكمية", key: "qty",  width: 13, pdfWidth: 50, align: "center", bold: true }
  );

  return {
    fileNameBase:    `MEi_Permit_${permit.permitId}`,
    sheetName:       permit.typeLabel || "إذن تسليم",
    deptLabel:       "إدارة المخازن والمستودعات",
    docTitle:        permit.typeLabel || "إذن تسليم مخزني",
    docId:           permit.permitId,
    linkedBadgeText: (permit.refPermit && permit.refPermit !== "-") ? `المرجع المرتبط: ${permit.refPermit}` : "",
    rightAccentHex:  "#11294b",
    rightInfoRows: [
      { label: "القسم",          value: permit.division || resolvePermitDivisionLabel(permit) },
      { label: "التاريخ",        value: permit.date || "-" },
      { label: "الوقت",          value: formatTime12h(permit.time) || "-" },
      { label: "الجهة / العميل", value: permit.entity || "-", emphasis: true }
    ],
    leftInfoRows: leftRows,
    notes:        permit.notes || "",
    columns:      columns,
    rows: items.map((it, idx) => ({
      idx:     idx + 1,
      code:    it.code,
      oldCode: it.oldCode || "-",
      desc:    it.desc,
      qty:     Number(it.qty) || 0
    })),
    isPermit:   true,
    linesCount: items.length,
    totalQty:   totalQty,
    signatures: ["مسؤول المخازن", "مدير المفروشات", "العضو المنتدب التنفيذي"]
  };
}

function saveCurrentPermitPdf() {
  const permit = state.currentPrintedPermit;
  if (!permit) {
    showToast("لا يوجد إذن مفتوح للحفظ حالياً.", true);
    return;
  }
  const chk     = document.getElementById("chkPermitShowOldCode");
  const showOld = chk ? Boolean(chk.checked) : getDefaultShowOldCode();
  const cfg     = buildPermitDocExportConfig(permit, showOld);
  generateOfficialDocPdf(Object.assign({}, cfg, { fileName: `${cfg.fileNameBase}.pdf` }));
}

function savePermitByIdPdf(permitId) {
  const target = (permitId || "").toString().trim();
  const found  = groupLogsIntoPermits(state.logs).find(p => (p.permitId || "").trim() === target);
  if (!found) {
    showToast("تعذر العثور على بيانات الإذن المطلوب.", true);
    return;
  }
  const cfg = buildPermitDocExportConfig(found, getDefaultShowOldCode());
  generateOfficialDocPdf(Object.assign({}, cfg, { fileName: `${cfg.fileNameBase}.pdf` }));
}

function exportPermitObjectToExcel(permit, showOldCode) {
  if (!permit) return;
  const cfg = buildPermitDocExportConfig(permit, Boolean(showOldCode));
  exportOfficialDocExcel(Object.assign({}, cfg, { fileName: `${cfg.fileNameBase}.xlsx` }));
}

function exportCurrentPermitExcel() {
  const permit = state.currentPrintedPermit;
  if (!permit) {
    showToast("لا يوجد إذن مفتوح للتصدير حالياً.", true);
    return;
  }
  const chk     = document.getElementById("chkPermitShowOldCode");
  const showOld = chk ? Boolean(chk.checked) : getDefaultShowOldCode();
  exportPermitObjectToExcel(permit, showOld);
}

function exportPermitByIdExcel(permitId) {
  const target = (permitId || "").toString().trim();
  const found  = groupLogsIntoPermits(state.logs).find(p => (p.permitId || "").trim() === target);
  if (!found) return;
  exportPermitObjectToExcel(found, getDefaultShowOldCode());
}

async function renderAnalytics() {
  if (!state.permissions.canViewAnalytics) return;
  if (typeof Chart === "undefined") {
    if (_loadingChartJs || typeof loadVendorLib !== "function") return;
    _loadingChartJs = true;
    try {
      await loadVendorLib("chartjs");
    } catch (e) {
      showToast("تعذر تحميل مكتبة الرسوم البيانية؛ يرجى التحقق من الاتصال بالإنترنت.", true);
      _loadingChartJs = false;
      return;
    }
    _loadingChartJs = false;
    if (typeof Chart === "undefined") return;
  }

  const days       = Number(document.getElementById("analyticsDaysSelect").value) || 30;
  const refDate    = parseIsoDate(getServerTodayStr());
  const cutoffDate = new Date(refDate.getTime());
  cutoffDate.setDate(cutoffDate.getDate() - (days - 1));
  const cutoffStr  = formatIsoDate(cutoffDate);

  const activeLogs = (state.logs || []).filter(
    l => l.status !== "تم عكسه" && !l.permitId.startsWith("ADJ-") && !l.permitId.startsWith("STK-") && l.date >= cutoffStr
  );

  const dateLabels = [], dailyIn = {}, dailyOut = {};
  for (let d = 0; d < days; d++) {
    const dt = new Date(cutoffDate.getTime());
    dt.setDate(cutoffDate.getDate() + d);
    const iso = formatIsoDate(dt);
    dateLabels.push(iso);
    dailyIn[iso]  = 0;
    dailyOut[iso] = 0;
  }

  activeLogs.forEach(l => {
    if (dailyIn[l.date] === undefined) return;
    if (l.delta > 0) dailyIn[l.date]  += l.delta;
    if (l.delta < 0) dailyOut[l.date] += Math.abs(l.delta);
  });

  toggleEmptyChart("emptyInVsOut", activeLogs.length === 0);
  if (charts.inVsOut) charts.inVsOut.destroy();
  if (activeLogs.length > 0) {
    charts.inVsOut = new Chart(document.getElementById("chartInVsOut"), {
      type: "bar",
      data: {
        labels: dateLabels.map(d => d.slice(5)),
        datasets: [
          { label: "الوارد (إضافة/مرتجع)", data: dateLabels.map(d => roundQty(dailyIn[d])),  backgroundColor: "#0f766e", borderRadius: 4 },
          { label: "المُسلّم (تسليم)",     data: dateLabels.map(d => roundQty(dailyOut[d])), backgroundColor: "#761625", borderRadius: 4 }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
    });
  }

  const itemOutMap = new Map();
  activeLogs.forEach(l => {
    if (l.delta < 0) {
      const prev = itemOutMap.get(l.code) || { code: l.code, desc: l.desc, qty: 0 };
      prev.qty += Math.abs(l.delta);
      itemOutMap.set(l.code, prev);
    }
  });
  const top10 = Array.from(itemOutMap.values()).sort((a, b) => b.qty - a.qty).slice(0, 10);
  toggleEmptyChart("emptyTopItems", top10.length === 0);
  if (charts.topItems) charts.topItems.destroy();
  if (top10.length > 0) {
    charts.topItems = new Chart(document.getElementById("chartTopItems"), {
      type: "bar",
      data: {
        labels: top10.map(it => it.code),
        datasets: [{ label: "الكمية المُسلّمة", data: top10.map(it => roundQty(it.qty)), backgroundColor: "#11294b", borderRadius: 5 }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { afterLabel: (ctx) => truncateText(top10[ctx.dataIndex].desc, 55) } }
        },
        scales: { x: { beginAtZero: true } }
      }
    });
  }

  const entOutMap = new Map();
  activeLogs.forEach(l => {
    if (l.delta < 0) {
      const key = l.entity || "غير محدد";
      entOutMap.set(key, (entOutMap.get(key) || 0) + Math.abs(l.delta));
    }
  });
  const topEntities = Array.from(entOutMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);
  toggleEmptyChart("emptyEntities", topEntities.length === 0);
  if (charts.entities) charts.entities.destroy();
  if (topEntities.length > 0) {
    const palette = ["#11294b", "#761625", "#0f766e", "#b45309", "#1d4ed8", "#9333ea", "#0284c7", "#475569"];
    charts.entities = new Chart(document.getElementById("chartEntities"), {
      type: "doughnut",
      data: {
        labels: topEntities.map(e => e[0]),
        datasets: [{
          data: topEntities.map(e => roundQty(e[1])),
          backgroundColor: topEntities.map((_, idx) => palette[idx % palette.length]),
          borderWidth: 2,
          borderColor: "#ffffff"
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }
    });
  }

  const staffPermitMap = new Map();
  activeLogs.forEach(l => {
    const s = l.staff || "غير محدد";
    if (!staffPermitMap.has(s)) staffPermitMap.set(s, { outPermits: new Set(), inPermits: new Set() });
    if (l.delta < 0) staffPermitMap.get(s).outPermits.add(l.permitId);
    if (l.delta > 0) staffPermitMap.get(s).inPermits.add(l.permitId);
  });
  const staffNames = Array.from(staffPermitMap.keys());
  toggleEmptyChart("emptyStaff", staffNames.length === 0);
  if (charts.staff) charts.staff.destroy();
  if (staffNames.length > 0) {
    charts.staff = new Chart(document.getElementById("chartStaff"), {
      type: "bar",
      data: {
        labels: staffNames,
        datasets: [
          { label: "أذونات تسليم",       data: staffNames.map(s => staffPermitMap.get(s).outPermits.size), backgroundColor: "#761625", borderRadius: 5 },
          { label: "أذونات إضافة/مرتجع", data: staffNames.map(s => staffPermitMap.get(s).inPermits.size),  backgroundColor: "#0f766e", borderRadius: 5 }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
    });
  }
}

function toggleEmptyChart(id, show) {
  const el = document.getElementById(id);
  if (el) el.style.display = show ? "flex" : "none";
}

function getStagnantItems() {
  const days    = Math.max(1, Number(document.getElementById("stagnantDaysInput").value) || 30);
  const refDate = parseIsoDate(getServerTodayStr());

  const lastOutDateMap = new Map();
  (state.logs || []).forEach(l => {
    if (l.status === "تم عكسه" || l.permitId.startsWith("ADJ-") || l.permitId.startsWith("STK-")) return;
    if (l.delta < 0) {
      const prev = lastOutDateMap.get(l.code);
      if (!prev || l.date > prev) lastOutDateMap.set(l.code, l.date);
    }
  });

  const stagnant = [];
  state.inventory.forEach(item => {
    if (item.qty <= 0) return;
    const lastOut = lastOutDateMap.get(item.code) || "";
    if (!lastOut) {
      stagnant.push({ ...item, lastOut: "لم يُسلّم من قبل", stagnantDays: null });
    } else {
      const diffDays = Math.floor((refDate - parseIsoDate(lastOut)) / (1000 * 60 * 60 * 24));
      if (diffDays >= days) stagnant.push({ ...item, lastOut, stagnantDays: diffDays });
    }
  });

  stagnant.sort((a, b) => b.qty - a.qty);
  return stagnant;
}

function renderStagnantReport() {
  if (!state.permissions.canViewAnalytics) return;

  const stagnant = getStagnantItems();
  document.getElementById("stagnantCount").textContent    = stagnant.length.toLocaleString("en-US");
  document.getElementById("stagnantTotalQty").textContent = roundQty(stagnant.reduce((s, it) => s + it.qty, 0)).toLocaleString("en-US");

  const totalPages = Math.max(1, Math.ceil(stagnant.length / state.stagPageSize));
  if (state.stagPage > totalPages) state.stagPage = totalPages;
  const slice = stagnant.slice((state.stagPage - 1) * state.stagPageSize, state.stagPage * state.stagPageSize);

  const tbody = document.getElementById("stagnantTableBody");
  if (slice.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(8, "🧊", "لا توجد أصناف راكدة وفق المدة المحددة", "");
  } else {
    tbody.innerHTML = slice.map(it => {
      const safeCode   = escapeAttr(it.code);
      const statusText = (it.stagnantDays === null) ? "بلا حركة تسليم" : `منذ ${it.stagnantDays} يوماً`;
      return `
        <tr>
          <td class="code-cell">${escapeHtml(it.code)}</td>
          <td class="old-code-cell">${formatOldCodeCellHtml(it.oldCode)}</td>
          <td style="text-align:center;">${renderDivisionBadge(it.division)}</td>
          <td class="desc-cell">${escapeHtml(truncateText(it.desc, 120))}</td>
          <td style="text-align:center;"><span class="qty-badge qty-low">${it.qty}</span></td>
          <td style="text-align:center; direction:ltr;">${escapeHtml(it.lastOut)}</td>
          <td style="text-align:center; font-weight:700; color:var(--primary-red);">${statusText}</td>
          <td style="text-align:center;"><button type="button" class="btn btn-outline btn-xs" onclick="openItemCard('${safeCode}')">📋 الكارت</button></td>
        </tr>
      `;
    }).join("");
  }

  document.getElementById("stagnantPageInfo").textContent = `صفحة ${state.stagPage} من ${totalPages}`;
  document.getElementById("btnStagPrev").disabled         = state.stagPage <= 1;
  document.getElementById("btnStagNext").disabled         = state.stagPage >= totalPages;
}

function changeStagPage(delta) {
  state.stagPage += delta;
  renderStagnantReport();
}

function exportInventoryExcel() {
  const filtered    = getFilteredInventory();
  const today       = getServerTodayStr();
  const isConDept   = state.permissions && state.permissions.department === "CONSUMPTION";
  const showFinInit = shouldShowFinanceInitialPriceCol();
  const showConCol  = typeof shouldShowInventoryConsumptionCol === "function" && shouldShowInventoryConsumptionCol();
  const cols = [
    { header: "كود المنتج",        key: "code",     width: 20, align: "center" },
    { header: "كود المنتج القديم", key: "oldCode",  width: 20, align: "center" },
    { header: "القسم",             key: "division", width: 14, align: "center" },
    { header: "الوصف",             key: "desc",     width: 55, align: "right"  },
    { header: "الكمية المتاحة",    key: "qty",      width: 16, align: "center" }
  ];
  if (state.permissions.canSeeCost) {
    cols.push({ header: "التكلفة (EGP)", key: "costEgp", width: 16, align: "center", numFmt: "#,##0.00" });
  }
  if (showFinInit) {
    cols.push({ header: "سعر البيع المبدئي (EGP)", key: "initialSalePrice", width: 22, align: "center", numFmt: "#,##0.00" });
  }
  if (showConCol) {
    cols.push({ header: "الاستهلاكات", key: "consumptionsText", width: 40, align: "right" });
  }

  exportExcelRTL({
    fileName:    isConDept ? `MEi_Nefertity_Consumptions_${today}.xlsx` : `MEi_Inventory_${today}.xlsx`,
    sheetName:   isConDept ? "أصناف واستهلاكات المفروشات" : "جرد المخزون",
    titleBanner: isConDept
      ? `تقرير أصناف واستهلاكات المفروشات (Nefertity) — مجموعة المحمدين (${today})`
      : `تقرير جرد المخزون المتاح — مجموعة المحمدين للتجارة والاستيراد والتصدير (${today})`,
    columns: cols,
    rows: filtered.map(it => {
      const r = { code: it.code, oldCode: it.oldCode, division: it.division || "-", desc: it.desc, qty: it.qty };
      if (state.permissions.canSeeCost) r.costEgp = it.costEgp || 0;
      if (showFinInit) r.initialSalePrice = it.initialSalePrice || 0;
      if (showConCol) r.consumptionsText = formatInventoryConsumptionPlainText(it);
      return r;
    })
  });
}

function exportLowStockExcel() {
  const threshold = state.settings.lowStockThreshold || 5;
  const lowItems  = state.inventory.filter(it => it.qty > 0 && it.qty <= threshold);
  const today     = getServerTodayStr();

  exportExcelRTL({
    fileName:    `MEi_LowStock_${today}.xlsx`,
    sheetName:   "نواقص المخزون",
    titleBanner: `تقرير نواقص المخزون (رصيد أقل من أو يساوي ${threshold}) — ${today}`,
    columns: [
      { header: "كود المنتج",        key: "code",      width: 20, align: "center" },
      { header: "كود المنتج القديم", key: "oldCode",   width: 20, align: "center" },
      { header: "القسم",             key: "division",  width: 14, align: "center" },
      { header: "الوصف",             key: "desc",      width: 55, align: "right"  },
      { header: "الكمية المتبقية",   key: "qty",       width: 18, align: "center" },
      { header: "حد التنبيه",        key: "threshold", width: 14, align: "center" }
    ],
    rows: lowItems.map(it => ({ code: it.code, oldCode: it.oldCode, division: it.division || "-", desc: it.desc, qty: it.qty, threshold }))
  });
}

function exportLogsExcel() {
  const filtered = getFilteredLogs();
  const today    = getServerTodayStr();

  exportExcelRTL({
    fileName:    `MEi_Warehouse_Movements_${today}.xlsx`,
    sheetName:   "سجل حركات المخزون",
    titleBanner: `سجل أذونات وحركات المخزون — مجموعة المحمدين (${today})`,
    columns: [
      { header: "رقم الإذن",         key: "permitId",  width: 24, align: "center" },
      { header: "نوع الحركة",        key: "typeLabel", width: 15, align: "center" },
      { header: "القسم",             key: "division",  width: 14, align: "center" },
      { header: "التاريخ",           key: "date",      width: 14, align: "center" },
      { header: "الوقت",             key: "time12",    width: 14, align: "center" },
      { header: "كود المنتج",        key: "code",      width: 18, align: "center" },
      { header: "كود المنتج القديم", key: "oldCode",   width: 18, align: "center" },
      { header: "الوصف",             key: "desc",      width: 42, align: "right"  },
      { header: "الرصيد قبل",        key: "beforeQty", width: 13, align: "center" },
      { header: "الحركة",            key: "delta",     width: 12, align: "center" },
      { header: "الرصيد بعد",        key: "afterQty",  width: 13, align: "center" },
      { header: "الجهة / السبب",     key: "entity",    width: 20, align: "center" },
      { header: "المسؤول",           key: "staff",     width: 18, align: "center" },
      { header: "ملاحظات",           key: "notes",     width: 28, align: "right"  },
      { header: "الحالة",            key: "status",    width: 13, align: "center" },
      { header: "المرجع",            key: "refPermit", width: 24, align: "center" }
    ],
    rows: filtered.map(l => Object.assign({}, l, { time12: formatTime12h(l.time) }))
  });
}

function exportStagnantExcel() {
  const stagnant = getStagnantItems();
  const today    = getServerTodayStr();

  exportExcelRTL({
    fileName:    `MEi_Stagnant_Items_${today}.xlsx`,
    sheetName:   "الأصناف الراكدة",
    titleBanner: `تقرير الأصناف الراكدة بالمخزون — ${today}`,
    columns: [
      { header: "كود المنتج",        key: "code",      width: 20, align: "center" },
      { header: "كود المنتج القديم", key: "oldCode",   width: 20, align: "center" },
      { header: "القسم",             key: "division",  width: 14, align: "center" },
      { header: "الوصف",             key: "desc",      width: 52, align: "right"  },
      { header: "الرصيد الراكد",     key: "qty",       width: 16, align: "center" },
      { header: "تاريخ آخر تسليم",   key: "lastOut",   width: 18, align: "center" },
      { header: "حالة الركود",       key: "daysLabel", width: 18, align: "center" }
    ],
    rows: stagnant.map(it => ({
      code:      it.code,
      oldCode:   it.oldCode,
      division:  it.division || "-",
      desc:      it.desc,
      qty:       it.qty,
      lastOut:   it.lastOut,
      daysLabel: it.stagnantDays === null ? "بلا حركة تسليم" : `منذ ${it.stagnantDays} يوماً`
    }))
  });
}