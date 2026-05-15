"use client";
import { useState } from "react";
import { useTenantContext } from "@/hooks/useTenantContext";
import { DealProvider } from "@/hooks/useDealContext";
import Sidebar from "@/components/Sidebar";
import DashboardPage from "@/components/pages/DashboardPage";
import RevenueGraphPage from "@/components/pages/RevenueGraphPage";
import InteractionsPage from "@/components/pages/InteractionsPage";
import ConnectorsPage from "@/components/pages/ConnectorsPage";
import DataCapturePage from "@/components/pages/DataCapturePage";
import ExportPage from "@/components/pages/ExportPage";
import CompliancePage from "@/components/pages/CompliancePage";
import AccountsPage from "@/components/pages/AccountsPage";
import AIContextPage from "@/components/pages/AIContextPage";

export type PageId = "dashboard"|"revenue-graph"|"interactions"|"accounts"|"data-capture"|"connectors"|"ai-context"|"export"|"compliance";

export default function Home() {
  const [activePage, setActivePage] = useState<PageId>("dashboard");
  const { tenantId, tenantName, loading, error } = useTenantContext();

  if (loading) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", flexDirection:"column", gap:16, background:"var(--bg-base)" }}>
      <div style={{ fontSize:32 }}>⟳</div>
      <div style={{ fontSize:14, color:"var(--text-muted)" }}>Connecting to CRM…</div>
    </div>
  );

  if (error || !tenantId) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", flexDirection:"column", gap:16, background:"var(--bg-base)" }}>
      <div style={{ fontSize:32 }}>⚠️</div>
      <div style={{ fontSize:14, color:"var(--accent-rose)" }}>Backend unreachable — ensure NestJS is running on port 4000</div>
    </div>
  );

  const renderPage = () => {
    const props = { tenantId };
    switch (activePage) {
      case "dashboard":      return <DashboardPage {...props} />;
      case "revenue-graph":  return <RevenueGraphPage {...props} />;
      case "interactions":   return <InteractionsPage {...props} />;
      case "accounts":       return <AccountsPage {...props} />;
      case "data-capture":   return <DataCapturePage tenantId={tenantId} />;
      case "connectors":     return <ConnectorsPage {...props} />;
      case "ai-context":     return <AIContextPage {...props} />;
      case "export":         return <ExportPage {...props} />;
      case "compliance":     return <CompliancePage {...props} />;
    }
  };

  return (
    <DealProvider>
      <div className="app-layout">
        <Sidebar activePage={activePage} setActivePage={setActivePage} tenantId={tenantId ?? ""} tenantName={tenantName ?? ""} setTenantId={() => {}} />
        <main className="main-content">{renderPage()}</main>
      </div>
    </DealProvider>
  );
}
