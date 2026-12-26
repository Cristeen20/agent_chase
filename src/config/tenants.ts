import type { TenantConfig } from "../types/tenant.js";

const tenants: Record<string, TenantConfig> = {
  "tenant-1": {
    tenantId: "tenant-1",
    name: "Acme Corp",
    voiceId: "alloy",
    language: "en",
    escalationPhone: "+10000000000",
    featureFlags: { escalation: true },
  },
};

export function getTenantConfig(tenantId: string): TenantConfig | undefined {
  return tenants[tenantId];
}
