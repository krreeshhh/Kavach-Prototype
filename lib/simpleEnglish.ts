/**
 * Simple English translator for factory workers
 * Converts cybersecurity, network, and hardware jargon into everyday English.
 */
export function simplifyJargon(text?: string | null): string {
  if (!text) return "";
  let s = String(text);

  const curatedExact = [
    "Unauthenticated Modbus Port 502 Exposed — Potential Coil Manipulation",
    "Unencrypted Modbus/S7 Traffic Detected — Commands and Setpoints Sniffable on Segment",
    "No Network Segmentation — PLC Reachable From IT Subnet",
    "Disable public Modbus access or bind to Gateway IP.",
    "Segment this traffic behind an encrypted VPN tunnel or industrial firewall — the device itself can't be patched to add TLS.",
    "Place this device behind a VLAN/firewall boundary separating OT from IT.",
    "Isolate controller behind Kavach Gateway until vendor patch is scheduled during plant maintenance window."
  ];
  if (curatedExact.some((item) => item.toLowerCase() === s.trim().toLowerCase()) || s.includes("Matches Known ICS-CERT Advisory")) {
    return s;
  }

  // 1. Specific complex sentences
  s = s.replace(
    /Unauthenticated write capability on discrete coil memory registers allowing unauthorized relay actuation/gi,
    "Machine switches can be turned ON or OFF without entering a password"
  );
  s = s.replace(
    /default factory password and without password Modbus TCP interface allows modification of machine parameters/gi,
    "Machine wire allows changing settings without authorization"
  );
  s = s.replace(
    /default factory credentials and unauthenticated Modbus TCP interface allows modification of machine parameters/gi,
    "Machine wire allows changing settings without authorization"
  );
  s = s.replace(
    /without password Modbus TCP interface allows modification of machine parameters/gi,
    "Machine wire allows changing settings without entering a password"
  );
  s = s.replace(
    /unauthenticated Modbus TCP interface allows modification of machine parameters/gi,
    "Machine wire allows changing settings without entering a password"
  );
  s = s.replace(
    /Modbus TCP interface allows modification of machine parameters/gi,
    "Anyone on factory network can change machine settings"
  );
  s = s.replace(
    /allows modification of machine parameters/gi,
    "allows changing machine settings"
  );
  s = s.replace(
    /modification of machine parameters/gi,
    "changing machine settings"
  );
  s = s.replace(
    /S7comm protocol allows replay and unauthenticated write commands if not configured with TLS access control/gi,
    "Assembly line controller accepts commands without checking password"
  );
  s = s.replace(
    /Arbitrary remote code execution via buffer overflow/gi,
    "Unauthorized person can take control of machine software"
  );
  s = s.replace(
    /Denial of service vulnerability leading to PLC halt/gi,
    "Software error could stop the machine unexpectedly"
  );

  // 2. Modbus & Coils & Memory
  s = s.replace(/discrete coil memory registers?/gi, "machine output switches");
  s = s.replace(/discrete coil/gi, "machine switch");
  s = s.replace(/holding registers?/gi, "machine settings memory");
  s = s.replace(/input registers?/gi, "machine sensor readings");
  s = s.replace(/unauthorized relay actuation/gi, "switching machine switches without permission");
  s = s.replace(/relay actuation/gi, "switching machine switches");
  s = s.replace(/unauthenticated write capability/gi, "ability to send commands without password");
  s = s.replace(/unauthenticated modbus write/gi, "open machine wire without password");
  s = s.replace(/unauthenticated control commands?/gi, "commands without password");
  s = s.replace(/unauthenticated write commands?/gi, "commands without password");
  s = s.replace(/unauthenticated write access/gi, "open access without password");
  s = s.replace(/unauthenticated write/gi, "commands without password");
  s = s.replace(/unauthenticated/gi, "without password");
  s = s.replace(/unauthorized/gi, "unpermitted");

  // 3. Passwords & Network
  s = s.replace(/default factory credentials/gi, "unauthenticated access");
  s = s.replace(/default credentials/gi, "unauthenticated access");
  s = s.replace(/cleartext credentials/gi, "passwords sent without protection");
  s = s.replace(/cleartext communication/gi, "unprotected wire messages");
  s = s.replace(/cleartext/gi, "unprotected plain text");
  s = s.replace(/unencrypted/gi, "unprotected");
  s = s.replace(/Unprotected Maintenance Laptop/gi, "Unchecked Maintenance Laptop");
  s = s.replace(/unsegmented OT network/gi, "Office network directly connected to machine wire");
  s = s.replace(/remote access port exposed/gi, "External internet port open on machine");
  s = s.replace(/air-gap(ped)?/gi, "safety separation");
  s = s.replace(/vlan\s*40\s*tag(ging)?/gi, "safety network switch");
  s = s.replace(/modbus isolation/gi, "Kavach safety protection");
  s = s.replace(/network isolation firewall/gi, "Kavach safety switch");

  // 4. Vulnerability & Attack Terms
  s = s.replace(/remote code execution/gi, "taking control of machine from another computer");
  s = s.replace(/buffer overflow/gi, "software crash caused by long message");
  s = s.replace(/denial of service/gi, "unexpected machine stoppage");
  s = s.replace(/replay attack/gi, "repeated unauthorized commands");
  s = s.replace(/man-in-the-middle/gi, "unauthorized wire tampering");
  s = s.replace(/packet sniffing/gi, "monitoring wire signals");
  s = s.replace(/promiscuous mode/gi, "safe wire listening");
  s = s.replace(/vulnerabilit(ies|y)/gi, "safety warning$1");
  s = s.replace(/safety warningies/gi, "safety warnings");
  s = s.replace(/remediation advisory/gi, "advice for operator");
  s = s.replace(/remediation/gi, "safety action");
  s = s.replace(/firmware/gi, "machine software");

  return s;
}

export function formatHoneypotIntent(intent?: string | null): string {
  if (!intent) return "Suspicious wire command intercepted";
  const upper = intent.toUpperCase();
  if (upper.includes("UNAUTHORIZED_ACTUATION") || upper.includes("ACTUATION")) {
    return "Attempted to switch machine switch without password";
  }
  if (upper.includes("RECONNAISSANCE") || upper.includes("SCAN")) {
    return "Checked machine wire signals without password";
  }
  if (upper.includes("EXPLOIT") || upper.includes("DIVERTED")) {
    return "Unauthorized command caught & diverted to fake machine";
  }
  return simplifyJargon(intent.replace(/_/g, " "));
}

export function formatModbusFunction(fc?: number | null, fcName?: string | null): string {
  if (fc === 1) return "Read switch ON/OFF status (Port 502)";
  if (fc === 2) return "Read sensor inputs (Port 502)";
  if (fc === 3) return "Read machine settings memory (Port 502)";
  if (fc === 4) return "Read live machine telemetry (Port 502)";
  if (fc === 5) return "Change single machine switch ON/OFF (Port 502)";
  if (fc === 6) return "Change machine setting register (Port 502)";
  if (fc === 15) return "Change multiple switches (Port 502)";
  if (fc === 16) return "Write multiple settings (Port 502)";
  if (fcName) return `${simplifyJargon(fcName.replace(/_/g, " "))} (Port 502)`;
  return "Port 502 Machine Wire Command";
}

export function formatEvidenceEventType(eventType?: string | null): string {
  if (!eventType) return "Machine Safety Check";
  const upper = eventType.toUpperCase();
  if (upper.includes("AUTONOMOUS_FAILOVER") || upper.includes("AUTONOMOUS")) {
    return "CM400x Reconnecting (STM32H753 Fail-Open Guarding)";
  }
  if (upper.includes("DEAD_MAN") || upper.includes("ISOLATE") || upper.includes("BYPASS")) {
    return "2-State Fail-Open Hardware Bypass Active (IEC 61511)";
  }
  if (upper.includes("XDP_DROP")) {
    return "Native XDP Fast-Path Dropped Malformed/Flood Frame";
  }
  if (upper.includes("RS485_TAP")) {
    return "Opto-Isolated RS-485 Serial Tap Telemetry";
  }
  if (upper.includes("BLOCK_HASH_MISMATCH")) {
    return "PLC Program-Block Checksum Mismatch (Ladder Logic Tamper Alert)";
  }
  if (upper.includes("AI_AGENT_FINGERPRINT")) {
    return "Counter-Deception Triggered: Automated AI Agent (Rouxii/ARTEX) Fingerprinted";
  }
  if (upper.includes("DW_COVARIANCE")) {
    return "Dynamic Watermarking Kalman Covariance Anomaly";
  }
  if (upper.includes("HONEYPOT") || upper.includes("DECEPTION") || upper.includes("REDIRECT")) {
    return "Command Diverted to Fake Trap Machine";
  }
  if (upper.includes("PEER") || upper.includes("QUORUM")) {
    return "Backup Safety Link Check";
  }
  if (upper.includes("HEARTBEAT")) {
    return "Main Checker Silent (Safety Guard Armed)";
  }
  if (upper.includes("BOOT") || upper.includes("START")) {
    return "Kavach Safety Shield Started";
  }
  if (upper.includes("REATTEST") || upper.includes("RESET")) {
    return "Supervisor Reset (Normal Running Mode Restored)";
  }
  if (upper.includes("RELAY_ACTUATION_SUCCESS")) {
    return "Safety Switch Position Verified";
  }
  if (upper.includes("RELAY_ACTUATION_FAILED")) {
    return "Safety Switch Warning";
  }
  if (upper.includes("RATE_LIMIT")) {
    return "Too Many Rapid Commands Blocked";
  }
  if (upper.includes("UNAUTHORIZED")) {
    return "Command Without Password Blocked";
  }
  return simplifyJargon(eventType.replace(/_/g, " "));
}

export function formatEvidenceDetails(eventType?: string | null, details?: any): string {
  if (!details) return "Safety check completed normally. Machine is operating safely.";
  if (typeof details === "string") return simplifyJargon(details);

  const reason = details.reason ? String(details.reason).toUpperCase() : "";
  if (reason.includes("SENTINEL_DEAD") || reason.includes("HEARTBEAT")) {
    return "CM400x core went silent. STM32H753XIH6 engaged 4x Omron G6K-2F-RF fail-open bypass so production continues safely.";
  }
  if (reason.includes("SENTINEL_CRASH") || reason.includes("SENTINEL_REBOOT")) {
    return "CM400x Edge Core undergoing restart. Production protected via IEC 61511 2-state fail-open hardware bypass.";
  }
  if (reason.includes("OPERATOR_MANUAL_ISOLATE") || reason.includes("MANUAL_ISOLATE")) {
    return "Operator triggered authorized MOC bypass / out-of-band decoy steering for target cell.";
  }
  if (details.desc) {
    return simplifyJargon(details.desc);
  }
  if (details.error) {
    return simplifyJargon(details.error);
  }
  if (details.peer) {
    return `Checked backup safety communication link with peer unit (${details.peer}).`;
  }
  if (details.coil !== undefined && details.state !== undefined) {
    return `Safety switch coil 0 position set to ${details.state ? "ON (Connected)" : "OFF (Safe Cutoff)"}.`;
  }
  if (details.source && (details.fc || details.action)) {
    return `Received wire signal from ${details.source}. Safely handled by safety guard.`;
  }

  // General clean key-value format without JSON brackets
  const parts = Object.entries(details)
    .filter(([k, v]) => v !== null && v !== undefined && typeof v !== "object")
    .map(([k, v]) => `${simplifyJargon(k.replace(/_/g, " "))}: ${simplifyJargon(String(v))}`);
  
  if (parts.length > 0) {
    return parts.join(" • ");
  }

  return "Machine safety check verified with zero stoppage.";
}

export function formatSafetyState(state?: string | null): string {
  if (!state) return "Checking";
  const upper = state.toUpperCase();
  if (upper === "NORMAL" || upper === "PASSTHROUGH" || upper === "INSPECT") return "Inspect Mode (Wire-Speed)";
  if (upper === "AUTONOMOUS") return "Fail-Open Bypass (STM32 Guarding)";
  if (upper === "LIVE_COMPROMISE") return "Out-of-Band EFSM Decoy Active";
  if (upper === "DEAD_MAN" || upper === "ISOLATE" || upper === "BYPASS") return "2-State Fail-Open Bypass Active";
  return simplifyJargon(state.replace(/_/g, " "));
}

export function formatMitreAttack(techniqueId?: string | null, techniqueName?: string | null): { id: string; label: string; url: string } {
  const id = techniqueId || "T0855";
  const nameMap: Record<string, string> = {
    T0806: "Brute Force I/O",
    T0855: "Unauthorized Command Message",
    T0842: "Network Sniffing",
    T0886: "Remote Services",
    T0866: "Exploitation of Remote Services",
    T0831: "Manipulation of Control",
    T0836: "Modify Parameter",
    T0812: "Default Credentials",
    T0887: "Wireless / Network Sniffing",
    T0814: "Denial of Service",
    T0807: "Command Injection",
    T0843: "Program Download",
    T0858: "Change Operating Mode",
    T0818: "Exploitation for Evasion",
  };
  const label = techniqueName || nameMap[id] || "ICS Attack Technique";
  return {
    id,
    label,
    url: `https://attack.mitre.org/techniques/${id}/`
  };
}



