export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouseDown = false;
    this.touchSteer = 0;
    this.touchAnchor = false;
    this.touchItem = false;
    this.touchItemConsumed = false;
    this.itemConsumed = false;
    this.edges = new Set();
    this.canvas = canvas;
    
    const prevent = (e) => { if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault(); };
    
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      prevent(e);
      if(['Enter','KeyR','KeyP','KeyM'].includes(e.code)) this.edges.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
      this.touchSteer = 0;
      this.touchAnchor = false;
      this.touchItem = false;
      this.touchItemConsumed = false;
      this.itemConsumed = false;
      this.edges.clear();
    });
    
    canvas.addEventListener('mousedown', () => { this.mouseDown = true; });
    canvas.addEventListener('mouseup', () => { this.mouseDown = false; });
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        const x = (t.clientX - rect.left) / rect.width;
        const y = (t.clientY - rect.top) / rect.height;
        if (y < 0.5) this.touchAnchor = true;
        if (x < 0.33) this.touchSteer = -1;
        else if (x > 0.66) this.touchSteer = 1;
        if (y > 0.8 && Math.abs(x - 0.5) < 0.1) { this.touchItem = true; this.touchItemConsumed = false; }
      }
    }, {passive: false});
    canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      this.touchSteer = 0;
      this.touchAnchor = false;
      this.touchItem = false;
      this.touchItemConsumed = false;
      const rect = canvas.getBoundingClientRect();
      let hasAnchor = false;
      let hasSteer = 0;
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        const x = (t.clientX - rect.left) / rect.width;
        const y = (t.clientY - rect.top) / rect.height;
        if (y < 0.5) hasAnchor = true;
        if (x < 0.33) hasSteer = -1;
        else if (x > 0.66) hasSteer = 1;
      }
      this.touchAnchor = hasAnchor;
      this.touchSteer = hasSteer;
    }, {passive: false});
  }

  read() {
    let throttle = 0, steer = 0, drift = false, anchor = false, item = false;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) throttle = 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) throttle = -1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) steer = -1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) steer = 1;
    if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) drift = true;
    if (this.keys.has('Space')) anchor = true;
    if (this.mouseDown) anchor = true;
    if (this.touchAnchor) anchor = true;
    
    if (this.keys.has('KeyE') || this.keys.has('KeyF')) {
      if (!this.itemConsumed) { item = true; this.itemConsumed = true; }
    } else {
      this.itemConsumed = false;
    }
    if (this.touchItem && !this.touchItemConsumed) { item = true; this.touchItemConsumed = true; }
    
    if (this.touchSteer !== 0) steer = this.touchSteer;
    
    return { throttle, steer, drift, anchor, item };
  }

  pressed(code) {
    if (this.edges.has(code)) {
      this.edges.delete(code);
      return true;
    }
    return false;
  }
}
