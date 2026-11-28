// Keyboard and mouse, translated into the little state the game reads each
// frame. Edge-triggered presses are cleared by endFrame(), held keys are not.

export class Input {
  constructor(canvas, viewW, viewH) {
    this.canvas = canvas;
    this.viewW = viewW;
    this.viewH = viewH;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: viewW / 2, y: viewH / 2, inside: false, left: false, right: false };
    this.clickedLeft = false;
    this.clickedRight = false;

    window.addEventListener('keydown', (event) => {
      if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) {
        event.preventDefault();
      }
      if (!this.keys.has(event.code)) this.pressed.add(event.code);
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.left = false;
      this.mouse.right = false;
    });

    canvas.addEventListener('mousemove', (event) => this.updatePointer(event));
    canvas.addEventListener('mouseenter', () => { this.mouse.inside = true; });
    canvas.addEventListener('mouseleave', () => {
      this.mouse.inside = false;
      this.mouse.left = false;
      this.mouse.right = false;
    });
    canvas.addEventListener('mousedown', (event) => {
      this.updatePointer(event);
      event.preventDefault();
      if (event.button === 0) {
        this.mouse.left = true;
        this.clickedLeft = true;
      } else if (event.button === 2) {
        this.mouse.right = true;
        this.clickedRight = true;
      }
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.mouse.left = false;
      if (event.button === 2) this.mouse.right = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  updatePointer(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.viewW / rect.width;
    const scaleY = this.viewH / rect.height;
    this.mouse.x = (event.clientX - rect.left) * scaleX;
    this.mouse.y = (event.clientY - rect.top) * scaleY;
    this.mouse.inside = true;
  }

  down(code) {
    return this.keys.has(code);
  }

  hit(code) {
    return this.pressed.has(code);
  }

  anyHit(codes) {
    return codes.some((code) => this.pressed.has(code));
  }

  endFrame() {
    this.pressed.clear();
    this.clickedLeft = false;
    this.clickedRight = false;
  }
}
