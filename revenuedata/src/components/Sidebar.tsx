"use client";
import { PageId } from "@/app/page";

const NAV = [
  { section: "Overview", items: [
    { id: "dashboard", icon: "⬛", label: "Dashboard" },
    { id: "revenue-graph", icon: "⬡", label: "Revenue Graph" },
  ]},
  { section: "Data Engine", items: [
    { id: "data-capture", icon: "⚡", label: "Data Capture" },
    { id: "interactions", icon: "💬", label: "Interactions" },
    { id: "accounts", icon: "🏢", label: "Accounts & Deals" },
    { id: "connectors", icon: "🔌", label: "Native Connectors" },
  ]},
  { section: "Intelligence", items: [
    { id: "ai-context", icon: "✦", label: "AI Context Layer" },
  ]},
  { section: "Governance", items: [
    { id: "export", icon: "☁", label: "Data Cloud Export" },
    { id: "compliance", icon: "🔒", label: "Compliance Settings" },
  ]},
];

type Props = {
  activePage: PageId;
  setActivePage: (p: PageId) => void;
  tenantId: string;
  tenantName: string;
  setTenantId: (t: string) => void;
};

export default function Sidebar({ activePage, setActivePage, tenantId, tenantName }: Props) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-mark">
          <div className="logo-icon">P10</div>
          <div>
            <div className="logo-text">Project 10</div>
            <div className="logo-sub">Revenue &amp; Compliance</div>
          </div>
        </div>
      </div>

      <div className="tenant-switcher">
        <div className="tenant-label">Active Tenant</div>
        <div className="tenant-name">
          {tenantName || "Loading…"}
          <span className="tenant-badge">Live</span>
        </div>
        <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 3, fontFamily: "monospace", opacity: 0.6 }}>
          {tenantId ? tenantId.slice(0, 8) + "…" : ""}
        </div>
      </div>

      {NAV.map(section => (
        <div className="nav-section" key={section.section}>
          <div className="nav-section-label">{section.section}</div>
          {section.items.map(item => (
            <div
              key={item.id}
              className={`nav-item${activePage === item.id ? " active" : ""}`}
              onClick={() => setActivePage(item.id as PageId)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      ))}

      <div className="sidebar-footer">
        <div className="user-card">
          <div className="user-avatar">AT</div>
          <div className="user-info">
            <div className="user-name">Alex Turner</div>
            <div className="user-role">Revenue Ops</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
