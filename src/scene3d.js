import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export function createMachineDigitalTwin(container, onSelectComponent) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    36,
    Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
    0.1,
    100
  );
  camera.position.set(3.4, 2.2, 3.8);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 0.55, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const keyLight = new THREE.DirectionalLight(0x38bdf8, 1.5);
  keyLight.position.set(5, 8, 6);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x94a3b8, 0.65);
  fillLight.position.set(-5, 4, -4);
  scene.add(fillLight);

  scene.add(new THREE.GridHelper(9, 18, 0x1e293b, 0x0f172a));

  let machineRoot = new THREE.Group();
  scene.add(machineRoot);

  let interactiveMeshes = [];
  let componentMap = {};
  let rotatingParts = [];
  let sensorMarkers = [];
  let cutawayMaterials = [];
  let selectedKey = null;

  const skidMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.45 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.28 });
  const shaftMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });

  function addComponent(key, label, role, sensorPoint, mesh, canCutaway = false) {
    mesh.userData = { componentKey: key };
    interactiveMeshes.push(mesh);
    if (canCutaway) cutawayMaterials.push(mesh.material);
    componentMap[key] = { key, label, role, sensorPoint, mesh, state: 'normal' };
  }

  function addSensorPin(x, y, z, colorHex, label) {
    const pin = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 16),
      new THREE.MeshBasicMaterial({ color: colorHex })
    );
    pin.position.set(x, y, z);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.07, 0.105, 20),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y + 0.01, z);
    machineRoot.add(pin, ring);
    sensorMarkers.push({ ring, colorHex, label });
  }

  function buildStandardMotorBlock(xPos, labelPrefix = 'Drive Motor') {
    const mMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      metalness: 0.72,
      roughness: 0.3,
      transparent: true,
      opacity: 0.96
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.15, 32).rotateZ(Math.PI / 2), mMat);
    body.position.set(xPos, 0.75, 0);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.2, 0.85), skidMat);
    foot.position.set(xPos, 0.22, 0);
    const tbox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), steelMat);
    tbox.position.set(xPos, 1.35, 0);
    machineRoot.add(body, foot, tbox);
    addComponent(
      'motor',
      `${labelPrefix} (Stator & Winding Frame)`,
      '3-Phase AC Drive Motor • Converts electrical power to shaft torque',
      'STATOR-RTD (Frame Temp) & CT-CLAMP (Supply Current)',
      body,
      true
    );
    addSensorPin(xPos, 1.48, 0, 0x3b82f6, 'STATOR-RTD & CT-CLAMP');
  }

  function buildMachineModel(modelType) {
    scene.remove(machineRoot);
    machineRoot = new THREE.Group();
    scene.add(machineRoot);
    interactiveMeshes = [];
    componentMap = {};
    rotatingParts = [];
    sensorMarkers = [];
    cutawayMaterials = [];

    // Common baseplate for skid-mounted machines
    const baseWidth = modelType === 'conveyor' ? 3.8 : 3.2;
    const baseDepth = modelType === 'transformer' || modelType === 'ups' ? 1.55 : 1.25;
    const base = new THREE.Mesh(new THREE.BoxGeometry(baseWidth, 0.14, baseDepth), skidMat);
    base.position.set(0, 0.07, 0);
    machineRoot.add(base);

    let defaultKey = 'motor';
    let legendItems = [];

    if (modelType === 'pump') {
      buildStandardMotorBlock(-0.75, 'IE3 Induction Motor');
      const deBrg = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.2, 24).rotateZ(Math.PI / 2), steelMat);
      deBrg.position.set(-0.08, 0.75, 0);
      machineRoot.add(deBrg);
      addComponent('bearing_de', 'Drive-End (DE) Bearing Housing', 'Supports pump coupling radial/axial loads', 'DE-ACCEL-01 (Tri-Axial Accelerometer)', deBrg);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.85, 20).rotateZ(Math.PI / 2), shaftMat);
      shaft.position.set(0.3, 0.75, 0);
      machineRoot.add(shaft);
      rotatingParts.push({ mesh: shaft, axis: 'x', mult: 1 });
      addComponent('shaft', 'Coupling & Drive Shaft', 'Direct drive coupling transmitting motor torque to impeller', 'OPT-TACHO-01 (Shaft Speed)', shaft);

      const pumpMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.72, roughness: 0.28 });
      const volute = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.36, 32).rotateZ(Math.PI / 2), pumpMat);
      volute.position.set(0.95, 0.75, 0);
      const discharge = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 20), pumpMat);
      discharge.position.set(0.95, 1.25, -0.2);
      const pFoot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.65), skidMat);
      pFoot.position.set(0.95, 0.34, 0);
      machineRoot.add(volute, discharge, pFoot);
      addComponent('driven', 'Centrifugal Pump Volute', 'Impeller & casing circulating cooling fluid loop', 'PUMP-CASING-ACCEL & FLUID-RTD', volute);

      addSensorPin(-0.08, 1.1, 0, 0x06b6d4, 'DE-ACCEL-01');
      addSensorPin(-1.32, 1.05, 0, 0x06b6d4, 'NDE-ACCEL-02');
      addSensorPin(0.95, 1.32, 0, 0x10b981, 'PUMP-CASING-ACCEL');
      legendItems = [
        { color: '#06b6d4', text: 'DE/NDE Accelerometers' },
        { color: '#3b82f6', text: 'Stator RTD & CT Clamp' },
        { color: '#10b981', text: 'Pump Volute Sensor' }
      ];
    } else if (modelType === 'fan') {
      buildStandardMotorBlock(-0.8, 'Fan Drive Motor');
      const pulleyShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 20).rotateZ(Math.PI / 2), shaftMat);
      pulleyShaft.position.set(0.1, 0.75, 0);
      machineRoot.add(pulleyShaft);
      rotatingParts.push({ mesh: pulleyShaft, axis: 'x', mult: 1 });
      addComponent('shaft', 'Belt Drive & Pillow-Block Shaft', 'Transmits rotational power to centrifugal impeller hub', 'DE-ACCEL-01 & OPT-TACHO-01', pulleyShaft);

      const shroudMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, metalness: 0.65, roughness: 0.32, transparent: true, opacity: 0.85 });
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.55, 32).rotateZ(Math.PI / 2), shroudMat);
      housing.position.set(0.85, 0.85, 0);
      const blades = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.22), shaftMat);
      blades.position.set(0.85, 0.85, 0);
      machineRoot.add(housing, blades);
      rotatingParts.push({ mesh: blades, axis: 'x', mult: 0.85 });
      addComponent('driven', 'Centrifugal Blower Impeller & Scroll', 'Airflow wheel & exhaust duct housing', 'FAN-BRG-ACCEL & AIRFLOW-DP', housing, true);

      addSensorPin(-0.2, 1.08, 0, 0x06b6d4, 'DE-ACCEL-01');
      addSensorPin(0.85, 1.6, 0, 0x10b981, 'FAN-HOUSING-ACCEL');
      legendItems = [
        { color: '#06b6d4', text: 'Motor DE/NDE Accelerometers' },
        { color: '#3b82f6', text: 'Stator RTD & CT Clamp' },
        { color: '#10b981', text: 'Blower Bearing & Airflow Sensor' }
      ];
    } else if (modelType === 'gearbox') {
      buildStandardMotorBlock(-0.9, 'Input Drive Motor');
      const gbMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.78, roughness: 0.3, transparent: true, opacity: 0.94 });
      const gearHousing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.85), gbMat);
      gearHousing.position.set(0.25, 0.65, 0);
      const outShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.8, 20).rotateZ(Math.PI / 2), shaftMat);
      outShaft.position.set(1.05, 0.55, 0);
      machineRoot.add(gearHousing, outShaft);
      rotatingParts.push({ mesh: outShaft, axis: 'x', mult: 0.25 });
      addComponent('driven', 'Helical Speed Reducer Gearbox', 'Multi-stage gear mesh reducing RPM & multiplying torque', 'GB-MESH-ACCEL & OIL-SUMP-RTD', gearHousing, true);
      addComponent('shaft', 'Low-Speed Output Shaft', 'Reduced-speed output drive shaft to load', 'OUT-TACHO-02 (Pulse Pick-up)', outShaft);

      addSensorPin(0.25, 1.16, 0, 0x10b981, 'GB-MESH-ACCEL & OIL-RTD');
      addSensorPin(-0.3, 1.05, 0, 0x06b6d4, 'DE-ACCEL-01');
      legendItems = [
        { color: '#06b6d4', text: 'Input Motor Accelerometers' },
        { color: '#3b82f6', text: 'Motor Stator RTD & CT Clamp' },
        { color: '#10b981', text: 'Gearbox Mesh & Oil Temp Sensor' }
      ];
    } else if (modelType === 'conveyor') {
      buildStandardMotorBlock(-1.25, 'Conveyor Drive Motor');
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 });
      const sideRail1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 0.08), frameMat);
      sideRail1.position.set(0.45, 0.65, 0.45);
      const sideRail2 = sideRail1.clone();
      sideRail2.position.z = -0.45;
      const belt = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 0.06, 0.82),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 })
      );
      belt.position.set(0.45, 0.76, 0);
      machineRoot.add(sideRail1, sideRail2, belt);
      for (let rx = -0.65; rx <= 1.55; rx += 0.44) {
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.86, 18).rotateX(Math.PI / 2), shaftMat);
        roller.position.set(rx, 0.65, 0);
        machineRoot.add(roller);
        rotatingParts.push({ mesh: roller, axis: 'z', mult: 0.6 });
      }
      addComponent('driven', 'Conveyor Belt, Rollers & Head Pulley', 'Material transport frame and idler roller bearings', 'HEAD-PULLEY-ACCEL & BRG-RTD', belt);

      addSensorPin(-0.65, 0.82, 0.45, 0x10b981, 'HEAD-PULLEY-ACCEL');
      addSensorPin(1.55, 0.82, 0.45, 0x06b6d4, 'TAIL-ROLLER-RTD');
      legendItems = [
        { color: '#3b82f6', text: 'Drive Motor CT & Stator RTD' },
        { color: '#10b981', text: 'Head Pulley Accelerometer' },
        { color: '#06b6d4', text: 'Idler Roller Bearing Temp' }
      ];
    } else if (modelType === 'compressor') {
      buildStandardMotorBlock(-0.78, 'IE4 Compressor Drive Motor');
      const deBrg = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.2, 24).rotateZ(Math.PI / 2), steelMat);
      deBrg.position.set(-0.12, 0.75, 0);
      machineRoot.add(deBrg);
      addComponent('bearing_de', 'Motor DE Bearing Housing (SKF 6312-C3)', 'High-speed rotor support bearing', 'DE-ACCEL-01 (High-Freq Accelerometer)', deBrg);

      const compMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.72, roughness: 0.3, transparent: true, opacity: 0.94 });
      const airend = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.95, 32).rotateZ(Math.PI / 2), compMat);
      airend.position.set(0.75, 0.75, 0);
      const separatorTank = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.75, 24), steelMat);
      separatorTank.position.set(1.05, 0.55, 0.35);
      const dischargeManifold = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.4, 20), compMat);
      dischargeManifold.position.set(0.75, 1.32, 0);
      machineRoot.add(airend, separatorTank, dischargeManifold);
      addComponent('driven', 'Rotary Screw Airend & Discharge Head', 'Twin-screw compression stage & oil separator assembly', 'AIREND-ACCEL-03 & DISCHARGE-RTD', airend, true);

      addSensorPin(-0.12, 1.08, 0, 0x06b6d4, 'DE-ACCEL-01');
      addSensorPin(-1.35, 1.05, 0, 0x06b6d4, 'NDE-ACCEL-02');
      addSensorPin(0.75, 1.54, 0, 0xf59e0b, 'AIREND-ACCEL & DISCHARGE-RTD');
      legendItems = [
        { color: '#06b6d4', text: 'DE/NDE Accelerometers' },
        { color: '#3b82f6', text: 'Stator RTD & CT Clamp' },
        { color: '#f59e0b', text: 'Airend Vibration & Discharge Temp' }
      ];
    } else if (modelType === 'cnc') {
      const column = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.55, 0.95), steelMat);
      column.position.set(-0.55, 0.9, 0);
      const headStock = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.65, 0.75),
        new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.75, roughness: 0.28 })
      );
      headStock.position.set(0.15, 1.25, 0);
      const spindleNose = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.2, 0.42, 28),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.85, roughness: 0.2 })
      );
      spindleNose.position.set(0.45, 0.75, 0);
      const toolHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.35, 20), shaftMat);
      toolHolder.position.set(0.45, 0.38, 0);
      machineRoot.add(column, headStock, spindleNose, toolHolder);
      rotatingParts.push({ mesh: toolHolder, axis: 'y', mult: 2.5 });
      defaultKey = 'driven';
      addComponent('driven', 'High-Speed CNC Spindle Cartridge', 'Precision angular-contact bearing spindle head', 'SPINDLE-ACCEL-01 & FRONT-BRG-RTD', spindleNose);
      addComponent('motor', 'Spindle Servo Drive & Headstock', 'Direct-drive spindle motor and thermal compensation block', 'SPINDLE-CT & HEAD-RTD', headStock);

      addSensorPin(0.45, 0.98, 0.22, 0x06b6d4, 'SPINDLE-ACCEL-01');
      addSensorPin(0.15, 1.6, 0, 0x3b82f6, 'SPINDLE-CT & HEAD-RTD');
      legendItems = [
        { color: '#06b6d4', text: 'Spindle Nose Tri-Axial Accel' },
        { color: '#3b82f6', text: 'Servo Current & Thermal Drift RTD' }
      ];
    } else if (modelType === 'chiller') {
      const chillerShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.46, 2.2, 32).rotateZ(Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.65, roughness: 0.32, transparent: true, opacity: 0.92 })
      );
      chillerShell.position.set(0, 0.62, 0.22);
      const compUnit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 0.95, 28).rotateZ(Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.75, roughness: 0.3 })
      );
      compUnit.position.set(-0.45, 1.25, -0.15);
      const condFan = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.14, 24), steelMat);
      condFan.position.set(0.65, 1.22, -0.15);
      machineRoot.add(chillerShell, compUnit, condFan);
      rotatingParts.push({ mesh: condFan, axis: 'y', mult: 0.9 });
      defaultKey = 'driven';
      addComponent('driven', 'Shell-and-Tube Evaporator & Chiller Barrel', 'Refrigerant heat exchanger & chilled water loop', 'EVAP-SUPPLY/RETURN-RTD', chillerShell, true);
      addComponent('motor', 'Hermetic Chiller Compressor & Condenser Fan', 'Refrigerant compressor drive & condenser cooling fan', 'COMP-CT & COMP-ACCEL-01', compUnit);

      addSensorPin(-0.45, 1.62, -0.15, 0x06b6d4, 'COMP-ACCEL-01 & CT');
      addSensorPin(0.65, 1.1, 0.22, 0x10b981, 'CHILLED-WATER-RTD');
      legendItems = [
        { color: '#06b6d4', text: 'Compressor Accel & Current Clamp' },
        { color: '#10b981', text: 'Evaporator Supply/Return RTDs' }
      ];
    } else if (modelType === 'ups') {
      const rackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4, transparent: true, opacity: 0.94 });
      const upsCab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.55, 0.9), rackMat);
      upsCab.position.set(-0.7, 0.9, 0);
      const battCab = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 1.45, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.55, roughness: 0.38 })
      );
      battCab.position.set(0.65, 0.85, 0);
      machineRoot.add(upsCab, battCab);
      defaultKey = 'driven';
      addComponent('driven', 'LiFePO4 / VRLA Industrial Battery Bank', 'DC energy storage strings for critical backup power', 'CELL-TEMP-RTD & DC-BUS-SHUNT', battCab);
      addComponent('motor', '3-Phase Online UPS Inverter Cabinet', 'AC/DC rectifier, static bypass & inverter power stage', 'UPS-LOAD-CT & CABINET-RTD', upsCab, true);

      addSensorPin(0.65, 1.6, 0, 0xf59e0b, 'CELL-TEMP-RTD & DC-VOLT');
      addSensorPin(-0.7, 1.7, 0, 0x3b82f6, 'UPS-CT & ENCLOSURE-ACCEL');
      legendItems = [
        { color: '#f59e0b', text: 'Cell String Temp & DC Bus Sensor' },
        { color: '#3b82f6', text: 'Inverter Current & Shock Sensor' }
      ];
    } else if (modelType === 'transformer') {
      const tankMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.72, roughness: 0.35, transparent: true, opacity: 0.95 });
      const mainTank = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.25, 0.95), tankMat);
      mainTank.position.set(-0.35, 0.78, 0);
      for (let b = -0.35; b <= 0.35; b += 0.35) {
        const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.36, 16), shaftMat);
        bushing.position.set(-0.35 + b, 1.56, 0);
        machineRoot.add(bushing);
      }
      const switchgear = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.35, 0.9), steelMat);
      switchgear.position.set(0.95, 0.82, 0);
      machineRoot.add(mainTank, switchgear);
      defaultKey = 'motor';
      addComponent('motor', 'Oil-Immersed Power Transformer Tank', 'Core & windings stepping down HV/LV distribution power', 'TOP-OIL-RTD & CORE-HUM-ACCEL', mainTank, true);
      addComponent('driven', 'LV Switchgear & Busbar Cubicle', 'Main circuit breaker & copper busbar distribution panel', 'BUSBAR-RTD & PHASE-CT', switchgear);

      addSensorPin(-0.35, 1.44, 0.32, 0x06b6d4, 'CORE-HUM-ACCEL & OIL-RTD');
      addSensorPin(0.95, 1.52, 0, 0x3b82f6, 'BUSBAR-RTD & PHASE-CT');
      legendItems = [
        { color: '#06b6d4', text: 'Tank Core Hum Accel & Oil RTD' },
        { color: '#3b82f6', text: 'Busbar Temp & Load Phase CT' }
      ];
    } else if (modelType === 'mixer') {
      const vesselMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.25, transparent: true, opacity: 0.86 });
      const vessel = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.58, 1.15, 32), vesselMat);
      vessel.position.set(0, 0.75, 0);
      const topMotor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.55, 24),
        new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.75, roughness: 0.3 })
      );
      topMotor.position.set(0, 1.62, 0);
      const agitatorShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 16), shaftMat);
      agitatorShaft.position.set(0, 0.85, 0);
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 0.08), shaftMat);
      paddle.position.set(0, 0.45, 0);
      machineRoot.add(vessel, topMotor, agitatorShaft, paddle);
      rotatingParts.push({ mesh: paddle, axis: 'y', mult: 0.45 });
      addComponent('motor', 'Top-Entry Agitator Drive & Thrust Bearing', 'Vertical mixer drive motor & shaft seal housing', 'TOP-BRG-ACCEL & DRIVE-CT', topMotor);
      addComponent('driven', 'Process Mixing / Vibro-Sifter Vessel', 'Agitator blades & material containment bowl', 'VESSEL-WALL-ACCEL & PROD-RTD', vessel, true);

      addSensorPin(0, 1.92, 0, 0x06b6d4, 'TOP-BRG-ACCEL & CT');
      addSensorPin(0.68, 0.85, 0, 0x10b981, 'VESSEL-WALL-ACCEL');
      legendItems = [
        { color: '#06b6d4', text: 'Top Thrust Bearing Accel & CT' },
        { color: '#10b981', text: 'Vessel Wall Accel & Temp RTD' }
      ];
    }

    selectComponent(defaultKey);
    return legendItems;
  }

  // Raycaster for Interactive Selection
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function selectComponent(key) {
    selectedKey = key;
    Object.values(componentMap).forEach((comp) => {
      if (comp.key === key) {
        comp.mesh.material.emissive.setHex(0x0ea5e9);
        comp.mesh.material.emissiveIntensity = 0.45;
      } else if (comp.state === 'normal') {
        comp.mesh.material.emissive.setHex(0x000000);
        comp.mesh.material.emissiveIntensity = 0;
      }
    });
    if (onSelectComponent && componentMap[key]) {
      onSelectComponent(componentMap[key]);
    }
  }

  renderer.domElement.addEventListener('pointerdown', (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (hits.length > 0 && hits[0].object.userData.componentKey) {
      selectComponent(hits[0].object.userData.componentKey);
    }
  });

  let vibAmplitude = 1.15;
  let shaftSpeed = 0.12;
  let clockTick = 0;

  const resizeObserver = new ResizeObserver(() => {
    if (!container.clientWidth || !container.clientHeight) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });
  resizeObserver.observe(container);

  function animate() {
    requestAnimationFrame(animate);
    clockTick += 0.08;

    rotatingParts.forEach((part) => {
      part.mesh.rotation[part.axis] += shaftSpeed * part.mult;
    });

    const jitter = Math.max(0, (vibAmplitude - 1.5) * 0.003);
    machineRoot.position.y = (Math.random() - 0.5) * jitter;

    const pulseScale = 1 + Math.sin(clockTick * 2) * 0.15;
    sensorMarkers.forEach(({ ring }) => ring.scale.set(pulseScale, pulseScale, 1));

    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  return {
    buildMachineModel,
    selectComponent,
    setCutaway(enabled) {
      cutawayMaterials.forEach((mat) => {
        mat.opacity = enabled ? 0.28 : 0.94;
        mat.wireframe = enabled;
      });
    },
    resetCamera() {
      camera.position.set(3.4, 2.2, 3.8);
      controls.target.set(0, 0.55, 0);
      controls.update();
    },
    updateTelemetry({ vibrationMmS, rpm, abnormalParts = {} }) {
      vibAmplitude = vibrationMmS ?? 1.15;
      shaftSpeed = rpm > 0 ? (rpm / 1500) * 0.14 : 0;

      Object.values(componentMap).forEach((comp) => {
        const severity = abnormalParts[comp.key] || 'normal';
        comp.state = severity;
        if (severity === 'critical') {
          comp.mesh.material.emissive.setHex(0xdc2626);
          comp.mesh.material.emissiveIntensity = 0.65;
        } else if (severity === 'warning') {
          comp.mesh.material.emissive.setHex(0xd97706);
          comp.mesh.material.emissiveIntensity = 0.55;
        } else if (comp.key === selectedKey) {
          comp.mesh.material.emissive.setHex(0x0ea5e9);
          comp.mesh.material.emissiveIntensity = 0.4;
        } else {
          comp.mesh.material.emissive.setHex(0x000000);
          comp.mesh.material.emissiveIntensity = 0;
        }
      });
    }
  };
}