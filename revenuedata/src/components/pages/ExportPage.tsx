"use client";
import { useState } from "react";
import { exportJobs, accounts, contacts, interactions, deals } from "@/lib/mockData";
import type { ExportJob } from "@/lib/mockData";

const STATUS_COLOR: Record<string,string> = { completed:"badge-green", running:"badge-amber", pending:"badge-blue", failed:"badge-rose" };
const FORMAT_COLOR: Record<string,string> = { csv:"badge-emerald", json:"badge-blue", parquet:"badge-purple" };

const EXPORT_TEMPLATES = [
  { id:"full", label:"Full Revenue Graph", desc:"All accounts, contacts, deals, and interactions", icon:"🌐", count:0 },
  { id:"interactions", label:"Interactions Export", desc:"All captured interactions with AI context", icon:"💬", count:0 },
  { id:"optout", label:"Opt-Out Contact List", desc:"All opted-out contacts for suppression sync", icon:"⛔", count:0 },
  { id:"deals", label:"Deal Pipeline Snapshot", desc:"Current open pipeline with probabilities", icon:"🎯", count:0 },
];

function generateCSV(tenantId:string, template:string): string {
  if(template==="interactions"){
    const header = "id,type,source,title,account,contact,sentiment,compliance,timestamp\n";
    const rows = interactions.filter(i=>i.tenantId===tenantId).map(i=>`${i.id},${i.type},${i.source},"${i.title}",${i.accountId},${i.contactId},${i.sentiment},${i.complianceStatus},${i.timestamp}`).join("\n");
    return header+rows;
  }
  if(template==="optout"){
    const header = "id,name,email,role,accountId,optOutReason\n";
    const rows = contacts.filter(c=>c.tenantId===tenantId&&c.optOut).map(c=>`${c.id},"${c.name}",${c.email},${c.role},${c.accountId},"${c.optOutReason||""}"`).join("\n");
    return header+rows;
  }
  if(template==="deals"){
    const header = "id,name,value,stage,probability,closeDate,owner\n";
    const rows = deals.filter(d=>d.tenantId===tenantId).map(d=>`${d.id},"${d.name}",${d.value},${d.stage},${d.probability},${d.closeDate},${d.owner}`).join("\n");
    return header+rows;
  }
  // full
  const header = "entityType,id,name,details\n";
  const accRows = accounts.filter(a=>a.tenantId===tenantId).map(a=>`account,${a.id},"${a.name}","${a.industry} | ARR ${a.arr}"`);
  const conRows = contacts.filter(c=>c.tenantId===tenantId).map(c=>`contact,${c.id},"${c.name}","${c.role} | ${c.email}"`);
  const dealRows = deals.filter(d=>d.tenantId===tenantId).map(d=>`deal,${d.id},"${d.name}","${d.stage} | ${d.value}"`);
  return header+[...accRows,...conRows,...dealRows].join("\n");
}

export default function ExportPage({ tenantId }: { tenantId: string }) {
  const [jobs, setJobs] = useState<ExportJob[]>(exportJobs.filter(j=>j.tenantId===tenantId));
  const [format, setFormat] = useState<"csv"|"json"|"parquet">("csv");
  const [destination, setDestination] = useState("Local Download");
  const [selectedTemplate, setSelectedTemplate] = useState("full");
  const [exporting, setExporting] = useState(false);

  const runExport = async () => {
    setExporting(true);
    const newJob: ExportJob = {
      id:`exp${Date.now()}`, tenantId, name:`${EXPORT_TEMPLATES.find(t=>t.id===selectedTemplate)!.label}`,
      format, status:"running", createdAt:new Date().toISOString(), recordCount:0, destination,
    };
    setJobs(prev=>[newJob,...prev]);
    await new Promise(r=>setTimeout(r,2200));

    if(format==="csv"){
      const csv = generateCSV(tenantId, selectedTemplate);
      const blob = new Blob([csv], { type:"text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href=url; a.download=`${selectedTemplate}_export_${new Date().toISOString().slice(0,10)}.csv`;
      a.click(); URL.revokeObjectURL(url);
    }

    setJobs(prev=>prev.map(j=>j.id===newJob.id?{ ...j, status:"completed", completedAt:new Date().toISOString(), recordCount:Math.floor(Math.random()*500)+50 }:j));
    setExporting(false);
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-top">
          <div>
            <div className="page-title">Data Cloud Export</div>
            <div className="page-subtitle">Export platform data to warehouses, object storage, or local download in structured formats</div>
          </div>
        </div>
      </div>
      <div className="page-body">
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, marginBottom:24 }}>
          {/* Builder */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Build Export</div>
              <span className="badge badge-blue">Tenant-scoped</span>
            </div>

            <div className="form-group">
              <label className="form-label">Export Template</label>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                {EXPORT_TEMPLATES.map(t=>(
                  <div key={t.id}
                    onClick={()=>setSelectedTemplate(t.id)}
                    style={{ padding:"10px 12px", borderRadius:8, cursor:"pointer", border:"1.5px solid",
                      borderColor:selectedTemplate===t.id?"var(--accent-blue)":"var(--border)",
                      background:selectedTemplate===t.id?"var(--accent-blue-glow)":"var(--bg-elevated)", transition:"all 0.15s" }}>
                    <div style={{ fontSize:20, marginBottom:4 }}>{t.icon}</div>
                    <div style={{ fontSize:12, fontWeight:600, color:"var(--text-primary)" }}>{t.label}</div>
                    <div style={{ fontSize:10, color:"var(--text-muted)", marginTop:2 }}>{t.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Output Format</label>
              <div style={{ display:"flex", gap:8 }}>
                {(["csv","json","parquet"] as const).map(f=>(
                  <button key={f} className={`btn btn-sm ${format===f?"btn-primary":"btn-ghost"}`} onClick={()=>setFormat(f)}>
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Destination</label>
              <select className="form-input form-select" value={destination} onChange={e=>setDestination(e.target.value)}>
                <option>Local Download</option>
                <option>S3 — s3://my-bucket/exports/</option>
                <option>BigQuery — my_project.dataset</option>
                <option>Azure Blob — my-container/exports/</option>
              </select>
            </div>

            <div style={{ background:"var(--bg-elevated)", borderRadius:8, padding:"10px 12px", marginBottom:16, fontSize:12, color:"var(--text-muted)" }}>
              🔒 All exports are <strong style={{ color:"var(--text-secondary)" }}>tenant-scoped</strong> to <strong style={{ color:"var(--accent-blue)" }}>{tenantId==="t1"?"Acme Corp":"Globex Inc"}</strong>. Cross-tenant data access is blocked.
            </div>

            <button className="btn btn-primary w-full" onClick={runExport} disabled={exporting}>
              {exporting?"⟳ Exporting…":"☁ Run Export"}
            </button>
          </div>

          {/* Job history */}
          <div className="card" style={{ padding:0 }}>
            <div style={{ padding:"16px 18px", borderBottom:"1px solid var(--border-subtle)" }}>
              <div className="card-title">Export Job History</div>
            </div>
            <div style={{ overflowY:"auto", maxHeight:440 }}>
              {jobs.map(j=>(
                <div key={j.id} style={{ padding:"14px 18px", borderBottom:"1px solid var(--border-subtle)" }}>
                  <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
                    <span style={{ fontSize:13, fontWeight:600, color:"var(--text-primary)" }}>{j.name}</span>
                    <span className={`badge ${STATUS_COLOR[j.status]}`}>{j.status}</span>
                  </div>
                  <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:4 }}>
                    <span className={`badge ${FORMAT_COLOR[j.format]||"badge-blue"}`}>{j.format.toUpperCase()}</span>
                    <span style={{ fontSize:10, color:"var(--text-muted)" }}>{j.destination}</span>
                  </div>
                  <div style={{ fontSize:10, color:"var(--text-muted)" }}>
                    Created {new Date(j.createdAt).toLocaleString()}
                    {j.recordCount>0&&` · ${j.recordCount.toLocaleString()} records`}
                    {j.completedAt&&` · Done ${new Date(j.completedAt).toLocaleTimeString()}`}
                  </div>
                  {j.status==="running"&&(
                    <div className="progress-bar mt-2"><div className="progress-fill" style={{ width:"60%", animation:"none" }} /></div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-title" style={{ marginBottom:12 }}>Export Schema Preview</div>
          <div style={{ background:"var(--bg-secondary)", borderRadius:8, padding:16, fontFamily:"'JetBrains Mono',monospace", fontSize:11, color:"var(--accent-cyan)", lineHeight:1.7, overflowX:"auto" }}>
            {selectedTemplate==="interactions"&&`id          VARCHAR(32)    -- Interaction ID\ntype        ENUM           -- call | email | meeting | demo\nsource      VARCHAR(64)    -- Zoom | Gmail | Chorus…\ntitle       TEXT           -- Interaction title\naccount     VARCHAR(64)    -- Linked account\ncontact     VARCHAR(64)    -- Primary contact\nsentiment   ENUM           -- positive | neutral | negative\ncompliance  ENUM           -- clean | flagged | blocked\ntimestamp   TIMESTAMP`}
            {selectedTemplate==="optout"&&`id          VARCHAR(32)    -- Contact ID\nname        VARCHAR(128)   -- Full name\nemail       VARCHAR(256)   -- Email address\nrole        VARCHAR(64)    -- Job title\naccountId   VARCHAR(32)    -- Parent account\noptOutReason TEXT          -- Reason for opt-out`}
            {selectedTemplate==="deals"&&`id          VARCHAR(32)    -- Deal ID\nname        TEXT           -- Deal name\nvalue       DECIMAL        -- Deal value (USD)\nstage       VARCHAR(64)    -- Pipeline stage\nprobability INT            -- Win probability (%)\ncloseDate   DATE           -- Expected close date\nowner       VARCHAR(128)   -- AE name`}
            {selectedTemplate==="full"&&`entityType  ENUM           -- account | contact | deal | interaction\nid          VARCHAR(32)    -- Entity ID\nname        TEXT           -- Entity name\ndetails     TEXT           -- Key contextual fields`}
          </div>
        </div>
      </div>
    </div>
  );
}
