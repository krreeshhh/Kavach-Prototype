# KAVACH (कवच) v3.0: Self-Defending Cyber-Physical OT Security & Compliance Platform

**Tagline:** Kernel-Speed Inline Prevention. Fail-Open Silicon Continuity. Audit-Ready Indian Compliance.

**Track:** Industry Automation 4.0

**Team:** Bumblebee — Sri Ramakrishna College of Arts and Science (2nd Year B.Sc. ECS), Coimbatore, Tamil Nadu

**Members:** Vishvesh Kumar Choudhary, Sibhi B, Krishna Prasath R, Shariq Khan T

**Live 3D Prototype:** https://kavach-3d-simulation.vercel.app/

---

## 1. Executive Summary & Market Problem

Mid-sized Indian manufacturing plants (₹50–500 Cr annual turnover; 5–50 PLCs across auto-ancillary, pumps/motors, foundries, textiles, and pharma) face a dual operational and regulatory squeeze with no viable floor-level defense:

* **Blind IT Defenses & Fragile Legacy PLCs:** Office firewalls cannot inspect industrial protocols (Modbus TCP/RTU, S7Comm, PROFINET, EtherNet/IP, PROFIBUS DP), while active IT vulnerability scanners crash legacy controllers. Valid-command attacks (following the pattern of Stuxnet and Ukraine grid incidents) execute syntactically legitimate commands that IT tools never flag.
* **Enterprise Price Exclusion:** Western OT visibility platforms cost orders of magnitude beyond Indian SME budgets—public benchmarks list Nozomi Vantage Bundle T5K at $218,880/year (up to 5,000 assets), Nozomi appliance/license quotes from $26,322 to $477,393+, and Dragos CentralStore Cloud at $100,000–$240,000/year (up to 50 SiteStores), with mid-market alternatives commonly quoted at $40,000–$60,000/year.
* **Severe Statutory Exposure:** Under CERT-In Directions No. 20(3)/2022 (IT Act Section 70B(6)), organizations must report listed cyber incidents—including targeted scanning or probing of critical systems—within 6 hours of notice, preserve 180 days of rolling logs, and synchronize clocks to NIC or CSIR-NPL time servers. Under the Jan Vishwas (Amendment of Provisions) Act, 2023 (effective 30 November 2023), non-compliance under Section 70B(7) carries a fine of up to ₹1 crore and up to one year of imprisonment. Additionally, DPDP Rules 2025 Rule 7 takes effect on 13 May 2027, mandating Data Protection Board and individual notification for personal data breaches.

KAVACH v3.0 solves this gap by combining an inline native-XDP network security appliance, a 2-state IEC 61511 fail-open hardware bypass reflex, an isolated RS-485 serial tap, out-of-band protocol deception, non-invasive 24V panel sensing paired with PLC program-block verification, and automated 6-hour CERT-In compliance—delivered at ₹45,000/node CapEx plus ₹90,000/site/year SaaS through regional PLC System Integrators.

---

## 2. Competitive Gap Analysis

| Solution Category | Examples | Core Capabilities | Structural Weaknesses Solved by KAVACH v3.0 |
|---|---|---|---|
| Enterprise Passive OT Suites | Claroty xDome/CTD, Nozomi Guardian/Vantage, Dragos Platform | SPAN/TAP asset discovery, DPI, anomaly alerts | Zero inline write blocking; blind to silent standby PLCs and thin-protocol Modbus firmware; $36.8k–$240k+/yr cost; high alert noise without OT tuning |
| Industrial Inline IPS | TXOne Networks EdgeIPS / EdgeIPS Pro | Sub-500 us inline DPI, Gen3 hardware bypass, zero-reboot updates | No user-defined IPS rules; 256–512/1024 object caps; max 5 IPS PCAPs; no RS-485 serial support; 1G fiber SKU incompatible with 100M switches; no deception twin or physics verification |
| Commodity OT Honeypots | Conpot, CryPLH, HoneyICS | Emulated PLC services and ICS network decoys | Static banners/extra ports exposed by nmap/PLCscan; 97% identification rate and active sabotage/log poisoning by 2026 prompt-aware AI agents (Rouxii/ARTEX); heavy multi-VM overhead (12 GB RAM) without fail-open protection |

---

## 3. KAVACH v3.0 System Architecture (Packet to Silicon)

KAVACH v3.0 strictly separates high-speed deterministic packet forwarding, fail-safe hardware continuity, out-of-band deception, and physical-layer verification so no probabilistic AI workload can ever stall or trip a live production line.

### 3.1 Compute, Networking & Fieldbus Data Plane

* **Industrial Compute Core:** Non-wireless Raspberry Pi Compute Module 4 (CM400x) extended-temperature variant (-40C to +85C) with onboard eMMC storage, running a read-only SquashFS + OverlayFS root filesystem to eliminate microSD corruption and flash wear-out.
* **Native-XDP Dual Gigabit NICs:** Dual Intel i210-AT / i226 (igb / igc) PCIe Gigabit Ethernet controllers with Generic Receive Offload (GRO) and Large Receive Offload (LRO) disabled at boot. Realtek r8169 and USB-Ethernet bridges are permanently excluded because r8169 lacks mainline native XDP (ndo_bpf), exhibits ASPM NETDEV WATCHDOG hangs, and falls back to generic XDP after sk_buff allocation.
* **Deterministic Protocol Segregation:**
  * **Native XDP Fast Path (10–40 Mpps/core):** Drops malformed TCP frames, hping3 port-502 SYN floods (SYNProxy), and Layer-2 ARP spoofing (ETH_P_ARP monitoring) before sk_buff allocation, while enforcing rate-bounded ARP well below PROFINET's 50 req/sec threshold. Pinned USE_GLOBAL_BYPASS eBPF maps allow instant pass-through recovery and zero-reboot policy hot-reloads during 4-hour plant maintenance windows.
  * **PROFINET RT (0x8892):** Handled via Layer-2 XDP cut-through (XDP_REDIRECT) to preserve 1–10 ms cyclic determinism (+-1 ms jitter) without passing through TCP/IP proxies.
  * **PROFINET IRT & EtherCAT:** Ultra-fast motion buses—PROFINET IRT (31.25 us–250 us cycles, <1 us jitter) and EtherCAT (<100 us cycles)—are never bridged inline and are monitored exclusively via passive network TAPs.
  * **TCP/UDP OT Inspection:** Modbus TCP, S7Comm, OPC UA, and EtherNet/IP explicit flows undergo selective inline command validation and rate-limiting tied to PLC scan cycles (defeating MITRE T0806 Brute Force I/O and T0814 DoS).
  * **Brownfield Serial & Encrypted Cells:** An opto-isolated, listen-only RS-485 transceiver passively taps Modbus RTU and PROFIBUS DP (up to 12 Mbps) loops across Siemens, Delta DVP, Mitsubishi FX/MELSEC, and Schneider PLCs. Encrypted TIA Portal v17+ S7CommPlus and OPC UA SignAndEncrypt cells pair metadata cadence telemetry with an authenticated read-only OPC UA tag mirror.

### 3.2 Bare-Metal Fail-Open Safety Reflex (IEC 61511 Compliant)

* **RF-Free Reflex Silicon:** Powered exclusively by a single STM32H753XIH6 microcontroller (₹1,572 retail; hardware AES/HASH cryptographic acceleration and active tamper pins). The ESP32-S3 is permanently purged from the hardware BOM to eliminate integrated 2.4 GHz Wi-Fi/BLE transceivers from OT control cabinets.
* **2-State Fail-Open Hardware Bypass (Inspect / Bypass):** KAVACH v3.0 removes the hazardous 3-state physical Block relay. Four high-frequency DPDT Omron G6K-2F-RF normally-closed bypass relays (0.2 dB max insertion loss at 1 GHz, 20–30 dB min isolation, 100 mOhm max contact resistance, 3 ms max operate/release time, -40C to +70C) automatically bridge Port A directly to Port B on any software crash, watchdog miss, or power outage.
* **IEC 61511 & PHY Alignment:** Power is supplied via dual redundant 24V DC inputs (e.g., Mean Well 24V DIN-rail SMPS). Copper interfaces support 10/100/1000BASE-TX Auto-MDIX with Energy Efficient Ethernet (EEE) disabled and Auto-Negotiation standardized to prevent legacy 100 Mbps incompatibilities and link-flap timeouts. In strict compliance with IEC 61511 (Clauses 5.2.6.2, 11.2.8, and 11.7.3.2), KAVACH never disables alarms or manual emergency shutdowns, enforces hardware-authenticated watchdogs, and logs authorized Management of Change (MOC) bypass states.

### 3.3 Out-of-Band Deception Twin & AI-Agent Counter-Defense

* **Zero-Latency Inline Isolation:** Generative Transformer inference (byt5-small) is removed from the live inline forwarding path to eliminate unpredictable ARM Cortex-A72 queuing jitter against 500 ms Modbus poll/timeout windows.
* **Out-of-Band Deterministic EFSM + Async byt5-small:** Attackers and unauthorized scanners are steered to an isolated VLAN/DMZ decoy backed by XDP flood protection and vendor-matched TCP/IP stack parameters (TTL, window size, MSS, TCP options, and strict port hygiene) to defeat nmap -O and PLCscan fingerprinting. A deterministic Extended Finite State Machine (EFSM) serves realistic sensor physics at low latency, while quantized byt5-small (trained on up to 1,600 passive plant frames) handles novel protocol exchanges asynchronously out-of-band.
* **Defeating 2026 Counter-Deception AI Agents (Rouxii / ARTEX):** Because autonomous AI agents identify naive static honeypots at up to 97% accuracy, strip banner prompt injections via untrusted-data tagging, abort after ~40 fetches, and sabotage exposed decoys, KAVACH v3.0 uses source-planned plant tag maps, authentic Modbus exception codes (0x01/0x02/0x03), one-way sandboxed ring-buffer telemetry (preventing log poisoning), and behavioral detection of agent footprints (HTTP User-Agent vs. TLS JA3/JA4 mismatches, bogus-credential probes, and 40-fetch drop-offs).
* **Automated MITRE ATT&CK for ICS Tagging:** Sessions automatically map to T0806 (Brute Force I/O), T0814 (Denial of Service), T0831 (Manipulation of Control), T0836 (Modify Parameter), and T0858 (Change Operating Mode).

### 3.4 Physics Verification, Offline Tamper Checks & Benchmarking

* **Non-Invasive 24V Current Sensing + Program-Block Hashing:** Instead of voiding PLC warranties by inserting an intrusive shunt resistor inside the PLC's CPU power rail, KAVACH v3.0 uses an external galvanic-isolated 24V panel current sensor (>2.1 kV RMS isolation; isolated shunt amplifier architecture achieving <1%–2% calibrated accuracy without open-loop Hall magnetic offset drift) correlated with periodic read-only PLC program-block checksum verification. This catches direct-USB front-panel Ladder Logic Bombs without opening controller housings or touching PLC firmware.
* **Opt-In Dynamic Watermarking (DW):** Control-theoretic Dynamic Watermarking superimposes a zero-mean Gaussian excitation signal e[t] (variance \sigma_e^2) onto controller commands in a linearized plant model (x[t+1] = Ax[t] + B(u[t] + e[t])) and runs Kalman-filter covariance checks against \sigma_e^2 B B^T to catch Stuxnet-style replay and stealthy model spoofing. Because actuator, valve, and positioner behave as a coupled dynamic system where uncalibrated dithering risks control degradation and mechanical wear, DW is disabled by default and enabled strictly as an opt-in module calibrated by certified control integrators.
* **Honest Benchmark Discipline:** All detection models (evaluated across CIC Modbus 2023, Electra, and HAI 23.05 / SWaT / WADI) enforce chronological and Leave-One-Attack-Out (LOAO) splits, Label-Free L1 thresholds, a 180-second post-attack recovery window, and time-series-aware eTaF1 metrics—explicitly rejecting inflated Point-Adjusted F1 (PA-F1) scoring.

---

## 4. Compliance, Timing & Cloud Architecture

* **CERT-In Directions No. 20(3)/2022 & Jan Vishwas Act 2023:** The Floor Co-Pilot timestamps First Notice (T0) upon engineer validation, auto-populates the official Annexure I incident report for dispatch to incident@cert-in.org.in within the mandatory 6-hour window, and maintains cryptographic 180-day logs—mitigating the ₹1 crore Section 70B(7) penalty.
* **Air-Gapped NavIC / CSIR-NPL Timing Master:** Because indoor steel electrical cabinets block satellite signals, KAVACH v3.0 replaces per-node indoor receivers with an optional rooftop-antenna NavIC/GNSS Stratum-1 OCXO master at the plant IT/OT DMZ (with >=50 m cabling and surge arrestors per CSIR-NPL specifications), traceable to UTC(NPLI) / time.nplindia.org (<50 ms WAN NTPv4 accuracy) and distributing authenticated internal NTP across air-gapped OT subnets.
* **DPDP Rules 2025 (Rule 7) Readiness:** Ahead of the 13 May 2027 enforcement date, edge nodes scrub or cryptographically hash operator usernames, HMI credentials, and workstation identifiers before off-site archival so OT telemetry does not leak personal data.
* **Mandatory Indian Hardware Certifications:** Production units are gated on BIS Compulsory Registration Scheme (CRS) approval (IS 13252 IT safety and standalone SMPS <=48V; ~7–15 working days testing plus 15–30 working days BIS approval) and TEC MTCTE Essential Requirements (ER TEC37682304) covering IEC 61000-4-2 (ESD), 61000-4-3 (Radiated RF), 61000-4-4 (Fast Transients), 61000-4-5 (Surges), 61000-4-6 (Conducted RF), and 61000-4-11/4-29 (Voltage Dips).
* **Cost-Capped AWS ap-south-1 (Mumbai) Pipeline:** Each edge node stores a local ring buffer of the last 5–10 triggered event PCAPs on industrial eMMC (mirroring EdgeIPS's 5-PCAP model) and streams only compressed, PII-redacted alerts and flow summaries (50 MB/site/day, or 405 GB/month across 270 sites) over an S3 VPC Gateway Endpoint—bypassing the $0.056/GB NAT Gateway fee and $0.67/GB CloudWatch Logs ingestion cost. Lifecycle policies hold Days 1–7 in S3 Standard ($0.025/GB -> $2.36/mo) and Days 8–180 in S3 Glacier Instant Retrieval ($0.005/GB -> $11.68/mo), yielding $14.04/month in storage and roughly ₹2.0 lakh/year total cloud spend including a 1-year Reserved Instance m7i.large ($46.21/mo) and Multi-AZ db.m7g.large ($120.72/mo).

---

## 5. Unit Economics, Channel Model & 270-Site Financial Plan

### Hardware BOM Anchors (Indian Retail Baselines, Dec 2026)

* CM4 non-Wi-Fi modules (e.g., 2GB/8GB eMMC at ₹4,631.50; 4GB/16GB Wi-Fi reference ₹7,179), STM32H753XIH6 (₹1,572), Mean Well 24V SMPS (₹3,099), isolated current sensors (₹79–₹372), dual Intel i210-AT NICs, 4x Omron G6K-2F-RF relays, isolated RS-485 transceiver, surge protection, and DIN-rail metal chassis yield a modeled volume COGS of ₹22,000–₹25,000 per Edge Node.

### Commercial Structure & ROI

* **Unbundled Pricing:** Customers purchase KAVACH Edge Nodes upfront at ₹45,000/node CapEx (plus an optional ₹65,000 site-wide rooftop NavIC/CSIR-NPL Stratum-1 DMZ master) and pay ₹90,000/site/year SaaS (covering 2 base nodes; ₹35,000/year per additional node).
* **System Integrator (SI) Channel Leverage:** Regional PLC System Integrators (Coimbatore, Chennai, Pune, NCR) perform physical DIN-rail mounting and RS-485/SPAN wiring during scheduled shutdowns for a direct customer-paid commissioning fee—preventing KAVACH from scaling a costly direct field army where Indian OT security specialists average ₹30.4 LPA (versus ₹4.60 LPA–₹7.83 LPA for general IT cybersecurity engineers in Coimbatore/Chennai).
* **Customer ROI:** A 2-node site pays ₹1.80 lakh in Year 1 and ₹90,000/year recurring (~$963/year at ₹93.44/USD)—under 3% of Western enterprise OT suites while providing a 55x statutory penalty-avoidance ratio against the ₹1 crore CERT-In fine.
* **Risk Transfer:** Operations are backed by dedicated Tech E&O and Cyber-Physical Product Liability insurance plus contractual liability caps, avoiding reliance on standard SME cyber policies that exclude contractual or physical hardware liabilities.

### 270-Site Steady-State Financial Comparison (v2.0 vs. v3.0)

| Metric (270-Site Cohort) | v2.0 All-In Model | v3.0 CapEx + SaaS + SI Model | Basis |
|---|---|---|---|
| Recurring SaaS ARR | ₹2.61 Cr | ₹2.81 Cr | 270 base sites @ ₹90k (₹2.43 Cr) + 108 add-on nodes @ ₹35k (₹0.38 Cr; 2.4 nodes/site avg) |
| Upfront Hardware CapEx Revenue | ₹0 (Bundled) | ₹2.43 Cr (+₹0.88 Cr if 50% buy DMZ master) | 540 base nodes @ ₹45k vs. ~₹1.30 Cr modeled COGS (@ ₹24k/node) -> ~₹1.13 Cr hardware gross profit |
| AWS ap-south-1 Cloud COGS | ₹0.94 Cr – ₹3.04 Cr/yr | ₹0.02 Cr/yr (~₹2.0 lakh/yr) | 50 MB/site/day via S3 VPC Endpoint + Glacier IR + 1-yr RI compute/DB |
| Core OT & SOC Payroll | ₹1.86 Cr+/yr | ₹0.95 Cr/yr | 2 Principal OT Architects @ ₹30.4 LPA + 4 SOC/Firmware Engineers @ ₹8.5 LPA; SIs handle wiring |
| Recurring SaaS Gross Margin | Negative to <15% | ~60%–65% | Post-cloud, core payroll, and modeled RMA/threat-intel reserve |

---

## 6. Enterprise Risk Matrix & Safeguards

| ID | Domain | Failure Mode | Pre-v3.0 Risk | v3.0 Engineered Safeguard | Residual Risk |
|---|---|---|---|---|---|
| R1 | Network / Safety | Physical Block relay or r8169 hang trips live PLC, violating IEC 61511 | Critical / High | Purge Block relay; 2-state fail-open 4x Omron G6K-2F-RF + Intel igb/igc native XDP | Low |
| R2 | Determinism | TPROXY disrupts PROFINET RT (0x8892) or IRT (<1 us jitter) | High / High | L2 XDP cut-through for RT; IRT and EtherCAT restricted to passive TAP only | Low |
| R3 | Hardware Certs | Uncertified unit fails BIS CRS (IS 13252) & TEC MTCTE EMC (IEC 61000-4-x) | Critical / High | PCB frozen Month 2; complete BIS CRS & TEC MTCTE lab approvals pre-launch | Low-Med |
| R4 | Regulatory Sync | Indoor NavIC loses lock; NTP drift triggers ₹1 Cr Jan Vishwas penalty | High / High | Rooftop DMZ NavIC/GNSS OCXO master synced to time.nplindia.org | Low |
| R5 | Privacy (DPDP) | Unredacted HMI/SSH PII in 180-day PCAPs breaches DPDP Rule 7 (13 May 2027) | Medium / High | Edge PII hashing/redaction prior to Mumbai S3 archival | Low |
| R6 | Physics / OEM | CPU shunt voids warranty; uncalibrated DW wears valves | High / Medium | External galvanic-isolated 24V current sensor + block-hash diff; DW opt-in only | Low |
| R7 | Deception / RF | ESP32-S3 RF exposure or byt5-small decoy fingerprinting/DoS | Medium / Medium | Purge ESP32-S3; non-Wi-Fi SoM; out-of-band EFSM decoy behind XDP flood drop | Low |
| R8 | Financial / Liability | Unbounded AWS burn and customer plant-stoppage claims | Critical / High | S3 VPC Endpoint + Glacier IR; Tech E&O + Product Liability policy + liability caps | Medium |

---

## 7. 18-Month Implementation & Certification Roadmap

* **Months 1–3 — Hardware Redesign & Kernel Hardening:** Build custom industrial carrier with non-wireless CM400x (-40C to +85C), dual Intel i210-AT (igb) NICs, STM32H753XIH6, 4x Omron G6K-2F-RF bypass relays, isolated RS-485 tap, Mean Well 24V DIN PSU, and isolated 24V current sensor. Validate native XDP cut-through for PROFINET RT (0x8892) and Modbus TCP. Initiate IEC 62443-4-1 Secure Development Lifecycle (SBOM, CI hashes).
* **Months 4–6 — Statutory Certification Gate:** Clear BIS CRS (IS 13252 / SMPS <=48V) and TEC MTCTE (ER TEC37682304 / IEC 61000-4-x EMC immunity) in accredited Indian labs (~45–60 working days). Bind Tech E&O and Cyber-Physical Product Liability underwriting.
* **Months 7–10 — Controlled Pilots (15 Sites):** Deploy across Coimbatore/Chennai automotive and textile plants with SI partners in passive TAP and bypass-verified shadow mode during 4-hour maintenance windows. Validate rooftop NavIC/CSIR-NPL NTP sync, RS-485 decoding, program-block hash diffs, and 6-hour CERT-In Glacier IR exports.
* **Months 11–14 — Commercial Launch & Channel Enablement (75 Sites):** Activate inline Inspect / Fail-Open mode with zero-reboot updates; certify 10–15 regional Siemens/Delta/Mitsubishi PLC System Integrators; enforce edge PII redaction ahead of 13 May 2027 DPDP Rule 7 enforcement.
* **Months 15–18 — Full-Scale Expansion (270 Sites / ₹2.81 Cr ARR):** Scale SI-led installations across India's major manufacturing corridors with centralized L2/L3 OT threat hunting and regulatory escalation.

---

## 8. Live 3-Minute Demonstration Choreography

To prove zero-downtime operation live on stage with a physical DIN-rail unit wired to a 24V motor/pump test rig and the 3D Defense Center UI ([https://kavach-3d-simulation.vercel.app/](https://kavach-3d-simulation.vercel.app/)):

| Act & Timing | Live Action on Stage | Observed Outcome |
|---|---|---|
| Act 1: Tamper & Flood Defense (0:00–0:55) | Launch an hping3 port-502 flood and simulate an unauthorized ladder-logic edit or sensor replay. | Native XDP drops flood frames at wire speed; 24V isolated current baseline + block-hash check (or calibrated opt-in DW) triggers MITRE T0814 / T0836 without stalling the motor. |
| Act 2: Out-of-Band Deception & Compliance (0:55–1:50) | Send unauthorized Modbus writes from an attacker terminal. | Malicious writes are blocked inline and diverted to the isolated EFSM decoy matching vendor TCP/IP fing |
