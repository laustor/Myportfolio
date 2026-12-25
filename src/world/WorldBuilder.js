import * as THREE from 'three';
import {
  PROFILE,
  PROJECTS,
  SKILLS,
  CURRENT_FOCUS,
  SOCIALS,
  WORLD_BOUNDS,
} from '../data/portfolioData.js';
import { createSunsetSkyDome, PALETTE } from './Materials.js';
import {
  createGroundTextTexture,
  createHeroMonumentTexture,
  createProjectBillboardTexture,
  createSkillMonolithTexture,
  createFocusBoardTexture,
  createRedbecozTexture,
  createSocialTileTexture,
  createContactBoardTexture,
  createSignBladeTexture,
  createDecalMaterial,
} from './TextAndCanvas.js';
import { InteractivePads } from './InteractivePads.js';
import { PhysicsProps } from './PhysicsProps.js';

/**
 * Expanded seamless open-world desert/sunset map with:
 *  - Zero Credits section (removed completely)
 *  - Audited, spacious, zero-overlap North Plaza, Redbecoz Plaza & Playground
 *  - Studio-grade architectural 3D boards (tiered stone pedestals, layered matte frames, rear struts, ground plates)
 *  - Static physics colliders on EVERY non-dynamic object (boards, cacti, rocks, lamps, arches, signpost, perimeter)
 *  - Texel-snapped directional shadow camera following the car for crisp, pop-free shadows everywhere
 */
export class WorldBuilder {
  constructor(scene, physicsWorld, materials, soundEngine, callbacks) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.materials = materials;
    this.soundEngine = soundEngine;
    this.callbacks = callbacks;

    this.pads = new InteractivePads(scene, soundEngine);
    this.props = new PhysicsProps(scene, physicsWorld, materials);
    this.lanternGlows = [];

    this.sunLight = null;
    this.sunOffset = new THREE.Vector3(-56, 72, 48);
    this.shadowFrustumSize = 68;
    this.shadowMapRes = 2048;

    this.stoneMat = new THREE.MeshStandardMaterial({
      color: 0xb7a697,
      roughness: 0.9,
      metalness: 0.04,
      flatShading: true,
    });
    this.stoneDarkMat = new THREE.MeshStandardMaterial({
      color: 0x5c534c,
      roughness: 0.82,
      metalness: 0.12,
      flatShading: true,
    });
    this.steelMat = new THREE.MeshStandardMaterial({
      color: 0x2a2523,
      roughness: 0.48,
      metalness: 0.55,
      flatShading: true,
    });
  }

  build() {
    this._setupLightingAndSky();
    this._buildTerrainAndRoads();
    this._buildPerimeterBarriers();
    this._buildZone1Spawn();
    this._buildZone2Crossroads();
    this._buildZone3ProjectsAlley();
    this._buildZone4SkillsAndFocus();
    this._buildNorthPlazaHub();
    this._buildContactPlaza();
    this._buildZone5RedbecozAndSocials();
    this._buildZone6Playground();
    this._buildDesertScenery();
    this._buildAmbientDust();
  }

  /**
   * Subtle golden desert dust motes drifting across the warm sunset sky.
   */
  _buildAmbientDust() {
    const count = 180;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 190;
      positions[i * 3 + 1] = 1.2 + Math.random() * 18;
      positions[i * 3 + 2] = -105 + Math.random() * 165;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffdfad,
      size: 0.52,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ambientDust = new THREE.Points(geo, mat);
    this.scene.add(this.ambientDust);
  }

  _setupLightingAndSky() {
    this.scene.fog = new THREE.FogExp2(PALETTE.fog, 0.0044);
    const sky = createSunsetSkyDome();
    sky.scale.setScalar(1.5);
    this.scene.add(sky);

    const hemi = new THREE.HemisphereLight(0xffe4bd, 0x804236, 1.12);
    this.scene.add(hemi);

    // Texel-snapped directional sunlight with rich warm key light
    const sun = new THREE.DirectionalLight(0xffe9c2, 2.0);
    sun.position.copy(this.sunOffset);
    sun.castShadow = true;
    sun.shadow.mapSize.set(this.shadowMapRes, this.shadowMapRes);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 260;
    const d = this.shadowFrustumSize;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.04;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sunLight = sun;

    // Cool-violet dusk sky fill for crisp warm-vs-cool contrast
    const rim = new THREE.DirectionalLight(0x9e8cd4, 0.56);
    rim.position.set(60, 26, -80);
    this.scene.add(rim);
  }

  _buildTerrainAndRoads() {
    // Expanded sand floor (~1.6x–1.8x larger)
    this.materials.sand.map.repeat.set(34, 34);
    const groundGeo = new THREE.PlaneGeometry(600, 600);
    groundGeo.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(groundGeo, this.materials.sand);
    ground.receiveShadow = true;
    this.scene.add(ground);

    const addRoad = (x, z, w, len, rotY = 0, dashed = true) => {
      const g = new THREE.Group();
      g.position.set(x, 0.025, z);
      g.rotation.y = rotY;

      const base = new THREE.Mesh(new THREE.PlaneGeometry(w, len), this.materials.road);
      base.rotation.x = -Math.PI / 2;
      base.receiveShadow = true;
      g.add(base);

      const edgeMat = new THREE.MeshBasicMaterial({
        color: PALETTE.roadEdge,
        opacity: 0.78,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      for (const side of [-1, 1]) {
        const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.22, len), edgeMat);
        edge.rotation.x = -Math.PI / 2;
        edge.position.set(side * (w / 2 - 0.38), 0.018, 0);
        g.add(edge);
      }

      if (dashed) {
        const dashMat = new THREE.MeshBasicMaterial({
          color: PALETTE.roadCenter,
          opacity: 0.88,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const dashCount = Math.floor(len / 5.0);
        for (let i = 0; i < dashCount; i++) {
          const dz = -len / 2 + 2.5 + i * 5.0;
          const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 2.2), dashMat);
          dash.rotation.x = -Math.PI / 2;
          dash.position.set(0, 0.022, dz);
          g.add(dash);
        }
      }

      this.scene.add(g);
    };

    const addHubCircle = (x, z, radius, yOffset = 0.032) => {
      const g = new THREE.Group();
      g.position.set(x, yOffset, z);
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 42),
        this.materials.road
      );
      disc.rotation.x = -Math.PI / 2;
      disc.receiveShadow = true;
      g.add(disc);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius - 0.62, radius - 0.28, 44),
        new THREE.MeshBasicMaterial({
          color: PALETTE.roadEdge,
          opacity: 0.78,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.02;
      g.add(ring);

      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.42, radius * 0.48, 36),
        new THREE.MeshBasicMaterial({
          color: PALETTE.gold,
          opacity: 0.82,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.026;
      g.add(innerRing);

      this.scene.add(g);
    };

    // Main North-South Spine: Spawn (z=30) -> Crossroads (z=-14) -> North Plaza (z=-62)
    addRoad(0, -16, 10.6, 96, 0, true);
    addHubCircle(0, 30, 8.6, 0.034);    // Spawn circle
    addHubCircle(0, -14, 11.2, 0.036);  // Crossroads Hub
    addHubCircle(0, -62, 12.2, 0.036);  // North Plaza central hub

    // West Speedway: Crossroads -> Projects Alley (x=-100)
    addRoad(-52, -14, 10.2, 92, Math.PI / 2, true);
    addHubCircle(-100, -14, 9.2, 0.032);

    // East Speedway: Crossroads -> Skills & Focus (x=96)
    addRoad(50, -14, 10.2, 88, Math.PI / 2, true);
    addHubCircle(96, -14, 9.2, 0.032);

    // North-West Road: North Plaza (0,-62) -> Redbecoz Plaza (-44,-62)
    addRoad(-24, -62, 9.6, 36, Math.PI / 2, true);
    addHubCircle(-44, -62, 14.5, 0.034);

    // North-East Road: North Plaza (0,-62) -> Playground Welcome Apron (26,-62)
    addRoad(18, -62, 9.4, 24, Math.PI / 2, false);

    // North Contact Avenue: North Plaza (0,-62) -> Contact Plaza (0,-96)
    addRoad(0, -81, 9.8, 30, 0, true);
    addHubCircle(0, -96, 13.5, 0.036);
  }

  /**
   * Stylized low sandstone perimeter walls + static physics colliders around WORLD_BOUNDS
   * so the player can never drive off into the void.
   */
  _buildPerimeterBarriers() {
    const { minX, maxX, minZ, maxZ } = WORLD_BOUNDS;
    const widthX = maxX - minX + 4;
    const lengthZ = maxZ - minZ + 4;
    const midX = (minX + maxX) / 2;
    const midZ = (minZ + maxZ) / 2;

    const addWall = (x, z, sx, sz) => {
      // Visual low sandstone curb wall
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(sx, 1.45, sz),
        this.materials.mesaDark
      );
      mesh.position.set(x, 0.725, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(sx + 0.25, 0.26, sz + 0.25),
        this.stoneMat
      );
      cap.position.set(x, 1.54, z);
      cap.receiveShadow = true;
      this.scene.add(cap);

      // Tall solid static physics wall
      this.physicsWorld.addStaticBox({
        size: { x: sx, y: 6.0, z: sz },
        position: { x, y: 3.0, z },
      });
    };

    addWall(midX, minZ - 2, widthX, 2.2); // North
    addWall(midX, maxZ + 2, widthX, 2.2); // South
    addWall(minX - 2, midZ, 2.2, lengthZ); // West
    addWall(maxX + 2, midZ, 2.2, lengthZ); // East
  }

  /**
   * Studio-grade architectural billboard / monolith / stage builder:
   *  - Steel ground mounting plate
   *  - Tiered concrete/stone pedestal
   *  - Layered matte-charcoal metallic frame (outer collar + recessed cavity)
   *  - Terracotta / amber accent trim strips
   *  - Dual angled rear structural steel support struts
   *  - Anti-flicker +0.04 decal face
   *  - Matching static physics collider
   */
  _createStudioBoard({
    x,
    z,
    rotY = 0,
    tiltX = 0.08,
    faceWidth,
    faceHeight,
    elevated = false,
    accentColor = 0xe86a33,
    faceTex,
    depth = 0.56,
  }) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotY;

    const frameW = faceWidth + 0.72;
    const frameH = faceHeight + 0.72;
    const pedW = frameW + 0.8;
    const pedD = 2.15;

    // 1. Steel ground mounting plate (sits flush at y=0)
    const mountPlate = new THREE.Mesh(
      new THREE.BoxGeometry(pedW + 0.6, 0.14, pedD + 0.55),
      this.steelMat
    );
    mountPlate.position.y = 0.07;
    mountPlate.receiveShadow = true;
    group.add(mountPlate);

    // 2. Tiered concrete/stone base pedestal
    const pedLower = new THREE.Mesh(
      new THREE.BoxGeometry(pedW, 0.55, pedD),
      this.stoneDarkMat
    );
    pedLower.position.y = 0.415;
    pedLower.castShadow = true;
    pedLower.receiveShadow = true;
    group.add(pedLower);

    const pedUpper = new THREE.Mesh(
      new THREE.BoxGeometry(frameW + 0.25, 0.36, pedD - 0.45),
      this.stoneMat
    );
    pedUpper.position.y = 0.87;
    pedUpper.castShadow = true;
    pedUpper.receiveShadow = true;
    group.add(pedUpper);

    const boardCenterY = elevated ? 1.05 + 1.5 + frameH / 2 : 1.05 + frameH / 2;

    // 3. Support columns for elevated billboards
    if (elevated) {
      const colOffset = Math.max(2.0, frameW * 0.33);
      for (const side of [-1, 1]) {
        const col = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 2.2, 0.42),
          this.steelMat
        );
        col.position.set(side * colOffset, 1.95, -0.15);
        col.castShadow = true;
        group.add(col);
      }
    }

    // 4. Layered matte-charcoal architectural frame
    const boardPivot = new THREE.Group();
    boardPivot.position.set(0, boardCenterY, 0);
    boardPivot.rotation.x = tiltX;

    // Outer metallic collar
    const outerFrame = new THREE.Mesh(
      new THREE.BoxGeometry(frameW, frameH, depth),
      this.materials.charcoal
    );
    outerFrame.castShadow = true;
    outerFrame.receiveShadow = true;
    boardPivot.add(outerFrame);

    // Recessed matte bezel rim lip
    const bevelMat = new THREE.MeshStandardMaterial({
      color: 0x2f2a27,
      roughness: 0.55,
      metalness: 0.35,
      flatShading: true,
    });
    const innerBack = new THREE.Mesh(
      new THREE.BoxGeometry(faceWidth + 0.24, faceHeight + 0.24, depth + 0.06),
      bevelMat
    );
    boardPivot.add(innerBack);

    // Top + side accent trim strips
    const accentMat = new THREE.MeshBasicMaterial({ color: accentColor });
    const topStrip = new THREE.Mesh(
      new THREE.BoxGeometry(frameW + 0.08, 0.16, depth + 0.12),
      accentMat
    );
    topStrip.position.set(0, frameH / 2 + 0.02, 0.0);
    boardPivot.add(topStrip);

    for (const side of [-1, 1]) {
      const sideTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, frameH * 0.42, depth + 0.1),
        accentMat
      );
      sideTrim.position.set(side * (frameW / 2 + 0.02), frameH * 0.18, 0);
      boardPivot.add(sideTrim);
    }

    // Crisp editorial canvas face (+0.04 normal offset past innerBack front)
    const faceZ = (depth + 0.06) / 2 + 0.04;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(faceWidth, faceHeight),
      createDecalMaterial(faceTex)
    );
    face.position.z = faceZ;
    boardPivot.add(face);

    group.add(boardPivot);

    // 5. Dual angled rear structural steel support struts
    const strutX = Math.max(1.4, frameW * 0.3);
    const strutH = Math.hypot(boardCenterY * 0.72, 1.35);
    const strutAngle = Math.atan2(1.35, boardCenterY * 0.72);
    for (const side of [-1, 1]) {
      const strut = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, strutH, 0.22),
        this.steelMat
      );
      strut.position.set(side * strutX, 0.9 + (boardCenterY * 0.72) / 2 - 0.3, -0.78);
      strut.rotation.x = strutAngle;
      strut.castShadow = true;
      group.add(strut);
    }

    this.scene.add(group);

    // Exact static physics collider covering pedestal + board
    const totalHeight = boardCenterY + frameH / 2 + 0.1;
    this.physicsWorld.addStaticBox({
      size: { x: pedW + 0.2, y: totalHeight, z: pedD + 0.2 },
      position: { x, y: totalHeight / 2, z },
      rotationY: rotY,
    });

    return group;
  }

  _buildZone1Spawn() {
    const instTex = createGroundTextTexture(
      [
        {
          text: 'USE WASD / ARROWS TO DRIVE  ·  SHIFT TO BOOST',
          font: '700 30px "JetBrains Mono", monospace',
          color: '#FAF3E8',
        },
        {
          text: 'SPACE DRIFT  ·  V SWITCH VEHICLE  ·  H HORN  ·  R RESET',
          font: '600 20px "JetBrains Mono", monospace',
          color: '#F4A261',
        },
      ],
      { width: 1200, height: 180, bgColor: 'rgba(28,25,23,0.82)', borderColor: '#3C342E' }
    );
    const instMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(15.2, 2.25),
      createDecalMaterial(instTex, { transparent: true, depthWrite: false })
    );
    instMesh.rotation.x = -Math.PI / 2;
    instMesh.position.set(0, 0.068, 21.2);
    this.scene.add(instMesh);

    // Giant knockable 3D physical letter blocks spelling "AYUSH"
    this.props.buildHeroLetters(11.5);

    // Studio-grade Hero Monument angled cleanly on the west plaza
    this._createStudioBoard({
      x: -18.5,
      z: 14.5,
      rotY: 0.62,
      tiltX: 0.05,
      faceWidth: 11.2,
      faceHeight: 5.6,
      elevated: false,
      accentColor: 0xe86a33,
      faceTex: createHeroMonumentTexture(PROFILE),
    });

    // Dynamic welcome barrels & cones flanking spawn road
    this.props.buildTrafficCones([
      [8.5, 22], [-8.5, 22],
      [9.0, 6], [-9.0, 6],
    ]);
    this.props.buildBarrels([
      [12.5, 16], [13.8, 16.4], [13.1, 15.0],
    ]);
  }

  _buildZone2Crossroads() {
    // 4-Way Architectural Signpost on NE curb island (zero road interference, zero Credits)
    const sx = 10.4;
    const sz = -3.6;
    const group = new THREE.Group();
    group.position.set(sx, 0, sz);

    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.4, 8), this.stoneDarkMat);
    mount.position.y = 0.2;
    mount.castShadow = true;
    mount.receiveShadow = true;
    group.add(mount);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.8, 8), this.steelMat);
    pole.position.y = 3.55;
    pole.castShadow = true;
    group.add(pole);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), this.materials.carGold);
    cap.position.y = 7.05;
    group.add(cap);

    const signs = [
      { label: '← PROJECTS', y: 6.1, rot: 0, accent: '#E86A33' },
      { label: 'SKILLS & FOCUS →', y: 5.15, rot: 0, accent: '#F4A261' },
      { label: '↑ CONTACT (@_initc)', y: 4.2, rot: 0, accent: '#DD2A7B' },
      { label: '↖ REDBECOZ', y: 3.25, rot: Math.PI / 5, accent: '#D94436' },
      { label: 'PLAYGROUND ↗', y: 2.3, rot: -Math.PI / 5, accent: '#F4A261' },
    ];

    for (const s of signs) {
      const tex = createSignBladeTexture(s.label, s.accent);
      const faceMat = createDecalMaterial(tex);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.8, 0.16), this.materials.charcoal);
      blade.position.set(0, s.y, 0);
      blade.rotation.y = s.rot;
      blade.castShadow = true;

      const fPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.74, 0.74), faceMat);
      fPlane.position.z = 0.08 + 0.04;
      blade.add(fPlane);

      const bPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.74, 0.74), faceMat);
      bPlane.position.z = -(0.08 + 0.04);
      bPlane.rotation.y = Math.PI;
      blade.add(bPlane);

      group.add(blade);
    }

    this.scene.add(group);
    this.physicsWorld.addStaticCylinder({
      radiusTop: 0.55,
      radiusBottom: 0.85,
      height: 6.8,
      position: { x: sx, y: 3.4, z: sz },
    });

    // Wide Arch Gates with full clear headroom & solid pillar colliders
    this._buildArchGate(-18, -14, Math.PI / 2, 'PROJECTS', '#E86A33');
    this._buildArchGate(18, -14, Math.PI / 2, 'SKILLS', '#F4A261');
    this._buildArchGate(0, -34, 0, 'NORTH PLAZA', '#E86A33');
  }

  _buildArchGate(x, z, rotY, label, accent) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const spanHalf = 6.2;
    for (const side of [-1, 1]) {
      // Pedestal shoe
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.6, 1.45), this.stoneDarkMat);
      shoe.position.set(side * spanHalf, 0.3, 0);
      shoe.castShadow = true;
      shoe.receiveShadow = true;
      g.add(shoe);

      const p = new THREE.Mesh(new THREE.BoxGeometry(1.05, 6.4, 1.05), this.materials.mesaDark);
      p.position.set(side * spanHalf, 3.6, 0);
      p.castShadow = true;
      p.receiveShadow = true;
      g.add(p);
    }

    const headerTex = createSignBladeTexture(label, accent);
    const headerMat = createDecalMaterial(headerTex);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.55, 1.08), this.materials.charcoal);
    beam.position.set(0, 6.95, 0);
    beam.castShadow = true;

    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(13.1, 1.42), headerMat);
    frontFace.position.z = 0.54 + 0.04;
    beam.add(frontFace);

    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(13.1, 1.42), headerMat);
    backFace.position.z = -(0.54 + 0.04);
    backFace.rotation.y = Math.PI;
    beam.add(backFace);

    g.add(beam);
    this.scene.add(g);

    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    for (const side of [-1, 1]) {
      const lx = side * spanHalf;
      this.physicsWorld.addStaticBox({
        size: { x: 1.4, y: 7.2, z: 1.4 },
        position: { x: x + lx * cosY, y: 3.6, z: z - lx * sinY },
      });
    }
  }

  _buildZone3ProjectsAlley() {
    const titleTex = createGroundTextTexture(
      [{ text: 'PROJECTS', font: '700 62px "Fredoka", sans-serif', color: '#FAF3E8' }],
      { width: 640, height: 128, bgColor: 'rgba(28,25,23,0.78)', borderColor: '#E86A33' }
    );
    const titlePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(9.2, 1.8),
      createDecalMaterial(titleTex, { transparent: true, depthWrite: false })
    );
    titlePlane.rotation.x = -Math.PI / 2;
    titlePlane.position.set(-28, 0.068, -14);
    this.scene.add(titlePlane);

    PROJECTS.forEach((project, idx) => {
      this._createStudioBoard({
        x: project.x,
        z: project.z,
        rotY: 0,
        tiltX: 0.09,
        faceWidth: 11.2,
        faceHeight: 5.6,
        elevated: true,
        accentColor: idx % 2 === 0 ? 0xe86a33 : 0xf4a261,
        faceTex: createProjectBillboardTexture(project, idx),
      });

      this.pads.addPad({
        id: `project-${project.id}`,
        title: project.title,
        x: project.x,
        z: project.padZ,
        radius: 2.8,
        color: idx % 2 === 0 ? 0xe86a33 : 0xf4a261,
        actionLabel: 'Press ENTER or Click to Inspect',
        focusPoint: { x: project.x, y: 4.4, z: project.z },
        onTrigger: () => this.callbacks.openModal('project', project),
      });
    });

    this.props.buildTrafficCones([
      [-44, -8.2], [-64, -8.2], [-84, -8.2],
    ]);
  }

  _buildZone4SkillsAndFocus() {
    // Clean ground entrance paint
    const skTex = createGroundTextTexture(
      [{ text: 'SKILLS', font: '700 62px "Fredoka", sans-serif', color: '#FAF3E8' }],
      { width: 560, height: 128, bgColor: 'rgba(28,25,23,0.78)', borderColor: '#F4A261' }
    );
    const skPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 1.8),
      createDecalMaterial(skTex, { transparent: true, depthWrite: false })
    );
    skPlane.rotation.x = -Math.PI / 2;
    skPlane.position.set(28, 0.068, -14);
    this.scene.add(skPlane);

    SKILLS.forEach((skill, idx) => {
      this._createStudioBoard({
        x: skill.x,
        z: skill.z,
        rotY: 0,
        tiltX: 0.05,
        faceWidth: 5.1,
        faceHeight: 6.8,
        elevated: false,
        accentColor: idx % 2 === 0 ? 0xe86a33 : 0xf4a261,
        faceTex: createSkillMonolithTexture(skill, idx),
        depth: 0.68,
      });

      this.pads.addPad({
        id: `skill-${skill.id}`,
        title: skill.title,
        x: skill.x,
        z: skill.padZ,
        radius: 2.5,
        color: idx % 2 === 0 ? 0xe86a33 : 0xf4a261,
        actionLabel: 'Press ENTER or Click for Stack',
        focusPoint: { x: skill.x, y: 4.2, z: skill.z },
        onTrigger: () => this.callbacks.openModal('skill', skill),
      });
    });

    const f = CURRENT_FOCUS;
    this._createStudioBoard({
      x: f.x,
      z: f.z,
      rotY: Math.PI, // Faces North toward the road
      tiltX: 0.06,
      faceWidth: 11.8,
      faceHeight: 5.9,
      elevated: false,
      accentColor: 0xf4a261,
      faceTex: createFocusBoardTexture(f),
    });

    this.pads.addPad({
      id: 'focus-board',
      title: 'Currently Focused On',
      x: f.x,
      z: f.padZ,
      radius: 2.85,
      color: 0xf4a261,
      actionLabel: 'Press ENTER or Click to View Focus',
      focusPoint: { x: f.x, y: 3.6, z: f.z },
      onTrigger: () => this.callbacks.openModal('focus', f),
    });
  }

  /**
   * Audited, clean, zero-overlap North Plaza central hub at (0, 0, -62).
   */
  _buildNorthPlazaHub() {
    const labelTex = createGroundTextTexture(
      [{ text: 'NORTH PLAZA', font: '700 56px "Fredoka", sans-serif', color: '#FAF3E8' }],
      { width: 820, height: 128, bgColor: 'rgba(28,25,23,0.78)', borderColor: '#F4A261' }
    );
    const labelPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(11.0, 1.72),
      createDecalMaterial(labelTex, { transparent: true, depthWrite: false })
    );
    labelPlane.rotation.x = -Math.PI / 2;
    labelPlane.position.set(0, 0.072, -62);
    this.scene.add(labelPlane);

    // Clean stone curb lanterns outside the driving lane
    const hubLanterns = [
      [-10.8, -50.5], [10.8, -50.5],
      [-10.8, -73.5], [10.8, -73.5],
    ];
    for (const [lx, lz] of hubLanterns) {
      this._buildLantern(lx, lz);
    }

    // Small welcoming barrel clusters cleanly off the asphalt
    this.props.buildBarrels([
      [-13.5, -48], [-14.7, -48.6],
      [13.5, -48], [14.7, -48.6],
    ]);
  }

  /**
   * Dedicated Contact Plaza at (0, 0, -96) featuring an architectural
   * matte-charcoal & terracotta pavilion with Instagram showcase (@_initc).
   */
  _buildContactPlaza() {
    // Entrance ground zone paint
    const entTex = createGroundTextTexture(
      [{ text: 'CONTACT', font: '700 60px "Fredoka", sans-serif', color: '#FAF3E8' }],
      { width: 640, height: 128, bgColor: 'rgba(28,25,23,0.78)', borderColor: '#F58529' }
    );
    const entPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(9.0, 1.78),
      createDecalMaterial(entTex, { transparent: true, depthWrite: false })
    );
    entPlane.rotation.x = -Math.PI / 2;
    entPlane.position.set(0, 0.068, -81);
    this.scene.add(entPlane);

    const px = 0;
    const pz = -107;
    const pav = new THREE.Group();
    pav.position.set(px, 0, pz);

    // Wide stepped stone base terrace
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.36, 6.2), this.stoneDarkMat);
    terrace.position.y = 0.18;
    terrace.receiveShadow = true;
    terrace.castShadow = true;
    pav.add(terrace);

    const innerStep = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.28, 4.8), this.stoneMat);
    innerStep.position.y = 0.5;
    innerStep.receiveShadow = true;
    pav.add(innerStep);

    // Twin architectural colonnade pillars flanking the showcase
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.15, 8.8, 1.15), this.steelMat);
      col.position.set(side * 8.2, 4.9, 0.4);
      col.castShadow = true;
      pav.add(col);

      const accentFin = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 7.6, 1.3),
        new THREE.MeshBasicMaterial({ color: side < 0 ? 0xf58529 : 0xdd2a7b })
      );
      accentFin.position.set(side * 7.56, 4.8, 0.4);
      pav.add(accentFin);

      this.physicsWorld.addStaticBox({
        size: { x: 1.3, y: 9.0, z: 1.3 },
        position: { x: px + side * 8.2, y: 4.5, z: pz + 0.4 },
      });
    }

    // Matte-charcoal cantilevered pavilion canopy roof + warm glow frieze
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(19.8, 0.9, 4.8), this.materials.charcoal);
    canopy.position.set(0, 9.6, 0.3);
    canopy.castShadow = true;
    pav.add(canopy);

    const headerTex = createSignBladeTexture("LET'S CONNECT", '#F58529');
    const headerFace = new THREE.Mesh(
      new THREE.PlaneGeometry(11.6, 1.48),
      createDecalMaterial(headerTex)
    );
    headerFace.position.set(0, 9.6, 2.7 + 0.04);
    pav.add(headerFace);

    this.scene.add(pav);

    // Centerpiece Studio Instagram Monolith inside the pavilion
    this._createStudioBoard({
      x: px,
      z: pz - 0.1,
      rotY: 0,
      tiltX: 0.04,
      faceWidth: 12.6,
      faceHeight: 6.3,
      elevated: false,
      accentColor: 0xf58529,
      faceTex: createContactBoardTexture(PROFILE),
      depth: 0.62,
    });

    // Glowing Interactive Floor Pad
    this.pads.addPad({
      id: 'contact-instagram',
      title: `Connect with ${PROFILE.name} (${PROFILE.instagramDisplay})`,
      promptText: `Connect with ${PROFILE.name} (${PROFILE.instagramDisplay})`,
      x: px,
      z: -94,
      radius: 3.15,
      color: 0xf58529,
      actionLabel: 'Press ENTER or Click to Connect',
      focusPoint: { x: px, y: 4.2, z: pz },
      onTrigger: () => this.callbacks.openModal('contact', PROFILE),
    });

    // Flanking pavilion lanterns
    this._buildLantern(-11.2, -99);
    this._buildLantern(11.2, -99);
  }

  _buildZone5RedbecozAndSocials() {
    // Clean ground entrance paint
    const rbTex = createGroundTextTexture(
      [{ text: 'REDBECOZ', font: '700 58px "Fredoka", sans-serif', color: '#FAF3E8' }],
      { width: 640, height: 124, bgColor: 'rgba(28,25,23,0.78)', borderColor: '#D94436' }
    );
    const rbPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(8.8, 1.7),
      createDecalMaterial(rbTex, { transparent: true, depthWrite: false })
    );
    rbPlane.rotation.x = -Math.PI / 2;
    rbPlane.position.set(-22, 0.068, -62);
    this.scene.add(rbPlane);

    // Redbecoz Studio Stage sitting flush at (-44, 0, -78), clear of plaza road & tiles
    const rx = -44;
    const rz = -78;
    this._createStudioBoard({
      x: rx,
      z: rz,
      rotY: 0,
      tiltX: 0.07,
      faceWidth: 13.6,
      faceHeight: 6.8,
      elevated: false,
      accentColor: 0xd94436,
      faceTex: createRedbecozTexture(PROFILE),
      depth: 0.64,
    });

    this.pads.addPad({
      id: 'redbecoz-stage',
      title: 'YouTube: Redbecoz',
      x: rx,
      z: -69.5,
      radius: 3.1,
      color: 0xd94436,
      actionLabel: 'Press ENTER or Click to Open Channel',
      focusPoint: { x: rx, y: 4.3, z: rz },
      onTrigger: () => this.callbacks.openModal('redbecoz', PROFILE),
    });

    // 3 Social Tiles spaced generously at z=-48, completely clear of the road at z=-62
    SOCIALS.forEach((social) => {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 0.14, 5.2),
        this.materials.charcoal
      );
      base.position.set(social.x, 0.07, social.z);
      base.receiveShadow = true;
      this.scene.add(base);

      const tileTex = createSocialTileTexture(social);
      const tileFace = new THREE.Mesh(
        new THREE.PlaneGeometry(5.04, 5.04),
        createDecalMaterial(tileTex)
      );
      tileFace.rotation.x = -Math.PI / 2;
      tileFace.position.set(social.x, 0.14 + 0.04, social.z);
      tileFace.receiveShadow = true;
      this.scene.add(tileFace);

      this.pads.addPad({
        id: social.id,
        title: `${social.title}: ${social.handle}`,
        x: social.x,
        z: social.z,
        radius: 2.95,
        color: social.iconKey === 'youtube' ? 0xd94436 : 0xe86a33,
        actionLabel: 'Press ENTER or Click to Connect',
        onTrigger: () => this.callbacks.openModal('social', social),
      });
    });

    // Plaza framing lanterns (solid physics posts)
    this._buildLantern(-60, -73);
    this._buildLantern(-28, -73);
  }

  _buildZone6Playground() {
    // Ground title banner cleanly placed on the welcome apron at x=42, z=-52
    const pgTex = createGroundTextTexture(
      [{ text: 'PHYSICS PLAYGROUND', font: '700 48px "Fredoka", sans-serif', color: '#FAF3E8' }],
      { width: 820, height: 120, bgColor: 'rgba(28,25,23,0.78)', borderColor: '#F4A261' }
    );
    const pgPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(12.2, 1.8),
      createDecalMaterial(pgTex, { transparent: true, depthWrite: false })
    );
    pgPlane.rotation.x = -Math.PI / 2;
    pgPlane.position.set(48, 0.068, -50);
    this.scene.add(pgPlane);

    // Bowling Alley centered at (34, -74) — spans z = -63 to -85, completely clear of roads
    this.props.buildBowlingAlley(34, -74);

    // Reset Bowling Pins floor pad cleanly off to the east side of the lane
    this.pads.addPad({
      id: 'reset-bowling',
      title: 'Reset Bowling Pins',
      x: 42.5,
      z: -66.5,
      radius: 2.25,
      color: 0xe86a33,
      actionLabel: 'Drive here to Reset Pins',
      autoTrigger: true,
      onTrigger: () => {
        this.props.resetBowling();
        this.soundEngine.playResetChime();
        if (this.callbacks.showToast) {
          this.callbacks.showToast('Bowling pins reset!');
        }
      },
    });

    // Jump Ramp 1 at (56, -62) launching North through Destructible Brick Wall at (56, -84)
    this.props.buildRamp({ x: 56, z: -62, width: 6.4, length: 10.6, height: 2.45, rotationY: 0 });
    this.props.buildBrickWall(56, -84);

    // Jump Ramp 2 at (74, -80) launching South into Crate Pyramid at (74, -58)
    this.props.buildRamp({ x: 74, z: -80, width: 6.4, length: 10.6, height: 2.55, rotationY: Math.PI });
    this.props.buildCratePyramid(74, -58);

    // Auto-reset pad to rebuild Brick Wall, Crate Pyramid & Barrels anytime!
    this.pads.addPad({
      id: 'reset-playground',
      title: 'Reset Wall & Crates',
      x: 65,
      z: -62,
      radius: 2.3,
      color: 0xf4a261,
      actionLabel: 'Drive here to Rebuild Props',
      autoTrigger: true,
      onTrigger: () => {
        this.props.resetWallAndCrates();
        this.soundEngine.playResetChime();
        if (this.callbacks.showToast) {
          this.callbacks.showToast('Playground wall & crates rebuilt!');
        }
      },
    });

    // Knockable barrels & traffic cones framing the playground
    this.props.buildBarrels([
      [48, -62], [49.3, -62.6], [48.7, -60.9],
      [65, -74], [66.3, -74.2],
      [82, -68], [83.3, -68.4],
    ]);
    this.props.buildTrafficCones([
      [27, -56], [27, -68],
      [48, -56], [65, -56],
      [82, -78], [82, -60],
    ]);
  }

  _buildDesertScenery() {
    // Distant mesas ringing the expanded perimeter horizon
    const mesaPositions = [
      [-148, -110, 28, 22],
      [-92, -148, 34, 26],
      [0, -156, 38, 24],
      [96, -148, 32, 28],
      [152, -104, 30, 21],
      [156, 0, 34, 24],
      [142, 92, 28, 19],
      [-152, -10, 34, 24],
      [-136, 92, 28, 19],
      [0, 128, 36, 20],
    ];

    for (const [mx, mz, r, h] of mesaPositions) {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.62, r, h, 7),
        this.materials.mesa
      );
      m.position.set(mx, h / 2 - 0.5, mz);
      m.rotation.y = Math.random() * Math.PI;
      this.scene.add(m);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.64, r * 0.68, 2.5, 7),
        this.materials.mesaDark
      );
      cap.position.set(mx, h - 1.25, mz);
      cap.rotation.y = m.rotation.y;
      this.scene.add(cap);
    }

    // Desert cacti (every single one has a static physics trunk collider!)
    const cactusCoords = [
      [-28, 32], [22, 32], [26, 16], [-32, 12], [-30, 2],
      [-48, 4], [-72, 2], [-108, -10], [-108, -32],
      [34, 6], [78, 8], [108, -10], [108, -30],
      [-72, -46], [-72, -78], [-22, -88], [18, -94], [-18, -94],
      [96, -54], [96, -86], [28, -96], [-28, 48], [28, 48],
      [-92, 38], [88, 36],
    ];
    for (const [cx, cz] of cactusCoords) {
      this._buildCactus(cx, cz, 0.9 + Math.random() * 0.55);
    }

    // Desert boulders (every single one has a static physics collider!)
    const rockCoords = [
      [-18, 40], [18, 40], [-42, -38], [24, -38], [94, -70],
      [-64, -92], [44, -94], [-22, -108], [22, -108], [42, 16], [-42, 24],
      [-94, -44], [98, 22], [-96, 16],
    ];
    for (const [rx, rz] of rockCoords) {
      const s = 0.95 + Math.random() * 1.15;
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(s, 0),
        this.materials.rock
      );
      rock.position.set(rx, s * 0.48, rz);
      rock.scale.set(1.2, 0.78, 1.0);
      rock.rotation.set(Math.random(), Math.random(), Math.random());
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.scene.add(rock);

      this.physicsWorld.addStaticCylinder({
        radiusTop: s * 0.85,
        radiusBottom: s * 1.05,
        height: s * 1.2,
        position: { x: rx, y: s * 0.6, z: rz },
      });
    }

    // Stylized low-poly desert agave rosettes adding natural ground detail
    const agaveCoords = [
      [-14, 24], [14, 24], [-26, -6], [26, -6], [-62, -4], [62, -4],
      [-24, -48], [24, -48], [-15, -88], [15, -88], [-64, -68], [86, -66],
    ];
    const agaveMat = new THREE.MeshStandardMaterial({
      color: 0x5c9674,
      roughness: 0.78,
      flatShading: true,
    });
    for (const [ax, az] of agaveCoords) {
      const g = new THREE.Group();
      g.position.set(ax, 0, az);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.05, 5), agaveMat);
        leaf.position.set(Math.sin(ang) * 0.34, 0.42, Math.cos(ang) * 0.34);
        leaf.rotation.x = 0.55;
        leaf.rotation.y = ang;
        leaf.castShadow = true;
        g.add(leaf);
      }
      this.scene.add(g);
    }

    // Glowing roadside bollards lining main avenues (solid compact colliders, clear of AYUSH blocks)
    const bollardCoords = [
      [-11.5, 22], [11.5, 22], [-9.5, 2], [9.5, 2],
      [-6.8, -42], [6.8, -42], [-6.8, -76], [6.8, -76],
      [-44, -21], [-64, -21], [-84, -21],
      [42, -21], [58, -21], [74, -21],
    ];
    for (const [bx, bz] of bollardCoords) {
      this._buildBollard(bx, bz);
    }

    // Roadway lantern posts (every single one has a static physics post collider!)
    const lanternCoords = [
      [-8.5, 34], [8.5, 34],
      [-10.5, -26], [10.5, -26],
      [-28, -21], [-88, -21],
      [28, -21], [88, -21],
    ];
    for (const [lx, lz] of lanternCoords) {
      this._buildLantern(lx, lz);
    }
  }

  _buildBollard(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.17, 0.95, 8),
      this.steelMat
    );
    post.position.y = 0.475;
    post.castShadow = true;
    g.add(post);

    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.155, 0.14, 8),
      new THREE.MeshBasicMaterial({ color: 0xf4a261 })
    );
    ring.position.y = 0.78;
    g.add(ring);

    this.scene.add(g);
    this.physicsWorld.addStaticCylinder({
      radiusTop: 0.2,
      radiusBottom: 0.22,
      height: 1.0,
      position: { x, y: 0.5, z },
    });
  }

  _buildCactus(x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 3.2, 7),
      this.materials.cactus
    );
    trunk.position.y = 1.6;
    trunk.castShadow = true;
    g.add(trunk);

    const armL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.22, 1.3, 6),
      this.materials.cactus
    );
    armL.position.set(-0.62, 2.1, 0);
    armL.rotation.z = 0.35;
    armL.castShadow = true;
    g.add(armL);

    const armR = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.22, 1.15, 6),
      this.materials.cactus
    );
    armR.position.set(0.58, 1.65, 0);
    armR.rotation.z = -0.35;
    armR.castShadow = true;
    g.add(armR);

    this.scene.add(g);
    this.physicsWorld.addStaticCylinder({
      radiusTop: 0.44 * scale,
      radiusBottom: 0.5 * scale,
      height: 3.2 * scale,
      position: { x, y: 1.6 * scale, z },
    });
  }

  _buildLantern(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.32, 0.65),
      this.stoneDarkMat
    );
    shoe.position.y = 0.16;
    shoe.castShadow = true;
    shoe.receiveShadow = true;
    g.add(shoe);

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.14, 3.2, 6),
      this.steelMat
    );
    post.position.y = 1.72;
    post.castShadow = true;
    g.add(post);

    const bulb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.3, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    bulb.position.y = 3.45;
    g.add(bulb);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.28, 6), this.steelMat);
    cap.position.y = 3.74;
    g.add(cap);

    this.scene.add(g);
    this.lanternGlows.push(bulb);

    // Solid static physics collider so car never ghosts through lamp posts
    this.physicsWorld.addStaticCylinder({
      radiusTop: 0.24,
      radiusBottom: 0.36,
      height: 3.6,
      position: { x, y: 1.8, z },
    });
  }

  update(dt, carPos) {
    // Keep directional shadow camera centered around the car snapped to texel increments
    // so shadows stay rock-solid and never clip, swim, or pop at high speed.
    if (this.sunLight) {
      const worldUnitsPerTexel = (this.shadowFrustumSize * 2) / this.shadowMapRes;
      const snapX = Math.round(carPos.x / worldUnitsPerTexel) * worldUnitsPerTexel;
      const snapZ = Math.round(carPos.z / worldUnitsPerTexel) * worldUnitsPerTexel;
      this.sunLight.target.position.set(snapX, 0, snapZ);
      this.sunLight.position.set(
        snapX + this.sunOffset.x,
        this.sunOffset.y,
        snapZ + this.sunOffset.z
      );
      this.sunLight.target.updateMatrixWorld();
    }

    const t = performance.now() * 0.0025;
    for (let i = 0; i < this.lanternGlows.length; i++) {
      this.lanternGlows[i].rotation.y = t + i * 0.6;
    }

    // Animate glowing stunt ramp arrows flowing upward toward the launch lip
    if (this.materials.ramp && this.materials.ramp.map) {
      this.materials.ramp.map.offset.y = (this.materials.ramp.map.offset.y - dt * 0.72) % 1;
    }

    // Gentle drift for ambient golden sunset dust motes
    if (this.ambientDust) {
      this.ambientDust.rotation.y += dt * 0.008;
      this.ambientDust.position.y = Math.sin(t * 0.35) * 0.65;
    }

    return this.pads.update(dt, carPos);
  }
}
