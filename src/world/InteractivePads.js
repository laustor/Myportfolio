import * as THREE from 'three';

/**
 * Glowing interactive floor pads placed in front of projects, skills, focus board,
 * Redbecoz showcase, social tiles, and bowling pin reset.
 */
export class InteractivePads {
  constructor(scene, soundEngine) {
    this.scene = scene;
    this.soundEngine = soundEngine;
    this.pads = [];
    this.activePad = null;
    this.elapsed = 0;
  }

  addPad({
    id,
    title,
    promptText = null,
    x,
    z,
    radius = 2.6,
    color = 0xffbe0b,
    actionLabel = 'Press ENTER or Click to Open',
    focusPoint = null,
    onTrigger,
    autoTrigger = false,
  }) {
    const group = new THREE.Group();
    group.position.set(x, 0.08, z);

    // Inner glowing disc
    const innerGeo = new THREE.CircleGeometry(radius * 0.88, 32);
    innerGeo.rotateX(-Math.PI / 2);
    const innerMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const innerDisc = new THREE.Mesh(innerGeo, innerMat);
    group.add(innerDisc);

    // Outer solid accent ring
    const ringGeo = new THREE.RingGeometry(radius * 0.84, radius, 40);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.025;
    group.add(ring);

    // Animated expanding pulse ring
    const pulseGeo = new THREE.RingGeometry(radius * 0.9, radius * 1.02, 40);
    pulseGeo.rotateX(-Math.PI / 2);
    const pulseMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
    pulseRing.position.y = 0.045;
    group.add(pulseRing);

    // Subtle floating light cone border around pad
    const beaconGeo = new THREE.CylinderGeometry(radius * 0.92, radius * 0.98, 1.15, 28, 1, true);
    const beaconMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.y = 0.58;
    group.add(beacon);

    this.scene.add(group);

    const pad = {
      id,
      title,
      promptText,
      x,
      z,
      radius,
      color,
      actionLabel,
      focusPoint: focusPoint ? new THREE.Vector3(focusPoint.x, focusPoint.y, focusPoint.z) : null,
      onTrigger,
      autoTrigger,
      cooldown: 0,
      group,
      innerMat,
      ringMat,
      pulseRing,
      pulseMat,
      beaconMat,
      isActive: false,
    };

    this.pads.push(pad);
    return pad;
  }

  update(dt, carPos) {
    this.elapsed += dt;
    let found = null;

    for (let i = 0; i < this.pads.length; i++) {
      const p = this.pads[i];
      if (p.cooldown > 0) p.cooldown -= dt;

      const dx = carPos.x - p.x;
      const dz = carPos.z - p.z;
      const distSq = dx * dx + dz * dz;
      const inside = distSq <= (p.radius + 0.55) * (p.radius + 0.55);

      if (inside && !found) {
        found = p;
      }

      // Pulse ring animation
      const phase = (this.elapsed * 0.85 + i * 0.37) % 1;
      const scale = 0.88 + phase * 0.38;
      p.pulseRing.scale.setScalar(scale);
      p.pulseMat.opacity = (1 - phase) * (inside ? 0.85 : 0.42);

      const targetInner = inside ? 0.48 : 0.18;
      const targetRing = inside ? 1.0 : 0.65;
      const targetBeacon = inside ? 0.28 : 0.08;

      p.innerMat.opacity += (targetInner - p.innerMat.opacity) * Math.min(1, dt * 8);
      p.ringMat.opacity += (targetRing - p.ringMat.opacity) * Math.min(1, dt * 8);
      p.beaconMat.opacity += (targetBeacon - p.beaconMat.opacity) * Math.min(1, dt * 8);
    }

    if (found !== this.activePad) {
      if (found) {
        this.soundEngine.playPadChime();
        if (found.autoTrigger && found.cooldown <= 0 && found.onTrigger) {
          found.cooldown = 2.0;
          found.onTrigger();
        }
      }
      this.activePad = found;
    }

    return this.activePad;
  }

  triggerActive() {
    if (this.activePad && this.activePad.onTrigger) {
      this.activePad.onTrigger();
      return true;
    }
    return false;
  }
}
