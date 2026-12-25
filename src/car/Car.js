import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { WORLD_SPAWN, WORLD_BOUNDS } from '../data/portfolioData.js';
import { createMatcapTexture } from '../world/Materials.js';

export const VEHICLE_ORDER = ['jeep', 'car', 'truck', 'f1', 'cyber', 'buggy'];

const VEHICLE_TUNING = {
  jeep: {
    label: 'Desert Viper',
    shortLabel: 'Viper',
    mass: 195,
    shapeOffsetY: 0.56,
    suspensionStiffness: 46,
    suspensionRestLength: 0.48,
    dampingRelaxation: 3.1,
    dampingCompression: 4.8,
    frictionSlip: 2.85,
    driftSlip: 1.15,
    maxSpeed: 24,
    boostSpeed: 35,
    baseForce: 1220,
    boostForce: 1850,
    extraBoostForce: 1350,
    maxSteer: 0.54,
    rollInfluence: 0.06,
    downforce: 0,
    wheelY: 0.16,
    wheelRadius: 0.48,
    trackX: 1.08,
    wheelZ: 1.34,
    flameMode: 'warm',
  },
  car: {
    label: 'Solaris GT',
    shortLabel: 'Solaris',
    mass: 175,
    shapeOffsetY: 0.42,
    suspensionStiffness: 64,
    suspensionRestLength: 0.34,
    dampingRelaxation: 3.8,
    dampingCompression: 5.5,
    frictionSlip: 3.35,
    driftSlip: 1.25,
    maxSpeed: 31,
    boostSpeed: 44,
    baseForce: 1460,
    boostForce: 2150,
    extraBoostForce: 1620,
    maxSteer: 0.5,
    rollInfluence: 0.03,
    downforce: 18,
    wheelY: 0.09,
    wheelRadius: 0.4,
    trackX: 1.08,
    wheelZ: 1.36,
    flameMode: 'blueOrange',
  },
  truck: {
    label: 'Iron Colossus',
    shortLabel: 'Colossus',
    mass: 290,
    shapeOffsetY: 0.72,
    suspensionStiffness: 56,
    suspensionRestLength: 0.62,
    dampingRelaxation: 3.6,
    dampingCompression: 5.2,
    frictionSlip: 2.95,
    driftSlip: 1.2,
    maxSpeed: 23,
    boostSpeed: 34,
    baseForce: 1850,
    boostForce: 2680,
    extraBoostForce: 1950,
    maxSteer: 0.5,
    rollInfluence: 0.07,
    downforce: 0,
    wheelY: 0.12,
    wheelRadius: 0.72,
    trackX: 1.34,
    wheelZ: 1.48,
    flameMode: 'warm',
  },
  f1: {
    label: 'Valkyrie F1',
    shortLabel: 'Valkyrie',
    mass: 145,
    shapeOffsetY: 0.36,
    suspensionStiffness: 78,
    suspensionRestLength: 0.28,
    dampingRelaxation: 4.4,
    dampingCompression: 6.0,
    frictionSlip: 3.9,
    driftSlip: 1.45,
    maxSpeed: 35,
    boostSpeed: 49,
    baseForce: 1540,
    boostForce: 2320,
    extraBoostForce: 1780,
    maxSteer: 0.52,
    rollInfluence: 0.02,
    downforce: 34,
    wheelY: 0.04,
    wheelRadius: 0.38,
    trackX: 1.18,
    wheelZ: 1.56,
    flameMode: 'blueOrange',
  },
  cyber: {
    label: 'Phantom X',
    shortLabel: 'Phantom',
    mass: 260,
    shapeOffsetY: 0.52,
    suspensionStiffness: 58,
    suspensionRestLength: 0.44,
    dampingRelaxation: 3.5,
    dampingCompression: 5.2,
    frictionSlip: 3.15,
    driftSlip: 1.25,
    maxSpeed: 28,
    boostSpeed: 40,
    baseForce: 1620,
    boostForce: 2420,
    extraBoostForce: 1760,
    maxSteer: 0.48,
    rollInfluence: 0.04,
    downforce: 10,
    wheelY: 0.12,
    wheelRadius: 0.46,
    trackX: 1.12,
    wheelZ: 1.44,
    flameMode: 'cyan',
  },
  buggy: {
    label: 'Sand Reaper',
    shortLabel: 'Reaper',
    mass: 150,
    shapeOffsetY: 0.48,
    suspensionStiffness: 42,
    suspensionRestLength: 0.52,
    dampingRelaxation: 2.9,
    dampingCompression: 4.5,
    frictionSlip: 2.9,
    driftSlip: 1.1,
    maxSpeed: 27,
    boostSpeed: 39,
    baseForce: 1260,
    boostForce: 1920,
    extraBoostForce: 1420,
    maxSteer: 0.58,
    rollInfluence: 0.05,
    downforce: 6,
    wheelY: 0.16,
    wheelRadius: 0.46,
    trackX: 1.14,
    wheelZ: 1.38,
    flameMode: 'warm',
  },
};

/**
 * 6-Vehicle High-Power Arcade Garage (Bruno Simon × Art of Rally aesthetic).
 * Every mesh has frustumCulled = false and verified flush wheel contact.
 */
export class Car {
  constructor(scene, physicsWorld, materials, soundEngine) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.materials = materials;
    this.soundEngine = soundEngine;

    this.vehicleType = 'jeep';
    this.chassisMesh = new THREE.Group();

    this.visualGroups = {};
    this.wheelSets = { jeep: [], car: [], truck: [], f1: [], cyber: [], buggy: [] };
    this.brakeLightMats = { jeep: [], car: [], truck: [], f1: [], cyber: [], buggy: [] };
    this.reverseLightMats = { jeep: [], car: [], truck: [], f1: [], cyber: [], buggy: [] };
    this.exhaustAnchors = {};
    this.jeepSuspensionArms = [];

    // Spring whip antenna state (Jeep & Buggy share responsive wobble)
    this.antennaPivot = new THREE.Group();
    this.buggyFlagPivot = new THREE.Group();
    this.antennaAngleX = 0;
    this.antennaAngleZ = 0;
    this.antennaVelX = 0;
    this.antennaVelZ = 0;
    this.prevVelocity = new THREE.Vector3();

    // Driving & boost state
    this.speed = 0;
    this.absSpeed = 0;
    this.steerAngle = 0;
    this.boostEnergy = 1.0;
    this.isBoosting = false;
    this.isDrifting = false;
    this.isBraking = false;
    this.isReversing = false;
    this.hasMoved = false;
    this.lastImpactAt = 0;
    this._flipTimer = 0;

    this.spawnPos = new THREE.Vector3(
      WORLD_SPAWN.position.x,
      WORLD_SPAWN.position.y,
      WORLD_SPAWN.position.z
    );
    this.spawnRotY = WORLD_SPAWN.rotationY;

    // Shared crisp PBR materials
    this.gunmetalMat = new THREE.MeshStandardMaterial({
      color: 0x3b383d,
      roughness: 0.34,
      metalness: 0.72,
      flatShading: true,
    });
    this.steelBodyMat = new THREE.MeshStandardMaterial({
      color: 0xc9ced6,
      roughness: 0.24,
      metalness: 0.88,
      flatShading: true,
    });
    this.chromeMat = new THREE.MeshStandardMaterial({
      color: 0xe6e0d8,
      roughness: 0.18,
      metalness: 0.88,
      flatShading: true,
    });
    this.caliperMat = new THREE.MeshStandardMaterial({
      color: 0xe86a33,
      emissive: 0x6e2308,
      emissiveIntensity: 0.38,
      roughness: 0.35,
      metalness: 0.25,
    });
    this.tireMat = new THREE.MeshStandardMaterial({
      color: 0x1c1a1e,
      roughness: 0.88,
      metalness: 0.05,
      flatShading: true,
    });
    this.darkGlassMat = new THREE.MeshStandardMaterial({
      color: 0x1c2630,
      roughness: 0.08,
      metalness: 0.74,
      transparent: true,
      opacity: 0.85,
      flatShading: true,
    });
    this.amberLedMat = new THREE.MeshBasicMaterial({ color: 0xffc857 });
    this.cyanLedMat = new THREE.MeshBasicMaterial({ color: 0x7df9ff });
    this.warmHeadlightMat = new THREE.MeshBasicMaterial({ color: 0xfff3c8 });

    this._buildPhysics();
    this._buildJeepVisuals();
    this._buildSportsCarVisuals();
    this._buildMonsterTruckVisuals();
    this._buildF1Visuals();
    this._buildCyberWedgeVisuals();
    this._buildDuneBuggyVisuals();
    this._disableFrustumCulling();
    this.scene.add(this.chassisMesh);

    this.setVehicleType('jeep', false);
    this.reset(this.spawnPos, this.spawnRotY);
  }

  _disableFrustumCulling() {
    this.chassisMesh.traverse((obj) => {
      if (obj.isMesh) obj.frustumCulled = false;
    });
    for (const set of Object.values(this.wheelSets)) {
      for (const wg of set) {
        wg.traverse((obj) => {
          if (obj.isMesh) obj.frustumCulled = false;
        });
      }
    }
  }

  _buildPhysics() {
    this.chassisShape = new CANNON.Box(new CANNON.Vec3(1.02, 0.42, 2.02));
    this.chassisBody = new CANNON.Body({
      mass: 195,
      material: this.physicsWorld.chassisMaterial,
      angularDamping: 0.46,
      linearDamping: 0.04,
    });
    this.chassisBody.addShape(this.chassisShape, new CANNON.Vec3(0, 0.56, 0));
    this.chassisBody.allowSleep = false;

    this.chassisBody.addEventListener('collide', (e) => {
      const impact = Math.abs(e.contact.getImpactVelocityAlongNormal());
      if (impact > 2.2) {
        const now = performance.now();
        if (now - this.lastImpactAt > 80) {
          this.lastImpactAt = now;
          this.soundEngine.playImpact(Math.min(impact / 18, 1));
        }
      }
    });

    this.vehicle = new CANNON.RaycastVehicle({
      chassisBody: this.chassisBody,
      indexRightAxis: 0,
      indexUpAxis: 1,
      indexForwardAxis: 2,
    });

    const wheelOptions = {
      radius: 0.48,
      directionLocal: new CANNON.Vec3(0, -1, 0),
      suspensionStiffness: 46,
      suspensionRestLength: 0.48,
      frictionSlip: 2.85,
      dampingRelaxation: 3.1,
      dampingCompression: 4.8,
      maxSuspensionForce: 120000,
      rollInfluence: 0.06,
      axleLocal: new CANNON.Vec3(-1, 0, 0),
      chassisConnectionPointLocal: new CANNON.Vec3(1, 0, 1),
      maxSuspensionTravel: 0.42,
      customSlidingRotationalSpeed: -30,
      useCustomSlidingRotationalSpeed: true,
    };

    const coords = [
      { x: 1.08, y: 0.16, z: 1.34, isFront: true },
      { x: -1.08, y: 0.16, z: 1.34, isFront: true },
      { x: 1.08, y: 0.16, z: -1.34, isFront: false },
      { x: -1.08, y: 0.16, z: -1.34, isFront: false },
    ];
    this.wheelCoords = coords;
    for (const wc of coords) {
      this.vehicle.addWheel({
        ...wheelOptions,
        chassisConnectionPointLocal: new CANNON.Vec3(wc.x, wc.y, wc.z),
        isFrontWheel: wc.isFront,
      });
    }

    this.vehicle.addToWorld(this.physicsWorld.world);
  }

  _addExhaustPair(parent, key, xSpread, y, z) {
    const l = new THREE.Object3D();
    const r = new THREE.Object3D();
    l.position.set(xSpread, y, z);
    r.position.set(-xSpread, y, z);
    parent.add(l);
    parent.add(r);
    this.exhaustAnchors[key] = { l, r };
  }

  _addBrakeAndReverse(parent, key, xSpread, y, z, bw = 0.34, bh = 0.16, fullBar = false) {
    const bMat = new THREE.MeshStandardMaterial({
      color: 0x6b0f1a,
      emissive: 0xff1e42,
      emissiveIntensity: fullBar ? 0.55 : 0.35,
      roughness: 0.22,
    });
    if (fullBar) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.08), bMat);
      strip.position.set(0, y, z);
      parent.add(strip);
    } else {
      for (const sx of [-xSpread, xSpread]) {
        const br = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.08), bMat);
        br.position.set(sx, y, z);
        parent.add(br);
      }
    }
    this.brakeLightMats[key].push(bMat);

    const rMat = new THREE.MeshStandardMaterial({
      color: 0x555555,
      emissive: 0xffffff,
      emissiveIntensity: 0.0,
      roughness: 0.25,
    });
    for (const sx of [-0.42, 0.42]) {
      const rv = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.08), rMat);
      rv.position.set(sx, y - 0.14, z);
      parent.add(rv);
    }
    this.reverseLightMats[key].push(rMat);
  }

  _addHeadlightCones(parent, yOffset, zStart, spreadX, length) {
    const beamGeo = new THREE.PlaneGeometry(0.95, length);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffebb8,
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    for (const sx of [-spreadX, spreadX]) {
      const cone = new THREE.Mesh(beamGeo, beamMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(sx, yOffset, zStart + length / 2);
      parent.add(cone);
    }
  }

  _createOffroadWheelSet(key, radius, width, lugs, rimColor, signList) {
    const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 16);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 10);
    rimGeo.rotateZ(Math.PI / 2);
    const beadGeo = new THREE.TorusGeometry(radius * 0.54, radius * 0.055, 6, 14);
    beadGeo.rotateY(Math.PI / 2);
    const lugGeo = new THREE.BoxGeometry(width + 0.02, radius * 0.16, radius * 0.24);

    for (let i = 0; i < 4; i++) {
      const wg = new THREE.Group();
      const signX = signList[i];
      const tire = new THREE.Mesh(tireGeo, this.tireMat);
      tire.castShadow = true;
      tire.receiveShadow = true;
      wg.add(tire);
      wg.add(new THREE.Mesh(rimGeo, this.gunmetalMat));

      const bead = new THREE.Mesh(beadGeo, rimColor);
      bead.position.x = signX * (width / 2 - 0.008);
      wg.add(bead);

      const cal = new THREE.Mesh(new THREE.BoxGeometry(0.14, radius * 0.3, radius * 0.24), this.caliperMat);
      cal.position.set(-signX * (width * 0.18), radius * 0.3, -radius * 0.2);
      wg.add(cal);

      for (let t = 0; t < lugs; t++) {
        const ang = (t / lugs) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, this.tireMat);
        lug.position.set(0, Math.sin(ang) * (radius * 0.96), Math.cos(ang) * (radius * 0.96));
        lug.rotation.x = -ang;
        wg.add(lug);
      }

      wg.visible = false;
      this.scene.add(wg);
      this.wheelSets[key].push(wg);
    }
  }

  _createSportWheelSet(key, radius, width) {
    const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 18);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(radius * 0.7, radius * 0.7, width + 0.02, 12);
    rimGeo.rotateZ(Math.PI / 2);
    const lipGeo = new THREE.TorusGeometry(radius * 0.68, 0.022, 6, 16);
    lipGeo.rotateY(Math.PI / 2);
    const spokeGeo = new THREE.BoxGeometry(width + 0.03, radius * 0.62, 0.052);
    const signs = [1, -1, 1, -1];

    for (let i = 0; i < 4; i++) {
      const wg = new THREE.Group();
      const signX = signs[i];
      const tire = new THREE.Mesh(tireGeo, this.tireMat);
      tire.castShadow = true;
      tire.receiveShadow = true;
      wg.add(tire);
      wg.add(new THREE.Mesh(rimGeo, this.gunmetalMat));

      const lip = new THREE.Mesh(lipGeo, this.chromeMat);
      lip.position.x = signX * (width / 2 - 0.005);
      wg.add(lip);

      for (let s = 0; s < 5; s++) {
        const sp = new THREE.Mesh(spokeGeo, this.chromeMat);
        sp.rotation.x = (s / 5) * Math.PI * 2;
        wg.add(sp);
      }

      const cal = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.12), this.caliperMat);
      cal.position.set(-signX * 0.09, 0.15, -0.09);
      wg.add(cal);

      wg.visible = false;
      this.scene.add(wg);
      this.wheelSets[key].push(wg);
    }
  }

  // =========================================================================
  // VEHICLE 1: BAJA 4x4 TROPHY JEEP (Upgraded with snorkel & wider stance)
  // =========================================================================
  _buildJeepVisuals() {
    const m = this.materials;
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshMatcapMaterial({
      matcap: createMatcapTexture('#ffb18d', '#e86a33', '#7c2410'),
    });
    const dark = m.charcoal;

    const tubShape = new THREE.Shape();
    tubShape.moveTo(-1.92, 0.18);
    tubShape.lineTo(1.94, 0.18);
    tubShape.lineTo(1.98, 0.62);
    tubShape.lineTo(0.75, 0.72);
    tubShape.lineTo(-0.5, 0.76);
    tubShape.lineTo(-1.9, 0.74);
    tubShape.closePath();

    const tubGeo = new THREE.ExtrudeGeometry(tubShape, {
      depth: 1.74,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    tubGeo.translate(0, 0, -0.87);
    tubGeo.rotateY(Math.PI / 2);
    const tub = new THREE.Mesh(tubGeo, bodyMat);
    tub.castShadow = true;
    tub.receiveShadow = true;
    g.add(tub);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.93, 0.13, 2.9), m.cream);
    stripe.position.set(0, 0.44, -0.04);
    g.add(stripe);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.13, 1.06), bodyMat);
    hood.position.set(0, 0.78, 1.24);
    hood.rotation.x = 0.04;
    hood.castShadow = true;
    g.add(hood);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.34, 0.09), dark);
    grille.position.set(0, 0.46, 2.0);
    g.add(grille);
    for (let i = -3; i <= 3; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.12), bodyMat);
      slat.position.set(i * 0.14, 0.46, 2.01);
      g.add(slat);
    }

    // Baja snorkel intake up right A-pillar
    const snkPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.92, 8), dark);
    snkPipe.position.set(-0.98, 1.12, 0.56);
    snkPipe.rotation.x = -0.25;
    g.add(snkPipe);
    const snkHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.22), dark);
    snkHead.position.set(-0.98, 1.54, 0.44);
    g.add(snkHead);

    // Bull-bar bumper + skid plate + tow hooks
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.22, 0.32), this.gunmetalMat);
    bumperF.position.set(0, 0.24, 2.06);
    g.add(bumperF);
    const skid = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.24, 0.38), this.chromeMat);
    skid.position.set(0, 0.12, 1.9);
    skid.rotation.x = 0.45;
    g.add(skid);
    const bullTop = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.08), this.gunmetalMat);
    bullTop.position.set(0, 0.62, 2.12);
    g.add(bullTop);
    for (const sx of [-0.56, 0.56]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), this.gunmetalMat);
      leg.position.set(sx, 0.46, 2.12);
      g.add(leg);
      const hook = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.18), this.caliperMat);
      hook.position.set(sx * 0.78, 0.24, 2.2);
      g.add(hook);
    }

    // Flared wheel arches + rock sliders + mirrors
    const archGeo = new THREE.BoxGeometry(0.4, 0.12, 1.06);
    for (const sx of [-1, 1]) {
      for (const sz of [1.32, -1.32]) {
        const arch = new THREE.Mesh(archGeo, dark);
        arch.position.set(sx * 1.04, 0.66, sz);
        arch.castShadow = true;
        g.add(arch);
      }
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 1.5), this.gunmetalMat);
      step.position.set(sx * 1.06, 0.18, 0.0);
      g.add(step);
      const mCap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.12), dark);
      mCap.position.set(sx * 1.12, 0.98, 0.54);
      g.add(mCap);
    }

    // Windshield + roll cage + twin amber LED roof bar
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.68, 0.08), this.darkGlassMat);
    ws.position.set(0, 1.12, 0.56);
    ws.rotation.x = -0.34;
    g.add(ws);

    const cageGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.86, 8);
    for (const sx of [-0.76, 0.76]) {
      const a = new THREE.Mesh(cageGeo, this.gunmetalMat);
      a.position.set(sx, 1.12, 0.48);
      a.rotation.x = -0.32;
      g.add(a);
      const b = new THREE.Mesh(cageGeo, this.gunmetalMat);
      b.position.set(sx, 1.12, -0.25);
      g.add(b);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.96, 8), this.gunmetalMat);
      c.position.set(sx, 1.08, -1.18);
      c.rotation.x = 0.42;
      g.add(c);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1.56), this.gunmetalMat);
      rail.position.set(sx, 1.48, -0.38);
      g.add(rail);
    }

    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.08, 1.32), dark);
    rack.position.set(0, 1.5, -0.36);
    g.add(rack);
    for (const sx of [-0.36, 0.36]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.13, 0.16), dark);
      pod.position.set(sx, 1.6, 0.28);
      g.add(pod);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.065, 0.05), this.amberLedMat);
      led.position.set(sx, 1.6, 0.36);
      g.add(led);
    }

    // Rear spare tire + jerry-can
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 14), this.tireMat);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0.18, 0.68, -2.08);
    g.add(spare);
    const jerry = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.46, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xb8382c, roughness: 0.55, flatShading: true })
    );
    jerry.position.set(-0.62, 0.66, -2.04);
    g.add(jerry);

    // Headlights + cones + brakes + exhaust
    const hlGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12);
    hlGeo.rotateX(Math.PI / 2);
    for (const sx of [-0.74, 0.74]) {
      const hl = new THREE.Mesh(hlGeo, this.warmHeadlightMat);
      hl.position.set(sx, 0.48, 2.01);
      g.add(hl);
    }
    this._addHeadlightCones(g, -0.14, 2.18, 0.74, 3.8);
    this._addBrakeAndReverse(g, 'jeep', 0.74, 0.48, -1.97, 0.32, 0.18, false);
    this._addExhaustPair(g, 'jeep', 0.52, 0.14, -2.3);

    // 4 animated suspension arms
    this.jeepSuspensionArms = [];
    for (let i = 0; i < 4; i++) {
      const signX = i % 2 === 0 ? 1 : -1;
      const pivot = new THREE.Group();
      pivot.position.set(signX * 0.34, 0.12, i < 2 ? 1.34 : -1.34);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.14), this.caliperMat);
      arm.position.set(signX * 0.37, 0, 0);
      pivot.add(arm);
      g.add(pivot);
      this.jeepSuspensionArms.push({ pivot, signX });
    }

    // Spring whip antenna
    this.antennaPivot.position.set(0.84, 0.78, -1.78);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.032, 1.55, 6), this.gunmetalMat);
    stem.position.y = 0.775;
    this.antennaPivot.add(stem);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), this.amberLedMat);
    tip.position.y = 1.56;
    this.antennaPivot.add(tip);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.38), new THREE.MeshBasicMaterial({ color: 0xe86a33 }));
    flag.position.set(0, 1.32, -0.2);
    this.antennaPivot.add(flag);
    g.add(this.antennaPivot);

    this.chassisMesh.add(g);
    this.visualGroups.jeep = g;
    this._createOffroadWheelSet('jeep', 0.48, 0.44, 12, m.cream, [1, -1, 1, -1]);
  }

  // =========================================================================
  // VEHICLE 2: APEX GT SUPERCAR (Aerodynamic low-slung coupe)
  // =========================================================================
  _buildSportsCarVisuals() {
    const m = this.materials;
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshMatcapMaterial({
      matcap: createMatcapTexture('#ffe2ba', '#e86a33', '#661d0b'),
    });
    const trim = m.charcoal;

    const shape = new THREE.Shape();
    shape.moveTo(-2.14, 0.1);
    shape.lineTo(2.14, 0.1);
    shape.lineTo(2.18, 0.34);
    shape.lineTo(1.78, 0.48);
    shape.lineTo(0.84, 0.56);
    shape.lineTo(-1.0, 0.62);
    shape.lineTo(-2.06, 0.56);
    shape.lineTo(-2.18, 0.4);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.96,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -0.98);
    geo.rotateY(Math.PI / 2);
    const body = new THREE.Mesh(geo, bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 1.44), m.cream);
    stripe.position.set(0, 0.58, 1.24);
    stripe.rotation.x = 0.08;
    g.add(stripe);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, 0.54), this.gunmetalMat);
    splitter.position.set(0, 0.06, 2.02);
    g.add(splitter);

    const cShape = new THREE.Shape();
    cShape.moveTo(-1.26, 0.58);
    cShape.lineTo(0.84, 0.56);
    cShape.lineTo(0.24, 0.96);
    cShape.lineTo(-0.74, 0.96);
    cShape.closePath();
    const cGeo = new THREE.ExtrudeGeometry(cShape, {
      depth: 1.56,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    cGeo.translate(0, 0, -0.78);
    cGeo.rotateY(Math.PI / 2);
    g.add(new THREE.Mesh(cGeo, this.darkGlassMat));

    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.46), this.gunmetalMat);
    scoop.position.set(0, 1.04, -0.34);
    g.add(scoop);

    for (const sx of [-1.06, 1.06]) {
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.62), trim);
      intake.position.set(sx, 0.42, -0.62);
      g.add(intake);
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.52), this.caliperMat);
      ep.position.set(sx, 1.04, -2.06);
      g.add(ep);
    }

    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.2, 0.28), trim);
    diffuser.position.set(0, 0.16, -2.12);
    g.add(diffuser);
    for (const sx of [-0.56, 0.56]) {
      const swan = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.28), this.gunmetalMat);
      swan.position.set(sx, 0.84, -1.96);
      swan.rotation.x = -0.22;
      g.add(swan);
    }
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 0.46), trim);
    wing.position.set(0, 1.06, -2.06);
    wing.rotation.x = 0.12;
    g.add(wing);

    for (const sx of [-0.68, 0.68]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.08), this.warmHeadlightMat);
      hl.position.set(sx, 0.4, 2.16);
      g.add(hl);
    }
    this._addHeadlightCones(g, -0.02, 2.25, 0.68, 4.4);
    this._addBrakeAndReverse(g, 'car', 0, 0.46, -2.21, 1.92, 0.1, true);
    this._addExhaustPair(g, 'car', 0.44, 0.17, -2.44);

    g.position.y = -0.22;
    g.visible = false;
    this.chassisMesh.add(g);
    this.visualGroups.car = g;
    this._createSportWheelSet('car', 0.4, 0.46);
  }

  // =========================================================================
  // VEHICLE 3: TITAN MONSTER TRUCK (Giant 0.72m tires, towering bash power!)
  // =========================================================================
  _buildMonsterTruckVisuals() {
    const m = this.materials;
    const g = new THREE.Group();
    const truckMat = new THREE.MeshMatcapMaterial({
      matcap: createMatcapTexture('#90e0ef', '#0096c7', '#023e8a'),
    });

    // Raised heavy-duty steel frame rails
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.34, 4.05), this.gunmetalMat);
    frame.position.set(0, 0.42, 0);
    frame.castShadow = true;
    g.add(frame);

    // Dual shock tower cross-bars
    for (const sz of [1.45, -1.45]) {
      const axle = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.22), this.gunmetalMat);
      axle.position.set(0, 0.18, sz);
      g.add(axle);
      for (const sx of [-0.72, 0.72]) {
        const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.62, 8), this.caliperMat);
        coil.position.set(sx, 0.46, sz);
        g.add(coil);
      }
    }

    // Towering pickup cab & bed
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.66, 4.18), truckMat);
    lower.position.set(0, 0.94, 0);
    lower.castShadow = true;
    lower.receiveShadow = true;
    g.add(lower);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.16, 4.1), m.cream);
    stripe.position.set(0, 0.88, 0);
    g.add(stripe);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 1.72), truckMat);
    cab.position.set(0, 1.62, 0.34);
    cab.castShadow = true;
    g.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.56, 0.08), this.darkGlassMat);
    windshield.position.set(0, 1.62, 1.2);
    windshield.rotation.x = -0.22;
    g.add(windshield);

    // Rear bed rollbar with 4 floodlights
    for (const sx of [-0.78, 0.78]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.86, 8), this.chromeMat);
      leg.position.set(sx, 1.64, -0.78);
      g.add(leg);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.09, 0.09), this.chromeMat);
    bar.position.set(0, 2.08, -0.78);
    g.add(bar);
    for (let i = -1.5; i <= 1.5; i += 1) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10), this.amberLedMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(i * 0.38, 2.22, -0.74);
      g.add(lamp);
    }

    // Twin vertical chrome exhaust stacks behind cab
    for (const sx of [-0.94, 0.94]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.38, 10), this.chromeMat);
      stack.position.set(sx, 1.78, -0.56);
      stack.castShadow = true;
      g.add(stack);
    }

    // Massive front bash bumper
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.36, 0.4), this.gunmetalMat);
    bumper.position.set(0, 0.72, 2.22);
    bumper.castShadow = true;
    g.add(bumper);

    for (const sx of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.08), this.warmHeadlightMat);
      hl.position.set(sx, 1.0, 2.1);
      g.add(hl);
    }
    this._addBrakeAndReverse(g, 'truck', 0.78, 0.98, -2.11, 0.34, 0.2, false);
    this._addExhaustPair(g, 'truck', 0.56, 0.56, -2.28);

    g.visible = false;
    this.chassisMesh.add(g);
    this.visualGroups.truck = g;
    this._createOffroadWheelSet('truck', 0.72, 0.66, 14, this.amberLedMat, [1, -1, 1, -1]);
  }

  // =========================================================================
  // VEHICLE 4: FORMULA APEX (Open-wheel F1 / drift rocket!)
  // =========================================================================
  _buildF1Visuals() {
    const g = new THREE.Group();
    const f1Mat = new THREE.MeshMatcapMaterial({
      matcap: createMatcapTexture('#ffccd5', '#e63946', '#6a040f'),
    });
    const carbon = this.materials.charcoal;

    // Low-slung monocoque tub + tapered nosecone
    const monoShape = new THREE.Shape();
    monoShape.moveTo(-2.12, 0.14);
    monoShape.lineTo(1.2, 0.14);
    monoShape.lineTo(2.42, 0.18);
    monoShape.lineTo(2.42, 0.28);
    monoShape.lineTo(1.1, 0.44);
    monoShape.lineTo(-1.1, 0.52);
    monoShape.lineTo(-2.12, 0.4);
    monoShape.closePath();

    const monoGeo = new THREE.ExtrudeGeometry(monoShape, {
      depth: 0.76,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    monoGeo.translate(0, 0, -0.38);
    monoGeo.rotateY(Math.PI / 2);
    const mono = new THREE.Mesh(monoGeo, f1Mat);
    mono.castShadow = true;
    g.add(mono);

    // Sculpted sidepods flanking cockpit
    for (const sx of [-0.62, 0.62]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 1.98), f1Mat);
      pod.position.set(sx, 0.3, -0.38);
      pod.castShadow = true;
      g.add(pod);
      const inlet = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.12), carbon);
      inlet.position.set(sx, 0.32, 0.62);
      g.add(inlet);
    }

    // Wide multi-element front wing + endplates
    const fWing = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.07, 0.56), carbon);
    fWing.position.set(0, 0.16, 2.34);
    fWing.castShadow = true;
    g.add(fWing);
    const fFlap = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.05, 0.28), f1Mat);
    fFlap.position.set(0, 0.24, 2.24);
    fFlap.rotation.x = 0.22;
    g.add(fFlap);
    for (const sx of [-1.18, 1.18]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.62), f1Mat);
      ep.position.set(sx, 0.24, 2.34);
      g.add(ep);
    }

    // Exposed suspension wishbones linking monocoque to open wheels
    for (const sz of [1.56, -1.56]) {
      for (const sx of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.1), carbon);
        arm.position.set(sx * 0.68, 0.28, sz);
        g.add(arm);
      }
    }

    // Cockpit, driver helmet & safety Halo
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.88), carbon);
    cockpit.position.set(0, 0.48, 0.12);
    g.add(cockpit);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), this.materials.cream);
    helmet.position.set(0, 0.66, -0.02);
    g.add(helmet);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 6, 14, Math.PI), carbon);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.68, 0.14);
    g.add(halo);

    // Tall airbox & shark fin + DRS rear wing
    const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.88), f1Mat);
    airbox.position.set(0, 0.72, -0.68);
    airbox.castShadow = true;
    g.add(airbox);
    const shark = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.96), carbon);
    shark.position.set(0, 0.74, -1.32);
    g.add(shark);

    const rWing = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.09, 0.5), carbon);
    rWing.position.set(0, 0.98, -2.06);
    rWing.rotation.x = 0.16;
    rWing.castShadow = true;
    g.add(rWing);
    for (const sx of [-0.96, 0.96]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.56), f1Mat);
      ep.position.set(sx, 0.78, -2.06);
      g.add(ep);
    }

    this._addHeadlightCones(g, -0.02, 2.38, 0.68, 4.4);
    this._addBrakeAndReverse(g, 'f1', 0, 0.32, -2.14, 0.24, 0.16, true);
    this._addExhaustPair(g, 'f1', 0.18, 0.26, -2.32);

    g.position.y = -0.18;
    g.visible = false;
    this.chassisMesh.add(g);
    this.visualGroups.f1 = g;
    this._createSportWheelSet('f1', 0.38, 0.52);
  }

  // =========================================================================
  // VEHICLE 5: CYBER WEDGE PICKUP (Brushed stainless futuristic wedge!)
  // =========================================================================
  _buildCyberWedgeVisuals() {
    const g = new THREE.Group();
    const dark = this.materials.charcoal;

    // Iconic angular stainless-steel wedge profile
    const wShape = new THREE.Shape();
    wShape.moveTo(-2.22, 0.2);
    wShape.lineTo(2.24, 0.2);
    wShape.lineTo(2.28, 0.66);
    wShape.lineTo(0.18, 1.56);
    wShape.lineTo(-2.2, 1.06);
    wShape.closePath();

    const wGeo = new THREE.ExtrudeGeometry(wShape, {
      depth: 2.04,
      bevelEnabled: false,
    });
    wGeo.translate(0, 0, -1.02);
    wGeo.rotateY(Math.PI / 2);
    const body = new THREE.Mesh(wGeo, this.steelBodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Side dark armored glass windows
    const glassShape = new THREE.Shape();
    glassShape.moveTo(-0.92, 0.96);
    glassShape.lineTo(1.22, 0.88);
    glassShape.lineTo(0.16, 1.46);
    glassShape.lineTo(-0.88, 1.24);
    glassShape.closePath();
    const gGeo = new THREE.ExtrudeGeometry(glassShape, { depth: 2.08, bevelEnabled: false });
    gGeo.translate(0, 0, -1.04);
    gGeo.rotateY(Math.PI / 2);
    g.add(new THREE.Mesh(gGeo, this.darkGlassMat));

    // Matte-black angular wheel arch fenders & rock bumpers
    for (const sx of [-1.05, 1.05]) {
      for (const sz of [1.44, -1.44]) {
        const arch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 1.08), dark);
        arch.position.set(sx, 0.66, sz);
        g.add(arch);
      }
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 4.38), dark);
      skirt.position.set(sx, 0.26, 0);
      g.add(skirt);
    }

    // Sloped dark ribbed tonneau bed cover
    const tonneau = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 1.88), dark);
    tonneau.position.set(0, 1.32, -1.04);
    tonneau.rotation.x = 0.21;
    g.add(tonneau);

    // Signature full-width ice-cyan front LED bar
    const frontLed = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.09, 0.08), this.cyanLedMat);
    frontLed.position.set(0, 0.68, 2.28);
    g.add(frontLed);
    this._addHeadlightCones(g, -0.06, 2.38, 0.72, 4.6);

    // Signature full-width rear LED tail-light bar
    this._addBrakeAndReverse(g, 'cyber', 0, 1.02, -2.23, 2.02, 0.09, true);
    this._addExhaustPair(g, 'cyber', 0.62, 0.24, -2.38);

    g.position.y = -0.16;
    g.visible = false;
    this.chassisMesh.add(g);
    this.visualGroups.cyber = g;
    this._createOffroadWheelSet('cyber', 0.46, 0.44, 10, this.cyanLedMat, [1, -1, 1, -1]);
  }

  // =========================================================================
  // VEHICLE 6: DUNE SAND RAIL BUGGY (Exposed V8 & bouncy tubular frame!)
  // =========================================================================
  _buildDuneBuggyVisuals() {
    const g = new THREE.Group();
    const sandMat = new THREE.MeshMatcapMaterial({
      matcap: createMatcapTexture('#fff3b0', '#f4a261', '#9c4a1a'),
    });
    const dark = this.materials.charcoal;

    // Low floor pan
    const pan = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.16, 3.24), dark);
    pan.position.set(0, 0.2, 0);
    pan.castShadow = true;
    g.add(pan);

    // Sculpted nose cowling
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 1.24), sandMat);
    nose.position.set(0, 0.42, 1.22);
    nose.rotation.x = 0.2;
    nose.castShadow = true;
    g.add(nose);

    // Dual racing bucket seats
    for (const sx of [-0.36, 0.36]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.44), dark);
      seat.position.set(sx, 0.56, 0.1);
      seat.rotation.x = -0.15;
      g.add(seat);
    }

    // Open tubular desert roll cage
    for (const sx of [-0.66, 0.66]) {
      const side = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.72, 8), sandMat);
      side.rotation.x = Math.PI / 2;
      side.position.set(sx, 1.26, -0.12);
      g.add(side);
      const aP = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.05, 8), sandMat);
      aP.position.set(sx, 0.84, 0.86);
      aP.rotation.x = -0.45;
      g.add(aP);
      const cP = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.24, 8), sandMat);
      cP.position.set(sx, 0.78, -1.24);
      cP.rotation.x = 0.5;
      g.add(cP);
    }
    const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 1.1), sandMat);
    roofPlate.position.set(0, 1.32, -0.12);
    roofPlate.castShadow = true;
    g.add(roofPlate);

    // Exposed rear V8 engine block + twin upright chrome exhaust headers
    const v8 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.54, 0.88), this.gunmetalMat);
    v8.position.set(0, 0.56, -1.16);
    v8.castShadow = true;
    g.add(v8);
    const blower = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.56), this.chromeMat);
    blower.position.set(0, 0.92, -1.12);
    g.add(blower);
    for (const sx of [-0.52, 0.52]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.84, 8), this.chromeMat);
      pipe.position.set(sx, 0.94, -1.46);
      pipe.rotation.x = 0.42;
      g.add(pipe);
    }

    // Twin round desert rally lights on nose
    const hlGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 10);
    hlGeo.rotateX(Math.PI / 2);
    for (const sx of [-0.36, 0.36]) {
      const hl = new THREE.Mesh(hlGeo, this.amberLedMat);
      hl.position.set(sx, 0.66, 1.72);
      g.add(hl);
    }

    // Tall whip flag
    this.buggyFlagPivot.position.set(0.66, 1.24, -0.96);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 1.75, 6), this.gunmetalMat);
    mast.position.y = 0.875;
    this.buggyFlagPivot.add(mast);
    const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.46), new THREE.MeshBasicMaterial({ color: 0xe86a33 }));
    pennant.position.set(0, 1.56, -0.24);
    this.buggyFlagPivot.add(pennant);
    g.add(this.buggyFlagPivot);

    this._addHeadlightCones(g, -0.1, 1.9, 0.48, 3.8);
    this._addBrakeAndReverse(g, 'buggy', 0.46, 0.52, -1.66, 0.28, 0.14, false);
    this._addExhaustPair(g, 'buggy', 0.52, 1.24, -1.78);

    g.visible = false;
    this.chassisMesh.add(g);
    this.visualGroups.buggy = g;
    this._createOffroadWheelSet('buggy', 0.46, 0.46, 10, this.amberLedMat, [1, -1, 1, -1]);
  }

  setVehicleType(type, preserveTransform = true) {
    if (!VEHICLE_TUNING[type]) return;
    const prevType = this.vehicleType;
    this.vehicleType = type;
    if (this.soundEngine && this.soundEngine.setVehicleType) {
      this.soundEngine.setVehicleType(type);
    }
    const tune = VEHICLE_TUNING[type];

    Object.entries(this.visualGroups).forEach(([key, group]) => {
      group.visible = key === type;
    });
    Object.entries(this.wheelSets).forEach(([key, set]) => {
      const vis = key === type;
      for (const w of set) w.visible = vis;
    });

    // Update vehicle mass & center-of-gravity offset
    this.chassisBody.mass = tune.mass;
    if (this.chassisBody.shapeOffsets && this.chassisBody.shapeOffsets[0]) {
      this.chassisBody.shapeOffsets[0].set(0, tune.shapeOffsetY, 0);
    }
    this.chassisBody.updateMassProperties();

    // Update wheel positions, radius & suspension physics per vehicle
    const wheelCoords = [
      { x: tune.trackX, z: tune.wheelZ },
      { x: -tune.trackX, z: tune.wheelZ },
      { x: tune.trackX, z: -tune.wheelZ },
      { x: -tune.trackX, z: -tune.wheelZ },
    ];
    for (let i = 0; i < this.vehicle.wheelInfos.length; i++) {
      const wi = this.vehicle.wheelInfos[i];
      wi.chassisConnectionPointLocal.set(wheelCoords[i].x, tune.wheelY, wheelCoords[i].z);
      wi.suspensionStiffness = tune.suspensionStiffness;
      wi.suspensionRestLength = tune.suspensionRestLength;
      wi.dampingRelaxation = tune.dampingRelaxation;
      wi.dampingCompression = tune.dampingCompression;
      wi.frictionSlip = tune.frictionSlip;
      wi.rollInfluence = tune.rollInfluence;
      wi.radius = tune.wheelRadius;
    }

    if (preserveTransform && prevType !== type) {
      const pos = this.getPosition();
      const fwd = this.getForwardDirection();
      const yaw = Math.atan2(fwd.x, fwd.z);
      // Ensure tall vehicles (e.g., Iron Colossus) always clear the ground on switch
      const safeY = Math.max(pos.y + 0.55, tune.wheelRadius + tune.suspensionRestLength + 0.28);
      this.chassisBody.position.set(pos.x, safeY, pos.z);
      this.chassisBody.velocity.set(0, 0, 0);
      this.chassisBody.angularVelocity.set(0, 0, 0);
      this.chassisBody.quaternion.setFromEuler(0, yaw, 0);
      this.chassisBody.interpolatedPosition.copy(this.chassisBody.position);
      this.chassisBody.interpolatedQuaternion.copy(this.chassisBody.quaternion);
      this.steerAngle = 0;
      this.speed = 0;
      this.absSpeed = 0;
      this.soundEngine.playResetChime();
    }
  }

  cycleVehicle() {
    const idx = VEHICLE_ORDER.indexOf(this.vehicleType);
    const next = VEHICLE_ORDER[(idx + 1) % VEHICLE_ORDER.length];
    this.setVehicleType(next, true);
    return next;
  }

  getVehicleLabel() {
    return VEHICLE_TUNING[this.vehicleType].label;
  }

  getFlameMode() {
    return VEHICLE_TUNING[this.vehicleType].flameMode;
  }

  getExhaustPositions(outA, outB) {
    const pair = this.exhaustAnchors[this.vehicleType] || this.exhaustAnchors.jeep;
    pair.l.getWorldPosition(outA);
    pair.r.getWorldPosition(outB);
  }

  getPosition(target = new THREE.Vector3()) {
    target.set(
      this.chassisBody.position.x,
      this.chassisBody.position.y,
      this.chassisBody.position.z
    );
    return target;
  }

  getForwardDirection(target = new THREE.Vector3()) {
    target.set(0, 0, 1);
    const q = new THREE.Quaternion(
      this.chassisBody.quaternion.x,
      this.chassisBody.quaternion.y,
      this.chassisBody.quaternion.z,
      this.chassisBody.quaternion.w
    );
    return target.applyQuaternion(q).normalize();
  }

  getWheelWorldPosition(index, target = new THREE.Vector3()) {
    const info = this.vehicle.wheelInfos[index];
    if (!info) return target;
    target.set(
      info.worldTransform.position.x,
      info.worldTransform.position.y - info.radius * 0.85,
      info.worldTransform.position.z
    );
    return target;
  }

  hornHop() {
    this.soundEngine.playHorn(this.vehicleType);
    if (this.chassisBody.position.y < 2.6) {
      this.chassisBody.velocity.y = Math.max(this.chassisBody.velocity.y, 5.2);
      this.antennaVelX += 9;
    }
  }

  reset(pos = null, rotY = null) {
    const targetPos = pos || {
      x: this.chassisBody.position.x,
      y: Math.max(this.chassisBody.position.y, 1.35) + 0.55,
      z: this.chassisBody.position.z,
    };

    let targetRotY = rotY;
    if (targetRotY === null) {
      const fwd = this.getForwardDirection();
      targetRotY = Math.atan2(fwd.x, fwd.z);
    }

    this.chassisBody.position.set(targetPos.x, targetPos.y, targetPos.z);
    this.chassisBody.velocity.set(0, 0, 0);
    this.chassisBody.angularVelocity.set(0, 0, 0);
    this.chassisBody.quaternion.setFromEuler(0, targetRotY, 0);
    this.chassisBody.interpolatedPosition.copy(this.chassisBody.position);
    this.chassisBody.interpolatedQuaternion.copy(this.chassisBody.quaternion);

    for (let i = 0; i < 4; i++) {
      this.vehicle.applyEngineForce(0, i);
      this.vehicle.setBrake(0, i);
      this.vehicle.setSteeringValue(0, i);
    }

    this.steerAngle = 0;
    this.speed = 0;
    this.absSpeed = 0;
    this._flipTimer = 0;
    this.chassisMesh.position.set(targetPos.x, targetPos.y, targetPos.z);
    this.chassisMesh.quaternion.setFromEuler(0, targetRotY, 0);
    this.prevVelocity.set(0, 0, 0);
    this.soundEngine.playResetChime();
  }

  applyControls(dt, input) {
    const tune = VEHICLE_TUNING[this.vehicleType];
    const fwd = this.getForwardDirection();
    const vel = this.chassisBody.velocity;
    this.speed = fwd.x * vel.x + fwd.y * vel.y + fwd.z * vel.z;
    this.absSpeed = Math.abs(this.speed);

    // Speed-sensitive steering for razor-sharp low-speed turns & stable high-speed control
    const speedRatio = THREE.MathUtils.clamp(this.absSpeed / 36, 0, 1);
    const dynamicMaxSteer = tune.maxSteer * (1 - speedRatio * 0.32);
    const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const targetSteer = steerInput * dynamicMaxSteer;
    this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, dt * 12);

    this.vehicle.setSteeringValue(this.steerAngle, 0);
    this.vehicle.setSteeringValue(this.steerAngle, 1);

    // Generous boost tank
    const wantsBoost = input.boost && input.forward && this.boostEnergy > 0.03;
    if (wantsBoost) {
      this.isBoosting = true;
      this.boostEnergy = Math.max(0, this.boostEnergy - dt * 0.36);
    } else {
      this.isBoosting = false;
      this.boostEnergy = Math.min(1, this.boostEnergy + dt * 0.28);
    }

    const maxSpeed = this.isBoosting ? tune.boostSpeed : tune.maxSpeed;
    const baseForce = this.isBoosting ? tune.boostForce : tune.baseForce;
    let engineForce = 0;
    let brakeForce = 0;

    this.isDrifting = input.brake;
    this.isBraking = false;
    this.isReversing = false;

    if (input.forward) {
      this.hasMoved = true;
      if (this.speed < -1.0) {
        brakeForce = 42;
        this.isBraking = true;
      } else if (this.speed < maxSpeed) {
        engineForce = -baseForce;
      }
    } else if (input.backward) {
      this.hasMoved = true;
      if (this.speed > 1.0) {
        brakeForce = 42;
        this.isBraking = true;
      } else if (this.speed > -14) {
        engineForce = tune.baseForce * 0.88;
        this.isReversing = true;
      }
    } else {
      brakeForce = 4.6;
    }

    const rearSlip = this.isDrifting ? tune.driftSlip : tune.frictionSlip;
    if (this.isDrifting) {
      this.hasMoved = true;
      this.isBraking = true;
    }
    this.vehicle.wheelInfos[2].frictionSlip = rearSlip;
    this.vehicle.wheelInfos[3].frictionSlip = rearSlip;

    this.vehicle.applyEngineForce(engineForce, 2);
    this.vehicle.applyEngineForce(engineForce, 3);
    this.vehicle.applyEngineForce(engineForce * 0.55, 0);
    this.vehicle.applyEngineForce(engineForce * 0.55, 1);

    this.vehicle.setBrake(brakeForce, 0);
    this.vehicle.setBrake(brakeForce, 1);
    this.vehicle.setBrake(this.isDrifting ? 26 : brakeForce, 2);
    this.vehicle.setBrake(this.isDrifting ? 26 : brakeForce, 3);

    if (this.isBoosting && this.speed < maxSpeed) {
      this.chassisBody.applyLocalForce(
        new CANNON.Vec3(0, 0, tune.extraBoostForce),
        new CANNON.Vec3(0, 0.25, 0)
      );
    }

    // Subtle aerodynamic downforce for GT / F1 / Cyber / Buggy stability at high speed
    if (tune.downforce > 0 && this.absSpeed > 6) {
      const df = tune.downforce * (this.absSpeed * 0.12);
      this.chassisBody.applyLocalForce(
        new CANNON.Vec3(0, -df, 0),
        new CANNON.Vec3(0, 0, 0)
      );
    }

    // Perimeter clamp
    const px = this.chassisBody.position.x;
    const pz = this.chassisBody.position.z;
    if (px < WORLD_BOUNDS.minX) {
      this.chassisBody.position.x = WORLD_BOUNDS.minX;
      this.chassisBody.velocity.x *= -0.3;
    } else if (px > WORLD_BOUNDS.maxX) {
      this.chassisBody.position.x = WORLD_BOUNDS.maxX;
      this.chassisBody.velocity.x *= -0.3;
    }
    if (pz < WORLD_BOUNDS.minZ) {
      this.chassisBody.position.z = WORLD_BOUNDS.minZ;
      this.chassisBody.velocity.z *= -0.3;
    } else if (pz > WORLD_BOUNDS.maxZ) {
      this.chassisBody.position.z = WORLD_BOUNDS.maxZ;
      this.chassisBody.velocity.z *= -0.3;
    }

    // Auto-righting helper if flipped
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(
      new THREE.Quaternion(
        this.chassisBody.quaternion.x,
        this.chassisBody.quaternion.y,
        this.chassisBody.quaternion.z,
        this.chassisBody.quaternion.w
      )
    );
    if (up.y < 0.15 && this.absSpeed < 1.2) {
      this._flipTimer += dt;
      if (this._flipTimer > 1.8) {
        this._flipTimer = 0;
        this.reset();
      }
    } else {
      this._flipTimer = 0;
    }

    this.soundEngine.updateCarSound(
      this.speed,
      this.isBoosting,
      input.forward || input.backward,
      this.vehicleType
    );
  }

  syncVisuals(dt) {
    this.chassisMesh.position.copy(this.chassisBody.interpolatedPosition);
    this.chassisMesh.quaternion.copy(this.chassisBody.interpolatedQuaternion);

    const activeWheels = this.wheelSets[this.vehicleType];
    for (let i = 0; i < this.vehicle.wheelInfos.length; i++) {
      this.vehicle.updateWheelTransform(i);
      const wi = this.vehicle.wheelInfos[i];
      if (activeWheels && activeWheels[i]) {
        activeWheels[i].position.copy(wi.worldTransform.position);
        activeWheels[i].quaternion.copy(wi.worldTransform.quaternion);
      }

      if (this.vehicleType === 'jeep' && this.jeepSuspensionArms[i]) {
        const travel = wi.suspensionRestLength - wi.suspensionLength;
        const { pivot, signX } = this.jeepSuspensionArms[i];
        pivot.rotation.z = signX * THREE.MathUtils.clamp((travel - 0.18) * 0.9, -0.32, 0.32);
      }
    }

    const brakeGlow = this.isBraking ? 2.6 : 0.45;
    for (const mat of this.brakeLightMats[this.vehicleType]) {
      mat.emissiveIntensity = brakeGlow;
    }
    const revGlow = this.isReversing ? 2.2 : 0.0;
    for (const mat of this.reverseLightMats[this.vehicleType]) {
      mat.emissiveIntensity = revGlow;
    }

    if (this.vehicleType === 'jeep' || this.vehicleType === 'buggy') {
      const vel = this.chassisBody.velocity;
      const curVel = new THREE.Vector3(vel.x, vel.y, vel.z);
      const accelWorld = curVel.clone().sub(this.prevVelocity).divideScalar(Math.max(dt, 0.008));
      this.prevVelocity.copy(curVel);

      const invQ = new THREE.Quaternion(
        this.chassisBody.quaternion.x,
        this.chassisBody.quaternion.y,
        this.chassisBody.quaternion.z,
        this.chassisBody.quaternion.w
      ).invert();
      const accelLocal = accelWorld.applyQuaternion(invQ);

      const k = 120;
      const damp = 8.5;
      const targetX = THREE.MathUtils.clamp(-accelLocal.z * 0.022, -0.55, 0.55);
      const targetZ = THREE.MathUtils.clamp(accelLocal.x * 0.022, -0.55, 0.55);

      this.antennaVelX += ((targetX - this.antennaAngleX) * k - this.antennaVelX * damp) * dt;
      this.antennaVelZ += ((targetZ - this.antennaAngleZ) * k - this.antennaVelZ * damp) * dt;
      this.antennaAngleX += this.antennaVelX * dt;
      this.antennaAngleZ += this.antennaVelZ * dt;

      if (this.vehicleType === 'jeep') {
        this.antennaPivot.rotation.x = this.antennaAngleX;
        this.antennaPivot.rotation.z = this.antennaAngleZ;
      } else {
        this.buggyFlagPivot.rotation.x = this.antennaAngleX;
        this.buggyFlagPivot.rotation.z = this.antennaAngleZ;
      }
    }
  }

  update(dt, input) {
    this.applyControls(dt, input);
    this.syncVisuals(dt);
  }
}
