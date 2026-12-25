import * as THREE from 'three';
import { createSoftParticleTexture } from '../world/Materials.js';

/**
 * Lightweight pooled VFX for the car:
 *  - Warm sand dust puffs behind rear wheels when moving
 *  - Vibrant turbo boost flames/sparks when boosting
 *  - Fading tire skid marks on the ground during drifts
 */
export class CarVFX {
  constructor(scene) {
    this.scene = scene;
    this.particleTex = createSoftParticleTexture();

    // Dust pool
    this.dustPool = [];
    this.dustTimer = 0;
    const dustGeo = new THREE.PlaneGeometry(0.95, 0.95);
    for (let i = 0; i < 42; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.particleTex,
        color: 0xf4cfb0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(dustGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.dustPool.push({
        mesh,
        vel: new THREE.Vector3(),
        age: 0,
        life: 0,
        startScale: 0.4,
        endScale: 1.6,
        active: false,
      });
    }

    // Boost flame pool
    this.flamePool = [];
    this.flameTimer = 0;
    const flameGeo = new THREE.PlaneGeometry(0.5, 0.5);
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.particleTex,
        color: 0xffbe0b,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(flameGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.flamePool.push({
        mesh,
        vel: new THREE.Vector3(),
        age: 0,
        life: 0,
        active: false,
      });
    }

    // Skid mark pool
    this.skidPool = [];
    this.skidIdx = 0;
    this.skidTimer = 0;
    const skidGeo = new THREE.PlaneGeometry(0.42, 0.9);
    skidGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 90; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x2a1f1c,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const mesh = new THREE.Mesh(skidGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.skidPool.push({ mesh, age: 0, life: 6.0, active: false });
    }

    this._tmpA = new THREE.Vector3();
    this._tmpB = new THREE.Vector3();
    this._fwd = new THREE.Vector3();
  }

  _spawnDust(pos, speed) {
    const p = this.dustPool.find((d) => !d.active);
    if (!p) return;
    p.active = true;
    p.age = 0;
    p.life = 0.55 + Math.random() * 0.35;
    p.startScale = 0.45;
    p.endScale = 1.45 + Math.min(speed / 22, 0.9);
    p.mesh.visible = true;
    p.mesh.position.copy(pos);
    p.mesh.position.y = Math.max(0.22, pos.y + 0.14);
    p.mesh.position.x += (Math.random() - 0.5) * 0.25;
    p.mesh.position.z += (Math.random() - 0.5) * 0.25;
    p.vel.set(
      (Math.random() - 0.5) * 1.4,
      0.8 + Math.random() * 1.1,
      (Math.random() - 0.5) * 1.4
    );
  }

  _spawnFlame(pos, backDir, flameMode = 'warm') {
    const p = this.flamePool.find((d) => !d.active);
    if (!p) return;
    p.active = true;
    p.age = 0;
    const isFast = flameMode === 'blueOrange' || flameMode === 'cyan';
    p.life = isFast ? 0.24 + Math.random() * 0.1 : 0.2 + Math.random() * 0.1;
    p.mesh.visible = true;
    p.mesh.position.copy(pos);
    if (flameMode === 'blueOrange') {
      p.mesh.material.color.setHex(Math.random() > 0.42 ? 0x38bdf8 : 0xff7b29);
    } else if (flameMode === 'cyan') {
      p.mesh.material.color.setHex(Math.random() > 0.3 ? 0x7df9ff : 0xffffff);
    } else {
      p.mesh.material.color.setHex(Math.random() > 0.35 ? 0xffbe0b : 0xff5a36);
    }
    p.vel.copy(backDir).multiplyScalar((isFast ? 9.5 : 7.0) + Math.random() * 3);
    p.vel.x += (Math.random() - 0.5) * 1.1;
    p.vel.y += (Math.random() - 0.5) * 0.7;
  }

  _spawnSkid(pos, yaw) {
    const s = this.skidPool[this.skidIdx];
    this.skidIdx = (this.skidIdx + 1) % this.skidPool.length;
    s.active = true;
    s.age = 0;
    s.life = 7.0;
    s.mesh.visible = true;
    s.mesh.position.set(pos.x, 0.072, pos.z);
    s.mesh.rotation.y = yaw;
    s.mesh.material.opacity = 0.36;
  }

  update(dt, car, camera) {
    const speed = car.absSpeed;
    const isOnGround = car.chassisBody.position.y < 1.75;

    // Emit rear wheel dust
    this.dustTimer += dt;
    if (isOnGround && speed > 2.8 && this.dustTimer > (car.isDrifting ? 0.025 : 0.055)) {
      this.dustTimer = 0;
      car.getWheelWorldPosition(2, this._tmpA);
      car.getWheelWorldPosition(3, this._tmpB);
      this._spawnDust(this._tmpA, speed);
      this._spawnDust(this._tmpB, speed);
    }

    // Emit turbo flames customized per vehicle
    this.flameTimer += dt;
    if (car.isBoosting && this.flameTimer > 0.016) {
      this.flameTimer = 0;
      const mode = car.getFlameMode ? car.getFlameMode() : 'warm';
      car.getForwardDirection(this._fwd).negate();
      car.getExhaustPositions(this._tmpA, this._tmpB);
      this._spawnFlame(this._tmpA, this._fwd, mode);
      this._spawnFlame(this._tmpB, this._fwd, mode);
    }

    // Emit tire skid marks when drifting or hard braking at speed
    this.skidTimer += dt;
    if (isOnGround && car.isDrifting && speed > 3.5 && this.skidTimer > 0.035) {
      this.skidTimer = 0;
      car.getForwardDirection(this._fwd);
      const yaw = Math.atan2(this._fwd.x, this._fwd.z);
      car.getWheelWorldPosition(2, this._tmpA);
      car.getWheelWorldPosition(3, this._tmpB);
      this._spawnSkid(this._tmpA, yaw);
      this._spawnSkid(this._tmpB, yaw);
    }

    // Update dust particles (billboard toward camera)
    const camQuat = camera.quaternion;
    for (let i = 0; i < this.dustPool.length; i++) {
      const p = this.dustPool[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.life;
      p.mesh.position.addScaledVector(p.vel, dt);
      const sc = p.startScale + (p.endScale - p.startScale) * t;
      p.mesh.scale.setScalar(sc);
      p.mesh.material.opacity = (1 - t) * 0.5;
      p.mesh.quaternion.copy(camQuat);
    }

    // Update boost flames
    for (let i = 0; i < this.flamePool.length; i++) {
      const p = this.flamePool[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.life;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.setScalar(1.1 - t * 0.65);
      p.mesh.material.opacity = (1 - t) * 0.9;
      p.mesh.quaternion.copy(camQuat);
    }

    // Fade skid marks
    for (let i = 0; i < this.skidPool.length; i++) {
      const s = this.skidPool[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      s.mesh.material.opacity = (1 - s.age / s.life) * 0.34;
    }
  }
}
