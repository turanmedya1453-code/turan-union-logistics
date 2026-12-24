"use client";

import { useLanguage } from "@/components/LanguageProvider";

export default function TermsPage() {
  const { tr, lang } = useLanguage();

  const sections =
    lang === "tr"
      ? [
          {
            h: "1. Navlun Teklifleri ve Tarife Kuralları",
            p: "Akıllı Navlun Hesaplayıcısı üzerinden üretilen çevrimiçi tahminler; yapılandırılmış mesafe, ağırlık, ekipman ve yakıt ek ücreti parametrelerine göre hesaplanan bütçe tahminleridir.",
          },
          {
            h: "2. Takip ve Telematik Bilgilendirmesi",
            p: "Herkese açık takip sorguları aşama durumunu ve koridor ilerlemesini gösterir. Sürücü ve araç bilgileri yalnızca yetkili gönderi sahipleri ve operasyon ekibi tarafından görüntülenebilir.",
          },
          {
            h: "3. Yük Sorumluluğu ve Geçerli Hukuk (Yer Tutucu)",
            p: "ABD içi standart taşıyıcı yük sorumluluk limitleri, FMCSA uyumluluk şartları ve yetkili ABD mahkemesi hükümleri ticari lansman öncesinde şirket hukuk danışmanınızca güncellenmelidir.",
          },
        ]
      : lang === "ru"
        ? [
            {
              h: "1. Расчёты фрахта и тарифные правила",
              p: "Онлайн-оценки калькулятора являются ориентировочными расчётами на основе настроенных правил расстояния, веса, типа техники и топливной надбавки.",
            },
            {
              h: "2. Раскрытие данных отслеживания",
              p: "Публичный поиск отображает этапы и прогресс по коридору. Данные водителя и тягача доступны только авторизованным владельцам груза и операторам.",
            },
            {
              h: "3. Ответственность перевозчика (шаблон)",
              p: "Лимиты ответственности перевозчика на внутренних рейсах США, условия FMCSA и применимое право США должны быть утверждены вашим юридическим отделом перед коммерческим запуском.",
            },
          ]
        : [
            {
              h: "1. Freight Quotations & Tariff Rules",
              p: "Online estimates generated via the Smart Freight Cost Calculator are budgetary estimates calculated from configured distance, weight, equipment, and fuel surcharge parameters. Final binding rates are confirmed upon tender acceptance and Bill of Lading execution.",
            },
            {
              h: "2. Tracking & Telematics Disclosures",
              p: "Public tracking queries display milestone status and corridor progress. Driver and vehicle identifiers are restricted to authenticated shipment owners and authorized operations personnel.",
            },
            {
              h: "3. Cargo Liability & Governing Law Placeholder",
              p: "Standard US domestic motor carrier cargo liability limits, FMCSA interstate carrier responsibilities, and governing US jurisdiction clauses should be reviewed and inserted by your corporate transportation counsel before commercial launch.",
            },
          ];

  return (
    <div className="bg-white min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-6 space-y-6">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#1769D2]">{tr("Carrier & Platform Terms")}</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102B50]">{tr("Terms & Conditions")}</h1>
        <div className="enterprise-card rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-[#202B38]/85 leading-relaxed">
          {sections.map((s) => (
            <section key={s.h}>
              <h2 className="text-lg font-bold text-[#102B50] mb-2">{s.h}</h2>
              <p>{s.p}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
