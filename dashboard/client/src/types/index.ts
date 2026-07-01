export type Page = 'dashboard' | 'live-detection' | 'video-detection';

export type AlertSeverity = 'High' | 'Medium' | 'Low';
export type AlertStatus   = 'Resolved' | 'Active' | 'Pending';

export interface SafetyAlert {
  id: string; time: string; camera: string;
  location: string; violation: string;
  severity: AlertSeverity; status: AlertStatus;
}

export interface DetectionLogEntry {
  id: string; time: string;
  detectedObject: string;
  confidence: number;
  result: 'Compliant' | 'Violation';
}

export interface TrendDataPoint {
  day: string; workers: number; helmets: number; vests: number;
}

export interface ViolationDataPoint {
  name: string; value: number; color: string;
}

export interface LiveStats {
  persons: number; hardHats: number; helmets: number; vests: number;
  violations: number; complianceRate: number;
  frameCount: number; inferenceRunning: boolean;
}

export interface LiveAlert {
  id: string; message: string; subtext: string;
}

// Video detection types
export interface ViolationEvent {
  id: string; worker_id: number; zone: string;
  time: string; timestamp: string;
  violations: string[]; snapshot?: string;
}

export interface ProcState {
  running: boolean; filename: string | null;
  outputVideo: string | null; zone: string | null;
  startedAt: string | null; exitCode: number | null;
  error: string | null; total_workers_seen: number;
  mode: 'video' | 'live' | null;
}
