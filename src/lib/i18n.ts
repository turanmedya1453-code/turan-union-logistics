export type Lang = "en" | "tr" | "ru";

export interface TranslationEntry {
  tr: string;
  ru: string;
}

export const DICT: Record<string, TranslationEntry> = {
  // Brand & Top Bar
  "24/7 US Nationwide Interstate Dispatch Desk": {
    tr: "7/24 ABD İçi Eyaletler Arası Dispeç Masası",
    ru: "Круглосуточная диспетчерская по всем штатам США",
  },
  "24/7 North American & Cross-Border Dispatch Desk": {
    tr: "7/24 ABD İçi Eyaletler Arası Dispeç Masası",
    ru: "Круглосуточная диспетчерская по всем штатам США",
  },
  "ELD & Carrier API Ready": {
    tr: "ELD ve Taşıyıcı API Hazır",
    ru: "Готовность к ELD и API перевозчиков",
  },
  "Driver Portal": { tr: "Sürücü Portalı", ru: "Портал водителя" },
  "Customer Login": { tr: "Müşteri Girişi", ru: "Вход для клиентов" },
  "Enterprise Logistics": { tr: "Kurumsal Lojistik", ru: "Корпоративная логистика" },
  "US Domestic Logistics": { tr: "ABD İçi Lojistik", ru: "Логистика по США" },
  "International Logistics": { tr: "ABD İçi Lojistik", ru: "Логистика по США" },

  // Navigation
  "Home": { tr: "Ana Sayfa", ru: "Главная" },
  "About Us": { tr: "Hakkımızda", ru: "О компании" },
  "Our Services": { tr: "Hizmetlerimiz", ru: "Услуги" },
  "Our Services (All 8 Divisions)": { tr: "Hizmetlerimiz (8 Ana Birim)", ru: "Наши услуги (8 направлений)" },
  "Shipment Tracking": { tr: "Kargo Takip", ru: "Отслеживание грузов" },
  "Get a Quote": { tr: "Teklif Al", ru: "Рассчитать стоимость" },
  "Fleet": { tr: "Filo", ru: "Автопарк" },
  "Driver Careers": { tr: "Sürücü Kariyeri", ru: "Карьера водителя" },
  "Logistics News": { tr: "Lojistik Haberleri", ru: "Новости логистики" },
  "Contact": { tr: "İletişim", ru: "Контакты" },
  "Track Load": { tr: "Yük Takip Et", ru: "Отследить груз" },
  "Get a Free Quote": { tr: "Ücretsiz Teklif Al", ru: "Получить расчёт" },
  "Driver Login": { tr: "Sürücü Girişi", ru: "Вход для водителей" },

  // Footer
  "Enterprise US domestic freight transportation, interstate fleet coordination, and real-time logistics intelligence built on safety, transparency, and operational precision.": {
    tr: "Güvenlik, şeffaflık ve operasyonel hassasiyet üzerine kurulu ABD içi kurumsal yük taşımacılığı, eyaletler arası filo koordinasyonu ve gerçek zamanlı lojistik zekası.",
    ru: "Корпоративные грузоперевозки по США, межштатная координация автопарка и логистическая аналитика в реальном времени на базе безопасности, прозрачности и операционной точности.",
  },
  "Authority & DOT Profile Placeholder Ready": {
    tr: "Yetki ve DOT Profil Alanı Hazır",
    ru: "Раздел лицензий и профиля DOT готов",
  },
  "Freight Services": { tr: "Nakliye Hizmetleri", ru: "Грузовые услуги" },
  "Platform & Portals": { tr: "Platform ve Portallar", ru: "Платформа и порталы" },
  "Operations & Legal": { tr: "Operasyon ve Yasal", ru: "Операции и правовая информация" },
  "Shipment Tracking & Route Map": { tr: "Kargo Takip ve Rota Haritası", ru: "Отслеживание и карта маршрута" },
  "Smart Freight Calculator & PDF Quote": { tr: "Akıllı Navlun Hesaplayıcı ve PDF Teklif", ru: "Калькулятор фрахта и PDF-расчёт" },
  "Modern Fleet & Equipment": { tr: "Modern Filo ve Ekipmanlar", ru: "Современный автопарк и техника" },
  "Driver Careers (CDL-A)": { tr: "Sürücü Kariyeri (CDL-A)", ru: "Вакансии водителей (CDL-A)" },
  "Logistics News & Insights": { tr: "Lojistik Haberleri ve Analizler", ru: "Новости и аналитика логистики" },
  "Customer Portal Login": { tr: "Müşteri Portalı Girişi", ru: "Вход в портал клиента" },
  "Driver Mobile Portal Login": { tr: "Mobil Sürücü Portalı Girişi", ru: "Вход в мобильный портал водителя" },
  "Dispatch Desk & Direct Line": {
    tr: "Dispeç ve Doğrudan İletişim Hattı",
    ru: "Диспетчерская и прямая линия",
  },
  "Headquarters Address": {
    tr: "Şirket Merkez Adresi",
    ru: "Адрес главного офиса",
  },
  "1912 Columbia Pike Apt 3, Arlington, VA 22204": {
    tr: "1912 Columbia Pike Apt 3, Arlington, VA 22204",
    ru: "1912 Columbia Pike Apt 3, Arlington, VA 22204",
  },
  "Privacy Policy": { tr: "Gizlilik Politikası", ru: "Политика конфиденциальности" },
  "Terms & Conditions": { tr: "Kullanım Koşulları", ru: "Условия использования" },
  "Contact Desk": { tr: "İletişim Masası", ru: "Связаться с нами" },
  "Turan Union Logistics. All rights reserved.": {
    tr: "Turan Union Logistics. Tüm hakları saklıdır.",
    ru: "Turan Union Logistics. Все права защищены.",
  },
  "GDPR-conscious architecture · Real-time API & ELD telematics integration ready": {
    tr: "KVKK/GDPR uyumlu mimari · Gerçek zamanlı API ve ELD telematik entegrasyonuna hazır",
    ru: "Архитектура с учётом GDPR · Готовность к интеграции с API и телематикой ELD",
  },

  // Homepage Hero
  "ENTERPRISE FREIGHT & SUPPLY CHAIN PLATFORM": {
    tr: "KURUMSAL NAKLİYE VE TEDARİK ZİNCİRİ PLATFORMU",
    ru: "КОРПОРАТИВНАЯ ПЛАТФОРМА ГРУЗОПЕРЕВОЗОК И ЛОГИСТИКИ",
  },
  "Moving Your Business Forward.": {
    tr: "İşinizi İleriye Taşıyoruz.",
    ru: "Двигаем ваш бизнес вперёд.",
  },
  "Reliable Freight. Intelligent Logistics. Coast-to-Coast USA.": {
    tr: "Güvenilir Taşımacılık. Akıllı Lojistik. ABD Genelinde Hizmet.",
    ru: "Надёжные грузы. Интеллектуальная логистика. По всей территории США.",
  },
  "Reliable Freight. Intelligent Logistics. Global Connections.": {
    tr: "Güvenilir Taşımacılık. Akıllı Lojistik. ABD Genelinde Hizmet.",
    ru: "Надёжные грузы. Интеллектуальная логистика. По всей территории США.",
  },
  "Enter Tracking ID (e.g. TU-2026-XXXXX)": {
    tr: "Takip Numarası Girin (örn. TU-2026-XXXXX)",
    ru: "Введите трек-номер (напр. TU-2026-XXXXX)",
  },
  "Track Shipment": { tr: "Kargoyu Takip Et", ru: "Отследить груз" },
  "Track Your Shipment": { tr: "Kargonuzu Takip Edin", ru: "Отследить ваш груз" },
  "Instant PDF Quotes": { tr: "Anında PDF Teklifler", ru: "Мгновенные PDF-расчёты" },
  "Digital BOL & POD Center": { tr: "Dijital Konşimento ve Teslimat Merkezi", ru: "Цифровой центр BOL и POD" },
  "48-State US Coverage": { tr: "48 Eyalette ABD İçi Hizmet", ru: "Покрытие 48 штатов США" },
  "Replay Arrival": { tr: "Gelişi Tekrar Oynat", ru: "Повторить прибытие" },
  "Corridor Intelligence": { tr: "Koridor Zekası", ru: "Аналитика коридора" },
  "Unit Positioned": { tr: "Araç Konumlandı", ru: "Тягач на позиции" },
  "All 48 US Continental Lanes": {
    tr: "Tüm Kıta ABD 48 Eyalet Hatları",
    ru: "Все 48 континентальных штатов США",
  },
  "North American & Cross-Border Lanes": {
    tr: "Tüm Kıta ABD 48 Eyalet Hatları",
    ru: "Все 48 континентальных штатов США",
  },
  "Live milestone tracking, EPA CO₂ analytics, and digital POD verification.": {
    tr: "Canlı aşama takibi, EPA CO₂ analizi ve dijital teslimat (POD) doğrulaması.",
    ru: "Отслеживание этапов, расчёт CO₂ по стандарту EPA и цифровая верификация POD.",
  },

  // Animated Counters
  "Trucks on Road": { tr: "Yoldaki Tırlar", ru: "Грузовиков в пути" },
  "Deliveries Completed": { tr: "Tamamlanan Teslimatlar", ru: "Выполненных доставок" },
  "Miles Covered": { tr: "Kat Edilen Mil", ru: "Пройдено миль" },
  "Customer Satisfaction": { tr: "Müşteri Memnuniyeti", ru: "Удовлетворённость клиентов" },
  "Fleet Capacity Placeholder (ELD Sync Ready)": {
    tr: "Filo Kapasitesi Alanı (ELD Senkronizasyonuna Hazır)",
    ru: "Показатель вместимости парка (готов к синхронизации ELD)",
  },
  "Historical Benchmark Placeholder": {
    tr: "Tarihsel Referans Alanı",
    ru: "Исторический ориентир (шаблон)",
  },
  "Corridor Telemetry Placeholder": {
    tr: "Koridor Telemetri Alanı",
    ru: "Телеметрия коридоров (шаблон)",
  },
  "SLA Target Benchmark Placeholder": {
    tr: "SLA Hedef Referans Alanı",
    ru: "Целевой уровень SLA (шаблон)",
  },

  // Truck Corridor Animation
  "Precision Arrival & Dock Motion": {
    tr: "Hassas Varış ve Peron Yanaşma Animasyonu",
    ru: "Точное прибытие и постановка к рампе",
  },
  "Class-8 Corridor Dispatch to Terminal Bay": {
    tr: "Class-8 Tırın Koridordan Terminal Peronuna Yanaşması",
    ru: "Прибытие тягача Class-8 с магистрали на терминальную рампу",
  },
  "Arrived & Docked": { tr: "Geldi ve Perona Yanaştı", ru: "Прибыл и пристыкован" },
  "Air-Braking...": { tr: "Havalı Frenleme...", ru: "Пневматическое торможение..." },
  "Highway Cruise": { tr: "Otoyol Seyri", ru: "Движение по трассе" },
  "Approaching Terminal": { tr: "Terminale Yaklaşıyor", ru: "Подъезд к терминалу" },

  // Competitive Advantage Features
  "Enterprise Logistics Intelligence": {
    tr: "Kurumsal Lojistik Zekası",
    ru: "Корпоративный логистический интеллект",
  },
  "Built Beyond Traditional Freight Brokering.": {
    tr: "Geleneksel Nakliye Aracılığının Ötesinde Tasarlandı.",
    ru: "Создано за пределами классического экспедирования.",
  },
  "Every customer and dispatch workflow is engineered for speed, tariff transparency, and measurable supply chain performance.": {
    tr: "Her müşteri ve dispeç iş akışı; hız, tarife şeffaflığı ve ölçülebilir tedarik zinciri performansı için tasarlanmıştır.",
    ru: "Каждый процесс для клиента и диспетчера спроектирован ради скорости, прозрачности тарифов и измеримой эффективности цепочки поставок.",
  },
  "Smart Freight Calculator": { tr: "Akıllı Navlun Hesaplayıcı", ru: "Умный калькулятор фрахта" },
  "Instant rate estimation across Standard, Express, and Priority tiers using configurable tariff rules.": {
    tr: "Yapılandırılabilir tarife kurallarıyla Standard, Express ve Priority seviyelerinde anında fiyat tahmini.",
    ru: "Мгновенный расчёт ставок для тарифов Standard, Express и Priority по настраиваемым правилам.",
  },
  "Interactive Route Intelligence": { tr: "İnteraktif Rota Zekası", ru: "Интерактивная маршрутная аналитика" },
  "Corridor distance, travel duration, checkpoint visibility, and disruption feed readiness.": {
    tr: "Koridor mesafesi, seyahat süresi, kontrol noktası görünürlüğü ve kesinti akışı hazır altyapısı.",
    ru: "Расстояние маршрута, время в пути, контрольные точки и готовность к потоку дорожных инцидентов.",
  },
  "PDF Quote & Document Center": { tr: "PDF Teklif ve Belge Merkezi", ru: "PDF-расчёты и центр документов" },
  "Download formatted PDF quotations and manage Bills of Lading, PODs, and invoices online.": {
    tr: "Formatlı PDF teklifleri indirin; konşimento (BOL), teslimat kanıtı (POD) ve faturaları çevrimiçi yönetin.",
    ru: "Скачивайте оформленные PDF-расчёты и управляйте коносаментами (BOL), POD и счетами онлайн.",
  },
  "Carbon Footprint Analytics": { tr: "Karbon Ayak İzi Analizi", ru: "Аналитика углеродного следа" },
  "EPA SmartWay CO₂ estimates per shipment with aerodynamic and consolidation reduction paths.": {
    tr: "Aerodinamik ve yük birleştirme tasarruf önerileriyle gönderi başına EPA SmartWay CO₂ hesaplaması.",
    ru: "Расчёт выбросов CO₂ по EPA SmartWay для каждой отправки с рекомендациями по снижению.",
  },
  "Delivery Performance KPIs": { tr: "Teslimat Performans KPI'ları", ru: "KPI эффективности доставки" },
  "Track on-time delivery rates, average transit metrics, and lane history in your Customer Portal.": {
    tr: "Müşteri Portalınızdan zamanında teslimat oranlarını, ortalama transit sürelerini ve hat geçmişini izleyin.",
    ru: "Отслеживайте процент своевременных доставок, среднее время в пути и историю маршрутов в портале клиента.",
  },
  "24/7 AI Logistics Assistant": { tr: "7/24 Yapay Zeka Lojistik Asistanı", ru: "ИИ-ассистент логистики 24/7" },
  "Instant answers on rate estimates, FTL vs. LTL sizing, US interstate coverage, and load lookups.": {
    tr: "Fiyat tahminleri, FTL/LTL seçimi, ABD eyaletler arası kapsam ve yük sorgulama konularında anında yanıtlar.",
    ru: "Мгновенные ответы по расчёту ставок, выбору FTL/LTL, маршрутам по США и статусу грузов.",
  },
  "Mobile Driver POD Portal": { tr: "Mobil Sürücü POD Portalı", ru: "Мобильный портал водителя POD" },
  "Drivers capture digital recipient signatures, photos, and permission-gated location updates.": {
    tr: "Sürücüler dijital alıcı imzası, teslimat fotoğrafı ve izin tabanlı konum güncellemeleri gönderir.",
    ru: "Водители фиксируют цифровую подпись получателя, фото и передают геопозицию только с разрешения.",
  },
  "Authenticated webhook architecture ready for Samsara, Motive, and enterprise ERP integration.": {
    tr: "Samsara, Motive ve kurumsal ERP entegrasyonu için kimlik doğrulamalı webhook mimarisi.",
    ru: "Защищённая webhook-архитектура для интеграции с Samsara, Motive и корпоративными ERP.",
  },
  "Explore module": { tr: "Modülü incele", ru: "Открыть модуль" },

  // Services Showcase
  "Comprehensive Freight Divisions": { tr: "Kapsamlı Nakliye Birimleri", ru: "Комплексные грузовые подразделения" },
  "Eight Specialized Logistics Solutions.": { tr: "Sekiz Uzmanlaşmış Lojistik Çözümü.", ru: "Восемь специализированных логистических решений." },
  "View All Services": { tr: "Tüm Hizmetleri Gör", ru: "Смотреть все услуги" },
  "View Specs & Quote": { tr: "Detay ve Teklif Al", ru: "Детали и расчёт" },
  "Full Truckload (FTL)": { tr: "Komple Tır Taşımacılığı (FTL)", ru: "Полная загрузка фуры (FTL)" },
  "Less Than Truckload (LTL)": { tr: "Parsiyel Yük Taşımacılığı (LTL)", ru: "Сборные грузы (LTL)" },
  "Temperature-Controlled Reefer Freight": { tr: "Isı Kontrollü Frigo (Reefer) Taşımacılığı", ru: "Рефрижераторные перевозки (Reefer)" },
  "Flatbed & Step-Deck Freight": { tr: "Flatbed & Step-Deck Taşımacılığı", ru: "Перевозки на платформах Flatbed / Step-Deck" },
  "Expedited Shipping": { tr: "Ekspres / Acil Taşımacılık", ru: "Срочная экспресс-доставка" },
  "Dedicated Fleet Services": { tr: "Özel Tahsisli Filo Hizmetleri", ru: "Выделенный автопарк" },
  "Warehousing & Distribution": { tr: "Depolama ve Dağıtım", ru: "Складирование и дистрибуция" },
  "Last-Mile Delivery": { tr: "Son Kilometre Teslimatı", ru: "Доставка последней мили" },

  // Service Taglines
  "Dedicated 53-foot capacity with direct point-to-point US transit and zero intermediate re-handling.": {
    tr: "Ara aktarma olmadan ABD içi noktadan noktaya doğrudan transit sağlayan özel 53 ft treyler kapasitesi.",
    ru: "Выделенная 53-футовая фура с прямой доставкой по США от двери до двери без перегрузки.",
  },
  "Cost-optimized consolidated US freight for shipments from 1 to 12 pallets.": {
    tr: "ABD içi 1 ila 12 palet arası gönderiler için maliyet optimizasyonlu birleştirilmiş parsiyel taşımacılık.",
    ru: "Экономичная консолидированная доставка по США для партий от 1 до 12 паллет.",
  },
  "Multi-zone refrigerated & frozen US highway corridors with continuous thermal telemetry.": {
    tr: "Sürekli ısı telemetrili çok bölgeli soğutmalı ve dondurulmuş ABD otoyol taşımacılığı.",
    ru: "Мультизонные рефрижераторные коридоры по США с непрерывной телеметрией температуры.",
  },
  "Open-deck 48ft & 53ft US interstate capacity for construction, steel, and industrial equipment.": {
    tr: "İnşaat, çelik ve endüstriyel ekipmanlar için ABD içi 48 ft & 53 ft açık kasa taşımacılığı.",
    ru: "Открытые платформы 48 и 53 фута по США для стройматериалов, стали и тяжелой техники.",
  },
  "Team-driver non-stop US hot-shot & air-ride freight for mission-critical deadlines.": {
    tr: "Kritik teslim tarihleri için ABD içi çift sürücülü kesintisiz ekspres ve havalı süspansiyonlu taşımacılık.",
    ru: "Безостановочная доставка по США парными экипажами на пневмоподвеске для критических сроков.",
  },
  "Private-fleet US capacity, reliability, and branding without capital depreciation or HR risk.": {
    tr: "Sermaye yıpranması veya İK riski olmadan ABD genelinde size özel filo kapasitesi ve güvenilirlik.",
    ru: "Мощности частного автопарка в США и надёжность без капитальных затрат и кадровых рисков.",
  },
  "High-bay strategic fulfillment, cross-docking, and inventory visibility at key US freight hubs.": {
    tr: "ABD'nin ana yük merkezlerinde yüksek raflı stratejik depolama, çapraz sevkiyat ve stok görünürlüğü.",
    ru: "Стратегический фулфилмент, кросс-докинг и контроль запасов на ключевых хабах США.",
  },
  "Precision urban US final-mile distribution with scheduled dock windows and instant digital POD.": {
    tr: "ABD şehir içi planlı rampa saatleri ve anında dijital teslimat kanıtı (POD) ile son kilometre dağıtımı.",
    ru: "Точная городская доставка последней мили в США по согласованным окнам с цифровым POD.",
  },
  "Dedicated coast-to-coast US interstate freight corridors connecting major domestic manufacturing and distribution hubs.": {
    tr: "ABD'nin doğusundan batısına tüm ana üretim ve dağıtım merkezlerini birbirine bağlayan eyaletler arası yük koridorları.",
    ru: "Межштатные грузовые коридоры по всей территории США от побережья до побережья.",
  },

  // Trust & Transparency
  "Trust, Compliance & Transparency": { tr: "Güven, Uyumluluk ve Şeffaflık", ru: "Доверие, соответствие и прозрачность" },
  "Verified Governance. Zero Unverified Claims.": {
    tr: "Doğrulanmış Yönetim. Sıfır Asılsız İddia.",
    ru: "Проверенное управление. Никаких вымышленных заявлений.",
  },
  "In compliance with enterprise transparency standards, legal registrations, insurance certificates, and client endorsements below are clearly marked as placeholders awaiting your finalized corporate filings.": {
    tr: "Kurumsal şeffaflık standartları gereği, aşağıdaki yasal kayıtlar, sigorta sertifikaları ve müşteri referansları gerçek kurumsal belgeleriniz eklenene kadar açıkça yer tutucu (placeholder) olarak işaretlenmiştir.",
    ru: "В соответствии со стандартами корпоративной прозрачности, юридические регистрации, страховые полисы и отзывы ниже чётко помечены как шаблоны до внесения ваших официальных данных.",
  },
  "Placeholder Slot": { tr: "Yer Tutucu Alan", ru: "Шаблонный блок" },
  "Company Certifications": { tr: "Şirket Sertifikaları", ru: "Сертификаты компании" },
  "Cargo & Liability Insurance": { tr: "Yük ve Sorumluluk Sigortası", ru: "Страхование грузов и ответственности" },
  "Safety & Fleet Standards": { tr: "Güvenlik ve Filo Standartları", ru: "Стандарты безопасности и автопарка" },
  "Customer Testimonials": { tr: "Müşteri Yorumları", ru: "Отзывы клиентов" },
  "Verified Client Slot (Placeholder)": { tr: "Onaylı Müşteri Alanı (Yer Tutucu)", ru: "Блок проверенного клиента (шаблон)" },
  "Technology & Carrier Partnerships": { tr: "Teknoloji ve Taşıyıcı Ortaklıkları", ru: "Технологические и логистические партнёрства" },
  "Integration Ecosystem": { tr: "Entegrasyon Ekosistemi", ru: "Экосистема интеграций" },
  "Frequently Asked Questions": { tr: "Sıkça Sorulan Sorular", ru: "Часто задаваемые вопросы" },
  "Ready to Move Freight with Enterprise Precision?": {
    tr: "Yükünüzü Kurumsal Hassasiyetle Taşımaya Hazır mısınız?",
    ru: "Готовы перевозить грузы с корпоративной точностью?",
  },
  "Calculate rates across Standard, Express, and Priority tiers, export a branded PDF quotation, or speak with our 24/7 dispatch desk.": {
    tr: "Standard, Express ve Priority tarifelerini hesaplayın, markalı PDF teklif alın veya 7/24 dispeç masamızla görüşün.",
    ru: "Рассчитайте тарифы Standard, Express и Priority, скачайте фирменный PDF-расчёт или свяжитесь с нашей круглосуточной диспетчерской.",
  },
  "Launch Quote Calculator": { tr: "Teklif Hesaplayıcıyı Aç", ru: "Открыть калькулятор расчёта" },
  "Contact Dispatch": { tr: "Dispeç ile İletişime Geç", ru: "Связаться с диспетчером" },

  // Tracking Page & Statuses
  "Real-Time Integration-Ready Visibility": {
    tr: "Gerçek Zamanlı Entegrasyona Hazır Görünürlük",
    ru: "Мониторинг в реальном времени с готовностью к интеграции",
  },
  "Advanced Shipment Tracking & Route Intelligence": {
    tr: "Gelişmiş Kargo Takip ve Rota Zekası",
    ru: "Расширенное отслеживание грузов и маршрутная аналитика",
  },
  "Sample Integration Records:": { tr: "Örnek Entegrasyon Kayıtları:", ru: "Примеры интеграционных записей:" },
  "Pending": { tr: "Beklemede", ru: "Ожидает" },
  "Picked Up": { tr: "Teslim Alındı", ru: "Забран" },
  "In Transit": { tr: "Yolda", ru: "В пути" },
  "At Distribution Center": { tr: "Dağıtım Merkezinde", ru: "В распределительном центре" },
  "Out for Delivery": { tr: "Dağıtıma Çıktı", ru: "Выдан на доставку" },
  "Delivered": { tr: "Teslim Edildi", ru: "Доставлен" },
  "Interactive Route Intelligence Map": { tr: "İnteraktif Rota Zekası Haritası", ru: "Интерактивная карта маршрутной аналитики" },
  "Integration-Ready Sample Route": { tr: "Entegrasyona Hazır Örnek Rota", ru: "Тестовый маршрут (готов к интеграции)" },
  "Live ELD Telemetry Active": { tr: "Canlı ELD Telemetrisi Aktif", ru: "Активна живая телеметрия ELD" },
  "Driver Portal Verified": { tr: "Sürücü Portalından Doğrulandı", ru: "Подтверждено через портал водителя" },
  "Origin": { tr: "Çıkış Noktası", ru: "Отправление" },
  "Active Waypoint": { tr: "Güncel Konum Noktası", ru: "Текущая точка" },
  "Destination": { tr: "Varış Noktası", ru: "Назначение" },
  "Corridor Checkpoints": { tr: "Koridor Kontrol Noktaları", ru: "Контрольные точки коридора" },
  "Estimated Delivery": { tr: "Tahmini Teslimat", ru: "Ожидаемая доставка" },
  "Cargo & Weight": { tr: "Yük ve Ağırlık", ru: "Груз и вес" },
  "Corridor Distance": { tr: "Koridor Mesafesi", ru: "Дистанция маршрута" },
  "Shipment Progress Timeline": { tr: "Gönderi İlerleme Zaman Çizelgesi", ru: "Хронология движения груза" },
  "Driver & Truck Assignment": { tr: "Sürücü ve Araç Ataması", ru: "Назначение водителя и тягача" },
  "Authorized": { tr: "Yetkili", ru: "Авторизован" },
  "Protected": { tr: "Korumalı", ru: "Защищено" },
  "Corridor Planning Module": { tr: "Koridor Planlama Modülü", ru: "Модуль планирования коридоров" },
  "Corridor Intelligence Brief": { tr: "Koridor Zekası Özeti", ru: "Сводка по коридору" },
  "Total Distance": { tr: "Toplam Mesafe", ru: "Общее расстояние" },
  "Est. Drive Duration": { tr: "Tahmini Sürüş Süresi", ru: "Расчётное время в пути" },
  "Checkpoints": { tr: "Kontrol Noktaları", ru: "Контрольные точки" },
  "Disruption Feed Status": { tr: "Kesinti Akışı Durumu", ru: "Статус дорожных оповещений" },

  // Quote Calculator
  "Smart Pricing & Sustainability Engine": {
    tr: "Akıllı Fiyatlandırma ve Sürdürülebilirlik Motoru",
    ru: "Умный расчёт тарифов и экологичности",
  },
  "Smart Freight Cost Calculator & PDF Quote Generator": {
    tr: "Akıllı Navlun Maliyet Hesaplayıcı ve PDF Teklif Üretici",
    ru: "Калькулятор стоимости фрахта и генератор PDF-расчётов",
  },
  "Shipment Specifications": { tr: "Gönderi Özellikleri", ru: "Параметры отправки" },
  "Uses live configurable tariff rules from our database": {
    tr: "Veritabanımızdaki canlı yapılandırılabilir tarife kurallarını kullanır",
    ru: "Использует настраиваемые тарифные правила из нашей базы данных",
  },
  "Pickup Location": { tr: "Alış Noktası", ru: "Пункт забора" },
  "Distance (Miles)": { tr: "Mesafe (Mil)", ru: "Расстояние (миль)" },
  "Weight (lbs)": { tr: "Ağırlık (lbs)", ru: "Вес (фунтов)" },
  "Dimensions / Pallets": { tr: "Ölçüler / Palet", ru: "Габариты / Паллеты" },
  "Equipment Type": { tr: "Ekipman Türü", ru: "Тип транспорта" },
  "Cargo Classification": { tr: "Yük Sınıfı", ru: "Категория груза" },
  "Delivery Urgency Tier": { tr: "Teslimat Öncelik Seviyesi", ru: "Уровень срочности доставки" },
  "Update Instant Estimate & Tier Comparison": {
    tr: "Anlık Tahmini ve Seviye Karşılaştırmasını Güncelle",
    ru: "Обновить расчёт и сравнение тарифов",
  },
  "Submit Formal Quotation & Export Branded PDF": {
    tr: "Resmi Teklif Kaydet ve Kurumsal PDF İndir",
    ru: "Сохранить официальный расчёт и скачать PDF",
  },
  "Save & Submit Quote Request": { tr: "Teklifi Kaydet ve Gönder", ru: "Сохранить и отправить запрос" },
  "Download PDF Quotation": { tr: "PDF Teklifi İndir", ru: "Скачать PDF-расчёт" },
  "Shipment Tier Comparison": { tr: "Gönderi Seviye Karşılaştırması", ru: "Сравнение тарифов доставки" },
  "Carbon Footprint Calculator": { tr: "Karbon Ayak İzi Hesaplayıcı", ru: "Калькулятор углеродного следа" },
  "EPA SmartWay Factor": { tr: "EPA SmartWay Katsayısı", ru: "Фактор EPA SmartWay" },
  "Standard Freight CO₂": { tr: "Standart Nakliye CO₂", ru: "Стандартный CO₂" },
  "Eco-Optimized Route": { tr: "Eko-Optimize Rota", ru: "Эко-оптимизированный маршрут" },

  // AI Assistant
  "AI Logistics Assistant": { tr: "Yapay Zeka Lojistik Asistanı", ru: "ИИ-ассистент логистики" },
  "24/7 Freight & Route Advisory": { tr: "7/24 Nakliye ve Rota Danışmanı", ru: "Консультант по фрахту и маршрутам 24/7" },
  "Ask about shipping, rates, or tracking...": {
    tr: "Nakliye, fiyat veya kargo takibi sorun...",
    ru: "Спросите о доставке, тарифах или треке...",
  },

  // Customer & Driver Portals
  "Smart Customer Portal": { tr: "Akıllı Müşteri Portalı", ru: "Умный портал клиента" },
  "Shipper Sign In": { tr: "Gönderici Girişi", ru: "Вход для отправителя" },
  "Create Shipper Account": { tr: "Gönderici Hesabı Oluştur", ru: "Создать аккаунт отправителя" },
  "Sign In": { tr: "Giriş Yap", ru: "Войти" },
  "Register Company": { tr: "Şirket Kaydı", ru: "Регистрация компании" },
  "Enter Customer Portal": { tr: "Müşteri Paneline Gir", ru: "Войти в портал клиента" },
  "Create Account": { tr: "Hesap Oluştur", ru: "Создать аккаунт" },
  "Sign Out": { tr: "Çıkış Yap", ru: "Выйти" },
  "Delivery Success Rate": { tr: "Teslimat Başarı Oranı", ru: "Успешность доставок" },
  "Active Orders": { tr: "Aktif Siparişler", ru: "Активные заказы" },
  "Completed Deliveries": { tr: "Tamamlanan Teslimatlar", ru: "Завершённые доставки" },
  "Avg. Corridor Length": { tr: "Ort. Koridor Mesafesi", ru: "Средняя длина маршрута" },
  "Active Orders & Performance": { tr: "Aktif Siparişler ve Performans", ru: "Активные заказы и показатели" },
  "Shipment History & Active Loads": { tr: "Gönderi Geçmişi ve Aktif Yükler", ru: "История и активные отправки" },
  "Live Dispatch Notifications": { tr: "Canlı Dispeç Bildirimleri", ru: "Уведомления диспетчерской" },
  "Digital Document Center": { tr: "Dijital Belge Merkezi", ru: "Цифровой центр документов" },
  "Upload Shipping Document": { tr: "Nakliye Belgesi Yükle", ru: "Загрузить документ" },
  "Upload to Document Center": { tr: "Belge Merkezine Yükle", ru: "Загрузить в центр документов" },
  "Download": { tr: "İndir", ru: "Скачать" },
  "Invoices": { tr: "Faturalar", ru: "Счета" },
  "Saved Freight Quotes": { tr: "Kayıtlı Navlun Teklifleri", ru: "Сохранённые расчёты" },

  "Driver Mobile Portal": { tr: "Sürücü Mobil Portalı", ru: "Мобильный портал водителя" },
  "Open Driver Portal": { tr: "Sürücü Portalını Aç", ru: "Открыть портал водителя" },
  "Driver Dispatch Console": { tr: "Sürücü Dispeç Konsolu", ru: "Диспетчерская консоль водителя" },
  "Permission-Gated GPS Location Sharing": {
    tr: "İzne Bağlı GPS Konum Paylaşımı",
    ru: "Передача GPS-координат только с разрешения",
  },
  "Share GPS Ping": { tr: "GPS Konumu Paylaş", ru: "Отправить GPS-точку" },
  "Pause": { tr: "Duraklat", ru: "Пауза" },
  "Save Status Checkpoint": { tr: "Durum Noktasını Kaydet", ru: "Сохранить статус точки" },
  "Digital Delivery Signature & Photo POD": {
    tr: "Dijital Teslimat İmzası ve Fotoğraflı POD",
    ru: "Цифровая подпись получателя и фото POD",
  },
  "Submit Signed Proof of Delivery": {
    tr: "İmzalı Teslimat Kanıtını (POD) Gönder",
    ru: "Отправить подписанный POD",
  },
  "Report Delay or Corridor Issue": {
    tr: "Gecikme veya Koridor Sorunu Bildir",
    ru: "Сообщить о задержке или проблеме",
  },
  "Send Exception Alert to Dispatch": {
    tr: "Dispeç Masasına Uyarı Gönder",
    ru: "Отправить уведомление диспетчеру",
  },

  // Admin Panel (Login + Full Operations Console)
  "AES-256-GCM Verified Gateway": {
    tr: "AES-256-GCM Doğrulanmış Güvenli Kapı",
    ru: "Защищённый шлюз AES-256-GCM",
  },
  "Operations Control Sign In": {
    tr: "Operasyon Kontrol Yönetici Girişi",
    ru: "Вход в панель управления операциями",
  },
  "Restricted administrative console. All sign-in attempts and actions are written to immutable audit logs.": {
    tr: "Kısıtlı yönetici konsolu. Tüm giriş denemeleri ve işlemler değiştirilemez denetim kayıtlarına (audit log) yazılır.",
    ru: "Закрытая консоль администратора. Все попытки входа и действия фиксируются в неизменяемом журнале аудита.",
  },
  "Administrator Email": { tr: "Yönetici E-postası", ru: "E-mail администратора" },
  "Administrator Login": { tr: "Yönetici Giriş Adı", ru: "Логин администратора" },
  "Password": { tr: "Şifre", ru: "Пароль" },
  "Authenticate & Enter Console": {
    tr: "Doğrula ve Konsola Gir",
    ru: "Войти в консоль управления",
  },
  "Verifying Session...": { tr: "Oturum Doğrulanıyor...", ru: "Проверка сессии..." },
  "TURAN UNION · ENCRYPTED OPS CONSOLE": {
    tr: "TURAN UNION · ŞİFRELİ OPERASYON KONSOLU",
    ru: "TURAN UNION · ШИФРОВАННАЯ КОНСОЛЬ УПРАВЛЕНИЯ",
  },
  "Excel": { tr: "Excel İndir", ru: "Экспорт Excel" },
  "PDF Report": { tr: "PDF Rapor", ru: "Отчёт PDF" },
  "Lock & Sign Out": { tr: "Kilitle ve Çıkış Yap", ru: "Заблокировать и выйти" },
  "Shipments": { tr: "Gönderiler", ru: "Отправки" },
  "Customers": { tr: "Müşteriler", ru: "Клиенты" },
  "Fleet Trucks": { tr: "Filo Araçları", ru: "Тягачи парка" },
  "Quotations": { tr: "Teklifler", ru: "Расчёты" },
  "Inquiries": { tr: "Talepler", ru: "Заявки" },
  "Driver Apps": { tr: "Sürücü Başvuruları", ru: "Анкеты водителей" },
  "Overview & Analytics": { tr: "Genel Bakış ve Analitik", ru: "Обзор и аналитика" },
  "Shipments & Dispatch": { tr: "Gönderiler ve Dispeç", ru: "Отправки и диспетчеризация" },
  "Quotes, Invoices & Docs": { tr: "Teklifler, Faturalar ve Belgeler", ru: "Расчёты, счета и документы" },
  "Inquiries & Careers": { tr: "Talepler ve Kariyer", ru: "Заявки и вакансии" },
  "Blog CMS & Tariff Rules": { tr: "Blog Yönetimi ve Tarife Kuralları", ru: "Блог CMS и тарифные правила" },
  "RBAC, Audit Logs & Crypto Link": {
    tr: "Yetki (RBAC), Denetim ve Kripto Link",
    ru: "Права доступа, аудит и крипто-ссылка",
  },
  "Fleet & Driver Readiness": { tr: "Filo ve Sürücü Hazırlık Durumu", ru: "Готовность парка и водителей" },
  "Website & Platform Analytics": { tr: "Web Sitesi ve Platform Analitiği", ru: "Аналитика сайта и платформы" },
  "Create & Dispatch New Shipment": {
    tr: "Yeni Gönderi Oluştur ve Sevk Et",
    ru: "Создать и отправить новый груз",
  },
  "Create Shipment": { tr: "Gönderiyi Oluştur", ru: "Создать отправку" },
  "Manage Active & Historical Shipments": {
    tr: "Aktif ve Geçmiş Gönderileri Yönet",
    ru: "Управление активными и прошлыми отправками",
  },
  "Tracking #": { tr: "Takip No", ru: "Трек №" },
  "Lane": { tr: "Hat", ru: "Маршрут" },
  "Status Control": { tr: "Durum Kontrolü", ru: "Статус" },
  "Driver / Truck": { tr: "Sürücü / Araç", ru: "Водитель / Тягач" },
  "Current Location": { tr: "Güncel Konum", ru: "Текущая локация" },
  "Freight Quotations": { tr: "Navlun Teklifleri", ru: "Расчёты фрахта" },
  "Invoices & Billing": { tr: "Faturalar ve Tahsilat", ru: "Счета и биллинг" },
  "Incoming Inquiries & Service Leads": {
    tr: "Gelen Müşteri Talepleri ve Fırsatlar",
    ru: "Входящие заявки и лиды",
  },
  "Driver Career Applications": { tr: "Sürücü Kariyer Başvuruları", ru: "Заявки водителей на работу" },
  "Configurable Freight Pricing Rules": {
    tr: "Yapılandırılabilir Navlun Tarife Kuralları",
    ru: "Настраиваемые правила расчёта тарифов",
  },
  "Save Pricing Rules": { tr: "Tarife Kurallarını Kaydet", ru: "Сохранить правила тарифов" },
  "Publish Logistics News / Blog Article": {
    tr: "Lojistik Haberi / Blog Yazısı Yayınla",
    ru: "Опубликовать новость / статью в блог",
  },
  "Publish Article": { tr: "Makaleyi Yayınla", ru: "Опубликовать статью" },
  "Published": { tr: "Yayında", ru: "Опубликовано" },
  "Draft": { tr: "Taslak", ru: "Черновик" },
  "Cryptographically Encrypted Admin Gateway": {
    tr: "Kriptografik Şifreli Yönetici Giriş Kapısı",
    ru: "Криптографически зашифрованный вход администратора",
  },
  "This admin console is isolated behind an AES-256-GCM encrypted slug verified via SHA-256 timing-safe hash matching. Public routes such as /admin return 404.": {
    tr: "Bu yönetici konsolu, SHA-256 zamanlamaya dayanıklı hash doğrulamasıyla korunan AES-256-GCM şifreli bir yol arkasında izole edilmiştir. /admin gibi açık rotalar 404 döndürür.",
    ru: "Эта панель изолирована за зашифрованным маршрутом AES-256-GCM с проверкой хэша SHA-256. Публичные пути вроде /admin возвращают 404.",
  },
  "Rotate Encrypted Admin Link": {
    tr: "Şifreli Admin Linkini Yenile",
    ru: "Обновить крипто-ссылку админа",
  },
  "User Accounts & Role-Based Access Control": {
    tr: "Kullanıcı Hesapları ve Rol Tabanlı Yetkilendirme (RBAC)",
    ru: "Учётные записи и ролевой доступ (RBAC)",
  },
  "Security & Operations Audit Trail": {
    tr: "Güvenlik ve Operasyon Denetim Kayıtları",
    ru: "Журнал аудита безопасности и операций",
  },

  // Forms, About, Fleet, Careers, Contact, Legal
  "Request Freight Consultation": { tr: "Nakliye Danışmanlığı Talep Et", ru: "Запросить консультацию по перевозке" },
  "Speak directly with our enterprise dispatch & pricing engineers.": {
    tr: "Doğrudan kurumsal dispeç ve fiyatlandırma uzmanlarımızla görüşün.",
    ru: "Свяжитесь напрямую с нашими инженерами по тарифам и диспетчеризации.",
  },
  "Send Dispatch Inquiry": { tr: "Dispeç Talebi Gönder", ru: "Отправить запрос диспетчеру" },
  "About Turan Union Logistics": { tr: "Turan Union Logistics Hakkında", ru: "О компании Turan Union Logistics" },
  "Built for Modern Enterprise Supply Chains.": {
    tr: "Modern Kurumsal Tedarik Zincirleri İçin İnşa Edildi.",
    ru: "Создано для современных корпоративных цепочек поставок.",
  },
  "Explore Our Services": { tr: "Hizmetlerimizi İncele", ru: "Изучить услуги" },
  "Connect with Leadership": { tr: "Yönetimle İletişime Geç", ru: "Связаться с руководством" },
  "Modern Equipment & Safety": { tr: "Modern Ekipman ve Güvenlik", ru: "Современная техника и безопасность" },
  "Enterprise Fleet & Telematics Standards": {
    tr: "Kurumsal Filo ve Telematik Standartları",
    ru: "Стандарты корпоративного автопарка и телематики",
  },
  "Drive Late-Model Equipment with Respect & Precision.": {
    tr: "Yeni Nesil Araçlarla Saygın ve Düzenli Çalışma Ortamı.",
    ru: "Работайте на современной технике в атмосфере уважения и точности.",
  },
  "Apply to Drive with Turan Union": { tr: "Turan Union'a Sürücü Başvurusu Yap", ru: "Подать заявку водителя в Turan Union" },
  "Submit Driver Application": { tr: "Sürücü Başvurusunu Gönder", ru: "Отправить анкету водителя" },
  "24/7 Operations Support": { tr: "7/24 Operasyon Desteği", ru: "Круглосуточная поддержка операций" },
  "Contact Turan Union": { tr: "Turan Union İletişim", ru: "Связаться с Turan Union" },
  "Logistics Intelligence Briefs": { tr: "Lojistik Zekası Bültenleri", ru: "Аналитические обзоры логистики" },
  "Blog & Logistics News": { tr: "Blog ve Lojistik Haberleri", ru: "Блог и новости логистики" },
  "Read Article": { tr: "Makaleyi Oku", ru: "Читать статью" },
  "Back to Logistics News": { tr: "Lojistik Haberlerine Dön", ru: "Назад к новостям логистики" },
  "Back to All Services": { tr: "Tüm Hizmetlere Dön", ru: "Назад ко всем услугам" },
  "Enterprise Logistics Services": { tr: "Kurumsal Lojistik Hizmetleri", ru: "Корпоративные логистические услуги" },
  "Full-Spectrum Freight Architecture": { tr: "Tam Kapsamlı Nakliye Mimarisi", ru: "Полный спектр грузовой архитектуры" },
  "Operational Capabilities": { tr: "Operasyonel Yetenekler", ru: "Операционные возможности" },
  "Ideal Industries & Freight Profiles": { tr: "Uygun Sektörler ve Yük Profilleri", ru: "Подходящие отрасли и профили грузов" },
  "Assigned Equipment Specifications": { tr: "Atanan Ekipman Özellikleri", ru: "Характеристики выделенной техники" },
  "Legal & GDPR Governance": { tr: "Yasal Uyum ve GDPR Yönetimi", ru: "Правовое управление и GDPR" },
  "Carrier & Platform Terms": { tr: "Taşıyıcı ve Platform Koşulları", ru: "Условия перевозчика и платформы" },

  // Interactive Motion Controls
  "Depart Hub": { tr: "Terminalden Çık", ru: "Выезд с терминала" },
  "Brake Test": { tr: "Fren Testi", ru: "Тест тормозов" },
  "Telemetry Scan": { tr: "Telemetri Tara", ru: "Скан телеметрии" },
  "Departing Terminal": { tr: "Terminalden Ayrılıyor", ru: "Выезд с терминала" },
  "Brake Check Active": { tr: "Hava Freni Aktif", ru: "Пневмотормоз активен" },
  "Arriving": { tr: "Yaklaşıyor", ru: "Прибытие" },
  "Telemetry Active": { tr: "Telemetri Aktif", ru: "Телеметрия активна" },

  // Trucks for Sale Module
  "Trucks for Sale": { tr: "Satılık Trucklar", ru: "Тягачи на продажу" },
  "Enterprise Commercial Truck Sales": { tr: "Kurumsal Ticari Tır Satış Merkezi", ru: "Корпоративная продажа коммерческих тягачей" },
  "Verified Heavy-Duty Tractors & Fleet Inventory.": {
    tr: "Doğrulanmış Ağır Vasıta Çekiciler ve Filo Envanteri.",
    ru: "Проверенные магистральные тягачи и техника из автопарка.",
  },
  "Browse inspected Class-8 semi-trucks with complete maintenance history, transparent pricing, and direct fleet sales consultation.": {
    tr: "Tam bakım geçmişi, şeffaf fiyatlandırma ve doğrudan filo satış danışmanlığıyla incelenmiş ağır vasıta çekicileri keşfedin.",
    ru: "Изучите проверенные магистральные тягачи с полной историей обслуживания, прозрачными ценами и прямой консультацией отдела продаж.",
  },
  "Search by make, model, engine, location or VIN...": {
    tr: "Marka, model, motor, konum veya VIN ile ara...",
    ru: "Поиск по марке, модели, двигателю, городу или VIN...",
  },
  "All Makes": { tr: "Tüm Markalar", ru: "Все марки" },
  "All Locations": { tr: "Tüm Konumlar", ru: "Все города" },
  "All Statuses": { tr: "Tüm Durumlar", ru: "Все статусы" },
  "Reset Filters": { tr: "Filtreleri Sıfırla", ru: "Сбросить фильтры" },
  "Featured Inventory": { tr: "Öne Çıkan İlanlar", ru: "Рекомендуемые предложения" },
  "Featured": { tr: "Öne Çıkan", ru: "Топ-объявление" },
  "Active": { tr: "Aktif", ru: "В наличии" },
  "Sold": { tr: "Satıldı", ru: "Продано" },
  "Make": { tr: "Marka", ru: "Марка" },
  "Model": { tr: "Model", ru: "Модель" },
  "Year": { tr: "Üretim Yılı", ru: "Год выпуска" },
  "Mileage": { tr: "Kilometre", ru: "Пробег" },
  "Engine": { tr: "Motor", ru: "Двигатель" },
  "Transmission": { tr: "Vites", ru: "Коробка передач" },
  "Fuel Type": { tr: "Yakıt Türü", ru: "Тип топлива" },
  "Location": { tr: "Konum", ru: "Местоположение" },
  "Price": { tr: "Fiyat", ru: "Цена" },
  "Min Price": { tr: "Min Fiyat ($)", ru: "Мин. цена ($)" },
  "Max Price": { tr: "Max Fiyat ($)", ru: "Макс. цена ($)" },
  "Min Year": { tr: "Min Yıl", ru: "Мин. год" },
  "Max Year": { tr: "Max Yıl", ru: "Макс. год" },
  "View Details": { tr: "Detayları İncele", ru: "Подробнее" },
  "Contact Seller": { tr: "Satıcı İle İletişim", ru: "Связаться с продавцом" },
  "Back to Trucks for Sale": { tr: "Satılık Trucklara Dön", ru: "Назад к каталогу тягачей" },
  "Technical Specifications": { tr: "Teknik Özellikler", ru: "Технические характеристики" },
  "Vehicle Description": { tr: "Araç Açıklaması", ru: "Описание тягача" },
  "Send Purchase Inquiry": { tr: "Satın Alma Talebi Gönder", ru: "Отправить запрос на покупку" },
  "No matching truck listings found.": { tr: "Arama kriterlerinize uygun ilan bulunamadı.", ru: "Подходящие объявления не найдены." },
  "No active truck listings are currently published in our inventory.": {
    tr: "Şu anda envanterimizde yayında olan satılık truck ilanı bulunmamaktadır.",
    ru: "В данный момент в каталоге нет активных объявлений о продаже тягачей.",
  },
  "Listings Shown": { tr: "İlan Listeleniyor", ru: "Показано объявлений" },
  "APPLY AS A DRIVER": { tr: "ŞOFÖR OLARAK BAŞVUR", ru: "СТАТЬ ВОДИТЕЛЕМ" },
};

export function translateString(text: string, lang: Lang): string {
  if (lang === "en") return text;
  const trimmed = text.trim();
  const hit = DICT[trimmed];
  if (hit) return hit[lang];
  return text;
}
