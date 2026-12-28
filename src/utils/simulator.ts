import type { AlertItem, Device, DeviceStatus, DeviceType, TelemetryPoint } from '../types/network';

const MODELS_BY_TYPE: Record<DeviceType, string[]> = {
  Router: ['Cisco ISR-4451', 'Cisco ASR-1001-X', 'Cisco Catalyst 8300'],
  Switch: ['Cisco Catalyst 9300', 'Cisco Nexus 93180YC', 'Cisco Catalyst 9200'],
  Firewall: ['Cisco Secure Firewall 3110', 'Cisco ASA 5516-X'],
  'Access Point': ['Cisco Catalyst 9130AXI', 'Cisco Meraki MR46'],
};

const REGIONS: Device['region'][] = ['us-east', 'us-west', 'eu-central', 'ap-south'];
const TYPES: DeviceType[] = ['Switch', 'Router', 'Firewall', 'Access Point'];

export function computeStatus(cpuPct: number, packetLossPct: number, latencyMs: number): DeviceStatus {
  if (packetLossPct >= 5 || cpuPct >= 90 || latencyMs >= 180) {
    return 'critical';
  }
  if (packetLossPct >= 1.5 || cpuPct >= 75 || latencyMs >= 90) {
    return 'degraded';
  }
  return 'healthy';
}

export function getRecommendedAction(
  type: DeviceType,
  status: DeviceStatus,
  cpuPct: number,
  packetLossPct: number,
  latencyMs: number
): string {
  if (status === 'healthy') {
    return 'Operating within normal thresholds. No action required.';
  }
  if (packetLossPct >= 5) {
    return `High packet loss (${packetLossPct.toFixed(1)}%). Inspect uplink port errors and verify redundant path failover.`;
  }
  if (cpuPct >= 90) {
    return `Critical CPU (${cpuPct}%). Check BGP/OSPF route churn or runaway process on ${type.toLowerCase()}.`;
  }
  if (latencyMs >= 180) {
    return `High latency (${latencyMs}ms). Run traceroute to core gateway and inspect QoS queue drops.`;
  }
  return `Elevated utilization (${cpuPct}% CPU, ${packetLossPct.toFixed(1)}% loss). Monitor for 5 minutes or schedule maintenance window.`;
}

function randomHexByte(seed: number): string {
  return ((seed * 37) % 256).toString(16).padStart(2, '0').toUpperCase();
}

export function generateSimulatedDevices(count = 1000): Device[] {
  const devices: Device[] = [];
  const now = new Date().toLocaleTimeString();

  for (let i = 1; i <= count; i++) {
    const type = TYPES[i % TYPES.length];
    const models = MODELS_BY_TYPE[type];
    const model = models[i % models.length];
    const region = REGIONS[i % REGIONS.length];

    // ~82% healthy, ~12% degraded, ~6% critical
    const roll = (i * 17) % 100;
    let cpuPct = 20 + ((i * 13) % 45);
    let packetLossPct = Number((((i * 7) % 10) * 0.1).toFixed(1));
    let latencyMs = 12 + ((i * 11) % 45);

    if (roll >= 94) {
      cpuPct = 88 + (i % 12);
      packetLossPct = Number((4.5 + (i % 6)).toFixed(1));
      latencyMs = 160 + (i % 90);
    } else if (roll >= 82) {
      cpuPct = 74 + (i % 15);
      packetLossPct = Number((1.5 + (i % 3) * 0.7).toFixed(1));
      latencyMs = 85 + (i % 50);
    }

    const status = computeStatus(cpuPct, packetLossPct, latencyMs);
    const prefix = type === 'Access Point' ? 'ap' : type.toLowerCase().slice(0, 3);

    devices.push({
      id: `dev-${String(i).padStart(4, '0')}`,
      hostname: `${prefix}-${region}-${String(i).padStart(4, '0')}.cisco.lab`,
      model,
      type,
      region,
      ipAddress: `10.${10 + (i % 200)}.${(i * 3) % 255}.${1 + (i % 254)}`,
      macAddress: `00:1A:2B:${randomHexByte(i)}:${randomHexByte(i + 3)}:${randomHexByte(i + 7)}`,
      status,
      cpuPct,
      memoryPct: Math.min(98, cpuPct + 8),
      packetLossPct,
      latencyMs,
      uptimeHours: 120 + ((i * 19) % 4000),
      lastUpdated: now,
      recommendedAction: getRecommendedAction(type, status, cpuPct, packetLossPct, latencyMs),
    });
  }

  return devices;
}

export function tickDevices(devices: Device[]): {
  nextDevices: Device[];
  newAlerts: AlertItem[];
  telemetryPoint: TelemetryPoint;
} {
  const now = new Date().toLocaleTimeString();
  const newAlerts: AlertItem[] = [];
  let totalLatency = 0;
  let totalLoss = 0;
  let healthyCount = 0;
  let criticalCount = 0;

  // Update a subset of devices per tick to keep simulation realistic
  const nextDevices = devices.map((d, idx) => {
    const shouldMutate = (idx + Math.floor(Math.random() * 20)) % 20 === 0;
    if (!shouldMutate) {
      totalLatency += d.latencyMs;
      totalLoss += d.packetLossPct;
      if (d.status === 'healthy') healthyCount++;
      if (d.status === 'critical') criticalCount++;
      return d;
    }

    const deltaCpu = Math.floor(Math.random() * 11) - 5;
    const cpuPct = Math.max(5, Math.min(99, d.cpuPct + deltaCpu));
    const deltaLoss = (Math.random() - 0.48) * 1.2;
    const packetLossPct = Number(Math.max(0, Math.min(15, d.packetLossPct + deltaLoss)).toFixed(1));
    const deltaLatency = Math.floor(Math.random() * 25) - 12;
    const latencyMs = Math.max(5, Math.min(350, d.latencyMs + deltaLatency));

    const nextStatus = computeStatus(cpuPct, packetLossPct, latencyMs);
    if (nextStatus !== 'healthy' && d.status === 'healthy') {
      newAlerts.push({
        id: `alt-${Date.now()}-${d.id}`,
        deviceId: d.id,
        hostname: d.hostname,
        severity: nextStatus === 'critical' ? 'critical' : 'warning',
        message:
          nextStatus === 'critical'
            ? `Critical threshold breached (${cpuPct}% CPU, ${packetLossPct}% loss)`
            : `Performance degraded (${latencyMs}ms latency)`,
        timestamp: now,
        acknowledged: false,
      });
    }

    totalLatency += latencyMs;
    totalLoss += packetLossPct;
    if (nextStatus === 'healthy') healthyCount++;
    if (nextStatus === 'critical') criticalCount++;

    return {
      ...d,
      cpuPct,
      packetLossPct,
      latencyMs,
      status: nextStatus,
      lastUpdated: now,
      recommendedAction: getRecommendedAction(d.type, nextStatus, cpuPct, packetLossPct, latencyMs),
    };
  });

  const count = nextDevices.length || 1;
  return {
    nextDevices,
    newAlerts,
    telemetryPoint: {
      time: now,
      avgLatencyMs: Math.round(totalLatency / count),
      avgPacketLossPct: Number((totalLoss / count).toFixed(2)),
      healthyCount,
      criticalCount,
    },
  };
}
