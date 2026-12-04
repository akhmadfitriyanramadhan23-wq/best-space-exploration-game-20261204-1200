// Keyboard + mouse state for THE EMBERLINE EXPEDITION. The canvas is fixed at
// 1280x720 logical pixels; the mouse position is scaled back into that space so
// aiming and clicking work at any window size.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseX = 480;
    this.mouseY = 360;
    this.mouseWorldX = 480;
    this.mouseWorldY = 360;
    this.clicked = false;
    this.pressed = new Set(); // keys pressed since last poll (edge-triggered)
    this._onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.key.toLowerCase());
    };
    this._onMouseMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * 1280;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * 720;
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.clicked = true;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
  }

  down(key) {
    return this.keys.has(key.toLowerCase());
  }

  /** True once for the frame the key went down. */
  wasPressed(key) {
    return this.pressed.has(key.toLowerCase());
  }

  /** World-space thrust vector from WASD / arrows, -1..1 per axis. */
  thrustVector() {
    let x = 0;
    let y = 0;
    if (this.down('a') || this.down('arrowleft')) x -= 1;
    if (this.down('d') || this.down('arrowright')) x += 1;
    if (this.down('w') || this.down('arrowup')) y -= 1;
    if (this.down('s') || this.down('arrowdown')) y += 1;
    return { x, y };
  }

  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }
}
