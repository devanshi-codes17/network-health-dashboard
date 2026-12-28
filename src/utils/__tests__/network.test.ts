import { describe, expect, it } from 'vitest';
import { filterDevices } from '../filtering';
import { computeStatus, generateSimulatedDevices, getRecommendedAction } from '../simulator';
import { maskIpForRole, maskMacForRole, sanitizeInput, validateLoginInputs } from '../security';

describe('Device filtering', () => {
  const sampleDevices = generateSimulatedDevices(20);

  it('filters by status and type accurately', () => {
    const switches = filterDevices(sampleDevices, {
      query: '',
      status: 'all',
      type: 'Switch',
      region: 'all',
    });
    expect(switches.length).toBeGreaterThan(0);
    expect(switches.every((d) => d.type === 'Switch')).toBe(true);
  });

  it('filters by sanitized hostname query', () => {
    const target = sampleDevices[0];
    const results = filterDevices(sampleDevices, {
      query: `<${target.hostname}>`,
      status: 'all',
      type: 'all',
      region: 'all',
    });
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe(target.id);
  });
});

describe('Alert thresholds and triage recommendations', () => {
  it('marks device critical when packet loss >= 5% or cpu >= 90%', () => {
    expect(computeStatus(92, 0.2, 20)).toBe('critical');
    expect(computeStatus(40, 5.5, 20)).toBe('critical');
  });

  it('marks device degraded when latency >= 90ms', () => {
    expect(computeStatus(30, 0.1, 110)).toBe('degraded');
  });

  it('returns actionable remediation guidance for critical packet loss', () => {
    const action = getRecommendedAction('Switch', 'critical', 45, 6.2, 30);
    expect(action).toContain('High packet loss');
    expect(action).toContain('uplink port');
  });
});

describe('Secure coding and privacy helpers', () => {
  it('validates login inputs and rejects weak or malformed values', () => {
    expect(validateLoginInputs('ab', 'cisco123').valid).toBe(false);
    expect(validateLoginInputs('admin<script>', 'cisco123').valid).toBe(false);
    expect(validateLoginInputs('netadmin', '123').valid).toBe(false);
    expect(validateLoginInputs('netadmin', 'cisco123').valid).toBe(true);
  });

  it('masks IP and MAC addresses for viewer role', () => {
    expect(maskIpForRole('10.20.30.40', 'viewer')).toBe('10.20.*.*');
    expect(maskIpForRole('10.20.30.40', 'admin')).toBe('10.20.30.40');
    expect(maskMacForRole('00:1A:2B:3C:4D:5E', 'viewer')).toBe('00:1A:2B:**:**:**');
  });

  it('strips unsafe characters from search input', () => {
    expect(sanitizeInput('switch"<script>')).toBe('switchscript');
  });
});
