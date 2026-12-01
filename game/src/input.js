// input.js — keyboard + mouse, with edge detection (pressed this frame)
// so one key tap is one action even when the key is held.

export function createInput() {
  const keys = new Set();
  const pressed = new Set();
  const input = {
    keys, pressed,
    mouseX: 0, mouseY: 0, mouseDown: false, mouseClicked: false,
    up: false, down: false, left: false, right: false,
    sprint: false, action: false, attack: false,
    attach(canvas) {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
        if (!keys.has(e.code)) pressed.add(e.code);
        keys.add(e.code);
      });
      window.addEventListener('keyup', (e) => keys.delete(e.code));
      window.addEventListener('blur', () => keys.clear());
      canvas.addEventListener('mousemove', (e) => {
        const r = canvas.getBoundingClientRect();
        input.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
        input.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
      });
      canvas.addEventListener('mousedown', (e) => {
        input.mouseDown = true;
        input.mouseClicked = true;
        const r = canvas.getBoundingClientRect();
        input.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
        input.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
        e.preventDefault();
      });
      window.addEventListener('mouseup', () => { input.mouseDown = false; });
    },
    poll() {
      input.up = keys.has('KeyW') || keys.has('ArrowUp');
      input.down = keys.has('KeyS') || keys.has('ArrowDown');
      input.left = keys.has('KeyA') || keys.has('ArrowLeft');
      input.right = keys.has('KeyD') || keys.has('ArrowRight');
      input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
      input.action = keys.has('KeyE');
      input.attack = pressed.has('Space') || input.mouseClicked;
    },
    wasPressed(code) { return pressed.has(code); },
    endFrame() { pressed.clear(); input.mouseClicked = false; },
  };
  return input;
}
