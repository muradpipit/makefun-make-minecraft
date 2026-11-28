// Keyboard and mouse state. Held keys drive movement; the boot code handles the
// discrete keys (start, restart, log, pause, mute, hotbar).

export class Controls {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.px = 640;
    this.py = 360;
    this.mine = false;
    this.placeQueued = false;

    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      this.down.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.down.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.down.clear();
      this.mine = false;
    });

    canvas.addEventListener('mousemove', (event) => this.point(event));
    canvas.addEventListener('mousedown', (event) => {
      this.point(event);
      if (event.button === 0) this.mine = true;
      if (event.button === 2) this.placeQueued = true;
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.mine = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  point(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.px = ((event.clientX - rect.left) / rect.width) * this.canvas.width;
    this.py = ((event.clientY - rect.top) / rect.height) * this.canvas.height;
  }

  held(code) {
    return this.down.has(code);
  }

  takePlace() {
    const was = this.placeQueued;
    this.placeQueued = false;
    return was;
  }

  snapshot() {
    return {
      left: this.held('KeyA') || this.held('ArrowLeft'),
      right: this.held('KeyD') || this.held('ArrowRight'),
      up: this.held('KeyW') || this.held('ArrowUp'),
      jump: this.held('Space'),
      mine: this.mine,
      place: this.takePlace(),
      px: this.px,
      py: this.py,
    };
  }
}
