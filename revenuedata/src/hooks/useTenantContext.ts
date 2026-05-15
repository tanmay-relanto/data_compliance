"use client";
import { useState, useEffect } from "react";

const BACKEND = "http://localhost:4000";

type TenantContext = {
  id: string;
  name: string;
  plan: string;
  region: string;
};

export function useTenantContext() {
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [tenantName, setTenantName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${BACKEND}/tenants/context`)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load tenant context (${res.status})`);
        return res.json() as Promise<TenantContext>;
      })
      .then((data) => {
        setTenantId(data.id);
        setTenantName(data.name);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return { tenantId, tenantName, loading, error };
}
