import { X, Wrench, ShieldAlert, CheckCircle2 } from 'lucide-react';
import type { Device, UserRole } from '../types/network';
import { maskIpForRole, maskMacForRole } from '../utils/security';

interface DeviceDrawerProps {
  device: Device | null;
  role: UserRole;
  onClose: () => void;
  onRemediate: (deviceId: string) => void;
}

export function DeviceDrawer({ device, role, onClose, onRemediate }: DeviceDrawerProps) {
  if (!device) return null;

  return (
    <aside className="drawer-backdrop" aria-label="Device details">
      <div className="drawer-panel">
        <div className="drawer-header">
          <div>
            <h2>{device.hostname}</h2>
            <span className="muted-text">{device.model} • {device.region}</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close device details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="status-row">
            <span className={`badge badge-${device.status}`}>{device.status.toUpperCase()}</span>
            <span className="muted-text">Updated {device.lastUpdated}</span>
          </div>

          <div className="action-card">
            <div className="action-card-title">
              {device.status === 'healthy' ? (
                <CheckCircle2 size={18} className="text-healthy" />
              ) : (
                <ShieldAlert size={18} className="text-critical" />
              )}
              <strong>Recommended Next Action</strong>
            </div>
            <p>{device.recommendedAction}</p>
          </div>

          <dl className="detail-grid">
            <div>
              <dt>IP Address</dt>
              <dd className="mono">{maskIpForRole(device.ipAddress, role)}</dd>
            </div>
            <div>
              <dt>MAC Address</dt>
              <dd className="mono">{maskMacForRole(device.macAddress, role)}</dd>
            </div>
            <div>
              <dt>CPU Load</dt>
              <dd>{device.cpuPct}%</dd>
            </div>
            <div>
              <dt>Memory</dt>
              <dd>{device.memoryPct}%</dd>
            </div>
            <div>
              <dt>Packet Loss</dt>
              <dd>{device.packetLossPct}%</dd>
            </div>
            <div>
              <dt>Latency</dt>
              <dd>{device.latencyMs} ms</dd>
            </div>
          </dl>

          <div className="drawer-footer">
            {role === 'admin' ? (
              <button
                type="button"
                className="btn-primary"
                onClick={() => onRemediate(device.id)}
                disabled={device.status === 'healthy'}
              >
                <Wrench size={16} />
                {device.status === 'healthy' ? 'Device Healthy' : 'Reset Interface & Clear Alert'}
              </button>
            ) : (
              <p className="security-note">
                Read-only viewer role: remediation actions and full IP/MAC addresses are hidden.
              </p>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
