"use client";

import React from "react";
import { AlertTriangle, Mail, Phone } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export default function EstimatedPriceDisclaimer() {
  const { lang } = useLanguage();

  const title =
    lang === "tr"
      ? "⚠️ ÖNEMLİ FİYAT BİLGİLENDİRMESİ!"
      : lang === "ru"
        ? "⚠️ ВАЖНАЯ ИНФОРМАЦИЯ О СТОИМОСТИ!"
        : "⚠️ IMPORTANT PRICING NOTICE!";

  const body =
    lang === "tr"
      ? "GÖSTERİLEN FİYATLAR TAHMİNİDİR VE EN GÜNCEL PİYASA FİYATLARINI YANSITMAYABİLİR. NİHAİ VE GÜNCEL TAŞIMA ÜCRETİNİ ÖĞRENMEK İÇİN LÜTFEN ŞİRKETİMİZİN YETKİLİ TEMSİLCİLERİYLE DOĞRUDAN İLETİŞİME GEÇİNİZ. NİHAİ FİYAT YALNIZCA ŞİRKET YETKİLİLERİMİZ TARAFINDAN ONAYLANDIKTAN SONRA KESİNLEŞİR."
      : lang === "ru"
        ? "УКАЗАННЫЕ ЦЕНЫ ЯВЛЯЮТСЯ ОРИЕНТИРОВОЧНЫМИ И МОГУТ НЕ ОТРАЖАТЬ ТЕКУЩИЕ РЫНОЧНЫЕ ТАРИФЫ. ОКОНЧАТЕЛЬНАЯ СТОИМОСТЬ ПЕРЕВОЗКИ ПОДТВЕРЖДАЕТСЯ И УТВЕРЖДАЕТСЯ ИСКЛЮЧИТЕЛЬНО УПОЛНОМОЧЕННЫМИ ПРЕДСТАВИТЕЛЯМИ НАШЕЙ КОМПАНИИ. ДЛЯ ПОЛУЧЕНИЯ ТОЧНОГО ТАРИФА СВЯЖИТЕСЬ С НАМИ НАПРЯМУЮ."
        : "DISPLAYED PRICES ARE ESTIMATES ONLY AND MAY NOT REFLECT THE MOST CURRENT MARKET RATES. FINAL AND BINDING FREIGHT PRICING IS CONFIRMED AND APPROVED EXCLUSIVELY BY AUTHORIZED REPRESENTATIVES OF TURAN UNION LOGISTICS INC. PLEASE CONTACT US DIRECTLY FOR YOUR OFFICIAL RATE.";

  const contactHeading =
    lang === "tr"
      ? "RESMÎ İLETİŞİM BİLGİLERİ:"
      : lang === "ru"
        ? "ОФИЦИАЛЬНЫЕ КОНТАКТЫ:"
        : "OFFICIAL CONTACT INFORMATION:";

  const phoneLabel = lang === "tr" ? "TELEFON:" : lang === "ru" ? "ТЕЛЕФОН:" : "PHONE:";
  const emailLabel = lang === "tr" ? "E-POSTA:" : lang === "ru" ? "E-MAIL:" : "EMAIL:";

  return (
    <div
      id="turan-price-disclaimer"
      role="alert"
      className="tu-price-disclaimer rounded-2xl border-2 border-amber-500 border-l-[6px] bg-amber-50 p-5 sm:p-6 shadow-md space-y-3"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-2.5 min-w-0">
          <h4 className="tu-disclaimer-title text-base sm:text-lg font-black uppercase tracking-wide text-amber-950 leading-tight">
            {title}
          </h4>
          <p className="tu-disclaimer-body text-xs sm:text-sm font-extrabold uppercase tracking-wide text-[#102B50] leading-relaxed">
            {body}
          </p>
          <div className="pt-2 border-t border-amber-300/70 space-y-1.5">
            <div className="tu-disclaimer-title text-xs sm:text-sm font-black uppercase tracking-wider text-amber-950">
              {contactHeading}
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:gap-4 text-xs sm:text-sm font-extrabold uppercase">
              <a
                href="tel:+15716226216"
                className="tu-disclaimer-link inline-flex items-center gap-1.5 text-[#102B50] hover:text-[#1769D2] transition-colors"
              >
                <Phone className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{phoneLabel} +1 571 622 6216</span>
              </a>
              <a
                href="mailto:Turanunion.logisticsinc@gmail.com"
                className="tu-disclaimer-link inline-flex items-center gap-1.5 text-[#102B50] hover:text-[#1769D2] transition-colors break-all"
              >
                <Mail className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{emailLabel} TURANUNION.LOGISTICSINC@GMAIL.COM</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
