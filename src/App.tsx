import { useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  LogOut,
  RefreshCw,
  Search,
  Server,
  Shield,
  WifiOff,
} from 'lucide-react';
import type {
  AlertItem,
  Device,
  DeviceStatus,
  DeviceType,
  TelemetryPoint,
  UserSession,
} from './types/network';
import { generateSimulatedDevices, tickDevices } from './utils/simulator';
import { filterDevices } from './utils/filtering';
import { maskIpForRole } from './utils/security';
import { LoginModal } from './components/LoginModal';
import { TelemetryChart } from './components/TelemetryChart';
import { DeviceDrawer } from './components/DeviceDrawer';

export function App() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [devices, setDevices] = useState<Device[]>(() => generateSimulatedDevices(1000));
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>([]);

  // UX state simulation controls
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Filters
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<DeviceStatus | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<DeviceType | 'all'>('all');
  const [regionFilter, setRegionFilter] = useState<Device['region'] | 'all'>('all');

  // Selection & drawer
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);

  // Live telemetry polling every 3 seconds
  useEffect(() => {
    if (!session || hasError || isLoading) return;

    const interval = setInterval(() => {
      setDevices((prev) => {
        const { nextDevices, newAlerts, telemetryPoint } = tickDevices(prev);
        if (newAlerts.length > 0) {
          setAlerts((old) => [...newAlerts, ...old].slice(0, 25));
        }
        setTelemetry((old) => [...old.slice(-19), telemetryPoint]);
        return nextDevices;
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [session, hasError, isLoading]);

  const filteredDevices = useMemo(
    () =>
      filterDevices(devices, {
        query,
        status: statusFilter,
        type: typeFilter,
        region: regionFilter,
      }),
    [devices, query, statusFilter, typeFilter, regionFilter]
  );

  const counts = useMemo(() => {
    let healthy = 0;
    let degraded = 0;
    let critical = 0;
    for (const d of devices) {
      if (d.status === 'healthy') healthy++;
      else if (d.status === 'degraded') degraded++;
      else critical++;
    }
    return { total: devices.length, healthy, degraded, critical };
  }, [devices]);

  const rowVirtualizer = useVirtualizer({
    count: filteredDevices.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 46,
    overscan: 10,
  });

  // Global keyboard shortcuts: '/' to focus search, 'Escape' to close drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setSelectedDeviceId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleTableKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (filteredDevices.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.min(filteredDevices.length - 1, focusedIndex + 1);
      setFocusedIndex(next);
      rowVirtualizer.scrollToIndex(next);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = Math.max(0, focusedIndex - 1);
      setFocusedIndex(prev);
      rowVirtualizer.scrollToIndex(prev);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredDevices[focusedIndex];
      if (target) setSelectedDeviceId(target.id);
    }
  };

  const handleRemediate = (deviceId: string) => {
    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              status: 'healthy',
              cpuPct: 24,
              packetLossPct: 0.1,
              latencyMs: 18,
              recommendedAction: 'Operating within normal thresholds. No action required.',
              lastUpdated: new Date().toLocaleTimeString(),
            }
          : d
      )
    );
  };

  const triggerLoadingDemo = () => {
    setHasError(false);
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 1200);
  };

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('all');
    setTypeFilter('all');
    setRegionFilter('all');
  };

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === selectedDeviceId) ?? null,
    [devices, selectedDeviceId]
  );

  if (!session) {
    return <LoginModal onLogin={setSession} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <Server size={22} className="accent-icon" />
          <div>
            <h1>Cisco NetHealth</h1>
            <span className="muted-text">1,000-Device Fleet Telemetry</span>
          </div>
        </div>

        <div className="topbar-actions">
          <button type="button" className="btn-ghost" onClick={triggerLoadingDemo}>
            <RefreshCw size={15} />
            Simulate Loading
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setHasError((prev) => !prev)}
          >
            <WifiOff size={15} />
            {hasError ? 'Recover API' : 'Simulate Error'}
          </button>
          <span className={`role-pill role-${session.role}`}>
            <Shield size={14} />
            {session.username} ({session.role})
          </span>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setSession(null)}
            aria-label="Sign out"
          >
            <LogOut size={15} />
          </button>
        </div>
      </header>

      {session.role === 'viewer' && (
        <div className="readonly-banner" role="status">
          Read-Only Viewer Mode: IP/MAC addresses are masked and remediation actions are disabled.
        </div>
      )}

      <main className="main-content">
        {hasError ? (
          <section className="state-panel" role="alert">
            <WifiOff size={36} className="text-critical" />
            <h2>Telemetry Stream Disconnected</h2>
            <p className="muted-text">
              Unable to reach simulated Cisco DNA / Meraki telemetry collector.
            </p>
            <button type="button" className="btn-primary" onClick={() => setHasError(false)}>
              Retry Connection
            </button>
          </section>
        ) : isLoading ? (
          <section className="state-panel" aria-busy="true">
            <div className="spinner" />
            <p className="muted-text">Loading 1,000-device fleet telemetry...</p>
          </section>
        ) : (
          <>
            <section className="kpi-grid" aria-label="Fleet summary">
              <div className="kpi-card">
                <span className="muted-text">Total Devices</span>
                <strong>{counts.total}</strong>
              </div>
              <div className="kpi-card">
                <span className="muted-text">Healthy</span>
                <strong className="text-healthy">{counts.healthy}</strong>
              </div>
              <div className="kpi-card">
                <span className="muted-text">Degraded</span>
                <strong className="text-degraded">{counts.degraded}</strong>
              </div>
              <div className="kpi-card">
                <span className="muted-text">Critical</span>
                <strong className="text-critical">{counts.critical}</strong>
              </div>
            </section>

            <section className="analytics-grid">
              <div className="panel">
                <div className="panel-header">
                  <Activity size={18} className="accent-icon" />
                  <h2>Live Fleet Latency (3s interval)</h2>
                </div>
                <TelemetryChart points={telemetry} />
              </div>

              <div className="panel">
                <div className="panel-header">
                  <AlertTriangle size={18} className="text-degraded" />
                  <h2>Live Alert Feed</h2>
                </div>
                {alerts.length === 0 ? (
                  <div className="empty-alerts">
                    <CheckCircle2 size={18} className="text-healthy" />
                    <span>No new threshold breaches yet. Monitoring...</span>
                  </div>
                ) : (
                  <ul className="alert-list">
                    {alerts.slice(0, 5).map((alert) => (
                      <li key={alert.id} className={`alert-item alert-${alert.severity}`}>
                        <button
                          type="button"
                          className="alert-link"
                          onClick={() => setSelectedDeviceId(alert.deviceId)}
                        >
                          <strong>{alert.hostname}</strong>
                          <span>{alert.message}</span>
                        </button>
                        <span className="muted-text">{alert.timestamp}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className="panel">
              <div className="filter-bar">
                <div className="search-box">
                  <Search size={16} className="muted-text" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    placeholder="Search hostname, model, or IP (press /)"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Search devices"
                  />
                </div>

                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as DeviceStatus | 'all')}
                >
                  <option value="all">All Statuses</option>
                  <option value="healthy">Healthy</option>
                  <option value="degraded">Degraded</option>
                  <option value="critical">Critical</option>
                </select>

                <select
                  aria-label="Filter by device type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as DeviceType | 'all')}
                >
                  <option value="all">All Types</option>
                  <option value="Switch">Switch</option>
                  <option value="Router">Router</option>
                  <option value="Firewall">Firewall</option>
                  <option value="Access Point">Access Point</option>
                </select>

                <select
                  aria-label="Filter by region"
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value as Device['region'] | 'all')}
                >
                  <option value="all">All Regions</option>
                  <option value="us-east">us-east</option>
                  <option value="us-west">us-west</option>
                  <option value="eu-central">eu-central</option>
                  <option value="ap-south">ap-south</option>
                </select>

                <span className="muted-text result-count">
                  Showing {filteredDevices.length} of {devices.length}
                </span>
              </div>

              {filteredDevices.length === 0 ? (
                <div className="state-panel">
                  <p>No devices match your current filters.</p>
                  <button type="button" className="btn-primary" onClick={clearFilters}>
                    Clear Filters
                  </button>
                </div>
              ) : (
                <div
                  ref={tableContainerRef}
                  className="virtual-table-container"
                  tabIndex={0}
                  onKeyDown={handleTableKeyDown}
                  role="grid"
                  aria-label="Network devices"
                >
                  <div className="table-header-row">
                    <span>Hostname</span>
                    <span>Type / Model</span>
                    <span>IP Address</span>
                    <span>Status</span>
                    <span>CPU</span>
                    <span>Loss</span>
                    <span>Latency</span>
                  </div>
                  <div
                    style={{
                      height: `${rowVirtualizer.getTotalSize()}px`,
                      position: 'relative',
                    }}
                  >
                    {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                      const device = filteredDevices[virtualRow.index];
                      const isFocused = virtualRow.index === focusedIndex;
                      return (
                        <div
                          key={device.id}
                          role="row"
                          tabIndex={-1}
                          className={`table-row ${isFocused ? 'row-focused' : ''}`}
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: `${virtualRow.size}px`,
                            transform: `translateY(${virtualRow.start}px)`,
                          }}
                          onClick={() => {
                            setFocusedIndex(virtualRow.index);
                            setSelectedDeviceId(device.id);
                          }}
                        >
                          <span className="mono">{device.hostname}</span>
                          <span className="muted-text">{device.model}</span>
                          <span className="mono">{maskIpForRole(device.ipAddress, session.role)}</span>
                          <span>
                            <span className={`badge badge-${device.status}`}>{device.status}</span>
                          </span>
                          <span>{device.cpuPct}%</span>
                          <span>{device.packetLossPct}%</span>
                          <span>{device.latencyMs} ms</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <DeviceDrawer
        device={selectedDevice}
        role={session.role}
        onClose={() => setSelectedDeviceId(null)}
        onRemediate={handleRemediate}
      />
    </div>
  );
}

export default App;
