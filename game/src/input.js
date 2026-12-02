// Keyboard + mouse input for Zeronom's Garden. The game polls this each frame;
// wasPressed() is true only on the frame the key went down.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.clicked = false; // true for one frame after a mouse press
    this.clickX = 0;
    this.clickY = 0;
    this.keys = new Set();
    this.pressed = new Set();
    this._onMouseMove = (e) => {
      const r = canvas.getBoundingClientRect();
      const sx = canvas.width / r.width;
      const sy = canvas.height / r.height;
      this.mouseX = (e.clientX - r.left) * sx;
      this.mouseY = (e.clientY - r.top) * sy;
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      if (this.mouseDown) return;
      this.mouseDown = true;
      this.clicked = true;
      this.clickX = this.mouseX;
      this.clickY = this.mouseY;
    };
    this._onMouseUp = () => {
      this.mouseDown = false;
    };
    this._onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
    };
    this._onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      this.keys.delete(k);
    };
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  wasPressed(key) {
    return this.pressed.has(key);
  }

  isDown(key) {
    return this.keys.has(key);
  }

  consumeClick() {
    if (!this.clicked) return null;
    this.clicked = false;
    return { x: this.clickX, y: this.clickY };
  }

  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }
}
