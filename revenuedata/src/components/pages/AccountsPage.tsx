"use client";
import { useState, useEffect } from "react";

import MockBadge from "@/components/MockBadge";
import { accounts as mockAccounts, deals as mockDeals, contacts as mockContacts, interactions as mockInteractions } from "@/lib/mockData";

const API = "http://localhost:4000";

type Account = { id: string; name: string; industry: string; arr: number; stage: string; domain?: string; healthScore: number; tenantId: string; isMock?: boolean; };
type Contact = { id: string; name: string; email: string; role?: string; contactRole?: string; accountId: string; optOut: boolean; optOutReason?: string; lastContacted?: string; isMock?: boolean; };
type Deal = { id: string; name: string; dealAmount: number; forecastValue: number; stage: string; closeDate: string; probability: number; owner: string; accountId: string; tenantId: string; isMock?: boolean; };
type Interaction = { id: string; type: string; accountId: string; isMock?: boolean; fileHash?: string; };

export default function AccountsPage({ tenantId }: { tenantId: string }) {
  const [tab, setTab] = useState<"accounts"|"contacts"|"deals">("accounts");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenantId) return;
    setLoading(true);
    Promise.all([
      fetch(`${API}/accounts?tenantId=${tenantId}`).then(r => r.json()),
      fetch(`${API}/deals?tenantId=${tenantId}`).then(r => r.json()),
      fetch(`${API}/interactions?tenantId=${tenantId}`).then(r => r.json()),
    ]).then(([accs, dls, ints]) => {
      const liveAccs = Array.isArray(accs) ? accs : [];
      const liveDls = Array.isArray(dls) ? dls : [];
      const liveInts = Array.isArray(ints) ? ints : [];
      const liveContacts: Contact[] = [];
      liveAccs.forEach((a: any) => {
        if (Array.isArray(a.contacts)) liveContacts.push(...a.contacts);
      });

      setAccounts([...liveAccs, ...mockAccounts].sort((a,b) => (a.isMock === b.isMock ? 0 : a.isMock ? 1 : -1)));
      setDeals([...liveDls, ...mockDeals].sort((a,b) => (a.isMock === b.isMock ? 0 : a.isMock ? 1 : -1)));
      setInteractions([...liveInts, ...mockInteractions].sort((a,b) => (a.isMock === b.isMock ? 0 : a.isMock ? 1 : -1)));
      setContacts([...liveContacts, ...mockContacts].sort((a,b) => (a.isMock === b.isMock ? 0 : a.isMock ? 1 : -1)));
    }).catch(() => {}).finally(() => setLoading(false));
  }, [tenantId]);

  const fmt = (n: number) => `$${((n || 0) / 1000).toFixed(0)}K`;
  const healthColor = (s: number) => s >= 80 ? "var(--accent-emerald)" : s >= 60 ? "var(--accent-amber)" : "var(--accent-rose)";

  if (loading) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"60vh", flexDirection:"column", gap:16 }}>
      <div style={{ fontSize:28 }}>⟳</div>
      <div style={{ fontSize:13, color:"var(--text-muted)" }}>Loading CRM data…</div>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div className="page-header-top">
          <div>
            <div className="page-title">Accounts &amp; Deals</div>
            <div className="page-subtitle">Revenue-linked accounts, contacts, and deal pipeline</div>
          </div>
          <button className="btn btn-primary">＋ Add Record</button>
        </div>
        <div className="tab-list mt-3">
          {(["accounts","contacts","deals"] as const).map(t=>(
            <div key={t} className={`tab-item${tab===t?" active":""}`} onClick={()=>setTab(t)}>
              {t.charAt(0).toUpperCase()+t.slice(1)}
              <span style={{ marginLeft:6, fontSize:10, color:"var(--text-muted)" }}>
                ({t==="accounts"?accounts.length:t==="contacts"?contacts.length:deals.length})
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="page-body">
        {tab==="accounts" && (
          <div className="card" style={{ padding:0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Account Name</th>
                  <th>Industry</th>
                  <th>ARR</th>
                  <th>Stage</th>
                  <th>Health</th>
                  <th>Interactions</th>
                </tr>
              </thead>
              <tbody>
                {accounts.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign:"center", color:"var(--text-muted)", padding:32 }}>No accounts yet — upload a .msg or .mp3 file to capture data</td></tr>
                )}
                {accounts.map(a=>{
                  const accountDeals = deals.filter(d=>d.accountId===a.id);
                  const arrAggregated = accountDeals.reduce((sum, d)=>sum+(d.dealAmount||0), 0);
                  const displayArr = arrAggregated > 0 ? arrAggregated : (a.arr || 0);
                  const countInts = interactions.filter(i=>i.accountId===a.id).length;
                  return (
                  <tr key={a.id}>
                    <td>
                      <div style={{ fontWeight:600, color:"var(--text-primary)", display:"flex", alignItems:"center" }}>
                        {a.name || "—"}
                        <MockBadge isMock={a.isMock} />
                      </div>
                      <div style={{ fontSize:10, color:"var(--text-muted)" }}>{a.domain || "—"}</div>
                    </td>
                    <td><span className="badge badge-blue">{a.industry || "—"}</span></td>
                    <td style={{ fontWeight:700, color:"var(--accent-blue)" }}>{displayArr != null ? fmt(displayArr) : "$0"}</td>
                    <td><span className={`badge ${a.stage==="Customer"?"badge-green":a.stage==="Renewal"?"badge-amber":"badge-blue"}`}>{a.stage || "—"}</span></td>
                    <td>
                      {a.healthScore != null ? (
                        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                          <div className="progress-bar" style={{ width:60 }}>
                            <div className="progress-fill" style={{ width:`${a.healthScore}%`, background:healthColor(a.healthScore) }} />
                          </div>
                          <span style={{ fontSize:12, fontWeight:700, color:healthColor(a.healthScore) }}>{a.healthScore}</span>
                        </div>
                      ) : 0}
                    </td>
                    <td style={{ fontWeight:600 }}>{countInts || 0}</td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab==="contacts" && (
          <div className="card" style={{ padding:0 }}>
            <table className="data-table">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Role</th><th>Account</th><th>Opt-Out</th></tr>
              </thead>
              <tbody>
                {contacts.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign:"center", color:"var(--text-muted)", padding:32 }}>No contacts captured yet</td></tr>
                )}
                {contacts.map(c=>{
                  const acc = accounts.find(a=>a.id===c.accountId);
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                          <div style={{ width:30, height:30, borderRadius:"50%", background:"var(--gradient-primary)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:700, color:"#fff", flexShrink:0 }}>
                            {(c.name||"U").split(" ").map(n=>n[0]).join("")}
                          </div>
                          <div style={{ fontWeight:600, color:"var(--text-primary)", display:"flex", alignItems:"center" }}>
                            {c.name || "—"}
                            <MockBadge isMock={c.isMock} />
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize:12 }}>{c.email || "—"}</td>
                      <td><span className="badge badge-cyan">{c.role || c.contactRole || "—"}</span></td>
                      <td style={{ fontSize:12, color:"var(--text-secondary)" }}>{acc?.name || "—"}</td>
                      <td>
                        {c.optOut ? (
                          <div>
                            <span className="badge badge-rose">⛔ Opted Out</span>
                            {c.optOutReason && <div style={{ fontSize:10, color:"var(--text-muted)", marginTop:3 }}>{c.optOutReason}</div>}
                          </div>
                        ) : <span className="badge badge-green">Active</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab==="deals" && (
          <div className="card" style={{ padding:0 }}>
            <table className="data-table">
              <thead>
                <tr><th>Deal Name</th><th>Account</th><th>Deal Amount</th><th>Forecast Value</th><th>Stage</th></tr>
              </thead>
              <tbody>
                {deals.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign:"center", color:"var(--text-muted)", padding:32 }}>No deals yet — upload a file with deal details to auto-create</td></tr>
                )}
                {deals.map(d=>{
                  const acc = accounts.find(a=>a.id===d.accountId);
                  const amount = d.dealAmount || 0;
                  const prob = d.probability || 0;
                  const forecast = d.forecastValue != null ? d.forecastValue : Math.round(amount * (prob / 100));
                  const stageColor = d.stage==="Closed Won"?"badge-green":d.stage==="Negotiation"?"badge-amber":d.stage==="Proposal Sent"?"badge-blue":d.stage==="Discovery"?"badge-cyan":"badge-gray";
                  return (
                    <tr key={d.id}>
                      <td>
                        <div style={{ fontWeight:600, color:"var(--text-primary)", display:"flex", alignItems:"center" }}>
                          {d.name || "—"}
                          <MockBadge isMock={d.isMock} />
                        </div>
                      </td>
                      <td style={{ fontSize:12, color:"var(--text-secondary)" }}>{acc?.name || "—"}</td>
                      <td style={{ fontWeight:700, color:"var(--accent-purple)" }}>{amount != null ? fmt(amount) : "$0"}</td>
                      <td style={{ fontWeight:700, color:"var(--accent-emerald)" }}>{forecast != null ? fmt(forecast) : "$0"}</td>
                      <td><span className={`badge ${stageColor}`}>{d.stage || "—"}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
