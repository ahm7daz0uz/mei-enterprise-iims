const FIBER_LABEL_REGULAR  = "فايبر عادي";
const FIBER_LABEL_IMPORTED = "فايبر مستورد";

const CON_MATCH_IGNORE_WORDS = new Set([
  "ابيض", "الوان", "ملون", "ملونه", "اسود", "بيج", "رمادي", "رصاصي", "كحلي", "ازرق",
  "سماوي", "اخضر", "احمر", "نبيتي", "بني", "كافيه", "روز", "بينك", "وردي", "اصفر",
  "برتقالي", "موف", "بنفسجي", "كريمي", "تركواز", "بترولي", "زيتي", "كشمير", "سيلفر",
  "ذهبي", "فضي", "لبني", "مينت", "مسترده", "عنابي", "اوف", "وايت", "اوفوايت",
  "ساده", "مطبوع", "مطبوعه", "منقوش", "منقوشه", "مشجر", "مشجره", "الون", "لون", "لونه",
  "multicolor", "white", "black", "solid", "printed", "plain", "color", "colors", "sky", "blue",
  "beige", "grey", "gray", "navy", "pink", "green", "red", "brown", "cream", "offwhite",
  "من", "في", "علي", "او", "و", "مع", "به", "بها", "الي", "عن", "ان", "معه",
  "بوجه", "وجه", "ووجه", "وجهين", "face", "with", "مصنوع", "مصنوعه", "ناعم", "ناعمه", "ومريحه", "مريحه", "مريح",
  "السرير", "سرير", "عدد", "قماش", "طقم", "المنتج", "مكون", "مكونه", "يتكون", "تتكون",
  "مقاس", "بمقاس", "خامه", "بخامه", "سم", "cm", "mm", "pcs", "pc", "قطع", "قطعه", "not", "added", "غير", "مضاف",
  "t2", "t3", "t4", "k2", "k3", "k4", "k5", "k6", "k7", "d2", "d3", "d4", "d5", "d6", "d7", "s2", "s3", "s4", "q2", "q3", "q4"
]);

const CON_DIFF_TOKEN_LABELS = {
  OPT_PIPING:     "بييه",
  OPT_WITH_FLAP:  "بلسان",
  OPT_NO_FLAP:    "بدون لسان",
  OPT_ZIPPER:     "سوستة",
  OPT_VELCRO:     "كوتش",
  OPT_SNAPS:      "كباسين",
  OPT_TIES:       "رباط",
  OPT_EMBROIDERY: "تطريز",
  OPT_OXFORD:     "أكسفورد",
  GRADE_2:        "درجة تانية",
  "ريتش":         "ريتش",
  "ميلتون":       "ميلتون",
  "اطفال":        "أطفال",
  "فنادق":        "فنادق",
  "كبير":         "كبير",
  "صغير":         "صغير",
  "ظهر":          "ظهر لحاف"
};

const CON_SIGNATURE_CACHE = new Map();

function normalizeFiberLabelClient(rawName) {
  const clean = (rawName || "").toString().replace(/[\r\n\t\u00A0]+/g, " ").replace(/\s{2,}/g, " ").trim();
  if (!clean) return "";
  const norm = clean
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632))
    .replace(/ى/g, "ي")
    .toLowerCase();

  if (
    norm === "فايبر عادي" ||
    norm.includes("150&200&300") ||
    norm.includes("300&200&150") ||
    (norm.includes("فايبر") && norm.includes("150") && norm.includes("200") && norm.includes("300"))
  ) {
    return FIBER_LABEL_REGULAR;
  }
  if (
    norm === "فايبر مستورد" ||
    norm.includes("h.c.s") ||
    norm.includes("7d&15d") ||
    norm.includes("15d&7d") ||
    (norm.includes("فايبر") && (norm.includes("7d") || norm.includes("15d")))
  ) {
    return FIBER_LABEL_IMPORTED;
  }
  return clean;
}

function normalizeArabicMatchText(raw) {
  if (raw === null || raw === undefined) return "";
  let s = String(raw).toLowerCase();
  s = s.replace(/[\u00A0\u200B-\u200F\uFEFF]/g, " ");
  s = s.replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632));
  s = s.replace(/٫/g, ".").replace(/،/g, " ");
  s = s.replace(/[\u064B-\u065F\u0670\u0640]/g, "");
  s = s.replace(/[أإآٱ]/g, "ا");
  s = s.replace(/ة/g, "ه");
  s = s.replace(/ى/g, "ي");
  s = s.replace(/ؤ/g, "و").replace(/ئ/g, "ي");
  s = s.replace(/([\u0600-\u06FF])([0-9a-z])/g, "$1 $2");
  s = s.replace(/([0-9a-z])([\u0600-\u06FF])/g, "$1 $2");
  s = s.replace(/(\d)(cm|mm|in|gm|g|kg|pcs|pc)(?=$|[^a-z0-9])/g, "$1 $2");
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

function replaceArWordBoundary(str, patternBody, replacement) {
  const re = new RegExp(`(^|[^\\u0600-\\u06FFA-Za-z0-9_])(?:${patternBody})(?=$|[^\\u0600-\\u06FFA-Za-z0-9_])`, "g");
  return str.replace(re, `$1${replacement}`);
}

function hasArWord(str, patternBody) {
  const re = new RegExp(`(^|[^\\u0600-\\u06FFA-Za-z0-9_])(?:${patternBody})(?=$|[^\\u0600-\\u06FFA-Za-z0-9_])`);
  return re.test(str);
}

function detectDefaultFibersForProduct(itemOrDesc) {
  const fields = [];
  if (typeof itemOrDesc === "string") {
    fields.push(itemOrDesc);
  } else if (itemOrDesc && typeof itemOrDesc === "object") {
    if (itemOrDesc.desc)        fields.push(itemOrDesc.desc);
    if (itemOrDesc.productName) fields.push(itemOrDesc.productName);
  }

  let needsRegular  = false;
  let needsImported = false;

  fields.forEach(rawText => {
    const norm = normalizeArabicMatchText(rawText);
    if (!norm) return;

    let forRegular = norm;
    forRegular = forRegular.replace(/(?:كفر|كفرات|غطاء|اغطيه|كيس|اكياس|تلبيسه|حافظه|واقي)\s+(?:ال)?ل?لحاف/g, " ");
    forRegular = forRegular.replace(/(?:كفر|كفرات|غطاء|اغطيه|كيس|اكياس|تلبيسه|حافظه|واقي)\s+(?:ال)?مرتب[هة](?:\s+ل?تطريه)?/g, " ");
    if (
      hasArWord(forRegular, "لحاف|اللحاف|الحفه") ||
      hasArWord(forRegular, "ريتش|ميلتون") ||
      /مرتبه\s+ل?تطريه/.test(forRegular) ||
      /مرتبطه\s+ل?تطريه/.test(forRegular) ||
      hasArWord(forRegular, "تطريه")
    ) {
      needsRegular = true;
    }

    let forImported = norm;
    forImported = forImported.replace(/(?:كيس|اكياس|كفر|كفرات|غطاء|اغطيه|واقي|تلبيسه|حافظه)\s+(?:ال)?ل?(?:مخده|مخدات|خداديه|خداديات|وساده|وسائد|كوشن|كوشنات)/g, " ");
    forImported = forImported.replace(/(?:مخده|مخدات|وساده|وسائد)\s+(?:ال)?(?:كوشن|كوشنات)/g, " ");
    forImported = forImported.replace(/كيس\s+كبير|كيس\s+صغير/g, " ");
    if (hasArWord(forImported, "مخده|المخده|مخدات|المخدات|خداديه|الخداديه|خداديات|وساده|الوساده|وسائد")) {
      needsImported = true;
    }
  });

  const defaults = [];
  if (needsRegular) {
    defaults.push({ name: FIBER_LABEL_REGULAR, qty: "", unit: "كيلو", isDefault: true });
  }
  if (needsImported) {
    defaults.push({ name: FIBER_LABEL_IMPORTED, qty: "", unit: "كيلو", isDefault: true });
  }
  return defaults;
}

function formatCleanDimNum(num) {
  const n = Number(num);
  if (isNaN(n)) return String(num);
  return Math.abs(n - Math.round(n)) < 0.0001 ? String(Math.round(n)) : String(Math.round(n * 100) / 100);
}

function canonicalizeMatchDimensions(text) {
  let s = text;
  s = s.replace(/\d+(?:\.\d+)?\s*[*×x]\s*\d+(?:\.\d+)?(?:\s*\+\s*\d+(?:\.\d+)?)?\s*(?:بوصه|بوصات|in)(?=$|[^a-z0-9\u0600-\u06FF])/g, " ");
  s = s.replace(/(\d+(?:\.\d+)?)\s*(?:جرام|جم|g|gm)(?=$|[^a-z0-9\u0600-\u06FF])/g, " WT_$1G ");
  s = s.replace(/عرض\s+(\d+(?:\.\d+)?)/g, " WIDTH_$1 ");
  s = s.replace(/(^|[^\d])(\d+)\s*(?:-\s*)?(?:pcs?|قطعه|قطع)(?=$|[^a-z0-9\u0600-\u06FF])/g, "$1 PCS_$2 ");

  s = s.replace(/(\d)\s*[*×x]\s*(\d)/g, "$1*$2");
  s = s.replace(/(\d)\s*[*×x]\s*(\d)/g, "$1*$2");
  s = s.replace(/(\d)\s*\+\s*(\d)/g, "$1+$2");

  s = s.replace(/(^|[^\d.])(\d+(?:\.\d+)?)\+(\d+(?:\.\d+)?)\*(\d+(?:\.\d+)?)(?=$|[^\d.])/g, (_, pre, ext, a, b) => {
    const n1 = parseFloat(a), n2 = parseFloat(b);
    const lo = formatCleanDimNum(Math.min(n1, n2));
    const hi = formatCleanDimNum(Math.max(n1, n2));
    return `${pre} DIM_${lo}x${hi}+${formatCleanDimNum(ext)} `;
  });

  s = s.replace(/(^|[^\d.])(\d+(?:\.\d+)?)\*(\d+(?:\.\d+)?)\+(\d+(?:\.\d+)?)(?=$|[^\d.])/g, (_, pre, a, b, ext) => {
    const n1 = parseFloat(a), n2 = parseFloat(b);
    const lo = formatCleanDimNum(Math.min(n1, n2));
    const hi = formatCleanDimNum(Math.max(n1, n2));
    return `${pre} DIM_${lo}x${hi}+${formatCleanDimNum(ext)} `;
  });

  s = s.replace(/(^|[^\d.])(\d+(?:\.\d+)?)\*(\d+(?:\.\d+)?)(?=$|[^\d.])/g, (_, pre, a, b) => {
    const n1 = parseFloat(a), n2 = parseFloat(b);
    const lo = formatCleanDimNum(Math.min(n1, n2));
    const hi = formatCleanDimNum(Math.max(n1, n2));
    return `${pre} DIM_${lo}x${hi} `;
  });

  return s;
}

function analyzeProductForConsumptionMatch(item) {
  if (!item) {
    return {
      signature: "",
      tokens: [],
      tokenSet: new Set(),
      dimsKey: "",
      piecesKey: "",
      categoryKey: "",
      fabricKey: "",
      gradeKey: "G1"
    };
  }

  const desc        = (item.desc || "").toString();
  const productName = (item.productName || "").toString();
  const size        = (item.size || "").toString();
  const material    = (item.material || "").toString();
  const cacheKey    = `${item.code || ""}|${desc}|${productName}|${size}|${material}`;

  if (CON_SIGNATURE_CACHE.has(cacheKey)) {
    return CON_SIGNATURE_CACHE.get(cacheKey);
  }

  const parts = [desc];
  [productName, size, material].forEach(extra => {
    const clean = extra.trim();
    if (clean && clean !== "-" && clean !== "غير مضاف" && clean.toLowerCase() !== "not added") {
      parts.push(clean);
    }
  });

  let s = normalizeArabicMatchText(parts.join(" "));
  s = canonicalizeMatchDimensions(s);

  const phraseRules = [
    ["كفر\\s+لحاف|كفرات\\s+لحاف|غطاء\\s+لحاف", "CAT_DUVET_COVER"],
    ["كيس\\s+مخده|اكياس\\s+مخده|كيس\\s+مخدات|اكياس\\s+مخدات", "CAT_PILLOWCASE"],
    ["كيس\\s+كوشن|اكياس\\s+كوشن", "CAT_CUSHION_COVER"],
    ["مرتبه\\s+ل?تطريه|مرتبطه\\s+ل?تطريه", "CAT_TOPPER"],
    ["مانع\\s+تسريب", "CAT_PROTECTOR"],
    ["ملايه\\s+مسطحه|ملايات\\s+مسطحه", "CAT_FLAT_SHEET"],
    ["ملايه\\s+استيك|ملايه\\s+استك|ملايات\\s+استيك", "CAT_FITTED_SHEET"],
    ["دفايه\\s+مسطحه", "CAT_BLANKET_FLAT"],
    ["بدون\\s+لسان", "OPT_NO_FLAP"],
    ["بلسان|ب\\s+لسان", "OPT_WITH_FLAP"],
    ["بسوسته|ب\\s+سوسته", "OPT_ZIPPER"],
    ["بكوتش|ب\\s+كوتش", "OPT_VELCRO"],
    ["بكباسين|ب\\s+كباسين", "OPT_SNAPS"],
    ["برباط|ب\\s+رباط", "OPT_TIES"],
    ["بالبييه|بييه|with\\s+piping|piping", "OPT_PIPING"],
    ["تطريز|مطرزه|مطرز", "OPT_EMBROIDERY"],
    ["اكسفورد|oxford", "OPT_OXFORD"],
    ["درجه\\s+تانيه|درجه\\s+ثانيه", "GRADE_2"],
    ["ت\\s*144\\s*/\\s*24|t\\s*144\\s*/\\s*24|24\\s*/\\s*t\\s*144|24\\s*/\\s*ت\\s*144|2424", "FAB_T144_24"],
    ["ت\\s*144\\s*/\\s*30|t\\s*144\\s*/\\s*30|30\\s*/\\s*t\\s*144|30\\s*/\\s*ت\\s*144|3030", "FAB_T144_30"],
    ["tc\\s*200", "FAB_TC200"],
    ["tc\\s*225", "FAB_TC225"],
    ["tc\\s*250", "FAB_TC250"],
    ["tc\\s*300", "FAB_TC300"],
    ["tc\\s*350", "FAB_TC350"],
    ["tc\\s*380|tc\\s*400|4040", "FAB_TC400"],
    ["tc\\s*600", "FAB_TC600"],
    ["t\\s*180|ت\\s*180", "FAB_T180"],
    ["t\\s*144|ت\\s*144", "FAB_T144"],
    ["استرايب\\s+منسوج|woven\\s+stripe", "FAB_WOVEN_STRIPE"],
    ["استرايب\\s+ملسوع|burnt\\s+stripe", "FAB_BURNT_STRIPE"],
    ["stripe\\s+100\\s*%\\s*cotton|استرايب\\s+قطن|قطن\\s+استرايب", "FAB_COTTON_STRIPE"],
    ["فلانيل\\s+فرو\\s+استرايب|فرو\\s+استرايب|فلانيل\\s+استرايب|striped\\s+flannel", "FAB_FLANNEL_STRIPE"],
    ["فلانيل\\s+ملسوع\\s+قلوب|ملسوع\\s+قلوب", "FAB_FLANNEL_HEARTS"],
    ["فلانيل\\s+فرو\\s+قطن\\s+سداسي\\s*\\(?حفر\\)?|فرو\\s+حفر|فلانيل\\s+حفر|embossed\\s+flannel|embossed\\s+fur|سداسي\\s+حفر", "FAB_FLANNEL_EMBOSSED"],
    ["فلانيل\\s+(?:ساده\\s+)?(?:موهير|قطيفه)|موهير|قطيفه|velvet\\s+flannel|velvet", "FAB_FLANNEL_VELVET"],
    ["فلانيل\\s+ظهر\\s+لحاف\\s+هايدي|هايدي", "FAB_FLANNEL_HEIDI"],
    ["فلانيل\\s+(?:مطبوع\\s+)?اطفال", "FAB_FLANNEL_KIDS"],
    ["فلانيل\\s+(?:مطبوع\\s+)?جكار", "FAB_FLANNEL_JACQUARD"],
    ["ميكرو\\s*فايبر\\s+خام\\s+الحصاوي", "FAB_MICROFIBER_RAW"],
    ["ميكرو\\s*فايبر|micro\\s*fiber", "FAB_MICROFIBER"],
    ["ووتر\\s*بروف|واتر\\s*بروف|water\\s*proof", "FAB_WATERPROOF"],
    ["قماش\\s+حمايه|وبري|terry|protector", "FAB_PROTECTOR"],
    ["جلد\\s+ديسكو", "FAB_LEATHER_DISCO"],
    ["جلد\\s+سكاي", "FAB_LEATHER_SKY"],
    ["هانكوم|honeycomb", "FAB_HONEYCOMB"],
    ["شبيكه|waffle", "FAB_WAFFLE"],
    ["فلانيل|flannel", "FAB_FLANNEL"],
    ["فرو\\s+شعر", "FAB_FUR_HAIR"],
    ["فرو|fur", "FAB_FUR"],
    ["مخلوط|blended", "FAB_BLENDED"],
    ["البيتار|مبوش|al\\s*-?\\s*bitar", "FAB_ALBITAR"],
    ["جكار|jacquard", "FAB_JACQUARD"],
    ["100\\s*%\\s*(?:قطن|االقطن|cotton)|(?:قطن|االقطن|cotton)\\s*100\\s*%", "FAB_COTTON100"],
    ["االقطن|قطن|cotton", "قطن"],
    ["بوليستر|polyester", "بوليستر"],
    ["استك|استيك", "استيك"],
    ["ثانيه|تانيه", "تانيه"]
  ];

  for (let i = 0; i < phraseRules.length; i++) {
    s = replaceArWordBoundary(s, phraseRules[i][0], ` ${phraseRules[i][1]} `);
  }

  s = s.replace(/\b(\d+)\s*%/g, "$1%");
  s = s.replace(/[^\u0600-\u06FFA-Za-z0-9_+%/]/g, " ");

  const rawTokens = s.split(/\s+/).filter(Boolean);
  const cleanSet  = new Set();
  for (let i = 0; i < rawTokens.length; i++) {
    const t = rawTokens[i];
    if (!t || CON_MATCH_IGNORE_WORDS.has(t)) continue;
    cleanSet.add(t);
  }

  if (cleanSet.has("FAB_WOVEN_STRIPE") || cleanSet.has("FAB_BURNT_STRIPE") || cleanSet.has("FAB_COTTON_STRIPE")) {
    cleanSet.delete("استرايب");
    cleanSet.delete("stripe");
    cleanSet.delete("منسوج");
    cleanSet.delete("ملسوع");
  }
  if (cleanSet.has("FAB_T144_24") || cleanSet.has("FAB_T144_30")) {
    cleanSet.delete("FAB_T144");
  }
  if (cleanSet.has("FAB_COTTON100")) {
    cleanSet.delete("قطن");
    cleanSet.delete("100%");
  }
  if (cleanSet.has("ريتش") || cleanSet.has("ميلتون")) {
    cleanSet.add("CAT_TOPPER");
  }

  const tokens    = Array.from(cleanSet).sort();
  const dimsArr   = tokens.filter(t => t.startsWith("DIM_") || t.startsWith("WIDTH_") || t.startsWith("WT_"));
  const piecesArr = tokens.filter(t => t.startsWith("PCS_"));
  const fabArr    = tokens.filter(t => t.startsWith("FAB_"));
  const gradeKey  = cleanSet.has("GRADE_2") ? "G2" : "G1";

  const cats = [];
  if (cleanSet.has("CAT_DUVET_COVER"))   cats.push("DUVET_COVER");
  if (cleanSet.has("لحاف"))              cats.push("DUVET");
  if (cleanSet.has("CAT_TOPPER"))        cats.push("TOPPER");
  if (cleanSet.has("CAT_PROTECTOR"))     cats.push("PROTECTOR");
  if (cleanSet.has("CAT_FLAT_SHEET"))    cats.push("FLAT_SHEET");
  if (cleanSet.has("CAT_FITTED_SHEET"))  cats.push("FITTED_SHEET");
  if (cleanSet.has("CAT_PILLOWCASE"))    cats.push("PILLOWCASE");
  if (cleanSet.has("CAT_CUSHION_COVER")) cats.push("CUSHION_COVER");
  if (cleanSet.has("مخده") || cleanSet.has("مخدات")) cats.push("PILLOW");
  if (cleanSet.has("كوشن"))              cats.push("CUSHION");
  if (cleanSet.has("كوفرته"))            cats.push("COVERLET");
  if (cleanSet.has("CAT_BLANKET_FLAT") || cleanSet.has("دفايه")) cats.push("BLANKET");
  if (cleanSet.has("فوطه"))              cats.push("TOWEL");
  if (cleanSet.has("بشكير"))             cats.push("BATH_TOWEL");
  if (cleanSet.has("برنس"))              cats.push("ROBE");

  const result = {
    signature:   tokens.join(" "),
    tokens:      tokens,
    tokenSet:    cleanSet,
    dimsKey:     dimsArr.join("|"),
    piecesKey:   piecesArr.join("|"),
    categoryKey: cats.sort().join("|"),
    fabricKey:   fabArr.sort().join("|"),
    gradeKey:    gradeKey
  };

  CON_SIGNATURE_CACHE.set(cacheKey, result);
  return result;
}

function invalidateConsumptionMatcherCache() {
  CON_SIGNATURE_CACHE.clear();
}

function buildConsumptionValueKey(fabrics, fibers) {
  const f1 = (fabrics || [])
    .filter(x => x && (x.name || "").trim() && Number(x.qty) > 0)
    .map(x => `${x.name.trim()}|${roundQty(x.qty)}|${x.unit || "متر"}`)
    .sort()
    .join(";");
  const f2 = (fibers || [])
    .filter(x => x && (x.name || "").trim() && Number(x.qty) > 0)
    .map(x => `${normalizeFiberLabelClient(x.name)}|${roundQty(x.qty)}|${x.unit || "كيلو"}`)
    .sort()
    .join(";");
  return `${f1}##${f2}`;
}

function extractCleanMaterialsFromObj(rec) {
  if (!rec) return { fabrics: [], fibers: [] };
  const fabrics = (rec.fabrics || [])
    .filter(f => f && (f.name || "").trim() && Number(f.qty) > 0)
    .map(f => ({ name: f.name.trim(), qty: roundQty(f.qty), unit: f.unit || "متر" }));
  const fibers = (rec.fibers || [])
    .filter(f => f && (f.name || "").trim() && Number(f.qty) > 0)
    .map(f => ({ name: normalizeFiberLabelClient(f.name), qty: roundQty(f.qty), unit: f.unit || "كيلو" }));
  return { fabrics, fibers };
}

function describeTokenDifferencesAr(targetSet, candSet) {
  const diffs = [];
  const seen  = new Set();

  const pushToken = (tok) => {
    if (tok.startsWith("DIM_") || tok.startsWith("WIDTH_") || tok.startsWith("WT_") || tok.startsWith("PCS_") || tok.startsWith("FAB_") || tok.startsWith("CAT_")) {
      return;
    }
    const label = CON_DIFF_TOKEN_LABELS[tok] || tok;
    if (label && !seen.has(label)) {
      seen.add(label);
      diffs.push(label);
    }
  };

  targetSet.forEach(t => { if (!candSet.has(t)) pushToken(t); });
  candSet.forEach(t   => { if (!targetSet.has(t)) pushToken(t); });
  return diffs.slice(0, 4);
}

function findConsumptionSuggestionsForItem(targetItem, liveSessionItems) {
  const emptyResult = {
    items:          [],
    hasExact:       false,
    hasConflict:    false,
    autoApplicable: false,
    autoSuggestion: null
  };
  if (!targetItem || !targetItem.code) return emptyResult;

  const invItem    = state.inventoryMap ? state.inventoryMap.get(targetItem.code) : null;
  const fullTarget = {
    code:        targetItem.code,
    desc:        targetItem.desc || (invItem ? invItem.desc : ""),
    productName: targetItem.productName || (invItem ? invItem.productName : ""),
    size:        targetItem.size || (invItem ? invItem.size : ""),
    material:    targetItem.material || (invItem ? invItem.material : "")
  };

  const targetAnalysis = analyzeProductForConsumptionMatch(fullTarget);
  if (!targetAnalysis.signature) return emptyResult;

  const refCandidates = new Map();
  const cMap          = state.consumptionsByCode || {};

  Object.keys(cMap).forEach(code => {
    if (code === fullTarget.code) return;
    const mats = extractCleanMaterialsFromObj(cMap[code]);
    if (mats.fabrics.length === 0 && mats.fibers.length === 0) return;
    const rec = state.inventoryMap ? state.inventoryMap.get(code) : null;
    if (!rec || rec.division !== "Nefertity") return;
    refCandidates.set(code, {
      code:        code,
      oldCode:     rec.oldCode || "-",
      desc:        rec.desc || "",
      item:        rec,
      fabrics:     mats.fabrics,
      fibers:      mats.fibers,
      fromSession: false
    });
  });

  if (Array.isArray(liveSessionItems)) {
    liveSessionItems.forEach(sItem => {
      if (!sItem || !sItem.code || sItem.code === fullTarget.code) return;
      const mats = extractCleanMaterialsFromObj(sItem);
      if (mats.fabrics.length === 0 && mats.fibers.length === 0) return;
      const rec = state.inventoryMap ? state.inventoryMap.get(sItem.code) : null;
      refCandidates.set(sItem.code, {
        code:        sItem.code,
        oldCode:     sItem.oldCode || (rec ? rec.oldCode : "-"),
        desc:        sItem.desc || (rec ? rec.desc : ""),
        item:        {
          code:        sItem.code,
          desc:        sItem.desc || (rec ? rec.desc : ""),
          productName: sItem.productName || (rec ? rec.productName : ""),
          size:        sItem.size || (rec ? rec.size : ""),
          material:    sItem.material || (rec ? rec.material : "")
        },
        fabrics:     mats.fabrics,
        fibers:      mats.fibers,
        fromSession: true
      });
    });
  }

  const exactMatches = [];
  const nearMatches  = [];

  for (const cand of refCandidates.values()) {
    const cAnalysis = analyzeProductForConsumptionMatch(cand.item);
    if (!cAnalysis.signature) continue;

    if (cAnalysis.signature === targetAnalysis.signature) {
      exactMatches.push({
        code:        cand.code,
        oldCode:     cand.oldCode,
        desc:        cand.desc,
        matchLevel:  "exact",
        score:       100,
        fromSession: cand.fromSession,
        fabrics:     cand.fabrics,
        fibers:      cand.fibers,
        valueKey:    buildConsumptionValueKey(cand.fabrics, cand.fibers),
        diffLabels:  [],
        reasonText:  "تطابق تام في المواصفات والمقاس والعرض والخامة (اختلاف لون / مطبوع أو سادة / صياغة فقط)"
      });
      continue;
    }

    if (!targetAnalysis.dimsKey || cAnalysis.dimsKey !== targetAnalysis.dimsKey) continue;
    if (cAnalysis.gradeKey !== targetAnalysis.gradeKey) continue;
    if (cAnalysis.fabricKey !== targetAnalysis.fabricKey) continue;
    if (cAnalysis.piecesKey !== targetAnalysis.piecesKey) continue;
    if (cAnalysis.categoryKey !== targetAnalysis.categoryKey) continue;

    let inter = 0;
    targetAnalysis.tokenSet.forEach(t => {
      if (cAnalysis.tokenSet.has(t)) inter++;
    });
    const union = targetAnalysis.tokenSet.size + cAnalysis.tokenSet.size - inter;
    const jacc  = union > 0 ? (inter / union) : 0;

    if (jacc >= 0.78) {
      const diffLabels = describeTokenDifferencesAr(targetAnalysis.tokenSet, cAnalysis.tokenSet);
      nearMatches.push({
        code:        cand.code,
        oldCode:     cand.oldCode,
        desc:        cand.desc,
        matchLevel:  "near",
        score:       Math.round(jacc * 100),
        fromSession: cand.fromSession,
        fabrics:     cand.fabrics,
        fibers:      cand.fibers,
        valueKey:    buildConsumptionValueKey(cand.fabrics, cand.fibers),
        diffLabels:  diffLabels,
        reasonText:  diffLabels.length > 0
          ? `نفس المقاس والخامة ونوع المنتج — الفرق: ${diffLabels.join("، ")}`
          : "تشابه عالٍ جداً في نفس المقاس والخامة ونوع المنتج"
      });
    }
  }

  const hasExact = exactMatches.length > 0;
  const chosen   = hasExact ? exactMatches : nearMatches;
  if (chosen.length === 0) return emptyResult;

  chosen.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.fromSession !== b.fromSession) return a.fromSession ? -1 : 1;
    return a.code.localeCompare(b.code, "en");
  });

  const limited       = chosen.slice(0, 15);
  const distinctVals  = new Set(limited.map(m => m.valueKey));
  const hasConflict   = distinctVals.size > 1;
  const autoApplicable = hasExact && !hasConflict && limited.length > 0;

  return {
    items:          limited,
    hasExact:       hasExact,
    hasConflict:    hasConflict,
    autoApplicable: autoApplicable,
    autoSuggestion: autoApplicable ? limited[0] : null
  };
}