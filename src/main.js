import * as THREE from 'three';
import './styles/main.css';

import { PhysicsWorld } from './physics/PhysicsWorld.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { createMaterialLibrary } from './world/Materials.js';
import { setMaxAnisotropy } from './world/TextAndCanvas.js';
import { WorldBuilder } from './world/WorldBuilder.js';
import { Car } from './car/Car.js';
import { CarVFX } from './car/CarVFX.js';
import { CameraController } from './car/CameraController.js';
import { HudController } from './ui/HudController.js';
import { ModalController } from './ui/ModalController.js';
import { MobileControls } from './ui/MobileControls.js';

/**
 * Application bootstrap for Ayush's 3D Interactive Drivable Portfolio.
 */
class PortfolioApp {
  constructor() {
    this.canvas = document.getElementById('webgl-canvas');
    this.input = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      boost: false,
      brake: false,
    };

    this.soundEngine = new SoundEngine();
    this.modal = new ModalController({
      showToast: (msg) => this.hud && this.hud.showToast(msg),
    });

    this.hud = new HudController({
      onTeleport: (zone) => this.teleportTo(zone),
      onReset: () => this.resetCar(),
      onToggleMute: () => {
        this.soundEngine.init();
        const muted = this.soundEngine.toggleMute();
        this.hud.setMuted(muted);
      },
      onSelectVehicle: (type) => this.switchVehicle(type),
      onTriggerPad: () => {
        if (this.worldBuilder) this.worldBuilder.pads.triggerActive();
      },
    });

    this.clock = new THREE.Clock();
    this.carPos = new THREE.Vector3();
    this.rafId = null;
    this.audioUnlocked = false;

    this._boot();
  }

  _unlockAudio() {
    if (!this.audioUnlocked) {
      this.audioUnlocked = true;
      this.soundEngine.init();
    }
  }

  async _boot() {
    // Progressive preloader steps for smooth polish
    this.hud.setProgress(12, 'Creating WebGL renderer...');

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    // Configure crisp mipmap + anisotropy filtering for all Canvas2D textures
    setMaxAnisotropy(this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xe9a374);

    // High-precision depth buffer (near = 0.5, far = 420) to cover expanded world cleanly
    this.camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.5,
      420
    );

    // Wait for Google Fonts before painting any Canvas2D 3D board textures
    // (safe 2.5s timeout so offline mode never stalls the preloader)
    this.hud.setProgress(24, 'Loading typography...');
    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 2500)),
        ]);
      } catch {
        // Fallback fonts will be used safely
      }
    }

    this.hud.setProgress(38, 'Starting cannon-es physics...');
    this.physicsWorld = new PhysicsWorld();
    this.materials = createMaterialLibrary();

    requestAnimationFrame(() => {
      this.hud.setProgress(64, 'Building desert sunset world...');
      this.worldBuilder = new WorldBuilder(
        this.scene,
        this.physicsWorld,
        this.materials,
        this.soundEngine,
        {
          openModal: (type, data) => this.modal.open(type, data),
          showToast: (msg) => this.hud.showToast(msg),
        }
      );
      this.worldBuilder.build();

      requestAnimationFrame(() => {
        this.hud.setProgress(86, 'Assembling vehicles...');
        this.car = new Car(
          this.scene,
          this.physicsWorld,
          this.materials,
          this.soundEngine
        );
        this.hud.setActiveVehicle(this.car.vehicleType);
        this.carVfx = new CarVFX(this.scene);
        this.cameraCtrl = new CameraController(this.camera, this.canvas);
        this.cameraCtrl.snapToCar(this.car);

        this.mobile = new MobileControls(this.input, {
          onFirstInteract: () => this._unlockAudio(),
          onHorn: () => {
            this._unlockAudio();
            this.car.hornHop();
          },
        });

        this._bindEvents();

        // Warm-up render so shaders compile before preloader fades
        this.renderer.render(this.scene, this.camera);
        this.hud.setProgress(100, 'Ready to drive!');

        setTimeout(() => {
          this.hud.hidePreloader();
          this.clock.start();
          this.clock.getDelta();
          this._loop();
        }, 280);
      });
    });
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._onResize());

    window.addEventListener('pointerdown', () => this._unlockAudio(), { once: false });

    window.addEventListener('keydown', (e) => {
      this._unlockAudio();

      // Ignore driving input when modal is open (except Enter to close/avoid conflict)
      if (this.modal.isOpen) {
        return;
      }

      const code = e.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      switch (code) {
        case 'KeyW':
        case 'ArrowUp':
          this.input.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.input.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.input.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.input.right = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.input.boost = true;
          break;
        case 'Space':
          this.input.brake = true;
          break;
        case 'KeyR':
          if (!e.repeat) this.resetCar();
          break;
        case 'KeyV':
          if (!e.repeat) this.cycleVehicle();
          break;
        case 'KeyH':
        case 'KeyB':
          if (!e.repeat) this.car.hornHop();
          break;
        case 'Enter':
          if (!e.repeat && this.worldBuilder.pads.triggerActive()) {
            e.preventDefault();
          }
          break;
        default:
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.input.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.input.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.input.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.input.right = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.input.boost = false;
          break;
        case 'Space':
          this.input.brake = false;
          break;
        default:
          break;
      }
    });

    // Clear stuck keys when tab loses focus
    window.addEventListener('blur', () => {
      this.input.forward = false;
      this.input.backward = false;
      this.input.left = false;
      this.input.right = false;
      this.input.boost = false;
      this.input.brake = false;
    });
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  }

  resetCar() {
    if (!this.car) return;
    this.car.reset();
    this.hud.showToast('Car reset upright');
  }

  switchVehicle(type) {
    if (!this.car) return;
    this._unlockAudio();
    this.car.setVehicleType(type, true);
    this.hud.setActiveVehicle(type);
    this.hud.showToast(`Switched to ${this.car.getVehicleLabel()}`);
  }

  cycleVehicle() {
    if (!this.car) return;
    this._unlockAudio();
    const next = this.car.cycleVehicle();
    this.hud.setActiveVehicle(next);
    this.hud.showToast(`Switched to ${this.car.getVehicleLabel()}`);
  }

  teleportTo(zone) {
    if (!this.car || !zone) return;
    this.car.reset(zone.position, zone.rotationY);
    this.cameraCtrl.snapToCar(this.car);
    this.hud.showToast(`Teleported to ${zone.label}`);
  }

  _loop() {
    this.rafId = requestAnimationFrame(() => this._loop());

    // Clamped fixed-ceiling frame delta so tab switches never cause physics explosions
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (dt <= 0) return;

    const effectiveInput = this.modal.isOpen
      ? { forward: false, backward: false, left: false, right: false, boost: false, brake: false }
      : this.input;

    // Strict same-tick order: controls -> physics step -> visual sync -> ramps/world/shadow -> VFX -> camera -> render
    this.car.applyControls(dt, effectiveInput);
    this.physicsWorld.step(dt);
    this.car.syncVisuals(dt);

    // Check stunt ramp launch boost!
    this.worldBuilder.props.checkRampLaunch(
      dt,
      this.car,
      this.soundEngine,
      (msg) => this.hud.showToast(msg)
    );

    this.carPos.copy(this.car.chassisMesh.position);
    const activePad = this.worldBuilder.update(dt, this.carPos);

    this.carVfx.update(dt, this.car, this.camera);
    this.cameraCtrl.update(dt, this.car, activePad);
    this.hud.update(this.car, this.carPos, activePad);

    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new PortfolioApp();
});
