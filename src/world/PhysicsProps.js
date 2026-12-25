import * as THREE from 'three';
import * as CANNON from 'cannon-es';

/**
 * Audited, bug-free dynamic & interactive physics props:
 *  - Giant knockable compound-shape 3D letter blocks spelling "AYUSH"
 *  - Bowling Alley (giant ball + 10 lively pins + instant visual+physics reset)
 *  - 2 angled stunt jump ramps with flush entry & solid back-lip collision
 *  - Symmetrical destructible terracotta brick wall with clean spacing + reset
 *  - Stacked wooden crate pyramid with clean spacing + reset
 *  - Knockable traffic cones & industrial desert barrels
 */

const LETTER_GRIDS = {
  A: ['01110', '10001', '11111', '10001', '10001'],
  Y: ['10001', '01010', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '01110'],
  S: ['01111', '10000', '01110', '00001', '11110'],
  H: ['10001', '10001', '11111', '10001', '10001'],
};

export class PhysicsProps {
  constructor(scene, physicsWorld, materials) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.materials = materials;

    this.letterBodies = [];
    this.bowlingPins = [];
    this.bowlingBall = null;
    this.wallBricks = [];
    this.crateBodies = [];
    this.barrels = [];
    this.ramps = [];
  }

  buildHeroLetters(centerZ = 11.5) {
    const letters = ['A', 'Y', 'U', 'S', 'H'];
    const colors = [0xff8c42, 0xffbe0b, 0x2ec4b6, 0xef476f, 0x7c5cff];
    const spacing = 4.35;
    const startX = -((letters.length - 1) * spacing) / 2;

    const unit = 0.6;
    const depth = 0.95;
    const halfUnit = unit / 2;
    const halfDepth = depth / 2;
    const boxGeo = new THREE.BoxGeometry(unit * 0.98, unit * 0.98, depth);

    letters.forEach((ch, idx) => {
      const grid = LETTER_GRIDS[ch];
      const mat = new THREE.MeshStandardMaterial({
        color: colors[idx],
        roughness: 0.42,
        metalness: 0.08,
        flatShading: true,
      });

      const group = new THREE.Group();
      const body = new CANNON.Body({
        mass: 32,
        material: this.physicsWorld.propMaterial,
        linearDamping: 0.12,
        angularDamping: 0.24,
      });

      const rows = grid.length;
      const cols = grid[0].length;
      const offsetX = -((cols - 1) * unit) / 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c] !== '1') continue;
          const lx = offsetX + c * unit;
          const ly = (rows - 1 - r) * unit - ((rows - 1) * unit) / 2;
          const mesh = new THREE.Mesh(boxGeo, mat);
          mesh.position.set(lx, ly, 0);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          group.add(mesh);

          body.addShape(
            new CANNON.Box(new CANNON.Vec3(halfUnit, halfUnit, halfDepth)),
            new CANNON.Vec3(lx, ly, 0)
          );
        }
      }

      const startPos = new THREE.Vector3(startX + idx * spacing, (rows * unit) / 2 + 0.03, centerZ);
      body.position.set(startPos.x, startPos.y, startPos.z);
      body.sleep();

      this.scene.add(group);
      this.physicsWorld.registerDynamic(group, body);
      this.letterBodies.push({ body, mesh: group, home: startPos.clone() });
    });
  }

  buildBowlingAlley(originX = 34, originZ = -74) {
    // Lane visual strip elevated slightly with polygonOffset (zero z-fighting)
    const laneGeo = new THREE.PlaneGeometry(5.8, 22);
    laneGeo.rotateX(-Math.PI / 2);
    const laneMesh = new THREE.Mesh(laneGeo, this.materials.lane);
    laneMesh.position.set(originX, 0.04, originZ);
    laneMesh.receiveShadow = true;
    this.scene.add(laneMesh);

    // Side rails (low curbs matching lane edge)
    const railGeo = new THREE.BoxGeometry(0.36, 0.34, 22);
    const railMat = this.materials.charcoal;
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(originX + side * 3.08, 0.17, originZ);
      rail.castShadow = true;
      rail.receiveShadow = true;
      this.scene.add(rail);
      this.physicsWorld.addStaticBox({
        size: { x: 0.36, y: 0.34, z: 22 },
        position: { x: originX + side * 3.08, y: 0.17, z: originZ },
      });
    }

    // Back bumper wall behind pins
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(6.52, 1.5, 0.55),
      this.materials.mesaDark
    );
    backWall.position.set(originX, 0.75, originZ - 11.25);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    this.scene.add(backWall);
    this.physicsWorld.addStaticBox({
      size: { x: 6.52, y: 1.5, z: 0.55 },
      position: { x: originX, y: 0.75, z: originZ - 11.25 },
    });

    // Giant Bowling Ball (slightly heavier for thrilling pin scatter!)
    const ballRadius = 1.05;
    const ballGeo = new THREE.SphereGeometry(ballRadius, 20, 16);
    const ballMat = new THREE.MeshStandardMaterial({
      color: 0x262030,
      roughness: 0.2,
      metalness: 0.38,
      flatShading: true,
    });
    const ballMesh = new THREE.Mesh(ballGeo, ballMat);
    ballMesh.castShadow = true;
    ballMesh.receiveShadow = true;

    const dotGeo = new THREE.SphereGeometry(0.12, 8, 6);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xe86a33 });
    [
      [0, 0.96, 0.35],
      [0.24, 0.94, 0.28],
      [-0.24, 0.94, 0.28],
    ].forEach(([dx, dy, dz]) => {
      const d = new THREE.Mesh(dotGeo, dotMat);
      d.position.set(dx, dy, dz);
      ballMesh.add(d);
    });

    const ballHome = { x: originX, y: ballRadius + 0.03, z: originZ + 7.2 };
    const ballBody = new CANNON.Body({
      mass: 26,
      material: this.physicsWorld.propMaterial,
      shape: new CANNON.Sphere(ballRadius),
      linearDamping: 0.06,
      angularDamping: 0.06,
    });
    ballBody.position.set(ballHome.x, ballHome.y, ballHome.z);
    this.scene.add(ballMesh);
    this.physicsWorld.registerDynamic(ballMesh, ballBody);
    this.bowlingBall = { body: ballBody, mesh: ballMesh, home: ballHome };

    // 10 Bowling Pins in crisp triangle formation (lighter mass so strikes explode!)
    const pinHeight = 1.75;
    const pinBaseMat = new THREE.MeshStandardMaterial({
      color: 0xfbf4ec,
      roughness: 0.32,
      flatShading: true,
    });
    const pinStripeMat = new THREE.MeshStandardMaterial({
      color: 0xd94436,
      roughness: 0.32,
      flatShading: true,
    });

    const rowSpacing = 1.22;
    const colSpacing = 1.28;
    const frontPinZ = originZ - 4.8;

    for (let row = 0; row < 4; row++) {
      const count = row + 1;
      for (let col = 0; col < count; col++) {
        const px = originX + (col - (count - 1) / 2) * colSpacing;
        const pz = frontPinZ - row * rowSpacing;

        const pinGroup = new THREE.Group();
        const lower = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.34, 0.9, 10),
          pinBaseMat
        );
        lower.position.y = -0.35;
        lower.castShadow = true;
        pinGroup.add(lower);

        const stripe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.21, 0.25, 0.26, 10),
          pinStripeMat
        );
        stripe.position.y = 0.22;
        pinGroup.add(stripe);

        const neck = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.21, 0.36, 10),
          pinBaseMat
        );
        neck.position.y = 0.5;
        neck.castShadow = true;
        pinGroup.add(neck);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), pinBaseMat);
        head.position.y = 0.72;
        head.castShadow = true;
        pinGroup.add(head);

        const pinHome = { x: px, y: pinHeight / 2 + 0.02, z: pz };
        const pinBody = new CANNON.Body({
          mass: 2.2,
          material: this.physicsWorld.propMaterial,
          shape: new CANNON.Box(new CANNON.Vec3(0.26, pinHeight / 2, 0.26)),
          linearDamping: 0.08,
          angularDamping: 0.14,
        });
        pinBody.position.set(pinHome.x, pinHome.y, pinHome.z);
        pinBody.sleep();

        this.scene.add(pinGroup);
        this.physicsWorld.registerDynamic(pinGroup, pinBody);
        this.bowlingPins.push({ body: pinBody, mesh: pinGroup, home: pinHome });
      }
    }
  }

  resetBowling() {
    if (this.bowlingBall) {
      this.physicsWorld.resetDynamicBody(
        this.bowlingBall.body,
        this.bowlingBall.mesh,
        this.bowlingBall.home
      );
      this.bowlingBall.body.wakeUp();
    }
    for (const p of this.bowlingPins) {
      this.physicsWorld.resetDynamicBody(p.body, p.mesh, p.home);
      p.body.sleep();
    }
  }

  resetWallAndCrates() {
    for (const b of this.wallBricks) {
      this.physicsWorld.resetDynamicBody(b.body, b.mesh, b.home);
      b.body.sleep();
    }
    for (const c of this.crateBodies) {
      this.physicsWorld.resetDynamicBody(c.body, c.mesh, c.home);
      c.body.sleep();
    }
    for (const br of this.barrels) {
      this.physicsWorld.resetDynamicBody(br.body, br.mesh, br.home);
      br.body.sleep();
    }
  }

  buildRamp({ x, z, width = 6.4, length = 10.6, height = 2.45, rotationY = 0 }) {
    const slopeAngle = Math.atan2(height, length);
    const slopeLen = Math.hypot(length, height);

    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotationY;

    const shape = new THREE.Shape();
    shape.moveTo(-length / 2, 0);
    shape.lineTo(length / 2, 0);
    shape.lineTo(length / 2, height);
    shape.closePath();

    const wedgeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: width,
      bevelEnabled: false,
    });
    wedgeGeo.translate(0, 0, -width / 2);
    wedgeGeo.rotateY(Math.PI / 2);

    const sideMesh = new THREE.Mesh(wedgeGeo, this.materials.charcoal);
    sideMesh.castShadow = true;
    sideMesh.receiveShadow = true;
    group.add(sideMesh);

    // Animated glowing arrow chevron deck
    const deckGeo = new THREE.PlaneGeometry(width - 0.36, slopeLen);
    const deck = new THREE.Mesh(deckGeo, this.materials.ramp);
    deck.rotation.x = -Math.PI / 2 + slopeAngle;
    deck.position.set(0, height / 2 + 0.05, 0);
    deck.receiveShadow = true;
    group.add(deck);

    // Glowing terracotta-gold side safety rails so stunt ramps pop dramatically!
    const railMat = new THREE.MeshBasicMaterial({ color: 0xffb703 });
    const railGeo = new THREE.BoxGeometry(0.18, 0.28, slopeLen);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.rotation.x = slopeAngle;
      rail.position.set(side * (width / 2 - 0.09), height / 2 + 0.12, 0);
      group.add(rail);
    }

    // Glowing launch lip strip at the very top edge
    const lipBar = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.12, 0.14, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xff6b35 })
    );
    lipBar.position.set(0, height + 0.04, -length / 2 + 0.12);
    group.add(lipBar);

    this.scene.add(group);

    // Ultra-slick smooth physics slab sunk slightly (-0.11m) at entry so bumper NEVER snags
    const halfThick = 0.24;
    const centerY = height / 2 - halfThick * Math.cos(slopeAngle) - 0.11;
    const slabBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      material: this.physicsWorld.rampMaterial,
      shape: new CANNON.Box(new CANNON.Vec3(width / 2, halfThick, slopeLen / 2)),
    });
    slabBody.position.set(x, centerY, z);
    const qYaw = new CANNON.Quaternion().setFromEuler(0, rotationY, 0);
    const qPitch = new CANNON.Quaternion().setFromEuler(slopeAngle, 0, 0);
    slabBody.quaternion = qYaw.mult(qPitch);
    this.physicsWorld.world.addBody(slabBody);

    // Solid back wall under the high lip (shifted slightly inside so lip never snags top)
    const backDistZ = -length / 2 + 0.35;
    const cosY = Math.cos(rotationY);
    const sinY = Math.sin(rotationY);
    this.physicsWorld.addStaticBox({
      size: { x: width, y: height - 0.24, z: 0.55 },
      position: {
        x: x + backDistZ * sinY,
        y: (height - 0.24) / 2,
        z: z + backDistZ * cosY,
      },
      rotationY,
    });

    // Save launch zone metadata (high lip world position + launch direction)
    const lipLocalZ = -length / 2 + 1.8;
    const dirX = -sinY;
    const dirZ = -cosY;
    this.ramps.push({
      lipX: x + lipLocalZ * sinY,
      lipZ: z + lipLocalZ * cosY,
      dirX,
      dirZ,
      radius: width * 0.52,
      height,
      cooldown: 0,
    });
  }

  /**
   * Checks if the active vehicle hits a stunt ramp lip at speed and launches it high!
   */
  checkRampLaunch(dt, car, soundEngine, showToast) {
    const pos = car.chassisBody.position;
    const vel = car.chassisBody.velocity;
    for (const r of this.ramps) {
      if (r.cooldown > 0) r.cooldown -= dt;
      if (r.cooldown > 0) continue;

      const dx = pos.x - r.lipX;
      const dz = pos.z - r.lipZ;
      const distSq = dx * dx + dz * dz;
      if (distSq > r.radius * r.radius) continue;

      // Only trigger when climbing up the ramp in the forward launch direction
      const forwardSpeed = vel.x * r.dirX + vel.z * r.dirZ;
      if (forwardSpeed > 6.5 && pos.y > 0.7) {
        r.cooldown = 1.1;
        const power = THREE.MathUtils.clamp(forwardSpeed / 18, 0.75, 1.55);
        vel.y = Math.max(vel.y, 12.8 * power);
        vel.x += r.dirX * (8.5 * power);
        vel.z += r.dirZ * (8.5 * power);
        if (soundEngine && soundEngine.playStuntLaunch) {
          soundEngine.playStuntLaunch();
        }
        if (showToast) {
          showToast('STUNT JUMP! AIRTIME!');
        }
      }
    }
  }

  /**
   * Symmetrical destructible terracotta brick wall with clean gaps (zero self-explosion!)
   */
  buildBrickWall(centerX = 56, centerZ = -82) {
    const bw = 1.62;
    const bh = 0.86;
    const bd = 0.74;
    const gapX = 0.06;
    const gapY = 0.015;
    const rows = 4;
    const cols = 6;
    const geo = new THREE.BoxGeometry(bw, bh, bd);
    const matA = new THREE.MeshStandardMaterial({
      color: 0xd96b43,
      roughness: 0.72,
      flatShading: true,
    });
    const matB = new THREE.MeshStandardMaterial({
      color: 0xf4a261,
      roughness: 0.72,
      flatShading: true,
    });

    for (let r = 0; r < rows; r++) {
      // Symmetrical running bond stagger
      const stagger = r % 2 === 0 ? -bw * 0.22 : bw * 0.22;
      for (let c = 0; c < cols; c++) {
        const px = centerX + (c - (cols - 1) / 2) * (bw + gapX) + stagger;
        const py = bh / 2 + r * (bh + gapY) + 0.01;
        const mesh = new THREE.Mesh(geo, (r + c) % 2 === 0 ? matA : matB);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const home = { x: px, y: py, z: centerZ };
        const body = new CANNON.Body({
          mass: 3.8,
          material: this.physicsWorld.propMaterial,
          shape: new CANNON.Box(new CANNON.Vec3(bw / 2, bh / 2, bd / 2)),
          linearDamping: 0.1,
          angularDamping: 0.18,
        });
        body.position.set(px, py, centerZ);
        body.sleep();

        this.scene.add(mesh);
        this.physicsWorld.registerDynamic(mesh, body);
        this.wallBricks.push({ body, mesh, home });
      }
    }
  }

  /**
   * Stacked wooden crate pyramid with clean settle gaps + instant reset.
   */
  buildCratePyramid(centerX = 74, centerZ = -60) {
    const size = 1.28;
    const gapX = 0.08;
    const gapY = 0.02;
    const geo = new THREE.BoxGeometry(size, size, size);
    const levels = 3;

    for (let row = 0; row < levels; row++) {
      const count = levels - row;
      for (let col = 0; col < count; col++) {
        const px = centerX + (col - (count - 1) / 2) * (size + gapX);
        const py = size / 2 + row * (size + gapY) + 0.01;
        const mesh = new THREE.Mesh(geo, this.materials.crate);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const home = { x: px, y: py, z: centerZ };
        const body = new CANNON.Body({
          mass: 5.5,
          material: this.physicsWorld.propMaterial,
          shape: new CANNON.Box(new CANNON.Vec3(size / 2, size / 2, size / 2)),
          linearDamping: 0.1,
          angularDamping: 0.18,
        });
        body.position.set(px, py, centerZ);
        body.sleep();

        this.scene.add(mesh);
        this.physicsWorld.registerDynamic(mesh, body);
        this.crateBodies.push({ body, mesh, home });
      }
    }
  }

  buildTrafficCones(positions) {
    const coneMat = new THREE.MeshStandardMaterial({
      color: 0xff6b35,
      roughness: 0.55,
      flatShading: true,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.5,
      flatShading: true,
    });
    const baseMat = this.materials.charcoal;

    for (const [x, z] of positions) {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.68), baseMat);
      base.position.y = -0.34;
      base.castShadow = true;
      g.add(base);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.78, 8), coneMat);
      cone.position.y = 0.08;
      cone.castShadow = true;
      g.add(cone);

      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.14, 8), stripeMat);
      ring.position.y = 0.16;
      g.add(ring);

      const body = new CANNON.Body({
        mass: 1.8,
        material: this.physicsWorld.propMaterial,
        shape: new CANNON.Box(new CANNON.Vec3(0.32, 0.41, 0.32)),
        linearDamping: 0.14,
        angularDamping: 0.2,
      });
      body.position.set(x, 0.43, z);
      body.sleep();

      this.scene.add(g);
      this.physicsWorld.registerDynamic(g, body);
    }
  }

  buildBarrels(positions) {
    const bodyMatA = new THREE.MeshStandardMaterial({
      color: 0xe86a33,
      roughness: 0.52,
      metalness: 0.25,
      flatShading: true,
    });
    const bodyMatB = new THREE.MeshStandardMaterial({
      color: 0x3b3532,
      roughness: 0.58,
      metalness: 0.3,
      flatShading: true,
    });
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0xfaf3e8,
      roughness: 0.5,
      flatShading: true,
    });

    positions.forEach(([x, z], idx) => {
      const g = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.46, 1.18, 12),
        idx % 2 === 0 ? bodyMatA : bodyMatB
      );
      cyl.castShadow = true;
      cyl.receiveShadow = true;
      g.add(cyl);

      const bandTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.12, 12),
        bandMat
      );
      bandTop.position.y = 0.26;
      g.add(bandTop);

      const bandBot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.12, 12),
        bandMat
      );
      bandBot.position.y = -0.26;
      g.add(bandBot);

      const home = { x, y: 0.61, z };
      const body = new CANNON.Body({
        mass: 4.5,
        material: this.physicsWorld.propMaterial,
        shape: new CANNON.Cylinder(0.46, 0.46, 1.18, 10),
        linearDamping: 0.12,
        angularDamping: 0.18,
      });
      body.position.set(home.x, home.y, home.z);
      body.sleep();

      this.scene.add(g);
      this.physicsWorld.registerDynamic(g, body);
      this.barrels.push({ body, mesh: g, home });
    });
  }
}
