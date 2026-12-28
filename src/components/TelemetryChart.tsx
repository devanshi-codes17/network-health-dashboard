import type { TelemetryPoint } from '../types/network';

interface TelemetryChartProps {
  points: TelemetryPoint[];
}

export function TelemetryChart({ points }: TelemetryChartProps) {
  if (points.length === 0) {
    return <div className="chart-empty">Waiting for telemetry samples...</div>;
  }

  const maxLatency = Math.max(100, ...points.map((p) => p.avgLatencyMs));
  const width = 520;
  const height = 120;
  const padding = 12;

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padding + (idx / (points.length - 1)) * (width - padding * 2);
    const y = height - padding - (pt.avgLatencyMs / maxLatency) * (height - padding * 2);
    return { x, y, pt };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const latest = points[points.length - 1];

  return (
    <div className="chart-wrapper">
      <div className="chart-meta">
        <span>Avg Fleet Latency: <strong>{latest.avgLatencyMs} ms</strong></span>
        <span>Avg Packet Loss: <strong>{latest.avgPacketLossPct}%</strong></span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="telemetry-svg"
        role="img"
        aria-label="Live average fleet latency chart"
      >
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#334155" />
        <polyline
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={polylinePoints}
        />
        {coords.map((c, idx) => (
          <circle key={idx} cx={c.x} cy={c.y} r="3" fill="#38bdf8">
            <title>{`${c.pt.time}: ${c.pt.avgLatencyMs}ms`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}
