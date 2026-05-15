"use client";
import { useState, useEffect } from "react";

import MockBadge from "@/components/MockBadge";
import { interactions as mockInteractions } from "@/lib/mockData";

const API = "http://localhost:4000";

type Interaction = {
  id: string; type: string; source: string; title: string; summary?: string;
  duration?: number; timestamp: string; sentiment: string; keyTopics: string[];
  aiContext?: string; complianceStatus: string; complianceNote?: string;
  accountId: string; contactId?: string; dealId?: string;
  account?: { name: string }; contact?: { name: string; role?: string; contactRole?: string; }; deal?: { name: string };
  isMock?: boolean; fileHash?: string;
};

const TYPE_ICON: Record<string,string> = { call:"📞", email:"📧", meeting:"🤝", demo:"🎯" };
const SENTIMENT_COLOR: Record<string,string> = { positive:"badge-green", neutral:"badge-blue", negative:"badge-rose" };
const COMPLIANCE_COLOR: Record<string,string> = { clean:"badge-green", flagged:"badge-amber", blocked:"badge-rose" };

export default function InteractionsPage({ tenantId }: { tenantId: string }) {
  const [all, setAll] = useState<Interaction[]>([]);
  const [selected, setSelected] = useState<Interaction|null>(null);
  const [typeFilter, setTypeFilter] = useState("all");
  const [complianceFilter, setComplianceFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenantId) return;
    setLoading(true);
    fetch(`${API}/interactions?tenantId=${tenantId}`)
      .then(r => r.json())
      .then(data => {
        const live = Array.isArray(data) ? data : [];
        setAll([...live, ...mockInteractions].sort((a,b) => (a.isMock === b.isMock ? 0 : a.isMock ? 1 : -1)));
      })
      .catch(() => setAll([...mockInteractions].sort((a,b) => (a.isMock === b.isMock ? 0 : a.isMock ? 1 : -1))))
      .finally(() => setLoading(false));
  }, [tenantId]);

  let list = all;
  if (typeFilter !== "all") list = list.filter(i => i.type === typeFilter);
  if (complianceFilter !== "all") list = list.filter(i => i.complianceStatus === complianceFilter);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-top">
          <div>
            <div className="page-title">Interactions</div>
            <div className="page-subtitle">All captured revenue-related activities linked to accounts, contacts, and deals</div>
          </div>
          <button className="btn btn-primary">＋ Log Interaction</button>
        </div>
        <div className="flex gap-2 mt-3">
          {["all","call","email","meeting","demo"].map(t=>(
            <button key={t} className={`btn btn-sm ${typeFilter===t?"btn-primary":"btn-ghost"}`} onClick={()=>setTypeFilter(t)}>
              {t==="all"?"All Types":TYPE_ICON[t]+" "+t.charAt(0).toUpperCase()+t.slice(1)}
            </button>
          ))}
          <div style={{ marginLeft:"auto", display:"flex", gap:6 }}>
            {["all","clean","flagged","blocked"].map(c=>(
              <button key={c} className={`btn btn-sm ${complianceFilter===c?"btn-primary":"btn-ghost"}`} onClick={()=>setComplianceFilter(c)}>
                {c==="all"?"All Status":c.charAt(0).toUpperCase()+c.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="page-body">
        {loading ? (
          <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"40vh", flexDirection:"column", gap:16 }}>
            <div style={{ fontSize:28 }}>⟳</div>
            <div style={{ fontSize:13, color:"var(--text-muted)" }}>Loading interactions…</div>
          </div>
        ) : (
          <div style={{ display:"grid", gridTemplateColumns:"1fr 360px", gap:20 }}>
            <div className="card" style={{ padding:0, overflow:"hidden" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Interaction</th>
                    <th>Linked To</th>
                    <th>Sentiment</th>
                    <th>Compliance</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {list.length === 0 && (
                    <tr><td colSpan={5} style={{ textAlign:"center", color:"var(--text-muted)", padding:32 }}>No interactions found — upload a file via Data Capture to populate this list</td></tr>
                  )}
                  {list.map(i=>{
                    const isWarning = i.complianceStatus === "flagged" || i.complianceStatus === "blocked";
                    const contactName = i.contact?.name || "—";
                    const contactRole = i.contact?.role || i.contact?.contactRole || "—";
                    return (
                      <tr key={i.id} style={{ cursor:"pointer", background:selected?.id===i.id?"var(--bg-elevated)":"" }}
                        onClick={()=>setSelected(i===selected?null:i)}>
                        <td>
                          <div style={{ display:"flex", alignItems:"flex-start", gap:8 }}>
                            <span style={{ fontSize:18, marginTop:2 }}>{TYPE_ICON[i.type] ?? "💬"}</span>
                            <div>
                              <div style={{ fontWeight:600, color:"var(--text-primary)", fontSize:13, display:"flex", alignItems:"center" }}>
                                {(i.title||"—").length>45?(i.title||"—").slice(0,45)+"…":(i.title||"—")}
                                <MockBadge isMock={i.isMock} />
                              </div>
                              <div style={{ fontSize:10, color:"var(--text-muted)", marginTop:1 }}>{i.source || "—"}{i.duration?` · ${i.duration}min`:""}</div>
                              {isWarning && i.complianceNote && (
                                <div style={{ fontSize:10, color: i.complianceStatus==="blocked"?"var(--accent-rose)":"var(--accent-amber)", marginTop:3, fontStyle:"italic" }}>⚠ {i.complianceNote}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontSize:12, fontWeight:600, color:"var(--text-primary)" }}>{i.account?.name || "—"}</div>
                          <div style={{ fontSize:10, color:"var(--text-muted)" }}>{contactName} • {contactRole}</div>
                        </td>
                        <td><span className={`badge ${SENTIMENT_COLOR[i.sentiment] ?? "badge-blue"}`}>{i.sentiment || "—"}</span></td>
                        <td><span className={`badge ${COMPLIANCE_COLOR[i.complianceStatus] ?? "badge-blue"}`}>{i.complianceStatus || "—"}</span></td>
                        <td style={{ fontSize:11, color:"var(--text-muted)", whiteSpace:"nowrap" }} suppressHydrationWarning>{i.timestamp ? new Date(i.timestamp).toLocaleDateString() : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div>
              {selected ? (
                <div className="card" style={{ position:"sticky", top:20 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
                    <span style={{ fontSize:24 }}>{TYPE_ICON[selected.type] ?? "💬"}</span>
                    <div>
                      <div style={{ fontSize:14, fontWeight:700, color:"var(--text-primary)" }}>{(selected.type || "—").charAt(0).toUpperCase()+(selected.type || "—").slice(1)}</div>
                      <div style={{ fontSize:11, color:"var(--text-muted)" }}>{selected.source || "—"}</div>
                    </div>
                  </div>
                  <div style={{ fontSize:13, fontWeight:600, color:"var(--text-primary)", marginBottom:6, display:"flex", alignItems:"center" }}>
                    {selected.title || "—"}
                    <MockBadge isMock={selected.isMock} />
                  </div>
                  <div style={{ fontSize:12, color:"var(--text-secondary)", marginBottom:16, lineHeight:1.6 }}>{selected.summary || "—"}</div>

                  <div className={`compliance-banner ${selected.complianceStatus || "clean"}`} style={{ marginBottom:14 }}>
                    <span style={{ fontSize:18 }}>{selected.complianceStatus==="clean"?"✅":selected.complianceStatus==="flagged"?"⚠️":"🚫"}</span>
                    <div>
                      <div style={{ fontSize:12, fontWeight:700 }}>
                        {selected.complianceStatus==="clean"?"Compliance Clear":selected.complianceStatus==="flagged"?"Flagged for Review":selected.complianceStatus==="blocked"?"Blocked — Policy Violation":"—"}
                      </div>
                      {(selected.complianceStatus==="flagged" || selected.complianceStatus==="blocked") && selected.complianceNote && <div style={{ fontSize:11, marginTop:3, opacity:0.85 }}>{selected.complianceNote}</div>}
                    </div>
                  </div>

                  {selected.aiContext && (
                    <div className="ai-chip" style={{ marginBottom:14 }}>
                      <span className="ai-chip-icon">✦</span>
                      <div>
                        <div style={{ fontSize:10, fontWeight:700, color:"var(--accent-indigo)", marginBottom:3 }}>AI CONTEXT</div>
                        <span>{selected.aiContext}</span>
                      </div>
                    </div>
                  )}

                  <div style={{ marginBottom:12 }}>
                    <div style={{ fontSize:11, color:"var(--text-muted)", fontWeight:600, textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:8 }}>Linked Entities</div>
                    {[
                      { label:"Account", value:selected.account?.name ?? "—", color:"var(--accent-blue)" },
                      { label:"Contact", value:selected.contact ? `${selected.contact.name || "—"} ${(selected.contact.role || selected.contact.contactRole) ? `(${selected.contact.role || selected.contact.contactRole})` : ""}` : "—", color:"var(--accent-emerald)" },
                      { label:"Deal", value:selected.deal?.name ?? "—", color:"var(--accent-purple)" },
                    ].map(e=>(
                      <div key={e.label} style={{ display:"flex", gap:8, padding:"6px 0", borderBottom:"1px solid var(--border-subtle)" }}>
                        <div style={{ width:4, borderRadius:2, background:e.color, flexShrink:0 }} />
                        <div>
                          <div style={{ fontSize:10, color:"var(--text-muted)" }}>{e.label}</div>
                          <div style={{ fontSize:12, fontWeight:600, color:"var(--text-primary)" }}>{e.value}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <div style={{ fontSize:11, color:"var(--text-muted)", fontWeight:600, textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:8 }}>Key Topics</div>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:4 }}>
                      {(selected.keyTopics ?? []).map(t=><span key={t} className="badge badge-blue">{t}</span>)}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="card" style={{ textAlign:"center", padding:48 }}>
                  <div style={{ fontSize:36, marginBottom:12 }}>💬</div>
                  <div style={{ fontSize:14, fontWeight:600, color:"var(--text-primary)" }}>Select an interaction</div>
                  <div style={{ fontSize:12, color:"var(--text-muted)", marginTop:6 }}>View AI context, compliance status, and linked entities</div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
