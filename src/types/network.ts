export type DeviceStatus = 'healthy' | 'degraded' | 'critical';
export type DeviceType = 'Router' | 'Switch' | 'Firewall' | 'Access Point';
export type UserRole = 'admin' | 'viewer';

export interface Device {
  id: string;
  hostname: string;
  model: string;
  type: DeviceType;
  region: 'us-east' | 'us-west' | 'eu-central' | 'ap-south';
  ipAddress: string;
  macAddress: string;
  status: DeviceStatus;
  cpuPct: number;
  memoryPct: number;
  packetLossPct: number;
  latencyMs: number;
  uptimeHours: number;
  lastUpdated: string;
  recommendedAction: string;
}

export interface AlertItem {
  id: string;
  deviceId: string;
  hostname: string;
  severity: 'warning' | 'critical';
  message: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface TelemetryPoint {
  time: string;
  avgLatencyMs: number;
  avgPacketLossPct: number;
  healthyCount: number;
  criticalCount: number;
}

export interface UserSession {
  username: string;
  role: UserRole;
}
