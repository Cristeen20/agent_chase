export interface TenantConfig {
  tenantId: string;
  name: string;
  voiceId: string;
  escalationPhone: string;
  featureFlags: Record<string, boolean>;
}
