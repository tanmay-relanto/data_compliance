"use client";
import { useState, useEffect } from "react";
import { revenueMetrics, revenueTrend, interactionTrend, accounts as mockAccounts, deals as mockDeals, interactions as mockInteractions } from "@/lib/mockData";
import MockBadge from "@/components/MockBadge";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

const API = "http://localhost:4000";
const fmt = (n: number) => n >= 1000000 ? `$${(n/1000000).toFixed(2)}M` : `$${(n/1000).toFixed(0)}K`;

export default function DashboardPage({ tenantId }: { tenantId: string }) {
  const [liveAccounts, setLiveAccounts] = useState<any[]>([]);
  const [liveDeals, setLiveDeals] = useState<any[]>([]);
  const [liveInteractions, setLiveInteractions] = useState<any[]>([]);

  useEffect(() => {
    if (!tenantId) return;
    Promise.all([
      fetch(`${API}/accounts?tenantId=${tenantId}`).then(r => r.json()).catch(() => []),
      fetch(`${API}/deals?tenantId=${tenantId}`).then(r => r.json()).catch(() => []),
      fetch(`${API}/interactions?tenantId=${tenantId}`).then(r => r.json()).catch(() => []),
    ]).then(([accs, dls, ints]) => {
      const liveAccs = Array.isArray(accs) ? accs : [];
      const liveDls = Array.isArray(dls) ? dls : [];
      const liveInts = Array.isArray(ints) ? ints : [];

      setLiveAccounts([...liveAccs, ...mockAccounts].sort((a,b) => (a.isMock === b.isMock ? 0 : a.isMock ? 1 : -1)));
      setLiveDeals([...liveDls, ...mockDeals].sort((a,b) => (a.isMock === b.isMock ? 0 : a.isMock ? 1 : -1)));
      setLiveInteractions([...liveInts, ...mockInteractions].sort((a,b) => (a.isMock === b.isMock ? 0 : a.isMock ? 1 : -1)));
    });
  }, [tenantId]);

  const tenantInteractions = liveInteractions.length > 0 ? liveInteractions : [];
  const flagged = tenantInteractions.filter(i => i.complianceStatus !== "clean").length;
  const totalARR = liveAccounts.reduce((s, a) => s + (Number(a.arr) || 0), 0);
  const pipelineValue = liveDeals.reduce((s, d) => s + (Number(d.dealAmount) || 0), 0);

  const dealChartData = liveDeals
    .filter(d => Number(d.dealAmount) > 0)
    .map(d => ({
      closeDate: d.closeDate || d.createdAt || "Unknown Date",
      dealAmount: Number(d.dealAmount) || 0,
      forecastValue: d.forecastValue != null ? Number(d.forecastValue) : Math.round((Number(d.dealAmount) || 0) * ((d.probability || 0) / 100)),
      dealName: (d.name || "—") + (d.isMock ? " (Mock)" : ""),
    }))
    .sort((a, b) => {
      const t1 = new Date(a.closeDate).getTime();
      const t2 = new Date(b.closeDate).getTime();
      return (isNaN(t1) ? 0 : t1) - (isNaN(t2) ? 0 : t2);
    });
  const fallbackData = revenueTrend.map(r => ({ ...r, forecastValue: 0, dealAmount: 0, dealName: "", closeDate: r.month }));
  const chartData = dealChartData.length > 0 ? dealChartData : fallbackData;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-top">
          <div>
            <div className="page-title">Revenue Intelligence Dashboard</div>
            <div className="page-subtitle">Unified view of your revenue data backbone · Project 10</div>
          </div>
          <div className="flex gap-2">
            <span className="badge badge-amber">⚡ Live Data</span>
            <span className="badge badge-blue">May 2026</span>
          </div>
        </div>
      </div>

      <div className="page-body">
        {/* Metric Cards */}
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-icon">💰</div>
            <div className="metric-label">Total ARR</div>
            <div className="metric-value">{totalARR > 0 ? fmt(totalARR) : fmt(revenueMetrics.totalARR)}</div>
            <div className="metric-change up">↑ Live from accounts</div>
          </div>
          <div className="metric-card">
            <div className="metric-icon">🎯</div>
            <div className="metric-label">Pipeline Value</div>
            <div className="metric-value">{pipelineValue > 0 ? fmt(pipelineValue) : fmt(revenueMetrics.pipelineValue)}</div>
            <div className="metric-change up">↑ Live from deals</div>
          </div>
          <div className="metric-card">
            <div className="metric-icon">📊</div>
            <div className="metric-label">Win Rate</div>
            <div className="metric-value">{revenueMetrics.winRate}%</div>
            <div className="metric-change up">↑ 3pts vs Q1</div>
          </div>
          <div className="metric-card">
            <div className="metric-icon">🔔</div>
            <div className="metric-label">Compliance Flags</div>
            <div className="metric-value" style={{ color: flagged > 0 ? "var(--accent-rose)" : "var(--accent-emerald)" }}>{flagged}</div>
            <div className="metric-change" style={{ color: "var(--text-muted)" }}>Active this period</div>
          </div>
        </div>

        <div className="grid-2">
          {/* ARR Trend */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">ARR vs Pipeline Trend</div>
                <div className="card-subtitle">Last 7 months</div>
              </div>
              <span className="badge badge-green">↑ Growing</span>
            </div>
            <div className="chart-wrap" style={{ minHeight: 250, height: 250 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="arrGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="pipeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2d42" />
                  <XAxis dataKey="closeDate" tick={{ fill: "#4a6080", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={v => `$${Number(v)/1000}K`} tick={{ fill: "#4a6080", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: "#111827", border: "1px solid #1e2d42", borderRadius: 8, fontSize: 12 }}
                    labelStyle={{ color: "#f0f4ff", marginBottom: 4, fontWeight: 600 }}
                    itemStyle={{ color: "#8da0bc", padding: "2px 0" }}
                    labelFormatter={(label, payload) => {
                      const entry = payload?.[0]?.payload;
                      return entry?.dealName ? `${entry.dealName} · ${label}` : label;
                    }}
                    formatter={(v: any, name: any) => [fmt(Number(v)), name]}
                  />
                  <Area type="monotone" dataKey="dealAmount" stroke="#3b82f6" strokeWidth={2} fill="url(#arrGrad)" name="Deal Amount" />
                  <Area type="monotone" dataKey="forecastValue" stroke="#a855f7" strokeWidth={2} fill="url(#pipeGrad)" name="Forecast Value" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Interaction volume */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Interaction Volume</div>
                <div className="card-subtitle">By type — current month</div>
              </div>
            </div>
            <div className="chart-wrap" style={{ minHeight: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={interactionTrend} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2d42" />
                  <XAxis dataKey="week" tick={{ fill: "#4a6080", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#4a6080", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "#111827", border: "1px solid #1e2d42", borderRadius: 8, fontSize: 12 }} labelStyle={{ color: "#f0f4ff" }} />
                  <Legend wrapperStyle={{ fontSize: 11, color: "#4a6080" }} />
                  <Bar dataKey="calls" fill="#3b82f6" radius={[3,3,0,0]} name="Calls" />
                  <Bar dataKey="emails" fill="#6366f1" radius={[3,3,0,0]} name="Emails" />
                  <Bar dataKey="meetings" fill="#10b981" radius={[3,3,0,0]} name="Meetings" />
                  <Bar dataKey="demos" fill="#f59e0b" radius={[3,3,0,0]} name="Demos" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recent Interactions + Deal Pipeline */}
        <div className="grid-2 mt-4">
          <div className="card">
            <div className="card-header">
              <div className="card-title">Recent Interactions</div>
              <span className="badge badge-blue">{tenantInteractions.length} total</span>
            </div>
            {tenantInteractions.slice(0,5).map(i => (
              <div key={i.id} style={{ display:"flex", alignItems:"flex-start", gap:10, padding:"10px 0", borderBottom:"1px solid var(--border-subtle)" }}>
                <span style={{ fontSize:18, marginTop:2 }}>
                  {i.type==="call"?"📞":i.type==="email"?"📧":i.type==="meeting"?"🤝":"🎯"}
                </span>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:13, fontWeight:600, color:"var(--text-primary)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", display:"flex", alignItems:"center" }}>
                    {i.title || "—"}
                    <MockBadge isMock={i.isMock} />
                  </div>
                  <div style={{ fontSize:11, color:"var(--text-muted)", marginTop:2 }} suppressHydrationWarning>{i.timestamp ? new Date(i.timestamp).toLocaleDateString() : "—"} · {i.source || "—"}</div>
                </div>
                <span className={`badge badge-${i.complianceStatus==="clean"?"green":i.complianceStatus==="flagged"?"amber":"rose"}`}>
                  {i.complianceStatus || "—"}
                </span>
              </div>
            ))}
            {tenantInteractions.length === 0 && (
              <div style={{ textAlign:"center", padding:32, color:"var(--text-muted)", fontSize:13 }}>No interactions yet — upload files via Data Capture</div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">Active Deal Pipeline</div>
              <span className="badge badge-purple">{fmt(liveDeals.reduce((a,d)=>a+(Number(d.dealAmount)||0),0))}</span>
            </div>
            {liveDeals.slice(0,6).map(d => (
              <div key={d.id} style={{ marginBottom:12 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
                  <div style={{ fontSize:13, fontWeight:600, color:"var(--text-primary)", display:"flex", alignItems:"center" }}>
                    {d.name || "—"}
                    <MockBadge isMock={d.isMock} />
                  </div>
                  <span style={{ fontSize:12, color:"var(--text-muted)", fontWeight:600 }}>{d.dealAmount != null ? fmt(Number(d.dealAmount)) : "$0"}</span>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <div className="progress-bar" style={{ flex:1 }}>
                    <div className="progress-fill" style={{ width:`${d.probability||0}%`, background: d.probability===100?"var(--accent-emerald)":d.probability<40?"var(--accent-rose)":"var(--gradient-primary)" }} />
                  </div>
                  <span style={{ fontSize:10, color:"var(--text-muted)", width:28, textAlign:"right" }}>{d.probability||0}%</span>
                </div>
                <div style={{ fontSize:10, color:"var(--text-muted)", marginTop:2 }}>{d.stage || "—"} · Close {d.closeDate || "—"}</div>
              </div>
            ))}
            {liveDeals.length === 0 && (
              <div style={{ textAlign:"center", padding:32, color:"var(--text-muted)", fontSize:13 }}>No deals yet — captured deals appear here automatically</div>
            )}
          </div>
        </div>

        {/* Stats row */}
        <div className="grid-3 mt-4">
          <div className="card" style={{ textAlign:"center", padding:20 }}>
            <div style={{ fontSize:32, marginBottom:6 }}>🏢</div>
            <div style={{ fontSize:24, fontWeight:800, color:"var(--accent-blue)" }}>{liveAccounts.length}</div>
            <div style={{ fontSize:12, color:"var(--text-muted)", marginTop:4 }}>Accounts Tracked</div>
          </div>
          <div className="card" style={{ textAlign:"center", padding:20 }}>
            <div style={{ fontSize:32, marginBottom:6 }}>⚡</div>
            <div style={{ fontSize:24, fontWeight:800, color:"var(--accent-amber)" }}>{tenantInteractions.length}</div>
            <div style={{ fontSize:12, color:"var(--text-muted)", marginTop:4 }}>Interactions This Month</div>
          </div>
          <div className="card" style={{ textAlign:"center", padding:20 }}>
            <div style={{ fontSize:32, marginBottom:6 }}>🔒</div>
            <div style={{ fontSize:24, fontWeight:800, color:"var(--accent-emerald)" }}>4</div>
            <div style={{ fontSize:12, color:"var(--text-muted)", marginTop:4 }}>Active Compliance Rules</div>
          </div>
        </div>
      </div>
    </div>
  );
}
