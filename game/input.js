// input.js — keyboard state, with edge detection for one-shot actions.
// Steering: arrows or WASD. Push: up. Brake: down. Hop: Space. Pause: P or Esc. Mute: M.

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this._handlers = [];
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
      for (const h of this._handlers) h(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
  }

  onKey(fn) { this._handlers.push(fn); }

  held(...codes) { return codes.some((c) => this.down.has(c)); }

  get push() { return this.held('ArrowUp', 'KeyW'); }
  get brake() { return this.held('ArrowDown', 'KeyS'); }
  get left() { return this.held('ArrowLeft', 'KeyA'); }
  get right() { return this.held('ArrowRight', 'KeyD'); }

  // Consume the per-frame pressed set (call once at the end of each frame).
  takePressed() {
    const p = this.pressed;
    this.pressed = new Set();
    return p;
  }
}
