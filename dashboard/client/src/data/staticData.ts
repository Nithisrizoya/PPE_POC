import type { SafetyAlert, TrendDataPoint, ViolationDataPoint } from '@/types';

export const trendData: TrendDataPoint[] = [
  { day: 'Mon', workers: 165, helmets: 155, vests: 148 },
  { day: 'Tue', workers: 172, helmets: 160, vests: 153 },
  { day: 'Wed', workers: 158, helmets: 148, vests: 142 },
  { day: 'Thu', workers: 180, helmets: 170, vests: 163 },
  { day: 'Fri', workers: 175, helmets: 165, vests: 158 },
  { day: 'Sat', workers: 122, helmets: 114, vests: 110 },
  { day: 'Sun', workers: 184, helmets: 168, vests: 154 },
];

export const violationData: ViolationDataPoint[] = [
  { name: 'Hard Hat Missing',    value: 38, color: '#ef4444' },
  { name: 'Safety Vest Missing', value: 27, color: '#f97316' },
  { name: 'Helmet Missing',      value: 19, color: '#eab308' },
  { name: 'Unauthorized Entry',  value: 10, color: '#8b5cf6' },
  { name: 'No PPE',              value:  6, color: '#6b7280' },
];

export const safetyAlerts: SafetyAlert[] = [
  { id: '1', time: '09:42 AM', camera: 'Camera-03', location: 'Assembly Line',    violation: 'No Hard Hat',         severity: 'High',   status: 'Resolved' },
  { id: '2', time: '09:18 AM', camera: 'Camera-07', location: 'Warehouse Zone A', violation: 'Missing Safety Vest', severity: 'Medium', status: 'Resolved' },
  { id: '3', time: '08:55 AM', camera: 'Camera-01', location: 'Main Entrance',    violation: 'Unauthorized Entry',  severity: 'High',   status: 'Active'   },
  { id: '4', time: '08:33 AM', camera: 'Camera-12', location: 'Forklift Bay',     violation: 'No Safety Helmet',    severity: 'High',   status: 'Resolved' },
  { id: '5', time: '08:14 AM', camera: 'Camera-05', location: 'Loading Dock',     violation: 'No PPE Detected',     severity: 'High',   status: 'Resolved' },
  { id: '6', time: '07:52 AM', camera: 'Camera-09', location: 'Chemical Zone',    violation: 'Missing Safety Vest', severity: 'Medium', status: 'Pending'  },
  { id: '7', time: '07:28 AM', camera: 'Camera-14', location: 'Maintenance Bay',  violation: 'No Hard Hat',         severity: 'Medium', status: 'Resolved' },
  { id: '8', time: '07:05 AM', camera: 'Camera-02', location: 'Quality Control',  violation: 'Missing Helmet',      severity: 'Low',    status: 'Resolved' },
];
