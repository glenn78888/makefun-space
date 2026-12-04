export function createInputController(canvas, onAction) {
  const keys = new Set();
  const pointer = {
    x: 0,
    y: 0,
    down: false,
    rightDown: false,
    active: false,
  };

  function handleKeyDown(event) {
    const code = event.code;
    if (
      [
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
      ].includes(code)
    ) {
      event.preventDefault();
    }
    const wasDown = keys.has(code);
    keys.add(code);

    if (!wasDown) {
      if (code === 'KeyE') onAction('interact');
      if (code === 'KeyM' || code === 'Tab') {
        event.preventDefault();
        onAction('toggleMap');
      }
      if (code === 'Enter') onAction('confirm');
      if (code === 'Escape') onAction('escape');
      if (code === 'KeyR') onAction('restart');
      if (code === 'Digit1') onAction('sampleNode', 0);
      if (code === 'Digit2') onAction('sampleNode', 1);
      if (code === 'Digit3') onAction('sampleNode', 2);
    }
  }

  function handleKeyUp(event) {
    keys.delete(event.code);
  }

  function updatePointerPos(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
    pointer.y = (event.clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
    pointer.active = true;
  }

  function handleMouseDown(event) {
    updatePointerPos(event);
    if (event.button === 0) {
      pointer.down = true;
      onAction('pointerClick', { x: pointer.x, y: pointer.y });
    } else if (event.button === 2) {
      pointer.rightDown = true;
    }
  }

  function handleMouseUp(event) {
    if (event.button === 0) pointer.down = false;
    if (event.button === 2) pointer.rightDown = false;
  }

  function handleContextMenu(event) {
    event.preventDefault();
  }

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  canvas.addEventListener('mousemove', updatePointerPos);
  canvas.addEventListener('mousedown', handleMouseDown);
  window.addEventListener('mouseup', handleMouseUp);
  canvas.addEventListener('contextmenu', handleContextMenu);

  function sampleControls(shipScreenX, shipScreenY) {
    const thrust = keys.has('KeyW') || keys.has('ArrowUp');
    const reverse = keys.has('KeyS') || keys.has('ArrowDown');
    const turnLeft = keys.has('KeyA') || keys.has('ArrowLeft');
    const turnRight = keys.has('KeyD') || keys.has('ArrowRight');
    const brake = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyX');
    const scan = keys.has('Space') || keys.has('KeyF') || pointer.rightDown;

    let aimAngle = null;
    const mouseSteer = pointer.down && !turnLeft && !turnRight;
    if (mouseSteer) {
      aimAngle = Math.atan2(pointer.y - shipScreenY, pointer.x - shipScreenX);
    }

    return {
      thrust: thrust || mouseSteer,
      reverse,
      turnLeft,
      turnRight,
      brake,
      scan,
      aimAngle,
      mouseSteer,
    };
  }

  function clear() {
    keys.clear();
    pointer.down = false;
    pointer.rightDown = false;
  }

  return {
    sampleControls,
    pointer,
    clear,
  };
}
