// Keyboard and mouse input, as a small queue of actions the main loop reads once a frame:
// a click ('click' with a point), a key ('key' with its name). The renderer owns the layout, so
// main.js turns a point into a board tile with tileAtPoint.

export function createInput(canvas) {
  const queue = [];

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    return {
      x: (event.clientX - rect.left - (rect.width - 1280 * scale) / 2) / scale,
      y: (event.clientY - rect.top - (rect.height - 720 * scale) / 2) / scale,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    queue.push({ type: 'click', ...point(event) });
  });
  canvas.addEventListener('pointermove', (event) => {
    queue.push({ type: 'hover', ...point(event) });
  });
  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
    queue.push({ type: 'key', key: event.key.length === 1 ? event.key.toLowerCase() : event.key });
  });

  function take() {
    return queue.splice(0, queue.length);
  }

  return { take };
}
