import type {
  Device,
  Finding,
  MetricsSummary,
  Appliance,
  ImmuneStatusResponse,
  EvidenceRecord,
  HoneypotEvent,
  IncidentReport,
  SectorProfile,
  LoginResponse,
  NetworkScanResponse,
} from "./api";

const nowIso = (offsetMs = 0) => new Date(Date.now() + offsetMs).toISOString();

const SECTOR_PROFILES: SectorProfile[] = [
  {
    id: "auto-cnc",
    sector_name: "Industry 4.0 · Automotive CNC & Tooling",
    asset_name: "Haas VF-2 Spindle & Coolant Cell",
    controller_model: "Haas NGC / Siemens S7-1500",
    actuator_name: "Spindle Drive Contactor & Coolant Valve",
    safe_setpoint: "Max 8,500 RPM • 4.2 bar Coolant",
    nominal_state: "INSPECT (XDP_NATIVE • 0.38 ms Jitter)",
    protocol: "Modbus TCP (502) + PROFINET RT (0x8892)",
    impact_prevented: "Unauthorized spindle overspeed & tool-crash prevented without halting CNC cycle.",
    icon: "Cpu",
  },
  {
    id: "water-pump",
    sector_name: "Industry 4.0 · Municipal Pump & Valve Rig",
    asset_name: "24V Centrifugal Pump & VFD Array",
    controller_model: "Mitsubishi FX5U + Delta DVP",
    actuator_name: "24V Motor Relay & Discharge Valve",
    safe_setpoint: "Flow 120 L/min • Pressure 3.1 bar",
    nominal_state: "INSPECT (RS-485 Passive Tap + 24V Sensor)",
    protocol: "Modbus RTU (RS-485) + Modbus TCP",
    impact_prevented: "Water-hammer pressure surge & dry-run coil trip blocked via 2-state fail-open reflex.",
    icon: "Zap",
  },
  {
    id: "pharma-batch",
    sector_name: "Industry 4.0 · Pharma Cleanroom Batching",
    asset_name: "Autoclave & Reactor Jacket Loop",
    controller_model: "Siemens S7-1500 (S7CommPlus)",
    actuator_name: "Steam Inlet Proportional Valve",
    safe_setpoint: "121.0 °C ± 0.5 °C • 2.1 bar",
    nominal_state: "INSPECT (OPC UA Read-Only Mirror)",
    protocol: "S7CommPlus + OPC UA SignAndEncrypt",
    impact_prevented: "Stealthy setpoint tampering & batch spoilage mitigated with DPDP Rule 7 PII redaction.",
    icon: "Activity",
  },
  {
    id: "textile-loom",
    sector_name: "Industry 4.0 · Coimbatore Textile Weaving",
    asset_name: "High-Speed Air-Jet Loom Bank",
    controller_model: "Delta DVP-ES2 + Beckhoff EtherCAT",
    actuator_name: "Warp Tension Servo & Main Solenoid",
    safe_setpoint: "Tension 42 N • 950 Picks/min",
    nominal_state: "INSPECT (EtherCAT Passive TAP Only)",
    protocol: "EtherCAT (<100 µs) + RS-485 Modbus RTU",
    impact_prevented: "Zero cyclic motion jitter preserved while blocking lateral IT-subnet Modbus probes.",
    icon: "Radio",
  },
];

let activeSectorId = "auto-cnc";

const mockFindings: Finding[] = [
  {
    id: "find-modbus-502",
    device_id: "dev-haas-vf2",
    finding_type: "UNAUTHENTICATED_MODBUS_WRITE",
    title: "Unauthenticated Modbus Port 502 Exposed — Potential Coil Manipulation",
    plain_language_title: "Unauthenticated Modbus Port 502 Exposed — Potential Coil Manipulation",
    plain_language_description:
      "Haas VF-2 Spindle Controller accepts unauthenticated Modbus TCP FC05/FC06 write commands on Port 502 from any host.",
    plain_language_fix:
      "Enforce Native-XDP allowlist binding Port 502 writes strictly to CM400x Gateway IP and steer rogue writes to the out-of-band EFSM decoy.",
    why_it_matters:
      "Attackers on the shop-floor network can toggle spindle relays or alter RPM setpoints without credentials (MITRE T0855).",
    severity: "CRITICAL",
    cvss_score: 9.1,
    confidence: "HIGH",
    status: "attention",
    port: 502,
    protocol: "Modbus TCP",
    technical_details: { function_codes: [1, 3, 5, 6, 16], unit_id: 1, xdp_rule: "ALLOW_GW_ONLY" },
    mitre_attack_id: "T0855",
    mitre_technique_name: "Unauthorized Command Message",
    mitre_url: "https://attack.mitre.org/techniques/T0855/",
    detected_at: nowIso(-18 * 60 * 1000),
  },
  {
    id: "find-xdp-synflood",
    device_id: "dev-siemens-s7",
    finding_type: "PORT_502_SYN_FLOOD",
    title: "hping3 Port-502 SYN Flood & ARP Probe Mitigated by Native XDP",
    plain_language_title: "Rapid Network Flood Blocked at Wire Speed (Native XDP)",
    plain_language_description:
      "Burst SYN flood and high-rate ARP probing (>50 req/s PROFINET threshold) detected from 10.10.20.45 and dropped before sk_buff allocation.",
    plain_language_fix:
      "Keep XDP SYNProxy and rate-bounded ARP filter active on Intel i210-AT interfaces to protect PROFINET RT determinism.",
    why_it_matters:
      "Legacy PLC TCP stacks crash under SYN floods, halting production lines (MITRE T0814).",
    severity: "HIGH",
    cvss_score: 8.2,
    confidence: "HIGH",
    status: "attention",
    port: 502,
    protocol: "TCP / PROFINET RT",
    technical_details: { xdp_drops: 1420, arp_rate_limit: "<50 req/s", mitre: "T0814" },
    mitre_attack_id: "T0814",
    mitre_technique_name: "Denial of Service",
    mitre_url: "https://attack.mitre.org/techniques/T0814/",
    detected_at: nowIso(-42 * 60 * 1000),
  },
  {
    id: "find-it-ot-segmentation",
    device_id: "dev-hmi-wincc",
    finding_type: "NO_NETWORK_SEGMENTATION",
    title: "No Network Segmentation — PLC Reachable From IT Subnet",
    plain_language_title: "No Network Segmentation — PLC Reachable From IT Subnet",
    plain_language_description:
      "Office/HMI workstation (10.10.20.45) has a direct routable path to OT cell subnet 192.168.4.0/24.",
    plain_language_fix:
      "Place this device behind a VLAN/firewall boundary separating OT from IT and route unauthorized probes to the DMZ EFSM decoy.",
    why_it_matters:
      "Compromised office laptops can pivot directly into shop-floor PLCs.",
    severity: "HIGH",
    cvss_score: 7.8,
    confidence: "HIGH",
    status: "attention",
    port: 102,
    protocol: "S7Comm / TCP",
    technical_details: { source_subnet: "10.10.20.0/24", target_subnet: "192.168.4.0/24" },
    mitre_attack_id: "T0886",
    mitre_technique_name: "Remote Services",
    mitre_url: "https://attack.mitre.org/techniques/T0886/",
    detected_at: nowIso(-95 * 60 * 1000),
  },
  {
    id: "find-block-hash-drift",
    device_id: "dev-mitsubishi-fx5u",
    finding_type: "PROGRAM_BLOCK_HASH_CHECK",
    title: "Periodic PLC Program-Block Checksum Verification Baseline",
    plain_language_title: "24V Panel Current & PLC Program-Block Baseline Verified",
    plain_language_description:
      "External >2.1 kV RMS galvanic-isolated 24V current sensor correlated with read-only PLC program-block hash (no USB ladder logic bomb).",
    plain_language_fix:
      "Continue periodic read-only block-hash verification during shift handovers.",
    severity: "LOW",
    cvss_score: 3.1,
    confidence: "HIGH",
    status: "reviewed",
    port: 5007,
    protocol: "MELSEC / 24V Tap",
    technical_details: { current_ma: 418, block_hash: "sha256:9f82c1...e41a", warranty_safe: true },
    mitre_attack_id: "T0843",
    mitre_technique_name: "Program Download",
    mitre_url: "https://attack.mitre.org/techniques/T0843/",
    detected_at: nowIso(-3 * 3600 * 1000),
    acknowledged_at: nowIso(-2 * 3600 * 1000),
  },
  {
    id: "find-rs485-tap",
    device_id: "dev-delta-dvp",
    finding_type: "RS485_CLEARTEXT_RTU",
    title: "Unencrypted Modbus RTU Serial Traffic Observed on RS-485 Loop",
    plain_language_title: "Brownfield RS-485 Serial Loop Monitored (Listen-Only Tap)",
    plain_language_description:
      "Opto-isolated RS-485 transceiver passively decoding Modbus RTU frames on Delta DVP-ES2 at 115.2 kbps with zero bus loading.",
    plain_language_fix:
      "Maintain listen-only physical tap and alert on unauthorized register writes (FC06/FC16).",
    severity: "MEDIUM",
    cvss_score: 5.4,
    confidence: "HIGH",
    status: "fixed",
    protocol: "Modbus RTU (RS-485)",
    technical_details: { baud_rate: 115200, isolation_kv: 2.5 },
    mitre_attack_id: "T0842",
    mitre_technique_name: "Network Sniffing",
    mitre_url: "https://attack.mitre.org/techniques/T0842/",
    detected_at: nowIso(-6 * 3600 * 1000),
    fixed_at: nowIso(-4 * 3600 * 1000),
  },
];

const mockDevices: Device[] = [
  {
    id: "dev-cm400x-sentinel",
    ip_address: "192.168.4.254",
    mac_address: "DC:A6:32:8F:04:1B",
    hostname: "kavach-cm400x-01",
    vendor: "KAVACH v1.0",
    model: "CM400x Native-XDP Core (Dual i210-AT)",
    category: "Sentinel Security Appliance",
    location: "Main Panel A2 • Coimbatore Plant",
    open_ports: [22, 443, 8082],
    protocols: ["Native XDP (igb)", "PROFINET RT (0x8892)", "RS-485 Tap"],
    fingerprint_data: { os: "SquashFS + OverlayFS", nic: "Intel i210-AT" },
    risk_score: 5,
    risk_level: "LOW",
    status: "monitored",
    last_seen: nowIso(-15 * 1000),
    findings: [],
  },
  {
    id: "dev-dmz-gateway",
    ip_address: "192.168.4.1",
    mac_address: "00:1B:21:BB:41:02",
    hostname: "_gateway",
    vendor: "KAVACH DMZ / NavIC",
    model: "IT/OT DMZ Gateway & NavIC Stratum-1 Master",
    category: "Gateway / Timing Master",
    location: "Rooftop DMZ Rack",
    open_ports: [123, 443],
    protocols: ["NTPv4 (UTC-NPLI)", "VLAN Trunk", "S3 VPC Endpoint"],
    fingerprint_data: { ntp_source: "time.nplindia.org", offset_ms: 14 },
    risk_score: 8,
    risk_level: "LOW",
    status: "safe",
    last_seen: nowIso(-20 * 1000),
    findings: [],
  },
  {
    id: "dev-haas-vf2",
    ip_address: "192.168.4.12",
    mac_address: "00:0C:29:44:12:A8",
    hostname: "haas-vf2-line2",
    vendor: "Haas Automation",
    model: "Haas VF-2 CNC Controller",
    category: "CNC Machining Cell",
    location: "Line 2 • Bay B",
    open_ports: [502, 80],
    protocols: ["Modbus TCP", "HTTP"],
    fingerprint_data: { firmware: "NGC 100.20", modbus_unit: 1 },
    risk_score: 88,
    risk_level: "CRITICAL",
    status: "attention",
    last_seen: nowIso(-8 * 1000),
    findings: [],
  },
  {
    id: "dev-siemens-s7",
    ip_address: "192.168.4.10",
    mac_address: "00:1B:1B:7A:10:01",
    hostname: "siemens-s7-1500",
    vendor: "Siemens",
    model: "SIMATIC S7-1500 CPU 1515-2 PN",
    category: "PLC Controller",
    location: "Line 1 • Main Assembly",
    open_ports: [102, 4840],
    protocols: ["PROFINET RT (0x8892)", "S7CommPlus", "OPC UA"],
    fingerprint_data: { profinet_cycle_ms: 2, opcua_mirror: true },
    risk_score: 72,
    risk_level: "HIGH",
    status: "attention",
    last_seen: nowIso(-12 * 1000),
    findings: [],
  },
  {
    id: "dev-delta-dvp",
    ip_address: "192.168.4.15",
    mac_address: "00:18:23:15:44:90",
    hostname: "delta-dvp-pack",
    vendor: "Delta Electronics",
    model: "DVP-ES2 Packaging PLC",
    category: "Packaging PLC",
    location: "Line 3 • Packaging",
    open_ports: [502],
    protocols: ["Modbus RTU (RS-485)", "Modbus TCP"],
    fingerprint_data: { rs485_baud: 115200 },
    risk_score: 22,
    risk_level: "LOW",
    status: "monitored",
    last_seen: nowIso(-25 * 1000),
    findings: [],
  },
  {
    id: "dev-mitsubishi-fx5u",
    ip_address: "192.168.4.18",
    mac_address: "00:19:99:55:18:C2",
    hostname: "mitsubishi-fx5u-pump",
    vendor: "Mitsubishi Electric",
    model: "MELSEC iQ-F FX5U Pump Rig",
    category: "Utilities & Pump PLC",
    location: "Utility Bay • 24V Rig",
    open_ports: [5007, 502],
    protocols: ["MELSEC", "Modbus TCP", "24V Current Tap"],
    fingerprint_data: { block_hash_verified: true, current_ma: 418 },
    risk_score: 18,
    risk_level: "LOW",
    status: "safe",
    last_seen: nowIso(-10 * 1000),
    findings: [],
  },
  {
    id: "dev-beckhoff-ethercat",
    ip_address: "192.168.4.22",
    mac_address: "00:01:05:22:91:0E",
    hostname: "beckhoff-ek1100",
    vendor: "Beckhoff",
    model: "EK1100 EtherCAT Servo Coupler",
    category: "High-Speed Motion Cell",
    location: "Line 1 • Servo Axis",
    open_ports: [],
    protocols: ["EtherCAT (Passive TAP Only)"],
    fingerprint_data: { cycle_us: 100, bridged_inline: false },
    risk_score: 10,
    risk_level: "LOW",
    status: "safe",
    last_seen: nowIso(-30 * 1000),
    findings: [],
  },
  {
    id: "dev-hmi-wincc",
    ip_address: "10.10.20.45",
    mac_address: "48:2A:E3:91:20:45",
    hostname: "eng-hmi-wincc02",
    vendor: "Dell / Siemens WinCC",
    model: "Engineering & HMI Workstation",
    category: "IT / Engineering Workstation",
    location: "Control Room • IT Subnet",
    open_ports: [135, 445, 3389],
    protocols: ["SMB", "RDP", "S7Comm"],
    fingerprint_data: { vlan: 20, pii_redacted: true },
    risk_score: 76,
    risk_level: "HIGH",
    status: "attention",
    last_seen: nowIso(-5 * 1000),
    findings: [],
  },
];

const mockAppliances: Appliance[] = [
  {
    id: "kavach-cm400x-01",
    name: "KAVACH v1.0 Edge Node 1 (Line 1 & 2)",
    ip_address: "192.168.4.254",
    status: "online",
    firmware_version: "v1.0.4-xdp-squashfs",
    last_heartbeat: nowIso(-2000),
    telemetry: {
      cpu_percent: 18.4,
      ram_used_mb: 612,
      ram_total_mb: 2048,
      cpu_temp_c: 44.2,
      capture_rate_mbps: 148.6,
      packets_captured: 1849201,
      subnet: "192.168.4.0/24",
      ics_cert_sync: "Synced (UTC-NPLI <50ms)",
      model: "CM400x (-40°C to +85°C)",
      kernel: "Linux 6.6-rt (Native XDP igb)",
      sniff_port: "eth0 / eth1 (i210-AT)",
    },
  },
];

let mockHoneypotEvents: HoneypotEvent[] = [
  {
    event_id: "hp-001",
    timestamp: nowIso(-4 * 60 * 1000),
    node_id: "node-1",
    source_ip: "10.10.20.45",
    function_code: 5,
    function_name: "WRITE_SINGLE_COIL",
    details: { coil: 0, value: 1, steered_to: "DMZ_EFSM_DECOY", exception_returned: "0x00" },
    deception_target: { vendor: "Haas Automation", model: "Haas VF-2 EFSM Twin", target_ip: "192.168.4.12" },
    severity: "CRITICAL",
    attacker_intent: "UNAUTHORIZED_ACTUATION_DIVERTED",
    mitre_attack_id: "T0855",
    mitre_technique_name: "Unauthorized Command Message",
    mitre_url: "https://attack.mitre.org/techniques/T0855/",
    ai_agent_footprint: {
      ja3_mismatch: true,
      fetch_dropoff_40: true,
      bogus_cred_probe: false,
      agent_family: "Rouxii / ARTEX Scanner",
    },
  },
  {
    event_id: "hp-002",
    timestamp: nowIso(-11 * 60 * 1000),
    node_id: "node-1",
    source_ip: "192.168.4.99",
    function_code: 6,
    function_name: "WRITE_SINGLE_REGISTER",
    details: { register: 40001, value: 9999, byt5_async_reply: true },
    deception_target: { vendor: "Siemens", model: "S7-1500 Out-of-Band Twin", target_ip: "192.168.4.10" },
    severity: "HIGH",
    attacker_intent: "PARAMETER_TAMPERING_TRAPPED",
    mitre_attack_id: "T0836",
    mitre_technique_name: "Modify Parameter",
    mitre_url: "https://attack.mitre.org/techniques/T0836/",
    ai_agent_footprint: {
      ja3_mismatch: false,
      fetch_dropoff_40: false,
      bogus_cred_probe: true,
      agent_family: "PLCscan Probe",
    },
  },
  {
    event_id: "hp-003",
    timestamp: nowIso(-26 * 60 * 1000),
    node_id: "node-1",
    source_ip: "10.10.20.88",
    function_code: 16,
    function_name: "WRITE_MULTIPLE_REGISTERS",
    details: { register: 40100, count: 12, xdp_synproxy: "ENGAGED" },
    deception_target: { vendor: "Mitsubishi", model: "FX5U EFSM Decoy", target_ip: "192.168.4.18" },
    severity: "HIGH",
    attacker_intent: "BRUTE_FORCE_IO_STEERED",
    mitre_attack_id: "T0806",
    mitre_technique_name: "Brute Force I/O",
    mitre_url: "https://attack.mitre.org/techniques/T0806/",
  },
];

let mockEvidenceLogs: EvidenceRecord[] = [
  {
    record_id: "ev-101",
    timestamp: nowIso(-25 * 60 * 1000),
    node_id: "node-1",
    event_type: "NAVIC_NTP_SYNC",
    severity: "INFO",
    state: "INSPECT",
    sentinel_alive: true,
    relay_coil_state: true,
    mitre_attack_id: "T0842",
    mitre_technique_name: "Network Sniffing",
    details: { desc: "Rooftop NavIC / CSIR-NPL Stratum-1 NTPv4 synced (offset 14 ms)" },
    record_hash: "8f3c9a21b4d701e88c92a4f0",
  },
  {
    record_id: "ev-102",
    timestamp: nowIso(-19 * 60 * 1000),
    node_id: "node-1",
    event_type: "BLOCK_HASH_VERIFIED",
    severity: "INFO",
    state: "INSPECT",
    sentinel_alive: true,
    relay_coil_state: true,
    details: { desc: "24V isolated sensor (418 mA) & PLC program-block SHA-256 verified" },
    record_hash: "4b7d12e99a01c3f55d81e220",
  },
  {
    record_id: "ev-103",
    timestamp: nowIso(-12 * 60 * 1000),
    node_id: "node-1",
    event_type: "XDP_DROP_SYN_FLOOD",
    severity: "HIGH",
    state: "INSPECT",
    sentinel_alive: true,
    relay_coil_state: true,
    mitre_attack_id: "T0814",
    mitre_technique_name: "Denial of Service",
    details: { desc: "Native XDP dropped 1,420 hping3 Port-502 SYN frames before sk_buff" },
    record_hash: "c91e77a304b2f8819e4401aa",
  },
  {
    record_id: "ev-104",
    timestamp: nowIso(-6 * 60 * 1000),
    node_id: "node-1",
    event_type: "RS485_TAP_FRAME",
    severity: "INFO",
    state: "INSPECT",
    sentinel_alive: true,
    relay_coil_state: true,
    details: { desc: "Opto-isolated RS-485 tap decoded Delta DVP Modbus RTU loop (0 bus load)" },
    record_hash: "2a5f90c18d3e44b7109c33ef",
  },
  {
    record_id: "ev-105",
    timestamp: nowIso(-4 * 60 * 1000),
    node_id: "node-1",
    event_type: "AI_AGENT_FINGERPRINT",
    severity: "CRITICAL",
    state: "LIVE_COMPROMISE",
    sentinel_alive: true,
    relay_coil_state: true,
    mitre_attack_id: "T0855",
    mitre_technique_name: "Unauthorized Command Message",
    details: { desc: "Rouxii/ARTEX JA3 mismatch steered to DMZ EFSM + byt5-small decoy; DPDP PII hashed" },
    record_hash: "f08b41d772e9c1130a55bc91",
  },
];

let mockImmuneStatus: ImmuneStatusResponse = {
  architecture: "KAVACH v1.0 (CM400x Native-XDP + STM32H753XIH6 2-State Fail-Open)",
  nodes: {
    node_1: {
      node_id: "node-1",
      hardware: "STM32H753XIH6 (RF-Free)",
      is_hardware_connected: true,
      serial_port: "/dev/ttyACM0",
      state: "INSPECT",
      bypass_mode: "INSPECT",
      relay_model: "4x Omron G6K-2F-RF",
      moc_bypass_authorized: false,
      ebpf_global_bypass: false,
      sentinel_alive: true,
      sentinel_trusted: true,
      relay_coil_state: true,
      local_alarm_active: false,
      time_since_last_heartbeat_sec: 1,
      distilled_model_version: "v1.0-efsm-byt5",
      evidence_records_count: mockEvidenceLogs.length,
      honeypot_redirection_active: true,
      is_dead_man_tripped: false,
      is_live_compromise: false,
      is_autonomous: false,
      current_sensor_ma: 418,
      program_block_hash_match: true,
      dw_enabled: false,
      navic_ntp_offset_ms: 14,
      dpdp_pii_scrubbed: true,
      peer_quorum: {
        peer_node: "node-2",
        peer_online: true,
        last_attestation_vote: "VALID",
        quorum_reached: true,
        shared_iocs_count: 7,
      },
    },
    node_2: {
      node_id: "node-2",
      hardware: "STM32H753XIH6 (RF-Free)",
      is_hardware_connected: true,
      serial_port: "/dev/ttyACM1",
      state: "INSPECT",
      bypass_mode: "INSPECT",
      relay_model: "4x Omron G6K-2F-RF",
      sentinel_alive: true,
      sentinel_trusted: true,
      relay_coil_state: true,
      time_since_last_heartbeat_sec: 2,
      distilled_model_version: "v1.0-efsm-byt5",
      evidence_records_count: 3,
      honeypot_redirection_active: false,
      current_sensor_ma: 392,
      program_block_hash_match: true,
      dw_enabled: false,
      navic_ntp_offset_ms: 14,
      dpdp_pii_scrubbed: true,
      peer_quorum: {
        peer_node: "node-1",
        peer_online: true,
        last_attestation_vote: "VALID",
        quorum_reached: true,
        shared_iocs_count: 7,
      },
    },
  },
  sentinels: {
    node_1: {
      device: "CM400x (-40°C to +85°C)",
      node_id: "node-1",
      appliance_id: "kavach-cm400x-01",
      state: "INSPECT",
      model_generation: 3,
      packets_sniffed_total: 1849201,
      xdp_drops_per_sec: 142,
      profinet_rt_jitter_ms: 0.38,
      rs485_tap_active: true,
      opcua_mirror_active: true,
      heartbeat_interval_sec: 1,
      silicon_bridge_status: "XDP_NATIVE",
      active_monitored_cells: 8,
      queried_at: nowIso(),
      status: "online",
    },
    node_2: {
      device: "CM400x (-40°C to +85°C)",
      node_id: "node-2",
      appliance_id: "kavach-cm400x-02",
      state: "INSPECT",
      model_generation: 3,
      packets_sniffed_total: 924110,
      xdp_drops_per_sec: 18,
      profinet_rt_jitter_ms: 0.41,
      rs485_tap_active: true,
      opcua_mirror_active: true,
      heartbeat_interval_sec: 1,
      silicon_bridge_status: "XDP_NATIVE",
      active_monitored_cells: 4,
      queried_at: nowIso(),
      status: "online",
    },
  },
  honeypot_deception: {
    status: "ACTIVE_DMZ_EFSM",
    node_id: "node-1",
    trapped_events_count: mockHoneypotEvents.length,
    target_profile: { vendor: "Haas Automation", model: "Haas VF-2 EFSM + byt5-small" },
  },
  isolation_summary: {
    node_1_state: "INSPECT",
    node_2_state: "INSPECT",
    node_1_isolated: false,
    node_2_isolated: false,
    node_1_live_compromise: false,
    node_2_live_compromise: false,
    node_1_autonomous: false,
    node_2_autonomous: false,
    active_relay_coil_0: true,
    local_alarm_active: false,
    herd_mesh_quorum_active: true,
  },
  queried_at: nowIso(),
};

let lastSweepMins = 4;

export const mockStore = {
  login(username: string): LoginResponse {
    const clean = username.trim() || "admin";
    return {
      token: `kavach-v1-demo-token-${clean}`,
      token_type: "bearer",
      user: {
        id: "usr-01",
        username: clean,
        name: clean.toLowerCase() === "admin" ? "Arjun Menon (OT Lead)" : `${clean} (Operator)`,
        role: clean.toLowerCase() === "admin" ? "Plant Security Lead" : "Shift Operator",
        plant: "Coimbatore Auto-Ancillary Plant 2",
      },
    };
  },

  getFindings(status?: string): Finding[] {
    if (!status || status === "all") return [...mockFindings];
    return mockFindings.filter((f) => f.status === status);
  },

  acknowledgeFinding(findingId: string): Finding {
    const target = mockFindings.find((f) => f.id === findingId);
    if (target) {
      target.status = "reviewed";
      target.acknowledged_at = nowIso();
      mockEvidenceLogs.push({
        record_id: `ev-${Date.now()}`,
        timestamp: nowIso(),
        node_id: "node-1",
        event_type: "FINDING_ACKNOWLEDGED",
        severity: "INFO",
        state: mockImmuneStatus.nodes.node_1.state,
        sentinel_alive: true,
        relay_coil_state: mockImmuneStatus.nodes.node_1.relay_coil_state,
        mitre_attack_id: target.mitre_attack_id,
        details: { desc: `Operator reviewed & mitigated: ${target.plain_language_title}` },
        record_hash: Math.random().toString(16).slice(2, 18),
      });
      return { ...target };
    }
    return mockFindings[0];
  },

  getDevices(): Device[] {
    return mockDevices.map((d) => ({
      ...d,
      findings: mockFindings.filter((f) => f.device_id === d.id),
    }));
  },

  getAppliances(): Appliance[] {
    return [...mockAppliances];
  },

  getMetrics(): MetricsSummary {
    const attention = mockFindings.filter((f) => f.status === "attention");
    const highRisk = attention.filter((f) => f.severity === "CRITICAL" || f.severity === "HIGH").length;
    const total = mockDevices.length;
    const protectedCount = Math.max(0, total - highRisk);
    return {
      needs_attention_count: attention.length,
      safeguards_active_count: total,
      hardware_reflex_armed_count: 2,
      high_risk_count: highRisk,
      protected_count: protectedCount,
      coverage_percentage: Math.round((protectedCount / total) * 100),
      secured_this_month: mockFindings.filter((f) => f.status !== "attention").length,
      monitored_cells_count: total,
      total_devices_monitored: total,
      last_sweep_mins_ago: lastSweepMins,
      appliance_status: "online",
    };
  },

  getImmuneStatus(): ImmuneStatusResponse {
    return {
      ...mockImmuneStatus,
      honeypot_deception: {
        ...mockImmuneStatus.honeypot_deception,
        trapped_events_count: mockHoneypotEvents.length,
      },
      queried_at: nowIso(),
    };
  },

  getEvidenceLogs(nodeId = "node-1"): { evidence: EvidenceRecord[] } {
    return {
      evidence: mockEvidenceLogs.filter((e) => !nodeId || e.node_id === nodeId || nodeId === "node-1"),
    };
  },

  getHoneypotEvents(): { events: HoneypotEvent[] } {
    return { events: [...mockHoneypotEvents] };
  },

  toggleRelay(targetHost: string, state: boolean) {
    mockImmuneStatus.nodes.node_1.relay_coil_state = state;
    mockImmuneStatus.nodes.node_1.bypass_mode = state ? "INSPECT" : "BYPASS";
    mockImmuneStatus.nodes.node_1.state = state ? "INSPECT" : "BYPASS";
    mockImmuneStatus.isolation_summary.active_relay_coil_0 = state;
    mockImmuneStatus.isolation_summary.node_1_isolated = !state;

    mockEvidenceLogs.push({
      record_id: `ev-${Date.now()}`,
      timestamp: nowIso(),
      node_id: "node-1",
      event_type: "RELAY_ACTUATION_SUCCESS",
      severity: state ? "INFO" : "MEDIUM",
      state: state ? "INSPECT" : "BYPASS",
      sentinel_alive: true,
      relay_coil_state: state,
      details: {
        desc: state
          ? `STM32H753 set 4x Omron G6K-2F-RF to INSPECT on ${targetHost}`
          : `STM32H753 engaged 2-state FAIL-OPEN BYPASS (Port A↔B) on ${targetHost}`,
      },
      record_hash: Math.random().toString(16).slice(2, 18),
    });

    return { status: "ok", target_host: targetHost, state, bypass_mode: mockImmuneStatus.nodes.node_1.bypass_mode };
  },

  triggerManualIsolate(nodeId = "node-1", reason = "OPERATOR_MANUAL_ISOLATE") {
    const node = nodeId === "node-2" ? mockImmuneStatus.nodes.node_2 : mockImmuneStatus.nodes.node_1;
    node.state = "BYPASS";
    node.bypass_mode = "BYPASS";
    node.relay_coil_state = false;
    node.moc_bypass_authorized = true;
    node.honeypot_redirection_active = true;
    mockImmuneStatus.isolation_summary.node_1_isolated = true;

    mockEvidenceLogs.push({
      record_id: `ev-${Date.now()}`,
      timestamp: nowIso(),
      node_id: nodeId,
      event_type: "MOC_FAILOPEN_BYPASS",
      severity: "HIGH",
      state: "BYPASS",
      sentinel_alive: true,
      relay_coil_state: false,
      details: { reason },
      record_hash: Math.random().toString(16).slice(2, 18),
    });
    return { status: "ok", node_id: nodeId, state: "BYPASS" };
  },

  reattestLifeline(nodeId = "node-1") {
    const node = nodeId === "node-2" ? mockImmuneStatus.nodes.node_2 : mockImmuneStatus.nodes.node_1;
    node.state = "INSPECT";
    node.bypass_mode = "INSPECT";
    node.relay_coil_state = true;
    node.is_dead_man_tripped = false;
    node.is_live_compromise = false;
    node.moc_bypass_authorized = false;
    mockImmuneStatus.isolation_summary.node_1_isolated = false;
    mockImmuneStatus.isolation_summary.node_2_isolated = false;

    mockEvidenceLogs.push({
      record_id: `ev-${Date.now()}`,
      timestamp: nowIso(),
      node_id: nodeId,
      event_type: "REATTEST_SUCCESS",
      severity: "INFO",
      state: "INSPECT",
      sentinel_alive: true,
      relay_coil_state: true,
      details: { desc: "Supervisor re-attested STM32H753XIH6 & CM400x to INSPECT mode" },
      record_hash: Math.random().toString(16).slice(2, 18),
    });
    return { status: "ok", node_id: nodeId, state: "INSPECT" };
  },

  injectCommandTest(nodeId = "node-1", functionCode = 5, address = 0, value = 1) {
    const newEv: HoneypotEvent = {
      event_id: `hp-${Date.now()}`,
      timestamp: nowIso(),
      node_id: nodeId,
      source_ip: "10.10.20.45",
      function_code: functionCode,
      function_name: functionCode === 5 ? "WRITE_SINGLE_COIL" : "WRITE_SINGLE_REGISTER",
      details: { address, value, steered_to: "OUT_OF_BAND_EFSM_DECOY" },
      deception_target: { vendor: "Haas Automation", model: "Haas VF-2 EFSM Twin", target_ip: "192.168.4.12" },
      severity: "CRITICAL",
      attacker_intent: "UNAUTHORIZED_ACTUATION_DIVERTED",
      mitre_attack_id: "T0855",
      mitre_technique_name: "Unauthorized Command Message",
      mitre_url: "https://attack.mitre.org/techniques/T0855/",
      ai_agent_footprint: { ja3_mismatch: true, fetch_dropoff_40: false, bogus_cred_probe: true, agent_family: "Simulated Probe" },
    };
    mockHoneypotEvents.push(newEv);
    mockEvidenceLogs.push({
      record_id: `ev-${Date.now()}`,
      timestamp: nowIso(),
      node_id: nodeId,
      event_type: "HONEYPOT_REDIRECT",
      severity: "CRITICAL",
      state: "LIVE_COMPROMISE",
      sentinel_alive: true,
      relay_coil_state: true,
      mitre_attack_id: "T0855",
      details: { desc: `Blocked FC0${functionCode} write to addr ${address}; diverted to DMZ EFSM decoy` },
      record_hash: Math.random().toString(16).slice(2, 18),
    });
    return { status: "diverted", event: newEv };
  },

  triggerNetworkScan(subnet?: string): NetworkScanResponse {
    lastSweepMins = 0;
    const devices = this.getDevices();
    return {
      status: "completed",
      subnet: subnet || "192.168.4.0/24",
      appliance_id: "kavach-cm400x-01",
      scanned_devices_count: devices.length,
      findings_count: mockFindings.length,
      devices,
      scanned_at: nowIso(),
    };
  },

  getSectorProfile(): SectorProfile {
    return SECTOR_PROFILES.find((s) => s.id === activeSectorId) || SECTOR_PROFILES[0];
  },

  listSectorProfiles(): SectorProfile[] {
    return SECTOR_PROFILES;
  },

  setSectorProfile(sectorId: string): SectorProfile {
    const found = SECTOR_PROFILES.find((s) => s.id === sectorId);
    if (found) activeSectorId = found.id;
    return this.getSectorProfile();
  },

  getIncidentReport(nodeId = "node-1"): IncidentReport {
    const sector = this.getSectorProfile();
    const recentEvidence = mockEvidenceLogs.slice(-5);
    return {
      report_id: `KAVACH-CERTIN-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-01`,
      generated_at: nowIso(),
      cert_in_t0: nowIso(-18 * 60 * 1000),
      navic_ntp_stamp: "UTC(NPLI) / time.nplindia.org (Offset: 14 ms)",
      dpdp_pii_scrubbed: true,
      compliance_framework: "CERT-In Directions No. 20(3)/2022 (Annexure I) & DPDP Rule 7",
      target_sector: sector.sector_name,
      asset_name: sector.asset_name,
      asset_ip: "192.168.4.12",
      incident_severity: "HIGH",
      reflex_outcome: "ZERO DOWNTIME • Steered to Out-of-Band EFSM Decoy (4x Omron G6K-2F-RF Ready)",
      mitre_attack_techniques: [
        { id: "T0855", name: "Unauthorized Command Message", tactic: "Impair Process Control", url: "https://attack.mitre.org/techniques/T0855/" },
        { id: "T0814", name: "Denial of Service", tactic: "Inhibit Response Function", url: "https://attack.mitre.org/techniques/T0814/" },
        { id: "T0836", name: "Modify Parameter", tactic: "Impair Process Control", url: "https://attack.mitre.org/techniques/T0836/" },
      ],
      executive_narrative:
        `CM400x Native-XDP Core intercepted unauthorized Modbus TCP Port 502 writes and a SYN flood targeting ${sector.asset_name}. Malicious flows were dropped at wire speed or steered to the isolated DMZ EFSM + byt5-small twin while ${sector.actuator_name} maintained ${sector.safe_setpoint} with zero production stoppage.`,
      plain_language_timeline: recentEvidence.map((ev) => ({
        timestamp: ev.timestamp,
        phase: ev.event_type,
        actor_source: ev.node_id === nodeId ? "CM400x + STM32H753XIH6" : ev.node_id,
        action_taken: ev.details?.desc || "Verified safety boundary and logged SHA-256 evidence.",
        state_after: ev.state,
        mitre_attack_id: ev.mitre_attack_id,
        mitre_technique_name: ev.mitre_technique_name,
        evidence_hash: ev.record_hash,
        details: ev.details,
      })),
      evidence_cryptographic_hashes: recentEvidence.map((e) => e.record_hash),
      operator_remediation_actions: [
        "Dispatch Annexure I report to incident@cert-in.org.in within the 6-hour First Notice (T0) window.",
        "Keep Native-XDP Port 502 allowlist bound to CM400x Gateway IP (192.168.4.254).",
        "Confirm 180-day compressed, DPDP Rule 7 PII-redacted logs are archived in AWS ap-south-1 S3 Glacier IR.",
      ],
      raw_evidence_count: mockEvidenceLogs.length,
    };
  },
};
