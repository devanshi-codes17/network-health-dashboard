import type { Device, DeviceStatus, DeviceType } from '../types/network';
import { sanitizeInput } from './security';

export interface DeviceFilterOptions {
  query: string;
  status: DeviceStatus | 'all';
  type: DeviceType | 'all';
  region: Device['region'] | 'all';
}

export function filterDevices(devices: Device[], options: DeviceFilterOptions): Device[] {
  const cleanQuery = sanitizeInput(options.query).trim().toLowerCase();

  return devices.filter((device) => {
    if (options.status !== 'all' && device.status !== options.status) return false;
    if (options.type !== 'all' && device.type !== options.type) return false;
    if (options.region !== 'all' && device.region !== options.region) return false;

    if (!cleanQuery) return true;
    return (
      device.hostname.toLowerCase().includes(cleanQuery) ||
      device.model.toLowerCase().includes(cleanQuery) ||
      device.ipAddress.toLowerCase().includes(cleanQuery)
    );
  });
}
