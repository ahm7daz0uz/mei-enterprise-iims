const API_URL               = "https://script.google.com/macros/s/AKfycbyLLeWfB7Vz_VsXLIdawQhmcrXnkSQr-jl74pXGi4cTqNWfyLANhrMc5vMiMeNMf4Ko/exec";
const CREDIT_FOOTER_TEXT    = "تم التطوير بواسطة م. أحمد عزوز - قسم التطوير - مجموعة المحمدين للتجارة والاستيراد والتصدير (MEi Group)";
const DRAFT_STORAGE_KEY     = "MEI_IMS_CART_DRAFTS_V5";
const INV_DRAFT_STORAGE_KEY = "MEI_IMS_INVOICE_DRAFT_V5";
const PRQ_DRAFT_STORAGE_KEY = "MEI_IMS_PRQ_DRAFT_V5";
const NOTIF_STATE_PREFIX    = "MEI_IMS_NOTIF_STATE_V5_";
const NOTIF_SOUND_KEY       = "MEI_IMS_NOTIF_SOUND_V5";
const AUTO_SYNC_INTERVAL_MS = 45000;
const BASE_DOC_TITLE        = "منظومة إدارة المخزون وإصدار الفواتير — MEi Group";

if (typeof Chart !== "undefined") {
  Chart.defaults.font.family = "'Cairo', sans-serif";
  Chart.defaults.color = "#334155";
}

const state = {
  user: null,
  pin: "",
  permissions: {},
  settings: {
    lowStockThreshold:       5,
    idleLockMinutes:         30,
    stagnantDays:            30,
    defaultRatio:            0.75,
    defaultUsdRate:          52,
    showFinanceInitialPrice: true,
    financePriceRatio:       0.75,
    invoiceCounters:         { LOC: 0, TAX: 0, EXP: 0 }
  },
  entities: [],
  inventory: [],
  inventoryMap: new Map(),
  priceCatalog: [],
  priceCatalogMap: new Map(),
  logs: [],
  invoices: [],
  warehouseOrders: [],
  billingRequests: [],
  priceRequests: [],
  auditLogs: [],
  notifications: [],
  syncedAt: "",
  activeTab: "inventory",
  notifCollapsed: false,

  notifSoundEnabled: true,
  notifReadIds: new Set(),
  notifDeletedIds: new Set(),
  knownNotifIds: new Set(),
  notifInitialized: false,
  isBusy: false,
  lastAutoSyncAt: 0,

  invFilter: "inStock",
  invPage: 1,
  invPageSize: 50,
  archViewMode: "permits",
  archPage: 1,
  archPageSize: 40,
  stagPage: 1,
  stagPageSize: 30,

  pendingReversalPermitId: "",
  pendingRouteInvoiceId: "",
  pendingCancelInvoiceId: "",
  pendingWhDecisionInvId: "",
  pendingFinDecisionInvId: "",
  currentPrintedInvoice: null,
  currentPrintedPriceReq: null,
  activeSalesPrq: null,

  bulkTarget: "",
  bulkParsedItems: [],
  singleAddTarget: "",
  singleAddSelectedItem: null,

  stockAdjSelectedItem: null,
  stockAdjMode: "target",

  selectedItem: { OUT: null, IN: null, INV: null, PRQ: null },

  carts: {
    OUT: {
      entity: "",
      notes: "",
      sendToSalesForInvoice: false,
      sendToFinanceForRecording: false,
      items: []
    },
    IN: {
      mode: "IN",
      entity: "",
      refPermit: "",
      notes: "",
      items: []
    }
  },

  invoiceCart: {
    sourcePermitId: "",
    invoiceType: "LOC",
    customer: "",
    currency: "EGP",
    usdRate: 52,
    defaultRatio: 0.75,
    sendToWarehouse: true,
    sendToFinance: true,
    notes: "",
    items: []
  },

  prqCart: {
    customer: "",
    currency: "EGP",
    notes: "",
    items: []
  }
};

const charts = { inVsOut: null, topItems: null, entities: null, staff: null };
let idleTimer        = null;
let toastTimer       = null;
let loaderStepTimer  = null;
let loaderCloseTimer = null;
let autoSyncTimer    = null;
let audioCtx         = null;

const LOADER_PRESETS = {
  login: {
    intervalMs: 1150,
    steps: [
      { title: "جاري التحقق من الهوية وصلاحيات القطاع...",         sub: "مصادقة بيانات الدخول وتحديد نطاق العمل المعتمد",   pct: 22 },
      { title: "جاري استدعاء فهرس المنتجات المعتمد...",           sub: "قراءة البيانات من الذاكرة المؤقتة السريعة",         pct: 50 },
      { title: "جاري فحص السجلات والإشعارات المعلقة...",          sub: "مراجعة الطلبات الجارية بين الأقسام",                pct: 76 },
      { title: "جاري تهيئة لوحة العمل ومؤشرات الأداء...",         sub: "لم يتبقَّ سوى لحظات لجاهزية المنظومة",              pct: 92 }
    ]
  },
  sync: {
    intervalMs: 1100,
    steps: [
      { title: "جاري تحديث الذاكرة المؤقتة وقراءة أحدث تكويد...", sub: "استجلاب أحدث بيانات الأصناف والأرصدة من قاعدة البيانات", pct: 28 },
      { title: "جاري مزامنة الفواتير وطلبات الأسعار والأذونات...", sub: "مطابقة حالات الاعتماد بين المبيعات والمخازن والمالية",  pct: 64 },
      { title: "جاري تحديث مركز الإشعارات والبطاقات...",          sub: "إعادة عرض المؤشرات والسجلات اللحظية",                    pct: 90 }
    ]
  },
  invoice: {
    intervalMs: 1150,
    steps: [
      { title: "جاري التحقق من البنود وتسعير الأصناف...",         sub: "مراجعة الكميات والعملة وتصنيف الفاتورة",            pct: 28 },
      { title: "جاري توثيق الفاتورة وتوليد الترقيم التراكمي...",  sub: "قيد الفاتورة وإذن التسليم المرتبط في السجل الرسمي", pct: 64 },
      { title: "جاري توجيه الإشعارات وتحديث السجلات...",          sub: "تحديث لوحة العمل وإعداد نسخة الطباعة الرسمية",      pct: 91 }
    ]
  },
  permit: {
    intervalMs: 1150,
    steps: [
      { title: "جاري مطابقة الأرصدة المتاحة بالمخزون...",         sub: "التحقق الذري من توفر الكميات المطلوبة بدقة",        pct: 28 },
      { title: "جاري تحديث أرصدة الأصناف وتوثيق الإذن...",        sub: "كتابة التعديلات جماعياً في قاعدة بيانات التكويد",   pct: 64 },
      { title: "جاري قيد الحركة في سجل التدقيق وتحديث الواجهة...", sub: "تجهيز الإذن للطباعة وتحديث إشعارات الأقسام",        pct: 91 }
    ]
  },
  warehouseDecision: {
    intervalMs: 1100,
    steps: [
      { title: "جاري التحقق من بنود طلب التسليم والأرصدة...",     sub: "فحص الكميات المتاحة بالمخزن قبل تثبيت القرار",      pct: 30 },
      { title: "جاري تنفيذ قرار المخازن وتحديث الأرصدة...",       sub: "توثيق اسم المسؤول والتوقيت والملاحظات",             pct: 68 },
      { title: "جاري تحديث سجل التدقيق وإشعار المبيعات...",       sub: "مزامنة فورية للوحة العمل دون إعادة تحميل",          pct: 92 }
    ]
  },
  financeDecision: {
    intervalMs: 950,
    steps: [
      { title: "جاري مراجعة بيانات الفاتورة والاعتماد المالي...", sub: "التحقق من رقم المستند وصلاحية القطاع المالي",       pct: 32 },
      { title: "جاري تثبيت حالة التسجيل في سجل الحسابات...",      sub: "توثيق القرار والملاحظة المالية في سجل التدقيق",     pct: 70 },
      { title: "جاري تحديث مؤشرات الأداء والإشعارات...",          sub: "مزامنة فورية لبوابة الإدارة المالية",               pct: 92 }
    ]
  },
  financeSettings: {
    intervalMs: 950,
    steps: [
      { title: "جاري حفظ إعدادات سعر البيع المبدئي...",           sub: "تحديث نسبة التسعير وحالة الإظهار في قاعدة البيانات", pct: 38 },
      { title: "جاري إعادة حساب أسعار الجرد وتحديث الواجهة...",   sub: "تطبيق الإعدادات الجديدة فوراً على النظام",           pct: 86 }
    ]
  },
  priceRequest: {
    intervalMs: 1000,
    steps: [
      { title: "جاري التحقق من بنود طلب الأسعار...",              sub: "فحص الأكواد والجهة والعملة المطلوبة",               pct: 30 },
      { title: "جاري قيد الطلب وتوليد الرقم المرجعي (PRQ)...",    sub: "حفظ الطلب وإرساله لقسم المبيعات المختص",            pct: 68 },
      { title: "جاري إشعار إدارة المبيعات وتحديث السجل...",       sub: "تحديث قائمة طلبات الأسعار ومركز الإشعارات",         pct: 92 }
    ]
  },
  priceDecision: {
    intervalMs: 1050,
    steps: [
      { title: "جاري التحقق من الأسعار المعتمدة والعملة...",      sub: "مراجعة أسعار البيع والإجماليات لكل بند",            pct: 30 },
      { title: "جاري حفظ الأسعار المعتمدة وتوثيقها...",           sub: "تحديث تفاصيل طلب الأسعار باسم مسؤول المبيعات",      pct: 68 },
      { title: "جاري إشعار الإدارة المالية وتحديث السجل...",       sub: "إتاحة بيان الأسعار فوراً للمراجعة والتصدير Excel",  pct: 92 }
    ]
  },
  stockAdj: {
    intervalMs: 1050,
    steps: [
      { title: "جاري فحص الرصيد الحالي وفرق الجرد...",            sub: "التحقق من صلاحية القطاع وبيانات الصنف",             pct: 32 },
      { title: "جاري تطبيق التسوية الجردية (STK)...",             sub: "تحديث الرصيد وتوثيق السبب في سجل الحركات",          pct: 70 },
      { title: "جاري قيد التسوية في سجل التدقيق وتحديث الجرد...", sub: "مزامنة الرصيد الجديد مباشرة في الشاشة",             pct: 92 }
    ]
  },
  reverse: {
    intervalMs: 1100,
    steps: [
      { title: "جاري مراجعة الإذن الأصلي وأصنافه...",             sub: "التحقق من الأرصدة والارتباطات المالية",             pct: 30 },
      { title: "جاري عكس الحركة وإرجاع الأرصدة للمخزون...",       sub: "إصدار مستند العكس (ADJ) وتوثيق السبب",              pct: 68 },
      { title: "جاري تحديث الأرشيف وسجل التدقيق...",              sub: "مزامنة فورية للأرصدة والسجلات",                     pct: 92 }
    ]
  },
  route: {
    intervalMs: 950,
    steps: [
      { title: "جاري التحقق من حالة الفاتورة وجهات التوجيه...",   sub: "مراجعة التوجيه المطلوب للمخازن والإدارة المالية",   pct: 35 },
      { title: "جاري تحديث التوجيه وإرسال الإشعارات...",          sub: "توثيق الإجراء في سجل التدقيق وتحديث السجل",         pct: 84 }
    ]
  },
  cancel: {
    intervalMs: 1050,
    steps: [
      { title: "جاري فحص حالة الفاتورة وإذن التسليم المرتبط...",  sub: "التحقق مما إذا كانت هناك كميات يلزم استردادها",     pct: 32 },
      { title: "جاري تثبيت الإلغاء وتحديث السجلات والأرصدة...",   sub: "توثيق سبب الإلغاء باسم المستخدم في سجل التدقيق",    pct: 72 },
      { title: "جاري مزامنة لوحة العمل والإشعارات...",            sub: "تحديث فوري لقائمة الفواتير والمؤشرات",              pct: 92 }
    ]
  },
  excel: {
    intervalMs: 750,
    steps: [
      { title: "جاري تنسيق الجدول والأعمدة بهوية MEi Group...",   sub: "ضبط الاتجاه العربي (RTL) والألوان والأرقام",        pct: 42 },
      { title: "جاري تجهيز ملف الإكسيل وتنزيله على جهازك...",     sub: "اكتمال بناء ملف (.xlsx) الجاهز للمراجعة والنسخ",    pct: 90 }
    ]
  }
};

function startSteppedLoader(presetOrSteps) {
  state.isBusy = true;
  clearInterval(loaderStepTimer);
  clearTimeout(loaderCloseTimer);

  const overlay = document.getElementById("globalLoader");
  const badgeEl = document.getElementById("loaderStepBadge");
  const textEl  = document.getElementById("loaderText");
  const subEl   = document.getElementById("loaderSubText");
  const barEl   = document.getElementById("loaderProgressBar");
  if (!overlay) return;

  let steps      = [];
  let intervalMs = 1100;

  if (typeof presetOrSteps === "string" && LOADER_PRESETS[presetOrSteps]) {
    steps      = LOADER_PRESETS[presetOrSteps].steps;
    intervalMs = LOADER_PRESETS[presetOrSteps].intervalMs || 1100;
  } else if (Array.isArray(presetOrSteps) && presetOrSteps.length > 0) {
    steps = presetOrSteps;
  } else {
    const customMsg = (typeof presetOrSteps === "string" && presetOrSteps.trim())
      ? presetOrSteps.trim()
      : "جاري معالجة الطلب وتحديث البيانات...";
    steps = [
      { title: customMsg, sub: "يرجى الانتظار لحظات، يتم الاتصال بخادم المنظومة...", pct: 35 },
      { title: "جاري تثبيت التحديثات ومزامنة السجلات...", sub: "لم يتبقَّ سوى لحظات لإتمام العملية بدقة", pct: 82 }
    ];
  }

  let idx = 0;
  const applyStep = (stepIdx) => {
    const st = steps[Math.min(stepIdx, steps.length - 1)];
    if (badgeEl) badgeEl.textContent = `المرحلة ${Math.min(stepIdx + 1, steps.length)} من ${steps.length}`;
    if (textEl) {
      textEl.style.opacity = "0.35";
      setTimeout(() => {
        textEl.textContent   = st.title;
        textEl.style.opacity = "1";
      }, 110);
    }
    if (subEl) subEl.textContent = st.sub || "";
    if (barEl) barEl.style.width = `${st.pct || 50}%`;
  };

  overlay.style.display = "flex";
  if (barEl) barEl.style.width = "10%";
  applyStep(0);

  if (steps.length > 1) {
    loaderStepTimer = setInterval(() => {
      idx++;
      if (idx < steps.length) {
        applyStep(idx);
      } else {
        clearInterval(loaderStepTimer);
      }
    }, intervalMs);
  }
}

function stopSteppedLoader() {
  state.isBusy = false;
  clearInterval(loaderStepTimer);
  const overlay = document.getElementById("globalLoader");
  const barEl   = document.getElementById("loaderProgressBar");
  if (!overlay) return;

  if (barEl) barEl.style.width = "100%";
  loaderCloseTimer = setTimeout(() => {
    overlay.style.display = "none";
    if (barEl) barEl.style.width = "18%";
  }, 160);
}

function setLoader(show, textOrPreset) {
  if (show) startSteppedLoader(textOrPreset || "sync");
  else stopSteppedLoader();
}

async function apiGet(action) {
  const url = `${API_URL}?action=${encodeURIComponent(action)}&t=${Date.now()}`;
  const res = await fetch(url, { method: "GET", redirect: "follow" });
  return await res.json();
}

async function apiPost(payload) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
    redirect: "follow"
  });
  return await res.json();
}

function unlockAudioContext() {
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  } catch (e) {
    return null;
  }
}

function playNotificationSound(force) {
  if (!force && !state.notifSoundEnabled) return;
  try {
    const ctx = unlockAudioContext();
    if (!ctx) return;

    const now    = ctx.currentTime;
    const notes  = [
      { freq: 880,  start: 0.00, dur: 0.22 },
      { freq: 1175, start: 0.24, dur: 0.22 },
      { freq: 1568, start: 0.48, dur: 0.42 }
    ];

    notes.forEach(n => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = "triangle";
      osc2.type = "sine";
      osc1.frequency.setValueAtTime(n.freq, now + n.start);
      osc2.frequency.setValueAtTime(n.freq * 1.5, now + n.start);

      gain.gain.setValueAtTime(0.001, now + n.start);
      gain.gain.exponentialRampToValueAtTime(0.65, now + n.start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now + n.start);
      osc2.start(now + n.start);
      osc1.stop(now + n.start + n.dur + 0.03);
      osc2.stop(now + n.start + n.dur + 0.03);
    });
  } catch (e) {}
}

function loadNotifSoundPref() {
  try {
    const saved = localStorage.getItem(NOTIF_SOUND_KEY);
    if (saved === "0") state.notifSoundEnabled = false;
    else state.notifSoundEnabled = true;
  } catch (e) {
    state.notifSoundEnabled = true;
  }
  updateNotifSoundUI();
}

function toggleNotifSound() {
  state.notifSoundEnabled = !state.notifSoundEnabled;
  try { localStorage.setItem(NOTIF_SOUND_KEY, state.notifSoundEnabled ? "1" : "0"); } catch (e) {}
  updateNotifSoundUI();
  if (state.notifSoundEnabled) {
    playNotificationSound(true);
    showToast("تم تفعيل الصوت القوي للإشعارات.");
  } else {
    showToast("تم كتم صوت الإشعارات مؤقتاً.");
  }
}

function updateNotifSoundUI() {
  const btn = document.getElementById("btnNotifSoundToggle");
  if (!btn) return;
  btn.textContent = state.notifSoundEnabled ? "🔊 الصوت: مفعّل" : "🔇 الصوت: مكتوم";
  btn.classList.toggle("sound-on",  state.notifSoundEnabled);
  btn.classList.toggle("sound-off", !state.notifSoundEnabled);
}

function testNotifSound() {
  playNotificationSound(true);
  showToast("تم تشغيل نغمة التنبيه الصوتي بنجاح.");
}

function triggerDesktopNotification(title, body) {
  try {
    if (!("Notification" in window)) return;
    if (Notification.permission === "granted") {
      new Notification(title, { body: body, icon: "logo.jpg" });
    }
  } catch (e) {}
}

function loadUserNotifState(userName) {
  state.notifReadIds    = new Set();
  state.notifDeletedIds = new Set();
  state.knownNotifIds   = new Set();
  state.notifInitialized = false;
  if (!userName) return;

  try {
    const raw = localStorage.getItem(NOTIF_STATE_PREFIX + userName);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.read))    parsed.read.forEach(id => state.notifReadIds.add(id));
    if (Array.isArray(parsed.deleted)) parsed.deleted.forEach(id => state.notifDeletedIds.add(id));
  } catch (e) {}
}

function saveUserNotifState() {
  if (!state.user || !state.user.name) return;
  try {
    const payload = {
      read:    Array.from(state.notifReadIds).slice(-300),
      deleted: Array.from(state.notifDeletedIds).slice(-300)
    };
    localStorage.setItem(NOTIF_STATE_PREFIX + state.user.name, JSON.stringify(payload));
  } catch (e) {}
}

function getNotifId(n) {
  if (n && n.id) return String(n.id);
  return `${n.action || ""}_${n.targetId || ""}_${n.date || ""}`;
}

function processIncomingNotifications(isInitialLoad) {
  const incoming = state.notifications || [];
  let newAlertsCount = 0;
  let latestNewText  = "";

  incoming.forEach(n => {
    const id = getNotifId(n);
    n.id = id;
    if (state.notifDeletedIds.has(id)) return;

    if (!state.knownNotifIds.has(id)) {
      state.knownNotifIds.add(id);
      if (!isInitialLoad && !state.notifReadIds.has(id)) {
        newAlertsCount++;
        if (!latestNewText) latestNewText = n.text;
      }
    }
  });

  if (isInitialLoad) {
    const unreadOnLogin = incoming.filter(n => !state.notifDeletedIds.has(n.id) && !state.notifReadIds.has(n.id)).length;
    if (unreadOnLogin > 0 && state.notifSoundEnabled) {
      setTimeout(() => playNotificationSound(false), 350);
    }
    state.notifInitialized = true;
    return;
  }

  if (newAlertsCount > 0) {
    playNotificationSound(false);
    showToast(`🔔 وصل (${newAlertsCount}) إشعار جديد: ${truncateText(latestNewText, 95)}`);
    triggerDesktopNotification("إشعار جديد — MEi Group", latestNewText);
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  loadNotifSoundPref();
  if (typeof loadCartsFromStorage === "function")        loadCartsFromStorage();
  if (typeof loadInvoiceDraftFromStorage === "function") loadInvoiceDraftFromStorage();
  if (typeof loadPrqDraftFromStorage === "function")     loadPrqDraftFromStorage();
  await loadPublicUsers();

  document.addEventListener("click", (e) => {
    unlockAudioContext();
    if (!e.target.closest(".autocomplete-wrap")) {
      ["outAcList", "inAcList", "invAcList", "stkAcList", "prqAcList", "singleAddAcList"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = "none";
      });
    }
  });

  ["mousemove", "keydown", "click", "touchstart"].forEach(evt => {
    document.addEventListener(evt, resetIdleTimer, { passive: true });
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && state.user && !state.isBusy) {
      if (Date.now() - state.lastAutoSyncAt >= 25000) {
        runSilentAutoSync();
      }
    }
  });
});

async function loadPublicUsers() {
  const sel = document.getElementById("loginUser");
  try {
    const data = await apiGet("publicInit");
    if (!data.ok) throw new Error(data.error || "تعذر تحميل قائمة المستخدمين.");

    state.settings = Object.assign(state.settings, data.settings || {});
    sel.innerHTML  = `<option value="" disabled selected>اختر اسم المستخدم من القائمة...</option>`;

    (data.users || []).forEach(u => {
      const opt = document.createElement("option");
      opt.value       = u.name;
      opt.textContent = `${u.name} (${u.title || u.role})`;
      sel.appendChild(opt);
    });

    if (data.users && data.users.length === 1) sel.selectedIndex = 1;
  } catch (err) {
    showAlert("loginAlert", "تعذر الاتصال بخادم المنظومة، يرجى التحقق من الاتصال بالإنترنت وإعادة المحاولة.");
    sel.innerHTML = `<option value="" disabled selected>تعذر التحميل — أعد تحديث الصفحة</option>`;
  }
}

async function handleLogin(e) {
  e.preventDefault();
  hideAlert("loginAlert");
  unlockAudioContext();

  const userName = document.getElementById("loginUser").value;
  const pin      = document.getElementById("loginPin").value.trim();

  if (!userName || !pin) {
    showAlert("loginAlert", "يرجى اختيار اسم المستخدم وإدخال رمز الدخول الشخصي (PIN).");
    return;
  }

  startSteppedLoader("login");
  try {
    const res = await apiPost({ action: "login", userName, pin });
    if (!res.ok) {
      showAlert("loginAlert", res.error || "بيانات الدخول غير صحيحة، يرجى التحقق والمحاولة مجدداً.");
      return;
    }

    state.user        = res.user;
    state.pin         = pin;
    state.permissions = res.permissions || {};
    loadUserNotifState(state.user.name);
    applySyncedPayload(res, true);

    document.getElementById("loginPin").value          = "";
    document.getElementById("loginView").style.display = "none";
    document.getElementById("appView").style.display   = "flex";

    const stagInput = document.getElementById("stagnantDaysInput");
    if (stagInput) stagInput.value = state.settings.stagnantDays || 30;

    applyUserPermissionsUI();
    if (typeof restoreCartsUI === "function")        restoreCartsUI();
    if (typeof restoreInvoiceDraftUI === "function") restoreInvoiceDraftUI();
    if (typeof restorePrqDraftUI === "function")     restorePrqDraftUI();

    renderAllViews();
    resetIdleTimer();
    startAutoSync();
    if ("Notification" in window && Notification.permission === "default") {
      try { Notification.requestPermission(); } catch (err) {}
    }
    showToast(`أهلاً بك، ${state.user.name}`);
  } catch (err) {
    showAlert("loginAlert", "تعذر إتمام تسجيل الدخول بسبب انقطاع الاتصال بالخادم.");
  } finally {
    stopSteppedLoader();
  }
}

function handleLogout(isIdle) {
  clearTimeout(idleTimer);
  stopAutoSync();
  state.user        = null;
  state.pin         = "";
  state.permissions = {};
  document.title    = BASE_DOC_TITLE;
  document.getElementById("appView").style.display   = "none";
  document.getElementById("loginView").style.display = "flex";

  if (isIdle) {
    showAlert(
      "loginAlert",
      `تم تأمين الجلسة وقفل الشاشة تلقائياً بعد ${state.settings.idleLockMinutes} دقيقة من عدم النشاط حفاظاً على سرية البيانات.`
    );
  } else {
    hideAlert("loginAlert");
  }
}

function resetIdleTimer() {
  if (!state.user) return;
  clearTimeout(idleTimer);
  const ms = Math.max(5, Number(state.settings.idleLockMinutes || 30)) * 60 * 1000;
  idleTimer = setTimeout(() => handleLogout(true), ms);
}

function startAutoSync() {
  stopAutoSync();
  state.lastAutoSyncAt = Date.now();
  autoSyncTimer = setInterval(() => {
    if (!state.user || document.hidden || state.isBusy) return;
    runSilentAutoSync();
  }, AUTO_SYNC_INTERVAL_MS);
}

function stopAutoSync() {
  if (autoSyncTimer) {
    clearInterval(autoSyncTimer);
    autoSyncTimer = null;
  }
}

async function runSilentAutoSync() {
  if (!state.user || state.isBusy) return;
  state.lastAutoSyncAt = Date.now();
  try {
    const res = await apiPost({
      action:   "autoSync",
      userName: state.user.name,
      pin:      state.pin
    });
    if (!res.ok) {
      if (res.authError) handleLogout(false);
      return;
    }
    state.permissions = res.permissions || state.permissions;
    applySyncedPayload(res, false);
    updateDynamicColumnHeaders();
    renderAllViews();
  } catch (e) {}
}

async function syncAllData(silent, forceRefresh) {
  if (!state.user) return;
  if (!silent) startSteppedLoader("sync");
  try {
    const res = await apiPost({
      action:       "syncData",
      userName:     state.user.name,
      pin:          state.pin,
      forceRefresh: Boolean(forceRefresh)
    });
    if (!res.ok) {
      if (res.authError) { handleLogout(false); return; }
      if (!silent) showToast(res.error || "تعذر تحديث البيانات.", true);
      return;
    }

    state.permissions = res.permissions || state.permissions;
    applySyncedPayload(res, false);
    updateDynamicColumnHeaders();
    renderAllViews();
    if (!silent) showToast("تمت المزامنة الفورية وتحديث كافة البيانات والإشعارات بنجاح.");
  } catch (err) {
    if (!silent) showToast("تعذر الاتصال بالخادم أثناء المزامنة.", true);
  } finally {
    if (!silent) stopSteppedLoader();
  }
}

function applySyncedPayload(res, isInitialLoad) {
  state.settings        = Object.assign(state.settings, res.settings || {});
  state.entities        = res.entities || [];
  state.inventory       = res.inventory || [];
  state.priceCatalog    = res.priceCatalog || [];
  state.logs            = res.logs || [];
  state.invoices        = res.invoices || [];
  state.warehouseOrders = res.warehouseOrders || [];
  state.billingRequests = res.billingRequests || [];
  state.priceRequests   = res.priceRequests || [];
  state.auditLogs       = res.auditLogs || [];
  state.notifications   = res.notifications || [];
  state.syncedAt        = res.syncedAt || "";
  state.lastAutoSyncAt  = Date.now();

  processIncomingNotifications(Boolean(isInitialLoad));
  rebuildLocalIndexes();
  refreshHeaderAndStaffDisplays();
  populateEntitiesDatalist();
  if (typeof populateArchiveFilterDropdowns === "function") populateArchiveFilterDropdowns();
  if (typeof updateInvoiceSerialPreview === "function")     updateInvoiceSerialPreview();
}

function applyFastSyncPatch(patch) {
  if (!patch) return false;

  if (patch.settings) {
    state.settings = Object.assign(state.settings, patch.settings);
  }

  if (patch.inventory !== undefined) {
    state.inventory = patch.inventory;
    rebuildLocalIndexes();
  } else if (Array.isArray(patch.qtyUpdates) && patch.qtyUpdates.length > 0) {
    patch.qtyUpdates.forEach(u => {
      const rec = state.inventoryMap.get(u.code);
      if (rec) rec.qty = Number(u.qty) || 0;
    });
  }

  if (patch.entities        !== undefined) state.entities        = patch.entities;
  if (patch.logs            !== undefined) state.logs            = patch.logs;
  if (patch.invoices        !== undefined) state.invoices        = patch.invoices;
  if (patch.warehouseOrders !== undefined) state.warehouseOrders = patch.warehouseOrders;
  if (patch.billingRequests !== undefined) state.billingRequests = patch.billingRequests;
  if (patch.priceRequests   !== undefined) state.priceRequests   = patch.priceRequests;
  if (patch.auditLogs       !== undefined) state.auditLogs       = patch.auditLogs;
  if (patch.notifications   !== undefined) {
    state.notifications = patch.notifications;
    processIncomingNotifications(false);
  }
  if (patch.syncedAt) state.syncedAt = patch.syncedAt;
  state.lastAutoSyncAt = Date.now();

  const lastSyncEl = document.getElementById("lastSyncText");
  if (lastSyncEl && state.syncedAt) {
    lastSyncEl.textContent = `آخر مزامنة للبيانات: ${formatStamp12h(state.syncedAt)}`;
  }

  if (patch.entities !== undefined) populateEntitiesDatalist();
  if (patch.logs !== undefined && typeof populateArchiveFilterDropdowns === "function") {
    populateArchiveFilterDropdowns();
  }
  updateDynamicColumnHeaders();
  if (typeof updateInvoiceSerialPreview === "function") updateInvoiceSerialPreview();

  renderAllViews();
  return true;
}

function rebuildLocalIndexes() {
  state.inventoryMap = new Map();
  state.inventory.forEach(item => state.inventoryMap.set(item.code, item));

  state.priceCatalogMap = new Map();
  const srcCatalog = (state.priceCatalog && state.priceCatalog.length > 0) ? state.priceCatalog : state.inventory;
  srcCatalog.forEach(item => state.priceCatalogMap.set(item.code, item));
}

function getPriceCatalogItems() {
  return (state.priceCatalog && state.priceCatalog.length > 0) ? state.priceCatalog : state.inventory;
}

function refreshHeaderAndStaffDisplays() {
  const uNameEl  = document.getElementById("navUserName");
  const uTitleEl = document.getElementById("navUserTitle");
  const syncEl   = document.getElementById("lastSyncText");
  if (uNameEl)  uNameEl.textContent  = state.user.name;
  if (uTitleEl) uTitleEl.textContent = state.user.title || state.user.role;
  if (syncEl)   syncEl.textContent   = `آخر مزامنة للبيانات: ${formatStamp12h(state.syncedAt)}`;

  const outStaff = document.getElementById("outStaffDisplay");
  const inStaff  = document.getElementById("inStaffDisplay");
  const invIss   = document.getElementById("invIssuerDisplay");
  const prqReq   = document.getElementById("prqRequesterDisplay");
  if (outStaff) outStaff.value = state.user.name;
  if (inStaff)  inStaff.value  = state.user.name;
  if (invIss)   invIss.value   = state.user.name;
  if (prqReq)   prqReq.value   = state.user.name;
}

function populateEntitiesDatalist() {
  const dl = document.getElementById("entitiesDatalist");
  if (!dl) return;

  const set = new Set();
  (state.entities || []).forEach(e => { if (e && e.trim()) set.add(e.trim()); });
  (state.logs || []).forEach(l => { if (l.entity && l.entity.trim()) set.add(l.entity.trim()); });
  (state.invoices || []).forEach(inv => { if (inv.customer && inv.customer.trim()) set.add(inv.customer.trim()); });
  (state.priceRequests || []).forEach(prq => { if (prq.customer && prq.customer.trim()) set.add(prq.customer.trim()); });

  dl.innerHTML = Array.from(set)
    .sort((a, b) => a.localeCompare(b, "ar"))
    .map(name => `<option value="${escapeAttr(name)}"></option>`)
    .join("");
}

function renderNotifications() {
  const bar   = document.getElementById("notifBar");
  const list  = document.getElementById("notifList");
  const badge = document.getElementById("notifCountBadge");
  if (!bar || !list || !badge) return;

  const visible = (state.notifications || []).filter(n => !state.notifDeletedIds.has(getNotifId(n)));
  const unread  = visible.filter(n => !state.notifReadIds.has(getNotifId(n)));

  document.title = unread.length > 0 ? `(${unread.length}) ${BASE_DOC_TITLE}` : BASE_DOC_TITLE;

  if (visible.length === 0) {
    bar.style.display = "none";
    return;
  }

  badge.textContent = unread.length > 0 ? unread.length : visible.length;
  bar.style.display = "block";
  bar.classList.toggle("collapsed", state.notifCollapsed);
  const toggleBtn = document.getElementById("notifToggleBtn");
  if (toggleBtn) toggleBtn.textContent = state.notifCollapsed ? "عرض القائمة" : "إخفاء القائمة";

  const actionLabelMap = {
    openWhDecision:         "مراجعة واعتماد التسليم",
    convertPermitToInvoice: "تحويل إلى فاتورة",
    openInvoicesTab:        "عرض الفاتورة",
    openFinDecision:        "مراجعة وتسجيل الفاتورة",
    openFinanceTab:         "عرض الإشعار",
    openPriceReqPricing:    "تسعير الطلب الآن",
    openPriceReqView:       "عرض وتحميل الأسعار"
  };

  list.innerHTML = visible.map(n => {
    const id     = getNotifId(n);
    const safeId = escapeAttr(id);
    const isRead = state.notifReadIds.has(id);

    return `
      <div class="notif-item level-${escapeAttr(n.level || "info")} ${isRead ? "is-read" : ""}">
        <div class="notif-main" onclick="handleNotificationClickById('${safeId}')">
          <span class="notif-icon">${n.icon || "🔔"}</span>
          <div class="notif-text">${escapeHtml(n.text)}</div>
        </div>
        <div class="notif-side">
          <span class="notif-meta">${escapeHtml(formatStamp12h(n.date || ""))}</span>
          <span class="notif-action-hint" onclick="handleNotificationClickById('${safeId}')">${actionLabelMap[n.action] || "عرض"} ←</span>
          <div class="notif-item-actions">
            ${!isRead
              ? `<button type="button" class="notif-mini-btn" title="تعليم كمقروء" onclick="markNotifRead('${safeId}', event)">✓ تم المشاهدة</button>`
              : `<span style="font-size:11px; color:var(--text-muted); font-weight:700;">مقروء</span>`
            }
            <button type="button" class="notif-mini-btn del" title="حذف الإشعار" onclick="deleteNotif('${safeId}', event)">🗑️</button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function toggleNotifBar() {
  state.notifCollapsed = !state.notifCollapsed;
  const bar = document.getElementById("notifBar");
  if (!bar) return;
  bar.classList.toggle("collapsed", state.notifCollapsed);
  const toggleBtn = document.getElementById("notifToggleBtn");
  if (toggleBtn) toggleBtn.textContent = state.notifCollapsed ? "عرض القائمة" : "إخفاء القائمة";
}

function markNotifRead(notifId, e) {
  if (e) e.stopPropagation();
  state.notifReadIds.add(notifId);
  saveUserNotifState();
  renderNotifications();
}

function deleteNotif(notifId, e) {
  if (e) e.stopPropagation();
  state.notifDeletedIds.add(notifId);
  saveUserNotifState();
  renderNotifications();
}

function markAllNotifsRead() {
  (state.notifications || []).forEach(n => state.notifReadIds.add(getNotifId(n)));
  saveUserNotifState();
  renderNotifications();
  showToast("تم تعليم جميع الإشعارات كمقروءة.");
}

function deleteAllNotifs() {
  const visible = (state.notifications || []).filter(n => !state.notifDeletedIds.has(getNotifId(n)));
  if (visible.length === 0) return;
  visible.forEach(n => state.notifDeletedIds.add(getNotifId(n)));
  saveUserNotifState();
  renderNotifications();
  showToast("تم حذف جميع الإشعارات من القائمة.");
}

function handleNotificationClickById(notifId) {
  const n = (state.notifications || []).find(item => getNotifId(item) === notifId);
  if (!n) return;

  state.notifReadIds.add(notifId);
  saveUserNotifState();
  renderNotifications();

  switch (n.action) {
    case "openWhDecision":
      switchTab("wh-orders");
      if (typeof openWarehouseDecisionModal === "function") openWarehouseDecisionModal(n.targetId);
      break;

    case "convertPermitToInvoice":
      if (typeof convertPermitToInvoice === "function") convertPermitToInvoice(n.targetId);
      else switchTab("sales-reqs");
      break;

    case "openInvoicesTab": {
      switchTab("invoices");
      const searchEl = document.getElementById("invListSearch");
      if (searchEl) {
        searchEl.value = n.targetId || "";
        if (typeof renderInvoicesList === "function") renderInvoicesList();
      }
      break;
    }

    case "openFinDecision":
      switchTab("finance");
      if (typeof openFinanceDecisionModal === "function") openFinanceDecisionModal(n.targetId);
      break;

    case "openFinanceTab": {
      switchTab("finance");
      const noticesCard = document.getElementById("finBillingNoticesCard");
      if (noticesCard && noticesCard.style.display !== "none") {
        noticesCard.scrollIntoView({ behavior: "smooth" });
      }
      break;
    }

    case "openPriceReqPricing":
      switchTab("sales-prq");
      if (typeof openSalesPrqPricingModal === "function") openSalesPrqPricingModal(n.targetId);
      break;

    case "openPriceReqView":
      switchTab("price-reqs");
      if (typeof openPriceReqPrintModalById === "function") openPriceReqPrintModalById(n.targetId);
      break;
  }
}

function getInvoiceLifecycle(inv) {
  if (!inv) return { key: "unknown", label: "-", badgeClass: "qty-zero", statusClass: "status-proforma" };

  if (inv.status === "ملغاة") {
    return { key: "canceled", label: "ملغاة", badgeClass: "qty-out", statusClass: "status-canceled" };
  }

  const needsWh  = inv.sendToWarehouse === "نعم";
  const needsFin = inv.sendToFinance   === "نعم";

  if (!needsWh && !needsFin) {
    return { key: "proforma", label: "عرض سعر", badgeClass: "qty-zero", statusClass: "status-proforma" };
  }

  const whRejected  = needsWh  && (inv.warehouseStatus === "تم رفض التسليم" || inv.warehouseStatus === "تم رفض الصرف");
  const finRejected = needsFin && inv.financeStatus === "تم رفض الفاتورة";
  if (whRejected || finRejected) {
    return { key: "rejected", label: "تحتاج مراجعة", badgeClass: "qty-out", statusClass: "status-rejected" };
  }

  const whDone  = !needsWh  || inv.warehouseStatus === "تم التسليم من المخازن" || inv.warehouseStatus === "تم الصرف من المخازن";
  const finDone = !needsFin || inv.financeStatus   === "تم تسجيل الفاتورة";
  if (whDone && finDone) {
    return { key: "completed", label: "مكتملة الدورة", badgeClass: "qty-ok", statusClass: "status-completed" };
  }

  return { key: "in_progress", label: "قيد التنفيذ", badgeClass: "qty-low", statusClass: "status-progress" };
}

function renderInvoiceLifecycleBadge(inv) {
  const lc = getInvoiceLifecycle(inv);
  return `<span class="qty-badge ${lc.badgeClass}" style="font-size:11px;">${escapeHtml(lc.label)}</span>`;
}

function renderInvoiceTypeBadge(typeOrCode) {
  const v = (typeOrCode || "").toString().trim().toUpperCase();
  if (v === "TAX" || v === "ضريبي") return `<span class="inv-type-badge inv-type-tax">ضريبي</span>`;
  if (v === "EXP" || v === "تصدير") return `<span class="inv-type-badge inv-type-exp">تصدير</span>`;
  return `<span class="inv-type-badge inv-type-loc">محلي</span>`;
}

function renderPriceReqStatusBadge(status, pricedBy, pricedAt, notes) {
  let cls = "qty-low";
  if (status === "تم التسعير")   cls = "qty-ok";
  if (status === "تم رفض الطلب") cls = "qty-out";

  let html = `<div class="approval-cell"><span class="qty-badge ${cls}" style="font-size:11.5px;">${escapeHtml(status || "بانتظار التسعير")}</span>`;
  if (pricedBy) html += `<div class="approver-sub">بواسطة: <strong>${escapeHtml(pricedBy)}</strong></div>`;
  if (pricedAt) html += `<div class="approver-sub">${escapeHtml(formatStamp12h(pricedAt))}</div>`;
  if (notes)    html += `<div class="approver-sub" style="color:var(--primary-red);">ملاحظة: ${escapeHtml(truncateText(notes, 45))}</div>`;
  html += `</div>`;
  return html;
}

function renderEmptyTableRow(colspan, icon, title, subtitle) {
  return `
    <tr>
      <td colspan="${colspan}" class="empty-state">
        <div class="empty-state-icon">${icon || "📂"}</div>
        <div class="empty-state-title">${escapeHtml(title)}</div>
        ${subtitle ? `<div class="empty-state-sub">${escapeHtml(subtitle)}</div>` : ""}
      </td>
    </tr>
  `;
}

function shouldShowFinanceInitialPriceCol() {
  const p = state.permissions || {};
  return Boolean(state.settings.showFinanceInitialPrice) && (p.department === "FINANCE" || p.department === "DEV");
}

function updateDynamicColumnHeaders() {
  const p         = state.permissions || {};
  const thCost    = document.getElementById("thInvCostCol");
  const thFinInit = document.getElementById("thInvFinInitPriceCol");
  if (thCost)    thCost.style.display    = p.canSeeCost ? "table-cell" : "none";
  if (thFinInit) thFinInit.style.display = shouldShowFinanceInitialPriceCol() ? "table-cell" : "none";
}

function applyUserPermissionsUI() {
  const p          = state.permissions;
  const isAllScope = p.divisionScope === "ALL";

  const tabVisibility = {
    inventory:    Boolean(p.canViewInventory),
    invoicing:    Boolean(p.canCreateInvoices),
    invoices:     Boolean(p.canViewAllInvoices),
    "sales-prq":  Boolean(p.canPriceRequests),
    "sales-reqs": Boolean(p.canViewSalesRequests),
    finance:      Boolean(p.canViewFinanceInvoices || p.canFinanceReview),
    "price-reqs": Boolean(p.canCreatePriceRequests),
    "wh-orders":  Boolean(p.canViewWarehouseOrders),
    out:          Boolean(p.canWarehouseOps),
    in:           Boolean(p.canWarehouseOps),
    archive:      Boolean(p.canViewWarehouseLogs),
    analytics:    Boolean(p.canViewAnalytics)
  };

  const tabBtnMap = {
    inventory:    "navTabInventory",
    invoicing:    "navTabInvoicing",
    invoices:     "navTabInvoicesList",
    "sales-prq":  "navTabSalesPriceReqs",
    "sales-reqs": "navTabSalesReqs",
    finance:      "navTabFinance",
    "price-reqs": "navTabPriceReqs",
    "wh-orders":  "navTabWhOrders",
    out:          "navTabOut",
    in:           "navTabIn",
    archive:      "navTabArchive",
    analytics:    "navTabAnalytics"
  };

  let visibleTabsCount = 0;
  Object.keys(tabBtnMap).forEach(key => {
    const el        = document.getElementById(tabBtnMap[key]);
    const isVisible = Boolean(tabVisibility[key]);
    if (isVisible) visibleTabsCount++;
    if (el) el.style.display = isVisible ? "flex" : "none";
  });

  const navTabsEl = document.getElementById("mainNavTabs");
  if (navTabsEl) {
    navTabsEl.style.display = (visibleTabsCount <= 1) ? "none" : "flex";
  }

  updateDynamicColumnHeaders();

  const btnFinSet = document.getElementById("btnOpenFinancePricingSettings");
  if (btnFinSet) btnFinSet.style.display = p.canManageFinanceSettings ? "inline-flex" : "none";

  ["btnOpenStockAdjTop", "btnOpenStockAdjArch"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = p.canStockAdjust ? "inline-flex" : "none";
  });

  ["invDivFilterWrap", "whOrdersDivWrap", "salesPrqDivWrap", "invListDivWrap", "finDivWrap", "prqListDivWrap"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = isAllScope ? "block" : "none";
  });

  let defaultTab = "inventory";
  if (p.department === "WAREHOUSE") {
    const hasPendingWh = (state.warehouseOrders || []).some(
      o => (o.warehouseStatus === "بانتظار التسليم من المخازن" || o.warehouseStatus === "بانتظار الصرف من المخازن") && o.status !== "ملغاة"
    );
    defaultTab = hasPendingWh ? "wh-orders" : "inventory";
  } else if (!tabVisibility[defaultTab]) {
    defaultTab = Object.keys(tabVisibility).find(k => tabVisibility[k]) || "inventory";
  }

  switchTab(defaultTab);
}

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll(".nav-tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach(panel => {
    panel.style.display = (panel.id === `tab-${tabName}`) ? "block" : "none";
  });

  if (tabName === "inventory"  && typeof renderInventory === "function")            renderInventory();
  if (tabName === "wh-orders"  && typeof renderWarehouseOrders === "function")      renderWarehouseOrders();
  if (tabName === "sales-reqs" && typeof renderSalesBillingRequests === "function") renderSalesBillingRequests();
  if (tabName === "sales-prq"  && typeof renderSalesPriceRequests === "function")   renderSalesPriceRequests();
  if (tabName === "invoices"   && typeof renderInvoicesList === "function")         renderInvoicesList();
  if (tabName === "finance"    && typeof renderFinancePortal === "function")        renderFinancePortal();
  if (tabName === "price-reqs") {
    if (typeof renderPrqCart === "function")           renderPrqCart();
    if (typeof renderPriceRequestsList === "function") renderPriceRequestsList();
  }
  if (tabName === "archive"    && typeof renderArchive === "function")              renderArchive();
  if (tabName === "analytics") {
    if (typeof renderAnalytics === "function")      renderAnalytics();
    if (typeof renderStagnantReport === "function") renderStagnantReport();
  }
}

function renderAllViews() {
  renderNotifications();
  renderKPIs();
  updatePendingBadges();

  if (state.permissions.canViewInventory       && typeof renderInventory === "function")            renderInventory();
  if (state.permissions.canViewWarehouseOrders && typeof renderWarehouseOrders === "function")      renderWarehouseOrders();
  if (state.permissions.canViewSalesRequests   && typeof renderSalesBillingRequests === "function") renderSalesBillingRequests();
  if (state.permissions.canPriceRequests       && typeof renderSalesPriceRequests === "function")   renderSalesPriceRequests();
  if (state.permissions.canCreateInvoices      && typeof renderInvoiceCart === "function")          renderInvoiceCart();
  if (state.permissions.canViewAllInvoices     && typeof renderInvoicesList === "function")         renderInvoicesList();
  if ((state.permissions.canViewFinanceInvoices || state.permissions.canFinanceReview) && typeof renderFinancePortal === "function") {
    renderFinancePortal();
  }
  if (state.permissions.canCreatePriceRequests) {
    if (typeof renderPrqCart === "function")           renderPrqCart();
    if (typeof renderPriceRequestsList === "function") renderPriceRequestsList();
  }
  if (state.permissions.canWarehouseOps && typeof renderCart === "function") {
    renderCart("OUT");
    renderCart("IN");
  }
  if (state.permissions.canViewWarehouseLogs && typeof renderArchive === "function") renderArchive();
  if (state.permissions.canViewAnalytics && state.activeTab === "analytics") {
    if (typeof renderAnalytics === "function")      renderAnalytics();
    if (typeof renderStagnantReport === "function") renderStagnantReport();
  }
}

function updatePendingBadges() {
  const pendingWh = (state.warehouseOrders || []).filter(
    o => (o.warehouseStatus === "بانتظار التسليم من المخازن" || o.warehouseStatus === "بانتظار الصرف من المخازن") && o.status !== "ملغاة"
  ).length;
  const whBadge = document.getElementById("badgePendingWh");
  if (whBadge) {
    whBadge.textContent = pendingWh;
    whBadge.classList.toggle("alert-pill", pendingWh > 0);
  }

  const pendingSalesReq = (state.billingRequests || []).filter(
    r => r.sendToSales === "نعم" && r.status === "بانتظار إصدار الفاتورة"
  ).length;
  const salesBadge = document.getElementById("badgePendingSalesReq");
  if (salesBadge) {
    salesBadge.textContent = pendingSalesReq;
    salesBadge.classList.toggle("alert-pill", pendingSalesReq > 0);
  }

  const pendingSalesPrq = (state.priceRequests || []).filter(
    r => r.status === "بانتظار التسعير"
  ).length;
  const salesPrqBadge = document.getElementById("badgePendingSalesPrq");
  if (salesPrqBadge) {
    salesPrqBadge.textContent = pendingSalesPrq;
    salesPrqBadge.classList.toggle("alert-pill", pendingSalesPrq > 0);
  }

  const pendingFin = (state.invoices || []).filter(
    inv => inv.sendToFinance === "نعم" && inv.financeStatus === "بانتظار تسجيل الفاتورة" && inv.status !== "ملغاة"
  ).length;
  const finBadge = document.getElementById("badgePendingFin");
  if (finBadge) {
    finBadge.textContent = pendingFin;
    finBadge.classList.toggle("alert-pill", pendingFin > 0);
  }

  const prqCartBadge = document.getElementById("badgeCartPrq");
  if (prqCartBadge) {
    prqCartBadge.textContent = (state.prqCart.items || []).length;
  }
}

function renderKPIs() {
  const p         = state.permissions;
  const container = document.getElementById("kpiGridContainer");
  if (!container) return;

  const todayStr    = getServerTodayStr();
  const monthPrefix = todayStr.slice(0, 7);
  const cards       = [];

  const relevantInvoices = (p.department === "FINANCE")
    ? (state.invoices || []).filter(inv => inv.sendToFinance === "نعم")
    : (state.invoices || []);

  let monthEgp = 0, monthEgpCount = 0;
  let monthUsd = 0, monthUsdCount = 0;
  let pendingFinCount  = 0;
  let recordedFinCount = 0;
  let completedCount   = 0;
  let inProgressCount  = 0;
  let rejectedCount    = 0;

  relevantInvoices.forEach(inv => {
    const lc = getInvoiceLifecycle(inv);
    if (lc.key === "canceled") return;

    if (lc.key === "completed")   completedCount++;
    if (lc.key === "in_progress") inProgressCount++;
    if (lc.key === "rejected")    rejectedCount++;

    if (inv.sendToFinance === "نعم") {
      if (inv.financeStatus === "بانتظار تسجيل الفاتورة") pendingFinCount++;
      if (inv.financeStatus === "تم تسجيل الفاتورة")      recordedFinCount++;
    }

    if (inv.date && inv.date.startsWith(monthPrefix)) {
      if (inv.currency === "USD") {
        monthUsd += Number(inv.finalTotal) || 0;
        monthUsdCount++;
      } else {
        monthEgp += Number(inv.finalTotal) || 0;
        monthEgpCount++;
      }
    }
  });

  if (p.department === "FINANCE") {
    cards.push(`
      <div class="kpi-card purple">
        <div class="kpi-label">مبيعات الشهر (جنيه مصري)</div>
        <div class="kpi-value" style="font-size:21px; direction:ltr; text-align:right;">${formatMoney(roundMoney(monthEgp))} EGP</div>
        <div class="kpi-sub">عدد فواتير الجنيه هذا الشهر: <strong>${monthEgpCount}</strong></div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card teal">
        <div class="kpi-label">مبيعات الشهر (دولار أمريكي)</div>
        <div class="kpi-value" style="font-size:21px; direction:ltr; text-align:right;">$${formatMoney(roundMoney(monthUsd))}</div>
        <div class="kpi-sub">عدد فواتير الدولار هذا الشهر: <strong>${monthUsdCount}</strong></div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card amber">
        <div class="kpi-label">فواتير بانتظار التسجيل</div>
        <div class="kpi-value">${pendingFinCount}</div>
        <div class="kpi-sub">${rejectedCount > 0 ? `توجد <strong>${rejectedCount}</strong> فاتورة مرفوضة للمراجعة` : "فواتير قيد الإجراء بالإدارة المالية"}</div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card green">
        <div class="kpi-label">فواتير مكتملة الدورة</div>
        <div class="kpi-value">${completedCount}</div>
        <div class="kpi-sub">تم تسجيلها مالياً وإتمام دورتها بالكامل</div>
      </div>
    `);

    container.innerHTML = cards.join("");
    return;
  }

  if (p.canViewInventory) {
    const threshold = state.settings.lowStockThreshold || 5;
    let inStockCount = 0, totalPieces = 0, lowCount = 0;
    state.inventory.forEach(item => {
      if (item.qty > 0) {
        inStockCount++;
        totalPieces += item.qty;
        if (item.qty <= threshold) lowCount++;
      }
    });

    cards.push(`
      <div class="kpi-card green">
        <div class="kpi-label">الأصناف المتوفرة بالمخزون</div>
        <div class="kpi-value">${inStockCount.toLocaleString("en-US")}</div>
        <div class="kpi-sub">إجمالي القطع: <strong>${roundQty(totalPieces).toLocaleString("en-US")}</strong></div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card amber">
        <div class="kpi-label">أصناف برصيد منخفض</div>
        <div class="kpi-value">${lowCount.toLocaleString("en-US")}</div>
        <div class="kpi-sub">أقل من أو يساوي ${threshold} قطع</div>
      </div>
    `);
  }

  if (p.canViewWarehouseOrders) {
    const pendingWh = (state.warehouseOrders || []).filter(
      o => (o.warehouseStatus === "بانتظار التسليم من المخازن" || o.warehouseStatus === "بانتظار الصرف من المخازن") && o.status !== "ملغاة"
    ).length;
    cards.push(`
      <div class="kpi-card red">
        <div class="kpi-label">طلبات بانتظار التسليم</div>
        <div class="kpi-value">${pendingWh}</div>
        <div class="kpi-sub">واردة من إدارة المبيعات</div>
      </div>
    `);
  }

  if (p.canViewSalesRequests) {
    const pendingReq = (state.billingRequests || []).filter(
      r => r.sendToSales === "نعم" && r.status === "بانتظار إصدار الفاتورة"
    ).length;
    cards.push(`
      <div class="kpi-card amber">
        <div class="kpi-label">طلبات فوترة من المخازن</div>
        <div class="kpi-value">${pendingReq}</div>
        <div class="kpi-sub">أذونات تسليم بانتظار إصدار فاتورة</div>
      </div>
    `);
  }

  if (p.canPriceRequests) {
    const pendingPrq = (state.priceRequests || []).filter(r => r.status === "بانتظار التسعير").length;
    cards.push(`
      <div class="kpi-card teal">
        <div class="kpi-label">طلبات أسعار بانتظار التسعير</div>
        <div class="kpi-value">${pendingPrq}</div>
        <div class="kpi-sub">واردة من الإدارة المالية</div>
      </div>
    `);
  }

  if (p.canViewWarehouseLogs) {
    const todayDelSet = new Set(), todayInSet = new Set(), monthSet = new Set();
    state.logs.forEach(l => {
      if (l.status === "تم عكسه" || l.permitId.startsWith("ADJ-") || l.permitId.startsWith("STK-")) return;
      if (l.date.startsWith(monthPrefix)) monthSet.add(l.permitId);
      if (l.date === todayStr) {
        if (l.permitId.startsWith("DEL-") || l.permitId.startsWith("OUT-")) todayDelSet.add(l.permitId);
        if (l.permitId.startsWith("IN-") || l.permitId.startsWith("RET-"))  todayInSet.add(l.permitId);
      }
    });

    cards.push(`
      <div class="kpi-card">
        <div class="kpi-label">حركات المخزن (اليوم / الشهر)</div>
        <div class="kpi-value">${todayDelSet.size + todayInSet.size}</div>
        <div class="kpi-sub">تسليم <strong>${todayDelSet.size}</strong> | إضافة <strong>${todayInSet.size}</strong> • الشهر: <strong>${monthSet.size}</strong></div>
      </div>
    `);
  }

  if (p.canViewAllInvoices) {
    cards.push(`
      <div class="kpi-card purple">
        <div class="kpi-label">مبيعات الشهر (جنيه مصري)</div>
        <div class="kpi-value" style="font-size:20px; direction:ltr; text-align:right;">${formatMoney(roundMoney(monthEgp))} EGP</div>
        <div class="kpi-sub">عدد فواتير الجنيه: <strong>${monthEgpCount}</strong></div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card teal">
        <div class="kpi-label">مبيعات الشهر (دولار أمريكي)</div>
        <div class="kpi-value" style="font-size:20px; direction:ltr; text-align:right;">$${formatMoney(roundMoney(monthUsd))}</div>
        <div class="kpi-sub">عدد فواتير الدولار: <strong>${monthUsdCount}</strong></div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card green">
        <div class="kpi-label">دورة الفواتير (قيد التنفيذ / مكتملة)</div>
        <div class="kpi-value">${inProgressCount} <span style="font-size:14px; font-weight:700; color:var(--text-muted);">قيد التنفيذ</span></div>
        <div class="kpi-sub">مكتملة الدورة: <strong>${completedCount}</strong>${rejectedCount > 0 ? ` • تحتاج مراجعة: <strong style="color:var(--danger);">${rejectedCount}</strong>` : ""}</div>
      </div>
    `);

    if (p.department === "DEV") {
      cards.push(`
        <div class="kpi-card teal">
          <div class="kpi-label">موقف تسجيل الإدارة المالية</div>
          <div class="kpi-value">${pendingFinCount}</div>
          <div class="kpi-sub">بانتظار التسجيل • تم تسجيل <strong>${recordedFinCount}</strong></div>
        </div>
      `);
    }
  }

  container.innerHTML = cards.join("");
}

function openFinancePricingSettingsModal() {
  if (!state.permissions.canManageFinanceSettings) return;
  hideAlert("finSetAlert");

  const show  = Boolean(state.settings.showFinanceInitialPrice);
  const ratio = Number(state.settings.financePriceRatio) || 0.75;

  document.getElementById("chkFinShowInitPrice").checked = show;
  document.getElementById("inputFinPriceRatio").value    = ratio;
  updateFinPricingPreview();
  document.getElementById("finPricingSettingsModal").style.display = "flex";
}

function setFinPricingRatioPreset(val) {
  document.getElementById("inputFinPriceRatio").value = val;
  updateFinPricingPreview();
}

function updateFinPricingPreview() {
  const show  = Boolean(document.getElementById("chkFinShowInitPrice")?.checked);
  const ratio = Number(document.getElementById("inputFinPriceRatio")?.value) || 0.75;
  const box   = document.getElementById("finSetPreviewBox");

  document.querySelectorAll("#finSetRatioBar .pill-btn").forEach(btn => {
    btn.classList.toggle("ratio-active", Math.abs(Number(btn.dataset.ratio) - ratio) < 0.0001);
  });

  if (!box) return;
  if (!show) {
    box.innerHTML = `<strong>الحالة المختارة:</strong> سيتم <strong>إخفاء</strong> عمود «سعر البيع المبدئي» تماماً عن شاشة جرد المخزون لدى الإدارة المالية، مع الاحتفاظ بنسبة <strong>(${ratio})</strong> محفوظة لحين إعادة التفعيل.`;
  } else if (ratio > 0.05 && ratio <= 2) {
    const sampleSale = roundMoney(150 / ratio);
    box.innerHTML = `
      <strong>معاينة الحساب للإدارة المالية (تُخفى التكلفة الأصلية تماماً):</strong><br>
      مثال: صنف تكلفته <strong>150.00 EGP</strong> ÷ النسبة <strong>${ratio}</strong> = يظهر للمحاسب سعر بيع مبدئي <strong style="color:var(--success); direction:ltr; display:inline-block;">${formatMoney(sampleSale)} EGP</strong>.
    `;
  } else {
    box.innerHTML = `<span style="color:var(--danger); font-weight:800;">يرجى إدخال نسبة تسعير صالحة أكبر من 0.05 وحتى 2.00.</span>`;
  }
}

async function saveFinancePricingSettings() {
  hideAlert("finSetAlert");
  const show  = Boolean(document.getElementById("chkFinShowInitPrice")?.checked);
  const ratio = Number(document.getElementById("inputFinPriceRatio")?.value);

  if (isNaN(ratio) || ratio <= 0.05 || ratio > 2) {
    showAlert("finSetAlert", "يرجى إدخال نسبة تسعير صالحة أكبر من 0.05 وحتى 2.00.");
    return;
  }

  startSteppedLoader("financeSettings");
  try {
    const res = await apiPost({
      action:                  "saveFinancePricingSettings",
      userName:                state.user.name,
      pin:                     state.pin,
      showFinanceInitialPrice: show,
      financePriceRatio:       ratio
    });

    if (!res.ok) {
      if (res.authError) { closeModal("finPricingSettingsModal"); handleLogout(false); return; }
      showAlert("finSetAlert", res.error || "تعذر حفظ إعدادات التسعير.");
      return;
    }

    closeModal("finPricingSettingsModal");
    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true);
    showToast(res.message);
  } catch (err) {
    showAlert("finSetAlert", "تعذر الاتصال بالخادم أثناء حفظ الإعدادات، يرجى المحاولة مجدداً.");
  } finally {
    stopSteppedLoader();
  }
}

function openSingleAddModal(target) {
  state.singleAddTarget       = target;
  state.singleAddSelectedItem = null;
  hideAlert("singleAddAlert");

  const titleMap = {
    INV: "➕ إضافة كود سريع إلى الفاتورة",
    OUT: "➕ إضافة كود سريع إلى إذن التسليم",
    IN:  "➕ إضافة كود سريع إلى إذن الإضافة / المرتجع",
    PRQ: "➕ إضافة كود سريع إلى طلب الأسعار"
  };

  document.getElementById("singleAddTitle").textContent       = titleMap[target] || "➕ إضافة كود سريع";
  document.getElementById("singleAddInput").value             = "";
  document.getElementById("singleAddQty").value               = 1;
  document.getElementById("singleAddCostInput").value         = "";
  document.getElementById("singleAddPreview").style.display   = "none";
  document.getElementById("singleAddAcList").style.display    = "none";
  document.getElementById("singleAddCostWrap").style.display  = (target === "INV" && state.permissions.canSeeCost) ? "block" : "none";
  document.getElementById("singleAddModal").style.display     = "flex";
  document.getElementById("singleAddInput").focus();
}

function searchSingleAddItems() {
  const rawQ   = (document.getElementById("singleAddInput")?.value || "").trim().toLowerCase();
  const listEl = document.getElementById("singleAddAcList");
  if (!listEl) return;
  if (!rawQ) { listEl.style.display = "none"; return; }

  const isPrq   = state.singleAddTarget === "PRQ";
  const list    = isPrq ? getPriceCatalogItems() : state.inventory;
  const tokens  = rawQ.split(/\s+/).filter(Boolean);
  const matches = [];

  for (let i = 0; i < list.length; i++) {
    const it  = list[i];
    const hay = `${it.code} ${it.oldCode} ${it.desc}`.toLowerCase();
    if (tokens.every(t => hay.includes(t))) {
      matches.push(it);
      if (matches.length >= 20) break;
    }
  }

  if (matches.length === 0) {
    listEl.innerHTML = `<div style="padding:12px; text-align:center; color:var(--text-muted); font-size:13px;">لا توجد أصناف مطابقة داخل نطاق قطاعك</div>`;
  } else {
    listEl.innerHTML = matches.map(it => {
      const safeCode = escapeAttr(it.code);
      const rightTag = isPrq
        ? renderDivisionBadge(it.division)
        : `<span class="qty-badge ${it.qty > 0 ? "qty-ok" : "qty-zero"}">متاح: ${it.qty}</span>`;
      return `
        <div class="ac-item" onclick="selectSingleAddItem('${safeCode}')">
          <div style="flex:1;">
            <div>
              <strong style="color:var(--primary-blue);">${escapeHtml(it.code)}</strong>
              <span class="ac-meta"> | قديم: ${escapeHtml(it.oldCode || "-")}</span>
            </div>
            <div class="ac-desc">${escapeHtml(truncateText(it.desc, 85))}</div>
          </div>
          ${rightTag}
        </div>
      `;
    }).join("");
  }
  listEl.style.display = "block";
}

function handleSingleAddKey(e) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const q     = (document.getElementById("singleAddInput")?.value || "").trim();
  if (!q) return;

  const isPrq = state.singleAddTarget === "PRQ";
  const map   = isPrq ? state.priceCatalogMap : state.inventoryMap;
  const list  = isPrq ? getPriceCatalogItems() : state.inventory;

  if (map.has(q)) {
    selectSingleAddItem(q);
    return;
  }
  const oldMatches = list.filter(it => (it.oldCode || "").toLowerCase() === q.toLowerCase());
  if (oldMatches.length === 1) {
    selectSingleAddItem(oldMatches[0].code);
  }
}

function selectSingleAddItem(code) {
  const isPrq = state.singleAddTarget === "PRQ";
  const map   = isPrq ? state.priceCatalogMap : state.inventoryMap;
  const item  = map.get(code);
  if (!item) return;

  state.singleAddSelectedItem = item;
  document.getElementById("singleAddAcList").style.display = "none";
  document.getElementById("singleAddInput").value          = item.code;

  const previewEl = document.getElementById("singleAddPreview");
  const extraInfo = isPrq
    ? renderDivisionBadge(item.division)
    : `<span class="qty-badge ${item.qty > 0 ? "qty-ok" : "qty-zero"}">المتاح: ${item.qty}</span>`;

  previewEl.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
      <div>
        <strong style="color:var(--primary-blue);">كود المنتج: ${escapeHtml(item.code)}</strong>
        <span style="color:var(--text-muted);"> (قديم: ${escapeHtml(item.oldCode || "-")})</span>
      </div>
      ${extraInfo}
    </div>
    <div style="margin-top:5px; color:var(--text-main);">${escapeHtml(truncateText(item.desc, 130))}</div>
  `;
  previewEl.style.display = "block";

  if (state.singleAddTarget === "INV" && state.permissions.canSeeCost) {
    document.getElementById("singleAddCostInput").value = item.costEgp > 0 ? item.costEgp : "";
  }
  document.getElementById("singleAddQty").focus();
  document.getElementById("singleAddQty").select();
}

function confirmSingleAddCode() {
  hideAlert("singleAddAlert");
  const target = state.singleAddTarget;
  const isPrq  = target === "PRQ";
  const map    = isPrq ? state.priceCatalogMap : state.inventoryMap;
  const list   = isPrq ? getPriceCatalogItems() : state.inventory;

  let item = state.singleAddSelectedItem;
  if (!item) {
    const rawCode = (document.getElementById("singleAddInput")?.value || "").trim();
    if (!rawCode) {
      showAlert("singleAddAlert", "يرجى إدخال كود المنتج أو اختياره من القائمة.");
      return;
    }
    item = map.get(rawCode);
    if (!item) {
      const oldMatches = list.filter(it => (it.oldCode || "").toLowerCase() === rawCode.toLowerCase());
      if (oldMatches.length === 1) item = oldMatches[0];
      else if (oldMatches.length > 1) {
        showAlert("singleAddAlert", `الكود القديم (${rawCode}) مشترك بين عدة أصناف؛ يرجى اختيار الصنف الدقيق من القائمة المنسدلة.`);
        return;
      }
    }
  }

  if (!item) {
    showAlert("singleAddAlert", "كود المنتج غير مسجل في قاعدة البيانات أو خارج نطاق قطاعك.");
    return;
  }

  const qty = Number(document.getElementById("singleAddQty")?.value);
  if (isNaN(qty) || qty <= 0) {
    showAlert("singleAddAlert", "يرجى إدخال كمية صحيحة أكبر من صفر.");
    return;
  }

  if (target === "INV" && typeof addDirectItemToInvoiceCart === "function") {
    const rawCost = document.getElementById("singleAddCostInput")?.value;
    const errMsg  = addDirectItemToInvoiceCart(item.code, qty, rawCost);
    if (errMsg) { showAlert("singleAddAlert", errMsg); return; }
  } else if ((target === "OUT" || target === "IN") && typeof addDirectItemToPermitCart === "function") {
    const errMsg = addDirectItemToPermitCart(target, item.code, qty);
    if (errMsg) { showAlert("singleAddAlert", errMsg); return; }
  } else if (target === "PRQ" && typeof addBulkItemsToPrqCart === "function") {
    addBulkItemsToPrqCart([{ code: item.code, qty: roundQty(qty) }]);
  }

  closeModal("singleAddModal");
  showToast(`تمت إضافة الصنف (${item.code}) بكمية (${roundQty(qty)}) بنجاح.`);
}

function openAuditTimeline(docId, refId) {
  const targetA = (docId || "").trim();
  const targetB = (refId && refId !== "-") ? refId.trim() : "";

  const matched = (state.auditLogs || []).filter(a => {
    const d = (a.docId || "").trim();
    const r = (a.refId || "").trim();
    if (targetA && (d === targetA || r === targetA)) return true;
    if (targetB && (d === targetB || r === targetB)) return true;
    return false;
  });

  const ordered = matched.slice().reverse();

  document.getElementById("auditTimelineTitle").textContent = `🕒 سجل التدقيق والعمليات — ${targetA}`;
  document.getElementById("auditTimelineSummary").innerHTML = `
    <div><strong>رقم المستند:</strong> <span style="direction:ltr; display:inline-block; color:var(--primary-blue); font-weight:800;">${escapeHtml(targetA)}</span>
    ${targetB ? ` • <strong>المستند المرتبط:</strong> <span style="direction:ltr; display:inline-block; color:var(--primary-red); font-weight:800;">${escapeHtml(targetB)}</span>` : ""}</div>
    <div><strong>إجمالي العمليات الموثقة:</strong> ${ordered.length} عملية</div>
  `;

  const container = document.getElementById("auditTimelineContainer");
  if (ordered.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="background:#f8fafc; border:1px dashed var(--border-color); border-radius:8px;">
        <div class="empty-state-icon">🕒</div>
        <div class="empty-state-title">لا توجد عمليات مسجلة في سجل التدقيق لهذا المستند</div>
        <div class="empty-state-sub">ربما تم إنشاء هذا المستند قبل تفعيل سجل التدقيق الآلي.</div>
      </div>
    `;
  } else {
    container.innerHTML = `
      <div class="timeline">
        ${ordered.map(ev => {
          let dotCls = "";
          if (ev.status.includes("تم التسليم") || ev.status.includes("تم الصرف") || ev.status.includes("تم تسجيل") || ev.status.includes("تم التسعير") || ev.status === "معتمد") dotCls = "dot-ok";
          else if (ev.status.includes("رفض") || ev.status.includes("ملغ") || ev.status.includes("عكس")) dotCls = "dot-danger";
          else if (ev.status.includes("بانتظار")) dotCls = "dot-warn";

          return `
            <div class="timeline-item">
              <div class="timeline-dot ${dotCls}"></div>
              <div class="timeline-card">
                <div class="timeline-head">
                  <span class="timeline-action">${escapeHtml(ev.action)}</span>
                  <span class="timeline-time">${escapeHtml(formatStamp12h(ev.timestamp))}</span>
                </div>
                <div class="timeline-user">
                  👤 بواسطة: <strong>${escapeHtml(ev.userName)}</strong>
                  <span style="color:var(--text-muted); font-weight:600;">(${escapeHtml(ev.userRole)})</span>
                  ${ev.division ? ` ${renderDivisionBadge(ev.division)}` : ""}
                </div>
                <div class="timeline-status">الحالة: ${escapeHtml(ev.status)}</div>
                ${ev.notes ? `<div class="timeline-notes"><strong>ملاحظات:</strong> ${escapeHtml(ev.notes)}</div>` : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  document.getElementById("auditTimelineModal").style.display = "flex";
}

function renderSafeQRCode(containerId, asciiText) {
  const qrBox = document.getElementById(containerId);
  if (!qrBox) return;
  qrBox.innerHTML = "";
  if (typeof QRCode === "undefined") return;

  const safeText = (asciiText || "MEi-Group")
    .toString()
    .replace(/[^\x20-\x7E]/g, "")
    .trim()
    .slice(0, 95) || "MEi-Group";

  try {
    const tempDiv = document.createElement("div");
    tempDiv.style.display = "none";
    document.body.appendChild(tempDiv);

    new QRCode(tempDiv, {
      text:         safeText,
      width:        70,
      height:       70,
      colorDark:    "#11294b",
      colorLight:   "#ffffff",
      correctLevel: QRCode.CorrectLevel ? QRCode.CorrectLevel.M : undefined
    });

    const canvas = tempDiv.querySelector("canvas");
    if (canvas) {
      const img  = document.createElement("img");
      img.src    = canvas.toDataURL("image/png");
      img.width  = 70;
      img.height = 70;
      img.alt    = "QR";
      qrBox.appendChild(img);
    } else {
      const generatedImg = tempDiv.querySelector("img");
      if (generatedImg) {
        const img  = document.createElement("img");
        img.src    = generatedImg.src;
        img.width  = 70;
        img.height = 70;
        img.alt    = "QR";
        qrBox.appendChild(img);
      }
    }

    document.body.removeChild(tempDiv);
  } catch (err) {
    qrBox.innerHTML = `<div style="width:70px; height:70px; display:flex; align-items:center; justify-content:center; font-size:10px; color:#64748b; text-align:center;">MEi<br>QR</div>`;
  }
}

function triggerCleanPrint(sourceContainerId) {
  const sourceEl = document.getElementById(sourceContainerId);
  const stageEl  = document.getElementById("printStage");
  if (!sourceEl || !stageEl) return;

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
});

function openBulkAddModal(target) {
  state.bulkTarget      = target;
  state.bulkParsedItems = [];
  hideAlert("bulkAddAlert");

  const titleMap = {
    INV: "📥 إضافة مجموعة أكواد إلى الفاتورة دفعة واحدة",
    OUT: "📥 إضافة مجموعة أكواد إلى إذن التسليم دفعة واحدة",
    IN:  "📥 إضافة مجموعة أكواد إلى إذن الإضافة / المرتجع دفعة واحدة",
    PRQ: "📥 إضافة مجموعة أكواد إلى طلب الأسعار دفعة واحدة"
  };

  document.getElementById("bulkAddTitle").textContent     = titleMap[target] || "📥 إضافة مجموعة أكواد دفعة واحدة";
  document.getElementById("bulkAddTextarea").value        = "";
  document.getElementById("bulkPreviewBox").style.display = "none";
  document.getElementById("btnConfirmBulkAdd").disabled   = true;

  const thAvail = document.getElementById("thBulkAvailCol");
  if (thAvail) thAvail.style.display = (target === "PRQ") ? "none" : "table-cell";

  document.getElementById("bulkAddModal").style.display = "flex";
  document.getElementById("bulkAddTextarea").focus();
}

function previewBulkCodes() {
  hideAlert("bulkAddAlert");
  const raw        = document.getElementById("bulkAddTextarea").value || "";
  const lines      = raw.split(/\r?\n/).map(l => l.trim()).filter(l => l !== "");
  const previewBox = document.getElementById("bulkPreviewBox");
  const confirmBtn = document.getElementById("btnConfirmBulkAdd");

  if (lines.length === 0) {
    previewBox.style.display = "none";
    confirmBtn.disabled      = true;
    state.bulkParsedItems    = [];
    return;
  }

  const isPrq      = state.bulkTarget === "PRQ";
  const sourceList = isPrq ? getPriceCatalogItems() : state.inventory;
  const codeMap    = isPrq ? state.priceCatalogMap  : state.inventoryMap;

  const oldCodeIndex = new Map();
  sourceList.forEach(it => {
    const oc = (it.oldCode || "").trim().toLowerCase();
    if (!oc || oc === "-") return;
    if (!oldCodeIndex.has(oc)) oldCodeIndex.set(oc, []);
    oldCodeIndex.get(oc).push(it);
  });

  const resolvedMap = new Map();
  const problemRows = [];

  lines.forEach(line => {
    const cleanLine = normalizeArabicDigits(line);
    const parts     = cleanLine.split(/[\t,;:\s]+/).filter(Boolean);
    if (parts.length === 0) return;

    const rawCode = parts[0].trim();
    let qty = 1;
    if (parts.length >= 2) {
      const parsed = Number(parts[1]);
      qty = (!isNaN(parsed) && parsed > 0) ? parsed : 1;
    }

    let rec          = codeMap.get(rawCode);
    let matchedByOld = false;

    if (!rec) {
      const oldMatches = oldCodeIndex.get(rawCode.toLowerCase()) || [];
      if (oldMatches.length === 1) {
        rec          = oldMatches[0];
        matchedByOld = true;
      } else if (oldMatches.length > 1) {
        const choices = oldMatches.slice(0, 5).map(m => m.code).join("، ");
        problemRows.push({
          code:  rawCode,
          desc:  `كود قديم مشترك بين عدة أصناف (${choices}) — يرجى إدخال الكود الجديد الدقيق`,
          qty:   qty,
          badge: "كود قديم مكرر",
          rowBg: "#fffbeb"
        });
        return;
      } else {
        problemRows.push({
          code:  rawCode,
          desc:  "كود غير مسجل في قاعدة البيانات أو خارج نطاق قطاعك",
          qty:   qty,
          badge: "غير متاح",
          rowBg: "#fef2f2"
        });
        return;
      }
    }

    const prev = resolvedMap.get(rec.code);
    if (prev) {
      prev.qty = roundQty(prev.qty + qty);
    } else {
      resolvedMap.set(rec.code, { rec, qty: roundQty(qty), matchedByOld, inputCode: rawCode });
    }
  });

  const requireStockCheck = (
    state.bulkTarget === "OUT" ||
    (state.bulkTarget === "INV" && state.invoiceCart.sendToWarehouse && !state.invoiceCart.sourcePermitId)
  );

  const validItems = [];
  let errorCount   = problemRows.length;
  const rowsHtml   = [];

  problemRows.forEach(pr => {
    rowsHtml.push(`
      <tr style="background:${pr.rowBg};">
        <td class="code-cell">${escapeHtml(pr.code)}</td>
        <td style="color:var(--danger); font-size:12.5px;">${escapeHtml(pr.desc)}</td>
        ${isPrq ? "" : `<td style="text-align:center;">-</td>`}
        <td style="text-align:center;">${pr.qty}</td>
        <td style="text-align:center;"><span class="qty-badge qty-out">${escapeHtml(pr.badge)}</span></td>
      </tr>
    `);
  });

  for (const entry of resolvedMap.values()) {
    const rec    = entry.rec;
    const reqQty = entry.qty;

    if (requireStockCheck && reqQty > rec.qty) {
      errorCount++;
      rowsHtml.push(`
        <tr style="background:#fffbeb;">
          <td class="code-cell">${escapeHtml(rec.code)}</td>
          <td style="font-size:12.5px;">${escapeHtml(truncateText(rec.desc, 75))}</td>
          <td style="text-align:center;"><span class="qty-badge qty-low">${rec.qty}</span></td>
          <td style="text-align:center; font-weight:800; color:var(--danger);">${reqQty}</td>
          <td style="text-align:center;"><span class="qty-badge qty-out">الرصيد غير كافٍ</span></td>
        </tr>
      `);
      continue;
    }

    validItems.push({ code: rec.code, qty: reqQty });
    const matchTag = entry.matchedByOld
      ? `<div style="font-size:10.5px; color:var(--accent-teal); font-weight:700;">مطابق بالكود القديم (${escapeHtml(entry.inputCode)})</div>`
      : "";

    rowsHtml.push(`
      <tr>
        <td class="code-cell">${escapeHtml(rec.code)}${matchTag}</td>
        <td style="font-size:12.5px;">${escapeHtml(truncateText(rec.desc, 75))}</td>
        ${isPrq ? "" : `<td style="text-align:center;"><span class="qty-badge ${rec.qty > 0 ? "qty-ok" : "qty-zero"}">${rec.qty}</span></td>`}
        <td style="text-align:center; font-weight:800;">${reqQty}</td>
        <td style="text-align:center;"><span class="qty-badge qty-ok">جاهز للإضافة</span></td>
      </tr>
    `);
  }

  state.bulkParsedItems = validItems;
  document.getElementById("bulkPreviewSummary").innerHTML =
    `جاهز للإضافة: <strong style="color:var(--success);">${validItems.length}</strong> صنف` +
    (errorCount > 0 ? ` • مستبعد لوجود ملاحظة: <strong style="color:var(--danger);">${errorCount}</strong> صنف` : "");
  document.getElementById("bulkPreviewBody").innerHTML = rowsHtml.join("");
  previewBox.style.display = "block";
  confirmBtn.disabled      = validItems.length === 0;
}

function confirmBulkAddCodes() {
  if (!state.bulkParsedItems || state.bulkParsedItems.length === 0) return;

  let result = { added: 0, skipped: [] };
  if (state.bulkTarget === "INV" && typeof addBulkItemsToInvoiceCart === "function") {
    result = addBulkItemsToInvoiceCart(state.bulkParsedItems);
  } else if ((state.bulkTarget === "OUT" || state.bulkTarget === "IN") && typeof addBulkItemsToPermitCart === "function") {
    result = addBulkItemsToPermitCart(state.bulkTarget, state.bulkParsedItems);
  } else if (state.bulkTarget === "PRQ" && typeof addBulkItemsToPrqCart === "function") {
    result = addBulkItemsToPrqCart(state.bulkParsedItems);
  }

  closeModal("bulkAddModal");
  if (result.skipped && result.skipped.length > 0) {
    showToast(`تمت إضافة (${result.added}) صنف، وتم تجاوز (${result.skipped.length}) لوجود ملاحظة.`, true);
  } else {
    showToast(`تمت إضافة (${result.added}) صنف إلى القائمة بنجاح.`);
  }
}

function renderDivisionBadge(division) {
  if (division === "Nefertity") return `<span class="div-badge div-nefertity">Nefertity</span>`;
  if (division === "MEi")       return `<span class="div-badge div-mei">MEi</span>`;
  if (division === "مشترك")     return `<span class="div-badge div-mixed">مشترك</span>`;
  return `<span class="div-badge" style="background:#f1f5f9; color:#64748b;">-</span>`;
}

function renderApprovalBadgeHtml(status, approver, approvedAt, notes) {
  let cls = "qty-zero";
  if (status === "تم التسليم من المخازن" || status === "تم الصرف من المخازن" || status === "تم تسجيل الفاتورة") cls = "qty-ok";
  else if (status === "بانتظار التسليم من المخازن" || status === "بانتظار الصرف من المخازن" || status === "بانتظار تسجيل الفاتورة") cls = "qty-low";
  else if (status === "تم رفض التسليم" || status === "تم رفض الصرف" || status === "تم رفض الفاتورة" || status === "ملغاة") cls = "qty-out";

  let html = `<div class="approval-cell"><span class="qty-badge ${cls}" style="font-size:11px;">${escapeHtml(status || "غير موجه")}</span>`;
  if (approver)   html += `<div class="approver-sub">بواسطة: <strong>${escapeHtml(approver)}</strong></div>`;
  if (approvedAt) html += `<div class="approver-sub">${escapeHtml(formatStamp12h(approvedAt))}</div>`;
  if (notes)      html += `<div class="approver-sub" style="color:var(--primary-red);">ملاحظة: ${escapeHtml(truncateText(notes, 42))}</div>`;
  html += `</div>`;
  return html;
}

async function exportExcelRTL({ fileName, sheetName, columns, rows, titleBanner, metaLines, summaryRow }) {
  if (typeof ExcelJS === "undefined") {
    showToast("مكتبة تصدير الإكسيل غير محملة حالياً، يرجى التحقق من الاتصال بالإنترنت.", true);
    return;
  }
  if (!rows || rows.length === 0) {
    showToast("لا توجد بيانات متاحة للتصدير حالياً.", true);
    return;
  }

  startSteppedLoader("excel");
  try {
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

    const headerRow = sheet.getRow(currentRowIdx);
    headerRow.height = 30;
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
        if (col.numFmt) cell.numFmt = col.numFmt;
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
      const sRow = sheet.getRow(currentRowIdx);
      sRow.height = 28;
      columns.forEach((col, cIdx) => {
        const cell = sRow.getCell(cIdx + 1);
        cell.value = summaryRow[col.key] !== undefined ? summaryRow[col.key] : "";
        cell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF2F2" } };
        cell.font  = { color: { argb: "FF761625" }, bold: true, size: 12, name: "Arial" };
        cell.alignment = { vertical: "middle", horizontal: col.align || "center" };
        if (col.numFmt) cell.numFmt = col.numFmt;
        cell.border = {
          top:    { style: "medium", color: { argb: "FF11294B" } },
          left:   { style: "thin",   color: { argb: "FFD1D5DB" } },
          bottom: { style: "medium", color: { argb: "FF11294B" } },
          right:  { style: "thin",   color: { argb: "FFD1D5DB" } }
        };
      });
      currentRowIdx++;
    }

    currentRowIdx++;
    sheet.mergeCells(currentRowIdx, 1, currentRowIdx, colCount);
    const creditCell = sheet.getCell(currentRowIdx, 1);
    creditCell.value = CREDIT_FOOTER_TEXT;
    creditCell.fill  = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
    creditCell.font  = { color: { argb: "FF11294B" }, bold: true, size: 10, name: "Arial" };
    creditCell.alignment = { vertical: "middle", horizontal: "center" };
    creditCell.border = {
      top: { style: "thin", color: { argb: "FFCBD5E1" } }
    };
    sheet.getRow(currentRowIdx).height = 26;

    const buffer = await workbook.xlsx.writeBuffer();
    const blob   = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const link   = document.createElement("a");
    link.href    = URL.createObjectURL(blob);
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

function formatTime12h(timeStr) {
  const s = (timeStr || "").toString().trim();
  if (!s) return "";
  if (s.includes("ص") || s.includes("م")) return s;
  const m = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return s;
  let h   = parseInt(m[1], 10);
  const min = m[2];
  if (isNaN(h)) return s;
  const period = h >= 12 ? "م" : "ص";
  h = h % 12;
  if (h === 0) h = 12;
  return `${String(h).padStart(2, "0")}:${min} ${period}`;
}

function formatDateTime12h(dateStr, timeStr) {
  const d = (dateStr || "").toString().trim();
  const t = formatTime12h(timeStr);
  if (d && t) return `${d} | ${t}`;
  return d || t || "";
}

function formatStamp12h(stampStr) {
  const s = (stampStr || "").toString().trim();
  if (!s) return "";
  const parts = s.split(/\s+/);
  if (parts.length >= 2 && /^\d{4}-\d{2}-\d{2}$/.test(parts[0])) {
    return `${parts[0]} | ${formatTime12h(parts[1])}`;
  }
  if (/^\d{1,2}:\d{2}/.test(s)) return formatTime12h(s);
  return s;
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
    const h   = Math.floor(n / 100);
    const rem = n % 100;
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

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = "none";
}

function getPermitBadgeClass(permitId) {
  if (!permitId) return "qty-zero";
  if (permitId.startsWith("DEL-") || permitId.startsWith("OUT-")) return "qty-out";
  if (permitId.startsWith("ADJ-")) return "qty-adj";
  if (permitId.startsWith("STK-")) return "qty-stk";
  return "qty-ok";
}

function getServerTodayStr() {
  if (state.syncedAt && state.syncedAt.length >= 10) return state.syncedAt.slice(0, 10);
  return formatIsoDate(new Date());
}

function parseIsoDate(iso) {
  const parts = iso.split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatIsoDate(dt) {
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function normalizeArabicDigits(str) {
  return (str || "").toString()
    .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632)
    .replace(/٫/g, ".");
}

function showAlert(id, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.style.display = "block";
}

function hideAlert(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.display = "none";
}

function showToast(msg, isErr) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.style.background = isErr ? "var(--primary-red)" : "var(--primary-blue)";
  el.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = "none"; }, 4500);
}

function roundQty(n)   { return Math.round((Number(n) || 0) * 1000) / 1000; }
function roundMoney(n) { return Math.round((Number(n) || 0) * 100) / 100; }

function formatMoney(n) {
  return (Number(n) || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function truncateText(str, max) {
  if (!str) return "";
  return str.length > max ? str.slice(0, max) + "..." : str;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return str.toString()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/\\/g, "\\\\");
}