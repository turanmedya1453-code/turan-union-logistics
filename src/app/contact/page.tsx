import { Phone, Mail, MapPin, Clock } from "lucide-react";
import InquiryForm from "@/components/InquiryForm";
import { T } from "@/components/LanguageProvider";
import { getDb } from "@/lib/db";
import { DEFAULT_SITE_CONFIG, ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contact Dispatch & Enterprise Sales",
  description: "Connect with Turan Union Logistics 24/7 dispatch desk, Arlington VA headquarters, or freight pricing team.",
};

function getLiveContact() {
  ensureSeeded();
  try {
    const db = getDb();
    const row = db.prepare("SELECT value_json FROM site_config WHERE key = 'main'").get() as { value_json: string } | undefined;
    if (row) {
      const parsed = JSON.parse(row.value_json);
      if (parsed?.contact) {
        return { ...DEFAULT_SITE_CONFIG.contact, ...parsed.contact };
      }
    }
  } catch {
    // fallback cleanly
  }
  return DEFAULT_SITE_CONFIG.contact;
}

export default function ContactPage() {
  const contact = getLiveContact();
  const telHref = `tel:${contact.phone.replace(/[^+\d]/g, "")}`;

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#F4F8FC] border-b border-[#E2ECF7] py-14">
        <div className="max-w-7xl mx-auto px-6">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#1769D2]">
            <T>24/7 Operations Support</T>
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#102B50] mt-2">
            <T>Contact Turan Union</T>
          </h1>
        </div>
      </section>

      <section className="py-16 max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <a href={telHref} className="enterprise-card rounded-2xl p-5 flex items-start gap-4 block hover:border-[#45A5FF]">
              <div className="w-10 h-10 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-center text-[#1769D2] shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1769D2]">
                  <T>Dispatch Desk &amp; Direct Line</T>
                </div>
                <div className="text-sm font-bold text-[#102B50] mt-0.5">{contact.phone}</div>
              </div>
            </a>

            <a
              href={`mailto:${contact.email}`}
              className="enterprise-card rounded-2xl p-5 flex items-start gap-4 block hover:border-[#45A5FF]"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-center text-[#1769D2] shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold uppercase tracking-wider text-[#1769D2]">
                  <T>Enterprise Logistics</T>
                </div>
                <div className="text-sm font-bold text-[#102B50] mt-0.5 break-all">{contact.email}</div>
              </div>
            </a>

            <div className="enterprise-card rounded-2xl p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-center text-[#1769D2] shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1769D2]">
                  <T>Headquarters Address</T>
                </div>
                <div className="text-sm font-bold text-[#102B50] mt-0.5">{contact.hqAddress}</div>
              </div>
            </div>

            <div className="enterprise-card rounded-2xl p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-center text-[#1769D2] shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1769D2]">
                  <T>{contact.utilityNotice}</T>
                </div>
                <div className="text-sm font-bold text-[#102B50] mt-0.5">24/7</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <InquiryForm sourcePage="contact" />
          </div>
        </div>
      </section>
    </div>
  );
}
