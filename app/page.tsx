"use client";
import { useEffect, useRef, useState, useCallback } from "react";

const STATUS_STYLE: Record<string, { bg: string; light: string; dot: string; border: string }> = {
  Green: { bg: "#15803d", light: "#dcfce7", dot: "#22c55e", border: "#16a34a" },
  Blue: { bg: "#1d4ed8", light: "#dbeafe", dot: "#3b82f6", border: "#2563eb" },
  Red: { bg: "#b91c1c", light: "#fee2e2", dot: "#ef4444", border: "#dc2626" },
};

function getStatusOptions(attemptNo: number): string[] {
  if (attemptNo <= 1) return ["Green"];
  if (attemptNo === 2) return ["Blue"];
  return ["Green", "Red"]; // 3rd attempt and above
}

function getDefaultStatus(attemptNo: number): string {
  if (attemptNo <= 1) return "Green";
  if (attemptNo === 2) return "Blue";
  return "Red"; // default Red for 3rd+
}

// ─── Types ────────────────────────────────────────────────────────────────────
interface User {
  ntLogin: string; employeeId: string; empName: string;
  isAdmin: boolean; isSuperAdmin: boolean;
  role: "employee" | "admin" | "superadmin";
}
interface Record_ {
  id: number; fiber_id: string; model: string | null; machine: string | null;
  operator: string | null; operator_id: string | null; reason_for_throw: string | null;
  status_color: string | null; throw_count: number | null; remarks: string | null;
  recorded_at: string; updated_at: string; attempt_no: number;
  deleted_at?: string | null; deleted_by?: string | null;
}
interface AdminRow {
  id: number; nt_login: string; emp_name: string; employee_id: string;
  added_by: string; created_at: string; role_type?: string;
}
interface ScannedItem {
  fiber_id: string; status: string; isDuplicate: boolean;
  existingId?: number; attemptNo: number; allowedStatuses: string[];
}
interface ModelRow { id: number; name: string; sort_order: number; }
interface MachineRow { id: number; model_id: number; name: string; sort_order: number; }
interface ReasonRow { id: number; name: string; requires_remarks: boolean; sort_order: number; }
type TabId = "add" | "records" | "deleted" | "roles" | "settings";

// ─── Icons ────────────────────────────────────────────────────────────────────
const Ico = {
  Lock: () => <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>,
  Eye: ({ show }: { show: boolean }) => show ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg> : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><line x1="1" y1="1" x2="23" y2="23" /></svg>,
  Check: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>,
  X: ({ s = 18 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>,
  Logout: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>,
  Plus: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>,
  Trash: ({ s = 13 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg>,
  Edit: () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>,
  Search: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>,
  Refresh: ({ spin }: { spin?: boolean }) => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={spin ? { animation: "spinZ .8s linear infinite" } : {}}><polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" /></svg>,
  Download: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>,
  Shield: ({ s = 22 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>,
  Scan: () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="5" height="5" rx="1" /><rect x="16" y="3" width="5" height="5" rx="1" /><rect x="3" y="16" width="5" height="5" rx="1" /><path d="M21 16h-3a2 2 0 0 0-2 2v3" /><path d="M21 21v.01" /><path d="M12 7v3a2 2 0 0 1-2 2H7" /><path d="M3 12h.01" /><path d="M12 3h.01" /><path d="M12 16v.01" /><path d="M16 12h1" /><path d="M21 12v.01" /><path d="M12 21v-1" /></svg>,
  Bar: () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>,
  Alert: () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>,
  User: ({ s = 22 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>,
  Clock: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>,
  TrashBin: ({ s = 18 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><path d="M3 6H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M8 6V4C8 3.44772 8.44772 3 9 3H15C15.5523 3 16 3.44772 16 4V6" stroke="currentColor" strokeWidth="2" /><path d="M19 6L18 20C18 20.5523 17.5523 21 17 21H7C6.44772 21 6 20.5523 6 20L5 6" stroke="currentColor" strokeWidth="2" /><path d="M10 11V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M14 11V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>,
  Crown: ({ s = 22 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 20h20" /><path d="M5 20V10l7-7 7 7v10" /><path d="M9 20v-5h6v5" /></svg>,
  NoAccess: ({ s = 14 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /></svg>,
  Settings: ({ s = 22 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>,
};

// ─── Live Clock ───────────────────────────────────────────────────────────────
function LiveClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const tz = { timeZone: "Asia/Kuala_Lumpur" } as const;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--surface2)", border: "1px solid var(--border2)", borderRadius: 10, padding: "8px 14px" }}>
      <Ico.Clock />
      <div>
        <div style={{ fontSize: "0.67rem", color: "var(--muted)", letterSpacing: "0.05em", textTransform: "uppercase" }}>{now.toLocaleDateString("en-MY", { ...tz, weekday: "short", year: "numeric", month: "short", day: "numeric" })}</div>
        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: "0.9rem", color: "var(--accent)", fontWeight: 700 }}>{now.toLocaleTimeString("en-MY", { ...tz, hour: "2-digit", minute: "2-digit", second: "2-digit" })}</div>
      </div>
    </div>
  );
}

function StatusBadge({ color }: { color: string | null }) {
  const s = color ? STATUS_STYLE[color] : null;
  if (!s || !color) return <span style={{ color: "var(--muted)", fontSize: "0.82rem" }}>—</span>;
  return <span style={{ background: s.light, color: s.bg, border: `1.5px solid ${s.border}`, borderRadius: 9999, padding: "3px 12px", fontSize: "0.73rem", fontWeight: 700, letterSpacing: "0.05em", display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 7, height: 7, borderRadius: "50%", background: s.dot, flexShrink: 0, display: "inline-block" }} />{color}</span>;
}

function RoleBadge({ user }: { user: User }) {
  if (user.isSuperAdmin) return <span style={{ background: "rgba(168,85,247,0.15)", color: "#c084fc", border: "1px solid rgba(168,85,247,0.4)", borderRadius: 9999, padding: "2px 10px", fontSize: "0.62rem", fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase" }}>👑 Super Admin</span>;
  if (user.isAdmin) return <span style={{ background: "rgba(250,204,21,0.12)", color: "#fde047", border: "1px solid rgba(250,204,21,0.35)", borderRadius: 9999, padding: "2px 10px", fontSize: "0.62rem", fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase" }}>⚡ Admin</span>;
  return <span style={{ background: "rgba(34,197,94,0.1)", color: "#86efac", border: "1px solid rgba(34,197,94,0.25)", borderRadius: 9999, padding: "2px 10px", fontSize: "0.62rem", fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase" }}>Employee</span>;
}

function AppHeader({ user, onLogout }: { user: User; onLogout: () => void }) {
  const iconBg = user.isSuperAdmin ? "linear-gradient(135deg,#a855f7,#7c3aed)" : user.isAdmin ? "linear-gradient(135deg,var(--accent),var(--accent2))" : "linear-gradient(135deg,#22c55e,#16a34a)";
  const borderColor = user.isSuperAdmin ? "rgba(168,85,247,0.4)" : user.isAdmin ? "rgba(250,204,21,0.35)" : "rgba(34,197,94,0.3)";
  const dotColor = user.isSuperAdmin ? "#a855f7" : user.isAdmin ? "#facc15" : "var(--green)";
  return (
    <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28, gap: 16, flexWrap: "wrap", borderBottom: "1px solid var(--border)", paddingBottom: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 48, height: 48, borderRadius: 12, background: iconBg, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", boxShadow: "0 0 20px rgba(0,212,255,0.4)" }}>
          {user.isSuperAdmin ? <Ico.Crown s={24} /> : user.isAdmin ? <Ico.Shield s={24} /> : <Ico.Scan />}
        </div>
        <div>
          <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#fff", letterSpacing: "-0.02em" }}>FAU Throw Out Tracker</h1>
          <p style={{ fontSize: "0.74rem", color: "var(--muted)", marginTop: 2 }}>{user.isSuperAdmin ? "Super Admin · Full System Access" : user.isAdmin ? "Admin · Limited Access" : "Employee Portal · Add Records Only"}</p>
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <LiveClock />
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--surface2)", border: `1px solid ${borderColor}`, borderRadius: 10, padding: "8px 14px" }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: dotColor, flexShrink: 0, boxShadow: `0 0 6px ${dotColor}` }} />
          <Ico.User s={14} />
          <div>
            <div style={{ fontWeight: 700, color: "#fff", fontSize: "0.82rem", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.empName}</div>
            <div style={{ fontFamily: "'JetBrains Mono',monospace", color: dotColor, fontSize: "0.7rem", marginTop: 1 }}>ID: {user.employeeId}</div>
            <div style={{ marginTop: 3 }}><RoleBadge user={user} /></div>
          </div>
        </div>
        <button className="btn btn-logout" onClick={onLogout}><Ico.Logout />Sign Out</button>
      </div>
    </header>
  );
}

// ─── CSS ─────────────────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{--navy:#0a1628;--navy2:#0f1f3d;--navy3:#162447;--accent:#00d4ff;--accent2:#0099cc;--surface:#111827;--surface2:#1a2744;--surface3:#1e3a5f;--border:rgba(0,212,255,0.15);--border2:rgba(255,255,255,0.06);--text:#e8f4f8;--muted:#7fa8c0;--red:#ff4444;--green:#22c55e;--gold:#facc15;--purple:#a855f7;}
body{font-family:'Sora',sans-serif;background:var(--navy);color:var(--text);min-height:100vh}
.bg-grid{position:fixed;inset:0;z-index:0;background-image:linear-gradient(rgba(0,212,255,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(0,212,255,0.03) 1px,transparent 1px);background-size:40px 40px;pointer-events:none}
.bg-orb{position:fixed;border-radius:50%;filter:blur(80px);pointer-events:none;z-index:0;animation:drift 12s ease-in-out infinite alternate}
@keyframes drift{from{transform:translate(0,0)}to{transform:translate(30px,20px)}}
@keyframes spinZ{to{transform:rotate(360deg)}}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes slideUp{from{transform:translateY(24px);opacity:0}to{transform:translateY(0);opacity:1}}
@keyframes toastIn{from{transform:translateY(16px);opacity:0}to{transform:translateY(0);opacity:1}}
@keyframes sp{to{transform:rotate(360deg)}}
.page{position:relative;z-index:1;max-width:1440px;margin:0 auto;padding:24px 20px 60px}
.btn{display:inline-flex;align-items:center;gap:6px;border:none;border-radius:10px;cursor:pointer;font-family:'Sora',sans-serif;font-weight:600;transition:all .18s ease;white-space:nowrap}
.btn:disabled{opacity:.45;cursor:not-allowed;transform:none!important}
.btn-p{background:linear-gradient(135deg,var(--accent),var(--accent2));color:var(--navy);padding:10px 22px;font-size:.9rem;box-shadow:0 4px 16px rgba(0,212,255,.3)}
.btn-p:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 6px 20px rgba(0,212,255,.45)}
.btn-purple{background:linear-gradient(135deg,#a855f7,#7c3aed);color:#fff;padding:10px 22px;font-size:.9rem;font-weight:700;box-shadow:0 4px 16px rgba(168,85,247,.35)}
.btn-purple:hover:not(:disabled){transform:translateY(-1px)}
.btn-ghost{background:var(--surface2);color:var(--text);padding:10px 18px;font-size:.875rem;border:1px solid var(--border);text-decoration:none;display:inline-flex;align-items:center;gap:6px;border-radius:10px}
.btn-ghost:hover{background:var(--surface3);border-color:var(--accent)}
.btn-danger{background:var(--red);color:#fff;padding:10px 18px;font-size:.875rem;border-radius:10px;border:none;display:inline-flex;align-items:center;gap:6px}
.btn-danger:hover{opacity:.85}
.btn-cancel{background:var(--surface2);color:var(--muted);padding:10px 18px;font-size:.875rem;border-radius:10px;border:1px solid var(--border2);display:inline-flex;align-items:center;gap:6px}
.btn-cancel:hover{color:var(--text)}
.btn-sm{padding:5px 10px;font-size:.76rem;border-radius:7px}
.btn-edit{background:rgba(0,212,255,.1);color:var(--accent);padding:6px 10px;font-size:.75rem;border-radius:7px;border:1px solid rgba(0,212,255,.2)}
.btn-edit:hover{background:rgba(0,212,255,.2)}
.btn-del{background:rgba(255,68,68,.1);color:var(--red);padding:6px 10px;font-size:.75rem;border-radius:7px;border:1px solid rgba(255,68,68,.2)}
.btn-del:hover{background:rgba(255,68,68,.2)}
.btn-del-disabled{background:rgba(255,68,68,.04);color:rgba(255,68,68,.35);padding:6px 10px;font-size:.75rem;border-radius:7px;border:1px dashed rgba(255,68,68,.2);cursor:not-allowed;display:inline-flex;align-items:center;gap:5px}
.btn-logout{background:rgba(255,68,68,.08);color:var(--red);padding:8px 14px;font-size:.82rem;border:1px solid rgba(255,68,68,.25);border-radius:8px}
.btn-logout:hover{background:rgba(255,68,68,.18)}
.btn-ref{background:var(--surface2);color:var(--muted);padding:10px 14px;font-size:.875rem;border:1px solid var(--border2);border-radius:10px}
.btn-ref:hover:not(:disabled){color:var(--accent);border-color:var(--border)}
.spin{width:14px;height:14px;border:2px solid rgba(10,22,40,.3);border-top-color:var(--navy);border-radius:50%;animation:sp .6s linear infinite;display:inline-block;flex-shrink:0}
.spin-w{border-color:rgba(255,255,255,.2)!important;border-top-color:#fff!important}
.login-wrap{position:fixed;inset:0;z-index:200;background:rgba(4,8,18,.97);backdrop-filter:blur(20px);display:flex;align-items:center;justify-content:center;padding:20px;animation:fadeIn .25s ease}
.login-card{background:var(--navy2);border:1px solid var(--border);border-radius:24px;padding:42px 38px;width:100%;max-width:430px;box-shadow:0 32px 80px rgba(0,0,0,.7);animation:slideUp .25s ease;text-align:center}
.login-icon{width:72px;height:72px;border-radius:18px;background:linear-gradient(135deg,var(--accent),var(--accent2));display:flex;align-items:center;justify-content:center;color:var(--navy);margin:0 auto 20px}
.login-title{font-size:1.5rem;font-weight:800;color:#fff;margin-bottom:6px}
.login-sub{font-size:.82rem;color:var(--muted);margin-bottom:28px}
.login-form{text-align:left;display:flex;flex-direction:column;gap:15px}
.lf{display:flex;flex-direction:column;gap:6px}
.lf label{font-size:.72rem;font-weight:600;color:var(--muted);letter-spacing:.07em;text-transform:uppercase}
.li-wrap{position:relative}
.li{width:100%;background:var(--surface);border:1px solid var(--border2);border-radius:10px;padding:12px 44px 12px 14px;color:var(--text);font-family:'Sora',sans-serif;font-size:.9rem;transition:border-color .2s}
.li:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px rgba(0,212,255,.12)}
.leye{position:absolute;right:12px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:var(--muted);display:flex;align-items:center;padding:2px}
.leye:hover{color:var(--text)}
.lerr{background:rgba(255,68,68,.08);border:1px solid rgba(255,68,68,.3);border-radius:10px;padding:10px 14px;font-size:.82rem;color:#ff8888;display:flex;align-items:center;gap:8px}
.lbtn{width:100%;padding:13px;font-size:.95rem;border-radius:12px;margin-top:4px;justify-content:center}
.lfooter{margin-top:18px;font-size:.72rem;color:var(--muted);line-height:1.5}
.role-detected{border-radius:10px;padding:12px 16px;display:flex;align-items:center;gap:10px;margin-bottom:16px;font-size:.83rem;font-weight:600;animation:fadeIn .3s ease}
.role-superadmin{background:rgba(168,85,247,.1);border:1px solid rgba(168,85,247,.4);color:#c084fc}
.role-admin{background:rgba(250,204,21,.08);border:1px solid rgba(250,204,21,.35);color:#fde047}
.role-emp{background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.3);color:#86efac}
.role-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0}
.tabs{display:flex;gap:4px;margin-bottom:28px;background:var(--surface2);border:1px solid var(--border2);border-radius:13px;padding:4px;width:fit-content;flex-wrap:wrap}
.tab{padding:9px 22px;border-radius:9px;border:none;cursor:pointer;font-family:'Sora',sans-serif;font-weight:600;font-size:.85rem;color:var(--muted);background:transparent;transition:all .18s;display:flex;align-items:center;gap:7px}
.tab.on{background:linear-gradient(135deg,var(--accent),var(--accent2));color:var(--navy)}
.tab.on-purple{background:linear-gradient(135deg,#a855f7,#7c3aed);color:#fff}
.tab:not(.on):not(.on-purple):hover{color:var(--text)}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin-bottom:28px}
.stat{background:var(--surface2);border:1px solid var(--border2);border-radius:14px;padding:20px;position:relative;overflow:hidden;transition:transform .2s;display:flex;align-items:center;gap:16px}
.stat:hover{transform:translateY(-2px)}
.stat::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,var(--accent),transparent)}
.stat.s-red::before{background:linear-gradient(90deg,#ef4444,transparent)}
.stat.s-grn::before{background:linear-gradient(90deg,var(--green),transparent)}
.stat.s-gold::before{background:linear-gradient(90deg,var(--gold),transparent)}
.stat.s-purple::before{background:linear-gradient(90deg,var(--purple),transparent)}
.sico{width:46px;height:46px;border-radius:12px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:rgba(0,212,255,.1);color:var(--accent)}
.sico.r{background:rgba(255,68,68,.1);color:#ff6b6b}
.sico.g{background:rgba(34,197,94,.1);color:var(--green)}
.sico.y{background:rgba(250,204,21,.1);color:var(--gold)}
.sico.p{background:rgba(168,85,247,.1);color:var(--purple)}
.slabel{font-size:.7rem;color:var(--muted);font-weight:500;letter-spacing:.08em;text-transform:uppercase}
.sval{font-size:2rem;font-weight:800;color:#fff;margin-top:4px;font-family:'JetBrains Mono',monospace;line-height:1}
.sname{font-size:.9rem;font-weight:700;color:#fff;margin-top:4px}
.ssub{font-size:.7rem;color:var(--green);margin-top:2px;font-family:'JetBrains Mono',monospace}
.toolbar{display:flex;gap:12px;margin-bottom:20px;flex-wrap:wrap;align-items:center}
.srch{position:relative;flex:1;min-width:200px}
.srch input{width:100%;background:var(--surface2);border:1px solid var(--border2);border-radius:10px;padding:10px 14px 10px 38px;color:var(--text);font-family:'Sora',sans-serif;font-size:.875rem;transition:border-color .2s}
.srch input:focus{outline:none;border-color:var(--accent)}
.srch input::placeholder{color:var(--muted)}
.srch-ico{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--muted);display:flex;align-items:center}
.fsel{background:var(--surface2);border:1px solid var(--border2);border-radius:10px;padding:10px 14px;color:var(--text);font-family:'Sora',sans-serif;font-size:.875rem;cursor:pointer}
.fsel:focus{outline:none;border-color:var(--accent)}
.fsel option{background:var(--navy2)}
.twrap{background:var(--surface2);border:1px solid var(--border2);border-radius:16px;overflow:hidden}
.tscroll{overflow-x:auto}
table{width:100%;border-collapse:collapse}
thead tr{background:linear-gradient(90deg,var(--navy3),var(--surface3));border-bottom:1px solid var(--border)}
th{padding:13px 16px;text-align:left;font-size:.7rem;font-weight:700;color:var(--accent);letter-spacing:.1em;text-transform:uppercase;white-space:nowrap}
tbody tr{border-bottom:1px solid var(--border2);transition:background .15s}
tbody tr:hover{background:rgba(0,212,255,.04)}
tbody tr:last-child{border-bottom:none}
td{padding:11px 16px;font-size:.84rem;color:var(--text);white-space:nowrap}
td.mc{font-family:'JetBrains Mono',monospace;font-size:.79rem;color:var(--accent)}
.act{display:flex;gap:6px}
.empty{text-align:center;padding:60px 20px;color:var(--muted);display:flex;flex-direction:column;align-items:center;gap:14px}
.overlay{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.82);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:20px;animation:fadeIn .18s ease}
.modal{background:var(--navy2);border:1px solid var(--border);border-radius:20px;padding:32px;width:100%;max-width:580px;max-height:90vh;overflow-y:auto;box-shadow:0 24px 60px rgba(0,0,0,.6);animation:slideUp .2s ease}
.mhdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;padding-bottom:16px;border-bottom:1px solid var(--border2)}
.mtitle{font-size:1.1rem;font-weight:700;color:#fff}
.mx{background:none;border:none;cursor:pointer;color:var(--muted);display:flex;align-items:center;padding:4px;border-radius:6px}
.mx:hover{color:var(--text);background:rgba(255,255,255,.06)}
.fg{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.fg .full{grid-column:1/-1}
.fa{display:flex;gap:10px;justify-content:flex-end;margin-top:22px;padding-top:16px;border-top:1px solid var(--border2)}
.conf{max-width:360px;text-align:center}
.conf p{color:var(--muted);margin:12px 0 24px;font-size:.88rem}
.cact{display:flex;gap:10px;justify-content:center}
.fib-banner{background:rgba(0,212,255,.06);border:1px solid var(--border);border-radius:10px;padding:10px 14px;display:flex;align-items:center;gap:10px;margin-bottom:18px;font-size:.82rem}
.fib-dot{width:7px;height:7px;border-radius:50%;background:var(--accent);flex-shrink:0}
.fg2{display:flex;flex-direction:column;gap:6px}
.flabel{font-size:.72rem;font-weight:600;color:var(--muted);letter-spacing:.07em;text-transform:uppercase}
.fc{background:var(--surface);border:1px solid var(--border2);border-radius:10px;padding:10px 14px;color:var(--text);font-family:'Sora',sans-serif;font-size:.875rem;transition:border-color .2s,box-shadow .2s;width:100%}
.fc:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px rgba(0,212,255,.12)}
select.fc{cursor:pointer}
select.fc option{background:var(--navy2);color:var(--text)}
.scan-page{display:flex;flex-direction:column;align-items:center;gap:20px;padding-top:8px;width:100%}
.setup-card{background:var(--surface2);border:1px solid var(--border2);border-radius:18px;padding:24px;width:100%;max-width:660px}
.setup-title{font-size:.78rem;font-weight:700;color:var(--muted);letter-spacing:.1em;text-transform:uppercase;margin-bottom:14px}
.sgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.full{grid-column:1/-1}
.scan-card{background:var(--surface2);border:1px solid var(--border);border-radius:18px;padding:28px;width:100%;max-width:660px;box-shadow:0 8px 32px rgba(0,0,0,.3)}
.scan-title{font-size:1.05rem;font-weight:700;color:#fff;margin-bottom:4px}
.scan-sub{font-size:.78rem;color:var(--muted);margin-bottom:18px;line-height:1.6}
.scan-in{width:100%;background:var(--surface);border:2px solid var(--accent);border-radius:12px;padding:14px 16px;color:var(--text);font-family:'JetBrains Mono',monospace;font-size:1.05rem;letter-spacing:.04em;transition:box-shadow .2s;margin-bottom:8px}
.scan-in:focus{outline:none;box-shadow:0 0 0 4px rgba(0,212,255,.18)}
.scan-in:disabled{opacity:.6;cursor:not-allowed}
.scan-in::placeholder{color:var(--muted);font-family:'Sora',sans-serif;font-size:.88rem;letter-spacing:normal}
.chk-row{display:flex;align-items:center;gap:7px;font-size:.78rem;color:var(--muted);margin-bottom:8px;height:18px}
.chk-dot{width:7px;height:7px;border-radius:50%;background:var(--accent);animation:sp .7s linear infinite}
.slist{display:flex;flex-direction:column;gap:7px;max-height:360px;overflow-y:auto;margin-bottom:16px}
.slist::-webkit-scrollbar{width:4px}
.slist::-webkit-scrollbar-thumb{background:var(--border);border-radius:2px}
.sitem{background:var(--surface);border:1px solid var(--border2);border-radius:10px;padding:11px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;animation:fadeIn .18s ease}
.sitem.dup{border-color:rgba(239,68,68,.4);background:rgba(239,68,68,.04)}
.sitem.new{border-color:rgba(34,197,94,.22)}
.fid{font-family:'JetBrains Mono',monospace;font-size:.88rem;color:var(--accent);font-weight:500;word-break:break-all}
.dtag{font-size:.67rem;font-weight:800;color:#ef4444;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);border-radius:5px;padding:2px 7px;letter-spacing:.06em;flex-shrink:0}
.atag{font-size:.63rem;font-weight:700;color:var(--muted);background:rgba(255,255,255,.05);border:1px solid var(--border2);border-radius:5px;padding:2px 6px;letter-spacing:.04em;flex-shrink:0}
.iright{display:flex;align-items:center;gap:8px;flex-shrink:0}
.rm-btn{background:none;border:none;cursor:pointer;color:var(--muted);display:flex;align-items:center;padding:3px;border-radius:5px;transition:color .15s,background .15s}
.rm-btn:hover{color:var(--red);background:rgba(255,68,68,.1)}
.sfooter{display:flex;justify-content:space-between;align-items:center;padding-top:16px;border-top:1px solid var(--border2)}
.tc-badge{background:rgba(0,212,255,.07);border:1px solid var(--border);border-radius:12px;padding:10px 20px;display:flex;align-items:center;gap:12px}
.tc-num{font-family:'JetBrains Mono',monospace;font-size:2.2rem;font-weight:800;color:var(--accent);line-height:1}
.tc-lbl{font-size:.68rem;color:var(--muted);font-weight:600;text-transform:uppercase;letter-spacing:.08em}
.abox{background:var(--surface2);border:1px solid var(--border2);border-radius:14px;padding:22px;margin-bottom:20px}
.abox-title{font-size:.78rem;font-weight:700;color:var(--muted);letter-spacing:.09em;text-transform:uppercase;margin-bottom:16px;display:flex;align-items:center;gap:8px}
.atable{width:100%;border-collapse:collapse;font-size:.82rem}
.atable th{text-align:left;padding:9px 12px;font-size:.69rem;color:var(--accent);font-weight:700;letter-spacing:.08em;text-transform:uppercase;border-bottom:1px solid var(--border2)}
.atable td{padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.03);color:var(--text)}
.atable tr:last-child td{border-bottom:none}
.atable tbody tr:hover{background:rgba(0,212,255,.03)}
.add-form{display:grid;grid-template-columns:1fr 1fr 1fr 1fr auto;gap:12px;align-items:end}
.stabs{display:flex;gap:0;margin-bottom:20px;border-bottom:2px solid var(--border2)}
.stab{padding:10px 22px;border:none;cursor:pointer;font-family:'Sora',sans-serif;font-weight:600;font-size:.85rem;color:var(--muted);background:transparent;transition:all .18s;border-bottom:3px solid transparent;margin-bottom:-2px}
.stab.on{color:var(--accent);border-bottom-color:var(--accent)}
.stab:hover:not(.on){color:var(--text)}
.chk-label{display:flex;align-items:center;gap:8px;cursor:pointer;font-size:.82rem;color:var(--text)}
.chk-label input{width:15px;height:15px;accent-color:var(--accent)}
.toast{position:fixed;bottom:28px;right:28px;z-index:999;border-radius:12px;padding:13px 20px;font-size:.875rem;font-weight:500;display:flex;align-items:center;gap:9px;box-shadow:0 8px 24px rgba(0,0,0,.4);animation:toastIn .3s ease;max-width:400px}
.tok{background:var(--surface3);border:1px solid #22c55e;color:#86efac}
.ter{background:#2d0a0a;border:1px solid var(--red);color:#fca5a5}
.tdup{background:#1c1a0a;border:1px solid #f59e0b;color:#fcd34d}
@media(max-width:700px){
  .sgrid,.fg,.add-form{grid-template-columns:1fr}
  .modal,.scan-card,.setup-card,.abox{padding:20px}
  .tabs{width:100%}.sval{font-size:1.5rem}
}
`;

// ─── useSettings hook ─────────────────────────────────────────────────────────
function useSettings() {
  const [models, setModels] = useState<ModelRow[]>([]);
  const [machines, setMachines] = useState<MachineRow[]>([]);
  const [reasons, setReasons] = useState<ReasonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setErrors([]);
    const errs: string[] = [];

    const safeFetch = async (url: string, label: string) => {
      try {
        const r = await fetch(url);
        if (!r.ok) { errs.push(`${label}: HTTP ${r.status} — is the route created?`); return []; }
        const j = await r.json();
        return Array.isArray(j) ? j : [];
      } catch (e: any) {
        errs.push(`${label}: ${e.message}`);
        return [];
      }
    };

    const [rm, rma, rr] = await Promise.all([
      safeFetch("/api/settings/models", "Models"),
      safeFetch("/api/settings/machines", "Machines"),
      safeFetch("/api/settings/reasons", "Reasons"),
    ]);

    setModels(rm);
    setMachines(rma);
    setReasons(rr);
    setErrors(errs);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const modelNames = models.map(m => m.name);
  const machinesByModel = useCallback((modelName: string) => {
    const model = models.find(mo => mo.name === modelName);
    return model ? machines.filter(m => m.model_id === model.id).map(m => m.name) : [];
  }, [models, machines]);
  const reasonNames = reasons.map(r => r.name);
  const requiresRemarks = useCallback((reason: string) =>
    reasons.find(r => r.name === reason)?.requires_remarks ?? (reason === "Other"),
    [reasons]);

  return { models, machines, reasons, modelNames, machinesByModel, reasonNames, requiresRemarks, loading, errors, reload: load };
}

// ─── Scanner Panel ────────────────────────────────────────────────────────────
function ScannerPanel({ user, toast, modelNames, machinesByModel, reasonNames, requiresRemarks, settingsLoading }: {
  user: User; toast: (m: string, t?: "ok" | "err" | "dup") => void;
  modelNames: string[]; machinesByModel: (m: string) => string[];
  reasonNames: string[]; requiresRemarks: (r: string) => boolean; settingsLoading: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [model, setModel] = useState("");
  const [machine, setMachine] = useState("");
  const [reason, setReason] = useState("");
  const [remarks, setRemarks] = useState("");
  const [input, setInput] = useState("");
  const [items, setItems] = useState<ScannedItem[]>([]);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);

  const filteredMachines = machinesByModel(model);
  const focus = useCallback(() => { setTimeout(() => ref.current?.focus(), 60); }, []);
  useEffect(() => { ref.current?.focus(); }, []);
  useEffect(() => { if (machine && !filteredMachines.includes(machine)) setMachine(""); }, [model]);

  const onScan = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const val = input.trim();
    if (!val) return;
    if (items.find(i => i.fiber_id.toLowerCase() === val.toLowerCase())) { toast(`Already in list: ${val}`, "dup"); setInput(""); focus(); return; }
    setChecking(true);
    try {
      const res = await fetch(`/api/records/check?fiber_id=${encodeURIComponent(val)}`);
      const data = await res.json();
      if (data.exists) {
        const next = (data.record.attempt_no ?? 1) + 1;
        setItems(p => [...p, { fiber_id: val, status: getDefaultStatus(next), isDuplicate: true, existingId: data.record.id, attemptNo: next, allowedStatuses: getStatusOptions(next) }]);
        toast(`Retry #${next}: ${val}`, "dup");
      } else {
        setItems(p => [...p, { fiber_id: val, status: getDefaultStatus(1), isDuplicate: false, attemptNo: 1, allowedStatuses: getStatusOptions(1) }]);
      }
    } catch {
      setItems(p => [...p, { fiber_id: val, status: getDefaultStatus(1), isDuplicate: false, attemptNo: 1, allowedStatuses: getStatusOptions(1) }]);
    } finally { setChecking(false); }
    setInput(""); focus();
  };

  const remove = (fid: string) => { setItems(p => p.filter(i => i.fiber_id !== fid)); focus(); };

  const submit = async () => {
    if (saving || items.length === 0) return;
    if (!model) { toast("Model is required.", "err"); return; }
    if (!machine) { toast("Machine is required.", "err"); return; }
    if (!reason) { toast("Reason is required.", "err"); return; }
    if (requiresRemarks(reason) && !remarks.trim()) { toast("Remarks is required for this reason.", "err"); return; }
    setSaving(true); let ok = 0, fail = 0;
    for (const item of items) {
      try {
        const payload = { fiber_id: item.fiber_id, model, machine, operator: user.empName, operator_id: user.employeeId, reason_for_throw: reason, status_color: item.status, remarks, attempt_no: item.attemptNo, throw_count: 1 };
        const res = item.isDuplicate && item.existingId
          ? await fetch(`/api/records/${item.existingId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
          : await fetch("/api/records", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (res.ok) ok++; else fail++;
      } catch { fail++; }
    }
    setSaving(false);
    if (ok > 0) { toast(`✓ ${ok} fiber${ok > 1 ? "s" : ""} saved!`); setItems([]); setRemarks(""); setInput(""); focus(); }
    if (fail > 0) toast(`${fail} failed to save`, "err");
  };

  if (settingsLoading) return <div className="empty"><p>Loading configuration…</p></div>;

  return (
    <div className="scan-page">
      <div className="setup-card">
        <div className="setup-title">Session Setup</div>
        <div className="sgrid">
          <div className="fg2"><label className="flabel">Model</label>
            <select className="fc" value={model} onChange={e => { setModel(e.target.value); focus(); }}>
              <option value="">Select Model</option>
              {modelNames.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="fg2"><label className="flabel">Machine</label>
            <select className="fc" value={machine} onChange={e => { setMachine(e.target.value); focus(); }} disabled={!model}>
              <option value="">{model ? "Select Machine" : "Select Model First"}</option>
              {filteredMachines.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="fg2"><label className="flabel">Reason for Throw</label>
            <select className="fc" value={reason} onChange={e => { setReason(e.target.value); focus(); }}>
              <option value="">Select Reason</option>
              {reasonNames.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="fg2 full">
            <label className="flabel">Remarks {requiresRemarks(reason) ? "(Required)" : "(Optional)"}</label>
            <input type="text" className="fc" placeholder="Optional remarks…" value={remarks} onChange={e => setRemarks(e.target.value)} onBlur={focus} />
          </div>
        </div>
      </div>
      <div className="scan-card">
        <div className="scan-title">Scan Serial Number</div>
        <div className="scan-sub">Scan or type a Serial Number then press <strong style={{ color: "var(--accent)" }}>Enter</strong>. Cursor returns automatically.</div>
        <input ref={ref} className="scan-in" type="text" placeholder="Scan Serial Number here and press Enter…" value={input} onChange={e => setInput(e.target.value)} onKeyDown={onScan} disabled={checking || saving} autoComplete="off" autoCorrect="off" spellCheck={false} />
        <div className="chk-row">{checking && <><span className="chk-dot" /><span>Checking database…</span></>}</div>
        {items.length > 0 && (
          <div className="slist">
            {items.map(item => {
              const s = STATUS_STYLE[item.status];
              return (
                <div key={item.fiber_id} className={`sitem ${item.isDuplicate ? "dup" : "new"}`}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1 }}>
                    <span style={{ width: 9, height: 9, borderRadius: "50%", background: s?.dot || "#aaa", flexShrink: 0, display: "inline-block" }} />
                    <span className="fid">{item.fiber_id}</span>
                    {item.isDuplicate ? <span className="dtag">RETRY #{item.attemptNo}</span> : <span className="atag">Attempt 1</span>}
                  </div>
                  <div className="iright">
                    {item.allowedStatuses.length > 1 ? (
                      <div style={{ display: "flex", gap: 5 }}>
                        {item.allowedStatuses.map(s => {
                          const st = STATUS_STYLE[s];
                          const isSelected = item.status === s;
                          return (
                            <button
                              key={s}
                              onClick={() => setItems(p => p.map(i =>
                                i.fiber_id === item.fiber_id ? { ...i, status: s } : i
                              ))}
                              style={{
                                background: isSelected ? st.light : "transparent",
                                color: isSelected ? st.bg : "var(--muted)",
                                border: `1.5px solid ${isSelected ? st.border : "var(--border2)"}`,
                                borderRadius: 9999,
                                padding: "3px 12px",
                                fontSize: "0.73rem",
                                fontWeight: 700,
                                letterSpacing: "0.05em",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 5,
                                cursor: "pointer",
                                transition: "all .15s",
                              }}
                            >
                              <span style={{
                                width: 7,
                                height: 7,
                                borderRadius: "50%",
                                background: isSelected ? st.dot : "var(--muted)",
                                flexShrink: 0,
                                display: "inline-block",
                              }} />
                              {s}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <StatusBadge color={item.status} />
                    )}
                    <button className="rm-btn" onClick={() => remove(item.fiber_id)}><Ico.X s={13} /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div className="sfooter">
          <div className="tc-badge"><div className="tc-num">{items.length}</div><div className="tc-lbl">Throw{items.length !== 1 ? "s" : ""}<br />Scanned</div></div>
          <button className="btn btn-p" disabled={saving || items.length === 0 || checking} onClick={submit} style={{ padding: "12px 30px", fontSize: ".95rem" }}>
            {saving ? <><span className="spin" />Saving…</> : <><Ico.Check />Submit{items.length > 0 ? ` (${items.length})` : ""}</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Settings Panel (Super Admin only) ───────────────────────────────────────
function SettingsPanel({ toast, settings }: { toast: (m: string, t?: "ok" | "err" | "dup") => void; settings: ReturnType<typeof useSettings>; }) {
  const { models, machines, reasons, reload, loading, errors } = settings;

  // ── ALL hooks must be at the top — no hooks after any return ──
  const [stab, setStab] = useState<"models" | "machines" | "reasons">("models");

  const [newModel, setNewModel] = useState("");
  const [editModel, setEditModel] = useState<ModelRow | null>(null);
  const [editModelName, setEditModelName] = useState("");

  const [newMachineName, setNewMachineName] = useState("");
  const [newMachineModel, setNewMachineModel] = useState("");
  const [editMachine, setEditMachine] = useState<MachineRow | null>(null);
  const [editMachineName, setEditMachineName] = useState("");
  const [editMachineModel, setEditMachineModel] = useState("");

  const [newReason, setNewReason] = useState("");
  const [newReasonRemarks, setNewReasonRemarks] = useState(false);
  const [editReason, setEditReason] = useState<ReasonRow | null>(null);
  const [editReasonName, setEditReasonName] = useState("");
  const [editReasonRemarks, setEditReasonRemarks] = useState(false);

  // ── Conditional renders AFTER all hooks ──
  if (loading) return (
    <div className="empty"><div className="chk-dot" style={{ width: 18, height: 18, borderWidth: 3 }} /><p>Loading settings from database…</p></div>
  );

  if (errors.length > 0) return (
    <div className="abox" style={{ borderColor: "rgba(255,68,68,.4)" }}>
      <div className="abox-title" style={{ color: "var(--red)" }}>⚠ Could not load settings</div>
      {errors.map((e, i) => (
        <div key={i} style={{ background: "rgba(255,68,68,.08)", border: "1px solid rgba(255,68,68,.25)", borderRadius: 8, padding: "10px 14px", marginBottom: 8, fontSize: ".82rem", color: "#fca5a5", fontFamily: "'JetBrains Mono',monospace" }}>{e}</div>
      ))}
      <button className="btn btn-p" style={{ marginTop: 18 }} onClick={reload}><Ico.Refresh />Retry</button>
    </div>
  );

  const api = async (url: string, method: string, body?: object) => {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "Failed");
    return j;
  };

  const addModel = async () => {
    if (!newModel.trim()) return;
    try { await api("/api/settings/models", "POST", { name: newModel.trim() }); setNewModel(""); reload(); toast("Model added!"); }
    catch (e: any) { toast(e.message, "err"); }
  };
  const saveModel = async () => {
    if (!editModel) return;
    try { await api("/api/settings/models", "PATCH", { id: editModel.id, name: editModelName }); setEditModel(null); reload(); toast("Model updated!"); }
    catch (e: any) { toast(e.message, "err"); }
  };
  const delModel = async (id: number) => {
    try { await api("/api/settings/models", "DELETE", { id }); reload(); toast("Model deleted."); }
    catch (e: any) { toast(e.message, "err"); }
  };

  const addMachine = async () => {
    if (!newMachineName.trim() || !newMachineModel) return;
    const model = models.find(m => m.name === newMachineModel);
    if (!model) return;
    try { await api("/api/settings/machines", "POST", { model_id: model.id, name: newMachineName.trim() }); setNewMachineName(""); reload(); toast("Machine added!"); }
    catch (e: any) { toast(e.message, "err"); }
  };
  const saveMachine = async () => {
    if (!editMachine) return;
    const model = models.find(m => m.name === editMachineModel);
    try { await api("/api/settings/machines", "PATCH", { id: editMachine.id, name: editMachineName, model_id: model?.id ?? editMachine.model_id }); setEditMachine(null); reload(); toast("Machine updated!"); }
    catch (e: any) { toast(e.message, "err"); }
  };
  const delMachine = async (id: number) => {
    try { await api("/api/settings/machines", "DELETE", { id }); reload(); toast("Machine deleted."); }
    catch (e: any) { toast(e.message, "err"); }
  };

  const addReason = async () => {
    if (!newReason.trim()) return;
    try { await api("/api/settings/reasons", "POST", { name: newReason.trim(), requires_remarks: newReasonRemarks }); setNewReason(""); setNewReasonRemarks(false); reload(); toast("Reason added!"); }
    catch (e: any) { toast(e.message, "err"); }
  };
  const saveReason = async () => {
    if (!editReason) return;
    try { await api("/api/settings/reasons", "PATCH", { id: editReason.id, name: editReasonName, requires_remarks: editReasonRemarks }); setEditReason(null); reload(); toast("Reason updated!"); }
    catch (e: any) { toast(e.message, "err"); }
  };
  const delReason = async (id: number) => {
    try { await api("/api/settings/reasons", "DELETE", { id }); reload(); toast("Reason deleted."); }
    catch (e: any) { toast(e.message, "err"); }
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
        <div className="stabs" style={{ marginBottom: 0, flex: 1 }}>
          <button className={`stab ${stab === "models" ? "on" : ""}`} onClick={() => setStab("models")}>Models ({models.length})</button>
          <button className={`stab ${stab === "machines" ? "on" : ""}`} onClick={() => setStab("machines")}>Machines ({machines.length})</button>
          <button className={`stab ${stab === "reasons" ? "on" : ""}`} onClick={() => setStab("reasons")}>Reasons ({reasons.length})</button>
        </div>
        <button className="btn btn-ref" onClick={reload} style={{ marginLeft: 12, flexShrink: 0 }}><Ico.Refresh />Reload</button>
      </div>
      <div style={{ marginBottom: 20 }} />

      {stab === "models" && (
        <div className="abox">
          <div className="abox-title">Manage Models</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 12, alignItems: "end", marginBottom: 20 }}>
            <div className="fg2"><label className="flabel">New Model Name</label><input className="fc" type="text" placeholder="e.g. DR8" value={newModel} onChange={e => setNewModel(e.target.value)} onKeyDown={e => e.key === "Enter" && addModel()} /></div>
            <button className="btn btn-p" onClick={addModel} disabled={!newModel.trim()} style={{ height: 42 }}><Ico.Plus />Add</button>
          </div>
          <table className="atable">
            <thead><tr><th>ID</th><th>Model Name</th><th>Actions</th></tr></thead>
            <tbody>
              {models.map(m => (
                <tr key={m.id}>
                  <td style={{ color: "var(--muted)", fontSize: ".75rem" }}>{m.id}</td>
                  <td style={{ fontWeight: 600 }}>{editModel?.id === m.id ? <input className="fc" style={{ width: 200 }} value={editModelName} onChange={e => setEditModelName(e.target.value)} autoFocus /> : m.name}</td>
                  <td><div className="act">
                    {editModel?.id === m.id
                      ? <><button className="btn btn-p btn-sm" onClick={saveModel}><Ico.Check /></button><button className="btn btn-cancel btn-sm" onClick={() => setEditModel(null)}><Ico.X s={12} /></button></>
                      : <><button className="btn btn-edit btn-sm" onClick={() => { setEditModel(m); setEditModelName(m.name); }}><Ico.Edit /></button><button className="btn btn-del btn-sm" onClick={() => delModel(m.id)}><Ico.Trash /></button></>}
                  </div></td>
                </tr>
              ))}
              {models.length === 0 && <tr><td colSpan={3} style={{ color: "var(--muted)", textAlign: "center", padding: 20 }}>No models yet. Add one above.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {stab === "machines" && (
        <div className="abox">
          <div className="abox-title">Manage Machines</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 12, alignItems: "end", marginBottom: 20 }}>
            <div className="fg2"><label className="flabel">Model</label>
              <select className="fc" value={newMachineModel} onChange={e => setNewMachineModel(e.target.value)}>
                <option value="">Select Model</option>
                {models.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}
              </select>
            </div>
            <div className="fg2"><label className="flabel">Machine Name</label><input className="fc" type="text" placeholder="e.g. DXC01" value={newMachineName} onChange={e => setNewMachineName(e.target.value)} onKeyDown={e => e.key === "Enter" && addMachine()} /></div>
            <button className="btn btn-p" onClick={addMachine} disabled={!newMachineName.trim() || !newMachineModel} style={{ height: 42 }}><Ico.Plus />Add</button>
          </div>
          <table className="atable">
            <thead><tr><th>Model</th><th>Machine Name</th><th>Actions</th></tr></thead>
            <tbody>
              {machines.map(m => {
                const mName = models.find(mo => mo.id === m.model_id)?.name || "?";
                return (
                  <tr key={m.id}>
                    <td style={{ color: "var(--accent)", fontSize: ".8rem", fontFamily: "'JetBrains Mono',monospace" }}>
                      {editMachine?.id === m.id ? <select className="fc" style={{ width: 120 }} value={editMachineModel} onChange={e => setEditMachineModel(e.target.value)}>{models.map(mo => <option key={mo.id} value={mo.name}>{mo.name}</option>)}</select> : mName}
                    </td>
                    <td style={{ fontWeight: 600 }}>{editMachine?.id === m.id ? <input className="fc" style={{ width: 160 }} value={editMachineName} onChange={e => setEditMachineName(e.target.value)} autoFocus /> : m.name}</td>
                    <td><div className="act">
                      {editMachine?.id === m.id
                        ? <><button className="btn btn-p btn-sm" onClick={saveMachine}><Ico.Check /></button><button className="btn btn-cancel btn-sm" onClick={() => setEditMachine(null)}><Ico.X s={12} /></button></>
                        : <><button className="btn btn-edit btn-sm" onClick={() => { setEditMachine(m); setEditMachineName(m.name); setEditMachineModel(mName); }}><Ico.Edit /></button><button className="btn btn-del btn-sm" onClick={() => delMachine(m.id)}><Ico.Trash /></button></>}
                    </div></td>
                  </tr>
                );
              })}
              {machines.length === 0 && <tr><td colSpan={3} style={{ color: "var(--muted)", textAlign: "center", padding: 20 }}>No machines yet. Add one above.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {stab === "reasons" && (
        <div className="abox">
          <div className="abox-title">Manage Reasons</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 12, alignItems: "end", marginBottom: 20 }}>
            <div className="fg2"><label className="flabel">New Reason</label><input className="fc" type="text" placeholder="e.g. Pass" value={newReason} onChange={e => setNewReason(e.target.value)} onKeyDown={e => e.key === "Enter" && addReason()} /></div>
            <label className="chk-label" style={{ paddingBottom: 10 }}><input type="checkbox" checked={newReasonRemarks} onChange={e => setNewReasonRemarks(e.target.checked)} />Requires Remarks</label>
            <button className="btn btn-p" onClick={addReason} disabled={!newReason.trim()} style={{ height: 42 }}><Ico.Plus />Add</button>
          </div>
          <table className="atable">
            <thead><tr><th>Reason</th><th>Requires Remarks</th><th>Actions</th></tr></thead>
            <tbody>
              {reasons.map(r => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 600 }}>{editReason?.id === r.id ? <input className="fc" style={{ width: 200 }} value={editReasonName} onChange={e => setEditReasonName(e.target.value)} autoFocus /> : r.name}</td>
                  <td>{editReason?.id === r.id
                    ? <label className="chk-label"><input type="checkbox" checked={editReasonRemarks} onChange={e => setEditReasonRemarks(e.target.checked)} />Yes</label>
                    : <span style={{ color: r.requires_remarks ? "var(--green)" : "var(--muted)", fontWeight: 600, fontSize: ".8rem" }}>{r.requires_remarks ? "✓ Yes" : "No"}</span>}
                  </td>
                  <td><div className="act">
                    {editReason?.id === r.id
                      ? <><button className="btn btn-p btn-sm" onClick={saveReason}><Ico.Check /></button><button className="btn btn-cancel btn-sm" onClick={() => setEditReason(null)}><Ico.X s={12} /></button></>
                      : <><button className="btn btn-edit btn-sm" onClick={() => { setEditReason(r); setEditReasonName(r.name); setEditReasonRemarks(r.requires_remarks); }}><Ico.Edit /></button><button className="btn btn-del btn-sm" onClick={() => delReason(r.id)}><Ico.Trash /></button></>}
                  </div></td>
                </tr>
              ))}
              {reasons.length === 0 && <tr><td colSpan={3} style={{ color: "var(--muted)", textAlign: "center", padding: 20 }}>No reasons yet. Add one above.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── App Page ─────────────────────────────────────────────────────────────────
function AppPage({ user, onLogout, toast }: { user: User; onLogout: () => void; toast: (m: string, t?: "ok" | "err" | "dup") => void; }) {
  const canSeeRecords = user.isAdmin || user.isSuperAdmin;
  const canSeeDeleted = user.isSuperAdmin;
  const canSeeRoles = user.isSuperAdmin;
  const canSeeSettings = user.isSuperAdmin;
  const canDelete = user.isSuperAdmin;
  const canExport = user.isAdmin || user.isSuperAdmin;

  const [tab, setTab] = useState<TabId>("add");
  const settings = useSettings();
  const { modelNames, machinesByModel, reasonNames, requiresRemarks } = settings;

  const [records, setRecords] = useState<Record_[]>([]);
  const [totalMatching, setTotalMatching] = useState(0);
  const [statsTotal, setStatsTotal] = useState(0);
  const [statsTodayCount, setStatsTodayCount] = useState(0);
  const [statsRedCount, setStatsRedCount] = useState(0);
  const [statsGreenCount, setStatsGreenCount] = useState(0);
  const [statsBlueCount, setStatsBlueCount] = useState(0);
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [deletedRecords, setDeletedRecords] = useState<Record_[]>([]);
  const [loading, setLoading] = useState(false);
  const [refrsh, setRefrsh] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [modelFilter, setModelFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("Daily");
  const [editRec, setEditRec] = useState<Record_ | null>(null);
  const [delRec, setDelRec] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ model: "", machine: "", reason_for_throw: "", status_color: "", remarks: "" });
  const [saving, setSaving] = useState(false);
  const [newLogin, setNewLogin] = useState("");
  const [newName, setNewName] = useState("");
  const [newEmpId, setNewEmpId] = useState("");
  const [newRoleType, setNewRoleType] = useState<"admin" | "superadmin">("admin");
  const [addingA, setAddingA] = useState(false);
  const [delAdmin, setDelAdmin] = useState<number | null>(null);
  const [editAdmin, setEditAdmin] = useState<AdminRow | null>(null);
  const [eaForm, setEaForm] = useState({ emp_name: "", employee_id: "", role_type: "admin" });
  const [eaSaving, setEaSaving] = useState(false);

  const loadRecords = async (manual = false) => {
    if (manual) setRefrsh(true); else setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: "50",
        search: search,
        status: filter,
        model: modelFilter,
        date: dateFilter,
        period: periodFilter,
      });
      const r = await fetch(`/api/records?${params.toString()}`);
      const j = await r.json();
      if (!r.ok) {
        toast(`Records error: ${j.error || r.status}`, "err");
        setRecords([]);
        return;
      }
      // new shape: { rows, totalMatching, limit }
      setRecords(Array.isArray(j) ? j : (j.rows ?? []));
      setTotalMatching(j.totalMatching ?? (Array.isArray(j) ? j.length : 0));
    } catch {
      toast("Cannot load records.", "err");
    } finally {
      setLoading(false);
      setRefrsh(false);
    }
  };
  const loadStats = async () => {
    try {
      const r = await fetch("/api/records/stats");
      if (!r.ok) return;
      const j = await r.json();
      setStatsTotal(j.total ?? 0);
      setStatsTodayCount(j.todayCount ?? 0);
      setStatsRedCount(j.redCount ?? 0);
      setStatsGreenCount(j.greenCount ?? 0);
      setStatsBlueCount(j.blueCount ?? 0);
    } catch {
      // non-critical, silently ignore
    }
  };
  const loadAdmins = async () => { try { const r = await fetch("/api/admins"); const j = await r.json(); setAdmins(Array.isArray(j) ? j : []); } catch { toast("Cannot load admins.", "err"); } };
  const loadDeleted = async () => { try { const r = await fetch("/api/deleted-records"); const j = await r.json(); setDeletedRecords(Array.isArray(j) ? j : []); } catch { toast("Cannot load deleted records.", "err"); } };

  useEffect(() => {
    if (canSeeRecords) { loadRecords(); loadStats(); }
    if (canSeeRoles) loadAdmins();
  }, []);
  useEffect(() => {
    if (tab === "deleted" && canSeeDeleted) loadDeleted();
    if (tab === "records" && canSeeRecords) { loadRecords(); loadStats(); }
    if (tab === "roles" && canSeeRoles) loadAdmins();
  }, [tab]);
  useEffect(() => {
    if (canSeeRecords && tab === "records") {
      loadRecords();
    }
  }, [search, filter, modelFilter, dateFilter, periodFilter]);

  // const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  // const todayCount = records.filter(r => r.recorded_at?.slice(0, 10) === today).length;
  // const redCount = records.filter(r => r.status_color === "Red").length;

  const filtered = records;

  const fmt = (s: string) => s ? new Date(s).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

  const openEdit = (row: Record_) => { setEditRec(row); setEditForm({ model: row.model || "", machine: row.machine || "", reason_for_throw: row.reason_for_throw || "", status_color: row.status_color || "", remarks: row.remarks || "" }); };
  const editMachines = machinesByModel(editForm.model);
  useEffect(() => { if (editForm.machine && !editMachines.includes(editForm.machine)) setEditForm(p => ({ ...p, machine: "" })); }, [editForm.model]);

  const saveEdit = async () => {
    if (!editRec || saving) return;
    if (!editForm.model) { toast("Model is required.", "err"); return; }
    if (!editForm.machine) { toast("Machine is required.", "err"); return; }
    if (!editForm.reason_for_throw) { toast("Reason is required.", "err"); return; }
    if (!editForm.status_color) { toast("Status is required.", "err"); return; }
    if (requiresRemarks(editForm.reason_for_throw) && !editForm.remarks.trim()) { toast("Remarks required.", "err"); return; }
    setSaving(true);
    try {
      const r = await fetch(`/api/records/${editRec.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...editForm, operator: editRec.operator, operator_id: editRec.operator_id }) });
      if (r.ok) { setEditRec(null); await loadRecords(); toast("Record updated!"); }
      else { const j = await r.json().catch(() => ({})); toast(j.error || "Update failed.", "err"); }
    } catch { toast("Update failed.", "err"); }
    finally { setSaving(false); }
  };

  const doDelete = async () => {
    if (delRec === null) return; const id = delRec; setDelRec(null);
    try { const r = await fetch(`/api/records/${id}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ deleted_by: user.empName }) }); if (r.ok) { await loadRecords(); toast("Record moved to deleted."); } else toast("Delete failed.", "err"); }
    catch { toast("Delete failed.", "err"); }
  };

  const canAddAdmin = !addingA && (!!newLogin.trim() || !!newEmpId.trim());
  const addAdmin = async () => {
    if (!canAddAdmin) return; setAddingA(true);
    try {
      const r = await fetch("/api/admins", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nt_login: newLogin.trim() || undefined, emp_name: newName.trim() || undefined, employee_id: newEmpId.trim() || undefined, added_by: user.ntLogin, role_type: newRoleType }) });
      if (r.ok) { setNewLogin(""); setNewName(""); setNewEmpId(""); setNewRoleType("admin"); await loadAdmins(); toast("User added!"); }
      else { const j = await r.json(); toast(j.error || "Failed.", "err"); }
    }
    catch { toast("Failed.", "err"); } finally { setAddingA(false); }
  };
  const removeAdmin = async () => {
    if (delAdmin === null) return; const id = delAdmin; setDelAdmin(null);
    try { const r = await fetch("/api/admins", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }); if (r.ok) { await loadAdmins(); toast("Role removed."); } else toast("Failed.", "err"); }
    catch { toast("Failed.", "err"); }
  };
  const openEditAdmin = (a: AdminRow) => { setEditAdmin(a); setEaForm({ emp_name: a.emp_name, employee_id: a.employee_id || "", role_type: a.role_type || "admin" }); };
  const saveEditAdmin = async () => {
    if (!editAdmin || eaSaving) return; setEaSaving(true);
    try { const r = await fetch("/api/admins", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editAdmin.id, ...eaForm }) }); if (r.ok) { setEditAdmin(null); await loadAdmins(); toast("Role updated!"); } else toast("Update failed.", "err"); }
    catch { toast("Failed.", "err"); } finally { setEaSaving(false); }
  };

  return (
    <div className="page">
      <AppHeader user={user} onLogout={onLogout} />
      <div className="tabs">
        <button className={`tab ${tab === "add" ? "on" : ""}`} onClick={() => setTab("add")}><Ico.Scan />Add Record</button>
        {canSeeRecords && <button className={`tab ${tab === "records" ? "on" : ""}`} onClick={() => setTab("records")}><Ico.Bar />Throw Records</button>}
        {canSeeDeleted && <button className={`tab ${tab === "deleted" ? "on" : ""}`} onClick={() => setTab("deleted")}><Ico.TrashBin />Deleted Records</button>}
        {canSeeRoles && <button className={`tab ${tab === "roles" ? "on-purple" : ""}`} onClick={() => setTab("roles")}><Ico.Crown s={18} />User Roles</button>}
        {canSeeSettings && <button className={`tab ${tab === "settings" ? "on-purple" : ""}`} onClick={() => setTab("settings")}><Ico.Settings s={18} />Settings</button>}
      </div>

      {tab === "add" && <ScannerPanel user={user} toast={toast} modelNames={modelNames} machinesByModel={machinesByModel} reasonNames={reasonNames} requiresRemarks={requiresRemarks} settingsLoading={settings.loading} />}

      {tab === "records" && canSeeRecords && (
        <>
          <div className="stats">
            <div className="stat">
              <div className="sico"><Ico.Bar /></div>
              <div>
                <div className="slabel">Total Records</div>
                <div className="sval mono">{statsTotal}</div>
              </div>
            </div>
            <div className="stat s-grn">
              <div className="sico g"><Ico.User s={22} /></div>
              <div>
                <div className="slabel">Today&apos;s Inputs</div>
                <div className="sval mono">{statsTodayCount}</div>
              </div>
            </div>
            <div className="stat s-red">
              <div className="sico r"><Ico.Alert /></div>
              <div>
                <div className="slabel">Critical (Red)</div>
                <div className="sval mono" style={{ color: "#f87171" }}>{statsRedCount}</div>
              </div>
            </div>
            <div className="stat" style={{ borderTop: "2px solid #22c55e" }}>
              <div className="sico g"><Ico.Check /></div>
              <div>
                <div className="slabel">Green Status</div>
                <div className="sval mono" style={{ color: "#4ade80" }}>{statsGreenCount}</div>
              </div>
            </div>
            <div className="stat" style={{ borderTop: "2px solid #3b82f6" }}>
              <div className="sico" style={{ background: "rgba(59,130,246,0.1)", color: "#60a5fa" }}><Ico.Alert /></div>
              <div>
                <div className="slabel">Blue Status</div>
                <div className="sval mono" style={{ color: "#60a5fa" }}>{statsBlueCount}</div>
              </div>
            </div>
            <div className={`stat ${user.isSuperAdmin ? "s-purple" : "s-gold"}`}>
              <div className={`sico ${user.isSuperAdmin ? "p" : "y"}`}>
                {user.isSuperAdmin ? <Ico.Crown s={22} /> : <Ico.Shield s={22} />}
              </div>
              <div>
                <div className="slabel">{user.isSuperAdmin ? "Super Admin" : "Admin"}</div>
                <div className="sname">{user.empName}</div>
                <div className="ssub">{user.employeeId}</div>
              </div>
            </div>
          </div>
          <div className="toolbar">
            <div className="srch"><span className="srch-ico"><Ico.Search /></span><input type="text" placeholder="Search records…" value={search} onChange={e => setSearch(e.target.value)} /></div>
            <select className="fsel" value={periodFilter} onChange={e => setPeriodFilter(e.target.value)}><option value="Daily">Daily</option><option value="Weekly">Weekly</option><option value="Monthly">Monthly</option></select>
            <input type="date" className="fsel" value={dateFilter} onChange={e => setDateFilter(e.target.value)} />
            <select className="fsel" value={modelFilter} onChange={e => setModelFilter(e.target.value)}>
              <option value="All">All Models</option>
              {modelNames.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <select className="fsel" value={filter} onChange={e => setFilter(e.target.value)}><option value="All">All Status</option><option value="Green">Green</option><option value="Blue">Blue</option><option value="Red">Red</option></select>
            <button className="btn btn-ref" onClick={() => { loadRecords(true); loadStats(); }} disabled={refrsh}><Ico.Refresh spin={refrsh} />{refrsh ? "Refreshing…" : "Refresh"}</button>
            {canExport && <a className="btn btn-ghost" href={`/api/export?search=${encodeURIComponent(search)}&status=${encodeURIComponent(filter)}&date=${encodeURIComponent(dateFilter)}&period=${encodeURIComponent(periodFilter)}&model=${encodeURIComponent(modelFilter)}`} target="_blank" rel="noreferrer"><Ico.Download />Export CSV</a>}
            <button className="btn btn-ghost" onClick={() => { setSearch(""); setFilter("All"); setModelFilter("All"); setDateFilter(""); setPeriodFilter("Daily"); }}>Clear</button>
          </div>
          <div style={{
            background: "rgba(0,212,255,0.06)",
            border: "1px solid rgba(0,212,255,0.15)",
            borderRadius: 10,
            padding: "9px 16px",
            marginBottom: 12,
            fontSize: ".78rem",
            color: "var(--muted)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}>
            <span style={{ color: "var(--accent)", fontWeight: 700 }}>ℹ</span>
            Showing <strong style={{ color: "var(--accent)" }}>{records.length}</strong> of{" "}
            <strong style={{ color: "var(--accent)" }}>{totalMatching}</strong> matching records
            {totalMatching > 50 && (
              <span> — use <strong style={{ color: "var(--accent)" }}>Export CSV</strong> for all</span>
            )}.
          </div>

          <div className="twrap"><div className="tscroll">
            {loading ? <div className="empty"><p>Loading…</p></div> : filtered.length === 0 ? <div className="empty"><p>No records found.</p></div> : (
              <table>
                <thead><tr><th>Recorded At</th><th>Fiber ID</th><th>Model</th><th>Machine</th><th>Operator</th><th>ID</th><th>Reason</th><th>Status</th><th>Attempt</th><th>Remarks</th><th>Actions</th></tr></thead>
                <tbody>
                  {filtered.map(row => (
                    <tr key={row.id}>
                      <td className="mc">{fmt(row.recorded_at)}</td>
                      <td className="mc">{row.fiber_id}</td>
                      <td>{row.model || "—"}</td><td>{row.machine || "—"}</td>
                      <td>{row.operator || "—"}</td><td className="mc">{row.operator_id || "—"}</td>
                      <td>{row.reason_for_throw || "—"}</td>
                      <td><StatusBadge color={row.status_color} /></td>
                      <td className="mc" style={{ color: "var(--muted)" }}>{row.attempt_no ?? 1}</td>
                      <td style={{ maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis" }}>{row.remarks || "—"}</td>
                      <td><div className="act">
                        <button className="btn btn-edit" onClick={() => openEdit(row)}><Ico.Edit /></button>
                        {canDelete ? <button className="btn btn-del" onClick={() => setDelRec(row.id)}><Ico.Trash /></button> : <span className="btn-del-disabled" title="Not authorised"><Ico.NoAccess s={12} />No Auth</span>}
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div></div>
        </>
      )}

      {tab === "deleted" && canSeeDeleted && (
        <>
          <div className="toolbar"><button className="btn btn-ref" onClick={loadDeleted}><Ico.Refresh />Refresh</button></div>
          <div className="twrap"><div className="tscroll">
            {deletedRecords.length === 0 ? <div className="empty"><p>No deleted records.</p></div> : (
              <table>
                <thead><tr><th>Deleted At</th><th>Fiber ID</th><th>Model</th><th>Machine</th><th>Status</th><th>Deleted By</th><th>Actions</th></tr></thead>
                <tbody>{deletedRecords.map(row => (
                  <tr key={row.id}>
                    <td>{row.deleted_at ? fmt(row.deleted_at) : "—"}</td>
                    <td>{row.fiber_id}</td><td>{row.model || "—"}</td><td>{row.machine || "—"}</td>
                    <td><StatusBadge color={row.status_color} /></td><td>{row.deleted_by || "—"}</td>
                    <td><div className="act"><button className="btn btn-edit" onClick={async () => { await fetch("/api/records/restore", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id }) }); loadDeleted(); loadRecords(); toast("Record restored."); }}>Restore</button></div></td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div></div>
        </>
      )}

      {tab === "roles" && canSeeRoles && (
        <>
          <div className="abox">
            <div className="abox-title"><Ico.Plus />Add User to Roles</div>
            <div className="add-form">
              <div className="fg2"><label className="flabel">NT Login</label><input className="fc" type="text" placeholder="e.g. nowesh" value={newLogin} onChange={e => setNewLogin(e.target.value)} /></div>
              <div className="fg2"><label className="flabel">Full Name</label><input className="fc" type="text" placeholder="e.g. Nowesh Kumar" value={newName} onChange={e => setNewName(e.target.value)} /></div>
              <div className="fg2"><label className="flabel">Employee ID</label><input className="fc" type="text" placeholder="e.g. 1234567" value={newEmpId} onChange={e => setNewEmpId(e.target.value)} /></div>
              <div className="fg2"><label className="flabel">Role</label><select className="fc" value={newRoleType} onChange={e => setNewRoleType(e.target.value as "admin" | "superadmin")}><option value="admin">Admin</option><option value="superadmin">Super Admin</option></select></div>
              <button className="btn btn-purple" disabled={!canAddAdmin} onClick={addAdmin} style={{ height: 42, alignSelf: "end" }}>{addingA ? <><span className="spin spin-w" />Adding…</> : <><Ico.Plus />Add</>}</button>
            </div>
            <div style={{ marginTop: 10, fontSize: ".73rem", color: "var(--muted)" }}>* NT Login or Employee ID required.</div>
          </div>
          <div className="abox">
            <div className="abox-title"><Ico.Crown s={16} />Current Roles ({admins.length})</div>
            <table className="atable">
              <thead><tr><th>NT Login</th><th>Full Name</th><th>Employee ID</th><th>Role</th><th>Added By</th><th>Added On</th><th>Actions</th></tr></thead>
              <tbody>{admins.map(a => (
                <tr key={a.id}>
                  <td style={{ fontFamily: "'JetBrains Mono',monospace", color: "var(--accent)", fontSize: ".8rem" }}>{a.nt_login || "—"}</td>
                  <td style={{ fontWeight: 600 }}>{a.emp_name}</td>
                  <td style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: ".77rem" }}>{a.employee_id || "—"}</td>
                  <td>{a.role_type === "superadmin" ? <span style={{ background: "rgba(168,85,247,0.15)", color: "#c084fc", border: "1px solid rgba(168,85,247,0.4)", borderRadius: 9999, padding: "2px 10px", fontSize: ".68rem", fontWeight: 800 }}>👑 Super Admin</span> : <span style={{ background: "rgba(250,204,21,0.12)", color: "#fde047", border: "1px solid rgba(250,204,21,0.35)", borderRadius: 9999, padding: "2px 10px", fontSize: ".68rem", fontWeight: 800 }}>⚡ Admin</span>}</td>
                  <td style={{ color: "var(--muted)", fontSize: ".77rem" }}>{a.added_by}</td>
                  <td style={{ color: "var(--muted)", fontSize: ".75rem" }}>{a.created_at ? new Date(a.created_at).toLocaleDateString("en-MY", { timeZone: "Asia/Kuala_Lumpur", day: "2-digit", month: "short", year: "numeric" }) : "—"}</td>
                  <td><div className="act">
                    <button className="btn btn-edit btn-sm" onClick={() => openEditAdmin(a)}><Ico.Edit /></button>
                    {(a.nt_login || "").toLowerCase() !== user.ntLogin.toLowerCase() && (a.employee_id || "").toLowerCase() !== user.employeeId.toLowerCase() && <button className="btn btn-del btn-sm" onClick={() => setDelAdmin(a.id)}><Ico.Trash /></button>}
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </>
      )}

      {tab === "settings" && canSeeSettings && <SettingsPanel toast={toast} settings={settings} />}

      {/* Modals */}
      {editRec && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget && !saving) setEditRec(null); }}>
          <div className="modal">
            <div className="mhdr"><h2 className="mtitle">Edit Record</h2><button className="mx" onClick={() => { if (!saving) setEditRec(null); }}><Ico.X /></button></div>
            <div className="fib-banner"><div className="fib-dot" /><span style={{ color: "var(--muted)" }}>Fiber ID: </span><span style={{ fontFamily: "'JetBrains Mono',monospace", color: "var(--accent)", marginLeft: 6, fontWeight: 700 }}>{editRec.fiber_id}</span></div>
            <div className="fg">
              <div className="fg2"><label className="flabel">Model</label><select className="fc" value={editForm.model} onChange={e => setEditForm({ ...editForm, model: e.target.value, machine: "" })}><option value="">Select Model</option>{modelNames.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
              <div className="fg2"><label className="flabel">Machine</label><select className="fc" value={editForm.machine} onChange={e => setEditForm({ ...editForm, machine: e.target.value })} disabled={!editForm.model}><option value="">{editForm.model ? "Select Machine" : "Select Model First"}</option>{editMachines.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
              <div className="fg2"><label className="flabel">Reason</label><select className="fc" value={editForm.reason_for_throw} onChange={e => setEditForm({ ...editForm, reason_for_throw: e.target.value })}><option value="">Select Reason</option>{reasonNames.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="fg2"><label className="flabel">Status</label><select className="fc" value={editForm.status_color} onChange={e => setEditForm({ ...editForm, status_color: e.target.value })}><option value="">Select</option><option value="Green">Green</option><option value="Blue">Blue</option><option value="Red">Red</option></select></div>
              <div className="fg2 full"><label className="flabel">Remarks {requiresRemarks(editForm.reason_for_throw) ? "(Required)" : "(Optional)"}</label><textarea className="fc" rows={3} value={editForm.remarks} onChange={e => setEditForm({ ...editForm, remarks: e.target.value })} style={{ resize: "vertical" }} /></div>
            </div>
            <div className="fa"><button className="btn btn-cancel" disabled={saving} onClick={() => setEditRec(null)}>Cancel</button><button className="btn btn-p" disabled={saving} onClick={saveEdit}>{saving ? <><span className="spin" />Saving…</> : <><Ico.Check />Update</>}</button></div>
          </div>
        </div>
      )}
      {delRec !== null && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget) setDelRec(null); }}>
          <div className="modal conf">
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}><Ico.Trash s={40} /></div>
            <h2 className="mtitle">Delete this record?</h2><p>Moved to Deleted Records — can be restored.</p>
            <div className="cact"><button className="btn btn-cancel" onClick={() => setDelRec(null)}>Cancel</button><button className="btn btn-danger" onClick={doDelete}><Ico.Trash />Yes, Delete</button></div>
          </div>
        </div>
      )}
      {editAdmin && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget && !eaSaving) setEditAdmin(null); }}>
          <div className="modal">
            <div className="mhdr"><h2 className="mtitle">Edit Role</h2><button className="mx" onClick={() => { if (!eaSaving) setEditAdmin(null); }}><Ico.X /></button></div>
            <div className="fib-banner"><div className="fib-dot" /><span style={{ color: "var(--muted)" }}>NT Login: </span><span style={{ fontFamily: "'JetBrains Mono',monospace", color: "var(--accent)", marginLeft: 6, fontWeight: 700 }}>{editAdmin.nt_login || "—"}</span></div>
            <div className="fg">
              <div className="fg2"><label className="flabel">Full Name</label><input className="fc" type="text" value={eaForm.emp_name} onChange={e => setEaForm({ ...eaForm, emp_name: e.target.value })} /></div>
              <div className="fg2"><label className="flabel">Employee ID</label><input className="fc" type="text" value={eaForm.employee_id} onChange={e => setEaForm({ ...eaForm, employee_id: e.target.value })} /></div>
              <div className="fg2 full"><label className="flabel">Role Type</label><select className="fc" value={eaForm.role_type} onChange={e => setEaForm({ ...eaForm, role_type: e.target.value })}><option value="admin">Admin</option><option value="superadmin">Super Admin</option></select></div>
            </div>
            <div className="fa"><button className="btn btn-cancel" disabled={eaSaving} onClick={() => setEditAdmin(null)}>Cancel</button><button className="btn btn-purple" disabled={eaSaving} onClick={saveEditAdmin}>{eaSaving ? <><span className="spin spin-w" />Saving…</> : <><Ico.Check />Update Role</>}</button></div>
          </div>
        </div>
      )}
      {delAdmin !== null && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget) setDelAdmin(null); }}>
          <div className="modal conf">
            <h2 className="mtitle">Remove this role?</h2><p>They will be treated as a regular employee on next login.</p>
            <div className="cact"><button className="btn btn-cancel" onClick={() => setDelAdmin(null)}>Cancel</button><button className="btn btn-danger" onClick={removeAdmin}><Ico.Trash />Yes, Remove</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Session ──────────────────────────────────────────────────────────────────
const LOGIN_STORAGE_KEY = "fau_tracker_auth";
const LOGIN_DURATION_MS = 24 * 60 * 60 * 1000;
function saveLoginSession(user: User) { if (typeof window === "undefined") return; localStorage.setItem(LOGIN_STORAGE_KEY, JSON.stringify({ user, expiresAt: Date.now() + LOGIN_DURATION_MS })); }
function loadLoginSession(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LOGIN_STORAGE_KEY); if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.user || !parsed?.expiresAt) { localStorage.removeItem(LOGIN_STORAGE_KEY); return null; }
    if (Date.now() > Number(parsed.expiresAt)) { localStorage.removeItem(LOGIN_STORAGE_KEY); return null; }
    const u = parsed.user as User;
    if (u.isSuperAdmin === undefined) { u.isSuperAdmin = false; u.role = u.isAdmin ? "admin" : "employee"; }
    return u;
  } catch { localStorage.removeItem(LOGIN_STORAGE_KEY); return null; }
}
function clearLoginSession() { if (typeof window === "undefined") return; localStorage.removeItem(LOGIN_STORAGE_KEY); }

// ─── Login Page ───────────────────────────────────────────────────────────────
function LoginPage({ onLogin }: { onLogin: (u: User) => void }) {
  const [uname, setUname] = useState(""); const [pass, setPass] = useState(""); const [showP, setShowP] = useState(false);
  const [loading, setLoading] = useState(false); const [err, setErr] = useState("");
  const [detected, setDetected] = useState<{ name: string; role: "employee" | "admin" | "superadmin" } | null>(null);

  const login = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!uname.trim() || !pass) { setErr("Username and password are required."); return; }
    setLoading(true); setErr(""); setDetected(null);
    try {
      const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: uname.trim(), password: pass }) });
      const text = await res.text(); let json: any;
      try { json = JSON.parse(text); } catch { throw new Error(`Server returned non-JSON: ${text.slice(0, 200)}`); }
      if (res.ok && json.success) {
        const isSuperAdmin = !!json.isSuperAdmin; const isAdmin = !!json.isAdmin || isSuperAdmin;
        const role: "employee" | "admin" | "superadmin" = isSuperAdmin ? "superadmin" : isAdmin ? "admin" : "employee";
        const u: User = { ntLogin: json.ntLogin, employeeId: json.employeeId, empName: json.empName, isAdmin, isSuperAdmin, role };
        saveLoginSession(u); setDetected({ name: u.empName, role }); setTimeout(() => onLogin(u), 1200);
      } else setErr(json.error || `Login failed (HTTP ${res.status})`);
    } catch (error: any) { setErr(error?.message || "Cannot reach login server."); }
    finally { setLoading(false); }
  };

  const roleClass = detected?.role === "superadmin" ? "role-superadmin" : detected?.role === "admin" ? "role-admin" : "role-emp";
  const roleDotColor = detected?.role === "superadmin" ? "#a855f7" : detected?.role === "admin" ? "#facc15" : "#22c55e";
  const roleLabel = detected?.role === "superadmin" ? "👑 Super Admin access — redirecting…" : detected?.role === "admin" ? "⚡ Admin access — redirecting…" : "Employee access — redirecting…";

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-icon"><Ico.Lock /></div>
        <div className="login-title">FAU Throw Out Tracker</div>
        <div className="login-sub">Sign in with your Jabil network credentials</div>
        {detected && <div className={`role-detected ${roleClass}`}><span className="role-dot" style={{ background: roleDotColor }} /><div><div style={{ fontWeight: 700 }}>{detected.name}</div><div style={{ fontSize: ".75rem", marginTop: 2, opacity: .85 }}>{roleLabel}</div></div></div>}
        <form className="login-form" onSubmit={login}>
          <div className="lf"><label>NT Login / Username</label><div className="li-wrap"><input className="li" type="text" placeholder="e.g. nowesh / 4344967" value={uname} onChange={e => { setUname(e.target.value); setErr(""); }} autoComplete="username" autoFocus disabled={loading || !!detected} /></div></div>
          <div className="lf"><label>Password</label><div className="li-wrap"><input className="li" type={showP ? "text" : "password"} placeholder="••••••••" value={pass} onChange={e => { setPass(e.target.value); setErr(""); }} autoComplete="current-password" disabled={loading || !!detected} /><button type="button" className="leye" onClick={() => setShowP(p => !p)}><Ico.Eye show={showP} /></button></div></div>
          {err && <div className="lerr"><Ico.X s={13} />{err}</div>}
          <button type="submit" className="btn btn-p lbtn" disabled={loading || !!detected}>{loading ? <><span className="spin spin-w" />Signing in…</> : detected ? <><span className="spin spin-w" />Redirecting…</> : <><Ico.Check />Sign In</>}</button>
        </form>
        <div className="lfooter">Credentials verified against the Jabil corporate directory (LDAP).</div>
      </div>
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" | "dup" } | null>(null);
  const [booting, setBooting] = useState(true);
  useEffect(() => { const u = loadLoginSession(); if (u) setUser(u); setBooting(false); }, []);
  const showToast = useCallback((msg: string, type: "ok" | "err" | "dup" = "ok") => { setToast({ msg, type }); setTimeout(() => setToast(null), 4500); }, []);
  const handleLogin = useCallback((u: User) => { saveLoginSession(u); setUser(u); }, []);
  const logout = useCallback(() => { clearLoginSession(); setUser(null); }, []);
  if (booting) return <><style>{CSS}</style><div className="bg-grid" /><div className="login-wrap"><div className="login-card" style={{ textAlign: "center" }}><div className="login-title">Loading…</div></div></div></>;
  return (
    <>
      <style>{CSS}</style>
      <div className="bg-grid" />
      <div className="bg-orb" style={{ width: 500, height: 500, top: -100, right: -100, background: "rgba(0,100,200,0.12)" }} />
      <div className="bg-orb" style={{ width: 300, height: 300, bottom: 100, left: -50, background: "rgba(0,212,255,0.06)", animationDelay: "3s" }} />
      {!user && <LoginPage onLogin={handleLogin} />}
      {user && <AppPage user={user} onLogout={logout} toast={showToast} />}
      {toast && <div className={`toast ${toast.type === "ok" ? "tok" : toast.type === "dup" ? "tdup" : "ter"}`}>{toast.type === "ok" ? <Ico.Check /> : <Ico.X s={14} />}{toast.msg}</div>}
    </>
  );
}