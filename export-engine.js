function getDefaultShowOldCode() {
  return state.settings.showOldCodeDefault !== false;
}

function toggleDocOldCode(containerId, show) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.classList.toggle("doc-hide-old-code", !show);
}

function parseNumberedNotes(notesInput) {
  const rawList = Array.isArray(notesInput) ? notesInput : [notesInput || ""];
  const lines   = [];
  rawList.forEach(chunk => {
    const str = (chunk || "").toString();
    if (!str.trim()) return;
    str.split(/\r?\n/).forEach(part => {
      const cleaned = part
        .trim()
        .replace(/^([0-9٠-٩]+[\.\-\)\:\s]+|[-•*]+\s*)/, "")
        .trim();
      if (cleaned) lines.push(cleaned);
    });
  });
  return lines;
}

function renderDocNumberedNotes(wrapId, listId, notesInput) {
  const wrap = document.getElementById(wrapId);
  const list = document.getElementById(listId);
  if (!wrap || !list) return;
  const lines = parseNumberedNotes(notesInput);
  if (lines.length === 0) {
    list.innerHTML     = "";
    wrap.style.display = "none";
    return;
  }
  list.innerHTML     = lines.map(txt => `<li>${escapeHtml(txt)}</li>`).join("");
  wrap.style.display = "block";
}

function renderSplitTableItems(mainTbodyId, lastTbodyId, rowsHtmlArr) {
  const mainBody = document.getElementById(mainTbodyId);
  const lastBody = document.getElementById(lastTbodyId);
  if (!mainBody || !lastBody) return;

  const list = Array.isArray(rowsHtmlArr) ? rowsHtmlArr : [];
  if (list.length === 0) {
    mainBody.innerHTML = "";
    lastBody.innerHTML = "";
    return;
  }
  if (list.length === 1) {
    mainBody.innerHTML = "";
    lastBody.innerHTML = list[0];
    return;
  }
  mainBody.innerHTML = list.slice(0, -1).join("");
  lastBody.innerHTML = list[list.length - 1];
  if (list.length % 2 === 0 && lastBody.firstElementChild) {
    lastBody.firstElementChild.classList.add("row-even");
  }
}

function mountQrImageToBox(qrBox, dataUrl) {
  if (!qrBox) return;
  qrBox.innerHTML = "";
  if (dataUrl) {
    const img  = document.createElement("img");
    img.src    = dataUrl;
    img.width  = 62;
    img.height = 62;
    img.alt    = "MEi QR";
    qrBox.appendChild(img);
  } else {
    qrBox.innerHTML = `<div style="width:62px; height:62px; display:flex; align-items:center; justify-content:center; font-size:10px; color:#64748b; text-align:center;">MEi<br>QR</div>`;
  }
}

function renderSafeQRCode(containerId) {
  const qrBox = document.getElementById(containerId);
  if (!qrBox) return;
  const dataUrl = getOfficialQrDataUrl();
  if (dataUrl) {
    mountQrImageToBox(qrBox, dataUrl);
    return;
  }
  mountQrImageToBox(qrBox, null);
  if (typeof loadVendorLib === "function") {
    loadVendorLib("qrcode").then(() => {
      const boxNow = document.getElementById(containerId);
      const urlNow = getOfficialQrDataUrl();
      if (boxNow && urlNow) mountQrImageToBox(boxNow, urlNow);
    }).catch(() => {});
  }
}

function getOfficialQrDataUrl() {
  if (state.cachedQrDataUrl) return state.cachedQrDataUrl;
  if (typeof QRCode === "undefined") return null;

  try {
    const tempDiv = document.createElement("div");
    tempDiv.style.display = "none";
    document.body.appendChild(tempDiv);

    new QRCode(tempDiv, {
      text:         COMPANY_WEBSITE_URL,
      width:        200,
      height:       200,
      colorDark:    "#11294b",
      colorLight:   "#ffffff",
      correctLevel: QRCode.CorrectLevel ? QRCode.CorrectLevel.M : undefined
    });

    const canvas = tempDiv.querySelector("canvas");
    if (canvas) {
      state.cachedQrDataUrl = canvas.toDataURL("image/png");
    } else {
      const img = tempDiv.querySelector("img");
      if (img && img.src) state.cachedQrDataUrl = img.src;
    }
    document.body.removeChild(tempDiv);
    return state.cachedQrDataUrl;
  } catch (e) {
    return null;
  }
}

function loadImageElement(src) {
  return new Promise(resolve => {
    if (!src) { resolve(null); return; }
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload  = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src     = src;
    } catch (e) {
      resolve(null);
    }
  });
}

async function getLogoImageElement() {
  if (state.cachedLogoImg) return state.cachedLogoImg;
  const img = await loadImageElement("logo.jpg");
  if (img) state.cachedLogoImg = img;
  return img;
}

async function getQrImageElement() {
  if (state.cachedQrImg) return state.cachedQrImg;
  if (typeof QRCode === "undefined" && typeof loadVendorLib === "function") {
    try { await loadVendorLib("qrcode"); } catch (e) {}
  }
  const url = getOfficialQrDataUrl();
  if (!url) return null;
  const img = await loadImageElement(url);
  if (img) state.cachedQrImg = img;
  return img;
}

function openFsDb() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) { reject(new Error("no-idb")); return; }
    const req = indexedDB.open(PDF_FS_DB_NAME, 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PDF_FS_STORE)) db.createObjectStore(PDF_FS_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
}

async function idbGet(storeName, key) {
  try {
    const db = await openFsDb();
    return await new Promise((resolve, reject) => {
      const tx  = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror   = () => reject(req.error);
    });
  } catch (e) {
    return null;
  }
}

async function idbSet(storeName, key, val) {
  try {
    const db = await openFsDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror    = () => reject(tx.error);
    });
  } catch (e) {}
}

async function loadSavedPdfDirHandle() {
  const handle = await idbGet(PDF_FS_STORE, PDF_FS_DIR_KEY);
  if (handle && handle.name) {
    state.pdfDirHandle = handle;
    state.pdfDirName   = handle.name;
  }
  updatePdfFolderLabels();
}

function updatePdfFolderLabels() {
  const labelText = state.pdfDirName
    ? `📁 المجلد المحفوظ: ${state.pdfDirName}`
    : "📁 المجلد: التنزيلات الافتراضية";
  document.querySelectorAll("[data-pdf-folder-label]").forEach(el => {
    el.textContent = labelText;
    el.title       = labelText;
  });
}

async function pickDefaultPdfFolder() {
  if (!("showDirectoryPicker" in window)) {
    showToast("ميزة الحفظ المباشر في مجلد محدد تتطلب Chrome/Edge أو تفعيل خيار File System Access — سيتم التنزيل مباشرة لمجلد التنزيلات.", true);
    return;
  }
  try {
    const dirHandle = await window.showDirectoryPicker({ mode: "readwrite" });
    if (dirHandle) {
      state.pdfDirHandle = dirHandle;
      state.pdfDirName   = dirHandle.name || "المجلد المختار";
      await idbSet(PDF_FS_STORE, PDF_FS_DIR_KEY, dirHandle);
      updatePdfFolderLabels();
      showToast(`تم تثبيت مجلد الحفظ التلقائي: (${state.pdfDirName}) وسيتم حفظ ملفات PDF فيه مباشرة.`);
    }
  } catch (e) {
    if (e && e.name !== "AbortError") {
      showToast("تعذر اختيار المجلد، سيتم استخدام التنزيل الافتراضي.", true);
    }
  }
}

async function savePdfBlobToPreferredLocation(blob, fileName) {
  if (state.pdfDirHandle) {
    try {
      let perm = await state.pdfDirHandle.queryPermission({ mode: "readwrite" });
      if (perm !== "granted") {
        perm = await state.pdfDirHandle.requestPermission({ mode: "readwrite" });
      }
      if (perm === "granted") {
        const fileHandle = await state.pdfDirHandle.getFileHandle(fileName, { create: true });
        const writable   = await fileHandle.createWritable();
        await writable.write(blob);
        await writable.close();
        showToast(`تم حفظ ملف PDF مباشرة داخل مجلد (${state.pdfDirName}): ${fileName}`);
        return true;
      }
    } catch (e) {}
  }

  if ("showSaveFilePicker" in window) {
    try {
      const pickerOpts = {
        suggestedName: fileName,
        types: [{ description: "PDF Document", accept: { "application/pdf": [".pdf"] } }]
      };
      if (state.pdfDirHandle) pickerOpts.startIn = state.pdfDirHandle;
      const fileHandle = await window.showSaveFilePicker(pickerOpts);
      const writable   = await fileHandle.createWritable();
      await writable.write(blob);
      await writable.close();
      showToast(`تم حفظ ملف PDF بنجاح: ${fileName}`);
      return true;
    } catch (e) {
      if (e && e.name === "AbortError") return false;
    }
  }

  const url  = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href     = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 400);
  showToast(`تم تنزيل ملف PDF بنجاح: ${fileName}`);
  return true;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r || 0, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawCanvasVectorIcon(ctx, kind, cx, cy, sz) {
  ctx.save();
  const r = sz / 2;
  if (kind === "pin") {
    ctx.fillStyle = "#e11d48";
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.25, r * 0.58, Math.PI, 0, false);
    ctx.lineTo(cx, cy + r * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.25, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "globe") {
    ctx.strokeStyle = "#0284c7";
    ctx.lineWidth   = 1.7;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.78, cy);
    ctx.lineTo(cx + r * 0.78, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 0.38, r * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === "mail") {
    ctx.strokeStyle = "#6366f1";
    ctx.lineWidth   = 1.7;
    ctx.strokeRect(cx - r * 0.8, cy - r * 0.55, r * 1.6, r * 1.1);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.8, cy - r * 0.55);
    ctx.lineTo(cx, cy + r * 0.08);
    ctx.lineTo(cx + r * 0.8, cy - r * 0.55);
    ctx.stroke();
  } else if (kind === "phone") {
    ctx.fillStyle = "#be123c";
    drawRoundedRectPath(ctx, cx - r * 0.75, cy - r * 0.45, r * 1.5, r * 0.95, 3);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - r * 0.35, cy - r * 0.12, r * 0.7, r * 0.38);
  } else if (kind === "fax") {
    ctx.strokeStyle = "#475569";
    ctx.lineWidth   = 1.7;
    ctx.strokeRect(cx - r * 0.72, cy - r * 0.18, r * 1.44, r * 0.78);
    ctx.strokeRect(cx - r * 0.45, cy - r * 0.68, r * 0.9, r * 0.5);
  } else if (kind === "mobile") {
    ctx.strokeStyle = "#1e3a8a";
    ctx.lineWidth   = 1.7;
    drawRoundedRectPath(ctx, cx - r * 0.48, cy - r * 0.8, r * 0.96, r * 1.6, 2.5);
    ctx.stroke();
    ctx.fillStyle = "#1e3a8a";
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.52, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function wrapCanvasTextLines(ctx, text, maxWidth) {
  const str = (text === null || text === undefined) ? "" : String(text);
  if (!str) return [""];
  const limit      = Math.max(40, Number(maxWidth) || 200);
  const paragraphs = str.split(/\r?\n/);
  const result     = [];

  paragraphs.forEach(para => {
    const clean = para.trim();
    if (!clean) { result.push(""); return; }
    if (ctx.measureText(clean).width <= limit) {
      result.push(clean);
      return;
    }

    const words = clean.split(/\s+/);
    let line    = "";
    for (let i = 0; i < words.length; i++) {
      const w    = words[i];
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width <= limit || !line) {
        line = test;
      } else {
        result.push(line);
        line = w;
      }
    }
    if (line) result.push(line);
  });

  return result.length > 0 ? result : [""];
}

async function generateOfficialDocPdf(docOpts) {
  startSteppedLoader("pdf");
  try {
    if (typeof loadVendorLib === "function") {
      await loadVendorLib("jspdf");
    }
    const JsPDFCtor = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
    if (!JsPDFCtor) {
      stopSteppedLoader();
      showToast("مكتبة توليد PDF غير محملة؛ يرجى التحقق من الاتصال بالإنترنت أو استخدام الطباعة الورقية.", true);
      return;
    }

    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.all([
          document.fonts.ready,
          document.fonts.load("700 24px Cairo"),
          document.fonts.load("800 30px Cairo")
        ]);
      } catch (e) {}
    }

    const [logoImg, qrImg] = await Promise.all([
      getLogoImageElement(),
      getQrImageElement()
    ]);

    const cols           = docOpts.columns || [];
    const isLandscape    = docOpts.orientation === "landscape" || cols.length > 7;
    const W              = isLandscape ? 2339 : 1654;
    const H              = isLandscape ? 1654 : 2339;
    const mmW            = isLandscape ? 297  : 210;
    const mmH            = isLandscape ? 210  : 297;
    const MX             = 68;
    const CW             = W - 2 * MX;
    const HEADER_END_Y   = 232;
    const FOOTER_LINE_Y  = H - 91;
    const CONTENT_BOTTOM = FOOTER_LINE_Y - 24;
    const PX_TO_MM       = mmW / W;

    const fixedScale = isLandscape ? (CW / 820) : (CW / 547);
    const starIdxs   = [];
    const rawWidths  = cols.map((c, i) => {
      if (c.pdfWidth === "*") {
        starIdxs.push(i);
        return 0;
      }
      return Math.round((Number(c.pdfWidth) || 64) * fixedScale);
    });

    let fixedSum = rawWidths.reduce((s, v) => s + v, 0);
    if (starIdxs.length > 0) {
      const minStarTotal = starIdxs.length * (isLandscape ? 320 : 250);
      if (fixedSum > CW - minStarTotal && fixedSum > 0) {
        const shrink = (CW - minStarTotal) / fixedSum;
        for (let i = 0; i < rawWidths.length; i++) {
          if (rawWidths[i] > 0) rawWidths[i] = Math.max(58, Math.round(rawWidths[i] * shrink));
        }
        fixedSum = rawWidths.reduce((s, v) => s + v, 0);
      }
      const eachStar = Math.max(180, Math.floor((CW - fixedSum) / starIdxs.length));
      starIdxs.forEach(idx => { rawWidths[idx] = eachStar; });
    } else if (fixedSum > 0) {
      const ratio = CW / fixedSum;
      for (let i = 0; i < rawWidths.length; i++) rawWidths[i] = Math.round(rawWidths[i] * ratio);
    }

    const totalAllocated = rawWidths.reduce((s, v) => s + v, 0);
    if (cols.length > 0 && totalAllocated !== CW) {
      const adjustIdx = starIdxs.length > 0 ? starIdxs[0] : (cols.length - 1);
      rawWidths[adjustIdx] += (CW - totalAllocated);
    }

    const colGeom = [];
    let curRightX = W - MX;
    cols.forEach((c, i) => {
      const w = rawWidths[i];
      curRightX -= w;
      colGeom.push({ col: c, x: curRightX, w: w });
    });

    const pages = [];
    const createNewPage = () => {
      const canvas  = document.createElement("canvas");
      canvas.width  = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
      ctx.textBaseline = "middle";

      drawRoundedRectPath(ctx, MX, 44, CW * 0.30, 12, 5);
      ctx.fillStyle = "#761625";
      ctx.fill();
      drawRoundedRectPath(ctx, MX + CW * 0.30 - 4, 44, CW * 0.70 + 4, 12, 5);
      ctx.fillStyle = "#11294b";
      ctx.fill();

      const qrSize = 132;
      const qrX    = MX;
      const qrY    = 74;
      drawRoundedRectPath(ctx, qrX, qrY, qrSize, qrSize, 16);
      ctx.fillStyle   = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#dbe2ea";
      ctx.lineWidth   = 2;
      ctx.stroke();
      if (qrImg) {
        ctx.drawImage(qrImg, qrX + 9, qrY + 9, qrSize - 18, qrSize - 18);
      }

      const cBoxX = qrX + qrSize + 20;
      const cBoxY = 80;
      const cBoxW = 638;
      const cBoxH = 120;
      drawRoundedRectPath(ctx, cBoxX, cBoxY, cBoxW, cBoxH, 16);
      ctx.fillStyle   = "#fafcff";
      ctx.fill();
      ctx.strokeStyle = "#dbe2ea";
      ctx.lineWidth   = 2;
      ctx.stroke();

      const cDivX = cBoxX + 356;
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth   = 2;
      ctx.beginPath();
      ctx.moveTo(cDivX, cBoxY + 18);
      ctx.lineTo(cDivX, cBoxY + cBoxH - 18);
      ctx.stroke();

      ctx.direction = "ltr";
      ctx.textAlign = "left";
      ctx.font      = "700 18.5px 'Cairo', Arial, sans-serif";

      const leftContacts = [
        { icon: "pin",   text: "Factory: Fakous, Sharqia, Egypt", color: "#1e293b" },
        { icon: "globe", text: "Website: www.meigroup.shop",      color: "#11294b" },
        { icon: "mail",  text: "Email: info@mei-uniform.com",     color: "#11294b" }
      ];
      const rightContacts = [
        { icon: "phone",  text: "Tel: +20 55 397 0049",     color: "#1e293b" },
        { icon: "fax",    text: "Fax: +20 55 397 7363",     color: "#1e293b" },
        { icon: "mobile", text: "Mobile: +20 10 5557 7220", color: "#1e293b" }
      ];

      leftContacts.forEach((item, idx) => {
        const ly = cBoxY + 26 + idx * 34;
        drawCanvasVectorIcon(ctx, item.icon, cBoxX + 24, ly, 18);
        ctx.fillStyle = item.color;
        ctx.fillText(item.text, cBoxX + 42, ly);
      });
      rightContacts.forEach((item, idx) => {
        const ly = cBoxY + 26 + idx * 34;
        drawCanvasVectorIcon(ctx, item.icon, cDivX + 24, ly, 18);
        ctx.fillStyle = item.color;
        ctx.fillText(item.text, cDivX + 42, ly);
      });

      const logoSize = 114;
      const logoX    = W - MX - logoSize;
      const logoY    = 82;
      if (logoImg) {
        ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
      }

      const brandRightX = logoImg ? (logoX - 18) : (W - MX);
      ctx.direction = "rtl";
      ctx.textAlign = "right";
      ctx.font      = "800 26.5px 'Cairo', Arial, sans-serif";
      ctx.fillStyle = "#11294b";
      ctx.fillText("مجموعة المحمدين للتجارة والإستيراد والتصدير", brandRightX, 104);

      ctx.direction = "ltr";
      ctx.textAlign = "right";
      ctx.font      = "800 29px 'Cairo', Arial, sans-serif";
      ctx.fillStyle = "#761625";
      ctx.fillText("MEi Group", brandRightX, 142);

      ctx.direction = "rtl";
      ctx.textAlign = "right";
      ctx.font      = "700 23px 'Cairo', Arial, sans-serif";
      ctx.fillStyle = "#11294b";
      ctx.fillText(docOpts.deptLabel || "إدارة المبيعات", brandRightX, 178);

      ctx.save();
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth   = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(MX, HEADER_END_Y - 10);
      ctx.lineTo(W - MX, HEADER_END_Y - 10);
      ctx.stroke();
      ctx.restore();

      const pageObj = {
        canvas,
        ctx,
        links: [
          { x: qrX, y: qrY, w: qrSize, h: qrSize, url: COMPANY_WEBSITE_URL },
          { x: cBoxX + 36, y: cBoxY + 42, w: 300, h: 30, url: COMPANY_WEBSITE_URL },
          { x: cBoxX + 36, y: cBoxY + 76, w: 300, h: 30, url: "mailto:info@mei-uniform.com" }
        ]
      };
      pages.push(pageObj);
      return pageObj;
    };

    const drawTableHeader = (ctx, startY) => {
      const hH = 58;
      colGeom.forEach(g => {
        ctx.fillStyle = "#11294b";
        ctx.fillRect(g.x, startY, g.w, hH);
        ctx.strokeStyle = "#1e3a5f";
        ctx.lineWidth   = 1.2;
        ctx.strokeRect(g.x, startY, g.w, hH);

        ctx.direction = "rtl";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.font      = `700 ${isLandscape ? 19 : 20}px 'Cairo', Arial, sans-serif`;
        const hLines  = wrapCanvasTextLines(ctx, g.col.header, g.w - 14);
        const lh      = 23;
        const baseY   = startY + (hH - (hLines.length - 1) * lh) / 2;
        hLines.forEach((ln, idx) => {
          ctx.fillText(ln, g.x + g.w / 2, baseY + idx * lh);
        });
      });

      ctx.fillStyle = "#761625";
      ctx.fillRect(MX, startY + hH - 4, CW, 4);
      return startY + hH;
    };

    const measureRowLayout = (ctx, rObj) => {
      const cellLines = [];
      let maxLines    = 1;

      colGeom.forEach(g => {
        const c       = g.col;
        const rawVal  = rObj[c.key] !== undefined && rObj[c.key] !== null ? rObj[c.key] : "";
        const txt     = (typeof rawVal === "number" && c.numFmt) ? formatMoney(rawVal) : String(rawVal);
        const isBold  = Boolean(c.bold || c.key === "idx" || c.key === "code" || c.key === "lineTotal");
        const isDesc  = c.align === "right";
        const fSize   = isDesc ? 19 : (isLandscape ? 18.5 : 20);
        ctx.font      = `${isBold ? "800" : "600"} ${fSize}px 'Cairo', Arial, sans-serif`;

        let lines;
        if (isDesc) {
          lines = wrapCanvasTextLines(ctx, txt, g.w - 24);
        } else if (txt.includes("\n") || ctx.measureText(txt).width > (g.w - 14)) {
          lines = wrapCanvasTextLines(ctx, txt, g.w - 14);
        } else {
          lines = [txt];
        }

        if (lines.length > maxLines) maxLines = lines.length;
        cellLines.push({ g, c, lines, isBold, isDesc, fSize });
      });

      const lineH = isLandscape ? 27 : 29;
      const rowH  = Math.max(52, maxLines * lineH + 22);
      return { rowH, lineH, cellLines };
    };

    const drawMeasuredRow = (ctx, startY, rowInfo, rowIdx) => {
      const bg = (rowIdx % 2 === 1) ? "#f8fafc" : "#ffffff";
      rowInfo.cellLines.forEach(cl => {
        const { g, c, lines, isBold, isDesc, fSize } = cl;
        ctx.fillStyle = bg;
        ctx.fillRect(g.x, startY, g.w, rowInfo.rowH);
        ctx.strokeStyle = "#dbe2ea";
        ctx.lineWidth   = 1.2;
        ctx.strokeRect(g.x, startY, g.w, rowInfo.rowH);

        ctx.font      = `${isBold ? "800" : "600"} ${fSize}px 'Cairo', Arial, sans-serif`;
        ctx.fillStyle = (c.key === "idx" || c.key === "code" || c.key === "lineTotal")
          ? "#11294b"
          : (c.key === "oldCode" ? "#64748b" : "#1e293b");

        const totalTextH = (lines.length - 1) * rowInfo.lineH;
        const firstY     = startY + (rowInfo.rowH - totalTextH) / 2;

        if (isDesc) {
          ctx.direction = "rtl";
          ctx.textAlign = "right";
          lines.forEach((ln, idx) => {
            ctx.fillText(ln, g.x + g.w - 12, firstY + idx * rowInfo.lineH);
          });
        } else {
          ctx.textAlign = "center";
          lines.forEach((ln, idx) => {
            ctx.direction = /[\u0600-\u06FF]/.test(ln || "") ? "rtl" : "ltr";
            ctx.fillText(ln, g.x + g.w / 2, firstY + idx * rowInfo.lineH);
          });
        }
      });

      return startY + rowInfo.rowH;
    };

    const noteLines = parseNumberedNotes(docOpts.notesList || docOpts.notes || "");

    const measureClosingBlock = (ctx) => {
      let totalH       = 18;
      let tafLines     = [];
      let wrappedNotes = [];

      if (docOpts.isPermit) {
        totalH += 64 + 14 + 58 + 16;
      } else if (!docOpts.isConsumption && !docOpts.hideTotals) {
        ctx.font   = "700 21px 'Cairo', Arial, sans-serif";
        tafLines   = wrapCanvasTextLines(ctx, docOpts.tafqeetText || "", CW - 460 - 52);
        const totH = Math.max(122, 68 + tafLines.length * 30);
        totalH    += totH + 16;
      }

      if (noteLines.length > 0) {
        ctx.font = "700 20px 'Cairo', Arial, sans-serif";
        noteLines.forEach((ln, idx) => {
          const w = wrapCanvasTextLines(ctx, `${idx + 1}. ${ln}`, CW - 48);
          wrappedNotes.push(w);
        });
        const totalNoteLines = wrappedNotes.reduce((s, arr) => s + arr.length, 0);
        totalH += (52 + totalNoteLines * 29 + 16) + 16;
      }

      totalH += 126;
      return { totalH, tafLines, wrappedNotes };
    };

    const drawClosingBlock = (ctx, startY, metrics) => {
      let y = startY + 16;

      if (docOpts.isPermit) {
        const sumH = 62;
        drawRoundedRectPath(ctx, MX, y, CW, sumH, 12);
        ctx.fillStyle   = "#f8fafc";
        ctx.fill();
        ctx.strokeStyle = "#dbe2ea";
        ctx.lineWidth   = 2;
        ctx.stroke();
        ctx.fillStyle = "#11294b";
        ctx.fillRect(W - MX - 7, y + 2, 7, sumH - 4);

        ctx.direction = "rtl";
        ctx.textAlign = "right";
        ctx.font      = "800 23px 'Cairo', Arial, sans-serif";
        ctx.fillStyle = "#11294b";
        ctx.fillText(`إجمالي عدد الأصناف: ${docOpts.linesCount || 0}`, W - MX - 28, y + sumH / 2);

        ctx.textAlign = "left";
        ctx.fillStyle = "#761625";
        ctx.fillText(`إجمالي عدد القطع: ${docOpts.totalQty || 0}`, MX + 28, y + sumH / 2);
        y += sumH + 14;

        const recH = 56;
        ctx.save();
        drawRoundedRectPath(ctx, MX, y, CW, recH, 10);
        ctx.fillStyle   = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth   = 1.8;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.restore();

        ctx.direction = "rtl";
        ctx.textAlign = "center";
        ctx.font      = "700 20px 'Cairo', Arial, sans-serif";
        ctx.fillStyle = "#475569";
        const third   = CW / 3;
        ctx.fillText("اسم المستلم: ........................", W - MX - third * 0.5, y + recH / 2);
        ctx.fillText("رقم الهوية / الهاتف: ................", W - MX - third * 1.5, y + recH / 2);
        ctx.fillText("توقيع الاستلام: ......................", W - MX - third * 2.5, y + recH / 2);
        y += recH + 16;
      } else if (!docOpts.isConsumption && !docOpts.hideTotals) {
        const gtW  = 430;
        const gap  = 22;
        const tafW = CW - gtW - gap;
        const totH = Math.max(122, 68 + metrics.tafLines.length * 30);

        drawRoundedRectPath(ctx, MX, y, gtW, totH, 12);
        ctx.fillStyle = "#11294b";
        ctx.fill();
        ctx.fillStyle = "#761625";
        ctx.fillRect(MX + 2, y + totH - 8, gtW - 4, 8);

        ctx.direction = "rtl";
        ctx.textAlign = "center";
        ctx.font      = "700 20px 'Cairo', Arial, sans-serif";
        ctx.fillStyle = "#cbd5e1";
        ctx.fillText("إجمالي سعر البيع النهائي", MX + gtW / 2, y + totH * 0.34);

        ctx.direction = /[\u0600-\u06FF]/.test(docOpts.summaryTotalText || "") ? "rtl" : "ltr";
        ctx.font      = "800 32px 'Cairo', Arial, sans-serif";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(docOpts.summaryTotalText || "0.00", MX + gtW / 2, y + totH * 0.68);

        const tafX = MX + gtW + gap;
        drawRoundedRectPath(ctx, tafX, y, tafW, totH, 12);
        ctx.fillStyle   = "#f8fafc";
        ctx.fill();
        ctx.strokeStyle = "#dbe2ea";
        ctx.lineWidth   = 2;
        ctx.stroke();
        ctx.fillStyle = "#11294b";
        ctx.fillRect(tafX + tafW - 7, y + 2, 7, totH - 4);

        ctx.direction = "rtl";
        ctx.textAlign = "right";
        ctx.font      = "700 19px 'Cairo', Arial, sans-serif";
        ctx.fillStyle = "#64748b";
        ctx.fillText("إجمالي المبلغ كتابةً:", tafX + tafW - 24, y + 24);

        ctx.font      = "800 21px 'Cairo', Arial, sans-serif";
        ctx.fillStyle = "#11294b";
        metrics.tafLines.forEach((ln, idx) => {
          ctx.fillText(ln, tafX + tafW - 24, y + 54 + idx * 30);
        });

        ctx.font      = "700 19px 'Cairo', Arial, sans-serif";
        ctx.fillStyle = "#475569";
        ctx.fillText(
          `إجمالي عدد الأصناف: ${docOpts.linesCount || 0}  •  إجمالي القطع: ${docOpts.totalQty || 0}`,
          tafX + tafW - 24,
          y + totH - 22
        );
        y += totH + 16;
      }

      if (metrics.wrappedNotes.length > 0) {
        const totalNoteLines = metrics.wrappedNotes.reduce((s, arr) => s + arr.length, 0);
        const notesH         = 52 + totalNoteLines * 29 + 14;

        drawRoundedRectPath(ctx, MX, y, CW, notesH, 12);
        ctx.fillStyle   = "#fffbeb";
        ctx.fill();
        ctx.strokeStyle = "#fde68a";
        ctx.lineWidth   = 2;
        ctx.stroke();
        ctx.fillStyle = "#b45309";
        ctx.fillRect(W - MX - 7, y + 2, 7, notesH - 4);

        ctx.direction = "rtl";
        ctx.textAlign = "right";
        ctx.font      = "800 21.5px 'Cairo', Arial, sans-serif";
        ctx.fillStyle = "#92400e";
        ctx.fillText("الملاحظات والشروط:", W - MX - 24, y + 26);

        ctx.font      = "700 20px 'Cairo', Arial, sans-serif";
        ctx.fillStyle = "#334155";
        let ny = y + 58;
        metrics.wrappedNotes.forEach(linesArr => {
          linesArr.forEach(ln => {
            ctx.fillText(ln, W - MX - 24, ny);
            ny += 29;
          });
        });
        y += notesH + 18;
      }

      const sigs  = docOpts.signatures || ["إدارة المبيعات", "الإدارة المالية", "العضو المنتدب التنفيذي"];
      const third = CW / 3;
      sigs.forEach((title, idx) => {
        const cx = W - MX - third * (idx + 0.5);
        ctx.direction = "rtl";
        ctx.textAlign = "center";
        ctx.font      = "800 22px 'Cairo', Arial, sans-serif";
        ctx.fillStyle = "#11294b";
        ctx.fillText(title, cx, y + 24);

        ctx.save();
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth   = 2;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(cx - third * 0.36, y + 88);
        ctx.lineTo(cx + third * 0.36, y + 88);
        ctx.stroke();
        ctx.restore();
      });

      return y + 110;
    };

    let page = createNewPage();
    let ctx  = page.ctx;
    let curY = HEADER_END_Y + 6;

    const hasLinked = Boolean(docOpts.linkedBadgeText);
    const titleBoxW = 560;
    const titleBoxH = hasLinked ? 142 : 108;
    const titleBoxX = (W - titleBoxW) / 2;
    const titleMidY = curY + titleBoxH / 2;

    const gradR = ctx.createLinearGradient(titleBoxX + titleBoxW + 24, titleMidY, W - MX, titleMidY);
    gradR.addColorStop(0, "rgba(17,41,75,0.35)");
    gradR.addColorStop(1, "rgba(17,41,75,0.03)");
    ctx.fillStyle = gradR;
    ctx.fillRect(titleBoxX + titleBoxW + 24, titleMidY - 1.5, (W - MX) - (titleBoxX + titleBoxW + 24), 3);

    const gradL = ctx.createLinearGradient(MX, titleMidY, titleBoxX - 24, titleMidY);
    gradL.addColorStop(0, "rgba(17,41,75,0.03)");
    gradL.addColorStop(1, "rgba(17,41,75,0.35)");
    ctx.fillStyle = gradL;
    ctx.fillRect(MX, titleMidY - 1.5, (titleBoxX - 24) - MX, 3);

    drawRoundedRectPath(ctx, titleBoxX, curY, titleBoxW, titleBoxH, 14);
    ctx.fillStyle   = "#f8fafc";
    ctx.fill();
    ctx.strokeStyle = "#dbe2ea";
    ctx.lineWidth   = 2;
    ctx.stroke();
    ctx.fillStyle = "#11294b";
    ctx.fillRect(titleBoxX + 4, curY, titleBoxW - 8, 5);
    ctx.fillStyle = "#761625";
    ctx.fillRect(titleBoxX + 4, curY + titleBoxH - 4, titleBoxW - 8, 4);

    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.font      = "800 32px 'Cairo', Arial, sans-serif";
    ctx.fillStyle = "#11294b";
    ctx.fillText(docOpts.docTitle || "", W / 2, curY + 34);

    ctx.direction = "ltr";
    ctx.font      = "800 22px 'Cairo', Arial, sans-serif";
    const idText  = docOpts.docId || "";
    const pillW   = Math.max(240, ctx.measureText(idText).width + 54);
    const pillX   = (W - pillW) / 2;
    const pillY   = curY + 56;
    drawRoundedRectPath(ctx, pillX, pillY, pillW, 38, 19);
    ctx.fillStyle   = "#fef2f2";
    ctx.fill();
    ctx.strokeStyle = "#fecaca";
    ctx.lineWidth   = 1.8;
    ctx.stroke();
    ctx.fillStyle = "#761625";
    ctx.fillText(idText, W / 2, pillY + 19);

    if (hasLinked) {
      ctx.direction = "rtl";
      ctx.font      = "700 18.5px 'Cairo', Arial, sans-serif";
      ctx.fillStyle = "#11294b";
      ctx.fillText(docOpts.linkedBadgeText, W / 2, curY + 116);
    }

    curY += titleBoxH + 16;

    const rightRows = docOpts.rightInfoRows || [];
    const leftRows  = docOpts.leftInfoRows  || [];
    const cardGap   = 22;
    const cardW     = (CW - cardGap) / 2;
    const rowStep   = 38;
    const cardH     = Math.max(rightRows.length, leftRows.length, 3) * rowStep + 26;

    const drawInfoCard = (rows, cx, accentHex) => {
      drawRoundedRectPath(ctx, cx, curY, cardW, cardH, 13);
      ctx.fillStyle   = "#f8fafc";
      ctx.fill();
      ctx.strokeStyle = "#dbe2ea";
      ctx.lineWidth   = 2;
      ctx.stroke();
      ctx.fillStyle = accentHex;
      ctx.fillRect(cx + cardW - 7, curY + 2, 7, cardH - 4);

      const startRowY = curY + (cardH - rows.length * rowStep) / 2 + rowStep / 2;
      rows.forEach((it, idx) => {
        const ry = startRowY + idx * rowStep;
        if (idx > 0) {
          ctx.save();
          ctx.strokeStyle = "#e2e8f0";
          ctx.lineWidth   = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(cx + 18, ry - rowStep / 2);
          ctx.lineTo(cx + cardW - 22, ry - rowStep / 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.direction = "rtl";
        ctx.textAlign = "right";
        ctx.font      = "700 20px 'Cairo', Arial, sans-serif";
        ctx.fillStyle = "#64748b";
        ctx.fillText(`${it.label}:`, cx + cardW - 24, ry);

        const valStr  = String(it.value || "-");
        const hasAr   = /[\u0600-\u06FF]/.test(valStr);
        ctx.direction = hasAr ? "rtl" : "ltr";
        ctx.textAlign = "left";
        ctx.font      = `${it.emphasis ? "800 21.5px" : "700 20px"} 'Cairo', Arial, sans-serif`;
        ctx.fillStyle = it.emphasis ? "#11294b" : "#1e293b";
        ctx.fillText(truncateText(valStr, 54), cx + 20, ry);
      });
    };

    drawInfoCard(leftRows,  MX,                  "#761625");
    drawInfoCard(rightRows, MX + cardW + cardGap, docOpts.rightAccentHex || "#11294b");
    curY += cardH + 14;

    if (docOpts.salutationBlock) {
      const sb           = docOpts.salutationBlock;
      ctx.font           = "700 20.5px 'Cairo', Arial, sans-serif";
      const openingLines = wrapCanvasTextLines(ctx, sb.openingText || "", CW - 48);
      const salH         = 48 + 34 + openingLines.length * 29 + 18;

      drawRoundedRectPath(ctx, MX, curY, CW, salH, 12);
      ctx.fillStyle   = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#dbe2ea";
      ctx.lineWidth   = 2;
      ctx.stroke();

      ctx.direction = "rtl";
      ctx.textAlign = "right";
      ctx.font      = "800 22px 'Cairo', Arial, sans-serif";
      ctx.fillStyle = "#11294b";
      ctx.fillText(sb.rightText || "", W - MX - 24, curY + 25);

      ctx.textAlign = "left";
      ctx.fillText(sb.leftText || "", MX + 24, curY + 25);

      ctx.save();
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth   = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(MX + 20, curY + 46);
      ctx.lineTo(W - MX - 20, curY + 46);
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = "center";
      ctx.font      = "800 21px 'Cairo', Arial, sans-serif";
      ctx.fillStyle = "#1e293b";
      ctx.fillText(sb.greeting || "تحية طيبة وبعد ،،،", W / 2, curY + 69);

      ctx.font      = "700 20.5px 'Cairo', Arial, sans-serif";
      ctx.fillStyle = "#1e293b";
      openingLines.forEach((ln, idx) => {
        ctx.fillText(ln, W / 2, curY + 102 + idx * 29);
      });

      curY += salH + 14;
    }

    const allRows        = docOpts.rows || [];
    const closingMetrics = measureClosingBlock(ctx);

    curY = drawTableHeader(ctx, curY);

    for (let i = 0; i < allRows.length; i++) {
      const isLast  = (i === allRows.length - 1);
      const rowInfo = measureRowLayout(ctx, allRows[i]);
      const needed  = isLast ? (rowInfo.rowH + closingMetrics.totalH) : rowInfo.rowH;

      if (curY + needed > CONTENT_BOTTOM) {
        page = createNewPage();
        ctx  = page.ctx;
        curY = drawTableHeader(ctx, HEADER_END_Y + 8);
      }

      curY = drawMeasuredRow(ctx, curY, rowInfo, i);

      if (i > 0 && i % 40 === 0) {
        await new Promise(r => setTimeout(r, 0));
      }
    }

    if (allRows.length === 0 && curY + closingMetrics.totalH > CONTENT_BOTTOM) {
      page = createNewPage();
      ctx  = page.ctx;
      curY = HEADER_END_Y + 12;
    }
    drawClosingBlock(ctx, curY, closingMetrics);

    const totalPages = pages.length;
    const useJpeg    = totalPages > 5;
    const imgFormat  = useJpeg ? "JPEG" : "PNG";
    const pdf        = new JsPDFCtor({ orientation: isLandscape ? "l" : "p", unit: "mm", format: "a4", compress: true });

    for (let pIdx = 0; pIdx < totalPages; pIdx++) {
      const pg   = pages[pIdx];
      const pCtx = pg.ctx;

      pCtx.strokeStyle = "#cbd5e1";
      pCtx.lineWidth   = 1.8;
      pCtx.beginPath();
      pCtx.moveTo(MX, FOOTER_LINE_Y);
      pCtx.lineTo(W - MX, FOOTER_LINE_Y);
      pCtx.stroke();

      pCtx.direction = "rtl";
      pCtx.textAlign = "right";
      pCtx.font      = "700 17.5px 'Cairo', Arial, sans-serif";
      pCtx.fillStyle = "#475569";
      pCtx.fillText(CREDIT_FOOTER_TEXT, W - MX, FOOTER_LINE_Y + 34);

      pCtx.direction = "rtl";
      pCtx.textAlign = "left";
      pCtx.font      = "800 18.5px 'Cairo', Arial, sans-serif";
      pCtx.fillStyle = "#11294b";
      pCtx.fillText(`صفحة ${pIdx + 1} من ${totalPages}`, MX, FOOTER_LINE_Y + 34);

      if (pIdx > 0) pdf.addPage("a4", isLandscape ? "l" : "p");
      const dataUrl = useJpeg
        ? pg.canvas.toDataURL("image/jpeg", 0.92)
        : pg.canvas.toDataURL("image/png");
      pdf.addImage(dataUrl, imgFormat, 0, 0, mmW, mmH, undefined, "FAST");

      (pg.links || []).forEach(lk => {
        pdf.link(lk.x * PX_TO_MM, lk.y * PX_TO_MM, lk.w * PX_TO_MM, lk.h * PX_TO_MM, { url: lk.url });
      });

      if (pIdx % 8 === 0) {
        await new Promise(r => setTimeout(r, 0));
      }
    }

    const pdfBlob = pdf.output("blob");
    stopSteppedLoader();
    await savePdfBlobToPreferredLocation(pdfBlob, docOpts.fileName || "MEi_Document.pdf");
  } catch (err) {
    stopSteppedLoader();
    showToast("حدث خطأ أثناء توليد ملف PDF: " + err.message, true);
  }
}

function triggerCleanPrint(sourceContainerId) {
  const sourceEl = document.getElementById(sourceContainerId);
  const stageEl  = document.getElementById("printStage");
  if (!sourceEl || !stageEl) return;

  const oldStyle = document.getElementById("dynamicPrintOrientation");
  if (oldStyle) oldStyle.remove();

  if (sourceEl.dataset.landscape === "1") {
    const st = document.createElement("style");
    st.id = "dynamicPrintOrientation";
    st.textContent = "@page { size: A4 landscape; margin: 8mm 8mm 14mm 8mm; }";
    document.head.appendChild(st);
  }

  const clone = sourceEl.cloneNode(true);
  clone.querySelectorAll(".permit-qr-box").forEach(box => {
    box.querySelectorAll("canvas").forEach(c => c.remove());
    const imgs = box.querySelectorAll("img");
    for (let i = 1; i < imgs.length; i++) imgs[i].remove();
  });

  stageEl.innerHTML = "";
  stageEl.appendChild(clone);

  setTimeout(() => {
    window.print();
  }, 150);
}

window.addEventListener("afterprint", () => {
  const stageEl = document.getElementById("printStage");
  if (stageEl) stageEl.innerHTML = "";
  const oldStyle = document.getElementById("dynamicPrintOrientation");
  if (oldStyle) oldStyle.remove();
});

async function exportExcelRTL({ fileName, sheetName, columns, rows, titleBanner, metaLines, summaryRow }) {
  if (typeof canExportExcelBulk === "function" && !canExportExcelBulk()) {
    showToast("صلاحية تصدير الجرد والتقارير الجماعية Excel موقوفة حالياً من مسؤول النظام.", true);
    return;
  }
  if (!rows || rows.length === 0) {
    showToast("لا توجد بيانات متاحة للتصدير حالياً.", true);
    return;
  }

  startSteppedLoader("excel");
  try {
    if (typeof loadVendorLib === "function") {
      await loadVendorLib("exceljs");
    }
    if (typeof ExcelJS === "undefined") {
      showToast("مكتبة تصدير الإكسيل غير محملة حالياً، يرجى التحقق من الاتصال بالإنترنت.", true);
      return;
    }

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "MEi Group - مجموعة المحمدين للتجارة والاستيراد والتصدير";
    const sheet = workbook.addWorksheet(sheetName, { views: [{ rightToLeft: true }] });

    const colCount = columns.length;
    columns.forEach((col, i) => {
      sheet.getColumn(i + 1).width = col.width || 18;
    });

    let currentRowIdx = 1;

    if (titleBanner) {
      sheet.mergeCells(currentRowIdx, 1, currentRowIdx, colCount);
      const tCell = sheet.getCell(currentRowIdx, 1);
      tCell.value = titleBanner;
      tCell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FF11294B" } };
      tCell.font  = { color: { argb: "FFFFFFFF" }, bold: true, size: 14, name: "Arial" };
      tCell.alignment = { vertical: "middle", horizontal: "center" };
      sheet.getRow(currentRowIdx).height = 34;
      currentRowIdx++;
    }

    if (Array.isArray(metaLines) && metaLines.length > 0) {
      metaLines.forEach(lineText => {
        sheet.mergeCells(currentRowIdx, 1, currentRowIdx, colCount);
        const mCell = sheet.getCell(currentRowIdx, 1);
        mCell.value = lineText;
        mCell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
        mCell.font  = { color: { argb: "FF11294B" }, bold: true, size: 11, name: "Arial" };
        mCell.alignment = { vertical: "middle", horizontal: "right" };
        sheet.getRow(currentRowIdx).height = 24;
        currentRowIdx++;
      });
      currentRowIdx++;
    }

    const headerRowIdx = currentRowIdx;
    const headerRow    = sheet.getRow(headerRowIdx);
    headerRow.height   = 30;
    columns.forEach((col, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = col.header;
      cell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FF11294B" } };
      cell.font  = { color: { argb: "FFFFFFFF" }, bold: true, size: 12, name: "Arial" };
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      cell.border = {
        top:    { style: "thin",   color: { argb: "FF11294B" } },
        left:   { style: "thin",   color: { argb: "FF11294B" } },
        bottom: { style: "medium", color: { argb: "FF761625" } },
        right:  { style: "thin",   color: { argb: "FF11294B" } }
      };
    });
    currentRowIdx++;

    rows.forEach((rObj, rIdx) => {
      const row = sheet.getRow(currentRowIdx);
      columns.forEach((col, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = rObj[col.key] !== undefined ? rObj[col.key] : "";
        cell.font  = { size: 11, name: "Arial" };
        cell.alignment = { vertical: "middle", horizontal: col.align || "center", wrapText: true };
        if (col.numFmt && typeof cell.value === "number") cell.numFmt = col.numFmt;
        if (rIdx % 2 === 1) {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
        }
        cell.border = {
          top:    { style: "thin", color: { argb: "FFD1D5DB" } },
          left:   { style: "thin", color: { argb: "FFD1D5DB" } },
          bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
          right:  { style: "thin", color: { argb: "FFD1D5DB" } }
        };
      });
      currentRowIdx++;
    });

    if (summaryRow) {
      const sRow  = sheet.getRow(currentRowIdx);
      sRow.height = 28;
      columns.forEach((col, cIdx) => {
        const cell = sRow.getCell(cIdx + 1);
        cell.value = summaryRow[col.key] !== undefined ? summaryRow[col.key] : "";
        cell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF2F2" } };
        cell.font  = { color: { argb: "FF761625" }, bold: true, size: 12, name: "Arial" };
        cell.alignment = { vertical: "middle", horizontal: col.align || "center" };
        if (col.numFmt && typeof cell.value === "number") cell.numFmt = col.numFmt;
        cell.border = {
          top:    { style: "medium", color: { argb: "FF11294B" } },
          left:   { style: "thin",   color: { argb: "FFD1D5DB" } },
          bottom: { style: "medium", color: { argb: "FF11294B" } },
          right:  { style: "thin",   color: { argb: "FFD1D5DB" } }
        };
      });
      currentRowIdx++;
    }

    sheet.pageSetup = {
      paperSize:      9,
      orientation:    colCount > 7 ? "landscape" : "portrait",
      fitToPage:      true,
      fitToWidth:     1,
      fitToHeight:    0,
      printTitlesRow: `${headerRowIdx}:${headerRowIdx}`,
      margins:        { left: 0.3, right: 0.3, top: 0.4, bottom: 0.65, header: 0.2, footer: 0.25 }
    };
    sheet.headerFooter = {
      oddFooter: `&R&"Arial,Bold"&8${CREDIT_FOOTER_TEXT}&L&"Arial,Bold"&9صفحة &P من &N`
    };

    const buffer  = await workbook.xlsx.writeBuffer();
    const blob    = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const link    = document.createElement("a");
    link.href     = URL.createObjectURL(blob);
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);

    showToast(`تم تصدير الملف (${fileName}) بنجاح.`);
  } catch (err) {
    showToast("حدث خطأ أثناء تجهيز ملف الإكسيل: " + err.message, true);
  } finally {
    stopSteppedLoader();
  }
}

async function exportOfficialDocExcel(docOpts) {
  if (typeof canExportExcelDocs === "function" && !canExportExcelDocs()) {
    showToast("صلاحية تصدير المستندات الفردية Excel موقوفة حالياً من مسؤول النظام.", true);
    return;
  }
  if (!docOpts || !Array.isArray(docOpts.rows) || docOpts.rows.length === 0) {
    showToast("لا توجد بنود متاحة للتصدير في هذا المستند.", true);
    return;
  }

  startSteppedLoader("excel");
  try {
    if (typeof loadVendorLib === "function") {
      await loadVendorLib("exceljs");
    }
    if (typeof ExcelJS === "undefined") {
      showToast("مكتبة تصدير الإكسيل غير محملة حالياً، يرجى التحقق من الاتصال بالإنترنت.", true);
      return;
    }

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "MEi Group - مجموعة المحمدين للتجارة والاستيراد والتصدير";
    const sheet = workbook.addWorksheet(docOpts.sheetName || "المستند الرسمي", {
      views: [{ rightToLeft: true }]
    });

    const cols   = docOpts.columns || [];
    const colCnt = cols.length;
    const splitC = Math.ceil(colCnt / 2);

    cols.forEach((col, i) => {
      sheet.getColumn(i + 1).width = col.width || 16;
    });

    let r = 1;

    sheet.mergeCells(r, 1, r, colCnt);
    const b1 = sheet.getCell(r, 1);
    b1.value = `مجموعة المحمدين للتجارة والإستيراد والتصدير — MEi Group (${docOpts.deptLabel || "إدارة المبيعات"})`;
    b1.font  = { name: "Arial", size: 13.5, bold: true, color: { argb: "FFFFFFFF" } };
    b1.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FF11294B" } };
    b1.alignment = { horizontal: "center", vertical: "middle" };
    b1.border = { bottom: { style: "thick", color: { argb: "FF761625" } } };
    sheet.getRow(r).height = 32;
    r++;

    sheet.mergeCells(r, 1, r, splitC);
    sheet.mergeCells(r, splitC + 1, r, colCnt);
    const cRight = sheet.getCell(r, 1);
    const cLeft  = sheet.getCell(r, splitC + 1);
    cRight.value = "Factory: Fakous, Sharqia, Egypt  |  Website: www.meigroup.shop  |  Email: info@mei-uniform.com";
    cLeft.value  = "Tel: +20 55 397 0049  |  Fax: +20 55 397 7363  |  Mobile: +20 10 5557 7220";
    [cRight, cLeft].forEach(c => {
      c.font      = { name: "Arial", size: 9, bold: true, color: { argb: "FF334155" } };
      c.fill      = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      c.border    = { bottom: { style: "thin", color: { argb: "FFCBD5E1" } } };
    });
    sheet.getRow(r).height = 24;
    r++;

    sheet.mergeCells(r, 1, r, colCnt);
    const linkCell = sheet.getCell(r, 1);
    linkCell.value = { text: "الموقع الرسمي للمجموعة: https://meigroup.shop/", hyperlink: COMPANY_WEBSITE_URL };
    linkCell.font  = { name: "Arial", size: 10, bold: true, underline: true, color: { argb: "FF11294B" } };
    linkCell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
    linkCell.alignment = { horizontal: "center", vertical: "middle" };
    sheet.getRow(r).height = 20;
    r++;

    sheet.mergeCells(r, 1, r, colCnt);
    const tCell = sheet.getCell(r, 1);
    tCell.value = docOpts.docTitle || "";
    tCell.font  = { name: "Arial", size: 13.5, bold: true, color: { argb: "FF11294B" } };
    tCell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
    tCell.alignment = { horizontal: "center", vertical: "middle" };
    tCell.border = { top: { style: "medium", color: { argb: "FF11294B" } } };
    sheet.getRow(r).height = 25;
    r++;

    sheet.mergeCells(r, 1, r, colCnt);
    const idCell = sheet.getCell(r, 1);
    idCell.value = `${docOpts.docId || ""}${docOpts.linkedBadgeText ? "   |   " + docOpts.linkedBadgeText : ""}`;
    idCell.font  = { name: "Arial", size: 11.5, bold: true, color: { argb: "FF761625" } };
    idCell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF2F2" } };
    idCell.alignment = { horizontal: "center", vertical: "middle" };
    idCell.border = { bottom: { style: "medium", color: { argb: "FF761625" } } };
    sheet.getRow(r).height = 23;
    r++;

    const rightInfo = docOpts.rightInfoRows || [];
    const leftInfo  = docOpts.leftInfoRows  || [];
    const infoCount = Math.max(rightInfo.length, leftInfo.length);

    for (let i = 0; i < infoCount; i++) {
      sheet.mergeCells(r, 1, r, splitC);
      sheet.mergeCells(r, splitC + 1, r, colCnt);
      const rc    = sheet.getCell(r, 1);
      const lc    = sheet.getCell(r, splitC + 1);
      const rItem = rightInfo[i];
      const lItem = leftInfo[i];

      rc.value = rItem ? `${rItem.label}: ${rItem.value}` : "";
      lc.value = lItem ? `${lItem.label}: ${lItem.value}` : "";

      [rc, lc].forEach(c => {
        c.font      = { name: "Arial", size: 10.5, bold: true, color: { argb: "FF11294B" } };
        c.fill      = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
        c.alignment = { horizontal: "right", vertical: "middle", wrapText: true };
        c.border    = {
          top:    { style: "thin", color: { argb: "FFE2E8F0" } },
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
          left:   { style: "thin", color: { argb: "FFCBD5E1" } },
          right:  { style: "thin", color: { argb: "FFCBD5E1" } }
        };
      });
      sheet.getRow(r).height = 22;
      r++;
    }

    if (docOpts.salutationBlock) {
      const sb = docOpts.salutationBlock;
      r++;
      sheet.mergeCells(r, 1, r, splitC);
      sheet.mergeCells(r, splitC + 1, r, colCnt);
      const sR = sheet.getCell(r, 1);
      const sL = sheet.getCell(r, splitC + 1);
      sR.value = sb.rightText || "";
      sL.value = sb.leftText  || "";
      sR.font  = { name: "Arial", size: 11, bold: true, color: { argb: "FF11294B" } };
      sL.font  = { name: "Arial", size: 11, bold: true, color: { argb: "FF11294B" } };
      sR.alignment = { horizontal: "right", vertical: "middle" };
      sL.alignment = { horizontal: "left",  vertical: "middle" };
      sheet.getRow(r).height = 22;
      r++;

      sheet.mergeCells(r, 1, r, colCnt);
      const gCell = sheet.getCell(r, 1);
      gCell.value = sb.greeting || "تحية طيبة وبعد ،،،";
      gCell.font  = { name: "Arial", size: 10.5, bold: true, color: { argb: "FF1E293B" } };
      gCell.alignment = { horizontal: "center", vertical: "middle" };
      sheet.getRow(r).height = 20;
      r++;

      sheet.mergeCells(r, 1, r, colCnt);
      const oCell = sheet.getCell(r, 1);
      oCell.value = sb.openingText || "";
      oCell.font  = { name: "Arial", size: 10.5, bold: true, color: { argb: "FF1E293B" } };
      oCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      sheet.getRow(r).height = 24;
      r++;
    }

    r++;
    const headerRowIdx = r;
    const hRow         = sheet.getRow(headerRowIdx);
    hRow.height        = 28;
    cols.forEach((col, idx) => {
      const cell = hRow.getCell(idx + 1);
      cell.value = col.header;
      cell.font  = { name: "Arial", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FF11294B" } };
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      cell.border = {
        top:    { style: "thin",   color: { argb: "FF11294B" } },
        bottom: { style: "medium", color: { argb: "FF761625" } },
        left:   { style: "thin",   color: { argb: "FF334155" } },
        right:  { style: "thin",   color: { argb: "FF334155" } }
      };
    });
    r++;

    docOpts.rows.forEach((rObj, rIdx) => {
      const row = sheet.getRow(r);
      const bg  = (rIdx % 2 === 1) ? "FFF8FAFC" : "FFFFFFFF";
      cols.forEach((col, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = rObj[col.key] !== undefined && rObj[col.key] !== null ? rObj[col.key] : "";
        cell.font  = { name: "Arial", size: 10.5, bold: Boolean(col.bold), color: { argb: "FF1E293B" } };
        cell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
        cell.alignment = { horizontal: col.align === "right" ? "right" : "center", vertical: "middle", wrapText: true };
        if (col.numFmt && typeof cell.value === "number") cell.numFmt = col.numFmt;
        cell.border = {
          top:    { style: "thin", color: { argb: "FFDBE2EA" } },
          bottom: { style: "thin", color: { argb: "FFDBE2EA" } },
          left:   { style: "thin", color: { argb: "FFDBE2EA" } },
          right:  { style: "thin", color: { argb: "FFDBE2EA" } }
        };
      });
      r++;
    });

    r++;
    if (docOpts.isPermit) {
      sheet.mergeCells(r, 1, r, splitC);
      sheet.mergeCells(r, splitC + 1, r, colCnt);
      const p1 = sheet.getCell(r, 1);
      const p2 = sheet.getCell(r, splitC + 1);
      p1.value = `إجمالي عدد الأصناف: ${docOpts.linesCount || 0}`;
      p2.value = `إجمالي عدد القطع: ${docOpts.totalQty || 0}`;
      [p1, p2].forEach(c => {
        c.font      = { name: "Arial", size: 11, bold: true, color: { argb: "FF11294B" } };
        c.fill      = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
        c.alignment = { horizontal: "center", vertical: "middle" };
        c.border    = {
          top:    { style: "thin", color: { argb: "FF11294B" } },
          bottom: { style: "thin", color: { argb: "FF11294B" } }
        };
      });
      sheet.getRow(r).height = 25;
      r += 2;

      sheet.mergeCells(r, 1, r, colCnt);
      const recCell = sheet.getCell(r, 1);
      recCell.value = "اسم المستلم: ..............................     |     رقم الهوية / الهاتف: ..............................     |     توقيع الاستلام: ..............................";
      recCell.font  = { name: "Arial", size: 10, bold: true, color: { argb: "FF475569" } };
      recCell.alignment = { horizontal: "center", vertical: "middle" };
      recCell.border = {
        top:    { style: "dashed", color: { argb: "FFCBD5E1" } },
        bottom: { style: "dashed", color: { argb: "FFCBD5E1" } },
        left:   { style: "dashed", color: { argb: "FFCBD5E1" } },
        right:  { style: "dashed", color: { argb: "FFCBD5E1" } }
      };
      sheet.getRow(r).height = 26;
      r += 2;
    } else if (!docOpts.isConsumption && !docOpts.hideTotals) {
      sheet.mergeCells(r, 1, r + 1, colCnt - 2);
      const tafCell = sheet.getCell(r, 1);
      tafCell.value = `إجمالي المبلغ كتابةً: ${docOpts.tafqeetText || ""}\nإجمالي عدد الأصناف: ${docOpts.linesCount || 0}  •  إجمالي القطع: ${docOpts.totalQty || 0}`;
      tafCell.font  = { name: "Arial", size: 10.5, bold: true, color: { argb: "FF11294B" } };
      tafCell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      tafCell.alignment = { horizontal: "right", vertical: "middle", wrapText: true };
      tafCell.border = {
        top:    { style: "thin",   color: { argb: "FFCBD5E1" } },
        bottom: { style: "thin",   color: { argb: "FFCBD5E1" } },
        left:   { style: "thin",   color: { argb: "FFCBD5E1" } },
        right:  { style: "medium", color: { argb: "FF11294B" } }
      };

      sheet.mergeCells(r, colCnt - 1, r, colCnt);
      const gtLbl = sheet.getCell(r, colCnt - 1);
      gtLbl.value = "إجمالي سعر البيع النهائي";
      gtLbl.font  = { name: "Arial", size: 10, bold: true, color: { argb: "FFCBD5E1" } };
      gtLbl.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FF11294B" } };
      gtLbl.alignment = { horizontal: "center", vertical: "middle" };

      sheet.mergeCells(r + 1, colCnt - 1, r + 1, colCnt);
      const gtVal = sheet.getCell(r + 1, colCnt - 1);
      gtVal.value = docOpts.summaryTotalText || "0.00";
      gtVal.font  = { name: "Arial", size: 13.5, bold: true, color: { argb: "FFFFFFFF" } };
      gtVal.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FF11294B" } };
      gtVal.alignment = { horizontal: "center", vertical: "middle" };
      gtVal.border = { bottom: { style: "thick", color: { argb: "FF761625" } } };

      sheet.getRow(r).height     = 22;
      sheet.getRow(r + 1).height = 28;
      r += 3;
    }

    const noteLines = parseNumberedNotes(docOpts.notesList || docOpts.notes || "");
    if (noteLines.length > 0) {
      sheet.mergeCells(r, 1, r, colCnt);
      const nhCell = sheet.getCell(r, 1);
      nhCell.value = "الملاحظات والشروط:";
      nhCell.font  = { name: "Arial", size: 10.5, bold: true, color: { argb: "FF92400E" } };
      nhCell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFBEB" } };
      nhCell.alignment = { horizontal: "right", vertical: "middle" };
      nhCell.border = { top: { style: "thin", color: { argb: "FFFDE68A" } } };
      sheet.getRow(r).height = 22;
      r++;

      noteLines.forEach((txt, idx) => {
        sheet.mergeCells(r, 1, r, colCnt);
        const nlCell = sheet.getCell(r, 1);
        nlCell.value = `${idx + 1}. ${txt}`;
        nlCell.font  = { name: "Arial", size: 10, bold: true, color: { argb: "FF334155" } };
        nlCell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFBEB" } };
        nlCell.alignment = { horizontal: "right", vertical: "middle", wrapText: true };
        if (idx === noteLines.length - 1) {
          nlCell.border = { bottom: { style: "thin", color: { argb: "FFFDE68A" } } };
        }
        sheet.getRow(r).height = 20;
        r++;
      });
      r++;
    }

    const sigs  = docOpts.signatures || ["إدارة المبيعات", "الإدارة المالية", "العضو المنتدب التنفيذي"];
    const c1End = Math.max(1, Math.floor(colCnt / 3));
    const c2End = Math.max(c1End + 1, Math.floor((colCnt * 2) / 3));

    sheet.mergeCells(r, 1, r, c1End);
    sheet.mergeCells(r, c1End + 1, r, c2End);
    sheet.mergeCells(r, c2End + 1, r, colCnt);
    [
      { col: 1,         text: sigs[0] || "" },
      { col: c1End + 1, text: sigs[1] || "" },
      { col: c2End + 1, text: sigs[2] || "" }
    ].forEach(s => {
      const cell = sheet.getCell(r, s.col);
      cell.value = s.text;
      cell.font  = { name: "Arial", size: 11, bold: true, color: { argb: "FF11294B" } };
      cell.alignment = { horizontal: "center", vertical: "middle" };
    });
    sheet.getRow(r).height = 22;
    r++;

    sheet.mergeCells(r, 1, r, c1End);
    sheet.mergeCells(r, c1End + 1, r, c2End);
    sheet.mergeCells(r, c2End + 1, r, colCnt);
    [1, c1End + 1, c2End + 1].forEach(col => {
      const cell = sheet.getCell(r, col);
      cell.value = "........................................";
      cell.font  = { name: "Arial", size: 10, color: { argb: "FF64748B" } };
      cell.alignment = { horizontal: "center", vertical: "bottom" };
    });
    sheet.getRow(r).height = 30;

    sheet.pageSetup = {
      paperSize:      9,
      orientation:    (docOpts.orientation === "landscape" || colCnt > 7) ? "landscape" : "portrait",
      fitToPage:      true,
      fitToWidth:     1,
      fitToHeight:    0,
      printTitlesRow: `${headerRowIdx}:${headerRowIdx}`,
      margins:        { left: 0.3, right: 0.3, top: 0.4, bottom: 0.65, header: 0.2, footer: 0.25 }
    };
    sheet.headerFooter = {
      oddFooter: `&R&"Arial,Bold"&8${CREDIT_FOOTER_TEXT}&L&"Arial,Bold"&9صفحة &P من &N`
    };

    const buffer  = await workbook.xlsx.writeBuffer();
    const blob    = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const link    = document.createElement("a");
    link.href     = URL.createObjectURL(blob);
    link.download = docOpts.fileName || "MEi_Document.xlsx";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);

    showToast(`تم تصدير المستند (${docOpts.fileName}) بصيغة Excel مطابقة للنسخة الرسمية.`);
  } catch (err) {
    showToast("حدث خطأ أثناء تجهيز ملف الإكسيل: " + err.message, true);
  } finally {
    stopSteppedLoader();
  }
}

function copyCurrentDocSummary(kind) {
  let lines = [];
  let label = "ملخص المستند";

  if (kind === "invoice" && state.currentPrintedInvoice) {
    const inv   = state.currentPrintedInvoice;
    const items = inv.items || [];
    const totalQty = items.reduce((s, it) => s + (Number(it.qty) || 0), 0);
    const sym   = inv.currency === "USD" ? "$" : "EGP";
    const total = inv.currency === "USD"
      ? `$${formatMoney(inv.finalTotal)}`
      : `${formatMoney(inv.finalTotal)} EGP`;
    const lc    = typeof getInvoiceLifecycle === "function" ? getInvoiceLifecycle(inv).label : (inv.status || "-");
    label = `ملخص الفاتورة (${inv.invoiceId})`;
    lines = [
      `🧾 *فاتورة بيع — MEi Group*`,
      `• رقم الفاتورة: ${inv.invoiceId}`,
      inv.linkedOutId && inv.linkedOutId !== "-" ? `• إذن التسليم المرتبط: ${inv.linkedOutId}` : "",
      `• التصنيف / القطاع: ${inv.invoiceType || "محلي"} | ${inv.division || "-"}`,
      `• العميل / الجهة: ${inv.customer || "-"}`,
      `• التاريخ والوقت: ${formatDateTime12h(inv.date, inv.time)}`,
      `• الأصناف / القطع: ${items.length} صنف / ${roundQty(totalQty)} قطعة`,
      `• الإجمالي النهائي: ${total} (${sym})`,
      `• الحالة العامة: ${lc}`,
      `• المخازن: ${inv.warehouseStatus || "غير موجه"} | المالية: ${inv.financeStatus || "غير موجه"}`,
      inv.issuer ? `• مُصدر الفاتورة: ${inv.issuer}` : ""
    ];
  } else if (kind === "permit" && state.currentPrintedPermit) {
    const p     = state.currentPrintedPermit;
    const items = p.items || [];
    const totalQty = items.reduce((s, it) => s + Math.abs(Number(it.qty) || 0), 0);
    label = `ملخص الإذن (${p.permitId})`;
    lines = [
      `📦 *${p.type || "إذن مخزني"} — MEi Group*`,
      `• رقم الإذن: ${p.permitId}`,
      p.ref && p.ref !== "-" ? `• المرجع المرتبط: ${p.ref}` : "",
      `• القطاع: ${p.division || "-"}`,
      `• الجهة / العميل: ${p.entity || "-"}`,
      `• مسؤول المخازن: ${p.staff || "-"}`,
      `• التاريخ والوقت: ${formatDateTime12h(p.date, p.time)}`,
      `• الأصناف / القطع: ${items.length} صنف / ${roundQty(totalQty)} قطعة`,
      `• الحالة: ${p.status || "معتمد"}`
    ];
  } else if (kind === "prq" && state.currentPrintedPriceReq) {
    const prq   = state.currentPrintedPriceReq;
    const items = prq.items || [];
    const totalQty = items.reduce((s, it) => s + (Number(it.qty) || 0), 0);
    const totalVal = items.reduce((s, it) => s + (Number(it.lineTotal) || 0), 0);
    const totalStr = prq.currency === "USD"
      ? `$${formatMoney(roundMoney(totalVal))}`
      : `${formatMoney(roundMoney(totalVal))} EGP`;
    const valDays = Number(prq.validityDays) || 0;
    label = `ملخص عرض الأسعار (${prq.requestId})`;
    lines = [
      `🏷️ *عرض أسعار — MEi Group*`,
      `• رقم العرض: ${prq.requestId}`,
      `• القطاع: ${prq.division || "-"}`,
      `• العميل / الجهة: ${prq.customer || "-"}`,
      `• التاريخ والوقت: ${formatDateTime12h(prq.date, prq.time)}`,
      `• العملة: ${prq.currency || "EGP"}${valDays > 0 ? ` | الصلاحية: ${valDays} يوم` : ""}`,
      `• الأصناف / القطع: ${items.length} صنف / ${roundQty(totalQty)} قطعة`,
      prq.status === "تم التسعير" ? `• الإجمالي النهائي: ${totalStr}` : "",
      `• الحالة: ${prq.status || "بانتظار التسعير"}${prq.pricedBy ? ` (بواسطة: ${prq.pricedBy})` : ""}`
    ];
  } else if (kind === "con" && state.currentPrintedConReport) {
    const con   = state.currentPrintedConReport;
    const items = con.items || [];
    label = `ملخص تقرير الاستهلاك (${con.requestId})`;
    lines = [
      `🧵 *تقرير استهلاك مفروشات — MEi Group*`,
      `• رقم التقرير: ${con.requestId}`,
      `• القطاع: ${con.division || "Nefertity"}`,
      `• مقدم الطلب: ${con.requester || "-"}`,
      con.officer ? `• مسؤول الاستهلاكات: ${con.officer}` : "",
      `• توقيت الطلب: ${formatDateTime12h(con.date, con.time)}`,
      con.completedAt ? `• توقيت الاعتماد: ${formatStamp12h(con.completedAt)}` : "",
      `• عدد المنتجات: ${items.length} منتج`,
      `• الحالة: ${con.status || "-"}`
    ];
  }

  const finalTxt = lines.filter(Boolean).join("\n");
  if (!finalTxt) {
    showToast("لا يوجد مستند مفتوح حالياً لنسخ ملخصه.", true);
    return;
  }
  copyTextToClipboard(finalTxt, label);
}

function tafqeetArabic(amount, currency) {
  const num      = Math.abs(Number(amount) || 0);
  const intPart  = Math.floor(num);
  const fracPart = Math.round((num - intPart) * 100);

  const ones     = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
  const tens     = ["", "عشرة", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
  const teens    = ["عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
  const hundreds = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];

  function convertBelow1000(n) {
    if (n === 0) return "";
    const h     = Math.floor(n / 100);
    const rem   = n % 100;
    const parts = [];
    if (h > 0) parts.push(hundreds[h]);
    if (rem > 0) {
      if (rem < 10) parts.push(ones[rem]);
      else if (rem < 20) parts.push(teens[rem - 10]);
      else {
        const t = Math.floor(rem / 10);
        const o = rem % 10;
        parts.push(o > 0 ? `${ones[o]} و${tens[t]}` : tens[t]);
      }
    }
    return parts.join(" و");
  }

  function convertInt(n) {
    if (n === 0) return "صفر";
    const millions  = Math.floor(n / 1000000);
    const thousands = Math.floor((n % 1000000) / 1000);
    const rest      = n % 1000;
    const parts     = [];

    if (millions > 0) {
      if (millions === 1) parts.push("مليون");
      else if (millions === 2) parts.push("مليونان");
      else if (millions <= 10) parts.push(`${convertBelow1000(millions)} ملايين`);
      else parts.push(`${convertBelow1000(millions)} مليوناً`);
    }
    if (thousands > 0) {
      if (thousands === 1) parts.push("ألف");
      else if (thousands === 2) parts.push("ألفان");
      else if (thousands <= 10) parts.push(`${convertBelow1000(thousands)} آلاف`);
      else parts.push(`${convertBelow1000(thousands)} ألفاً`);
    }
    if (rest > 0) parts.push(convertBelow1000(rest));
    return parts.join(" و");
  }

  const mainUnit = currency === "USD" ? "دولار أمريكي" : "جنيه مصري";
  const subUnit  = currency === "USD" ? "سنت" : "قرش";

  let text = `فقط ${convertInt(intPart)} ${mainUnit}`;
  if (fracPart > 0) text += ` و${convertInt(fracPart)} ${subUnit}`;
  return text + " لا غير.";
}