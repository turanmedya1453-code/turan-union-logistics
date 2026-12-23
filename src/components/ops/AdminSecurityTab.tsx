"use client";

import React, { useState } from "react";
import { KeyRound, RefreshCw, Users, ShieldAlert, ShieldBan, Trash2, CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

interface AdminSecurityTabProps {
  adminToken: string;
  users: Array<Record<string, unknown>>;
  authSessions: Array<Record<string, unknown>>;
  securityAlerts: Array<Record<string, unknown>>;
  blockedIps: Array<Record<string, unknown>>;
  adminIpAllowlist: Array<Record<string, unknown>>;
  auditLogs: Array<Record<string, unknown>>;
  rotatedLink: string;
  setRotatedLink: (url: string) => void;
  postAction: (
    payload: Record<string, unknown>,
    msg: string
  ) => Promise<{
    newAdminPath?: string;
    newDriverPath?: string;
    newCustomerPath?: string;
    totpSecret?: string;
    otpAuthUri?: string;
    backupCodes?: string[];
  } | null>;
}

export default function AdminSecurityTab({
  adminToken,
  users,
  authSessions,
  securityAlerts,
  blockedIps,
  adminIpAllowlist,
  auditLogs,
  rotatedLink,
  setRotatedLink,
  postAction,
}: AdminSecurityTabProps) {
  const { lang } = useLanguage();
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "dispatcher", companyName: "Turan Union Logistics" });
  const [manualIp, setManualIp] = useState("");
  const [manualReason, setManualReason] = useState("Suspicious activity");
  const [allowIp, setAllowIp] = useState("");
  const [allowLabel, setAllowLabel] = useState("HQ Office VPN");
  const [twoFaData, setTwoFaData] = useState<{ totpSecret?: string; otpAuthUri?: string; backupCodes?: string[] } | null>(null);

  return (
    <div className="space-y-6">
      {/* CRYPTOGRAPHIC PORTAL LINK ROTATORS */}
      <div className="enterprise-card rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-[#1769D2]/40">
        <div>
          <h2 className="text-base font-bold text-[#102B50] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#1769D2]" />
            {lang === "tr" ? "Kriptografik Portal Link Yönetimi (Admin / Sürücü / Müşteri)" : lang === "ru" ? "Управление крипто-ссылками порталов" : "Cryptographic Portal Link Control (Admin / Driver / Customer)"}
          </h2>
          <p className="text-xs text-[#202B38]/75 mt-1">
            All portals are isolated behind AES-256-GCM alphanumeric tokens. Rotating invalidates previous links immediately.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={async () => {
              const res = await postAction({ action: "rotate_admin_link" }, "Admin link rotated.");
              if (res?.newAdminPath) setRotatedLink(`${window.location.origin}${res.newAdminPath}`);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl blue-accent-gradient text-white text-xs font-bold"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Rotate Admin
          </button>
          <button
            type="button"
            onClick={async () => {
              const res = await postAction({ action: "rotate_driver_link" }, "Driver link rotated.");
              if (res?.newDriverPath) setRotatedLink(`${window.location.origin}${res.newDriverPath}`);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#102B50] text-white text-xs font-bold"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Rotate Driver
          </button>
          <button
            type="button"
            onClick={async () => {
              const res = await postAction({ action: "rotate_customer_link" }, "Customer link rotated.");
              if (res?.newCustomerPath) setRotatedLink(`${window.location.origin}${res.newCustomerPath}`);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#1769D2] text-[#1769D2] text-xs font-bold"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Rotate Customer
          </button>
        </div>
      </div>

      {rotatedLink && (
        <div className="p-4 rounded-2xl bg-white border-2 border-[#1769D2] text-xs font-mono break-all text-[#102B50]">
          {rotatedLink}
        </div>
      )}

      {/* 2FA TOTP & ADMIN IP ALLOWLIST */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="enterprise-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1769D2]" />
              {lang === "tr" ? "2FA (RFC 6238 TOTP) & Yedek Kodlar" : lang === "ru" ? "2FA TOTP и резервные коды" : "2FA (RFC 6238 TOTP) & Recovery Codes"}
            </h3>
            <button
              type="button"
              onClick={async () => {
                const res = await postAction({ action: "rotate_2fa_secret" }, "New 2FA TOTP secret & backup codes issued.");
                if (res?.totpSecret) setTwoFaData(res);
              }}
              className="px-3.5 py-2 rounded-xl bg-[#1769D2] text-white text-xs font-bold"
            >
              Regenerate 2FA &amp; Codes
            </button>
          </div>
          <p className="text-xs text-[#202B38]/75">
            2FA TOTP is actively enforced on Admin logins. Secrets are encrypted at rest with AES-256-GCM.
          </p>
          {twoFaData && (
            <div className="p-4 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] space-y-2 text-xs">
              <div><strong>Base32 Secret:</strong> <code className="font-mono text-[#1769D2]">{twoFaData.totpSecret}</code></div>
              <div className="break-all"><strong>otpauth URI:</strong> <code className="font-mono text-[10px]">{twoFaData.otpAuthUri}</code></div>
              <div>
                <strong>Single-Use Backup Codes:</strong>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mt-1.5">
                  {(twoFaData.backupCodes || []).map((c) => (
                    <code key={c} className="px-2 py-1 rounded bg-white border border-[#D4E4F7] font-mono text-center text-[#102B50]">{c}</code>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="enterprise-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#1769D2]" />
            {lang === "tr" ? "Yönetici IP İzin Listesi (Allowlist)" : lang === "ru" ? "Белый список IP администратора" : "Admin IP Access Allowlist"}
          </h3>
          <p className="text-xs text-[#202B38]/75">
            Empty = allow any non-blocked IP. Add IP(s) (e.g. <code className="font-mono">127.0.0.1</code>) to restrict Admin access strictly to approved IPs.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postAction({ action: "add_allowlist_ip", ipAddress: allowIp, label: allowLabel }, "IP added to Admin Allowlist.");
              setAllowIp("");
            }}
            className="flex flex-col sm:flex-row gap-2 text-xs"
          >
            <input required type="text" value={allowIp} onChange={(e) => setAllowIp(e.target.value)} placeholder="127.0.0.1 or VPN IP" className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#D4E4F7] font-mono" />
            <input type="text" value={allowLabel} onChange={(e) => setAllowLabel(e.target.value)} placeholder="Label" className="w-full sm:w-32 px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            <button type="submit" className="px-3.5 py-2 rounded-xl bg-[#102B50] text-white font-bold shrink-0">+ Allow</button>
          </form>
          <div className="space-y-2 text-xs max-h-36 overflow-y-auto">
            {adminIpAllowlist.map((row) => (
              <div key={String(row.ip_address)} className="p-2.5 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-between">
                <div>
                  <span className="font-mono font-bold text-[#102B50]">{String(row.ip_address)}</span>{" "}
                  <span className="text-[#202B38]/65">({String(row.label)})</span>
                </div>
                <button type="button" onClick={() => postAction({ action: "remove_allowlist_ip", ipAddress: row.ip_address }, "Removed from allowlist.")} className="text-red-600 font-bold hover:underline">
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECURITY ALERTS & BLOCKED IPS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 enterprise-card rounded-2xl p-5 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-600" />
              {lang === "tr" ? "WAF / Saldırı Tespiti ve Güvenlik Uyarıları" : lang === "ru" ? "WAF и предупреждения безопасности" : "WAF Intrusion Detection & Security Alerts"}
            </h3>
            <a href={`/api/ops/${encodeURIComponent(adminToken)}/export?dataset=security&format=xlsx`} className="text-xs font-bold text-[#1769D2] hover:underline">
              Export Audit .xlsx
            </a>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
            {securityAlerts.length === 0 ? (
              <p className="text-[#202B38]/65">No security alerts triggered.</p>
            ) : (
              securityAlerts.map((a) => (
                <div key={String(a.id)} className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${a.resolved ? "bg-[#F9FCFF] border-[#E2ECF7] opacity-70" : "bg-red-50/50 border-red-200"}`}>
                  <div>
                    <div className="font-bold text-[#102B50]">
                      [{String(a.severity).toUpperCase()}] {String(a.alert_type)} · <span className="font-mono">{String(a.ip_address)}</span>
                    </div>
                    <div className="text-[#202B38]/75 mt-0.5">{String(a.details)}</div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => postAction({ action: "block_ip", ipAddress: a.ip_address, reason: String(a.alert_type) }, `Blocked ${String(a.ip_address)}`)}
                      className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold"
                    >
                      Block IP
                    </button>
                    {!a.resolved && (
                      <button
                        type="button"
                        onClick={() => postAction({ action: "resolve_security_alert", alertId: a.id }, "Alert resolved.")}
                        className="px-2.5 py-1 rounded-lg bg-white border border-[#D4E4F7] font-bold text-[#102B50]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-5 enterprise-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2">
            <ShieldBan className="w-4 h-4 text-[#1769D2]" /> Blocked IPs ({blockedIps.length})
          </h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postAction({ action: "block_ip", ipAddress: manualIp, reason: manualReason }, "IP blocked.");
              setManualIp("");
            }}
            className="flex flex-col sm:flex-row gap-2 text-xs"
          >
            <input required type="text" value={manualIp} onChange={(e) => setManualIp(e.target.value)} placeholder="IP Address" className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#D4E4F7] font-mono" />
            <input type="text" value={manualReason} onChange={(e) => setManualReason(e.target.value)} placeholder="Reason" className="w-full sm:w-28 px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            <button type="submit" className="px-3 py-2 rounded-xl bg-red-600 text-white font-bold shrink-0">Block</button>
          </form>
          <div className="space-y-2 max-h-52 overflow-y-auto text-xs">
            {blockedIps.map((b) => (
              <div key={String(b.ip_address)} className="p-2.5 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-between">
                <div>
                  <div className="font-mono font-bold text-[#102B50]">{String(b.ip_address)}</div>
                  <div className="text-[10px] text-[#202B38]/65">{String(b.reason)}</div>
                </div>
                <button type="button" onClick={() => postAction({ action: "unblock_ip", ipAddress: b.ip_address }, "IP unblocked.")} className="text-[#1769D2] font-bold hover:underline">
                  Unblock
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ACTIVE AUTH SESSIONS & USERS RBAC */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 enterprise-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#1769D2]" /> Users &amp; RBAC (Edit / Suspend / Delete)
          </h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postAction({ action: "create_user", ...newUser }, "User provisioned.");
              setNewUser({ name: "", email: "", password: "", role: "dispatcher", companyName: "Turan Union Logistics" });
            }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs"
          >
            <input required type="text" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} placeholder="Full Name" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            <input required type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} placeholder="Email" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            <input required type="password" minLength={8} value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} placeholder="Password (8+)" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} className="px-3 py-2 rounded-xl border border-[#D4E4F7] bg-white">
              <option value="dispatcher">dispatcher</option>
              <option value="admin">admin</option>
              <option value="driver">driver</option>
              <option value="customer">customer</option>
            </select>
            <button type="submit" className="sm:col-span-2 py-2 rounded-xl bg-[#102B50] text-white font-bold">+ Provision User</button>
          </form>

          <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
            {users.map((u) => (
              <div key={String(u.id)} className="p-3 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-[#102B50]">{String(u.name)}</div>
                  <div className="text-[#202B38]/70">{String(u.email)}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <select defaultValue={String(u.role)} onChange={(e) => postAction({ action: "update_user_role", userId: u.id, role: e.target.value, status: u.status }, "Role updated.")} className="px-2 py-1 rounded-lg border border-[#D4E4F7] bg-white font-semibold">
                    <option value="admin">admin</option>
                    <option value="dispatcher">dispatcher</option>
                    <option value="customer">customer</option>
                    <option value="driver">driver</option>
                  </select>
                  <select defaultValue={String(u.status)} onChange={(e) => postAction({ action: "update_user_role", userId: u.id, role: u.role, status: e.target.value }, "Status updated.")} className="px-2 py-1 rounded-lg border border-[#D4E4F7] bg-white font-semibold">
                    <option value="active">active</option>
                    <option value="suspended">suspended</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => postAction({ action: "delete_user", userId: u.id }, "User deleted.")}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                    title="Delete User"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="enterprise-card rounded-2xl p-6">
            <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2 mb-3">
              <Lock className="w-4 h-4 text-[#1769D2]" /> Active &amp; Recent Auth Sessions
            </h3>
            <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
              {authSessions.map((s) => (
                <div key={String(s.jti)} className="p-2.5 rounded-xl border border-[#E2ECF7] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-[#102B50] truncate">{String(s.email)} ({String(s.role)})</div>
                    <div className="text-[10px] text-[#202B38]/65 font-mono">{String(s.ip_address)} · {s.revoked ? "REVOKED" : "ACTIVE"}</div>
                  </div>
                  {!s.revoked && (
                    <button type="button" onClick={() => postAction({ action: "revoke_auth_session", jti: s.jti }, "Session revoked.")} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 font-bold shrink-0">
                      Force Logout
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="enterprise-card rounded-2xl p-6">
            <h3 className="text-base font-bold text-[#102B50] mb-3">Immutable Audit Trail</h3>
            <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
              {auditLogs.map((log) => (
                <div key={String(log.id)} className="p-2.5 rounded-xl border border-[#E2ECF7]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1769D2]">{String(log.action)}</span>
                    <span className="text-[10px] text-[#202B38]/60">{String(log.created_at)}</span>
                  </div>
                  <div className="text-[#102B50] font-semibold mt-0.5">
                    {String(log.actor_email)} → {String(log.target_type)} ({String(log.ip_address || "—")})
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
