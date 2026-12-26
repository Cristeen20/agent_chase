export interface TenantConfig {
  tenantId: string;
  name: string;
  voiceId: string;
  language: string;
  escalationPhone: string;
  featureFlags: Record<string, boolean>;
}
