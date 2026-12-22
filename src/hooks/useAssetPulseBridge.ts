export type BridgeMode = "auto" | "live" | "sim";

export interface TelemetryPacket {
  asset_id: string;
  source: "bridge" | "simulated";
  timestamp: string;
  rpm?: number;
  vib_rms?: number;
  vib_kurtosis?: number;
  fft_1x?: number;
  fft_2x?: number;
  temperature?: number;
  current?: number;
  prediction?: string;
  confidence?: number;
}

export interface BridgeState {
  connected: boolean;
  stale: boolean;
  label: string;
  packet: TelemetryPacket | null;
}

const DEFAULT_BASE = "/bridge";
const STALE_MS = 10000;

export function getBridgeBase(): string {
  const envBase = (import.meta as unknown as { env?: Record<string, string> })?.env
    ?.VITE_BRIDGE_BASE;
  return (envBase || DEFAULT_BASE).replace(/\/+$/, "");
}

export async function fetchAssetTelemetry(
  assetId: string,
  timeoutMs = 1500
): Promise<TelemetryPacket | null> {
  const base = getBridgeBase();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(${base}/api/telemetry/, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      ...data,
      asset_id: data.asset_id || assetId,
      source: "bridge",
      timestamp: data.timestamp || new Date().toISOString(),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function buildSimulatedPacket(
  assetId: string,
  baseVib = 1.4,
  baseTemp = 45.0,
  ratedSpeed = 1480,
  ratedCurrentA = 30.0
): TelemetryPacket {
  const t = Date.now() / 1000;
  const wave = Math.sin(t * 0.45);
  return {
    asset_id: assetId,
    source: "simulated",
    timestamp: new Date().toISOString(),
    rpm: Math.round(ratedSpeed * (0.98 + 0.02 * wave)),
    vib_rms: Number((baseVib * (0.95 + 0.12 * Math.cos(t * 0.3))).toFixed(2)),
    vib_kurtosis: Number((3.1 + 0.4 * Math.abs(wave)).toFixed(2)),
    fft_1x: Number((0.12 + 0.04 * Math.abs(wave)).toFixed(3)),
    fft_2x: Number((0.05 + 0.02 * Math.abs(Math.cos(t * 0.2))).toFixed(3)),
    temperature: Number((baseTemp + 2.5 * wave).toFixed(1)),
    current: Number((ratedCurrentA * (0.94 + 0.08 * wave)).toFixed(1)),
    prediction: "Normal",
    confidence: 0.96,
  };
}

export function evaluateBridgeState(
  mode: BridgeMode,
  lastLivePacket: TelemetryPacket | null,
  lastLiveAtMs: number,
  fallbackPacket: TelemetryPacket
): BridgeState {
  const ageMs = lastLiveAtMs ? Date.now() - lastLiveAtMs : Number.POSITIVE_INFINITY;
  const freshLive = lastLivePacket !== null && ageMs <= STALE_MS;

  if (mode === "sim") {
    return {
      connected: false,
      stale: false,
      label: "Simulated · SIL Replay",
      packet: fallbackPacket,
    };
  }

  if (mode === "live") {
    return {
      connected: freshLive,
      stale: !freshLive,
      label: freshLive ? "Bridge Link · Active" : "Bridge Link · Waiting",
      packet: freshLive ? lastLivePacket : fallbackPacket,
    };
  }

  // auto
  if (freshLive) {
    return {
      connected: true,
      stale: false,
      label: "Bridge Link · Active",
      packet: lastLivePacket,
    };
  }

  return {
    connected: false,
    stale: lastLivePacket !== null,
    label: "Auto Fallback · SIL Replay",
    packet: fallbackPacket,
  };
}
