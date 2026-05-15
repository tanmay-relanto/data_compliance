"use client";
import { useState } from "react";
import { compliancePolicies, contacts, interactions } from "@/lib/mockData";
import type { CompliancePolicy } from "@/lib/mockData";

const TYPE_ICON: Record<string,string> = { "opt-out":"⛔", retention:"🗃", region:"🌍", pii:"🔍" };
const TYPE_COLOR: Record<string,string> = { "opt-out":"badge-rose", retention:"badge-amber", region:"badge-blue", pii:"badge-purple" };
const ACTION_COLOR: Record<string,string> = { block:"badge-rose", flag:"badge-amber", anonymize:"badge-blue" };

export default function CompliancePage({ tenantId }: { tenantId: string }) {
  const [policies, setPolicies] = useState<CompliancePolicy[]>(compliancePolicies.filter(p=>p.tenantId===tenantId));
  const [checkInput, setCheckInput] = useState("");
  const [checkResult, setCheckResult] = useState<null|{ passed:boolean; violations:string[]; details:string }>(null);
  const [checking, setChecking] = useState(false);
  const [modal, setModal] = useState(false);

  const togglePolicy = (id:string) => {
    setPolicies(prev=>prev.map(p=>p.id===id?{ ...p, enabled:!p.enabled }:p));
  };

  const runCheck = async () => {
    setChecking(true);
    setCheckResult(null);
    await new Promise(r=>setTimeout(r,1200));
    const violations:string[] = [];
    const lower = checkInput.toLowerCase();
    const optOutPolicy = policies.find(p=>p.type==="opt-out"&&p.enabled);
    if(optOutPolicy && contacts.some(c=>c.tenantId===tenantId&&c.optOut&&(lower.includes(c.email)||lower.includes(c.name.toLowerCase())))){
      violations.push("Contact Opt-Out Enforcement: matched opted-out contact — outreach blocked");
    }
    const piiPolicy = policies.find(p=>p.type==="pii"&&p.enabled);
    if(piiPolicy && /\b\d{3}-\d{2}-\d{4}\b/.test(checkInput)){
      violations.push("PII Detection: SSN pattern detected in content — flagged for review");
    }
    if(piiPolicy && /\b\d{16}\b/.test(checkInput)){
      violations.push("PII Detection: Credit card number detected — flagged for review");
    }
    setCheckResult({
      passed: violations.length===0,
      violations,
      details: violations.length===0
        ? "All active compliance policies passed. This interaction is cleared for processing."
        : `${violations.length} policy violation(s) detected. Review required before processing.`,
    });
    setChecking(false);
  };

  const flagged = interactions.filter(i=>i.tenantId===tenantId&&i.complianceStatus==="flagged").length;
  const blocked = interactions.filter(i=>i.tenantId===tenantId&&i.complianceStatus==="blocked").length;
  const optedOut = contacts.filter(c=>c.tenantId===tenantId&&c.optOut).length;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-top">
          <div>
            <div className="page-title">Compliance Settings</div>
            <div className="page-subtitle">Enforce opt-out rules, PII policies, data retention, and regional data residency</div>
          </div>
          <button className="btn btn-primary" onClick={()=>setModal(true)}>＋ Add Policy</button>
        </div>
      </div>

      <div className="page-body">
        {/* Summary stats */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:24 }}>
          {[
            { label:"Active Policies", value:policies.filter(p=>p.enabled).length, color:"var(--accent-emerald)", icon:"✓" },
            { label:"Flagged Interactions", value:flagged, color:"var(--accent-amber)", icon:"⚠" },
            { label:"Blocked Interactions", value:blocked, color:"var(--accent-rose)", icon:"🚫" },
            { label:"Opted-Out Contacts", value:optedOut, color:"var(--text-muted)", icon:"⛔" },
          ].map(s=>(
            <div key={s.label} className="card" style={{ padding:"16px 18px" }}>
              <div style={{ fontSize:28, fontWeight:800, color:s.color, marginBottom:4 }}>{s.value}</div>
              <div style={{ fontSize:12, color:"var(--text-secondary)" }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, marginBottom:20 }}>
          {/* Policy list */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Policy Rules</div>
              <span style={{ fontSize:11, color:"var(--text-muted)" }}>Tenant: {tenantId==="t1"?"Acme Corp":"Globex Inc"}</span>
            </div>
            {policies.map(p=>(
              <div key={p.id} style={{ padding:"14px 0", borderBottom:"1px solid var(--border-subtle)", display:"flex", alignItems:"flex-start", gap:12 }}>
                <div style={{ fontSize:22, marginTop:2 }}>{TYPE_ICON[p.type]}</div>
                <div style={{ flex:1 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                    <span style={{ fontSize:13, fontWeight:600, color:"var(--text-primary)" }}>{p.name}</span>
                    <span className={`badge ${TYPE_COLOR[p.type]}`}>{p.type}</span>
                    <span className={`badge ${ACTION_COLOR[p.action]}`}>{p.action}</span>
                  </div>
                  <div style={{ fontSize:12, color:"var(--text-muted)", marginBottom:4 }}>{p.description}</div>
                  <div style={{ fontSize:10, color:"var(--text-muted)" }}>Created: {p.createdAt}</div>
                </div>
                <label className="toggle-switch" style={{ marginTop:4 }}>
                  <input type="checkbox" checked={p.enabled} onChange={()=>togglePolicy(p.id)} />
                  <div className="toggle-track"><div className="toggle-thumb" /></div>
                </label>
              </div>
            ))}
          </div>

          {/* Compliance Checker */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Live Compliance Checker</div>
              <span className="badge badge-purple">Policy Validator</span>
            </div>
            <div style={{ marginBottom:12, fontSize:12, color:"var(--text-muted)", lineHeight:1.6 }}>
              Test any text, email, or transcript snippet against all active policies. Try including <strong style={{ color:"var(--text-secondary)" }}>lisa park</strong> or an SSN pattern like <strong style={{ color:"var(--text-secondary)" }}>123-45-6789</strong>.
            </div>
            <div className="form-group">
              <label className="form-label">Content to Check</label>
              <textarea className="form-input form-textarea" rows={4} placeholder="Paste interaction content, email body, or contact name/email…" value={checkInput} onChange={e=>setCheckInput(e.target.value)} />
            </div>
            <button className="btn btn-primary w-full" onClick={runCheck} disabled={checking||!checkInput.trim()}>
              {checking?"⟳ Checking…":"🔍 Run Compliance Check"}
            </button>

            {checkResult && (
              <div style={{ marginTop:16 }}>
                <div className={`compliance-banner ${checkResult.passed?"clean":checkResult.violations.some(v=>v.includes("Opt-Out"))?"blocked":"flagged"}`}>
                  <span style={{ fontSize:22 }}>{checkResult.passed?"✅":checkResult.violations.some(v=>v.includes("Opt-Out"))?"🚫":"⚠️"}</span>
                  <div>
                    <div style={{ fontSize:13, fontWeight:700 }}>{checkResult.passed?"Compliance Passed":"Policy Violation Detected"}</div>
                    <div style={{ fontSize:12, marginTop:3, opacity:0.85 }}>{checkResult.details}</div>
                  </div>
                </div>
                {checkResult.violations.length>0&&(
                  <div style={{ marginTop:12 }}>
                    {checkResult.violations.map((v,i)=>(
                      <div key={i} style={{ padding:"8px 12px", background:"rgba(244,63,94,0.06)", border:"1px solid rgba(244,63,94,0.2)", borderRadius:8, marginBottom:6, fontSize:12, color:"var(--text-secondary)" }}>
                        ▸ {v}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Opt-out contacts */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Opted-Out Contacts</div>
            <span className="badge badge-rose">{optedOut} contacts</span>
          </div>
          {contacts.filter(c=>c.tenantId===tenantId&&c.optOut).length===0 ? (
            <div style={{ textAlign:"center", padding:30, color:"var(--text-muted)", fontSize:13 }}>No opted-out contacts for this tenant.</div>
          ) : (
            contacts.filter(c=>c.tenantId===tenantId&&c.optOut).map(c=>(
              <div key={c.id} style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 0", borderBottom:"1px solid var(--border-subtle)" }}>
                <div style={{ width:34, height:34, borderRadius:"50%", background:"rgba(244,63,94,0.12)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, color:"var(--accent-rose)", flexShrink:0 }}>
                  ⛔
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:13, fontWeight:600, color:"var(--text-primary)" }}>{c.name}</div>
                  <div style={{ fontSize:11, color:"var(--text-muted)" }}>{c.email} · {c.role}</div>
                  {c.optOutReason&&<div style={{ fontSize:11, color:"var(--accent-rose)", marginTop:2 }}>Reason: {c.optOutReason}</div>}
                </div>
                <span className="badge badge-rose">Blocked</span>
              </div>
            ))
          )}
        </div>

        {/* Add policy modal */}
        {modal && (
          <div className="modal-overlay" onClick={()=>setModal(false)}>
            <div className="modal-box" onClick={e=>e.stopPropagation()}>
              <div className="modal-header">
                <div className="modal-title">Add Compliance Policy</div>
                <button className="btn-icon" onClick={()=>setModal(false)}>✕</button>
              </div>
              <div className="form-group"><label className="form-label">Policy Name</label><input className="form-input" placeholder="e.g. GDPR Right to Erasure" /></div>
              <div className="form-group">
                <label className="form-label">Policy Type</label>
                <select className="form-input form-select">
                  <option value="opt-out">Opt-Out Enforcement</option>
                  <option value="pii">PII Detection</option>
                  <option value="retention">Data Retention</option>
                  <option value="region">Regional Residency</option>
                </select>
              </div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input form-textarea" placeholder="Describe what this policy enforces…" /></div>
              <div className="form-group">
                <label className="form-label">Action on Violation</label>
                <select className="form-input form-select">
                  <option>block</option><option>flag</option><option>anonymize</option>
                </select>
              </div>
              <div style={{ display:"flex", gap:10, marginTop:20 }}>
                <button className="btn btn-primary" style={{ flex:1 }} onClick={()=>setModal(false)}>Create Policy</button>
                <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
