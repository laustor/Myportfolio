/**
 * Auto-detects touch devices and wires clean translucent virtual controls
 * directly into the shared input state object.
 */
export class MobileControls {
  constructor(input, callbacks) {
    this.input = input;
    this.callbacks = callbacks;
    this.container = document.getElementById('mobile-controls');

    const isTouch =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches;

    if (isTouch) {
      this.container.classList.remove('hidden');
      this.container.setAttribute('aria-hidden', 'false');
      this._bindHold('touch-left', 'left');
      this._bindHold('touch-right', 'right');
      this._bindHold('touch-gas', 'forward');
      this._bindHold('touch-brake', 'backward');
      this._bindHold('touch-boost', 'boost');
      this._bindHold('touch-drift', 'brake');

      const hornBtn = document.getElementById('touch-horn');
      if (hornBtn) {
        hornBtn.addEventListener(
          'pointerdown',
          (e) => {
            e.preventDefault();
            hornBtn.classList.add('active');
            this.callbacks.onHorn();
          },
          { passive: false }
        );
        hornBtn.addEventListener('pointerup', () => hornBtn.classList.remove('active'));
        hornBtn.addEventListener('pointercancel', () => hornBtn.classList.remove('active'));
      }
    }
  }

  _bindHold(elementId, inputKey) {
    const el = document.getElementById(elementId);
    if (!el) return;

    const down = (e) => {
      e.preventDefault();
      this.callbacks.onFirstInteract();
      this.input[inputKey] = true;
      el.classList.add('active');
    };
    const up = (e) => {
      e.preventDefault();
      this.input[inputKey] = false;
      el.classList.remove('active');
    };

    el.addEventListener('pointerdown', down, { passive: false });
    el.addEventListener('pointerup', up, { passive: false });
    el.addEventListener('pointercancel', up, { passive: false });
    el.addEventListener('pointerleave', up, { passive: false });
  }
}
