import { mockStore } from "./mock-data";

const getApiBase = (): string => {
  if (typeof window !== "undefined") {
    // When in browser, if NEXT_PUBLIC_API_URL points to a remote server and NOT hardcoded localhost, use it;
    // Otherwise use empty string "" which generates relative paths (e.g. /api/v1/...) that route through
    // whatever host/IP is in window.location (such as http://192.168.1.50/ or http://my-station.local/).
    const envUrl = process.env.NEXT_PUBLIC_API_URL;
    if (envUrl && !envUrl.includes("localhost") && !envUrl.includes("127.0.0.1")) {
      return envUrl;
    }
    return "";
  }
  return process.env.KAVACH_API_URL || "http://api:8000";
};

const API_BASE = getApiBase();

export interface Finding {
  id: string;
  device_id: string;
  finding_type: string;
  title: string;
  plain_language_title: string;
  plain_language_description: string;
  plain_language_fix: string;
  why_it_matters?: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  cvss_score: number;
  confidence: string;
  status: "attention" | "reviewed" | "ignored" | "fixed";
  port?: number;
  protocol?: string;
  technical_details: Record<string, any>;
  cve_id?: string;
  mitre_attack_id?: string;
  mitre_technique_name?: string;
  mitre_url?: string;
  detected_at: string;
  fixed_at?: string;
  acknowledged_at?: string;
}

export interface Device {
  id: string;
  ip_address: string;
  mac_address?: string;
  hostname?: string;
  vendor: string;
  model: string;
  category: string;
  location: string;
  open_ports: number[];
  protocols: string[];
  fingerprint_data: Record<string, any>;
  risk_score: number;
  risk_level: string;
  status: string;
  last_seen: string;
  findings: Finding[];
}

export interface MetricsSummary {
  needs_attention_count: number;
  safeguards_active_count?: number;
  hardware_reflex_armed_count?: number;
  high_risk_count: number;
  protected_count: number;
  coverage_percentage: number;
  secured_this_month?: number;
  monitored_cells_count?: number;
  total_devices_monitored: number;
  last_sweep_mins_ago: number;
  appliance_status: string;
}

export async function getFindings(status?: string): Promise<Finding[]> {
  const url = status && status !== "all" 
    ? `${API_BASE}/api/v1/findings?status=${status}` 
    : `${API_BASE}/api/v1/findings`;
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch findings");
    const data = await res.json();
    return Array.isArray(data) && data.length > 0 ? data : mockStore.getFindings(status);
  } catch {
    return mockStore.getFindings(status);
  }
}

export async function getDevices(): Promise<Device[]> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/devices`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch devices");
    const data = await res.json();
    return Array.isArray(data) && data.length > 0 ? data : mockStore.getDevices();
  } catch {
    return mockStore.getDevices();
  }
}

export interface Appliance {
  id: string;
  name: string;
  ip_address?: string;
  status: string;
  firmware_version: string;
  last_heartbeat: string;
  telemetry: {
    cpu_percent?: number;
    ram_used_mb?: number;
    ram_total_mb?: number;
    cpu_temp_c?: number;
    capture_rate_mbps?: number;
    packets_captured?: number;
    subnet?: string;
    ics_cert_sync?: string;
    model?: string;
    kernel?: string;
    sniff_port?: string;
    [key: string]: any;
  };
}

export async function getAppliances(): Promise<Appliance[]> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/appliances`, { cache: "no-store" });
    if (!res.ok) return mockStore.getAppliances();
    const data = await res.json();
    return Array.isArray(data) && data.length > 0 ? data : mockStore.getAppliances();
  } catch {
    return mockStore.getAppliances();
  }
}

export async function getMetrics(): Promise<MetricsSummary> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/metrics/overview`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch metrics");
    return await res.json();
  } catch {
    return mockStore.getMetrics();
  }
}

export async function acknowledgeFinding(findingId: string): Promise<Finding> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/findings/${findingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "reviewed" })
    });
    if (!res.ok) throw new Error("Failed to acknowledge finding");
    return await res.json();
  } catch {
    return mockStore.acknowledgeFinding(findingId);
  }
}

export async function fixFinding(findingId: string): Promise<Finding> {
  return acknowledgeFinding(findingId);
}

export async function toggleRelay(targetHost: string, state: boolean, port = 502): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/control/relay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target_host: targetHost,
        port: port,
        coil_address: 0,
        state: state,
        unit_id: 1
      })
    });
    if (!res.ok) throw new Error("Backend offline");
    return await res.json();
  } catch {
    return mockStore.toggleRelay(targetHost, state);
  }
}

export type ImmuneState =
  | "NORMAL"
  | "INSPECT"
  | "BYPASS"
  | "LIVE_COMPROMISE"
  | "AUTONOMOUS"
  | "DEAD_MAN"
  | "PASSTHROUGH"
  | "ISOLATE";

export interface LifelineNodeStatus {
  node_id: string;
  hardware?: string;
  is_hardware_connected?: boolean;
  serial_port?: string;
  state: ImmuneState;
  bypass_mode?: "INSPECT" | "BYPASS";
  relay_model?: string;
  moc_bypass_authorized?: boolean;
  ebpf_global_bypass?: boolean;
  sentinel_alive: boolean;
  sentinel_trusted?: boolean;
  relay_coil_state: boolean;
  local_alarm_active?: boolean;
  time_since_last_heartbeat_sec: number;
  distilled_model_version?: string;
  evidence_records_count: number;
  honeypot_redirection_active: boolean;
  is_dead_man_tripped?: boolean;
  is_live_compromise?: boolean;
  is_autonomous?: boolean;
  current_sensor_ma?: number;
  program_block_hash_match?: boolean;
  dw_enabled?: boolean;
  navic_ntp_offset_ms?: number;
  dpdp_pii_scrubbed?: boolean;
  peer_quorum: {
    peer_node: string;
    peer_online: boolean;
    last_attestation_vote: string | null;
    quorum_reached: boolean;
    shared_iocs_count?: number;
    last_ioc_merged?: Record<string, any>;
  };
  error?: string;
}

export interface HoneypotEvent {
  event_id: string;
  timestamp: string;
  node_id: string;
  source_ip: string;
  function_code: number;
  function_name: string;
  details: Record<string, any>;
  deception_target: {
    vendor: string;
    model: string;
    target_ip?: string;
  };
  severity: string;
  attacker_intent: string;
  mitre_attack_id?: string;
  mitre_technique_name?: string;
  mitre_url?: string;
  ai_agent_footprint?: {
    ja3_mismatch?: boolean;
    fetch_dropoff_40?: boolean;
    bogus_cred_probe?: boolean;
    agent_family?: string;
  };
}

export interface EvidenceRecord {
  record_id: string;
  timestamp: string;
  node_id: string;
  event_type: string;
  severity: string;
  state: string;
  sentinel_alive: boolean;
  relay_coil_state: boolean;
  mitre_attack_id?: string;
  mitre_technique_name?: string;
  mitre_url?: string;
  details: Record<string, any>;
  record_hash: string;
}

export interface SentinelNodeStatus {
  device?: string;
  node_id: string;
  appliance_id?: string;
  state: string;
  model_generation?: number;
  packets_sniffed_total?: number;
  xdp_drops_per_sec?: number;
  profinet_rt_jitter_ms?: number;
  rs485_tap_active?: boolean;
  opcua_mirror_active?: boolean;
  heartbeat_interval_sec?: number;
  silicon_bridge_status?: string;
  active_monitored_cells?: number;
  queried_at?: string;
  status?: string;
  error?: string;
}

export interface ImmuneStatusResponse {
  architecture: string;
  nodes: {
    node_1: LifelineNodeStatus;
    node_2: LifelineNodeStatus;
  };
  sentinels?: {
    node_1: SentinelNodeStatus;
    node_2: SentinelNodeStatus;
  };
  honeypot_deception: {
    status: string;
    node_id: string;
    trapped_events_count: number;
    target_profile?: {
      vendor: string;
      model: string;
    };
  };
  isolation_summary: {
    node_1_state?: string;
    node_2_state?: string;
    node_1_isolated: boolean;
    node_2_isolated: boolean;
    node_1_live_compromise?: boolean;
    node_2_live_compromise?: boolean;
    node_1_autonomous?: boolean;
    node_2_autonomous?: boolean;
    active_relay_coil_0: boolean;
    local_alarm_active?: boolean;
    herd_mesh_quorum_active: boolean;
  };
  queried_at: string;
}

export async function getImmuneStatus(): Promise<ImmuneStatusResponse> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/immune/status`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch immune status");
    return await res.json();
  } catch {
    return mockStore.getImmuneStatus();
  }
}

export async function getEvidenceLogs(nodeId = "node-1"): Promise<{ evidence: EvidenceRecord[] }> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/immune/evidence?node_id=${nodeId}`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch evidence logs");
    return await res.json();
  } catch {
    return mockStore.getEvidenceLogs(nodeId);
  }
}

export async function getHoneypotEvents(): Promise<{ events: HoneypotEvent[] }> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/immune/honeypot/events`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch honeypot events");
    return await res.json();
  } catch {
    return mockStore.getHoneypotEvents();
  }
}

export async function reattestLifeline(nodeId = "node-1", operatorToken = "kavach_operator_authorized_reauth_key"): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/immune/reattest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ node_id: nodeId, operator_token: operatorToken })
    });
    if (!res.ok) throw new Error("Re-attestation failed");
    return await res.json();
  } catch {
    return mockStore.reattestLifeline(nodeId);
  }
}

export async function injectCommandTest(nodeId = "node-1", functionCode = 5, address = 0, value = 1, payloadBytes = 10): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/immune/inject-command`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        node_id: nodeId,
        function_code: functionCode,
        address: address,
        value: value,
        payload_bytes: payloadBytes
      })
    });
    if (!res.ok) throw new Error("Injection test failed");
    return await res.json();
  } catch {
    return mockStore.injectCommandTest(nodeId, functionCode, address, value);
  }
}

export async function triggerManualIsolate(nodeId = "node-1", reason = "OPERATOR_MANUAL_ISOLATE"): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/immune/isolate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ node_id: nodeId, reason: reason })
    });
    if (!res.ok) throw new Error("Isolate failed");
    return await res.json();
  } catch {
    return mockStore.triggerManualIsolate(nodeId, reason);
  }
}

// Authentication API
export interface UserProfile {
  id: string;
  username: string;
  name: string;
  role: string;
  plant?: string;
  avatar?: string;
}

export interface LoginResponse {
  token: string;
  token_type: string;
  user: UserProfile;
}

export async function loginApi(username: string, password: string): Promise<LoginResponse> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) throw new Error("Backend offline");
    return await res.json();
  } catch {
    return mockStore.login(username);
  }
}

export async function getMeApi(token: string): Promise<UserProfile> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
    if (!res.ok) throw new Error("Failed to authenticate session");
    return await res.json();
  } catch {
    return mockStore.login("admin").user;
  }
}

export async function logoutApi(): Promise<void> {
  await fetch(`${API_BASE}/api/v1/auth/logout`, {
    method: "POST",
  }).catch(() => {});
}

// Master Specification v2.2.1: Incident Reporting & Sector Actuator Profiles
export interface IncidentTimelineEvent {
  timestamp: string;
  phase: string;
  actor_source: string;
  action_taken: string;
  state_after: string;
  mitre_attack_id?: string;
  mitre_technique_name?: string;
  evidence_hash?: string;
  details: Record<string, any>;
}

export interface IncidentReport {
  report_id: string;
  generated_at: string;
  compliance_framework: string;
  target_sector: string;
  asset_name: string;
  asset_ip: string;
  incident_severity: string;
  reflex_outcome: string;
  mitre_attack_techniques: Array<{
    id: string;
    name: string;
    tactic?: string;
    url?: string;
  }>;
  executive_narrative: string;
  plain_language_timeline: IncidentTimelineEvent[];
  evidence_cryptographic_hashes: string[];
  operator_remediation_actions: string[];
  raw_evidence_count: number;
  cert_in_t0?: string;
  navic_ntp_stamp?: string;
  dpdp_pii_scrubbed?: boolean;
}

export interface SectorProfile {
  id: string;
  sector_name: string;
  asset_name: string;
  controller_model: string;
  actuator_name: string;
  safe_setpoint: string;
  nominal_state: string;
  protocol: string;
  impact_prevented: string;
  icon: string;
}

export async function getIncidentReport(nodeId = "node-1"): Promise<IncidentReport> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/immune/incident-report?node_id=${nodeId}`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to compile incident report");
    return await res.json();
  } catch {
    return mockStore.getIncidentReport(nodeId);
  }
}

export async function getSectorProfile(): Promise<SectorProfile> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/immune/sector-profile`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch sector profile");
    return await res.json();
  } catch {
    return mockStore.getSectorProfile();
  }
}

export async function listSectorProfiles(): Promise<SectorProfile[]> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/immune/sector-profiles/all`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to list sector profiles");
    return await res.json();
  } catch {
    return mockStore.listSectorProfiles();
  }
}

export async function setSectorProfile(sectorId: string): Promise<SectorProfile> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/immune/sector-profile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sector_id: sectorId })
    });
    if (!res.ok) throw new Error("Failed to update sector profile");
    return await res.json();
  } catch {
    return mockStore.setSectorProfile(sectorId);
  }
}

export interface NetworkScanResponse {
  status: string;
  subnet: string;
  appliance_id: string;
  scanned_devices_count: number;
  findings_count: number;
  devices: Device[];
  scanned_at: string;
}

export async function triggerNetworkScan(subnet?: string): Promise<NetworkScanResponse> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/scans/trigger-rpi-scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subnet: subnet || undefined })
    });
    if (!res.ok) throw new Error("CM400x Edge Node network scan failed");
    return await res.json();
  } catch {
    return mockStore.triggerNetworkScan(subnet);
  }
}
