import * as THREE from 'three';

/**
 * Angled isometric-feel perspective camera with framerate-independent
 * exponential damping (zero jitter/lag even during turbo boost).
 */
export class CameraController {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;

    this.baseOffset = new THREE.Vector3(11.5, 14.5, 17.0);
    this.currentPos = new THREE.Vector3(11.5, 15.5, 47.0);
    this.currentLook = new THREE.Vector3(0, 1.0, 24);

    this.targetPos = new THREE.Vector3();
    this.targetLook = new THREE.Vector3();
    this.carPos = new THREE.Vector3();
    this._offsetTmp = new THREE.Vector3();
    this._yAxis = new THREE.Vector3(0, 1, 0);

    // Pointer orbit peek
    this.isDragging = false;
    this.lastX = 0;
    this.orbitYaw = 0;

    this._bindEvents();
  }

  _bindEvents() {
    this.domElement.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.isDragging = true;
      this.lastX = e.clientX;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastX;
      this.lastX = e.clientX;
      this.orbitYaw -= dx * 0.005;
      this.orbitYaw = THREE.MathUtils.clamp(this.orbitYaw, -0.85, 0.85);
    });
    window.addEventListener('pointerup', () => {
      this.isDragging = false;
    });
  }

  snapToCar(car) {
    car.getPosition(this.carPos);
    this.currentPos.copy(this.carPos).add(this.baseOffset);
    this.currentLook.copy(this.carPos).add(new THREE.Vector3(0, 0.9, -2.5));
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
  }

  update(dt, car, activePad = null) {
    // Follow the interpolated visual chassis position so camera & car stay locked together
    this.carPos.copy(car.chassisMesh.position);

    if (!this.isDragging && car.absSpeed > 1.5) {
      const returnT = 1 - Math.exp(-1.8 * dt);
      this.orbitYaw += (0 - this.orbitYaw) * returnT;
    }

    // Dynamic zoom factor from speed & boost
    const speedFactor = THREE.MathUtils.clamp(car.absSpeed / 26, 0, 1);
    const boostZoom = car.isBoosting ? 0.14 : 0;
    const zoomScale = 1 + speedFactor * 0.24 + boostZoom;

    const isPadFocus = activePad && car.absSpeed < 2.2;
    const finalZoom = isPadFocus ? 0.88 : zoomScale;

    this._offsetTmp.copy(this.baseOffset).multiplyScalar(finalZoom);
    if (isPadFocus) {
      this._offsetTmp.y *= 0.88;
    }
    this._offsetTmp.applyAxisAngle(this._yAxis, this.orbitYaw);

    this.targetPos.copy(this.carPos).add(this._offsetTmp);

    this.targetLook.copy(this.carPos);
    this.targetLook.y += isPadFocus ? 1.85 : 0.85;

    if (isPadFocus && activePad.focusPoint) {
      this.targetLook.lerp(activePad.focusPoint, 0.35);
    } else {
      const vel = car.chassisBody.velocity;
      this.targetLook.x += THREE.MathUtils.clamp(vel.x * 0.16, -3.5, 3.5);
      this.targetLook.z += THREE.MathUtils.clamp(vel.z * 0.16, -3.5, 3.5);
    }

    // Framerate-independent exponential damping (never jitters or falls behind)
    const posT = 1 - Math.exp(-6.2 * dt);
    const lookT = 1 - Math.exp(-8.5 * dt);

    this.currentPos.lerp(this.targetPos, posT);
    this.currentLook.lerp(this.targetLook, lookT);

    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
  }
}
