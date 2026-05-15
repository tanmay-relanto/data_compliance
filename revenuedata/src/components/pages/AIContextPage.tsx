"use client";
import { interactions, accounts, contacts, deals } from "@/lib/mockData";

export default function AIContextPage({ tenantId }: { tenantId: string }) {
  const ints = interactions.filter(i=>i.tenantId===tenantId && i.aiContext);

  const signals = [
    { label:"High Intent", count:2, color:"var(--accent-emerald)", icon:"🔥", desc:"Buyers showing strong purchase signals in recent calls" },
    { label:"Churn Risk", count:1, color:"var(--accent-rose)", icon:"⚠️", desc:"Accounts with declining engagement or competitor mentions" },
    { label:"Expansion Ready", count:1, color:"var(--accent-blue)", icon:"📈", desc:"Customers with upsell/cross-sell opportunities identified" },
    { label:"Stalled Deals", count:1, color:"var(--accent-amber)", icon:"🔄", desc:"Deals with no activity in 14+ days" },
  ];

  const entityContext = [
    { entity:"NovaTech Solutions", signal:"High Intent", lastActivity:"2026-05-02", context:"2-year contract discussion active. Finance looped in. Strong EOQ pressure to close.", color:"var(--accent-emerald)" },
    { entity:"PinnaclePath Finance", signal:"Expansion", lastActivity:"2026-05-03", context:"3-year deal being structured. Priya Nair is economic buyer. Legal team review required.", color:"var(--accent-blue)" },
    { entity:"BrightWave Media", signal:"Churn Risk", lastActivity:"2026-04-28", context:"Competitor evaluation ongoing. Key contact opted out. Renewal at risk — needs exec touch.", color:"var(--accent-rose)" },
    { entity:"Stratos Cloud", signal:"Nurture", lastActivity:"2026-04-20", context:"Technical evaluator engaged. No budget discussion yet. Share integration guides and API docs.", color:"var(--accent-amber)" },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="page-header-top">
          <div>
            <div className="page-title">AI Context Layer</div>
            <div className="page-subtitle">Structured AI-generated context powering downstream intelligence across the revenue platform</div>
          </div>
          <span className="badge badge-purple">✦ AI-Powered</span>
        </div>
      </div>
      <div className="page-body">
        {/* Signal summary */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:24 }}>
          {signals.map(s=>(
            <div key={s.label} className="card" style={{ borderTop:`3px solid ${s.color}` }}>
              <div style={{ fontSize:28, marginBottom:8 }}>{s.icon}</div>
              <div style={{ fontSize:24, fontWeight:800, color:s.color }}>{s.count}</div>
              <div style={{ fontSize:13, fontWeight:600, color:"var(--text-primary)", marginTop:2 }}>{s.label}</div>
              <div style={{ fontSize:11, color:"var(--text-muted)", marginTop:4, lineHeight:1.5 }}>{s.desc}</div>
            </div>
          ))}
        </div>

        {/* Account-level AI context */}
        <div className="card" style={{ marginBottom:20 }}>
          <div className="card-header">
            <div className="card-title">Account Intelligence Context</div>
            <span className="badge badge-purple">✦ Generated from interactions</span>
          </div>
          {entityContext.map(e=>(
            <div key={e.entity} style={{ display:"flex", gap:14, padding:"14px 0", borderBottom:"1px solid var(--border-subtle)" }}>
              <div style={{ width:4, borderRadius:2, background:e.color, flexShrink:0, margin:"2px 0" }} />
              <div style={{ flex:1 }}>
                <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
                  <span style={{ fontSize:14, fontWeight:700, color:"var(--text-primary)" }}>{e.entity}</span>
                  <span className={`badge ${e.signal==="High Intent"?"badge-green":e.signal==="Churn Risk"?"badge-rose":e.signal==="Expansion"?"badge-blue":"badge-amber"}`}>{e.signal}</span>
                  <span style={{ fontSize:10, color:"var(--text-muted)", marginLeft:"auto" }}>Last activity: {e.lastActivity}</span>
                </div>
                <div className="ai-chip">
                  <span className="ai-chip-icon">✦</span>
                  <span>{e.context}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Interaction-level AI context */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Interaction-Level AI Context</div>
            <span className="badge badge-blue">{ints.length} contexts generated</span>
          </div>
          {ints.map(i=>{
            const acc = accounts.find(a=>a.id===i.accountId);
            const con = contacts.find(c=>c.id===i.contactId);
            return (
              <div key={i.id} style={{ padding:"14px 0", borderBottom:"1px solid var(--border-subtle)" }}>
                <div style={{ display:"flex", alignItems:"flex-start", gap:10, marginBottom:8 }}>
                  <span style={{ fontSize:18 }}>{i.type==="call"?"📞":i.type==="email"?"📧":i.type==="meeting"?"🤝":"🎯"}</span>
                  <div>
                    <div style={{ fontSize:13, fontWeight:600, color:"var(--text-primary)" }}>{i.title}</div>
                    <div style={{ fontSize:11, color:"var(--text-muted)" }}>
                      {acc?.name} · {con?.name} · {new Date(i.timestamp).toLocaleDateString()}
                    </div>
                  </div>
                  <div style={{ marginLeft:"auto", display:"flex", gap:6 }}>
                    <span className={`badge ${i.sentiment==="positive"?"badge-green":i.sentiment==="negative"?"badge-rose":"badge-blue"}`}>{i.sentiment}</span>
                    <span className={`badge ${i.complianceStatus==="clean"?"badge-green":i.complianceStatus==="flagged"?"badge-amber":"badge-rose"}`}>{i.complianceStatus}</span>
                  </div>
                </div>
                <div className="ai-chip">
                  <span className="ai-chip-icon">✦</span>
                  <div>
                    <div style={{ fontSize:10, fontWeight:700, color:"var(--accent-indigo)", marginBottom:3 }}>AI CONTEXT</div>
                    {i.aiContext}
                  </div>
                </div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:4, marginTop:8 }}>
                  {i.keyTopics.map(t=><span key={t} className="badge badge-cyan">{t}</span>)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
