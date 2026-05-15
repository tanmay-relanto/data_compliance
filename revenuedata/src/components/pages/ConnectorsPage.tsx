"use client";
import { useState } from "react";
import { connectors } from "@/lib/mockData";
import type { ConnectorConfig } from "@/lib/mockData";

const STATUS_COLOR: Record<string,string> = { connected:"badge-green", syncing:"badge-amber", error:"badge-rose", disconnected:"badge-gray" };
const TYPE_LABELS: Record<string,string> = { crm:"CRM", email:"Email", conferencing:"Conferencing", calendar:"Calendar" };

export default function ConnectorsPage({ tenantId }: { tenantId: string }) {
  const [list, setList] = useState<ConnectorConfig[]>(connectors.filter(c=>c.tenantId===tenantId));
  const [syncing, setSyncing] = useState<string|null>(null);
  const [modal, setModal] = useState<ConnectorConfig|null>(null);

  const triggerSync = async (id:string) => {
    setSyncing(id);
    await new Promise(r=>setTimeout(r,2000));
    setList(prev=>prev.map(c=>c.id===id?{ ...c, status:"connected", lastSync:new Date().toISOString(), recordsSynced:c.recordsSynced+Math.floor(Math.random()*50) }:c));
    setSyncing(null);
  };

  const toggleConnect = (id:string) => {
    setList(prev=>prev.map(c=>c.id===id?{ ...c, status:c.status==="disconnected"?"connected":"disconnected" }:c));
  };

  const fmt = (iso:string) => {
    const d = new Date(iso);
    return d.toLocaleDateString()+" "+d.toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" });
  };

  const LOGO_COLORS: Record<string,string> = { salesforce:"#00A1E0", google:"#4285F4", zoom:"#2D8CFF", microsoft:"#00A4EF", hubspot:"#FF7A59" };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-top">
          <div>
            <div className="page-title">Native Connectors</div>
            <div className="page-subtitle">Connect data from CRM, email, conferencing, and calendar systems</div>
          </div>
          <button className="btn btn-primary">＋ Add Connector</button>
        </div>
      </div>
      <div className="page-body">
        <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:16, marginBottom:24 }}>
          {[
            { label:"Connected", count:list.filter(c=>c.status==="connected").length, color:"var(--accent-emerald)" },
            { label:"Syncing", count:list.filter(c=>c.status==="syncing").length, color:"var(--accent-amber)" },
            { label:"Errors", count:list.filter(c=>c.status==="error").length, color:"var(--accent-rose)" },
            { label:"Total Records", count:list.reduce((a,c)=>a+c.recordsSynced,0).toLocaleString(), color:"var(--accent-blue)" },
          ].map(s=>(
            <div key={s.label} className="card" style={{ padding:"16px 20px", display:"flex", alignItems:"center", gap:14 }}>
              <div style={{ fontSize:28, fontWeight:800, color:s.color }}>{s.count}</div>
              <div style={{ fontSize:13, color:"var(--text-secondary)" }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:14 }}>
          {list.map(c=>(
            <div key={c.id} className="connector-card" onClick={()=>setModal(c)}>
              <div className="connector-logo" style={{ background:LOGO_COLORS[c.provider]||"var(--bg-elevated)", color:"#fff", fontWeight:800 }}>
                {c.logo}
              </div>
              <div className="connector-info">
                <div className="connector-name">{c.name}</div>
                <div className="connector-type">{TYPE_LABELS[c.type]}</div>
                <div className="connector-meta">
                  {c.status!=="disconnected"?<>Last sync: {fmt(c.lastSync)} · {c.recordsSynced.toLocaleString()} records</>:"Not connected"}
                </div>
              </div>
              <div className="connector-actions" onClick={e=>e.stopPropagation()}>
                <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                  <div className={`status-dot ${c.status==="syncing"&&syncing===c.id?"syncing":c.status}`} />
                  <span className={`badge ${STATUS_COLOR[syncing===c.id?"syncing":c.status]}`}>
                    {syncing===c.id?"syncing":c.status}
                  </span>
                </div>
                {c.status==="connected"&&(
                  <button className="btn btn-ghost btn-sm" onClick={()=>triggerSync(c.id)} disabled={syncing===c.id}>
                    {syncing===c.id?"⟳":"↻"} Sync
                  </button>
                )}
                {c.status==="disconnected"&&(
                  <button className="btn btn-success btn-sm" onClick={()=>toggleConnect(c.id)}>Connect</button>
                )}
                {c.status==="error"&&(
                  <button className="btn btn-danger btn-sm" onClick={()=>triggerSync(c.id)}>Retry</button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Connector detail modal */}
        {modal && (
          <div className="modal-overlay" onClick={()=>setModal(null)}>
            <div className="modal-box" onClick={e=>e.stopPropagation()}>
              <div className="modal-header">
                <div className="modal-title">Configure: {modal.name}</div>
                <button className="btn-icon" onClick={()=>setModal(null)}>✕</button>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:18 }}>
                {[
                  { label:"Provider", value:modal.provider },
                  { label:"Type", value:TYPE_LABELS[modal.type] },
                  { label:"Status", value:modal.status },
                  { label:"Records Synced", value:modal.recordsSynced.toLocaleString() },
                ].map(f=>(
                  <div key={f.label} style={{ background:"var(--bg-elevated)", padding:"10px 12px", borderRadius:8 }}>
                    <div style={{ fontSize:10, color:"var(--text-muted)", marginBottom:2 }}>{f.label}</div>
                    <div style={{ fontSize:13, fontWeight:600, color:"var(--text-primary)" }}>{f.value}</div>
                  </div>
                ))}
              </div>
              <div className="form-group">
                <label className="form-label">API Endpoint (mock)</label>
                <input className="form-input font-mono" defaultValue={`https://api.${modal.provider}.com/v1/events`} readOnly />
              </div>
              <div className="form-group">
                <label className="form-label">Auth Token</label>
                <input className="form-input font-mono" type="password" defaultValue="sk-mock-token-xxxxxxxx" />
              </div>
              <div className="form-group">
                <label className="form-label">Sync Frequency</label>
                <select className="form-input form-select">
                  <option>Every 15 minutes</option>
                  <option>Every hour</option>
                  <option>Daily</option>
                </select>
              </div>
              <div style={{ display:"flex", gap:10, marginTop:20 }}>
                <button className="btn btn-primary" style={{ flex:1 }} onClick={()=>setModal(null)}>Save Configuration</button>
                <button className="btn btn-ghost" onClick={()=>setModal(null)}>Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
