"use client";
import { useState } from "react";
import { accounts, contacts, deals, interactions } from "@/lib/mockData";

type NodeType = "account"|"contact"|"deal"|"interaction";
type GraphNode = { id: string; type: NodeType; label: string; meta: string; x: number; y: number };
type GraphEdge = { from: string; to: string; label: string };

const COLORS: Record<NodeType,string> = {
  account: "var(--accent-blue)",
  contact: "var(--accent-emerald)",
  deal: "var(--accent-purple)",
  interaction: "var(--accent-amber)",
};

export default function RevenueGraphPage({ tenantId }: { tenantId: string }) {
  const [selectedNode, setSelectedNode] = useState<GraphNode|null>(null);
  const [filter, setFilter] = useState<NodeType|"all">("all");

  const accs = accounts.filter(a=>a.tenantId===tenantId);
  const cons = contacts.filter(c=>c.tenantId===tenantId);
  const dls = deals.filter(d=>d.tenantId===tenantId);
  const ints = interactions.filter(i=>i.tenantId===tenantId);

  // Build nodes with fixed positions
  const nodes: GraphNode[] = [
    ...accs.map((a,i)=>({ id:a.id, type:"account" as NodeType, label:a.name, meta:`${a.industry} · ARR $${(a.arr/1000).toFixed(0)}K`, x:120, y:80+i*130 })),
    ...cons.map((c,i)=>({ id:c.id, type:"contact" as NodeType, label:c.name, meta:`${c.role}${c.optOut?" · ⛔ Opted Out":""}`, x:360, y:40+i*90 })),
    ...dls.map((d,i)=>({ id:d.id, type:"deal" as NodeType, label:d.name.length>22?d.name.slice(0,22)+"…":d.name, meta:`${d.stage} · $${(d.value/1000).toFixed(0)}K`, x:630, y:80+i*120 })),
    ...ints.slice(0,4).map((n,i)=>({ id:n.id, type:"interaction" as NodeType, label:n.title.length>24?n.title.slice(0,24)+"…":n.title, meta:`${n.type} · ${n.source}`, x:890, y:60+i*130 })),
  ];

  const edges: GraphEdge[] = [
    ...cons.map(c=>({ from:c.accountId, to:c.id, label:"has contact" })),
    ...dls.map(d=>({ from:d.accountId, to:d.id, label:"has deal" })),
    ...ints.filter(i=>i.dealId).map(i=>({ from:i.dealId!, to:i.id, label:"linked" })),
    ...ints.map(i=>({ from:i.contactId, to:i.id, label:"participated" })),
  ];

  const visibleNodes = filter==="all" ? nodes : nodes.filter(n=>n.type===filter);
  const visibleEdges = edges.filter(e=> visibleNodes.find(n=>n.id===e.from) && visibleNodes.find(n=>n.id===e.to));

  const svgW = 1050; const svgH = 620;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-top">
          <div>
            <div className="page-title">Revenue Graph</div>
            <div className="page-subtitle">Entity relationship map: accounts, contacts, deals, and interactions</div>
          </div>
          <div className="flex gap-2">
            {(["all","account","contact","deal","interaction"] as const).map(f=>(
              <button key={f} className={`btn btn-sm ${filter===f?"btn-primary":"btn-ghost"}`} onClick={()=>setFilter(f)}>
                {f==="all"?"All Entities":f.charAt(0).toUpperCase()+f.slice(1)+"s"}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="page-body">
        <div style={{ display:"grid", gridTemplateColumns:"1fr 280px", gap:20 }}>
          {/* SVG Graph */}
          <div className="graph-container" style={{ height:640 }}>
            <div className="graph-overlay">
              {(["account","contact","deal","interaction"] as NodeType[]).map(t=>(
                <div className="graph-legend-item" key={t}>
                  <div className="graph-legend-dot" style={{ background:COLORS[t] }} />
                  {t.charAt(0).toUpperCase()+t.slice(1)}s
                </div>
              ))}
            </div>
            <svg width="100%" viewBox={`0 0 ${svgW} ${svgH}`} style={{ position:"absolute", inset:0, width:"100%", height:"100%" }}>
              <defs>
                <marker id="arrow" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 z" fill="#1e2d42"/>
                </marker>
              </defs>
              {/* Edges */}
              {visibleEdges.map((e,i)=>{
                const from = visibleNodes.find(n=>n.id===e.from);
                const to = visibleNodes.find(n=>n.id===e.to);
                if(!from||!to) return null;
                const mx = (from.x+180+to.x)/2; const my = (from.y+30+to.y+30)/2;
                return (
                  <g key={i}>
                    <line x1={from.x+180} y1={from.y+30} x2={to.x} y2={to.y+30}
                      stroke="#1e2d42" strokeWidth={1.5} markerEnd="url(#arrow)" />
                    <text x={mx} y={my-4} textAnchor="middle" fill="#4a6080" fontSize={9}>{e.label}</text>
                  </g>
                );
              })}
              {/* Nodes */}
              {visibleNodes.map(n=>(
                <g key={n.id} style={{ cursor:"pointer" }} onClick={()=>setSelectedNode(n===selectedNode?null:n)}>
                  <rect x={n.x} y={n.y} width={180} height={60} rx={10}
                    fill={n===selectedNode?"var(--bg-elevated)":"var(--bg-card)"}
                    stroke={n===selectedNode?COLORS[n.type]:"#1e2d42"}
                    strokeWidth={n===selectedNode?2:1}
                  />
                  <rect x={n.x} y={n.y} width={180} height={4} rx={2} fill={COLORS[n.type]} />
                  <text x={n.x+12} y={n.y+22} fill="#8da0bc" fontSize={9} fontWeight={700} textTransform="uppercase" letterSpacing={1}>
                    {n.type}
                  </text>
                  <text x={n.x+12} y={n.y+38} fill="#f0f4ff" fontSize={12} fontWeight={600}>
                    {n.label}
                  </text>
                  <text x={n.x+12} y={n.y+52} fill="#4a6080" fontSize={10}>
                    {n.meta}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {/* Detail Panel */}
          <div>
            {selectedNode ? (
              <div className="card" style={{ position:"sticky", top:20 }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
                  <div style={{ width:10, height:10, borderRadius:"50%", background:COLORS[selectedNode.type], flexShrink:0 }} />
                  <span style={{ fontSize:10, color:"var(--text-muted)", textTransform:"uppercase", fontWeight:700 }}>{selectedNode.type}</span>
                </div>
                <div style={{ fontSize:15, fontWeight:700, color:"var(--text-primary)", marginBottom:4 }}>{selectedNode.label}</div>
                <div style={{ fontSize:12, color:"var(--text-muted)", marginBottom:16 }}>{selectedNode.meta}</div>

                {selectedNode.type==="account" && (() => {
                  const acc = accounts.find(a=>a.id===selectedNode.id)!;
                  const accContacts = contacts.filter(c=>c.accountId===acc.id);
                  const accDeals = deals.filter(d=>d.accountId===acc.id);
                  const accInteractions = interactions.filter(i=>i.accountId===acc.id);
                  return (
                    <>
                      <div style={{ fontSize:12, color:"var(--text-muted)", marginBottom:8 }}>
                        <div className="flex-center gap-2" style={{ marginBottom:6 }}>
                          <span>Health Score</span>
                          <div className="progress-bar" style={{ flex:1 }}>
                            <div className="progress-fill" style={{ width:`${acc.healthScore}%` }} />
                          </div>
                          <span style={{ color:"var(--text-primary)", fontWeight:600 }}>{acc.healthScore}</span>
                        </div>
                      </div>
                      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:12 }}>
                        <div style={{ background:"var(--bg-elevated)", borderRadius:8, padding:"8px 10px", textAlign:"center" }}>
                          <div style={{ fontSize:16, fontWeight:700, color:"var(--accent-blue)" }}>{accContacts.length}</div>
                          <div style={{ fontSize:10, color:"var(--text-muted)" }}>Contacts</div>
                        </div>
                        <div style={{ background:"var(--bg-elevated)", borderRadius:8, padding:"8px 10px", textAlign:"center" }}>
                          <div style={{ fontSize:16, fontWeight:700, color:"var(--accent-purple)" }}>{accDeals.length}</div>
                          <div style={{ fontSize:10, color:"var(--text-muted)" }}>Deals</div>
                        </div>
                        <div style={{ background:"var(--bg-elevated)", borderRadius:8, padding:"8px 10px", textAlign:"center" }}>
                          <div style={{ fontSize:16, fontWeight:700, color:"var(--accent-amber)" }}>{accInteractions.length}</div>
                          <div style={{ fontSize:10, color:"var(--text-muted)" }}>Interactions</div>
                        </div>
                        <div style={{ background:"var(--bg-elevated)", borderRadius:8, padding:"8px 10px", textAlign:"center" }}>
                          <div style={{ fontSize:16, fontWeight:700, color:"var(--accent-emerald)" }}>${(acc.arr/1000).toFixed(0)}K</div>
                          <div style={{ fontSize:10, color:"var(--text-muted)" }}>ARR</div>
                        </div>
                      </div>
                    </>
                  );
                })()}

                {selectedNode.type==="interaction" && (() => {
                  const int = interactions.find(i=>i.id===selectedNode.id)!;
                  return (
                    <>
                      <div className={`compliance-banner ${int.complianceStatus}`} style={{ marginBottom:12 }}>
                        <span>{int.complianceStatus==="clean"?"✅":int.complianceStatus==="flagged"?"⚠️":"🚫"}</span>
                        <div>
                          <div style={{ fontSize:12, fontWeight:600 }}>{int.complianceStatus.toUpperCase()}</div>
                          {int.complianceNote && <div style={{ fontSize:11, marginTop:2, opacity:0.8 }}>{int.complianceNote}</div>}
                        </div>
                      </div>
                      {int.aiContext && (
                        <div className="ai-chip" style={{ marginBottom:12 }}>
                          <span className="ai-chip-icon">✦</span>
                          <span>{int.aiContext}</span>
                        </div>
                      )}
                      <div style={{ display:"flex", flexWrap:"wrap", gap:4 }}>
                        {int.keyTopics.map(t=><span key={t} className="badge badge-blue">{t}</span>)}
                      </div>
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="card" style={{ textAlign:"center", padding:40 }}>
                <div style={{ fontSize:32, marginBottom:12 }}>⬡</div>
                <div style={{ fontSize:14, fontWeight:600, color:"var(--text-primary)" }}>Select a node</div>
                <div style={{ fontSize:12, color:"var(--text-muted)", marginTop:6 }}>Click any entity on the graph to view its connected data and context</div>
              </div>
            )}

            <div className="card mt-3">
              <div className="card-title" style={{ marginBottom:10 }}>Graph Summary</div>
              {[
                { label:"Accounts", count:accs.length, color:"var(--accent-blue)" },
                { label:"Contacts", count:cons.length, color:"var(--accent-emerald)" },
                { label:"Deals", count:dls.length, color:"var(--accent-purple)" },
                { label:"Interactions", count:ints.length, color:"var(--accent-amber)" },
                { label:"Edges (Links)", count:edges.length, color:"var(--text-muted)" },
              ].map(item=>(
                <div key={item.label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"6px 0", borderBottom:"1px solid var(--border-subtle)" }}>
                  <span style={{ fontSize:12, color:"var(--text-secondary)" }}>{item.label}</span>
                  <span style={{ fontSize:13, fontWeight:700, color:item.color }}>{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
