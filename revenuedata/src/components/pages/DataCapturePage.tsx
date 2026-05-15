"use client";
import { useState, useRef } from "react";
import { useTenantContext } from "@/hooks/useTenantContext";
import { useDealContext } from "@/hooks/useDealContext";
import DealSelector from "@/components/DealSelector";

const API = "http://localhost:4000";

type Mode = "email" | "call" | "manual" | "crm";

type CaptureResult = {
  accountName: string;
  contactName?: string;
  dealName?: string;
  dealValue?: number;
  title: string;
  summary: string;
  type: string;
  source: string;
  sentiment: string;
  keyTopics: string[];
  aiContext?: string;
  complianceStatus: string;
  complianceNote?: string;
};

const MODES: { id: Mode; label: string; icon: string; desc: string }[] = [
  { id: "email", label: "Email", icon: "📧", desc: "Upload .msg file" },
  { id: "call", label: "Call Recording", icon: "🎙️", desc: "Upload .mp3 file" },
  { id: "manual", label: "Manual Entry", icon: "✏️", desc: "Type interaction data" },
  { id: "crm", label: "CRM Sync", icon: "☁️", desc: "Pull from HubSpot" },
];

const SENTIMENT_COLOR: Record<string, string> = {
  positive: "badge-green",
  neutral: "badge-blue",
  negative: "badge-rose",
};

const COMPLIANCE_COLOR: Record<string, string> = {
  clean: "badge-green",
  flagged: "badge-amber",
  blocked: "badge-rose",
};

export default function DataCapturePage({ tenantId }: { tenantId: string }) {
  const tenantName = "";
  const tenantLoading = false;
  const tenantError = null;

  const { selectedDealId } = useDealContext();

  const [mode, setMode] = useState<Mode>("email");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CaptureResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");

  const [manualForm, setManualForm] = useState({
    accountName: "",
    contactName: "",
    dealName: "",
    dealValue: "",
    title: "",
    summary: "",
    type: "call",
    source: "",
    sentiment: "neutral",
    keyTopics: "",
    aiContext: "",
    complianceStatus: "clean",
  });

  const reset = () => {
    setResult(null);
    setError(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleModeSwitch = (m: Mode) => {
    setMode(m);
    reset();
  };

  const uploadFile = async (file: File, endpoint: string) => {
    if (!tenantId) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (selectedDealId) {
        fd.append("explicitDealId", selectedDealId);
      }
      const res = await fetch(`${API}/capture/${endpoint}?tenantId=${tenantId}`, {
        method: "POST",
        headers: { "x-tenant-id": tenantId },
        body: fd,
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message ?? "Upload failed");
      }
      setResult(await res.json());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadFile(file, mode === "email" ? "email" : "call");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    uploadFile(file, mode === "email" ? "email" : "call");
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const payload = {
        tenantId,
        accountName: manualForm.accountName,
        contactName: manualForm.contactName || undefined,
        dealName: manualForm.dealName || undefined,
        dealValue: manualForm.dealValue ? Number(manualForm.dealValue) : undefined,
        title: manualForm.title,
        summary: manualForm.summary,
        type: manualForm.type,
        source: manualForm.source,
        sentiment: manualForm.sentiment,
        keyTopics: manualForm.keyTopics.split(",").map((t) => t.trim()).filter(Boolean),
        aiContext: manualForm.aiContext || undefined,
        complianceStatus: manualForm.complianceStatus,
        ...(selectedDealId ? { explicitDealId: selectedDealId } : {}),
      };
      const res = await fetch(`${API}/capture/manual`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-tenant-id": tenantId },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message ?? "Submission failed");
      }
      setResult(await res.json());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncMessage("");
    try {
      const res = await fetch("http://127.0.0.1:4000/deals/sync", {
        method: "POST"
      });
      const data = await res.json();
      if (res.ok) {
        setSyncMessage(data.message || "Sync successful");
      } else {
        setSyncMessage("Failed to sync: " + (data.message || "Unknown error"));
      }
    } catch (e) {
      setSyncMessage("Failed to sync");
    } finally {
      setIsSyncing(false);
    }
  };

  const accept = mode === "email" ? ".msg" : ".mp3";
  const dropLabel = mode === "email" ? "Drop your .msg file here or click to browse" : "Drop your .mp3 file here or click to browse";
  const isReady = !!tenantId && !tenantLoading;

  if (tenantLoading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh", flexDirection: "column", gap: 16 }}>
        <div style={{ fontSize: 32 }}>⟳</div>
        <div style={{ fontSize: 14, color: "var(--text-muted)" }}>Loading tenant context…</div>
      </div>
    );
  }

  if (tenantError) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh", flexDirection: "column", gap: 16 }}>
        <div style={{ fontSize: 32 }}>⚠️</div>
        <div style={{ fontSize: 14, color: "var(--accent-rose)" }}>{tenantError}</div>
        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Ensure the backend is running on port 4000</div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-top">
          <div>
            <div className="page-title">Automated Data Capture Engine</div>
            <div className="page-subtitle">Ingest revenue interactions from any source — file upload, manual entry, or CRM sync</div>
          </div>
          {tenantId && <DealSelector tenantId={tenantId} />}
        </div>
      </div>

      <div className="page-body">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 24 }}>
          {MODES.map((m) => (
            <div
              key={m.id}
              onClick={() => handleModeSwitch(m.id)}
              style={{
                padding: "16px",
                borderRadius: 12,
                cursor: "pointer",
                border: "2px solid",
                borderColor: mode === m.id ? "var(--accent-blue)" : "var(--border)",
                background: mode === m.id ? "var(--accent-blue-glow)" : "var(--bg-elevated)",
                transition: "all 0.15s",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: 28, marginBottom: 6 }}>{m.icon}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>{m.label}</div>
              <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 3 }}>{m.desc}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: result ? "1fr 1fr" : "1fr", gap: 20 }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                {mode === "email" && "📧 Email Upload"}
                {mode === "call" && "🎙️ Call Recording Upload"}
                {mode === "manual" && "✏️ Manual Interaction Entry"}
                {mode === "crm" && "☁️ HubSpot CRM Sync"}
              </div>
              {loading && <span className="badge badge-amber">⟳ Processing…</span>}
            </div>

            {(mode === "email" || mode === "call") && (
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={isReady ? handleDrop : undefined}
                onClick={isReady ? () => fileRef.current?.click() : undefined}
                style={{
                  border: `2px dashed ${dragOver ? "var(--accent-blue)" : "var(--border)"}`,
                  borderRadius: 12,
                  padding: "48px 24px",
                  textAlign: "center",
                  cursor: isReady ? "pointer" : "not-allowed",
                  background: dragOver ? "var(--accent-blue-glow)" : "var(--bg-elevated)",
                  transition: "all 0.15s",
                  opacity: isReady ? 1 : 0.5,
                }}
              >
                <div style={{ fontSize: 40, marginBottom: 12 }}>{mode === "email" ? "📧" : "🎙️"}</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)", marginBottom: 6 }}>{dropLabel}</div>
                <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                  {mode === "email" ? "Accepts .msg (Outlook message) files" : "Accepts .mp3 audio files — transcribed via Whisper"}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept={accept}
                  style={{ display: "none" }}
                  onChange={handleFileChange}
                />
              </div>
            )}

            {mode === "manual" && (
              <form onSubmit={handleManualSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Account Name *</label>
                    <input className="form-input" required value={manualForm.accountName} onChange={(e) => setManualForm(p => ({ ...p, accountName: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Name</label>
                    <input className="form-input" value={manualForm.contactName} onChange={(e) => setManualForm(p => ({ ...p, contactName: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Deal Name</label>
                    <input className="form-input" value={manualForm.dealName} onChange={(e) => setManualForm(p => ({ ...p, dealName: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Deal Value ($)</label>
                    <input className="form-input" type="number" value={manualForm.dealValue} onChange={(e) => setManualForm(p => ({ ...p, dealValue: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Interaction Title *</label>
                  <input className="form-input" required value={manualForm.title} onChange={(e) => setManualForm(p => ({ ...p, title: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Summary *</label>
                  <textarea className="form-input form-textarea" required value={manualForm.summary} onChange={(e) => setManualForm(p => ({ ...p, summary: e.target.value }))} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select className="form-input" value={manualForm.type} onChange={(e) => setManualForm(p => ({ ...p, type: e.target.value }))}>
                      <option value="call">Call</option>
                      <option value="email">Email</option>
                      <option value="meeting">Meeting</option>
                      <option value="demo">Demo</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Sentiment</label>
                    <select className="form-input" value={manualForm.sentiment} onChange={(e) => setManualForm(p => ({ ...p, sentiment: e.target.value }))}>
                      <option value="positive">Positive</option>
                      <option value="neutral">Neutral</option>
                      <option value="negative">Negative</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Compliance</label>
                    <select className="form-input" value={manualForm.complianceStatus} onChange={(e) => setManualForm(p => ({ ...p, complianceStatus: e.target.value }))}>
                      <option value="clean">Clean</option>
                      <option value="flagged">Flagged</option>
                      <option value="blocked">Blocked</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Source</label>
                  <input className="form-input" placeholder="Zoom, Gmail, Chorus…" value={manualForm.source} onChange={(e) => setManualForm(p => ({ ...p, source: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Key Topics (comma-separated)</label>
                  <input className="form-input" placeholder="pricing, renewal, budget" value={manualForm.keyTopics} onChange={(e) => setManualForm(p => ({ ...p, keyTopics: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">AI Context</label>
                  <input className="form-input" value={manualForm.aiContext} onChange={(e) => setManualForm(p => ({ ...p, aiContext: e.target.value }))} />
                </div>
                <button className="btn btn-primary w-full" type="submit" disabled={loading || !isReady}>
                  {loading ? "⟳ Saving…" : "⚡ Save Interaction"}
                </button>
              </form>
            )}

            {mode === "crm" && (
              <div style={{ textAlign: "center", padding: "32px 0" }}>
                <div style={{ fontSize: 52, marginBottom: 16 }}>☁️</div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)", marginBottom: 8 }}>HubSpot Private App Sync</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 24, maxWidth: 320, margin: "0 auto 24px" }}>
                  Pulls Companies and Deals from HubSpot and maps them directly into your Supabase database. Requires <code>HUBSPOT_TOKEN</code> in your .env.
                </div>
                <button className="btn btn-primary" onClick={handleSync} disabled={isSyncing} style={{ minWidth: 200 }}>
                  {isSyncing ? "Syncing..." : "Pull from HubSpot"}
                </button>
                {syncMessage && (
                  <div style={{ marginTop: 16, fontSize: 14, color: "var(--text-primary)" }}>
                    {syncMessage}
                  </div>
                )}
              </div>
            )}

            {error && (
              <div style={{ marginTop: 16, padding: "12px 16px", borderRadius: 8, background: "rgba(239,68,68,0.08)", border: "1px solid var(--accent-rose)", color: "var(--accent-rose)", fontSize: 13 }}>
                ⚠️ {error}
              </div>
            )}
          </div>

          {result && (
            <div className="card" style={{ borderColor: "var(--accent-emerald)", background: "rgba(16,185,129,0.04)" }}>
              <div className="card-header">
                <div className="card-title" style={{ color: "var(--accent-emerald)" }}>✓ Interaction Captured &amp; Saved</div>
                <span className="badge badge-green">Supabase Updated</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
                {[
                  { label: "Account", value: result.accountName, color: "var(--accent-blue)" },
                  { label: "Contact", value: result.contactName ?? "—", color: "var(--accent-emerald)" },
                  { label: "Deal", value: result.dealName ?? "—", color: "var(--accent-purple)" },
                  { label: "Source", value: result.source, color: "var(--accent-amber)" },
                ].map((e) => (
                  <div key={e.label} style={{ background: "var(--bg-elevated)", borderRadius: 8, padding: "10px 12px", borderLeft: `3px solid ${e.color}` }}>
                    <div style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>{e.label}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", marginTop: 3 }}>{e.value}</div>
                  </div>
                ))}
              </div>

              <div style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 14, lineHeight: 1.6 }}>{result.summary}</div>

              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
                <span className={`badge ${COMPLIANCE_COLOR[result.complianceStatus]}`}>Compliance: {result.complianceStatus}</span>
                <span className={`badge ${SENTIMENT_COLOR[result.sentiment]}`}>Sentiment: {result.sentiment}</span>
                {result.keyTopics?.map((t) => <span key={t} className="badge badge-blue">{t}</span>)}
              </div>

              {result.aiContext && (
                <div className="ai-chip">
                  <span className="ai-chip-icon">✦</span>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: "var(--accent-indigo)", marginBottom: 3 }}>AI CONTEXT</div>
                    <span>{result.aiContext}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
