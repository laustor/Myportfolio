import { TELEPORT_ZONES } from '../data/portfolioData.js';

const GARAGE_LIST = [
  { id: 'jeep', name: 'Desert Viper', spec: 'Trophy 4x4 · All-Terrain Beast' },
  { id: 'car', name: 'Solaris GT', spec: 'Apex Coupe · Drift & Speed' },
  { id: 'truck', name: 'Iron Colossus', spec: 'Monster 4x4 · Wall Crusher' },
  { id: 'f1', name: 'Valkyrie F1', spec: 'Open-Wheel · Top Speed Rocket' },
  { id: 'cyber', name: 'Phantom X', spec: 'Armored Wedge · Heavy AWD' },
  { id: 'buggy', name: 'Sand Reaper', spec: 'V8 Dune Rail · Air Stunt King' },
];

/**
 * Minimal HUD controller:
 *  - Preloader 0%–100% progress bar & smooth fade-out
 *  - Zone badge & speedometer / turbo boost meter
 *  - Top-right Mute toggle, Reset (R), and Quick Teleport dropdown
 *  - Bottom-left fading controls hint (fades after user starts driving)
 *  - Interactive floor pad prompt banner
 */
export class HudController {
  constructor(callbacks) {
    this.callbacks = callbacks; // { onTeleport, onReset, onToggleMute, onSelectVehicle, onTriggerPad }

    this.preloader = document.getElementById('preloader');
    this.preloaderBar = document.getElementById('preloader-bar');
    this.preloaderPct = document.getElementById('preloader-percent');
    this.preloaderStatus = document.getElementById('preloader-status');

    this.hud = document.getElementById('hud');
    this.zoneEl = document.getElementById('hud-zone');
    this.speedEl = document.getElementById('hud-speed');
    this.boostFill = document.getElementById('hud-boost-fill');

    this.btnTeleport = document.getElementById('btn-teleport');
    this.teleportMenu = document.getElementById('teleport-menu');
    this.btnReset = document.getElementById('btn-reset');
    this.btnMute = document.getElementById('btn-mute');
    this.iconSoundOn = document.getElementById('icon-sound-on');
    this.iconSoundOff = document.getElementById('icon-sound-off');
    this.btnGarage = document.getElementById('btn-garage');
    this.garageLabel = document.getElementById('garage-label');
    this.garageMenu = document.getElementById('garage-menu');
    this.garageItems = [];

    this.controlsHint = document.getElementById('controls-hint');
    this.padPrompt = document.getElementById('pad-prompt');
    this.padPromptTitle = document.getElementById('pad-prompt-title');

    this.hintFaded = false;
    this.toastEl = null;
    this.toastTimer = null;

    this._buildTeleportMenu();
    this._buildGarageMenu();
    this._bindEvents();
  }

  _buildGarageMenu() {
    if (!this.garageMenu) return;
    this.garageMenu.innerHTML = '';
    this.garageItems = [];
    for (const v of GARAGE_LIST) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'teleport-item garage-item';
      btn.dataset.vehicle = v.id;
      btn.setAttribute('role', 'menuitem');
      btn.innerHTML = `
        <span class="teleport-item-title">${v.name}</span>
        <span class="teleport-item-sub">${v.spec}</span>
      `;
      btn.addEventListener('click', () => {
        this.garageMenu.classList.add('hidden');
        this.btnGarage.setAttribute('aria-expanded', 'false');
        if (this.callbacks.onSelectVehicle) {
          this.callbacks.onSelectVehicle(v.id);
        }
      });
      this.garageMenu.appendChild(btn);
      this.garageItems.push(btn);
    }
  }

  _buildTeleportMenu() {
    this.teleportMenu.innerHTML = '';
    for (const z of TELEPORT_ZONES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'teleport-item';
      btn.setAttribute('role', 'menuitem');
      btn.innerHTML = `
        <span class="teleport-item-title">${z.label}</span>
        <span class="teleport-item-sub">${z.shortDesc}</span>
      `;
      btn.addEventListener('click', () => {
        this.teleportMenu.classList.add('hidden');
        this.btnTeleport.setAttribute('aria-expanded', 'false');
        this.callbacks.onTeleport(z);
      });
      this.teleportMenu.appendChild(btn);
    }
  }

  _bindEvents() {
    this.btnTeleport.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.garageMenu) {
        this.garageMenu.classList.add('hidden');
        this.btnGarage.setAttribute('aria-expanded', 'false');
      }
      const willOpen = this.teleportMenu.classList.contains('hidden');
      this.teleportMenu.classList.toggle('hidden');
      this.btnTeleport.setAttribute('aria-expanded', String(willOpen));
    });

    if (this.btnGarage) {
      this.btnGarage.addEventListener('click', (e) => {
        e.stopPropagation();
        this.teleportMenu.classList.add('hidden');
        this.btnTeleport.setAttribute('aria-expanded', 'false');
        const willOpen = this.garageMenu.classList.contains('hidden');
        this.garageMenu.classList.toggle('hidden');
        this.btnGarage.setAttribute('aria-expanded', String(willOpen));
      });
    }

    window.addEventListener('click', () => {
      if (!this.teleportMenu.classList.contains('hidden')) {
        this.teleportMenu.classList.add('hidden');
        this.btnTeleport.setAttribute('aria-expanded', 'false');
      }
      if (this.garageMenu && !this.garageMenu.classList.contains('hidden')) {
        this.garageMenu.classList.add('hidden');
        this.btnGarage.setAttribute('aria-expanded', 'false');
      }
    });

    this.btnReset.addEventListener('click', () => this.callbacks.onReset());
    this.btnMute.addEventListener('click', () => this.callbacks.onToggleMute());

    this.padPrompt.addEventListener('click', () => this.callbacks.onTriggerPad());
    this.padPrompt.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.callbacks.onTriggerPad();
      }
    });
  }

  setProgress(pct, statusText) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    this.preloaderBar.style.width = `${clamped}%`;
    this.preloaderPct.textContent = `${clamped}%`;
    if (statusText) this.preloaderStatus.textContent = statusText;
  }

  hidePreloader() {
    this.hud.classList.remove('hidden');
    this.preloader.classList.add('fade-out');
    setTimeout(() => {
      this.preloader.classList.add('hidden');
    }, 650);
  }

  setMuted(muted) {
    this.iconSoundOn.classList.toggle('hidden', muted);
    this.iconSoundOff.classList.toggle('hidden', !muted);
  }

  setActiveVehicle(type) {
    const info = GARAGE_LIST.find((v) => v.id === type);
    if (this.garageLabel && info) {
      this.garageLabel.textContent = info.name;
    }
    this.garageItems.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.vehicle === type);
    });
  }

  showToast(message) {
    if (this.toastEl) {
      this.toastEl.remove();
    }
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    document.body.appendChild(el);
    this.toastEl = el;
    this.toastTimer = setTimeout(() => {
      el.remove();
      this.toastEl = null;
    }, 2200);
  }

  update(car, carPos, activePad) {
    // Speed in playful arcade KM/H scale
    const kmh = Math.round(car.absSpeed * 3.6);
    this.speedEl.textContent = String(kmh);
    this.boostFill.style.width = `${Math.round(car.boostEnergy * 100)}%`;

    // Fade bottom-left controls hint after player begins driving
    if (car.hasMoved && !this.hintFaded) {
      this.hintFaded = true;
      setTimeout(() => {
        this.controlsHint.classList.add('faded');
      }, 1800);
    }

    // Current zone indicator
    let zoneName = 'OPEN DESERT';
    for (const z of TELEPORT_ZONES) {
      const b = z.bounds;
      if (carPos.x >= b.minX && carPos.x <= b.maxX && carPos.z >= b.minZ && carPos.z <= b.maxZ) {
        zoneName = z.label.toUpperCase();
        break;
      }
    }
    if (this.zoneEl.textContent !== zoneName) {
      this.zoneEl.textContent = zoneName;
    }

    // Interactive pad prompt
    if (activePad && !activePad.autoTrigger) {
      this.padPrompt.classList.remove('hidden');
      this.padPromptTitle.textContent = activePad.promptText || `Open ${activePad.title}`;
    } else {
      this.padPrompt.classList.add('hidden');
    }
  }
}
