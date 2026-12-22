import './style.css';
import Chart from 'chart.js/auto';
import { createMachineDigitalTwin } from './scene3d.js';

// Complete 10-Asset Industrial Equipment Catalog
const ASSET_PROFILES = {
  pump_01: {
    id: 'EQ-PUMP-104',
    name: 'Centrifugal Cooling Pump #01',
    modelType: 'pump',
    type: 'Centrifugal Pump & Booster System',
    focusSummary: 'Tracks power draw, casing vibration, and bearing/fluid temp for cavitation, impeller wear, or seal friction.',
    location: 'Plant A • Substation Bay 03 (Skid P-104)',
    sensorPoints: 'DE-ACCEL-01, NDE-ACCEL-02, STATOR-RTD, CT-CLAMP, PUMP-CASING-ACCEL',
    lastInspection: '2026-11-28 (Tech: R. Kumar)',
    ratedPower: '15.0 kW (20.1 HP)',
    ratedVoltage: '415 V AC (3-Ph)',
    ratedCurrentA: 24.5,
    ratedSpeed: 1480,
    isoCategory: 'ISO 20816-3 Group 2 (15–300 kW, Rigid)',
    isoLimits: [2.3, 4.5, 7.1],
    bearingModel: 'SKF 6310-2Z (DE)',
    bearingGeom: { balls: 8, ballDiaMm: 19.05, pitchDiaMm: 77.5, contactAngleDeg: 0, configured: true },
    baseVib: 1.15,
    baseTemp: 42.5,
    tempLimit: 85.0
  },
  fan_02: {
    id: 'EQ-FAN-208',
    name: 'Industrial Exhaust Blower #02',
    modelType: 'fan',
    type: 'Industrial Fan, Blower & Exhaust Unit',
    focusSummary: 'Monitors airflow/load current, blade imbalance via vibration, and housing heat for belt slip or structural fatigue.',
    location: 'Paint Shop • Exhaust Duct Gallery B',
    sensorPoints: 'DE-ACCEL-01, FAN-HOUSING-ACCEL, STATOR-RTD, CT-CLAMP',
    lastInspection: '2026-12-01 (Tech: A. Nair)',
    ratedPower: '22.0 kW (29.5 HP)',
    ratedVoltage: '415 V AC (3-Ph)',
    ratedCurrentA: 38.0,
    ratedSpeed: 1465,
    isoCategory: 'ISO 20816-3 Group 2 (Fans, Flexible)',
    isoLimits: [2.8, 5.3, 8.5],
    bearingModel: 'SKF 22211-E (Pillow Block)',
    bearingGeom: { balls: 14, ballDiaMm: 14.0, pitchDiaMm: 78.0, contactAngleDeg: 10, configured: true },
    baseVib: 1.65,
    baseTemp: 45.0,
    tempLimit: 85.0
  },
  gearbox_03: {
    id: 'EQ-GBX-301',
    name: 'Helical Speed Reducer #03',
    modelType: 'gearbox',
    type: 'Gearbox & Speed Reducer Unit',
    focusSummary: 'Combines input/output RPM, vibration signatures, and oil/housing temp for gear tooth wear or lubrication breakdown.',
    location: 'Mill Line 1 • Primary Drive Train',
    sensorPoints: 'DE-ACCEL-01, GB-MESH-ACCEL, OIL-SUMP-RTD, OUT-TACHO-02',
    lastInspection: '2026-11-24 (Tech: R. Kumar)',
    ratedPower: '45.0 kW (60.3 HP)',
    ratedVoltage: '415 V AC (3-Ph)',
    ratedCurrentA: 76.0,
    ratedSpeed: 370,
    isoCategory: 'ISO 20816-3 Group 2 (Gear Drive, Rigid)',
    isoLimits: [2.3, 4.5, 7.1],
    bearingModel: 'SKF 32214 Tapered Roller',
    bearingGeom: { balls: 16, ballDiaMm: 16.5, pitchDiaMm: 98.0, contactAngleDeg: 15, configured: true },
    baseVib: 1.85,
    baseTemp: 52.0,
    tempLimit: 90.0
  },
  conveyor_04: {
    id: 'EQ-CNV-405',
    name: 'Main Transfer Belt Conveyor #04',
    modelType: 'conveyor',
    type: 'Conveyor, Roller & Pulley System',
    focusSummary: 'Watches drive current, roller/frame vibration, and bearing heat to spot jammed rollers, belt misalignment, or overload.',
    location: 'Packaging Bay 02 • Line C',
    sensorPoints: 'CT-CLAMP, HEAD-PULLEY-ACCEL, TAIL-ROLLER-RTD',
    lastInspection: '2026-12-04 (Tech: S. Menon)',
    ratedPower: '11.0 kW (14.8 HP)',
    ratedVoltage: '415 V AC (3-Ph)',
    ratedCurrentA: 19.5,
    ratedSpeed: 1450,
    isoCategory: 'ISO 20816-3 Group 4 (<15 kW, Flexible)',
    isoLimits: [1.8, 3.5, 5.6],
    bearingModel: 'SKF UCP-209 Pillow Block',
    bearingGeom: { balls: 9, ballDiaMm: 12.7, pitchDiaMm: 65.0, contactAngleDeg: 0, configured: true },
    baseVib: 1.35,
    baseTemp: 41.0,
    tempLimit: 80.0
  },
  comp_02: {
    id: 'EQ-COMP-202',
    name: 'Auxiliary Air Compressor #02',
    modelType: 'compressor',
    type: 'Rotary Screw Air Compressor + IE4 Motor',
    focusSummary: 'Tracks duty-cycle current draw, discharge/head temperature, and frame vibration to flag valve wear or overheating.',
    location: 'Utility Block B • Compressor House Bay 02',
    sensorPoints: 'DE-ACCEL-01, NDE-ACCEL-02, STATOR-RTD, CT-CLAMP, AIREND-ACCEL, DISCHARGE-RTD',
    lastInspection: '2026-12-02 (Tech: S. Menon)',
    ratedPower: '30.0 kW (40.2 HP)',
    ratedVoltage: '415 V AC (3-Ph)',
    ratedCurrentA: 52.0,
    ratedSpeed: 2950,
    isoCategory: 'ISO 20816-3 Group 2 (Rotary Compressor)',
    isoLimits: [2.3, 4.5, 7.1],
    bearingModel: 'SKF 6312-C3 (Motor DE)',
    bearingGeom: { balls: 8, ballDiaMm: 22.23, pitchDiaMm: 95.0, contactAngleDeg: 0, configured: true },
    baseVib: 1.58,
    baseTemp: 47.0,
    tempLimit: 95.0
  },
  cnc_06: {
    id: 'EQ-CNC-601',
    name: '5-Axis CNC Machining Spindle #06',
    modelType: 'cnc',
    type: 'CNC Spindle & Machine Tool Head',
    focusSummary: 'Monitors spindle load current, high-frequency vibration, and thermal drift to catch tool wear, chatter, or bearing preload.',
    location: 'Precision Tool Room • Cell 06',
    sensorPoints: 'SPINDLE-ACCEL-01, FRONT-BRG-RTD, SPINDLE-CT',
    lastInspection: '2026-12-08 (Tech: V. Prasad)',
    ratedPower: '18.5 kW (24.8 HP)',
    ratedVoltage: '400 V AC (VFD)',
    ratedCurrentA: 34.0,
    ratedSpeed: 8000,
    isoCategory: 'ISO 10816-3 Precision Spindle Class',
    isoLimits: [1.1, 2.3, 4.5],
    bearingModel: 'SKF 7014-CD/P4A Angular Contact',
    bearingGeom: { balls: 18, ballDiaMm: 11.11, pitchDiaMm: 90.0, contactAngleDeg: 15, configured: true },
    baseVib: 0.65,
    baseTemp: 38.5,
    tempLimit: 65.0
  },
  chiller_07: {
    id: 'EQ-CHL-701',
    name: 'Process Water Chiller Unit #07',
    modelType: 'chiller',
    type: 'HVAC Chiller, Cooling Tower & Compressor',
    focusSummary: 'Logs electrical draw, fan/compressor vibration, and evaporator temperature trends for fouling or flow issues.',
    location: 'Central HVAC Plant • Chiller Bay 01',
    sensorPoints: 'COMP-ACCEL-01, COMP-CT, CHILLED-WATER-RTD',
    lastInspection: '2026-11-30 (Tech: A. Nair)',
    ratedPower: '55.0 kW (73.8 HP)',
    ratedVoltage: '415 V AC (3-Ph)',
    ratedCurrentA: 92.0,
    ratedSpeed: 2960,
    isoCategory: 'ISO 20816-3 Group 2 (Chiller Skid)',
    isoLimits: [2.3, 4.5, 7.1],
    bearingModel: 'Hermetic Screw Internal',
    bearingGeom: { configured: false },
    baseVib: 1.45,
    baseTemp: 44.0,
    tempLimit: 85.0
  },
  ups_08: {
    id: 'EQ-UPS-801',
    name: 'Critical Data Center UPS & Battery #08',
    modelType: 'ups',
    type: 'Industrial Battery Bank, UPS & DC Pack',
    focusSummary: 'Monitors voltage/current profiles, cell/enclosure temperature, and shock/vibration for SOH & thermal runaway prevention.',
    location: 'Substation Control Room • DC Hall',
    sensorPoints: 'CELL-TEMP-RTD, DC-VOLT-SHUNT, UPS-CT, ENCLOSURE-ACCEL',
    lastInspection: '2026-12-09 (Tech: V. Prasad)',
    ratedPower: '80.0 kVA (64.0 kW)',
    ratedVoltage: '415 V AC / 384 V DC',
    ratedCurrentA: 112.0,
    ratedSpeed: 0,
    isoCategory: 'Static Power Electronics (Shock Only)',
    isoLimits: [0.8, 1.8, 3.0],
    bearingModel: 'N/A — Static Battery & Inverter System',
    bearingGeom: { configured: false },
    baseVib: 0.12,
    baseTemp: 28.5,
    tempLimit: 45.0
  },
  tx_09: {
    id: 'EQ-TRF-901',
    name: '1000 kVA Distribution Transformer #09',
    modelType: 'transformer',
    type: 'Transformer, Switchgear & Control Panel',
    focusSummary: 'Tracks load current/voltage stress, oil/busbar temperature, and 100 Hz core hum vibration to spot loose busbars.',
    location: 'Main Yard • Transformer Bay 01',
    sensorPoints: 'TOP-OIL-RTD, CORE-HUM-ACCEL, BUSBAR-RTD, PHASE-CT',
    lastInspection: '2026-11-19 (Tech: R. Kumar)',
    ratedPower: '1000 kVA (850 kW)',
    ratedVoltage: '11 kV / 415 V AC',
    ratedCurrentA: 1391.0,
    ratedSpeed: 0,
    isoCategory: 'Transformer Tank Core Hum Assessment',
    isoLimits: [1.5, 3.0, 5.0],
    bearingModel: 'N/A — Static Electromagnetic Asset',
    bearingGeom: { configured: false },
    baseVib: 0.75,
    baseTemp: 54.0,
    tempLimit: 95.0
  },
  mixer_10: {
    id: 'EQ-MIX-102',
    name: 'Chemical Agitator & Vibro-Sifter #10',
    modelType: 'mixer',
    type: 'Vibro-Sifter, Mixer & Agitator Unit',
    focusSummary: 'Uses acceleration profiles, drive current, and temperature to monitor unbalance, material buildup, or shaft strain.',
    location: 'Formulation Block • Mixing Vessel 02',
    sensorPoints: 'TOP-BRG-ACCEL, DRIVE-CT, VESSEL-WALL-ACCEL, PROD-RTD',
    lastInspection: '2026-12-05 (Tech: S. Menon)',
    ratedPower: '7.5 kW (10.1 HP)',
    ratedVoltage: '415 V AC (3-Ph)',
    ratedCurrentA: 14.2,
    ratedSpeed: 320,
    isoCategory: 'ISO 20816-3 Group 4 (Agitator Drive)',
    isoLimits: [2.3, 4.5, 7.1],
    bearingModel: 'SKF 22209-E Spherical Roller',
    bearingGeom: { balls: 14, ballDiaMm: 12.0, pitchDiaMm: 65.0, contactAngleDeg: 10, configured: true },
    baseVib: 1.9,
    baseTemp: 43.0,
    tempLimit: 80.0
  }
};

function computeBearingFrequencies(geom, rpm) {
  if (!geom || !geom.configured || !rpm || rpm <= 0) {
    return { valid: false, bpfo: null, bpfi: null, shaftHz: rpm > 0 ? +(rpm / 60).toFixed(2) : 0 };
  }
  const fr = rpm / 60;
  const ratio = (geom.ballDiaMm / geom.pitchDiaMm) * Math.cos((geom.contactAngleDeg * Math.PI) / 180);
  const bpfo = +(0.5 * geom.balls * fr * (1 - ratio)).toFixed(1);
  const bpfi = +(0.5 * geom.balls * fr * (1 + ratio)).toFixed(1);
  return { valid: true, bpfo, bpfi, shaftHz: +fr.toFixed(2) };
}

// Rule-Based Condition Assessment (No Arbitrary 100% Score)
function evaluateEquipmentCondition({ asset, vibMmS, tempC, unbalancePct, kurtosis, bpfoAligned }) {
  const [zoneBStart, zoneCStart, zoneDStart] = asset.isoLimits;

  if (vibMmS >= zoneDStart || tempC >= asset.tempLimit || unbalancePct >= 6.0) {
    let reason = 'Threshold breach detected';
    let action = 'Schedule controlled shutdown and inspect electrical/mechanical subsystems.';
    if (tempC >= asset.tempLimit) {
      reason = `Measured temp (${tempC.toFixed(1)}°C) exceeds thermal alarm limit (${asset.tempLimit}°C)`;
      action = 'Reduce load immediately; check cooling airflow, oil/coolant circulation, or busbar tightness.';
    } else if (unbalancePct >= 6.0) {
      reason = `3-phase current unbalance (${unbalancePct.toFixed(1)}%) exceeds 6.0% threshold`;
      action = 'Inspect supply phases, contactor resistance, and terminal connections.';
    } else {
      reason = `Vibration (${vibMmS.toFixed(2)} mm/s) entered severe Zone D (>= ${zoneDStart} mm/s)`;
      action = 'Stop equipment and inspect rotor balance, coupling alignment, and foundation bolts.';
    }
    return {
      condition: 'Critical',
      color: '#dc2626',
      reason,
      action,
      criteria: `Rule-Based Check: Vib < ${zoneBStart} mm/s, Temp < ${asset.tempLimit}°C, Unbal < 2.0%`
    };
  }

  if (vibMmS >= zoneCStart || tempC >= asset.tempLimit - 12 || bpfoAligned || kurtosis >= 4.5) {
    let reason = `Elevated vibration (${vibMmS.toFixed(2)} mm/s) in Zone C (>= ${zoneCStart} mm/s)`;
    let action = 'Increase monitoring frequency and verify mechanical alignment at next shift.';
    if (bpfoAligned) {
      reason = `Elevated Kurtosis (${kurtosis.toFixed(1)}) with spectral peak aligned to calculated BPFO`;
      action = `Inspect ${asset.bearingModel} lubrication and plan bearing replacement.`;
    }
    return {
      condition: 'Warning',
      color: '#d97706',
      reason,
      action,
      criteria: `Rule-Based Check: Vib < ${zoneBStart} mm/s, Temp < ${asset.tempLimit}°C, Unbal < 2.0%`
    };
  }

  return {
    condition: 'Healthy',
    color: '#059669',
    reason: `All measured parameters within normal limits (Vib < ${zoneBStart} mm/s, Temp < ${asset.tempLimit - 12}°C, Unbal < 2.0%)`,
    action: 'Continue routine portable condition-monitoring route.',
    criteria: `Rule-Based Check: Vib < ${zoneBStart} mm/s, Temp < ${asset.tempLimit}°C, Unbal < 2.0%`
  };
}

document.querySelector('#app').innerHTML = `
  <header class="scada-header">
    <div style="display:flex; align-items:center; gap:10px;">
      <span style="background:var(--accent-cyan); color:#030712; font-weight:800; padding:4px 8px; border-radius:4px; font-size:12px;">APLSE</span>
      <div>
        <div style="font-weight:700; font-size:13px;">ASSETPULSE ENTERPRISE // PORTABLE CONDITION MONITOR</div>
        <div style="font-size:10px; color:var(--text-muted);">Designed with reference to IEC 60034 and ISO 20816-3</div>
      </div>
    </div>
    <div style="display:flex; gap:14px; font-family:var(--font-mono); font-size:10.5px;">
      <span>NODE: <strong style="color:var(--accent-cyan)">AP-PRO-FIELD-09</strong></span>
      <span>BAT: <strong style="color:var(--status-ok)">95%</strong></span>
      <span>DATA SOURCE: <strong style="color:#f59e0b">SIMULATION MODEL (1 Hz)</strong></span>
    </div>
  </header>

  <main class="scada-grid">
    <!-- LEFT PANEL: Equipment Information & Severity -->
    <section class="industrial-panel">
      <div class="panel-header"><span>Equipment Information</span><span>CATALOG</span></div>

      <div>
        <label style="font-size:9.5px; color:var(--text-dim); font-weight:700;">SELECT EQUIPMENT (10 ASSET CLASSES)</label>
        <select id="asset-select" style="margin-top:3px;">
          ${Object.entries(ASSET_PROFILES)
            .map(([k, v]) => `<option value="${k}">${v.id} — ${v.name}</option>`)
            .join('')}
        </select>
      </div>

      <table class="telemetry-table">
        <tr><td>Equipment ID</td><td id="eq-id">-</td></tr>
        <tr><td>Equipment Type</td><td id="eq-type" style="white-space:normal; max-width:175px;">-</td></tr>
        <tr><td>Rated Power</td><td id="eq-power">-</td></tr>
        <tr><td>Rated Voltage</td><td id="eq-volt">-</td></tr>
        <tr><td>Rated Current (FLA)</td><td id="eq-fla">-</td></tr>
        <tr><td>Rated Speed</td><td id="eq-speed">-</td></tr>
        <tr><td>Location</td><td id="eq-loc" style="white-space:normal; max-width:175px;">-</td></tr>
        <tr><td>Sensor Locations</td><td id="eq-sensors" style="white-space:normal; max-width:175px;">-</td></tr>
        <tr><td>Last Inspection Date</td><td id="eq-insp" style="white-space:normal; max-width:175px;">-</td></tr>
      </table>

      <div class="abbr-bar">
        <strong>Sensor Abbreviations:</strong> DE = Drive End | NDE = Non-Drive End | ACCEL = Accelerometer | RTD = Resistance Temp. Detector | CT = Current Transformer
      </div>

      <div class="panel-header"><span>Fault Simulation Selector</span></div>
      <select id="mode-select">
        <option value="normal">Normal Operating Baseline</option>
        <option value="bearing">Simulated Bearing / Mechanical Wear</option>
        <option value="unbalance">Simulated 3-Phase Current Unbalance (&gt;6%)</option>
        <option value="thermal">Simulated Thermal Overload</option>
      </select>

      <div class="panel-header">
        <span>Vibration Severity Zones</span>
        <span id="iso-class-tag" style="font-size:8.5px; color:var(--accent-cyan);">ISO 20816-3</span>
      </div>
      <div id="iso-criteria-text" style="font-family:var(--font-mono); font-size:9px; color:var(--text-muted);">
        ISO 20816-3 Group 2 (15–300 kW, Rigid)
      </div>
      <div class="iso-grid">
        <div id="iso-A" class="iso-zone active" style="background:#059669;">ZONE A<br/><span id="lim-A">&lt;2.3</span></div>
        <div id="iso-B" class="iso-zone" style="background:#2563eb;">ZONE B<br/><span id="lim-B">2.3-4.5</span></div>
        <div id="iso-C" class="iso-zone" style="background:#d97706;">ZONE C<br/><span id="lim-C">4.5-7.1</span></div>
        <div id="iso-D" class="iso-zone" style="background:#dc2626;">ZONE D<br/><span id="lim-D">&gt;7.1</span></div>
      </div>

      <div class="panel-header"><span>Diagnostic Event Log</span></div>
      <div id="current-event-box" class="current-event-box">
        <div><strong>Current Status:</strong> <span id="curr-status-badge" style="color:#10b981;">Healthy (Simulated)</span></div>
        <div style="color:var(--text-muted); font-size:9px; margin-top:2px;" id="curr-status-time">Active since session start • Ack: Auto</div>
      </div>
      <div id="event-log" class="event-log">
        <div>[HISTORY] Initialized digital twin equipment catalog.</div>
      </div>
    </section>

    <!-- CENTER COLUMN: Condition Summary, 3D Digital Twin & Historical Trend -->
    <section class="center-column">
      <div class="health-summary-grid">
        <div class="kpi-card">
          <div class="kpi-label"><span>OVERALL EQUIPMENT CONDITION</span><span>RULE-BASED</span></div>
          <div class="kpi-val" id="kpi-condition" style="color:var(--status-ok);">Healthy</div>
          <div class="kpi-sub" id="kpi-insp-sub">Last Insp: 2026-11-28</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>VIBRATION VELOCITY</span><span>MEASURED</span></div>
          <div class="kpi-val" id="kpi-vib">1.15 mm/s</div>
          <div class="kpi-sub" id="kpi-speed-sub">Speed: 1480 RPM</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>MEASURED LINE CURRENT</span><span>ACTUAL</span></div>
          <div class="kpi-val" id="kpi-curr">24.5 A</div>
          <div class="kpi-sub" id="kpi-fla-sub">Rated FLA: 24.5 A</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>STATOR / HOUSING TEMP</span><span>MEASURED</span></div>
          <div class="kpi-val" id="kpi-temp">42.5 °C</div>
          <div class="kpi-sub" id="kpi-templim-sub">Alarm Limit: 85.0 °C</div>
        </div>
      </div>

      <div id="health-action-strip" class="health-action-strip">
        <div>
          <strong id="warn-status" style="color:var(--status-ok);">Healthy — All measured parameters within normal limits</strong>
          <div id="rec-action" style="color:var(--text-muted); margin-top:2px;">Recommended Action: Continue routine portable condition-monitoring route.</div>
        </div>
        <div id="criteria-detail" style="font-family:var(--font-mono); font-size:9px; color:var(--text-dim); text-align:right; flex-shrink:0; max-width:230px;">
          Rule-Based Threshold Check
        </div>
      </div>

      <div id="viewport-wrapper" class="viewport-box">
        <div class="twin-hud-top">
          <div class="twin-badge">
            3D MACHINE TWIN // <span id="twin-asset-title" style="color:var(--accent-cyan);">EQ-PUMP-104</span> • <span id="twin-status" style="color:#10b981;">HEALTHY</span>
          </div>
          <div class="twin-controls">
            <button id="btn-cutaway" class="mini-btn">HOUSING X-RAY</button>
            <button id="btn-reset-cam" class="mini-btn">RESET VIEW</button>
          </div>
        </div>

        <div id="component-inspector" class="component-inspector">
          <div style="color:var(--accent-cyan); font-weight:700;" id="sel-comp-title">Selected Component</div>
          <div style="color:var(--text-muted); margin-top:2px;" id="sel-comp-role">Click any machine part to inspect role &amp; sensors</div>
          <div style="color:#cbd5e1; margin-top:2px;" id="sel-comp-sensor">Sensor Point: -</div>
        </div>

        <div id="sensor-legend" class="sensor-legend"></div>
      </div>

      <div class="trend-box">
        <div class="trend-toolbar">
          <span style="font-size:10px; font-weight:700; color:var(--text-dim); letter-spacing:0.04em;">HISTORICAL TELEMETRY TREND (SIMULATED)</span>
          <div class="param-toggles">
            <label><input type="checkbox" id="chk-vib" checked /> Vib (mm/s)</label>
            <label><input type="checkbox" id="chk-curr" checked /> Curr (A)</label>
            <label><input type="checkbox" id="chk-temp" checked /> Temp (°C)</label>
            <label><input type="checkbox" id="chk-rpm" /> RPM</label>
          </div>
          <div class="range-pills">
            <button class="range-pill active" data-range="60">1m</button>
            <button class="range-pill" data-range="300">5m</button>
            <button class="range-pill" data-range="1800">30m</button>
          </div>
        </div>
        <div class="chart-wrap">
          <canvas id="trend-chart"></canvas>
        </div>
      </div>
    </section>

    <!-- RIGHT PANEL: Electrical & Spectral Vibration Analysis -->
    <section class="industrial-panel">
      <div class="panel-header"><span>Electrical &amp; Speed Diagnostics</span><span>MEASURED</span></div>
      <table class="telemetry-table">
        <tr><td>Measured Current THD</td><td id="diag-thd">2.4 %</td></tr>
        <tr><td>Phase Current Unbalance</td><td id="diag-unbal">0.8 %</td></tr>
        <tr><td>Measured Shaft Speed</td><td id="diag-rpm">1480 RPM (24.67 Hz)</td></tr>
        <tr><td>Bearing Catalog Status</td><td id="diag-geom">Configured (SKF 6310-2Z)</td></tr>
      </table>

      <div class="panel-header"><span>Vibration &amp; Bearing Frequencies</span><span>KINEMATICS</span></div>
      <table class="telemetry-table">
        <tr><td>Crest Factor</td><td id="diag-crest">2.3</td></tr>
        <tr><td>Kurtosis Index</td><td id="diag-kurt">2.8</td></tr>
        <tr><td>Calculated BPFO</td><td id="diag-bpfo">75.4 Hz (No Dominant Peak)</td></tr>
        <tr><td>Calculated BPFI</td><td id="diag-bpfi">121.9 Hz (No Dominant Peak)</td></tr>
        <tr><td>Dominant Vibration Frequency</td><td id="diag-dom-peak" style="color:#facc15;">25 Hz @ 0.85 mm/s</td></tr>
      </table>

      <div class="panel-header">
        <span>FFT Spectrum (Simulated, mm/s)</span>
        <label style="font-size:9.5px; color:var(--text-muted); display:flex; align-items:center; gap:4px; cursor:pointer;">
          <input type="checkbox" id="chk-baseline" checked /> Show Baseline
        </label>
      </div>
      <div class="chart-wrap" style="min-height:135px;">
        <canvas id="fft-chart"></canvas>
      </div>

      <button id="export-btn" class="export-btn">Export Inspection Report (JSON)</button>
    </section>
  </main>
`;

// Initialize 3D Machine Digital Twin
const twin = createMachineDigitalTwin(document.getElementById('viewport-wrapper'), (comp) => {
  document.getElementById('sel-comp-title').textContent = comp.label;
  document.getElementById('sel-comp-role').textContent = comp.role;
  document.getElementById('sel-comp-sensor').textContent = `Sensor Point: ${comp.sensorPoint}`;
});

let cutawayActive = false;
document.getElementById('btn-cutaway').addEventListener('click', (e) => {
  cutawayActive = !cutawayActive;
  twin.setCutaway(cutawayActive);
  e.target.classList.toggle('active', cutawayActive);
});

document.getElementById('btn-reset-cam').addEventListener('click', () => twin.resetCamera());

// Historical Telemetry Trend Chart
const telemetryHistory = [];
let selectedRangeSec = 60;

const trendChart = new Chart(document.getElementById('trend-chart'), {
  type: 'line',
  data: {
    labels: [],
    datasets: [
      {
        label: 'Vibration (mm/s)',
        data: [],
        borderColor: '#06b6d4',
        backgroundColor: 'rgba(6, 182, 212, 0.12)',
        borderWidth: 1.8,
        pointRadius: 1.5,
        tension: 0.25,
        yAxisID: 'y'
      },
      {
        label: 'Measured Current (A)',
        data: [],
        borderColor: '#3b82f6',
        borderWidth: 1.8,
        pointRadius: 1.5,
        tension: 0.25,
        yAxisID: 'y'
      },
      {
        label: 'Temperature (°C)',
        data: [],
        borderColor: '#f59e0b',
        borderWidth: 1.8,
        pointRadius: 1.5,
        tension: 0.25,
        yAxisID: 'y'
      },
      {
        label: 'Speed (RPM)',
        data: [],
        borderColor: '#10b981',
        borderWidth: 1.6,
        borderDash: [4, 3],
        pointRadius: 1,
        tension: 0.25,
        hidden: true,
        yAxisID: 'yRpm'
      }
    ]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: true,
        labels: { color: '#cbd5e1', font: { size: 9 }, boxWidth: 12 }
      },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const units = ['mm/s', 'A', '°C', 'RPM'];
            return `${ctx.dataset.label}: ${ctx.parsed.y} ${units[ctx.datasetIndex] || ''}`;
          }
        }
      }
    },
    scales: {
      x: {
        grid: { color: '#111827' },
        ticks: { color: '#94a3b8', font: { size: 9 }, maxTicksLimit: 7 }
      },
      y: {
        position: 'left',
        title: { display: true, text: 'mm/s | A | °C', color: '#64748b', font: { size: 8.5 } },
        grid: { color: '#1e293b' },
        ticks: { color: '#94a3b8', font: { size: 9 } }
      },
      yRpm: {
        position: 'right',
        display: false,
        title: { display: true, text: 'RPM', color: '#10b981', font: { size: 8.5 } },
        grid: { drawOnChartArea: false },
        ticks: { color: '#10b981', font: { size: 9 } }
      }
    }
  }
});

function refreshTrendChart() {
  const slice = telemetryHistory.slice(-selectedRangeSec);
  trendChart.data.labels = slice.map((d) => d.time);
  trendChart.data.datasets[0].data = slice.map((d) => d.vib);
  trendChart.data.datasets[1].data = slice.map((d) => d.curr);
  trendChart.data.datasets[2].data = slice.map((d) => d.temp);
  trendChart.data.datasets[3].data = slice.map((d) => d.rpm);

  trendChart.data.datasets[0].hidden = !document.getElementById('chk-vib').checked;
  trendChart.data.datasets[1].hidden = !document.getElementById('chk-curr').checked;
  trendChart.data.datasets[2].hidden = !document.getElementById('chk-temp').checked;
  const showRpm = document.getElementById('chk-rpm').checked;
  trendChart.data.datasets[3].hidden = !showRpm;
  trendChart.options.scales.yRpm.display = showRpm;

  trendChart.update();
}

['chk-vib', 'chk-curr', 'chk-temp', 'chk-rpm'].forEach((id) => {
  document.getElementById(id).addEventListener('change', refreshTrendChart);
});

document.querySelectorAll('.range-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.range-pill').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedRangeSec = Number(btn.dataset.range);
    refreshTrendChart();
  });
});

// FFT Vibration Spectrum (Both Live Bars and Baseline Curve Distinct & Visible)
const fftBinsHz = Array.from({ length: 21 }, (_, i) => i * 25); // 0 to 500 Hz
const baselineSpectrum = [0.12, 0.85, 0.35, 0.18, 0.14, 0.12, 0.1, 0.09, 0.08, 0.08, 0.07, 0.07, 0.06, 0.06, 0.05, 0.05, 0.05, 0.04, 0.04, 0.04, 0.03];

const fftChart = new Chart(document.getElementById('fft-chart'), {
  type: 'bar',
  data: {
    labels: fftBinsHz.map((f) => `${f}`),
    datasets: [
      {
        type: 'line',
        label: 'Normal Baseline (mm/s)',
        data: [...baselineSpectrum],
        borderColor: '#f8fafc',
        backgroundColor: 'transparent',
        borderDash: [4, 3],
        borderWidth: 1.6,
        pointRadius: 0,
        tension: 0.25,
        order: 0
      },
      {
        type: 'bar',
        label: 'Simulated Live Spectrum (mm/s)',
        data: [...baselineSpectrum],
        backgroundColor: baselineSpectrum.map((_, i) => (i === 1 ? '#facc15' : 'rgba(6, 182, 212, 0.78)')),
        borderColor: '#06b6d4',
        borderWidth: 1,
        borderRadius: 2,
        order: 1
      }
    ]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: {
        display: true,
        labels: { color: '#cbd5e1', font: { size: 9 }, boxWidth: 12 }
      }
    },
    scales: {
      x: {
        title: { display: true, text: 'Frequency (Hz)', color: '#94a3b8', font: { size: 9, weight: 'bold' } },
        grid: { display: false },
        ticks: { color: '#94a3b8', font: { size: 8.5 }, maxTicksLimit: 11 }
      },
      y: {
        min: 0,
        max: 4.5,
        title: { display: true, text: 'Amplitude (mm/s)', color: '#94a3b8', font: { size: 9, weight: 'bold' } },
        grid: { color: '#1e293b' },
        ticks: { color: '#94a3b8', font: { size: 8.5 } }
      }
    }
  }
});

document.getElementById('chk-baseline').addEventListener('change', (e) => {
  fftChart.data.datasets[0].hidden = !e.target.checked;
  fftChart.update();
});

function appendHistoryEvent(msg, isAlert = false) {
  const box = document.getElementById('event-log');
  const div = document.createElement('div');
  if (isAlert) div.style.color = '#f87171';
  div.textContent = `[${new Date().toLocaleTimeString()}] ${msg} (Ack: Pending)`;
  box.prepend(div);
}

// Load Selected Asset Profile & Rebuild Matching 3D Assembly
function applyAssetSelection(asset) {
  document.getElementById('eq-id').textContent = asset.id;
  document.getElementById('eq-type').textContent = asset.type;
  document.getElementById('eq-power').textContent = asset.ratedPower;
  document.getElementById('eq-volt').textContent = asset.ratedVoltage;
  document.getElementById('eq-fla').textContent = `${asset.ratedCurrentA.toFixed(1)} A (Rated FLA)`;
  document.getElementById('eq-speed').textContent = asset.ratedSpeed > 0 ? `${asset.ratedSpeed} RPM` : 'N/A (Static Asset)';
  document.getElementById('eq-loc').textContent = asset.location;
  document.getElementById('eq-sensors').textContent = asset.sensorPoints;
  document.getElementById('eq-insp').textContent = asset.lastInspection;

  document.getElementById('kpi-insp-sub').textContent = `Last Insp: ${asset.lastInspection.split(' ')[0]}`;
  document.getElementById('kpi-fla-sub').textContent = `Rated FLA: ${asset.ratedCurrentA.toFixed(1)} A`;
  document.getElementById('kpi-templim-sub').textContent = `Alarm Limit: ${asset.tempLimit.toFixed(1)} °C`;
  document.getElementById('twin-asset-title').textContent = `${asset.id} (${asset.name})`;

  // Update ISO 20816-3 Criteria & Zone Thresholds
  const [zB, zC, zD] = asset.isoLimits;
  document.getElementById('iso-criteria-text').textContent = asset.isoCategory;
  document.getElementById('lim-A').textContent = `<${zB}`;
  document.getElementById('lim-B').textContent = `${zB}-${zC}`;
  document.getElementById('lim-C').textContent = `${zC}-${zD}`;
  document.getElementById('lim-D').textContent = `>${zD}`;

  // Update Bearing Catalog Status
  document.getElementById('diag-geom').textContent = asset.bearingGeom.configured
    ? `Catalog (${asset.bearingModel})`
    : asset.bearingModel;

  // Rebuild 3D Model & Dynamic Sensor Legend
  const legendItems = twin.buildMachineModel(asset.modelType);
  document.getElementById('sensor-legend').innerHTML = legendItems
    .map((item) => `<div><span style="color:${item.color};">●</span> ${item.text}</div>`)
    .join('');

  // Reset telemetry buffer for the newly selected machine
  telemetryHistory.length = 0;
  for (let s = 25; s >= 1; s--) {
    const d = new Date(Date.now() - s * 1000);
    telemetryHistory.push({
      time: d.toTimeString().slice(0, 8),
      vib: +(asset.baseVib + (Math.random() - 0.5) * 0.05).toFixed(2),
      curr: +(asset.ratedCurrentA * 0.96 + (Math.random() - 0.5) * 0.2).toFixed(2),
      temp: +(asset.baseTemp + (Math.random() - 0.5) * 0.2).toFixed(1),
      rpm: asset.ratedSpeed
    });
  }
  refreshTrendChart();
}

const initialAsset = ASSET_PROFILES.pump_01;
applyAssetSelection(initialAsset);

document.getElementById('asset-select').addEventListener('change', (e) => {
  const asset = ASSET_PROFILES[e.target.value];
  applyAssetSelection(asset);
  appendHistoryEvent(`Switched active equipment to ${asset.id} (${asset.type}).`);
});

let lastMode = 'normal';
let latestReport = null;

document.getElementById('export-btn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(latestReport, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Inspection_Report_${latestReport?.equipment?.id || 'ASSET'}.json`;
  a.click();
  appendHistoryEvent('Exported structured inspection report (JSON).');
});

// 1 Hz Simulation & Assessment Loop
let tick = 0;
setInterval(() => {
  tick++;
  const asset = ASSET_PROFILES[document.getElementById('asset-select').value];
  const mode = document.getElementById('mode-select').value;

  if (mode !== lastMode) {
    const modeLabel = document.getElementById('mode-select').selectedOptions[0].text;
    appendHistoryEvent(`Simulated test condition changed: ${modeLabel}`, mode !== 'normal');
    document.getElementById('curr-status-time').textContent = `Updated at ${new Date().toLocaleTimeString()} • Simulated`;
    lastMode = mode;
  }

  let measuredCurr = asset.ratedCurrentA * 0.96 + (Math.random() - 0.5) * 0.25;
  let vib = asset.baseVib + (Math.random() - 0.5) * 0.06;
  let temp = asset.baseTemp + (Math.random() - 0.5) * 0.25;
  let thd = 2.4;
  let unbalance = 0.8;
  let crest = 2.3;
  let kurtosis = 2.8;
  let abnormalParts = {};

  if (mode === 'bearing') {
    vib = asset.isoLimits[1] + 0.55 + Math.sin(tick * 0.6) * 0.25;
    temp = asset.baseTemp + 14.0;
    crest = 5.2;
    kurtosis = 7.4;
    abnormalParts = { bearing_de: 'warning', driven: 'warning' };
  } else if (mode === 'unbalance') {
    measuredCurr = asset.ratedCurrentA * 1.24;
    vib = asset.isoLimits[1] + 0.2;
    temp = asset.baseTemp + 22.0;
    thd = 8.5;
    unbalance = 6.5;
    abnormalParts = { motor: 'warning', shaft: 'warning' };
  } else if (mode === 'thermal') {
    measuredCurr = asset.ratedCurrentA * 1.35;
    vib = asset.isoLimits[2] + 0.45;
    temp = asset.tempLimit + 3.5;
    thd = 9.8;
    unbalance = 3.1;
    crest = 3.8;
    kurtosis = 4.2;
    abnormalParts = { motor: 'critical', driven: 'warning' };
  }

  const rpm = asset.ratedSpeed > 0
    ? Math.round(asset.ratedSpeed - (measuredCurr / asset.ratedCurrentA - 0.96) * 30 + (Math.random() - 0.5) * 2)
    : 0;

  const kinematics = computeBearingFrequencies(asset.bearingGeom, rpm);

  // Build Simulated Live FFT Spectrum
  const liveSpectrum = baselineSpectrum.map((baseVal, idx) => {
    const freqHz = fftBinsHz[idx];
    let amp = baseVal * (asset.baseVib / 1.15) + Math.random() * 0.03;
    if (freqHz === 25 || freqHz === 50) amp = +(asset.baseVib * 0.72 + Math.random() * 0.04).toFixed(2);
    if (freqHz === 100 && asset.modelType === 'transformer') amp = 0.68; // 2x line freq magnetostriction hum
    if (mode === 'bearing' && kinematics.valid && Math.abs(freqHz - kinematics.bpfo) <= 20) {
      amp = 3.35 + Math.sin(tick * 0.5) * 0.18;
    } else if (mode === 'bearing' && !kinematics.valid && freqHz === 150) {
      amp = 2.85;
    }
    if (mode === 'unbalance' && freqHz === 100) amp = 2.95;
    if (mode === 'thermal' && (freqHz === 50 || freqHz === 100)) amp = 3.75;
    return +amp.toFixed(2);
  });

  // Identify Dominant Vibration Frequency
  let maxAmp = -1;
  let domFreqHz = 25;
  let domIndex = 1;
  liveSpectrum.forEach((amp, idx) => {
    if (amp > maxAmp) {
      maxAmp = amp;
      domFreqHz = fftBinsHz[idx];
      domIndex = idx;
    }
  });

  const bpfoAligned =
    kinematics.valid &&
    Math.abs(domFreqHz - kinematics.bpfo) <= 20 &&
    maxAmp > 2.0 &&
    kurtosis > 4.5;

  const assessment = evaluateEquipmentCondition({
    asset,
    vibMmS: vib,
    tempC: temp,
    unbalancePct: unbalance,
    kurtosis,
    bpfoAligned
  });

  // Update Condition Cards & Banner
  document.getElementById('kpi-condition').textContent = assessment.condition;
  document.getElementById('kpi-condition').style.color = assessment.color;
  document.getElementById('warn-status').textContent = `${assessment.condition} — ${assessment.reason}`;
  document.getElementById('warn-status').style.color = assessment.color;
  document.getElementById('rec-action').textContent = `Recommended Action: ${assessment.action}`;
  document.getElementById('criteria-detail').textContent = assessment.criteria;
  document.getElementById('health-action-strip').style.borderLeftColor = assessment.color;

  const currStatusBadge = document.getElementById('curr-status-badge');
  currStatusBadge.textContent = `${assessment.condition} (Simulated)`;
  currStatusBadge.style.color = assessment.color;

  // Update Top Summary Cards
  document.getElementById('kpi-vib').textContent = `${vib.toFixed(2)} mm/s`;
  document.getElementById('kpi-speed-sub').textContent = rpm > 0 ? `Measured Speed: ${rpm} RPM` : 'Static Equipment (0 RPM)';
  document.getElementById('kpi-curr').textContent = `${measuredCurr.toFixed(1)} A`;
  document.getElementById('kpi-temp').textContent = `${temp.toFixed(1)} °C`;

  // Update Right Diagnostics Table
  document.getElementById('diag-thd').textContent = `${thd.toFixed(1)} %`;
  document.getElementById('diag-unbal').textContent = `${unbalance.toFixed(1)} %`;
  document.getElementById('diag-rpm').textContent = rpm > 0 ? `${rpm} RPM (${kinematics.shaftHz} Hz)` : 'N/A (0 RPM)';
  document.getElementById('diag-crest').textContent = crest.toFixed(1);
  document.getElementById('diag-kurt').textContent = kurtosis.toFixed(1);

  if (kinematics.valid) {
    document.getElementById('diag-bpfo').textContent = bpfoAligned
      ? `${kinematics.bpfo} Hz (Peak Aligned)`
      : `${kinematics.bpfo} Hz (No Dominant Peak)`;
    document.getElementById('diag-bpfo').style.color = bpfoAligned ? '#f59e0b' : '#06b6d4';
    document.getElementById('diag-bpfi').textContent = `${kinematics.bpfi} Hz (No Dominant Peak)`;
  } else {
    document.getElementById('diag-bpfo').textContent = 'N/A (No Rotating Bearing Geom.)';
    document.getElementById('diag-bpfo').style.color = '#64748b';
    document.getElementById('diag-bpfi').textContent = 'N/A (No Rotating Bearing Geom.)';
  }

  document.getElementById('diag-dom-peak').textContent = `${domFreqHz} Hz @ ${maxAmp.toFixed(2)} mm/s`;

  // Update ISO Severity Zone Highlight
  const [zB, zC, zD] = asset.isoLimits;
  const isoZone = vib >= zD ? 'D' : vib >= zC ? 'C' : vib >= zB ? 'B' : 'A';
  ['A', 'B', 'C', 'D'].forEach((z) => {
    document.getElementById(`iso-${z}`).classList.toggle('active', z === isoZone);
  });

  // Update 3D Digital Twin
  const twinStatus = document.getElementById('twin-status');
  twinStatus.textContent = assessment.condition.toUpperCase();
  twinStatus.style.color = assessment.color;
  twin.updateTelemetry({ vibrationMmS: vib, rpm, abnormalParts });

  // Update Historical Trend
  telemetryHistory.push({
    time: new Date().toTimeString().slice(0, 8),
    vib: +vib.toFixed(2),
    curr: +measuredCurr.toFixed(2),
    temp: +temp.toFixed(1),
    rpm
  });
  if (telemetryHistory.length > 1800) telemetryHistory.shift();
  refreshTrendChart();

  // Update FFT Spectrum (Live Bars + Baseline Curve)
  fftChart.data.datasets[1].data = liveSpectrum;
  fftChart.data.datasets[1].backgroundColor = liveSpectrum.map((val, idx) => {
    if (idx === domIndex) return val > 2.0 ? '#ef4444' : '#facc15';
    return 'rgba(6, 182, 212, 0.78)';
  });
  fftChart.update();

  // Structured Report Object
  latestReport = {
    reportTimestamp: new Date().toISOString(),
    dataSource: 'Simulated Condition Monitoring Stream',
    referenceStandards: ['IEC 60034 (Design Reference)', 'ISO 20816-3 (Severity Reference)'],
    equipment: {
      id: asset.id,
      name: asset.name,
      type: asset.type,
      location: asset.location,
      ratedPower: asset.ratedPower,
      ratedVoltage: asset.ratedVoltage,
      ratedFullLoadCurrent_A: asset.ratedCurrentA,
      ratedSpeed_RPM: asset.ratedSpeed,
      lastInspectionDate: asset.lastInspection
    },
    sensors: {
      configuredLocations: asset.sensorPoints,
      acquisitionStatus: 'Active (Simulated)'
    },
    assessment: {
      overallCondition: assessment.condition,
      classificationReason: assessment.reason,
      recommendedAction: assessment.action,
      assessmentMethod: assessment.criteria,
      isoSeverityZone: isoZone
    },
    measuredTelemetry: {
      measuredLineCurrent_A: +measuredCurr.toFixed(2),
      vibrationVelocity_mm_s: +vib.toFixed(2),
      housingTemperature_C: +temp.toFixed(1),
      measuredSpeed_RPM: rpm,
      measuredCurrentTHD_pct: +thd.toFixed(1),
      phaseCurrentUnbalance_pct: +unbalance.toFixed(1),
      dominantVibrationFrequency_Hz: domFreqHz,
      dominantVibrationAmplitude_mm_s: maxAmp
    }
  };
}, 1000);