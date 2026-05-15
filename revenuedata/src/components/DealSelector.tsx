"use client";
import { useEffect, useState } from "react";
import { useDealContext } from "@/hooks/useDealContext";

const API = "http://localhost:4000";

type DealOption = {
  id: string;
  name: string;
};

export default function DealSelector({ tenantId }: { tenantId: string }) {
  const { selectedDealId, setSelectedDealId } = useDealContext();
  const [deals, setDeals] = useState<DealOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/deals/simple`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        console.log("[DealSelector] fetched deals:", data);
        if (Array.isArray(data)) {
          setDeals(data);
        }
      })
      .catch((err) => {
        console.error("[DealSelector] fetch error:", err);
        setDeals([]);
      })
      .finally(() => setLoading(false));
  }, [tenantId]);

  return (
    <select
      className="badge badge-blue"
      style={{
        background: "var(--accent-blue-glow, rgba(59,130,246,0.15))",
        color: "var(--accent-blue, #3b82f6)",
        border: "1px solid var(--accent-blue, #3b82f6)",
        padding: "4px 10px",
        borderRadius: "16px",
        fontSize: "12px",
        fontWeight: 600,
        outline: "none",
        cursor: "pointer",
        minWidth: "200px",
        maxWidth: "280px",
      }}
      value={selectedDealId}
      onChange={(e) => setSelectedDealId(e.target.value)}
      disabled={loading}
    >
      <option value="">
        {loading ? "Loading deals..." : "Auto-detect Deal (LLM)"}
      </option>
      {deals.map((deal) => (
        <option key={deal.id} value={deal.id} style={{ color: "black" }}>
          {deal.name}
        </option>
      ))}
    </select>
  );
}
