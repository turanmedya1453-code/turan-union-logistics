"use client";

import { useLanguage } from "@/components/LanguageProvider";

export default function PrivacyPolicyPage() {
  const { tr, lang } = useLanguage();

  const sections =
    lang === "tr"
      ? [
          {
            h: "1. Veri Minimizasyonu ve Amaç",
            p: "Yalnızca nakliye teklifi oluşturmak, sevkiyat planlamak, kargo takibi yapmak, faturalandırma yürütmek, sürücü belgelerini doğrulamak ve portal güvenliğini sağlamak için gerekli operasyonel verileri topluyoruz.",
          },
          {
            h: "2. İzne Bağlı Sürücü Konum Paylaşımı",
            p: "Sürücü mobil konum paylaşımı tamamen izne bağlıdır. Koordinatlar yalnızca kimliği doğrulanmış sürücü konum paylaşımını açıkça onayladığında iletilir ve Sürücü Portalından istendiği an durdurulabilir.",
          },
          {
            h: "3. Güvenlik Kontrolleri ve Denetim Kayıtları",
            p: "Oturumlar imzalı HTTP-only çerezlerle korunur, şifreler scrypt ile tuzlanarak özetlenir ve hassas belgeler sunucu taraflı rol tabanlı yetkilendirme ile izole edilir.",
          },
          {
            h: "4. GDPR ve Veri Sahibi Hakları",
            p: "Yetkili kişiler kişisel iletişim kayıtlarına erişim, düzeltme veya silme taleplerini Turanunion.logisticsinc@gmail.com adresine iletebilir.",
          },
        ]
      : lang === "ru"
        ? [
            {
              h: "1. Минимизация и цели обработки данных",
              p: "Мы собираем только операционные данные, необходимые для расчёта тарифов, диспетчеризации, отслеживания грузов, выставления счетов и защиты порталов.",
            },
            {
              h: "2. Передача геопозиции водителя только с согласия",
              p: "Передача координат в мобильном портале водителя строго требует явного разрешения и может быть приостановлена в любой момент.",
            },
            {
              h: "3. Безопасность и журнал аудита",
              p: "Сессии защищены подписанными HTTP-only cookie, пароли хэшируются с помощью scrypt, а документы изолированы серверным контролем ролей (RBAC).",
            },
            {
              h: "4. Права субъектов данных (GDPR)",
              p: "Авторизованные лица могут запросить доступ, исправление или удаление контактных данных по адресу Turanunion.logisticsinc@gmail.com.",
            },
          ]
        : [
            {
              h: "1. Data Minimization & Purpose",
              p: "We collect only the operational data required to quote, dispatch, track, and invoice freight shipments, verify CDL driver qualifications, and secure portal authentication.",
            },
            {
              h: "2. Driver Geolocation Consent",
              p: "Driver mobile location sharing is strictly permission-gated. Coordinates are transmitted only when an authenticated driver explicitly enables location sharing and can be revoked at any time inside the Driver Portal.",
            },
            {
              h: "3. Security Controls & Auditability",
              p: "Authentication sessions use signed HTTP-only cookies, passwords are salted and hashed with scrypt, and sensitive portal documents are isolated behind server-side role-based access control.",
            },
            {
              h: "4. GDPR & Data Subject Rights",
              p: "Authorized contacts may request access, correction, or deletion of personal contact records by emailing Turanunion.logisticsinc@gmail.com.",
            },
          ];

  return (
    <div className="bg-white min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-6 space-y-6">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#1769D2]">{tr("Legal & GDPR Governance")}</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102B50]">{tr("Privacy Policy")}</h1>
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
