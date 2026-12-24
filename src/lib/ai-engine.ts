import { getDb } from "@/lib/db";
import { DEFAULT_SITE_CONFIG, ensureSeeded } from "@/lib/seed";
import { calculateFreightQuote, type PricingRuleConfig } from "@/lib/pricing";
import { SERVICES_CATALOG } from "@/lib/services-data";
import { queryTruckListings } from "@/lib/truck-listings";
import type { Lang } from "@/lib/i18n";

export interface AiKnowledgeEntry {
  id: number;
  topic_key: string;
  category: string;
  keywords: string;
  question_en: string;
  question_tr: string;
  question_ru: string;
  answer_en: string;
  answer_tr: string;
  answer_ru: string;
  cta_label: string | null;
  cta_href: string | null;
  priority: number;
  is_active: number;
  hit_count: number;
  updated_at: string;
}

export interface AiChatLogEntry {
  id: number;
  lang: string;
  user_message: string;
  bot_reply: string;
  matched_topic: string | null;
  response_mode: string;
  was_helpful: number | null;
  created_at: string;
}

const DEFAULT_KNOWLEDGE_SEED = [
  {
    topic_key: "greeting_help",
    category: "general",
    keywords: "merhaba,selam,hello,hi,hey,привет,здравствуйте,kimsin,ne yapabilirsin,neler yapabilirsin,help,yardım,yardim,помощь",
    question_en: "What can Turan Union AI Assistant help with?",
    question_tr: "Turan Union Yapay Zeka Asistanı neler yapabilir?",
    question_ru: "Чем может помочь ИИ-ассистент Turan Union?",
    answer_en:
      "Hello! I'm the Turan Union Logistics Assistant. I operate exclusively for US domestic freight and can:\n• Calculate Standard, Express & Priority US freight rates (e.g. \"950 miles, 32,000 lbs reefer\")\n• Look up an active US shipment tracking ID\n• List active inventory in Trucks for Sale\n• Guide you to CDL-A Driver Careers, 48-state coverage, and Dispatch.",
    answer_tr:
      "Merhaba! Ben Turan Union Lojistik Asistanıyım. Yalnızca ABD içi taşımacılıkta hizmet veriyoruz; size şu konularda anında yardımcı olabilirim:\n• Navlun fiyat ve CO₂ tahmini (örn. \"1200 mil, 30000 lb frigo fiyat\")\n• Sevkiyat takip numarası sorgulama\n• Satılık Trucklar listesindeki aktif çekicileri listeleme\n• Şoför iş başvurusu (CDL-A), ABD 48 eyalet kapsamı ve iletişim bilgileri.",
    answer_ru:
      "Здравствуйте! Я ИИ-ассистент Turan Union Logistics (внутренние перевозки исключительно по США). Я помогу вам:\n• Рассчитать ориентировочную стоимость и CO₂ (напр. \"950 миль 30000 фунтов\")\n• Проверить активный номер отслеживания груза по США\n• Показать актуальные тягачи в разделе «Грузовики на продажу»\n• Подсказать по вакансиям водителей CDL-A и доставке по 48 штатам США.",
    cta_label: "Get a Free Quote",
    cta_href: "/quote",
    priority: 40,
  },
  {
    topic_key: "driver_careers",
    category: "driver_careers",
    keywords: "sofor,şoför,driver,kariyer,basvuru,başvuru,is basvurusu,iş başvurusu,cdl,maas,maaş,sürücü,surucu,водитель,работа,вакансия",
    question_en: "How can I apply as a CDL driver?",
    question_tr: "Şoför iş başvurusu nasıl yapılır ve şartlar nelerdir?",
    question_ru: "Как подать заявку на работу водителем CDL-A?",
    answer_en:
      "We are actively hiring experienced Class-A CDL OTR and Regional drivers for US domestic dry van, flatbed, and reefer lanes across the 48 continental states. Submit your online application with CDL details and experience directly on our Driver Careers page — our recruiting & safety team reviews every submission promptly.",
    answer_tr:
      "ABD içi 48 eyalet dry van, flatbed ve frigo (reefer) hatları için deneyimli Class-A CDL uzun yol ve bölgesel tır şoförleri arıyoruz. Ehliyet ve deneyim bilgilerinizi tek adımda online başvuru formumuzdan iletebilirsiniz; insan kaynakları ve güvenlik ekibimiz tüm başvuruları değerlendirir.",
    answer_ru:
      "Мы принимаем заявки от водителей Class-A CDL на внутренние маршруты по 48 штатам США (Dry Van, Flatbed и Reefer). Заполните онлайн-анкету на странице карьеры водителей — наш отдел безопасности оперативно рассмотрит заявку.",
    cta_label: "Apply as a Driver",
    cta_href: "/careers/driver",
    priority: 85,
  },
  {
    topic_key: "us_domestic_coverage",
    category: "company_policy",
    keywords: "customs,border,gumruk,gümrük,sinir,sınır,canada,kanada,mexico,meksika,international,uluslararası,uluslararasi,usa,america,amerika,states,eyalet,таможня,граница,сша,штаты",
    question_en: "Do you operate only inside the United States or internationally?",
    question_tr: "Sadece ABD içinde mi çalışıyorsunuz, yurt dışı veya sınır ötesi taşıma var mı?",
    question_ru: "Вы работаете только внутри США или также за границей?",
    answer_en:
      "Turan Union Logistics operates strictly and exclusively within the United States (48 continental US states). We do NOT handle international, ocean/air, Canada, Mexico, or cross-border shipments. Our entire fleet focuses 100% on fast, reliable US interstate trucking.",
    answer_tr:
      "Turan Union Logistics yalnızca Amerika Birleşik Devletleri (kıta ABD'si 48 eyalet) içinde hizmet vermektedir. Sınır ötesi (Kanada/Meksika) veya uluslararası taşımacılık hizmetimiz yoktur. Tüm filomuz %100 ABD içi karayolu taşımacılığına odaklanır.",
    answer_ru:
      "Turan Union Logistics работает строго и исключительно на территории США (все 48 континентальных штатов). Международные и трансграничные перевозки (Канада/Мексика) не выполняются — мы на 100% специализируемся на внутренних автоперевозках по США.",
    cta_label: "View US Divisions",
    cta_href: "/services",
    priority: 88,
  },
  {
    topic_key: "carbon_epa",
    category: "company_policy",
    keywords: "carbon,karbon,co2,emission,emisyon,smartway,epa,cevre,çevre,sustainab,экология,выбросы",
    question_en: "How do you calculate shipment CO₂ emissions?",
    question_tr: "Gönderi karbon ayak izi (CO₂) nasıl hesaplanır?",
    question_ru: "Как рассчитываются выбросы CO₂ при перевозке?",
    answer_en:
      "Our Carbon Footprint Calculator uses EPA SmartWay heavy-duty diesel methodology (~0.1618 kg CO₂ per short-ton-mile) and displays corridor consolidation & aerodynamic reduction savings alongside every freight quote.",
    answer_tr:
      "Karbon Ayak İzi Hesaplayıcımız EPA SmartWay ağır ticari taşıma faktörünü (short-ton-mil başına ~0.1618 kg CO₂) kullanır ve her navlun teklifinde aerodinamik ile konsolidasyon tasarruf oranlarını gösterir.",
    answer_ru:
      "Калькулятор углеродного следа использует методику EPA SmartWay (~0.1618 кг CO₂ на тонно-милю) и сразу показывает потенциал снижения выбросов.",
    cta_label: "Open Carbon Calculator",
    cta_href: "/quote#carbon",
    priority: 75,
  },
  {
    topic_key: "services_ftl_ltl",
    category: "general",
    keywords: "ftl,ltl,pallet,palet,parsiyel,komple,reefer,frigo,warehouse,depo,expedited,acil,last mile,son kilometre,услуги,фура",
    question_en: "Which freight services (FTL, LTL, Reefer, Warehousing) do you offer?",
    question_tr: "FTL, LTL, Frigo ve Depolama dahil hangi hizmetleri sunuyorsunuz?",
    question_ru: "Какие логистические услуги вы предоставляете?",
    answer_en:
      "We operate 8 US-domestic freight divisions across all 48 continental states: Full Truckload (FTL), Less Than Truckload (LTL), Temperature-Controlled Reefer Freight, Flatbed & Step-Deck Freight, Expedited Shipping, Dedicated Fleet Services, Warehousing & Distribution, and Last-Mile Delivery. As a rule of thumb: use LTL for 1–12 pallets under 15,000 lbs, and FTL for 13+ pallets or strict dock appointments.",
    answer_tr:
      "Tamamı ABD içi 48 eyalette geçerli 8 uzman lojistik birimimiz bulunuyor: Komple Tır (FTL), Parsiyel (LTL), Isı Kontrollü Frigo (Reefer), Flatbed & Step-Deck, Hızlı/Ekspres Taşıma, Özel Filo, Depolama & Dağıtım ve Son Kilometre Teslimat. Özetle 1–12 palet (<15.000 lb) için LTL, 13+ palet veya zaman hassas yükler için FTL önerilir.",
    answer_ru:
      "Мы работаем исключительно внутри США по 8 направлениям: FTL (полная загрузка), LTL (сборные грузы), рефрижераторные перевозки, открытые платформы Flatbed/Step-Deck, срочная доставка, выделенный автопарк, складская логистика и «последняя миля».",
    cta_label: "View All 8 Services",
    cta_href: "/services",
    priority: 70,
  },
];

export function normalizeAiText(input: string): string {
  return input
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^\p{L}\p{N}\s.-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function detectQueryLanguage(message: string, fallbackLang?: string): Lang {
  if (/[а-яА-ЯёЁ]/.test(message)) return "ru";
  if (/[çğıöşüÇĞİÖŞÜ]/.test(message)) return "tr";

  const n = normalizeAiText(message);
  const trHints = ["merhaba", "selam", "fiyat", "teklif", "kargo", "sofor", "basvuru", "satilik", "iletisim", "nerede", "nedir", "ucret", "gumruk", "nasilsin", "yardim"];
  if (trHints.some((w) => n.split(" ").some((tok) => tok.startsWith(w)))) {
    return "tr";
  }

  if (fallbackLang === "tr" || fallbackLang === "ru" || fallbackLang === "en") {
    return fallbackLang;
  }
  return "en";
}

export function seedDefaultAiKnowledge(): void {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO ai_knowledge_base (
      topic_key, category, keywords, question_en, question_tr, question_ru,
      answer_en, answer_tr, answer_ru, cta_label, cta_href, priority, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  for (const item of DEFAULT_KNOWLEDGE_SEED) {
    stmt.run(
      item.topic_key,
      item.category,
      item.keywords,
      item.question_en,
      item.question_tr,
      item.question_ru,
      item.answer_en,
      item.answer_tr,
      item.answer_ru,
      item.cta_label,
      item.cta_href,
      item.priority
    );
  }
}

export function listAiKnowledge(): AiKnowledgeEntry[] {
  ensureSeeded();
  seedDefaultAiKnowledge();
  const db = getDb();
  return db
    .prepare("SELECT * FROM ai_knowledge_base ORDER BY is_active DESC, priority DESC, hit_count DESC, id DESC")
    .all() as unknown as AiKnowledgeEntry[];
}

export function listAiChatLogs(limit = 60): AiChatLogEntry[] {
  const db = getDb();
  return db.prepare("SELECT * FROM ai_chat_logs ORDER BY id DESC LIMIT ?").all(limit) as unknown as AiChatLogEntry[];
}

export function recordAiFeedback(logId: number, helpful: boolean): boolean {
  const db = getDb();
  const res = db
    .prepare("UPDATE ai_chat_logs SET was_helpful = ? WHERE id = ?")
    .run(helpful ? 1 : -1, logId);
  return res.changes > 0;
}

function scrubChatPii(text: string): string {
  return text
    .replace(/\b(?!(?:Turanunion\.logisticsinc@gmail\.com))[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[EMAIL_MASKED]")
    .replace(/\b(?!571[-.\s)]*622[-.\s]*6216)(?:\+?\d{1,3}[-.\s]?)?(?:\(\d{3}\)|\d{3})[-.\s]?\d{3}[-.\s]?\d{4}\b/g, "[PHONE_MASKED]")
    .replace(/\b(?:\d[ -]*?){13,16}\b/g, "[NUMBER_MASKED]");
}

function logChatTurn(lang: Lang, userMessage: string, botReply: string, matchedTopic: string | null, responseMode: string): number {
  try {
    const db = getDb();
    db.prepare("DELETE FROM ai_chat_logs WHERE created_at < datetime('now', '-90 days')").run();
    const res = db
      .prepare(
        "INSERT INTO ai_chat_logs (lang, user_message, bot_reply, matched_topic, response_mode) VALUES (?, ?, ?, ?, ?)"
      )
      .run(
        lang,
        scrubChatPii(userMessage).slice(0, 1000),
        scrubChatPii(botReply).slice(0, 3000),
        matchedTopic,
        responseMode
      );
    return Number(res.lastInsertRowid);
  } catch {
    return 0;
  }
}

function loadLiveSiteConfig(db: ReturnType<typeof getDb>) {
  const cfgRow = db.prepare("SELECT value_json FROM site_config WHERE key = 'main'").get() as { value_json: string } | undefined;
  if (!cfgRow) return DEFAULT_SITE_CONFIG;
  try {
    return { ...DEFAULT_SITE_CONFIG, ...JSON.parse(cfgRow.value_json) };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

export async function generateAiAssistantReply(opts: {
  message: string;
  uiLang?: string;
  history?: Array<{ role: "user" | "assistant"; text: string }>;
  skipLogging?: boolean;
}): Promise<{
  reply: string;
  mode: string;
  matchedTopic: string | null;
  lang: Lang;
  cta: { label: string; href: string } | null;
  logId: number;
}> {
  ensureSeeded();
  seedDefaultAiKnowledge();

  const prompt = opts.message.trim();
  const lang = detectQueryLanguage(prompt, opts.uiLang);
  const norm = normalizeAiText(prompt);
  const db = getDb();
  const site = loadLiveSiteConfig(db);

  const finish = (
    reply: string,
    mode: string,
    matchedTopic: string | null,
    cta: { label: string; href: string } | null = null
  ) => {
    const logId = opts.skipLogging ? 0 : logChatTurn(lang, prompt, reply, matchedTopic, mode);
    return { reply, mode, matchedTopic, lang, cta, logId };
  };

  // 1. Live Tracking Number Lookup (TU-XXXX-XXXXX)
  const trackMatch = prompt.match(/TU-\d{4}-\d{3,6}/i);
  if (trackMatch) {
    const tn = trackMatch[0].toUpperCase();
    const row = db
      .prepare(
        "SELECT tracking_number, status, current_location, estimated_delivery, origin_city, origin_state, dest_city, dest_state, data_source FROM shipments WHERE upper(tracking_number) = ?"
      )
      .get(tn) as Record<string, string> | undefined;

    if (row) {
      const reply =
        lang === "tr"
          ? `**${row.tracking_number}** numaralı gönderi (${row.origin_city}, ${row.origin_state} → ${row.dest_city}, ${row.dest_state}) şu anda **${row.current_location}** konumunda ve durumu **${row.status}**. Tahmini teslimat: **${row.estimated_delivery}**.\n(Kayıt tipi: \`${row.data_source}\` — canlı harita ve kilometre taşı detayları için Kargo Takip sayfasını açabilirsiniz.)`
          : lang === "ru"
            ? `Груз **${row.tracking_number}** (${row.origin_city}, ${row.origin_state} → ${row.dest_city}, ${row.dest_state}) сейчас находится в **${row.current_location}**, статус: **${row.status}**. Ориентировочная доставка: **${row.estimated_delivery}**.`
            : `Shipment **${row.tracking_number}** (${row.origin_city}, ${row.origin_state} → ${row.dest_city}, ${row.dest_state}) is currently **${row.status}** at **${row.current_location}**. Estimated delivery: **${row.estimated_delivery}** (\`${row.data_source}\`).`;
      return finish(reply, "turan_live_tracking", "tracking_lookup", {
        label: lang === "tr" ? "Haritada Takip Et" : lang === "ru" ? "Открыть карту груза" : "Open Route Map",
        href: `/tracking?number=${encodeURIComponent(row.tracking_number)}`,
      });
    }

    const notFound =
      lang === "tr"
        ? `**${tn}** takip numarası için aktif sevkiyat bulunamadı. Numaranızı kontrol edip tekrar deneyebilir veya Dispeç Masamıza (${site.contact.phone}) ulaşabilirsiniz.`
        : lang === "ru"
          ? `Активная отправка **${tn}** не найдена. Проверьте номер отслеживания или свяжитесь с диспетчером: ${site.contact.phone}.`
          : `No active shipment matched **${tn}**. Please verify your tracking number or contact Dispatch at ${site.contact.phone}.`;
    return finish(notFound, "turan_live_tracking", "tracking_not_found", {
      label: lang === "tr" ? "Takip Sayfasına Git" : lang === "ru" ? "Страница отслеживания" : "Go to Tracking",
      href: "/tracking",
    });
  }

  // 2. Live Trucks for Sale Inventory Lookup
  const truckKeywords = ["truck", "satilik", "cekici", "tir", "volvo", "freightliner", "peterbilt", "kenworth", "mack", "ilan", "тягач", "грузовик", "продаж"];
  if (
    truckKeywords.some((kw) => norm.includes(kw)) &&
    !norm.includes("sofor") &&
    !norm.includes("driver") &&
    !norm.includes("basvuru")
  ) {
    const listings = queryTruckListings({ status: "active" });
    const brandFilter = ["volvo", "freightliner", "peterbilt", "kenworth", "mack"].find((b) => norm.includes(b));
    const filtered = brandFilter
      ? listings.filter((l) => l.make.toLowerCase().includes(brandFilter) || l.title.toLowerCase().includes(brandFilter))
      : listings;

    if (filtered.length > 0) {
      const top = filtered.slice(0, 3);
      const lines = top
        .map(
          (t) =>
            `• **${t.year} ${t.make} ${t.model}** — **$${t.price_usd.toLocaleString()}** · ${t.mileage.toLocaleString()} mi · ${t.location}`
        )
        .join("\n");
      const reply =
        lang === "tr"
          ? `**Satılık Trucklar** envanterimizde şu anda ${filtered.length} aktif ilan bulunuyor:\n${lines}\n\nTüm fotoğraf ve teknik detayları Satılık Trucklar sayfasında inceleyebilirsiniz.`
          : lang === "ru"
            ? `В разделе **Грузовики на продажу** доступно ${filtered.length} объявлений:\n${lines}`
            : `We currently have **${filtered.length}** active truck listing(s) in **Trucks for Sale**:\n${lines}\n\nClick below to inspect full specs, photos, and seller desk contact.`;
      return finish(reply, "turan_truck_sales_db", "truck_sales_inventory", {
        label: lang === "tr" ? "Satılık Truckları Gör" : lang === "ru" ? "Открыть каталог" : "Browse Trucks for Sale",
        href: top.length === 1 ? `/trucks-for-sale/${top[0].slug}` : "/trucks-for-sale",
      });
    }

    const emptyReply =
      lang === "tr"
        ? brandFilter && listings.length > 0
          ? `Şu anda aktif listede **${brandFilter.toUpperCase()}** markalı araç yok, ancak toplam **${listings.length}** aktif truck ilanı mevcut. Tüm listeyi Satılık Trucklar sayfasında görebilirsiniz.`
          : `Şu anda **Satılık Trucklar** envanterimizde aktif yayınlanmış ilan bulunmamaktadır. Yeni çekici eklendiğinde ilan sayfamız otomatik güncellenir; filo alım talebiniz için Satış Masamıza (${site.contact.phone}) ulaşabilirsiniz.`
        : lang === "ru"
          ? `На данный момент в каталоге **Грузовики на продажу** нет активных объявлений${brandFilter ? ` по марке ${brandFilter.toUpperCase()}` : ""}. Вы можете оставить запрос отделу продаж: ${site.contact.phone}.`
          : `There are currently no active listings matching your filter in **Trucks for Sale**. Check the catalog page for updates or reach our Fleet Sales Desk at ${site.contact.phone}.`;
    return finish(emptyReply, "turan_truck_sales_db", "truck_sales_inventory", {
      label: lang === "tr" ? "Satılık Trucklar Sayfası" : lang === "ru" ? "Каталог тягачей" : "Browse Trucks for Sale",
      href: "/trucks-for-sale",
    });
  }

  // 3. Multi-Lingual Freight Tariff & Quote Calculator (supports mi/km and lbs/kg/ton)
  const quoteWords = ["cost", "price", "quote", "rate", "estimate", "fiyat", "teklif", "ucret", "hesapla", "maliyet", "ne kadar", "цена", "стоимость", "расчет", "сколько"];
  const hasDistanceNum = /(\d{2,5})\s*(mi|mile|miles|mil|km|миль|км)/i.test(prompt);
  if (hasDistanceNum || quoteWords.some((w) => norm.includes(w))) {
    const kmMatch = prompt.match(/(\d{2,5})\s*(km|км)/i);
    const miMatch = prompt.match(/(\d{2,5})\s*(mi|mile|miles|mil|миль)/i);
    const kgMatch = prompt.match(/(\d{2,6})\s*(kg|кг)/i);
    const lbMatch = prompt.match(/(\d{2,6})\s*(lb|lbs|pound|фунт)/i);

    const miles = miMatch ? Number(miMatch[1]) : kmMatch ? Math.max(25, Math.round(Number(kmMatch[1]) * 0.621371)) : 800;
    const lbs = lbMatch ? Number(lbMatch[1]) : kgMatch ? Math.round(Number(kgMatch[1]) * 2.20462) : 26000;

    const rules = db.prepare("SELECT * FROM pricing_rules WHERE rule_key = 'default_north_america'").get() as unknown as PricingRuleConfig;
    const isReefer = norm.includes("reefer") || norm.includes("cold") || norm.includes("frigo") || norm.includes("soguk");
    const isHazmat = norm.includes("hazmat") || norm.includes("tehlikeli");
    const est = calculateFreightQuote(
      {
        distanceMiles: miles,
        weightLbs: lbs,
        equipmentType: isReefer ? "reefer" : norm.includes("ltl") || norm.includes("parsiyel") ? "ltl_pallet" : "dry_van",
        cargoType: isHazmat ? "hazmat" : isReefer ? "refrigerated" : "general",
        urgency: norm.includes("priority") || norm.includes("acil") ? "priority" : norm.includes("express") || norm.includes("ekspres") ? "express" : "standard",
      },
      rules
    );

    const reply =
      lang === "tr"
        ? `Güncel tarife kurallarımıza göre (**${miles.toLocaleString()} mil**, **${lbs.toLocaleString()} lbs**${isReefer ? ", Frigo" : ""}) tahmini navlun seçenekleri:\n• **Standard:** ~$${est.comparisons[0].estimatedCost.toLocaleString()} (${est.comparisons[0].transitDays})\n• **Express:** ~$${est.comparisons[1].estimatedCost.toLocaleString()} (${est.comparisons[1].transitDays})\n• **Priority Team:** ~$${est.comparisons[2].estimatedCost.toLocaleString()} (${est.comparisons[2].transitDays})\nTahmini emisyon: **${est.co2Breakdown.standardCo2Kg} kg CO₂** (SmartWay optimizasyonu ile ${est.co2Breakdown.optimizedCo2Kg} kg).\n\n⚠️ **ÖNEMLİ FİYAT BİLGİLENDİRMESİ!**\n**GÖSTERİLEN FİYATLAR TAHMİNİDİR VE EN GÜNCEL PİYASA FİYATLARINI YANSITMAYABİLİR. NİHAİ VE GÜNCEL TAŞIMA ÜCRETİNİ ÖĞRENMEK İÇİN LÜTFEN ŞİRKETİMİZİN YETKİLİ TEMSİLCİLERİYLE DOĞRUDAN İLETİŞİME GEÇİNİZ. NİHAİ FİYAT YALNIZCA ŞİRKET YETKİLİLERİMİZ TARAFINDAN ONAYLANDIKTAN SONRA KESİNLEŞİR.**\n**RESMÎ İLETİŞİM BİLGİLERİ:**\nTelefon: +1 571 622 6216 | E-posta: Turanunion.logisticsinc@gmail.com`
        : lang === "ru"
          ? `По действующим тарифам (**${miles.toLocaleString()} миль**, **${lbs.toLocaleString()} lbs**):\n• **Standard:** ~$${est.comparisons[0].estimatedCost.toLocaleString()} (${est.comparisons[0].transitDays})\n• **Express:** ~$${est.comparisons[1].estimatedCost.toLocaleString()} (${est.comparisons[1].transitDays})\n• **Priority:** ~$${est.comparisons[2].estimatedCost.toLocaleString()} (${est.comparisons[2].transitDays})\nВыбросы: **${est.co2Breakdown.standardCo2Kg} кг CO₂**.\n\n⚠️ **ВАЖНАЯ ИНФОРМАЦИЯ О СТОИМОСТИ!**\n**УКАЗАННЫЕ ЦЕНЫ ЯВЛЯЮТСЯ ОРИЕНТИРОВОЧНЫМИ И ОКОНЧАТЕЛЬНО УТВЕРЖДАЮТСЯ ТОЛЬКО УПОЛНОМОЧЕННЫМИ ПРЕДСТАВИТЕЛЯМИ КОМПАНИИ.**\nТЕЛЕФОН: +1 571 622 6216 | E-MAIL: Turanunion.logisticsinc@gmail.com`
          : `Based on our live tariff rules (**${miles.toLocaleString()} mi**, **${lbs.toLocaleString()} lbs**):\n• **Standard Freight:** ~$${est.comparisons[0].estimatedCost.toLocaleString()} (${est.comparisons[0].transitDays})\n• **Express Direct:** ~$${est.comparisons[1].estimatedCost.toLocaleString()} (${est.comparisons[1].transitDays})\n• **Priority Team:** ~$${est.comparisons[2].estimatedCost.toLocaleString()} (${est.comparisons[2].transitDays})\nEstimated footprint: **${est.co2Breakdown.standardCo2Kg} kg CO₂** (${est.co2Breakdown.optimizedCo2Kg} kg optimized).\n\n⚠️ **IMPORTANT PRICING NOTICE!**\n**DISPLAYED PRICES ARE ESTIMATES ONLY AND MAY NOT REFLECT CURRENT MARKET RATES. FINAL BINDING PRICING IS APPROVED EXCLUSIVELY BY AUTHORIZED COMPANY REPRESENTATIVES. PLEASE CONTACT US DIRECTLY.**\n**OFFICIAL CONTACT:** PHONE: +1 571 622 6216 | EMAIL: Turanunion.logisticsinc@gmail.com`;

    return finish(reply, "turan_tariff_calculator", "freight_quote", {
      label: lang === "tr" ? "Resmi PDF Teklif Oluştur" : lang === "ru" ? "Рассчитать PDF-предложение" : "Generate PDF Quote",
      href: "/quote",
    });
  }

  // 4. Company Contact & Dispatch Desk (Real site_config data)
  const contactWords = ["contact", "phone", "email", "address", "iletisim", "telefon", "adres", "ofis", "numara", "ulasma", "konum", "контакт", "телефон", "адрес"];
  if (contactWords.some((w) => norm.includes(w))) {
    const reply =
      lang === "tr"
        ? `**${site.brandName}** 7/24 Dispatch ve Müşteri Masası iletişim bilgileri:\n• **Telefon:** ${site.contact.phone}\n• **E-posta:** ${site.contact.email}\n• **Merkez Adres:** ${site.contact.hqAddress}`
        : lang === "ru"
          ? `Контакты диспетчерской службы **${site.brandName}** (24/7):\n• **Телефон:** ${site.contact.phone}\n• **E-mail:** ${site.contact.email}\n• **Офис:** ${site.contact.hqAddress}`
          : `Reach **${site.brandName}** Dispatch 24/7:\n• **Phone:** ${site.contact.phone}\n• **Email:** ${site.contact.email}\n• **HQ:** ${site.contact.hqAddress}`;
    return finish(reply, "turan_site_config", "company_contact", {
      label: lang === "tr" ? "İletişim Formu Aç" : lang === "ru" ? "Открыть контакты" : "Open Contact Desk",
      href: "/contact",
    });
  }

  // 5. Admin-Trained Knowledge Base Retrieval
  const kbRows = db
    .prepare("SELECT * FROM ai_knowledge_base WHERE is_active = 1 ORDER BY priority DESC, id ASC")
    .all() as unknown as AiKnowledgeEntry[];

  let bestRule: AiKnowledgeEntry | null = null;
  let bestScore = 0;

  for (const row of kbRows) {
    const kws = row.keywords
      .split(",")
      .map((k) => normalizeAiText(k))
      .filter(Boolean);
    let matches = 0;
    for (const kw of kws) {
      if (kw.includes(" ") ? norm.includes(kw) : norm.split(" ").some((tok) => tok === kw || (kw.length >= 4 && tok.startsWith(kw)))) {
        matches += 1;
      }
    }
    if (matches > 0) {
      const score = matches * 25 + row.priority;
      if (score > bestScore) {
        bestScore = score;
        bestRule = row;
      }
    }
  }

  if (bestRule) {
    db.prepare("UPDATE ai_knowledge_base SET hit_count = hit_count + 1 WHERE id = ?").run(bestRule.id);
    const reply = lang === "tr" ? bestRule.answer_tr : lang === "ru" ? bestRule.answer_ru : bestRule.answer_en;
    const cta = bestRule.cta_href && bestRule.cta_label ? { label: bestRule.cta_label, href: bestRule.cta_href } : null;
    return finish(reply, "turan_trained_kb", bestRule.topic_key, cta);
  }

  // 6. Optional Live LLM Fallback (Gemini or OpenAI) grounded in trained KB
  const kbContext = kbRows
    .map((k) => `[${k.topic_key}] EN: ${k.answer_en} | TR: ${k.answer_tr}`)
    .join("\n");

  if (process.env.GEMINI_API_KEY) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [
                {
                  text: `You are Turan Union Logistics Inc AI Assistant. Respond concisely in ${lang === "tr" ? "Turkish" : lang === "ru" ? "Russian" : "English"}. Ground answers strictly in company facts below and never invent USDOT numbers or unverified statistics.\nDispatch phone: ${site.contact.phone}, Email: ${site.contact.email}\nServices: ${SERVICES_CATALOG.map((s) => s.title).join(", ")}\nTrained KB:\n${kbContext}`,
                },
              ],
            },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
          }),
          signal: AbortSignal.timeout(12_000),
        }
      );
      if (res.ok) {
        const json = (await res.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
        const txt = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (txt) return finish(txt, "gemini_api_grounded", "llm_grounded");
      }
    } catch {
      // fall through gracefully
    }
  }

  if (process.env.AI_API_KEY) {
    try {
      const apiRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.AI_API_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.AI_MODEL || "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `You are the Turan Union Logistics Enterprise AI Assistant. Reply in ${lang}. Grounded KB:\n${kbContext}`,
            },
            ...(opts.history || []).slice(-4).map((m) => ({ role: m.role, content: m.text })),
            { role: "user", content: prompt },
          ],
          temperature: 0.3,
        }),
        signal: AbortSignal.timeout(12_000),
      });
      if (apiRes.ok) {
        const json = (await apiRes.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const answer = json.choices?.[0]?.message?.content;
        if (answer) return finish(answer, "openai_api_grounded", "llm_grounded");
      }
    } catch {
      // fall through cleanly
    }
  }

  // 7. Honest Multi-Lingual Fallback (Logged as 'unanswered' for Admin 1-click Training!)
  const fallback =
    lang === "tr"
      ? `Bu soruyu ekibimize ve eğitim merkezimize not ettim. Şu an size şu konularda anında yardımcı olabilirim:\n1. **Navlun Hesaplama:** *"1200 mil, 30000 lb frigo fiyat"*\n2. **Kargo Takibi:** Sevkiyat takip numaranızı doğrudan yazın\n3. **Satılık Trucklar:** *"Satılık çekici tır var mı?"*\n4. **Şoför İş Başvurusu** ve **7/24 İletişim** (${site.contact.phone}).`
      : lang === "ru"
        ? `Я передал этот вопрос в журнал обучения. Сейчас я могу сразу помочь с:\n1. Расчётом стоимости: *"950 миль 30000 фунтов"*\n2. Проверкой груза: введите номер отслеживания\n3. Каталогом тягачей, вакансиями CDL-A и контактами (${site.contact.phone}).`
        : `I've logged this question for dispatcher training. Meanwhile, ask me to:\n1. Estimate US freight rates & CO₂ (e.g. *"950 miles, 32,000 lbs reefer"*)\n2. Track a US shipment by entering your tracking number\n3. Check **Trucks for Sale**, **CDL-A Driver Careers**, or **48-State US Coverage**.`;

  return finish(fallback, "turan_fallback_logged", "unanswered", {
    label: lang === "tr" ? "İletişim Masasına Yaz" : lang === "ru" ? "Связаться с диспетчером" : "Contact Dispatch",
    href: "/contact",
  });
}
