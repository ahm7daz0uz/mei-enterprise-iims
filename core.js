const API_URL                    = "https://script.google.com/macros/s/AKfycbyLLeWfB7Vz_VsXLIdawQhmcrXnkSQr-jl74pXGi4cTqNWfyLANhrMc5vMiMeNMf4Ko/exec";
const COMPANY_WEBSITE_URL        = "https://meigroup.shop/";
const CREDIT_FOOTER_TEXT         = "تم التطوير بواسطة م. أحمد عزوز - قسم التطوير - مجموعة المحمدين للتجارة والاستيراد والتصدير (MEi Group)";
const DEFAULT_PRQ_OPENING_TEXT   = "نتشرف نحن شركة المحمدين للتجارة والإستيراد والتصدير بأن نرسل لكم بياناً بعرض سعر المنتجات الآتية:";
const DRAFT_STORAGE_KEY          = "MEI_IMS_CART_DRAFTS_V5";
const INV_DRAFT_STORAGE_KEY      = "MEI_IMS_INVOICE_DRAFT_V5";
const PRQ_DRAFT_STORAGE_KEY      = "MEI_IMS_PRQ_DRAFT_V72";
const BREQ_DRAFT_STORAGE_KEY     = "MEI_IMS_BREQ_DRAFT_V72";
const CON_DRAFT_STORAGE_KEY      = "MEI_IMS_CON_DRAFT_V72";
const CON_SEND_DRAFT_STORAGE_KEY = "MEI_IMS_CON_SEND_DRAFT_V73";
const NOTIF_STATE_PREFIX         = "MEI_IMS_NOTIF_STATE_V5_";
const NOTIF_SOUND_KEY            = "MEI_IMS_NOTIF_SOUND_V5";
const PUBLIC_USERS_CACHE_KEY     = "MEI_IMS_PUBLIC_USERS_V732";
const PUBLIC_USERS_CACHE_TTL_MS  = 6 * 60 * 60 * 1000;
const LAST_USD_RATE_KEY          = "MEI_IMS_LAST_USD_RATE_V732";
const PDF_FS_DB_NAME             = "MEI_IMS_FS_V7";
const PDF_FS_STORE               = "handles";
const PDF_FS_DIR_KEY             = "lastPdfDir";
const CAT_CACHE_DB_NAME          = "MEI_IMS_CAT_CACHE_V732";
const CAT_CACHE_STORE            = "catalogs";
const BASE_DOC_TITLE             = "منظومة إدارة المخزون وإصدار الفواتير — MEi Group";

const VENDOR_LIBS = {
  exceljs: {
    url:   "https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.3.0/exceljs.min.js",
    check: () => typeof ExcelJS !== "undefined"
  },
  jspdf: {
    url:   "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
    check: () => typeof window.jspdf !== "undefined"
  },
  chartjs: {
    url:   "https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js",
    check: () => typeof Chart !== "undefined",
    onLoad: () => {
      if (typeof Chart !== "undefined") {
        Chart.defaults.font.family = "'Cairo', sans-serif";
        Chart.defaults.color       = "#334155";
      }
    }
  },
  qrcode: {
    url:   "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js",
    check: () => typeof QRCode !== "undefined"
  }
};

const EXCEL_PERM_FIELDS = [
  { key: "allowExcelWarehouseDocs",   id: "chkExcelWarehouseDocs" },
  { key: "allowExcelWarehouseBulk",   id: "chkExcelWarehouseBulk" },
  { key: "allowExcelSalesDocs",       id: "chkExcelSalesDocs" },
  { key: "allowExcelSalesBulk",       id: "chkExcelSalesBulk" },
  { key: "allowExcelFinanceDocs",     id: "chkExcelFinanceDocs" },
  { key: "allowExcelFinanceBulk",     id: "chkExcelFinanceBulk" },
  { key: "allowExcelConsumptionDocs", id: "chkExcelConsumptionDocs" },
  { key: "allowExcelConsumptionBulk", id: "chkExcelConsumptionBulk" }
];

const TAB_LABELS_AR_MAP = {
  "inventory":          "جرد المخزون",
  "out":                "إذن تسليم",
  "wh-orders":          "طلبات التسليم الواردة",
  "in":                 "إضافة / مرتجع",
  "archive":            "أرشيف المخزن",
  "fin-incoming":       "طلبات الفوترة الواردة",
  "finance":            "سجل طلبات الفوترة",
  "fin-billing-req":    "إرسال طلب فوترة",
  "price-reqs":         "طلبات / عروض الأسعار",
  "sales-prq-incoming": "طلبات الأسعار الواردة",
  "sales-prq":          "سجل طلبات الأسعار",
  "invoicing":          "إصدار فاتورة",
  "sales-reqs":         "طلبات الفوترة الواردة",
  "invoices":           "سجل الفواتير",
  "consumption":        "طلبات الاستهلاك",
  "con-incoming":       "طلبات الاستهلاك الواردة",
  "con-send":           "إرسال إستهلاكات منتجات",
  "con-reports":        "سجل تقارير الاستهلاك",
  "analytics":          "التحليلات والركود"
};

const TAB_SEARCH_INPUT_MAP = {
  "inventory":          "invSearch",
  "wh-orders":          "whOrdersSearch",
  "out":                "outItemSearch",
  "in":                 "inItemSearch",
  "archive":            "archSearch",
  "fin-incoming":       "finIncSearch",
  "finance":            "finSearch",
  "fin-billing-req":    "breqItemSearch",
  "price-reqs":         "prqItemSearch",
  "sales-prq-incoming": "salesPrqIncSearch",
  "sales-prq":          "salesPrqSearch",
  "invoicing":          "invItemSearch",
  "sales-reqs":         "salesReqsSearch",
  "invoices":           "invListSearch",
  "consumption":        "conItemSearch",
  "con-incoming":       "conIncSearch",
  "con-send":           "conSendItemSearch",
  "con-reports":        "conRepSearch"
};

if (typeof Chart !== "undefined") {
  Chart.defaults.font.family = "'Cairo', sans-serif";
  Chart.defaults.color = "#334155";
}

const state = {
  user: null,
  pin: "",
  permissions: {},
  settings: {
    lowStockThreshold:         5,
    idleLockMinutes:           30,
    stagnantDays:              30,
    defaultRatio:              0.75,
    defaultUsdRate:            52,
    showFinanceInitialPrice:   true,
    financePriceRatio:         0.75,
    showCostToSales:           true,
    salesPrqMode:              "receive_only",
    autoSyncIntervalSec:       15,
    showOldCodeDefault:        true,
    allowExcelWarehouseDocs:   true,
    allowExcelWarehouseBulk:   true,
    allowExcelSalesDocs:       true,
    allowExcelSalesBulk:       true,
    allowExcelFinanceDocs:     true,
    allowExcelFinanceBulk:     true,
    allowExcelConsumptionDocs: true,
    allowExcelConsumptionBulk: true,
    invoiceCounters:           { LOC: 0, TAX: 0, EXP: 0 }
  },
  entities: [],
  inventory: [],
  inventoryMap: new Map(),
  priceCatalog: [],
  priceCatalogMap: new Map(),
  logs: [],
  hasMoreLogs: false,
  invoices: [],
  warehouseOrders: [],
  billingRequests: [],
  priceRequests: [],
  consumptionRequests: [],
  pricingMaterials: { fabrics: [], fibers: [] },
  consumptionsByCode: {},
  auditLogs: [],
  hasMoreAudit: false,
  notifications: [],
  changeToken: "",
  catalogToken: "",
  syncedAt: "",
  activeTab: "inventory",
  dirtyTabs: new Set(),
  notifCollapsed: false,

  notifSoundEnabled: true,
  notifReadIds: new Set(),
  notifDeletedIds: new Set(),
  knownNotifIds: new Set(),
  notifInitialized: false,
  isBusy: false,
  isCheckingChanges: false,
  isSyncInFlight: false,
  isOnline: typeof navigator !== "undefined" ? navigator.onLine !== false : true,
  lastActivityAt: Date.now(),
  lastCheckAt: 0,
  lastAutoSyncAt: 0,
  activeSyncIntervalMs: 15000,
  hasUnsavedConEntry: false,

  invFilter: "inStock",
  invPage: 1,
  invPageSize: 50,
  invSortCol: "",
  invSortDir: "asc",
  invSelectedCodes: new Set(),
  archViewMode: "permits",
  archPage: 1,
  archPageSize: 40,
  stagPage: 1,
  stagPageSize: 30,
  finQuickFilter: "all",

  pendingReversalPermitId: "",
  pendingRouteInvoiceId: "",
  pendingCancelInvoiceId: "",
  pendingWhDecisionInvId: "",
  pendingFinDecisionInvId: "",
  pendingFinCollectionInvId: "",
  pendingRoutePrqId: "",
  currentPrintedPermit: null,
  currentPrintedInvoice: null,
  currentPrintedPriceReq: null,
  currentPrintedConReport: null,
  activeSalesPrq: null,
  activeConEntry: null,
  conEntryFilter: "all",
  bulkUnpricedReadyItems: [],

  pdfDirHandle: null,
  pdfDirName: "",
  cachedLogoImg: null,
  cachedQrDataUrl: null,
  cachedQrImg: null,

  bulkTarget: "",
  bulkParsedItems: [],
  singleAddTarget: "",
  singleAddSelectedItem: null,

  stockAdjSelectedItem: null,
  stockAdjMode: "target",

  selectedItem: { OUT: null, IN: null, INV: null, PRQ: null, BREQ: null, CON: null, CON_SEND: null },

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
    sourceBillingReqId: "",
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
    usdRate: 52,
    defaultRatio: 0.75,
    directQuote: false,
    sendToSales: true,
    sendToFinance: true,
    validityDays: 0,
    salutation: "السادة",
    openingText: DEFAULT_PRQ_OPENING_TEXT,
    notes: "",
    items: []
  },

  breqCart: {
    customer: "",
    invoiceType: "LOC",
    currency: "EGP",
    notes: "",
    items: []
  },

  conCart: {
    notes: "",
    items: []
  },

  conSendCart: {
    officerNotes: "",
    items: []
  }
};

const charts              = { inVsOut: null, topItems: null, entities: null, staff: null };
const actionMenuRegistry  = new Map();
const _vendorLibPromises  = new Map();
const _debounceTimers     = new Map();
let idleTimer             = null;
let toastTimer            = null;
let loaderStepTimer       = null;
let loaderCloseTimer      = null;
let autoSyncTimer         = null;
let audioCtx              = null;
let _lastEntitiesSig      = "";
let _lastMaterialsSig     = "";
let _currentPollDelayMs   = 15000;

const LOADER_PRESETS = {
  login: {
    intervalMs: 950,
    steps: [
      { title: "جاري التحقق من الهوية وصلاحيات القطاع...",         sub: "مصادقة بيانات الدخول وتحديد نطاق العمل المعتمد",   pct: 25 },
      { title: "جاري تحميل فهرس المنتجات والسجلات السريعة...",    sub: "قراءة البيانات من الذاكرة المؤقتة المقسّمة",        pct: 58 },
      { title: "جاري تهيئة لوحة العمل ومؤشرات الأداء...",         sub: "لم يتبقَّ سوى لحظات لجاهزية المنظومة",              pct: 90 }
    ]
  },
  sync: {
    intervalMs: 950,
    steps: [
      { title: "جاري تحديث الذاكرة المؤقتة وقراءة أحدث تكويد...", sub: "استجلاب أحدث بيانات الأصناف وخامات التسعير والأرصدة", pct: 32 },
      { title: "جاري مزامنة الفواتير والعروض والاستهلاكات...",    sub: "مطابقة حالات الاعتماد والإشعارات اللحظية",             pct: 76 }
    ]
  },
  invoice: {
    intervalMs: 1000,
    steps: [
      { title: "جاري التحقق من البنود وتسعير الأصناف...",         sub: "مراجعة الكميات والعملة وتصنيف الفاتورة",            pct: 30 },
      { title: "جاري توثيق الفاتورة وتوليد الترقيم التراكمي...",  sub: "قيد الفاتورة وإذن التسليم المرتبط في السجل الرسمي", pct: 70 },
      { title: "جاري توجيه الإشعارات وتجهيز المعاينة...",         sub: "تحديث لوحة العمل وإعداد نسخة الحفظ والطباعة",       pct: 92 }
    ]
  },
  permit: {
    intervalMs: 1000,
    steps: [
      { title: "جاري مطابقة الأرصدة المتاحة بالمخزون...",         sub: "التحقق الذري من توفر الكميات المطلوبة بدقة",        pct: 30 },
      { title: "جاري تحديث أرصدة الأصناف وتوثيق الإذن...",        sub: "كتابة التعديلات جماعياً في قاعدة بيانات التكويد",   pct: 72 },
      { title: "جاري قيد الحركة في سجل التدقيق وتحديث الواجهة...", sub: "تجهيز الإذن للحفظ والطباعة وتحديث الإشعارات",       pct: 92 }
    ]
  },
  warehouseDecision: {
    intervalMs: 950,
    steps: [
      { title: "جاري التحقق من بنود طلب التسليم والأرصدة...",     sub: "فحص الكميات المتاحة بالمخزن قبل تثبيت القرار",      pct: 34 },
      { title: "جاري تنفيذ قرار المخازن وإشعار الأقسام...",       sub: "توثيق اسم المسؤول والتوقيت والملاحظات",             pct: 78 }
    ]
  },
  financeDecision: {
    intervalMs: 900,
    steps: [
      { title: "جاري مراجعة بيانات الفاتورة ورقم القيد...",       sub: "التحقق من رقم المستند وصلاحية القطاع المالي",       pct: 36 },
      { title: "جاري تثبيت القرار المالي وإرسال الإشعارات...",    sub: "توثيق القرار والقيد المحاسبي في سجل التدقيق",       pct: 80 }
    ]
  },
  collection: {
    intervalMs: 850,
    steps: [
      { title: "جاري حفظ موقف التحصيل وطريقة السداد...",          sub: "تحديث المبلغ المُحصّل والمتبقي في سجل الفواتير",    pct: 42 },
      { title: "جاري توثيق السداد وتحديث المؤشرات المالية...",    sub: "تحديث سجل التدقيق وإجماليات التحصيل فوراً",         pct: 86 }
    ]
  },
  billingRequest: {
    intervalMs: 900,
    steps: [
      { title: "جاري مراجعة أصناف طلب الفوترة المالي...",         sub: "فحص الأكواد والكميات والتصنيف والعملة المطلوبة",    pct: 38 },
      { title: "جاري إرسال طلب الفوترة (BREQ) للمبيعات...",       sub: "توثيق الطلب وإرسال إشعار فوري لإدارة المبيعات",     pct: 84 }
    ]
  },
  consumptionRequest: {
    intervalMs: 950,
    steps: [
      { title: "جاري فحص منتجات المفروشات المطلوبة...",           sub: "التحقق من الأكواد والملاحظات المسجلة على كل منتج",  pct: 36 },
      { title: "جاري إرسال طلب الاستهلاك (CON) وإشعار المسؤول...", sub: "توثيق الطلب وإرسال تنبيه فوري لمسؤول الاستهلاكات", pct: 84 }
    ]
  },
  consumptionEntry: {
    intervalMs: 950,
    steps: [
      { title: "جاري حفظ استهلاكات القماش والفايبر...",           sub: "مراجعة القيم والوحدات وتحديث الخامات المخصصة",      pct: 36 },
      { title: "جاري تحديث حالة التقرير وإرسال الإشعارات...",     sub: "توثيق التقرير وتحديث سجل التدقيق والمطبوعات",       pct: 85 }
    ]
  },
  financeSettings: {
    intervalMs: 900,
    steps: [
      { title: "جاري حفظ إعدادات الحوكمة وصلاحيات Excel...",      sub: "تحديث الصلاحيات ومدة المزامنة وخيارات المطبوعات",   pct: 40 },
      { title: "جاري تطبيق الإعدادات وتحديث الجلسة...",           sub: "تفعيل التعديلات فوراً على جميع الأقسام",            pct: 88 }
    ]
  },
  pin: {
    intervalMs: 850,
    steps: [
      { title: "جاري التحقق من رمز الدخول الحالي...",             sub: "مطابقة بيانات الحساب في قاعدة الإعدادات",           pct: 42 },
      { title: "جاري حفظ رمز الدخول الجديد وتأمين الجلسة...",     sub: "تحديث الذاكرة المؤقتة وتوثيق العملية في التدقيق",   pct: 86 }
    ]
  },
  priceRequest: {
    intervalMs: 950,
    steps: [
      { title: "جاري التحقق من بنود عرض الأسعار...",              sub: "فحص الأكواد والعملة والصلاحية والمخاطبة",           pct: 34 },
      { title: "جاري قيد العرض وتوجيه الإشعارات للأقسام...",      sub: "توليد الرقم المرجعي (PRQ) وتحديث السجل فوراً",      pct: 80 }
    ]
  },
  priceDecision: {
    intervalMs: 950,
    steps: [
      { title: "جاري التحقق من الأسعار المعتمدة والعملة...",      sub: "مراجعة أسعار البيع والإجماليات لكل بند",            pct: 34 },
      { title: "جاري اعتماد عرض الأسعار وإشعار الأقسام...",       sub: "إتاحة عرض الأسعار فوراً للحفظ PDF والـ Excel",      pct: 82 }
    ]
  },
  stockAdj: {
    intervalMs: 950,
    steps: [
      { title: "جاري فحص الرصيد الحالي وفرق الجرد...",            sub: "التحقق من صلاحية القطاع وبيانات الصنف",             pct: 35 },
      { title: "جاري تطبيق التسوية الجردية (STK)...",             sub: "تحديث الرصيد وتوثيق السبب في سجل الحركات",          pct: 80 }
    ]
  },
  reverse: {
    intervalMs: 1000,
    steps: [
      { title: "جاري مراجعة الإذن الأصلي وأصنافه...",             sub: "التحقق من الأرصدة والارتباطات المالية",             pct: 32 },
      { title: "جاري عكس الحركة وإرجاع الأرصدة للمخزون...",       sub: "إصدار مستند العكس (ADJ) وتوثيق السبب",              pct: 78 }
    ]
  },
  route: {
    intervalMs: 850,
    steps: [
      { title: "جاري التحقق من حالة المستند وجهات التوجيه...",    sub: "مراجعة التوجيه المطلوب للأقسام المختصة",            pct: 38 },
      { title: "جاري تحديث التوجيه وإرسال الإشعارات...",          sub: "توثيق الإجراء في سجل التدقيق وتحديث السجل",         pct: 85 }
    ]
  },
  cancel: {
    intervalMs: 950,
    steps: [
      { title: "جاري فحص حالة الفاتورة وإذن التسليم المرتبط...",  sub: "التحقق مما إذا كانت هناك كميات يلزم استردادها",     pct: 34 },
      { title: "جاري تثبيت الإلغاء وتحديث السجلات والأرصدة...",   sub: "توثيق سبب الإلغاء وإشعار الأقسام المختصة",          pct: 80 }
    ]
  },
  pdf: {
    intervalMs: 550,
    steps: [
      { title: "جاري رسم الصفحات والترويسة بخط Cairo عالي الدقة...", sub: "ضبط الجداول وتوسيط الأعمدة ومنع انفراد التوقيعات", pct: 35 },
      { title: "جاري تجميع ملف PDF وحفظه مباشرة في المسار...",       sub: "إدراج الروابط التفاعلية وترقيم الصفحات تلقائياً",   pct: 85 }
    ]
  },
  excel: {
    intervalMs: 700,
    steps: [
      { title: "جاري تنسيق المستند والأعمدة بهوية MEi Group...",  sub: "ضبط الاتجاه العربي (RTL) والترويسة وإعدادات الطباعة", pct: 42 },
      { title: "جاري تجهيز ملف الإكسيل وتنزيله على جهازك...",     sub: "اكتمال بناء ملف (.xlsx) المطابق للنسخة الرسمية",      pct: 90 }
    ]
  }
};

function loadVendorLib(key) {
  const def = VENDOR_LIBS[key];
  if (!def) return Promise.reject(new Error("مكتبة غير معروفة."));
  if (def.check()) {
    if (typeof def.onLoad === "function") def.onLoad();
    return Promise.resolve(true);
  }
  if (_vendorLibPromises.has(key)) return _vendorLibPromises.get(key);

  const p = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-vendor-lib="${key}"]`);
    if (existing) {
      existing.addEventListener("load", () => {
        if (typeof def.onLoad === "function") def.onLoad();
        resolve(true);
      });
      existing.addEventListener("error", () => {
        _vendorLibPromises.delete(key);
        reject(new Error(`تعذر تحميل مكتبة ${key}.`));
      });
      return;
    }
    const sc = document.createElement("script");
    sc.src               = def.url;
    sc.async             = true;
    sc.dataset.vendorLib = key;
    sc.onload = () => {
      if (typeof def.onLoad === "function") def.onLoad();
      resolve(true);
    };
    sc.onerror = () => {
      _vendorLibPromises.delete(key);
      sc.remove();
      reject(new Error(`تعذر تحميل مكتبة ${key}؛ يرجى التحقق من الاتصال بالإنترنت.`));
    };
    document.head.appendChild(sc);
  });

  _vendorLibPromises.set(key, p);
  return p;
}

function openCatalogCacheDB() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) { reject(new Error("No IDB")); return; }
    const req = indexedDB.open(CAT_CACHE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(CAT_CACHE_STORE)) {
        db.createObjectStore(CAT_CACHE_STORE, { keyPath: "userName" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
}

async function readUserCatalogCache(userName) {
  if (!userName) return null;
  try {
    const db = await openCatalogCacheDB();
    return await new Promise((resolve) => {
      const tx  = db.transaction(CAT_CACHE_STORE, "readonly");
      const req = tx.objectStore(CAT_CACHE_STORE).get(userName);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror   = () => resolve(null);
    });
  } catch (e) {
    return null;
  }
}

async function saveUserCatalogCache(userName, payload) {
  if (!userName || !payload || !payload.catalogToken) return;
  try {
    const db = await openCatalogCacheDB();
    await new Promise((resolve) => {
      const tx = db.transaction(CAT_CACHE_STORE, "readwrite");
      tx.objectStore(CAT_CACHE_STORE).put({
        userName:           userName,
        catalogToken:       String(payload.catalogToken),
        inventory:          Array.isArray(payload.inventory) ? payload.inventory : [],
        priceCatalog:       Array.isArray(payload.priceCatalog) ? payload.priceCatalog : [],
        pricingMaterials:   payload.pricingMaterials || { fabrics: [], fibers: [] },
        consumptionsByCode: payload.consumptionsByCode || {},
        savedAt:            Date.now()
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror    = () => resolve(false);
    });
  } catch (e) {}
}

function debounceUi(key, fn, delayMs) {
  const ms = (typeof delayMs === "number" && delayMs >= 0) ? delayMs : 180;
  if (_debounceTimers.has(key)) clearTimeout(_debounceTimers.get(key));
  const t = setTimeout(() => {
    _debounceTimers.delete(key);
    if (typeof fn === "function") fn();
  }, ms);
  _debounceTimers.set(key, t);
}

function canExportExcelDocs() {
  const p = state.permissions || {};
  if (p.department === "DEV") return true;
  if (p.canExportExcelDocs !== undefined) return Boolean(p.canExportExcelDocs);
  return true;
}

function canExportExcelBulk() {
  const p = state.permissions || {};
  if (p.department === "DEV") return true;
  if (p.canExportExcelBulk !== undefined) return Boolean(p.canExportExcelBulk);
  return true;
}

function applyExcelPermissionsToBody() {
  if (!document.body) return;
  document.body.classList.toggle("no-excel-doc",  !canExportExcelDocs());
  document.body.classList.toggle("no-excel-bulk", !canExportExcelBulk());
}

function getSavedLastUsdRate() {
  try {
    const raw = localStorage.getItem(LAST_USD_RATE_KEY);
    const num = Number(raw);
    if (!isNaN(num) && num >= 1 && num <= 5000) return num;
  } catch (e) {}
  return Number(state.settings.defaultUsdRate) || 52;
}

function saveLastUsdRate(rate) {
  const num = Number(rate);
  if (isNaN(num) || num < 1 || num > 5000) return;
  try { localStorage.setItem(LAST_USD_RATE_KEY, String(num)); } catch (e) {}
}

async function copyTextToClipboard(text, customLabel) {
  const clean = (text || "").toString().trim();
  if (!clean) return;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(clean);
    } else {
      const ta = document.createElement("textarea");
      ta.value = clean;
      ta.style.position = "fixed";
      ta.style.opacity  = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    showToast(customLabel ? `تم نسخ ${customLabel}: ${truncateText(clean, 45)}` : `تم النسخ: ${truncateText(clean, 50)}`);
  } catch (e) {
    showToast("تعذر النسخ التلقائي؛ يمكنك التحديد والنسخ يدوياً.", true);
  }
}

function updateOnlineStatusUI(online, showNotice) {
  state.isOnline = Boolean(online);
  const banner   = document.getElementById("offlineBanner");
  const pill     = document.getElementById("autoSyncPill");

  if (banner) banner.style.display = state.isOnline ? "none" : "flex";
  if (pill) {
    if (!state.isOnline) {
      pill.innerHTML = `<span class="sync-dot offline-dot"></span>غير متصل بالإنترنت`;
      pill.classList.add("is-offline");
    } else {
      pill.innerHTML = `<span class="sync-dot"></span>مزامنة تلقائية مفعّلة`;
      pill.classList.remove("is-offline");
    }
  }

  if (!state.isOnline) {
    stopAutoSync();
    if (showNotice) showToast("انقطع الاتصال بالإنترنت — تم إيقاف المزامنة مؤقتاً.", true);
  } else if (state.user) {
    startAutoSync();
    if (showNotice) {
      showToast("عادت شبكة الإنترنت — جاري التحقق من التحديثات...");
      setTimeout(() => { if (state.user && state.isOnline && !state.isBusy) runLightweightCheck(); }, 600);
    }
  }
}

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
  let intervalMs = 950;

  if (typeof presetOrSteps === "string" && LOADER_PRESETS[presetOrSteps]) {
    steps      = LOADER_PRESETS[presetOrSteps].steps;
    intervalMs = LOADER_PRESETS[presetOrSteps].intervalMs || 950;
  } else if (Array.isArray(presetOrSteps) && presetOrSteps.length > 0) {
    steps = presetOrSteps;
  } else {
    const customMsg = (typeof presetOrSteps === "string" && presetOrSteps.trim())
      ? presetOrSteps.trim()
      : "جاري معالجة الطلب وتحديث البيانات...";
    steps = [
      { title: customMsg, sub: "يرجى الانتظار لحظات، يتم الاتصال بخادم المنظومة...", pct: 38 },
      { title: "جاري تثبيت التحديثات ومزامنة السجلات...", sub: "لم يتبقَّ سوى لحظات لإتمام العملية بدقة", pct: 84 }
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
      }, 90);
    }
    if (subEl) subEl.textContent = st.sub || "";
    if (barEl) barEl.style.width = `${st.pct || 50}%`;
  };

  overlay.style.display = "flex";
  if (barEl) barEl.style.width = "12%";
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
  }, 140);
}

function setLoader(show, textOrPreset) {
  if (show) startSteppedLoader(textOrPreset || "sync");
  else stopSteppedLoader();
}

async function apiGet(action, params) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { ok: false, offline: true, error: "لا يوجد اتصال بالإنترنت حالياً." };
  }
  const url = new URL(API_URL);
  url.searchParams.set("action", action);
  url.searchParams.set("t", String(Date.now()));
  if (params && typeof params === "object") {
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== "") {
        url.searchParams.set(k, String(params[k]));
      }
    });
  }
  const res = await fetch(url.toString(), { method: "GET", redirect: "follow", cache: "no-store" });
  return await res.json();
}

async function apiPost(payload) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { ok: false, offline: true, error: "لا يوجد اتصال بالإنترنت حالياً؛ يرجى التحقق من الشبكة والمحاولة مجدداً." };
  }
  const bodyObj = Object.assign({}, payload, { activeTab: state.activeTab || "inventory" });
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(bodyObj),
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

    const now   = ctx.currentTime;
    const notes = [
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
    state.notifSoundEnabled = saved !== "0";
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
  state.notifReadIds     = new Set();
  state.notifDeletedIds  = new Set();
  state.knownNotifIds    = new Set();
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
      read:    Array.from(state.notifReadIds).slice(-350),
      deleted: Array.from(state.notifDeletedIds).slice(-350)
    };
    localStorage.setItem(NOTIF_STATE_PREFIX + state.user.name, JSON.stringify(payload));
  } catch (e) {}
}

function getNotifId(n) {
  if (n && n.id) return String(n.id);
  return `${n.action || ""}_${n.targetId || ""}_${n.date || ""}`;
}

function processIncomingNotifications(isInitialLoad) {
  const incoming     = state.notifications || [];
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

function focusActiveTabSearch() {
  if (!state.user) return;
  const openModal = Array.from(document.querySelectorAll(".modal-overlay")).find(m => m.style.display === "flex");
  if (openModal) {
    const modalSearch = openModal.querySelector('input[type="text"], input[type="search"]');
    if (modalSearch && !modalSearch.disabled) {
      modalSearch.focus();
      modalSearch.select();
    }
    return;
  }
  const inputId = TAB_SEARCH_INPUT_MAP[state.activeTab || "inventory"];
  const el      = inputId ? document.getElementById(inputId) : null;
  if (el) {
    el.focus();
    el.select();
  }
}

function handleEscapeKey() {
  closeFloatingActionMenu();
  const openModals = Array.from(document.querySelectorAll(".modal-overlay")).filter(m => m.style.display === "flex");
  if (openModals.length === 0) return;

  const topModal = openModals[openModals.length - 1];
  if (topModal.id === "conEntryModal" && typeof closeConEntryModal === "function") {
    closeConEntryModal();
    return;
  }
  if (topModal.dataset.dirtyGuard === "1") {
    const ok = confirm("هل تريد إغلاق هذه النافذة؟ تأكد من حفظ أي بيانات قمت بإدخالها أولاً.");
    if (!ok) return;
  }
  topModal.style.display = "none";
}

function hasAnyUnsavedSessionWork() {
  if (state.hasUnsavedConEntry) return true;
  const prqModal = document.getElementById("salesPrqPricingModal");
  if (prqModal && prqModal.style.display === "flex") return true;
  return false;
}

document.addEventListener("DOMContentLoaded", async () => {
  loadNotifSoundPref();
  updateOnlineStatusUI(typeof navigator !== "undefined" ? navigator.onLine !== false : true, false);
  if (typeof loadSavedPdfDirHandle === "function")       loadSavedPdfDirHandle();
  if (typeof loadCartsFromStorage === "function")        loadCartsFromStorage();
  if (typeof loadInvoiceDraftFromStorage === "function") loadInvoiceDraftFromStorage();
  if (typeof loadPrqDraftFromStorage === "function")     loadPrqDraftFromStorage();
  if (typeof loadBreqDraftFromStorage === "function")    loadBreqDraftFromStorage();
  if (typeof loadConDraftFromStorage === "function")     loadConDraftFromStorage();
  if (typeof loadConSendDraftFromStorage === "function") loadConSendDraftFromStorage();
  await loadPublicUsers(false);

  window.addEventListener("online",  () => updateOnlineStatusUI(true, true));
  window.addEventListener("offline", () => updateOnlineStatusUI(false, true));

  window.addEventListener("beforeunload", (e) => {
    if (state.user && hasAnyUnsavedSessionWork()) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  document.addEventListener("click", (e) => {
    unlockAudioContext();
    if (!e.target.closest(".autocomplete-wrap")) {
      ["outAcList", "inAcList", "invAcList", "stkAcList", "prqAcList", "breqAcList", "conAcList", "conSendAcList", "singleAddAcList"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = "none";
      });
    }
    if (!e.target.closest("#floatingActionMenu") && !e.target.closest(".action-more-btn")) {
      closeFloatingActionMenu();
    }
  });

  window.addEventListener("scroll", () => closeFloatingActionMenu(), true);
  window.addEventListener("resize", () => closeFloatingActionMenu());

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
      e.preventDefault();
      focusActiveTabSearch();
      return;
    }
    if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = (document.activeElement && document.activeElement.tagName || "").toUpperCase();
      if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        e.preventDefault();
        focusActiveTabSearch();
        return;
      }
    }
    if (e.key === "Escape") {
      handleEscapeKey();
    }
  });

  ["mousemove", "keydown", "click", "touchstart"].forEach(evt => {
    document.addEventListener(evt, onUserActivity, { passive: true });
  });

  document.addEventListener("visibilitychange", () => {
    if (!state.user) return;
    if (document.hidden) {
      stopAutoSync();
    } else {
      state.lastActivityAt = Date.now();
      startAutoSync();
      const sinceLast = Date.now() - (state.lastCheckAt || 0);
      if (!state.isBusy && state.isOnline && sinceLast >= 10000) {
        runLightweightCheck();
      }
    }
  });
});

function onUserActivity() {
  const prevIdleMs     = Date.now() - (state.lastActivityAt || 0);
  state.lastActivityAt = Date.now();
  resetIdleTimer();
  if (state.user && !document.hidden && state.isOnline && prevIdleMs > 120000 && _currentPollDelayMs > getAutoSyncIntervalMs()) {
    scheduleNextAutoSync();
  }
}

function populateLoginSelectUsers(usersList) {
  const sel = document.getElementById("loginUser");
  if (!sel || !Array.isArray(usersList) || usersList.length === 0) return;
  const prevVal = sel.value;
  sel.innerHTML = `<option value="" disabled selected>اختر اسم المستخدم من القائمة...</option>`;
  usersList.forEach(u => {
    const opt = document.createElement("option");
    opt.value       = u.name;
    opt.textContent = `${u.name} (${u.title || u.role})`;
    sel.appendChild(opt);
  });
  if (prevVal && usersList.some(u => u.name === prevVal)) {
    sel.value = prevVal;
  } else if (usersList.length === 1) {
    sel.selectedIndex = 1;
  }
}

async function loadPublicUsers(forceRefresh) {
  const sel        = document.getElementById("loginUser");
  const refreshBtn = document.getElementById("btnRefreshLoginUsers");
  let hadCache     = false;
  let isFreshCache = false;

  try {
    const cachedRaw = localStorage.getItem(PUBLIC_USERS_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached && Array.isArray(cached.users) && cached.users.length > 0) {
        if (cached.settings) state.settings = Object.assign(state.settings, cached.settings);
        populateLoginSelectUsers(cached.users);
        hadCache     = true;
        isFreshCache = Boolean(cached.ts && (Date.now() - Number(cached.ts) < PUBLIC_USERS_CACHE_TTL_MS));
      }
    }
  } catch (e) {}

  if (!forceRefresh && hadCache && isFreshCache) return;

  if (refreshBtn) {
    refreshBtn.disabled    = true;
    refreshBtn.textContent = "⏳ جاري التحديث...";
  }

  try {
    const data = await apiGet("publicInit");
    if (!data.ok) throw new Error(data.error || "تعذر تحميل قائمة المستخدمين.");

    state.settings = Object.assign(state.settings, data.settings || {});
    populateLoginSelectUsers(data.users || []);
    try {
      localStorage.setItem(PUBLIC_USERS_CACHE_KEY, JSON.stringify({
        ts:       Date.now(),
        users:    data.users || [],
        settings: data.settings || {}
      }));
    } catch (e) {}
    if (forceRefresh) showToast("تم تحديث قائمة المستخدمين بنجاح.");
  } catch (err) {
    if (!hadCache) {
      showAlert("loginAlert", "تعذر الاتصال بخادم المنظومة، يرجى التحقق من الاتصال بالإنترنت وإعادة المحاولة.");
      if (sel) sel.innerHTML = `<option value="" disabled selected>تعذر التحميل — أعد تحديث الصفحة</option>`;
    } else if (forceRefresh) {
      showToast("تعذر تحديث القائمة حالياً؛ تم الاحتفاظ بالقائمة المخزنة.", true);
    }
  } finally {
    if (refreshBtn) {
      refreshBtn.disabled    = false;
      refreshBtn.textContent = "🔄 تحديث القائمة";
    }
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
  if (!state.isOnline) {
    showAlert("loginAlert", "لا يوجد اتصال بالإنترنت حالياً؛ يرجى التحقق من الشبكة والمحاولة مجدداً.");
    return;
  }

  startSteppedLoader("login");
  try {
    const cachedCat = await readUserCatalogCache(userName);
    const clientCatTok = (cachedCat && cachedCat.catalogToken && Array.isArray(cachedCat.inventory) && cachedCat.inventory.length > 0)
      ? String(cachedCat.catalogToken)
      : "";

    const res = await apiPost({
      action:             "login",
      userName:           userName,
      pin:                pin,
      clientCatalogToken: clientCatTok
    });
    if (!res.ok) {
      showAlert("loginAlert", res.error || "بيانات الدخول غير صحيحة، يرجى التحقق والمحاولة مجدداً.");
      return;
    }

    state.user        = res.user;
    state.pin         = pin;
    state.permissions = res.permissions || {};
    state.invSelectedCodes.clear();
    loadUserNotifState(state.user.name);
    applySyncedPayload(res, true, cachedCat);

    const lastUsd = getSavedLastUsdRate();
    if (!state.invoiceCart.usdRate || state.invoiceCart.usdRate === 52) state.invoiceCart.usdRate = lastUsd;
    if (!state.prqCart.usdRate     || state.prqCart.usdRate === 52)     state.prqCart.usdRate     = lastUsd;

    document.getElementById("loginPin").value          = "";
    document.getElementById("loginView").style.display = "none";
    document.getElementById("appView").style.display   = "flex";

    const stagInput = document.getElementById("stagnantDaysInput");
    if (stagInput) stagInput.value = state.settings.stagnantDays || 30;

    applyUserPermissionsUI(true);
    if (typeof restoreCartsUI === "function")        restoreCartsUI();
    if (typeof restoreInvoiceDraftUI === "function") restoreInvoiceDraftUI();
    if (typeof restorePrqDraftUI === "function")     restorePrqDraftUI();
    if (typeof restoreBreqDraftUI === "function")    restoreBreqDraftUI();
    if (typeof restoreConDraftUI === "function")     restoreConDraftUI();
    if (typeof restoreConSendDraftUI === "function") restoreConSendDraftUI();

    renderAllViews();
    state.lastActivityAt = Date.now();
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
  closeFloatingActionMenu();
  state.user               = null;
  state.pin                = "";
  state.permissions        = {};
  state.changeToken        = "";
  state.catalogToken       = "";
  state.hasUnsavedConEntry = false;
  state.invSelectedCodes.clear();
  document.title           = BASE_DOC_TITLE;
  document.body.classList.remove("no-excel-doc", "no-excel-bulk");
  document.querySelectorAll(".modal-overlay").forEach(m => { m.style.display = "none"; });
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

function getAutoSyncIntervalMs() {
  const sec      = Number(state.settings.autoSyncIntervalSec);
  const cleanSec = (!isNaN(sec) && sec >= 10 && sec <= 300) ? Math.floor(sec) : 15;
  return cleanSec * 1000;
}

function getAdaptivePollDelayMs() {
  const baseMs = getAutoSyncIntervalMs();
  const idleMs = Date.now() - (state.lastActivityAt || 0);
  if (idleMs > 300000) return Math.max(60000, baseMs);
  if (idleMs > 120000) return Math.min(60000, baseMs * 2);
  return baseMs;
}

function scheduleNextAutoSync() {
  stopAutoSync();
  if (!state.user || document.hidden || !state.isOnline) return;
  _currentPollDelayMs        = getAdaptivePollDelayMs();
  state.activeSyncIntervalMs = getAutoSyncIntervalMs();
  autoSyncTimer = setTimeout(async () => {
    autoSyncTimer = null;
    if (!state.user || document.hidden || !state.isOnline) return;
    if (!state.isBusy) await runLightweightCheck();
    scheduleNextAutoSync();
  }, _currentPollDelayMs);
}

function startAutoSync() {
  state.lastAutoSyncAt = Date.now();
  scheduleNextAutoSync();
}

function stopAutoSync() {
  if (autoSyncTimer) {
    clearTimeout(autoSyncTimer);
    autoSyncTimer = null;
  }
}

function ensureAutoSyncIntervalUpToDate() {
  const targetMs = getAutoSyncIntervalMs();
  if (state.user && !document.hidden && state.isOnline && targetMs !== state.activeSyncIntervalMs) {
    scheduleNextAutoSync();
  }
}

async function runLightweightCheck() {
  if (!state.user || state.isBusy || state.isCheckingChanges || state.isSyncInFlight || document.hidden || !state.isOnline) return;
  state.isCheckingChanges = true;
  state.lastCheckAt       = Date.now();
  try {
    const res = await apiGet("checkChanges", {
      userName:  state.user.name,
      activeTab: state.activeTab || "inventory",
      lastToken: state.changeToken || ""
    });
    if (res && res.ok && res.changed) {
      await runSilentAutoSync();
    }
  } catch (e) {
  } finally {
    state.isCheckingChanges = false;
  }
}

async function runSilentAutoSync() {
  if (!state.user || state.isBusy || state.isSyncInFlight || !state.isOnline) return;
  state.isSyncInFlight = true;
  state.lastAutoSyncAt = Date.now();
  try {
    const res = await apiPost({
      action:             "autoSync",
      userName:           state.user.name,
      pin:                state.pin,
      clientCatalogToken: (state.inventory && state.inventory.length > 0) ? (state.catalogToken || "") : ""
    });
    if (!res.ok) {
      if (res.authError) handleLogout(false);
      return;
    }
    state.permissions = res.permissions || state.permissions;
    applySyncedPayload(res, false, null);
    applyUserPermissionsUI(false);
    ensureAutoSyncIntervalUpToDate();
    renderAllViews();
  } catch (e) {
  } finally {
    state.isSyncInFlight = false;
  }
}

async function syncAllData(silent, forceRefresh) {
  if (!state.user || state.isSyncInFlight) return;
  if (!state.isOnline) {
    if (!silent) showToast("لا يوجد اتصال بالإنترنت حالياً.", true);
    return;
  }
  state.isSyncInFlight = true;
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
    applySyncedPayload(res, false, null);
    applyUserPermissionsUI(false);
    ensureAutoSyncIntervalUpToDate();
    renderAllViews();
    if (!silent) showToast("تمت المزامنة الفورية وتحديث كافة البيانات وخامات التسعير والإشعارات بنجاح.");
  } catch (err) {
    if (!silent) showToast("تعذر الاتصال بالخادم أثناء المزامنة.", true);
  } finally {
    state.isSyncInFlight = false;
    if (!silent) stopSteppedLoader();
  }
}

async function loadOlderHistoryData() {
  if (!state.user || state.isBusy) return;
  startSteppedLoader("sync");
  try {
    const res = await apiPost({
      action:   "loadOlderHistory",
      userName: state.user.name,
      pin:      state.pin
    });
    if (!res.ok) {
      if (res.authError) { handleLogout(false); return; }
      showToast(res.error || "تعذر تحميل السجل الأقدم.", true);
      return;
    }
    if (Array.isArray(res.logs))      state.logs      = res.logs;
    if (Array.isArray(res.auditLogs)) state.auditLogs = res.auditLogs;
    state.hasMoreLogs  = Boolean(res.hasMoreLogs);
    state.hasMoreAudit = Boolean(res.hasMoreAudit);
    updateLoadOlderBtnUI();
    if (typeof populateArchiveFilterDropdowns === "function") populateArchiveFilterDropdowns();
    const auditModal = document.getElementById("centralAuditModal");
    if (auditModal && auditModal.style.display === "flex") {
      populateCentralAuditUsers();
      renderCentralAuditTable();
    }
    markAllTabsDirty();
    renderActiveTabOnly();
    showToast(`تم تحميل السجل الكامل بنجاح (${state.logs.length} حركة مخزنية / ${state.auditLogs.length} عملية تدقيق).`);
  } catch (err) {
    showToast("تعذر الاتصال بالخادم أثناء تحميل السجل الأقدم.", true);
  } finally {
    stopSteppedLoader();
  }
}

function updateLoadOlderBtnUI() {
  const show = Boolean(state.hasMoreLogs || state.hasMoreAudit);
  const btn1 = document.getElementById("btnLoadOlderLogs");
  const btn2 = document.getElementById("btnLoadOlderAuditModal");
  if (btn1) btn1.style.display = show ? "inline-flex" : "none";
  if (btn2) btn2.style.display = state.hasMoreAudit ? "inline-flex" : "none";
}

function applySyncedPayload(res, isInitialLoad, cachedCatFallback) {
  state.settings = Object.assign(state.settings, res.settings || {});
  state.entities = res.entities || [];

  const catalogUnchanged = Boolean(res.catalogUnchanged);
  if (catalogUnchanged) {
    if (isInitialLoad && cachedCatFallback) {
      state.inventory          = cachedCatFallback.inventory || [];
      state.priceCatalog       = cachedCatFallback.priceCatalog || [];
      state.pricingMaterials   = cachedCatFallback.pricingMaterials || { fabrics: [], fibers: [] };
      state.consumptionsByCode = cachedCatFallback.consumptionsByCode || {};
    }
  } else {
    state.inventory    = res.inventory || [];
    state.priceCatalog = res.priceCatalog || [];
    if (res.pricingMaterials)   state.pricingMaterials   = res.pricingMaterials;
    if (res.consumptionsByCode) state.consumptionsByCode = res.consumptionsByCode;
    else if (!state.consumptionsByCode) state.consumptionsByCode = {};
  }

  state.logs                = res.logs || [];
  state.hasMoreLogs         = Boolean(res.hasMoreLogs);
  state.invoices            = res.invoices || [];
  state.warehouseOrders     = res.warehouseOrders || [];
  state.billingRequests     = res.billingRequests || [];
  state.priceRequests       = res.priceRequests || [];
  state.consumptionRequests = res.consumptionRequests || [];
  state.auditLogs           = res.auditLogs || [];
  state.hasMoreAudit        = Boolean(res.hasMoreAudit);
  state.notifications       = res.notifications || [];
  if (res.changeToken)  state.changeToken  = String(res.changeToken);
  if (res.catalogToken) state.catalogToken = String(res.catalogToken);
  state.syncedAt       = res.syncedAt || "";
  state.lastAutoSyncAt = Date.now();

  if (!catalogUnchanged && state.user && state.catalogToken) {
    saveUserCatalogCache(state.user.name, {
      catalogToken:       state.catalogToken,
      inventory:          state.inventory,
      priceCatalog:       state.priceCatalog,
      pricingMaterials:   state.pricingMaterials,
      consumptionsByCode: state.consumptionsByCode
    });
  }

  if (!catalogUnchanged || isInitialLoad) {
    if (typeof invalidateConsumptionMatcherCache === "function") invalidateConsumptionMatcherCache();
    rebuildLocalIndexes();
    populatePricingMaterialsDatalists();
  }

  processIncomingNotifications(Boolean(isInitialLoad));
  refreshHeaderAndStaffDisplays();
  populateEntitiesDatalist();
  updateLoadOlderBtnUI();
  if (typeof populateArchiveFilterDropdowns === "function") populateArchiveFilterDropdowns();
  if (typeof updateInvoiceSerialPreview === "function")     updateInvoiceSerialPreview();
}

function applyFastSyncPatch(patch) {
  if (!patch) return false;

  let catalogTouched = false;
  if (patch.changeToken)  state.changeToken  = String(patch.changeToken);
  if (patch.catalogToken) state.catalogToken = String(patch.catalogToken);
  if (patch.settings) {
    state.settings = Object.assign(state.settings, patch.settings);
    ensureAutoSyncIntervalUpToDate();
  }
  if (patch.permissions) {
    state.permissions = patch.permissions;
  }

  if (patch.inventory !== undefined) {
    state.inventory = patch.inventory;
    catalogTouched  = true;
    rebuildLocalIndexes();
    if (typeof invalidateConsumptionMatcherCache === "function") invalidateConsumptionMatcherCache();
  } else if (Array.isArray(patch.qtyUpdates) && patch.qtyUpdates.length > 0) {
    catalogTouched = true;
    patch.qtyUpdates.forEach(u => {
      const rec = state.inventoryMap.get(u.code);
      if (rec) rec.qty = Number(u.qty) || 0;
    });
  }

  if (patch.entities            !== undefined) state.entities            = patch.entities;
  if (patch.logs                !== undefined) state.logs                = patch.logs;
  if (patch.hasMoreLogs         !== undefined) state.hasMoreLogs         = Boolean(patch.hasMoreLogs);
  if (patch.invoices            !== undefined) state.invoices            = patch.invoices;
  if (patch.warehouseOrders     !== undefined) state.warehouseOrders     = patch.warehouseOrders;
  if (patch.billingRequests     !== undefined) state.billingRequests     = patch.billingRequests;
  if (patch.priceRequests       !== undefined) state.priceRequests       = patch.priceRequests;
  if (patch.consumptionRequests !== undefined) state.consumptionRequests = patch.consumptionRequests;
  if (patch.consumptionsByCode  !== undefined) {
    state.consumptionsByCode = patch.consumptionsByCode || {};
    catalogTouched           = true;
  }
  if (patch.pricingMaterials    !== undefined) {
    state.pricingMaterials = patch.pricingMaterials;
    catalogTouched         = true;
    populatePricingMaterialsDatalists();
  }
  if (patch.auditLogs           !== undefined) state.auditLogs           = patch.auditLogs;
  if (patch.hasMoreAudit        !== undefined) state.hasMoreAudit        = Boolean(patch.hasMoreAudit);
  if (patch.notifications       !== undefined) {
    state.notifications = patch.notifications;
    processIncomingNotifications(false);
  }
  if (patch.syncedAt) state.syncedAt = patch.syncedAt;
  state.lastAutoSyncAt = Date.now();

  if (catalogTouched && state.user && state.catalogToken) {
    saveUserCatalogCache(state.user.name, {
      catalogToken:       state.catalogToken,
      inventory:          state.inventory,
      priceCatalog:       state.priceCatalog,
      pricingMaterials:   state.pricingMaterials,
      consumptionsByCode: state.consumptionsByCode
    });
  }

  const lastSyncEl = document.getElementById("lastSyncText");
  if (lastSyncEl && state.syncedAt) {
    lastSyncEl.textContent = `آخر مزامنة للبيانات: ${formatStamp12h(state.syncedAt)}`;
  }

  updateLoadOlderBtnUI();
  if (patch.entities !== undefined) populateEntitiesDatalist();
  if (patch.logs !== undefined && typeof populateArchiveFilterDropdowns === "function") {
    populateArchiveFilterDropdowns();
  }
  applyUserPermissionsUI(false);
  if (typeof updateInvoiceSerialPreview === "function") updateInvoiceSerialPreview();

  renderAllViews();
  return true;
}

function rebuildLocalIndexes() {
  state.inventoryMap = new Map();
  state.inventory.forEach(item => {
    item._searchHay = `${item.code || ""} ${item.oldCode || ""} ${item.desc || ""} ${item.productName || ""} ${item.size || ""} ${item.material || ""}`.toLowerCase();
    state.inventoryMap.set(item.code, item);
  });

  state.priceCatalogMap = new Map();
  const srcCatalog = (state.priceCatalog && state.priceCatalog.length > 0) ? state.priceCatalog : state.inventory;
  srcCatalog.forEach(item => {
    if (!item._searchHay) {
      item._searchHay = `${item.code || ""} ${item.oldCode || ""} ${item.desc || ""}`.toLowerCase();
    }
    state.priceCatalogMap.set(item.code, item);
  });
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

  ["outStaffDisplay", "inStaffDisplay", "invIssuerDisplay", "prqRequesterDisplay", "breqRequesterDisplay", "conRequesterDisplay", "conSendOfficerDisplay"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = state.user.name;
  });
}

function populateEntitiesDatalist() {
  const dl = document.getElementById("entitiesDatalist");
  if (!dl) return;

  const set = new Set();
  (state.entities || []).forEach(e => { if (e && e.trim()) set.add(e.trim()); });
  (state.logs || []).forEach(l => { if (l.entity && l.entity.trim()) set.add(l.entity.trim()); });
  (state.invoices || []).forEach(inv => { if (inv.customer && inv.customer.trim()) set.add(inv.customer.trim()); });
  (state.priceRequests || []).forEach(prq => { if (prq.customer && prq.customer.trim()) set.add(prq.customer.trim()); });
  (state.billingRequests || []).forEach(req => { if (req.entity && req.entity.trim()) set.add(req.entity.trim()); });

  const sorted = Array.from(set).sort((a, b) => a.localeCompare(b, "ar"));
  const sig    = `${sorted.length}|${sorted[0] || ""}|${sorted[sorted.length - 1] || ""}`;
  if (sig === _lastEntitiesSig) return;
  _lastEntitiesSig = sig;

  dl.innerHTML = sorted.map(name => `<option value="${escapeAttr(name)}"></option>`).join("");
}

function populatePricingMaterialsDatalists() {
  const fabDl = document.getElementById("fabricsDatalist");
  const fibDl = document.getElementById("fibersDatalist");
  const mats  = state.pricingMaterials || { fabrics: [], fibers: [] };
  const fabs  = mats.fabrics || [];
  const fibs  = Array.from(new Set((mats.fibers || []).map(x => typeof normalizeFiberLabelClient === "function" ? normalizeFiberLabelClient(x) : x).filter(Boolean)));
  const sig   = `${fabs.join("|")}::${fibs.join("|")}`;
  if (sig === _lastMaterialsSig) return;
  _lastMaterialsSig = sig;

  if (fabDl) fabDl.innerHTML = fabs.map(x => `<option value="${escapeAttr(x)}"></option>`).join("");
  if (fibDl) fibDl.innerHTML = fibs.map(x => `<option value="${escapeAttr(x)}"></option>`).join("");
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
    openFinIncomingTab:     "عرض الطلبات الواردة",
    openFinanceTab:         "عرض سجل الفوترة",
    openFinBillReqTab:      "متابعة طلب الفوترة",
    openPriceReqPricing:    "تسعير العرض الآن",
    openPriceReqView:       "عرض وتحميل الأسعار",
    openPermitView:         "معاينة الإذن",
    openConEntry:           "تعبئة الاستهلاك الآن",
    openConReport:          "معاينة تقرير الاستهلاك"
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

    case "openPermitView":
      switchTab("archive");
      if (typeof reprintPermitById === "function") reprintPermitById(n.targetId);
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
      switchTab("fin-incoming");
      if (typeof openFinanceDecisionModal === "function") openFinanceDecisionModal(n.targetId);
      break;

    case "openFinIncomingTab":
    case "openFinanceTab": {
      switchTab("fin-incoming");
      const noticesCard = document.getElementById("finBillingNoticesCard");
      if (noticesCard && noticesCard.style.display !== "none") {
        noticesCard.scrollIntoView({ behavior: "smooth" });
      }
      break;
    }

    case "openFinBillReqTab":
      switchTab("fin-billing-req");
      break;

    case "openPriceReqPricing":
      if (state.permissions.canSeeIncomingPriceRequests) switchTab("sales-prq-incoming");
      else switchTab("sales-prq");
      if (typeof openSalesPrqPricingModal === "function") openSalesPrqPricingModal(n.targetId);
      break;

    case "openPriceReqView":
      if (state.permissions.department === "SALES") switchTab("sales-prq");
      else switchTab("price-reqs");
      if (typeof openPriceReqPrintModalById === "function") openPriceReqPrintModalById(n.targetId);
      break;

    case "openConEntry":
      switchTab(state.permissions.department === "CONSUMPTION" ? "con-incoming" : "consumption");
      if (typeof openConEntryModal === "function") openConEntryModal(n.targetId);
      break;

    case "openConReport":
      switchTab(state.permissions.department === "CONSUMPTION" ? "con-reports" : "consumption");
      if (typeof openConReportPrintModalById === "function") openConReportPrintModalById(n.targetId);
      break;
  }
}

function registerActionMenu(menuKey, items) {
  actionMenuRegistry.set(menuKey, Array.isArray(items) ? items : []);
  return menuKey;
}

function sanitizeMenuItemsByPermissions(rawItems) {
  const allowDoc  = canExportExcelDocs();
  const allowBulk = canExportExcelBulk();
  const filtered  = [];

  (rawItems || []).forEach(it => {
    if (!it) return;
    if (it.divider) {
      if (filtered.length > 0 && !filtered[filtered.length - 1].divider) {
        filtered.push(it);
      }
      return;
    }
    const isExcelCls = typeof it.cls === "string" && it.cls.includes("item-excel");
    const reqExcel   = it.requiresExcel || (isExcelCls ? "doc" : "");
    if (reqExcel === "doc"  && !allowDoc)  return;
    if (reqExcel === "bulk" && !allowBulk) return;
    if (reqExcel === true   && !allowDoc)  return;
    filtered.push(it);
  });

  while (filtered.length > 0 && filtered[filtered.length - 1].divider) {
    filtered.pop();
  }
  return filtered;
}

function renderActionMenuCell(primaryBtnHtml, menuKey, menuItems) {
  const validItems = sanitizeMenuItemsByPermissions(menuItems);
  if (validItems.length === 0) {
    return `<div class="action-cell-group">${primaryBtnHtml || ""}</div>`;
  }
  registerActionMenu(menuKey, validItems);
  const safeKey = escapeAttr(menuKey);
  return `
    <div class="action-cell-group">
      ${primaryBtnHtml || ""}
      <button type="button" class="action-more-btn" onclick="openFloatingActionMenu(this, '${safeKey}', event)" title="المزيد من الإجراءات">⋮ المزيد</button>
    </div>
  `;
}

function openFloatingActionMenu(triggerEl, menuKey, event) {
  if (event) event.stopPropagation();
  const menu  = document.getElementById("floatingActionMenu");
  const items = actionMenuRegistry.get(menuKey);
  if (!menu || !items || items.length === 0) return;

  if (menu.style.display === "flex" && menu.dataset.activeKey === menuKey) {
    closeFloatingActionMenu();
    return;
  }

  menu.dataset.activeKey = menuKey;
  menu.innerHTML = items.map((it, idx) => {
    if (it.divider) return `<div class="floating-action-divider"></div>`;
    const cls = it.cls ? ` ${it.cls}` : "";
    return `
      <button type="button" class="floating-action-item${cls}" onclick="executeFloatingAction('${escapeAttr(menuKey)}', ${idx})">
        <span>${it.icon || "•"}</span>
        <span>${escapeHtml(it.label)}</span>
      </button>
    `;
  }).join("");

  menu.style.visibility = "hidden";
  menu.style.display    = "flex";

  const rect = triggerEl.getBoundingClientRect();
  const mw   = menu.offsetWidth  || 195;
  const mh   = menu.offsetHeight || 160;
  const vw   = window.innerWidth;
  const vh   = window.innerHeight;

  let left = rect.left;
  if (left + mw > vw - 10) left = Math.max(10, rect.right - mw);
  if (left < 10) left = 10;

  let top = rect.bottom + 5;
  if (top + mh > vh - 10) top = Math.max(10, rect.top - mh - 5);

  menu.style.left       = `${Math.round(left)}px`;
  menu.style.top        = `${Math.round(top)}px`;
  menu.style.visibility = "visible";
}

function executeFloatingAction(menuKey, idx) {
  const items = actionMenuRegistry.get(menuKey);
  closeFloatingActionMenu();
  if (!items || !items[idx]) return;
  const act = items[idx].onClick;
  if (typeof act === "function") {
    act();
  } else if (typeof act === "string" && act.trim()) {
    try { (new Function(act))(); } catch (e) {}
  }
}

function closeFloatingActionMenu() {
  const menu = document.getElementById("floatingActionMenu");
  if (!menu) return;
  menu.style.display     = "none";
  menu.dataset.activeKey = "";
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

function renderPrqRoutingBadges(prq) {
  const toSales   = (prq.sendToSales   || "نعم") === "نعم";
  const toFinance = (prq.sendToFinance || "نعم") === "نعم";
  const pills     = [];
  if (toSales)   pills.push(`<span class="route-mini-badge route-sales">مبيعات</span>`);
  if (toFinance) pills.push(`<span class="route-mini-badge route-fin">مالية</span>`);
  if (!toSales && !toFinance) pills.push(`<span class="route-mini-badge route-none">بدون إرسال</span>`);
  return `<div style="margin-top:4px; display:flex; gap:4px; flex-wrap:wrap; justify-content:center;">${pills.join("")}</div>`;
}

function renderCollectionBadge(inv) {
  if (!inv || inv.status === "ملغاة") return `<span style="color:var(--text-muted); font-size:11px;">-</span>`;
  const st   = inv.collectionStatus || "لم يُحصّل";
  const sym  = inv.currency === "USD" ? "$" : "EGP";
  const paid = Number(inv.collectedAmount) || 0;
  const rem  = Math.max(0, roundMoney((Number(inv.finalTotal) || 0) - paid));
  let cls    = "coll-none";
  if (st === "تم التحصيل بالكامل") cls = "coll-paid";
  else if (st === "تحصيل جزئي")    cls = "coll-partial";

  let html = `<span class="coll-badge ${cls}">${escapeHtml(st)}</span>`;
  if (st === "تحصيل جزئي") {
    html += `<div class="approver-sub">مُحصّل: <strong class="money-cell">${formatMoney(paid)} ${sym}</strong></div>`;
    html += `<div class="approver-sub" style="color:var(--danger);">متبقي: <strong class="money-cell">${formatMoney(rem)} ${sym}</strong></div>`;
  }
  if (inv.paymentMethod) {
    html += `<div class="approver-sub">${escapeHtml(inv.paymentMethod)}${inv.paymentDate ? ` (${escapeHtml(inv.paymentDate)})` : ""}</div>`;
  }
  return html;
}

function renderConsumptionStatusBadge(status, officerName, completedAt) {
  let cls = "qty-low";
  if (status === "تم تحديد الاستهلاك") cls = "qty-ok";
  else if (status === "جاري العمل")    cls = "qty-con-prog";

  let html = `<div class="approval-cell"><span class="qty-badge ${cls}" style="font-size:11.5px;">${escapeHtml(status || "بانتظار تحديد الاستهلاك")}</span>`;
  if (officerName) html += `<div class="approver-sub">بواسطة: <strong>${escapeHtml(officerName)}</strong></div>`;
  if (completedAt) html += `<div class="approver-sub">${escapeHtml(formatStamp12h(completedAt))}</div>`;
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

function shouldShowInventoryConsumptionCol() {
  const p = state.permissions || {};
  return p.department === "CONSUMPTION" || p.department === "DEV";
}

function updateDynamicColumnHeaders() {
  const p         = state.permissions || {};
  const thCost    = document.getElementById("thInvCostCol");
  const thFinInit = document.getElementById("thInvFinInitPriceCol");
  const thConCol  = document.getElementById("thInvConsumptionCol");
  if (thCost)    thCost.style.display    = p.canSeeCost ? "table-cell" : "none";
  if (thFinInit) thFinInit.style.display = shouldShowFinanceInitialPriceCol() ? "table-cell" : "none";
  if (thConCol)  thConCol.style.display  = shouldShowInventoryConsumptionCol() ? "table-cell" : "none";
}

function getDepartmentTabsOrder() {
  const p    = state.permissions || {};
  const dept = p.department || "";

  if (dept === "DEV") {
    return [
      { id: "inventory",          label: "📦 جرد المخزون" },
      { id: "out",                label: "📤 إذن تسليم" },
      { id: "wh-orders",          label: "🔔 طلبات التسليم الواردة" },
      { id: "in",                 label: "📥 إضافة / مرتجع" },
      { id: "archive",            label: "📋 أرشيف المخزن" },
      { id: "fin-incoming",       label: "💼 طلبات الفوترة الواردة" },
      { id: "finance",            label: "📑 سجل طلبات الفوترة" },
      { id: "fin-billing-req",    label: "📨 إرسال طلب فوترة" },
      { id: "price-reqs",         label: "🏷️ طلبات الأسعار" },
      { id: "sales-prq-incoming", label: "🏷️ طلبات الأسعار الواردة" },
      { id: "sales-prq",          label: "🏷️ سجل طلبات الأسعار" },
      { id: "invoicing",          label: "🧾 إصدار فاتورة" },
      { id: "sales-reqs",         label: "📨 طلبات الفوترة الواردة" },
      { id: "invoices",           label: "📑 سجل الفواتير" },
      { id: "consumption",        label: "🧵 طلبات الاستهلاك" },
      { id: "con-send",           label: "📤 إرسال إستهلاكات منتجات" },
      { id: "con-reports",        label: "📑 تقارير الاستهلاك" },
      { id: "analytics",          label: "📊 التحليلات والركود" }
    ];
  }

  if (dept === "WAREHOUSE") {
    return [
      { id: "inventory", label: "📦 جرد المخزون" },
      { id: "wh-orders", label: "🔔 طلبات التسليم الواردة" },
      { id: "out",       label: "📤 إذن تسليم" },
      { id: "in",        label: "📥 إضافة / مرتجع" },
      { id: "archive",   label: "📋 أرشيف المخزن" }
    ];
  }

  if (dept === "SALES") {
    const plan = [
      { id: "inventory",  label: "📦 جرد المخزون" },
      { id: "invoicing",  label: "🧾 إصدار فاتورة" },
      { id: "sales-reqs", label: "📨 طلبات إصدار الفوترة" },
      { id: "invoices",   label: "📑 سجل الفواتير المصدرة" }
    ];
    if (p.canSeeIncomingPriceRequests) {
      plan.push({ id: "sales-prq-incoming", label: "🏷️ طلبات الأسعار الواردة" });
    }
    if (p.canCreatePriceRequests) {
      plan.push({ id: "price-reqs", label: "🏷️ إرسال طلب أسعار" });
    }
    plan.push({ id: "sales-prq", label: "🏷️ سجل طلبات الأسعار" });
    return plan;
  }

  if (dept === "FINANCE") {
    return [
      { id: "inventory",       label: "📦 جرد المخزون" },
      { id: "fin-incoming",    label: "💼 طلبات الفوترة الواردة" },
      { id: "finance",         label: "📑 سجل طلبات الفوترة" },
      { id: "fin-billing-req", label: "📨 إرسال طلب فوترة" },
      { id: "price-reqs",      label: "🏷️ إرسال طلب أسعار" }
    ];
  }

  if (dept === "CONSUMPTION") {
    return [
      { id: "con-incoming", label: "🧵 طلبات الاستهلاك الواردة" },
      { id: "con-send",     label: "📤 إرسال إستهلاكات منتجات" },
      { id: "con-reports",  label: "📑 سجل تقارير الاستهلاك" },
      { id: "inventory",    label: "📦 أصناف المفروشات" }
    ];
  }

  return [{ id: "inventory", label: "📦 جرد المخزون" }];
}

function applyUserPermissionsUI(pickInitialTab) {
  const p          = state.permissions || {};
  const isAllScope = p.divisionScope === "ALL";
  const isConDept  = p.department === "CONSUMPTION";
  const navTabsEl  = document.getElementById("mainNavTabs");
  const plan       = getDepartmentTabsOrder();
  const allowedIds = new Set(plan.map(t => t.id));

  applyExcelPermissionsToBody();

  if (navTabsEl) {
    navTabsEl.querySelectorAll(".nav-tab").forEach(btn => {
      btn.style.display = "none";
    });
    plan.forEach(item => {
      const btn = navTabsEl.querySelector(`.nav-tab[data-tab="${item.id}"]`);
      if (btn) {
        const lbl = btn.querySelector(".tab-label-text");
        if (lbl) lbl.textContent = item.label;
        btn.style.display = "flex";
        navTabsEl.appendChild(btn);
      }
    });
    navTabsEl.style.display = (plan.length <= 1) ? "none" : "flex";
  }

  updateDynamicColumnHeaders();

  const invTitleEl  = document.getElementById("invCardTitle");
  const btnLowEx    = document.getElementById("btnExportLowStockExcel");
  const btnInvEx    = document.getElementById("btnExportInventoryExcel");
  if (invTitleEl) invTitleEl.textContent = isConDept ? "📦 أصناف واستهلاكات المفروشات (Nefertity)" : "📦 جرد ومتابعة أرصدة المخزون المتاح";
  if (btnLowEx)   btnLowEx.style.display = isConDept ? "none" : "";
  if (btnInvEx)   btnInvEx.textContent   = isConDept ? "📊 تصدير الأصناف والاستهلاكات Excel" : "📊 تصدير الجرد Excel";

  const btnHealth     = document.getElementById("btnOpenSystemHealth");
  const btnAudit      = document.getElementById("btnOpenCentralAudit");
  const btnAdmin      = document.getElementById("btnOpenAdminSettings");
  const btnBulkUnpTop = document.getElementById("btnOpenBulkUnpricedConTop");
  if (btnHealth)     btnHealth.style.display     = p.canMonitorSystem ? "inline-flex" : "none";
  if (btnAudit)      btnAudit.style.display      = (p.canManageAdminSettings || p.canMonitorSystem) ? "inline-flex" : "none";
  if (btnAdmin)      btnAdmin.style.display      = (p.canManageAdminSettings || p.canManageFinanceSettings) ? "inline-flex" : "none";
  if (btnBulkUnpTop) btnBulkUnpTop.style.display = p.canCreateConsumptionRequests ? "inline-flex" : "none";

  ["btnOpenStockAdjTop", "btnOpenStockAdjArch"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = p.canStockAdjust ? "inline-flex" : "none";
  });

  ["invDivFilterWrap", "whOrdersDivWrap", "salesPrqDivWrap", "salesPrqIncDivWrap", "invListDivWrap", "finIncDivWrap", "finDivWrap", "prqListDivWrap"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = isAllScope ? "block" : "none";
  });

  ["byQty", "low", "zero", "unpriced"].forEach(fKey => {
    const pill = document.querySelector(`#tab-inventory .pill-btn[data-filter="${fKey}"]`);
    if (pill) pill.style.display = isConDept ? "none" : "inline-block";
  });

  const showConFilters = shouldShowInventoryConsumptionCol();
  ["hasCon", "noCon"].forEach(fKey => {
    const pill = document.querySelector(`#tab-inventory .pill-btn[data-filter="${fKey}"]`);
    if (pill) pill.style.display = showConFilters ? "inline-block" : "none";
  });

  if (pickInitialTab && isConDept) {
    state.invFilter = "all";
  } else if (pickInitialTab && !isConDept) {
    state.invFilter = "inStock";
  } else if (!showConFilters && (state.invFilter === "hasCon" || state.invFilter === "noCon")) {
    state.invFilter = "inStock";
  }
  document.querySelectorAll("#tab-inventory .pill-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.filter === state.invFilter);
  });

  const prqAdminWrap = document.getElementById("prqAdminControlsWrap");
  if (prqAdminWrap) prqAdminWrap.style.display = p.canCreateDirectQuote ? "block" : "none";
  const prqListCard = document.getElementById("prqListCard");
  if (prqListCard) prqListCard.style.display = (p.department === "SALES") ? "none" : "block";

  const showCostInInv = Boolean(p.canSeeCost);
  ["invRatioGroup", "invSelCostWrap", "invTotalCostCard"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = showCostInInv ? "" : "none";
  });
  ["thInvCartCost", "thInvCartRatio"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = showCostInInv ? "table-cell" : "none";
  });

  if (pickInitialTab !== false || !allowedIds.has(state.activeTab)) {
    let defaultTab = "inventory";
    if (p.department === "WAREHOUSE") {
      const hasPendingWh = (state.warehouseOrders || []).some(
        o => (o.warehouseStatus === "بانتظار التسليم من المخازن" || o.warehouseStatus === "بانتظار الصرف من المخازن") && o.status !== "ملغاة"
      );
      defaultTab = hasPendingWh ? "wh-orders" : "inventory";
    } else if (p.department === "FINANCE") {
      const hasPendingFin = (state.invoices || []).some(
        inv => inv.sendToFinance === "نعم" && inv.financeStatus === "بانتظار تسجيل الفاتورة" && inv.status !== "ملغاة"
      );
      defaultTab = hasPendingFin ? "fin-incoming" : "inventory";
    } else if (p.department === "CONSUMPTION") {
      const hasPendingCon = (state.consumptionRequests || []).some(
        c => c.status === "بانتظار تحديد الاستهلاك" || c.status === "جاري العمل"
      );
      defaultTab = hasPendingCon ? "con-incoming" : "con-reports";
    } else if (!allowedIds.has(defaultTab) && plan.length > 0) {
      defaultTab = plan[0].id;
    }
    switchTab(defaultTab);
  }
}

function markAllTabsDirty() {
  Object.keys(TAB_LABELS_AR_MAP).forEach(k => state.dirtyTabs.add(k));
}

function renderTabByName(tabName) {
  state.dirtyTabs.delete(tabName);
  if (tabName === "inventory"          && typeof renderInventory === "function")            renderInventory();
  if (tabName === "wh-orders"          && typeof renderWarehouseOrders === "function")      renderWarehouseOrders();
  if (tabName === "sales-reqs"         && typeof renderSalesBillingRequests === "function") renderSalesBillingRequests();
  if (tabName === "sales-prq-incoming" && typeof renderSalesPrqIncoming === "function")     renderSalesPrqIncoming();
  if (tabName === "sales-prq"          && typeof renderSalesPriceRequests === "function")   renderSalesPriceRequests();
  if (tabName === "invoicing"          && typeof renderInvoiceCart === "function")          renderInvoiceCart();
  if (tabName === "invoices"           && typeof renderInvoicesList === "function")         renderInvoicesList();
  if (tabName === "fin-incoming"       && typeof renderFinanceIncoming === "function")      renderFinanceIncoming();
  if (tabName === "finance"            && typeof renderFinancePortal === "function")        renderFinancePortal();
  if (tabName === "fin-billing-req") {
    if (typeof renderBreqCart === "function")              renderBreqCart();
    if (typeof renderFinBillingRequestsList === "function") renderFinBillingRequestsList();
  }
  if (tabName === "price-reqs") {
    if (typeof renderPrqCart === "function")           renderPrqCart();
    if (typeof renderPriceRequestsList === "function") renderPriceRequestsList();
  }
  if (tabName === "consumption") {
    if (typeof renderConCart === "function")      renderConCart();
    if (typeof renderConAdminList === "function") renderConAdminList();
  }
  if (tabName === "con-incoming" && typeof renderConIncoming === "function") renderConIncoming();
  if (tabName === "con-send"     && typeof renderConSendView === "function") renderConSendView();
  if (tabName === "con-reports"  && typeof renderConReports === "function")  renderConReports();
  if (tabName === "out"          && typeof renderCart === "function")        renderCart("OUT");
  if (tabName === "in"           && typeof renderCart === "function")        renderCart("IN");
  if (tabName === "archive"      && typeof renderArchive === "function")     renderArchive();
  if (tabName === "analytics") {
    if (typeof renderAnalytics === "function")      renderAnalytics();
    if (typeof renderStagnantReport === "function") renderStagnantReport();
  }
}

function renderActiveTabOnly() {
  renderTabByName(state.activeTab || "inventory");
}

function switchTab(tabName) {
  closeFloatingActionMenu();
  const navTabsEl = document.getElementById("mainNavTabs");
  if (navTabsEl) {
    const targetBtn = navTabsEl.querySelector(`.nav-tab[data-tab="${tabName}"]`);
    if (targetBtn && targetBtn.style.display === "none") return;
  }

  state.activeTab = tabName;
  document.querySelectorAll(".nav-tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach(panel => {
    panel.style.display = (panel.id === `tab-${tabName}`) ? "block" : "none";
  });

  renderTabByName(tabName);
}

function handleKpiClick(target) {
  const p = state.permissions || {};
  switch (target) {
    case "inStock":
      switchTab("inventory");
      if (typeof setInvFilter === "function") setInvFilter("inStock");
      break;
    case "lowStock":
      switchTab("inventory");
      if (typeof setInvFilter === "function") setInvFilter("low");
      break;
    case "noCon":
      switchTab("inventory");
      if (typeof setInvFilter === "function") setInvFilter("noCon");
      break;
    case "invAll":
      switchTab("inventory");
      if (typeof setInvFilter === "function") setInvFilter("all");
      break;
    case "whPending":
      switchTab("wh-orders");
      break;
    case "salesReqPending":
      switchTab("sales-reqs");
      break;
    case "prqPending":
      switchTab(p.canSeeIncomingPriceRequests ? "sales-prq-incoming" : "sales-prq");
      break;
    case "archive":
      switchTab("archive");
      break;
    case "invoices":
      switchTab("invoices");
      break;
    case "finPending":
      switchTab("fin-incoming");
      break;
    case "finSales":
      switchTab("finance");
      if (typeof setFinanceQuickFilter === "function") setFinanceQuickFilter("all");
      break;
    case "finUncollected":
      switchTab("finance");
      if (typeof setFinanceQuickFilter === "function") setFinanceQuickFilter("uncollected");
      break;
    case "conPending":
      switchTab(p.department === "CONSUMPTION" ? "con-incoming" : "consumption");
      break;
    case "conReports":
      switchTab("con-reports");
      break;
  }
}

function renderAllViews() {
  renderNotifications();
  renderKPIs();
  updatePendingBadges();
  markAllTabsDirty();
  renderActiveTabOnly();
}

function updatePendingBadges() {
  const p = state.permissions || {};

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

  const curName = state.user ? state.user.name : "";
  const pendingSalesPrq = (state.priceRequests || []).filter(r => {
    if (r.status !== "بانتظار التسعير") return false;
    if (p.department === "SALES" && r.requester === curName) return false;
    return true;
  }).length;
  const salesPrqBadge = document.getElementById("badgePendingSalesPrq");
  if (salesPrqBadge) {
    salesPrqBadge.textContent = pendingSalesPrq;
    salesPrqBadge.classList.toggle("alert-pill", pendingSalesPrq > 0);
  }

  const salesPrqLogBadge = document.getElementById("badgeSalesPrqLog");
  if (salesPrqLogBadge) salesPrqLogBadge.textContent = (state.priceRequests || []).length;

  const allFinInvoices = (state.invoices || []).filter(inv => inv.sendToFinance === "نعم");
  const pendingFin     = allFinInvoices.filter(
    inv => inv.financeStatus === "بانتظار تسجيل الفاتورة" && inv.status !== "ملغاة"
  ).length;
  const finBadge = document.getElementById("badgePendingFin");
  if (finBadge) {
    finBadge.textContent = pendingFin;
    finBadge.classList.toggle("alert-pill", pendingFin > 0);
  }
  const finLogBadge = document.getElementById("badgeFinLog");
  if (finLogBadge) finLogBadge.textContent = allFinInvoices.length;

  const pendingCon = (state.consumptionRequests || []).filter(
    c => c.status === "بانتظار تحديد الاستهلاك" || c.status === "جاري العمل"
  ).length;
  const conPendBadge = document.getElementById("badgePendingCon");
  if (conPendBadge) {
    conPendBadge.textContent = pendingCon;
    conPendBadge.classList.toggle("alert-pill", pendingCon > 0);
  }
  const conRepBadge = document.getElementById("badgeConReports");
  if (conRepBadge) {
    conRepBadge.textContent = (state.consumptionRequests || []).filter(c => c.status === "تم تحديد الاستهلاك").length;
  }

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt("badgeCartOut",     (state.carts.OUT.items || []).length);
  setTxt("badgeCartIn",      (state.carts.IN.items || []).length);
  setTxt("badgeCartInv",     (state.invoiceCart.items || []).length);
  setTxt("badgeCartPrq",     (state.prqCart.items || []).length);
  setTxt("badgeCartBreq",    (state.breqCart.items || []).length);
  setTxt("badgeCartCon",     (state.conCart.items || []).length);
  setTxt("badgeCartConSend", (state.conSendCart.items || []).length);
}

function computeNefertityConsumptionStats() {
  const nefItems = (state.inventory || []).filter(it => it.division === "Nefertity");
  const cMap     = state.consumptionsByCode || {};
  let hasCon     = 0;
  for (let i = 0; i < nefItems.length; i++) {
    const rec = cMap[nefItems[i].code];
    if (rec && ((Array.isArray(rec.fabrics) && rec.fabrics.length > 0) || (Array.isArray(rec.fibers) && rec.fibers.length > 0))) {
      hasCon++;
    }
  }
  const total = nefItems.length;
  const noCon = Math.max(0, total - hasCon);
  const pct   = total > 0 ? Math.round((hasCon / total) * 100) : 0;
  return { total, hasCon, noCon, pct };
}

function renderKPIs() {
  const p         = state.permissions;
  const container = document.getElementById("kpiGridContainer");
  if (!container) return;

  const todayStr    = getServerTodayStr();
  const monthPrefix = todayStr.slice(0, 7);
  const cards       = [];

  if (p.department === "CONSUMPTION") {
    const conAll  = state.consumptionRequests || [];
    const pendCon = conAll.filter(c => c.status === "بانتظار تحديد الاستهلاك").length;
    const progCon = conAll.filter(c => c.status === "جاري العمل").length;
    const doneCon = conAll.filter(c => c.status === "تم تحديد الاستهلاك").length;
    const mats    = state.pricingMaterials || { fabrics: [], fibers: [] };
    const cStats  = computeNefertityConsumptionStats();

    cards.push(`
      <div class="kpi-card rose kpi-clickable" onclick="handleKpiClick('conPending')">
        <div class="kpi-label">طلبات بانتظار الاستهلاك</div>
        <div class="kpi-value">${pendCon}</div>
        <div class="kpi-sub">جاري العمل عليها حالياً: <strong>${progCon}</strong></div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card amber kpi-clickable" onclick="handleKpiClick('noCon')">
        <div class="kpi-label">أصناف بدون استهلاك مسجّل</div>
        <div class="kpi-value">${cStats.noCon.toLocaleString("en-US")}</div>
        <div class="kpi-sub">نسبة الإنجاز الكلية: <strong>${cStats.pct}%</strong> (${cStats.hasCon.toLocaleString("en-US")} من ${cStats.total.toLocaleString("en-US")})</div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card green kpi-clickable" onclick="handleKpiClick('conReports')">
        <div class="kpi-label">تقارير استهلاك معتمدة</div>
        <div class="kpi-value">${doneCon}</div>
        <div class="kpi-sub">جاهزة للعرض والطباعة والتصدير</div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card kpi-clickable" onclick="handleKpiClick('invAll')">
        <div class="kpi-label">أصناف المفروشات (Nefertity)</div>
        <div class="kpi-value">${cStats.total.toLocaleString("en-US")}</div>
        <div class="kpi-sub">الخامات النشطة: <strong>${(mats.fabrics || []).length}</strong> • الفايبر: <strong>${(mats.fibers || []).length}</strong></div>
      </div>
    `);
    container.innerHTML = cards.join("");
    return;
  }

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
  let uncolEgp         = 0;
  let uncolUsd         = 0;
  let uncolCount       = 0;

  relevantInvoices.forEach(inv => {
    const lc = getInvoiceLifecycle(inv);
    if (lc.key === "canceled") return;

    if (lc.key === "completed")   completedCount++;
    if (lc.key === "in_progress") inProgressCount++;
    if (lc.key === "rejected")    rejectedCount++;

    if (inv.sendToFinance === "نعم") {
      if (inv.financeStatus === "بانتظار تسجيل الفاتورة") pendingFinCount++;
      if (inv.financeStatus === "تم تسجيل الفاتورة")      recordedFinCount++;
      const colSt = inv.collectionStatus || "لم يُحصّل";
      if (colSt !== "تم التحصيل بالكامل") {
        const rem = Math.max(0, roundMoney((Number(inv.finalTotal) || 0) - (Number(inv.collectedAmount) || 0)));
        if (rem > 0) {
          uncolCount++;
          if (inv.currency === "USD") uncolUsd += rem;
          else uncolEgp += rem;
        }
      }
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
      <div class="kpi-card purple kpi-clickable" onclick="handleKpiClick('finSales')">
        <div class="kpi-label">مبيعات الشهر (جنيه مصري)</div>
        <div class="kpi-value" style="font-size:21px; direction:ltr; text-align:right;">${formatMoney(roundMoney(monthEgp))} EGP</div>
        <div class="kpi-sub">عدد فواتير الجنيه هذا الشهر: <strong>${monthEgpCount}</strong></div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card teal kpi-clickable" onclick="handleKpiClick('finSales')">
        <div class="kpi-label">مبيعات الشهر (دولار أمريكي)</div>
        <div class="kpi-value" style="font-size:21px; direction:ltr; text-align:right;">$${formatMoney(roundMoney(monthUsd))}</div>
        <div class="kpi-sub">عدد فواتير الدولار هذا الشهر: <strong>${monthUsdCount}</strong></div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card amber kpi-clickable" onclick="handleKpiClick('finPending')">
        <div class="kpi-label">فواتير بانتظار التسجيل</div>
        <div class="kpi-value">${pendingFinCount}</div>
        <div class="kpi-sub">تم تسجيلها: <strong>${recordedFinCount}</strong>${rejectedCount > 0 ? ` • مرفوضة: <strong style="color:var(--danger);">${rejectedCount}</strong>` : ""}</div>
      </div>
    `);
    const uncolText = uncolUsd > 0 && uncolEgp > 0
      ? `${formatMoney(roundMoney(uncolEgp))} EGP | $${formatMoney(roundMoney(uncolUsd))}`
      : (uncolUsd > 0 ? `$${formatMoney(roundMoney(uncolUsd))}` : `${formatMoney(roundMoney(uncolEgp))} EGP`);
    cards.push(`
      <div class="kpi-card red kpi-clickable" onclick="handleKpiClick('finUncollected')">
        <div class="kpi-label">إجمالي غير المُحصّل (حسابات العملاء)</div>
        <div class="kpi-value" style="font-size:17px; direction:ltr; text-align:right;">${uncolText}</div>
        <div class="kpi-sub">فواتير بانتظار السداد أو جزئية: <strong>${uncolCount}</strong></div>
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
      <div class="kpi-card green kpi-clickable" onclick="handleKpiClick('inStock')">
        <div class="kpi-label">الأصناف المتوفرة بالمخزون</div>
        <div class="kpi-value">${inStockCount.toLocaleString("en-US")}</div>
        <div class="kpi-sub">إجمالي القطع: <strong>${roundQty(totalPieces).toLocaleString("en-US")}</strong></div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card amber kpi-clickable" onclick="handleKpiClick('lowStock')">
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
      <div class="kpi-card red kpi-clickable" onclick="handleKpiClick('whPending')">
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
      <div class="kpi-card amber kpi-clickable" onclick="handleKpiClick('salesReqPending')">
        <div class="kpi-label">طلبات الفوترة الواردة</div>
        <div class="kpi-value">${pendingReq}</div>
        <div class="kpi-sub">واردة من المخازن والإدارة المالية</div>
      </div>
    `);
  }

  if (p.canPriceRequests) {
    const pendingPrq = (state.priceRequests || []).filter(r => r.status === "بانتظار التسعير").length;
    cards.push(`
      <div class="kpi-card teal kpi-clickable" onclick="handleKpiClick('prqPending')">
        <div class="kpi-label">عروض أسعار بانتظار التسعير</div>
        <div class="kpi-value">${pendingPrq}</div>
        <div class="kpi-sub">طلبات واردة بانتظار اعتماد التسعير</div>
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
      <div class="kpi-card kpi-clickable" onclick="handleKpiClick('archive')">
        <div class="kpi-label">حركات المخزن (اليوم / الشهر)</div>
        <div class="kpi-value">${todayDelSet.size + todayInSet.size}</div>
        <div class="kpi-sub">تسليم <strong>${todayDelSet.size}</strong> | إضافة <strong>${todayInSet.size}</strong> • الشهر: <strong>${monthSet.size}</strong></div>
      </div>
    `);
  }

  if (p.canViewAllInvoices) {
    cards.push(`
      <div class="kpi-card purple kpi-clickable" onclick="handleKpiClick('invoices')">
        <div class="kpi-label">مبيعات الشهر (جنيه مصري)</div>
        <div class="kpi-value" style="font-size:20px; direction:ltr; text-align:right;">${formatMoney(roundMoney(monthEgp))} EGP</div>
        <div class="kpi-sub">عدد فواتير الجنيه: <strong>${monthEgpCount}</strong></div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card teal kpi-clickable" onclick="handleKpiClick('invoices')">
        <div class="kpi-label">مبيعات الشهر (دولار أمريكي)</div>
        <div class="kpi-value" style="font-size:20px; direction:ltr; text-align:right;">$${formatMoney(roundMoney(monthUsd))}</div>
        <div class="kpi-sub">عدد فواتير الدولار: <strong>${monthUsdCount}</strong></div>
      </div>
    `);
    cards.push(`
      <div class="kpi-card green kpi-clickable" onclick="handleKpiClick('invoices')">
        <div class="kpi-label">دورة الفواتير (قيد التنفيذ / مكتملة)</div>
        <div class="kpi-value">${inProgressCount} <span style="font-size:14px; font-weight:700; color:var(--text-muted);">قيد التنفيذ</span></div>
        <div class="kpi-sub">مكتملة الدورة: <strong>${completedCount}</strong>${rejectedCount > 0 ? ` • تحتاج مراجعة: <strong style="color:var(--danger);">${rejectedCount}</strong>` : ""}</div>
      </div>
    `);

    if (p.department === "DEV") {
      const pendingCon = (state.consumptionRequests || []).filter(c => c.status !== "تم تحديد الاستهلاك").length;
      const cStats     = computeNefertityConsumptionStats();
      cards.push(`
        <div class="kpi-card rose kpi-clickable" onclick="handleKpiClick('noCon')">
          <div class="kpi-label">استهلاكات المفروشات (بدون استهلاك)</div>
          <div class="kpi-value">${cStats.noCon.toLocaleString("en-US")}</div>
          <div class="kpi-sub">إنجاز: <strong>${cStats.pct}%</strong> • طلبات معلّقة: <strong>${pendingCon}</strong></div>
        </div>
      `);
    }
  }

  container.innerHTML = cards.join("");
}

function openChangePinModal() {
  hideAlert("changePinAlert");
  ["oldPinInput", "newPinInput", "confirmPinInput"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  const modal = document.getElementById("changePinModal");
  if (modal) modal.style.display = "flex";
  document.getElementById("oldPinInput")?.focus();
}

async function submitChangePin(e) {
  if (e) e.preventDefault();
  if (state.isBusy) return;
  hideAlert("changePinAlert");

  const oldPin     = (document.getElementById("oldPinInput")?.value || "").trim();
  const newPin     = (document.getElementById("newPinInput")?.value || "").trim();
  const confirmPin = (document.getElementById("confirmPinInput")?.value || "").trim();

  if (!oldPin || oldPin !== state.pin) {
    showAlert("changePinAlert", "رمز الدخول الحالي غير صحيح.");
    return;
  }
  if (!newPin || newPin.length < 4 || newPin.length > 20 || /\s/.test(newPin)) {
    showAlert("changePinAlert", "يجب أن يتكون رمز الدخول الجديد من 4 إلى 20 رمزاً بدون مسافات.");
    return;
  }
  if (newPin !== confirmPin) {
    showAlert("changePinAlert", "تأكيد رمز الدخول الجديد غير مطابق.");
    return;
  }
  if (newPin === oldPin) {
    showAlert("changePinAlert", "رمز الدخول الجديد مطابق للرمز الحالي؛ يرجى اختيار رمز مختلف.");
    return;
  }

  startSteppedLoader("pin");
  try {
    const res = await apiPost({
      action:   "changePin",
      userName: state.user.name,
      pin:      oldPin,
      newPin:   newPin
    });
    if (!res.ok) {
      if (res.authError) { closeModal("changePinModal"); handleLogout(false); return; }
      showAlert("changePinAlert", res.error || "تعذر تغيير رمز الدخول.");
      return;
    }
    state.pin = newPin;
    closeModal("changePinModal");
    showToast(res.message || "تم تغيير رمز الدخول الشخصي بنجاح.");
  } catch (err) {
    showAlert("changePinAlert", "تعذر الاتصال بالخادم أثناء تغيير رمز الدخول.");
  } finally {
    stopSteppedLoader();
  }
}

async function openSystemHealthModal() {
  if (!state.permissions.canMonitorSystem) return;
  hideAlert("healthAlert");
  const modal = document.getElementById("systemHealthModal");
  if (modal) modal.style.display = "flex";
  await refreshSystemHealth();
}

async function refreshSystemHealth() {
  hideAlert("healthAlert");
  const tbody = document.getElementById("healthUsersBody");
  if (tbody) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:18px; color:var(--text-muted); font-weight:700;">جاري جلب حالة المتصلين ومؤشرات كوتة جوجل...</td></tr>`;
  }

  try {
    const res = await apiPost({
      action:   "getSystemHealth",
      userName: state.user.name,
      pin:      state.pin
    });
    if (!res.ok) {
      if (res.authError) { closeModal("systemHealthModal"); handleLogout(false); return; }
      showAlert("healthAlert", res.error || "تعذر تحميل بيانات المتصلين والكوتة.");
      return;
    }

    const q       = res.quota || {};
    const kpiGrid = document.getElementById("healthKpiGrid");
    if (kpiGrid) {
      kpiGrid.innerHTML = `
        <div class="health-kpi-box green">
          <div class="health-kpi-label">المتصلون الآن</div>
          <div class="health-kpi-val">${res.onlineCount || 0} / ${res.totalUsers || 0}</div>
        </div>
        <div class="health-kpi-box teal">
          <div class="health-kpi-label">المتبقي التقديري من الكوتة</div>
          <div class="health-kpi-val">${Number(q.remainingMinutes || 0).toFixed(1)} دقيقة</div>
        </div>
        <div class="health-kpi-box amber">
          <div class="health-kpi-label">نسبة التوفير عبر Cache</div>
          <div class="health-kpi-val">${Number(q.cacheSavingsPercent || 0).toFixed(1)}%</div>
        </div>
        <div class="health-kpi-box">
          <div class="health-kpi-label">التزامن الحالي / الأقصى</div>
          <div class="health-kpi-val">${q.concurrentNowEst || 0} / ${q.concurrentMax || 30}</div>
        </div>
      `;
    }

    const pct  = Math.min(100, Number(q.usedPercent) || 0);
    const fill = document.getElementById("quotaBarFill");
    if (fill) {
      fill.style.width = `${pct}%`;
      fill.className   = "quota-bar-fill " + (pct >= 80 ? "fill-danger" : (pct >= 55 ? "fill-warn" : "fill-ok"));
    }

    const sumTxt = document.getElementById("quotaSummaryText");
    if (sumTxt) {
      sumTxt.textContent = `المستهلك اليوم: ${Number(q.usedMinutes || 0).toFixed(2)} من ${q.limitMinutes || 90} دقيقة (${pct}%)`;
    }

    const statsRow = document.getElementById("quotaStatsRow");
    if (statsRow) {
      statsRow.innerHTML = `
        <span class="quota-stat-chip">📄 طلبات فتحت الشيتات: ${q.heavyCalls || 0} (${Number(q.heavyMinutes || 0).toFixed(2)} د)</span>
        <span class="quota-stat-chip">⚡ فحوصات خفيفة بالـ Cache: ${q.cacheChecks || 0}</span>
        <span class="quota-stat-chip">⏱️ الفحص التلقائي: كل ${q.autoSyncIntervalSec || 15} ثانية</span>
        <span class="quota-stat-chip">🕒 توقيت الخادم: ${escapeHtml(formatDateTime12h(res.serverDate || "", res.serverTime || ""))}</span>
      `;
    }

    if (tbody) {
      const list = res.users || [];
      if (list.length === 0) {
        tbody.innerHTML = renderEmptyTableRow(5, "👥", "لا يوجد مستخدمون نشطون", "");
      } else {
        tbody.innerHTML = list.map(u => {
          const tabLabel = TAB_LABELS_AR_MAP[u.activeTab] || u.activeTab || "-";
          const lastSeen = (u.lastSeenDate && u.lastSeenDate !== "-")
            ? formatDateTime12h(u.lastSeenDate, u.lastSeenTime)
            : "لم يسجل نشاط بعد";
          return `
            <tr>
              <td><strong>${escapeHtml(u.name)}</strong></td>
              <td>${escapeHtml(u.title)}</td>
              <td style="text-align:center;">
                <span class="presence-badge ${u.isOnline ? "online" : "offline"}">
                  <span class="presence-dot"></span>${u.isOnline ? "متصل الآن" : "غير متصل"}
                </span>
              </td>
              <td style="text-align:center; font-weight:700; color:var(--primary-blue);">${u.isOnline ? escapeHtml(tabLabel) : "-"}</td>
              <td style="text-align:center; white-space:nowrap; font-size:12px;">${escapeHtml(lastSeen)}</td>
            </tr>
          `;
        }).join("");
      }
    }
  } catch (err) {
    showAlert("healthAlert", "تعذر الاتصال بالخادم أثناء تحديث بيانات المتصلين والكوتة.");
  }
}

function openCentralAuditModal() {
  if (!state.permissions.canManageAdminSettings && !state.permissions.canMonitorSystem) return;
  populateCentralAuditUsers();
  updateLoadOlderBtnUI();
  renderCentralAuditTable();
  const modal = document.getElementById("centralAuditModal");
  if (modal) modal.style.display = "flex";
}

function populateCentralAuditUsers() {
  const sel = document.getElementById("centralAuditUser");
  if (!sel) return;
  const prev  = sel.value;
  const users = Array.from(new Set((state.auditLogs || []).map(a => a.userName).filter(Boolean))).sort((a, b) => a.localeCompare(b, "ar"));
  sel.innerHTML = `<option value="">جميع المستخدمين</option>` + users.map(u => `<option value="${escapeAttr(u)}">${escapeHtml(u)}</option>`).join("");
  if (prev && users.includes(prev)) sel.value = prev;
}

function onCentralAuditFilterChange() {
  debounceUi("centralAudit", renderCentralAuditTable, 160);
}

function getFilteredCentralAuditLogs() {
  const q        = (document.getElementById("centralAuditSearch")?.value || "").trim().toLowerCase();
  const userF    = document.getElementById("centralAuditUser")?.value || "";
  const divF     = document.getElementById("centralAuditDiv")?.value || "";
  const dateFrom = document.getElementById("centralAuditDateFrom")?.value || "";
  const dateTo   = document.getElementById("centralAuditDateTo")?.value || "";
  const tokens   = q ? q.split(/\s+/).filter(Boolean) : [];

  return (state.auditLogs || []).filter(ev => {
    if (userF && ev.userName !== userF) return false;
    if (divF  && (ev.division || "") !== divF) return false;
    const evDate = (ev.timestamp || "").slice(0, 10);
    if (dateFrom && evDate && evDate < dateFrom) return false;
    if (dateTo   && evDate && evDate > dateTo)   return false;
    if (tokens.length > 0) {
      const hay = `${ev.docId || ""} ${ev.refId || ""} ${ev.action || ""} ${ev.status || ""} ${ev.userName || ""} ${ev.userRole || ""} ${ev.notes || ""}`.toLowerCase();
      if (!tokens.every(t => hay.includes(t))) return false;
    }
    return true;
  });
}

function renderCentralAuditTable() {
  const tbody = document.getElementById("centralAuditBody");
  const sumEl = document.getElementById("centralAuditSummary");
  if (!tbody) return;

  const list = getFilteredCentralAuditLogs();
  if (sumEl) sumEl.textContent = `إجمالي العمليات المطابقة: ${list.length.toLocaleString("en-US")} (من أصل ${(state.auditLogs || []).length.toLocaleString("en-US")} عملية محمّلة)`;

  if (list.length === 0) {
    tbody.innerHTML = renderEmptyTableRow(7, "🛡️", "لا توجد عمليات مطابقة لمعايير البحث", "جرّب تعديل الفلاتر أو تحميل السجل الأقدم.");
    return;
  }

  const slice = list.slice(0, 250);
  tbody.innerHTML = slice.map(ev => {
    let stCls = "qty-zero";
    if (ev.status.includes("تم التسليم") || ev.status.includes("تم تسجيل") || ev.status.includes("تم التسعير") || ev.status.includes("تم تحديد") || ev.status.includes("تم التحصيل") || ev.status === "معتمد" || ev.status === "مطبّق") stCls = "qty-ok";
    else if (ev.status.includes("رفض") || ev.status.includes("ملغ") || ev.status.includes("عكس")) stCls = "qty-out";
    else if (ev.status.includes("بانتظار") || ev.status.includes("جاري")) stCls = "qty-low";

    return `
      <tr>
        <td style="white-space:nowrap; font-size:12px;">${escapeHtml(formatStamp12h(ev.timestamp))}</td>
        <td>
          <span class="code-cell" style="cursor:pointer;" title="اضغط لنسخ رقم المستند" onclick="copyTextToClipboard('${escapeAttr(ev.docId || "")}')">${escapeHtml(ev.docId || "-")}</span>
          ${ev.refId ? `<div style="font-size:11px; color:var(--text-muted); direction:ltr;">${escapeHtml(ev.refId)}</div>` : ""}
        </td>
        <td style="text-align:center;">${ev.division === "ALL" ? `<span class="div-badge" style="background:#e0e7ff; color:#3730a3;">النظام</span>` : renderDivisionBadge(ev.division)}</td>
        <td style="font-weight:700; color:var(--primary-blue);">${escapeHtml(ev.action || "-")}</td>
        <td style="text-align:center;"><span class="qty-badge ${stCls}" style="font-size:11px;">${escapeHtml(ev.status || "-")}</span></td>
        <td>
          <strong>${escapeHtml(ev.userName || "-")}</strong>
          <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(ev.userRole || "")}</div>
        </td>
        <td style="font-size:12px; max-width:280px; white-space:normal; line-height:1.5;">${escapeHtml(ev.notes || "-")}</td>
      </tr>
    `;
  }).join("") + (list.length > 250
    ? `<tr><td colspan="7" style="text-align:center; padding:10px; font-size:12.5px; color:var(--text-muted); font-weight:700;">يتم عرض أحدث 250 عملية فقط من أصل ${list.length} — استخدم البحث أو التصدير لعرض الباقي.</td></tr>`
    : "");
}

function resetCentralAuditFilters() {
  ["centralAuditSearch", "centralAuditUser", "centralAuditDiv", "centralAuditDateFrom", "centralAuditDateTo"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  renderCentralAuditTable();
}

function exportCentralAuditExcel() {
  if (!canExportExcelBulk()) {
    showToast("صلاحية تصدير التقارير الجماعية Excel موقوفة حالياً من مسؤول النظام.", true);
    return;
  }
  const list = getFilteredCentralAuditLogs();
  if (list.length === 0) {
    showToast("لا توجد سجلات تدقيق لتصديرها.", true);
    return;
  }
  const today = getServerTodayStr();
  exportExcelRTL({
    fileName:    `MEi_Audit_Log_${today}.xlsx`,
    sheetName:   "سجل التدقيق",
    titleBanner: "سجل التدقيق والعمليات المركزي — مجموعة المحمدين (MEi Group)",
    metaLines:   [`التاريخ: ${today}`, `المسؤول: ${state.user ? state.user.name : ""}`, `عدد العمليات: ${list.length}`],
    columns: [
      { header: "التاريخ والوقت", key: "timestamp", width: 22, align: "center" },
      { header: "رقم المستند",    key: "docId",     width: 22, align: "center" },
      { header: "المرجع",         key: "refId",     width: 20, align: "center" },
      { header: "القطاع",         key: "division",  width: 14, align: "center" },
      { header: "العملية",        key: "action",    width: 26, align: "right"  },
      { header: "الحالة",         key: "status",    width: 20, align: "center" },
      { header: "المستخدم",       key: "userName",  width: 20, align: "right"  },
      { header: "الدور الوظيفي",  key: "userRole",  width: 24, align: "right"  },
      { header: "الملاحظات",      key: "notes",     width: 44, align: "right"  }
    ],
    rows: list.map(ev => ({
      timestamp: formatStamp12h(ev.timestamp),
      docId:     ev.docId || "-",
      refId:     ev.refId || "-",
      division:  ev.division || "-",
      action:    ev.action || "-",
      status:    ev.status || "-",
      userName:  ev.userName || "-",
      userRole:  ev.userRole || "-",
      notes:     ev.notes || ""
    }))
  });
}

function openAdminSettingsModal() {
  if (!state.permissions.canManageAdminSettings && !state.permissions.canManageFinanceSettings) return;
  hideAlert("adminSetAlert");

  const showFin     = Boolean(state.settings.showFinanceInitialPrice);
  const ratioFin    = Number(state.settings.financePriceRatio) || 0.75;
  const showCost    = state.settings.showCostToSales !== false;
  const prqMode     = state.settings.salesPrqMode || "receive_only";
  const syncSec     = Number(state.settings.autoSyncIntervalSec) || 15;
  const showOldCode = state.settings.showOldCodeDefault !== false;

  const chkFin  = document.getElementById("chkFinShowInitPrice");
  const inpRat  = document.getElementById("inputFinPriceRatio");
  const chkCost = document.getElementById("chkShowCostToSales");
  const inpSync = document.getElementById("inputAutoSyncSec");
  const chkOld  = document.getElementById("chkShowOldCodeDefault");
  if (chkFin)  chkFin.checked  = showFin;
  if (inpRat)  inpRat.value    = ratioFin;
  if (chkCost) chkCost.checked = showCost;
  if (inpSync) inpSync.value   = syncSec;
  if (chkOld)  chkOld.checked  = showOldCode;

  EXCEL_PERM_FIELDS.forEach(f => {
    const el = document.getElementById(f.id);
    if (el) el.checked = state.settings[f.key] !== false;
  });

  document.querySelectorAll('input[name="salesPrqModeRadio"]').forEach(r => {
    r.checked = (r.value === prqMode);
  });

  updateAdminSettingsPreview();
  highlightAutoSyncPresets();
  const modal = document.getElementById("adminSettingsModal");
  if (modal) modal.style.display = "flex";
}

function setAllExcelExportPermissions(enabled) {
  EXCEL_PERM_FIELDS.forEach(f => {
    const el = document.getElementById(f.id);
    if (el) el.checked = Boolean(enabled);
  });
}

function openFinancePricingSettingsModal() { openAdminSettingsModal(); }

function setFinPricingRatioPreset(val) {
  const inp = document.getElementById("inputFinPriceRatio");
  if (inp) inp.value = val;
  updateAdminSettingsPreview();
}

function setAutoSyncPreset(sec) {
  const inp = document.getElementById("inputAutoSyncSec");
  if (inp) inp.value = sec;
  highlightAutoSyncPresets();
}

function highlightAutoSyncPresets() {
  const cur = Number(document.getElementById("inputAutoSyncSec")?.value) || 15;
  document.querySelectorAll("#autoSyncPresetBar .pill-btn").forEach(btn => {
    btn.classList.toggle("ratio-active", Number(btn.dataset.sec) === cur);
  });
}

function updateAdminSettingsPreview() {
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

function updateFinPricingPreview() { updateAdminSettingsPreview(); }

async function saveAdminSettings() {
  hideAlert("adminSetAlert");
  const showFin       = Boolean(document.getElementById("chkFinShowInitPrice")?.checked);
  const ratioFin      = Number(document.getElementById("inputFinPriceRatio")?.value);
  const showCostSales = Boolean(document.getElementById("chkShowCostToSales")?.checked);
  const modeRadio     = document.querySelector('input[name="salesPrqModeRadio"]:checked');
  const salesPrqMode  = modeRadio ? modeRadio.value : "receive_only";
  const autoSyncSec   = Math.floor(Number(document.getElementById("inputAutoSyncSec")?.value));
  const showOldCode   = Boolean(document.getElementById("chkShowOldCodeDefault")?.checked);

  if (isNaN(ratioFin) || ratioFin <= 0.05 || ratioFin > 2) {
    showAlert("adminSetAlert", "يرجى إدخال نسبة تسعير صالحة للإدارة المالية (أكبر من 0.05 وحتى 2.00).");
    return;
  }
  if (isNaN(autoSyncSec) || autoSyncSec < 10 || autoSyncSec > 300) {
    showAlert("adminSetAlert", "يجب أن تكون مدة المزامنة التلقائية بين 10 و 300 ثانية.");
    return;
  }

  const payload = {
    action:                  "saveAdminSettings",
    userName:                state.user.name,
    pin:                     state.pin,
    showFinanceInitialPrice: showFin,
    financePriceRatio:       ratioFin,
    showCostToSales:         showCostSales,
    salesPrqMode:            salesPrqMode,
    autoSyncIntervalSec:     autoSyncSec,
    showOldCodeDefault:      showOldCode
  };

  EXCEL_PERM_FIELDS.forEach(f => {
    payload[f.key] = Boolean(document.getElementById(f.id)?.checked);
  });

  startSteppedLoader("financeSettings");
  try {
    const res = await apiPost(payload);

    if (!res.ok) {
      if (res.authError) { closeModal("adminSettingsModal"); handleLogout(false); return; }
      showAlert("adminSetAlert", res.error || "تعذر حفظ الإعدادات.");
      return;
    }

    closeModal("adminSettingsModal");
    if (res.syncPatch) applyFastSyncPatch(res.syncPatch);
    else await syncAllData(true, true);
    showToast(res.message || "تم حفظ وتطبيق إعدادات النظام وصلاحيات Excel بنجاح.");
  } catch (err) {
    showAlert("adminSetAlert", "تعذر الاتصال بالخادم أثناء حفظ الإعدادات، يرجى المحاولة مجدداً.");
  } finally {
    stopSteppedLoader();
  }
}

function saveFinancePricingSettings() { return saveAdminSettings(); }

function openSingleAddModal(target) {
  state.singleAddTarget       = target;
  state.singleAddSelectedItem = null;
  hideAlert("singleAddAlert");

  const titleMap = {
    INV:      "➕ إضافة كود سريع إلى الفاتورة",
    OUT:      "➕ إضافة كود سريع إلى إذن التسليم",
    IN:       "➕ إضافة كود سريع إلى إذن الإضافة / المرتجع",
    PRQ:      "➕ إضافة كود سريع إلى عرض الأسعار",
    BREQ:     "➕ إضافة كود سريع إلى طلب الفوترة",
    CON:      "➕ إضافة منتج مفروشات إلى طلب الاستهلاك",
    CON_SEND: "➕ إضافة منتج مفروشات إلى إرسال الاستهلاكات"
  };

  document.getElementById("singleAddTitle").textContent     = titleMap[target] || "➕ إضافة كود سريع";
  document.getElementById("singleAddInput").value           = "";
  document.getElementById("singleAddQty").value             = 1;
  document.getElementById("singleAddCostInput").value       = "";
  document.getElementById("singleAddNoteInput").value       = "";
  document.getElementById("singleAddPreview").style.display = "none";
  document.getElementById("singleAddAcList").style.display  = "none";

  const isCon        = target === "CON" || target === "CON_SEND";
  const showCostWrap = (target === "INV" && state.permissions.canSeeCost)
    || (target === "PRQ" && state.permissions.canCreateDirectQuote && Boolean(state.prqCart.directQuote));

  document.getElementById("singleAddQtyWrap").style.display  = isCon ? "none" : "block";
  document.getElementById("singleAddCostWrap").style.display = showCostWrap ? "block" : "none";
  document.getElementById("singleAddNoteWrap").style.display = (target === "CON") ? "block" : "none";
  document.getElementById("singleAddModal").style.display    = "flex";
  document.getElementById("singleAddInput").focus();
}

function getSourceListForTarget(target) {
  if (target === "CON" || target === "CON_SEND") return (state.inventory || []).filter(i => i.division === "Nefertity");
  if (target === "PRQ" || target === "BREQ") return getPriceCatalogItems();
  return state.inventory || [];
}

function searchSingleAddItems() {
  const rawQ   = (document.getElementById("singleAddInput")?.value || "").trim().toLowerCase();
  const listEl = document.getElementById("singleAddAcList");
  if (!listEl) return;
  if (!rawQ) { listEl.style.display = "none"; return; }

  const isConTarget = state.singleAddTarget === "CON" || state.singleAddTarget === "CON_SEND";
  const list        = getSourceListForTarget(state.singleAddTarget);
  const tokens      = rawQ.split(/\s+/).filter(Boolean);
  const matches     = [];

  for (let i = 0; i < list.length; i++) {
    const it  = list[i];
    const hay = it._searchHay || `${it.code} ${it.oldCode} ${it.desc}`.toLowerCase();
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
      let rightTag;
      if (isConTarget) {
        const statusPill = (typeof renderConSearchStatusPill === "function") ? renderConSearchStatusPill(it.code) : "";
        rightTag = `<div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px; flex-shrink:0;">${statusPill}${renderDivisionBadge(it.division)}</div>`;
      } else if (state.singleAddTarget === "PRQ") {
        rightTag = renderDivisionBadge(it.division);
      } else {
        rightTag = `<span class="qty-badge ${it.qty > 0 ? "qty-ok" : "qty-zero"}">متاح: ${it.qty}</span>`;
      }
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
  const q = (document.getElementById("singleAddInput")?.value || "").trim();
  if (!q) return;

  const list  = getSourceListForTarget(state.singleAddTarget);
  const exact = list.find(it => it.code === q);
  if (exact) {
    selectSingleAddItem(exact.code);
    return;
  }
  const oldMatches = list.filter(it => (it.oldCode || "").toLowerCase() === q.toLowerCase());
  if (oldMatches.length === 1) {
    selectSingleAddItem(oldMatches[0].code);
  }
}

function selectSingleAddItem(code) {
  const list = getSourceListForTarget(state.singleAddTarget);
  const item = list.find(it => it.code === code);
  if (!item) return;

  state.singleAddSelectedItem = item;
  document.getElementById("singleAddAcList").style.display = "none";
  document.getElementById("singleAddInput").value          = item.code;

  const isPrqOrCon = state.singleAddTarget === "PRQ" || state.singleAddTarget === "CON" || state.singleAddTarget === "CON_SEND";
  const previewEl  = document.getElementById("singleAddPreview");
  const extraInfo  = isPrqOrCon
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

  const showCostWrap = (state.singleAddTarget === "INV" && state.permissions.canSeeCost)
    || (state.singleAddTarget === "PRQ" && state.permissions.canCreateDirectQuote && Boolean(state.prqCart.directQuote));
  if (showCostWrap) {
    document.getElementById("singleAddCostInput").value = item.costEgp > 0 ? item.costEgp : "";
  }

  if (state.singleAddTarget === "CON") {
    document.getElementById("singleAddNoteInput")?.focus();
  } else if (state.singleAddTarget === "CON_SEND") {
    document.getElementById("btnConfirmSingleAdd")?.focus();
  } else {
    document.getElementById("singleAddQty")?.focus();
    document.getElementById("singleAddQty")?.select();
  }
}

function confirmSingleAddCode() {
  hideAlert("singleAddAlert");
  const target = state.singleAddTarget;
  const list   = getSourceListForTarget(target);

  let item = state.singleAddSelectedItem;
  if (!item) {
    const rawCode = (document.getElementById("singleAddInput")?.value || "").trim();
    if (!rawCode) {
      showAlert("singleAddAlert", "يرجى إدخال كود المنتج أو اختياره من القائمة.");
      return;
    }
    item = list.find(it => it.code === rawCode);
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
    showAlert("singleAddAlert", (target === "CON" || target === "CON_SEND")
      ? "كود المنتج غير مسجل ضمن منتجات المفروشات (Nefertity)."
      : "كود المنتج غير مسجل في قاعدة البيانات أو خارج نطاق قطاعك.");
    return;
  }

  if (target === "CON") {
    const note = (document.getElementById("singleAddNoteInput")?.value || "").trim();
    if (typeof addBulkItemsToConCart === "function") {
      addBulkItemsToConCart([{ code: item.code, requesterNote: note }]);
    }
    closeModal("singleAddModal");
    showToast(`تمت إضافة المنتج (${item.code}) إلى طلب الاستهلاك بنجاح.`);
    return;
  }

  if (target === "CON_SEND") {
    if (typeof addBulkItemsToConSendCart === "function") {
      addBulkItemsToConSendCart([{ code: item.code }]);
    }
    closeModal("singleAddModal");
    showToast(`تمت إضافة المنتج (${item.code}) إلى قائمة إرسال الاستهلاكات بنجاح.`);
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
    const rawCost = document.getElementById("singleAddCostInput")?.value;
    addBulkItemsToPrqCart([{ code: item.code, qty: roundQty(qty), customCost: rawCost }]);
  } else if (target === "BREQ" && typeof addBulkItemsToBreqCart === "function") {
    addBulkItemsToBreqCart([{ code: item.code, qty: roundQty(qty) }]);
  }

  closeModal("singleAddModal");
  showToast(`تمت إضافة الصنف (${item.code}) بكمية (${roundQty(qty)}) بنجاح.`);
}

function openBulkAddModal(target) {
  state.bulkTarget      = target;
  state.bulkParsedItems = [];
  hideAlert("bulkAddAlert");

  const titleMap = {
    INV:      "📥 إضافة مجموعة أكواد إلى الفاتورة دفعة واحدة",
    OUT:      "📥 إضافة مجموعة أكواد إلى إذن التسليم دفعة واحدة",
    IN:       "📥 إضافة مجموعة أكواد إلى إذن الإضافة / المرتجع دفعة واحدة",
    PRQ:      "📥 إضافة مجموعة أكواد إلى عرض الأسعار دفعة واحدة",
    BREQ:     "📥 إضافة مجموعة أكواد إلى طلب الفوترة دفعة واحدة",
    CON:      "📥 إضافة مجموعة أكواد مفروشات إلى طلب الاستهلاك دفعة واحدة",
    CON_SEND: "📥 إضافة مجموعة أكواد مفروشات لإرسال الاستهلاكات دفعة واحدة"
  };

  const isCon = target === "CON" || target === "CON_SEND";
  document.getElementById("bulkAddTitle").textContent     = titleMap[target] || "📥 إضافة مجموعة أكواد دفعة واحدة";
  document.getElementById("bulkAddTextarea").value        = "";
  document.getElementById("bulkPreviewBox").style.display = "none";
  document.getElementById("btnConfirmBulkAdd").disabled   = true;

  const hintBox = document.getElementById("bulkAddHintBox");
  if (hintBox) {
    hintBox.innerHTML = isCon
      ? `الصق قائمة أكواد منتجات المفروشات (Nefertity) هنا — كل كود في سطر.<br>يدعم النظام <strong>كود المنتج الجديد</strong> و<strong>كود المنتج القديم</strong> تلقائياً.`
      : `الصق قائمة الأكواد هنا (كل كود في سطر، أو انسخ عمودين من Excel: <strong>كود المنتج</strong> ثم <strong>الكمية</strong>).<br>يدعم النظام <strong>كود المنتج الجديد</strong> و<strong>كود المنتج القديم</strong> تلقائياً؛ وفي حال عدم كتابة كمية تُحتسب تلقائياً <strong>(1)</strong>.`;
  }

  const thAvail = document.getElementById("thBulkAvailCol");
  const thQty   = document.getElementById("thBulkQtyCol");
  if (thAvail) thAvail.style.display = (target === "PRQ" || isCon) ? "none" : "table-cell";
  if (thQty)   thQty.style.display   = isCon ? "none" : "table-cell";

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

  const isCon      = state.bulkTarget === "CON" || state.bulkTarget === "CON_SEND";
  const isPrq      = state.bulkTarget === "PRQ";
  const sourceList = getSourceListForTarget(state.bulkTarget);
  const codeMap    = new Map();
  const oldCodeIdx = new Map();

  sourceList.forEach(it => {
    codeMap.set(it.code, it);
    const oc = (it.oldCode || "").trim().toLowerCase();
    if (!oc || oc === "-") return;
    if (!oldCodeIdx.has(oc)) oldCodeIdx.set(oc, []);
    oldCodeIdx.get(oc).push(it);
  });

  const resolvedMap = new Map();
  const problemRows = [];

  lines.forEach(line => {
    const cleanLine = normalizeArabicDigits(line);
    const parts     = cleanLine.split(/[\t,;:\s]+/).filter(Boolean);
    if (parts.length === 0) return;

    const rawCode = parts[0].trim();
    let qty = 1;
    if (!isCon && parts.length >= 2) {
      const parsed = Number(parts[1]);
      qty = (!isNaN(parsed) && parsed > 0) ? parsed : 1;
    }

    let rec          = codeMap.get(rawCode);
    let matchedByOld = false;

    if (!rec) {
      const oldMatches = oldCodeIdx.get(rawCode.toLowerCase()) || [];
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
          desc:  isCon ? "كود غير مسجل ضمن أصناف المفروشات (Nefertity)" : "كود غير مسجل في قاعدة البيانات أو خارج نطاق قطاعك",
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
        ${(isPrq || isCon) ? "" : `<td style="text-align:center;">-</td>`}
        ${isCon ? "" : `<td style="text-align:center;">${pr.qty}</td>`}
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

    validItems.push(isCon ? { code: rec.code, requesterNote: "" } : { code: rec.code, qty: reqQty });
    const matchTag = entry.matchedByOld
      ? `<div style="font-size:10.5px; color:var(--accent-teal); font-weight:700;">مطابق بالكود القديم (${escapeHtml(entry.inputCode)})</div>`
      : "";

    rowsHtml.push(`
      <tr>
        <td class="code-cell">${escapeHtml(rec.code)}${matchTag}</td>
        <td style="font-size:12.5px;">${escapeHtml(truncateText(rec.desc, 75))}</td>
        ${(isPrq || isCon) ? "" : `<td style="text-align:center;"><span class="qty-badge ${rec.qty > 0 ? "qty-ok" : "qty-zero"}">${rec.qty}</span></td>`}
        ${isCon ? "" : `<td style="text-align:center; font-weight:800;">${reqQty}</td>`}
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
  } else if (state.bulkTarget === "BREQ" && typeof addBulkItemsToBreqCart === "function") {
    result = addBulkItemsToBreqCart(state.bulkParsedItems);
  } else if (state.bulkTarget === "CON" && typeof addBulkItemsToConCart === "function") {
    result = addBulkItemsToConCart(state.bulkParsedItems);
  } else if (state.bulkTarget === "CON_SEND" && typeof addBulkItemsToConSendCart === "function") {
    result = addBulkItemsToConSendCart(state.bulkParsedItems);
  }

  closeModal("bulkAddModal");
  if (result.skipped && result.skipped.length > 0) {
    showToast(`تمت إضافة (${result.added}) صنف، وتم تجاوز (${result.skipped.length}) لوجود ملاحظة.`, true);
  } else {
    showToast(`تمت إضافة (${result.added}) صنف إلى القائمة بنجاح.`);
  }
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
          if (ev.status.includes("تم التسليم") || ev.status.includes("تم الصرف") || ev.status.includes("تم تسجيل") || ev.status.includes("تم التسعير") || ev.status.includes("تم تحديد الاستهلاك") || ev.status.includes("تم التحصيل") || ev.status === "معتمد" || ev.status === "مطبّق") dotCls = "dot-ok";
          else if (ev.status.includes("رفض") || ev.status.includes("ملغ") || ev.status.includes("عكس")) dotCls = "dot-danger";
          else if (ev.status.includes("بانتظار") || ev.status.includes("جاري")) dotCls = "dot-warn";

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

function formatTime12h(timeStr) {
  const s = (timeStr || "").toString().trim();
  if (!s) return "";
  if (s.includes("ص") || s.includes("م")) return s;
  const m = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return s;
  let h     = parseInt(m[1], 10);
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
  el.textContent   = msg;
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
  el.textContent      = msg;
  el.style.background = isErr ? "var(--primary-red)" : "var(--primary-blue)";
  el.style.display    = "block";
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