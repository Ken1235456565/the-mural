import * as THREE from 'three';
import { glyphNames } from './art.js';
import { level } from './level.js';
import { createPuzzle } from './puzzle.js';
import { createTomb } from './tomb.js';

const canvas = document.querySelector('#view');
const hud = document.querySelector('#hud');
const objective = document.querySelector('#objective');
const controls = document.querySelector('#controls');
const reticle = document.querySelector('#reticle');
const message = document.querySelector('#message');
const interaction = document.querySelector('#interaction');
const interactionText = document.querySelector('#interaction-text');
const overlay = document.querySelector('#overlay');
const title = document.querySelector('#panel-title');
const description = document.querySelector('#panel-description');
const panelAction = document.querySelector('#panel-action');
const panelControls = document.querySelector('#panel-controls');

try {
  startGame();
} catch (error) {
  console.error(error);
  title.textContent = '无法进入墓室';
  title.classList.add('translated');
  description.textContent = '请在支持 WebGL 2 的桌面浏览器中打开这个文件。';
  panelAction.hidden = panelControls.hidden = true;
}

function startGame() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#28232a');
  const camera = new THREE.PerspectiveCamera(62, 1, 0.045, 45);
  const tomb = createTomb(scene);
  const ray = new THREE.Raycaster();
  const interactionDistance = 2.55;
  const center = new THREE.Vector2(0, 0);
  const pointer = new THREE.Vector2();
  const keys = new Set();
  const moveKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
  const eyeHeight = 1.62;
  const speed = 2.65;
  const sensitivity = 0.0031;

  let puzzle;
  let yaw;
  let pitch;
  let phase = 'start';
  let drag = null;
  let pointerActive = false;
  let hadPointerLock = false;
  let playTime = 0;
  let messageTime = 0;
  let lastFrame;

  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    camera.updateProjectionMatrix();
  }

  function updateLook() {
    pitch = THREE.MathUtils.clamp(pitch, -1.25, 1.25);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
  }

  function reset() {
    puzzle = createPuzzle(level.mural);
    tomb.reset(puzzle.state.turns);
    camera.position.set(level.spawn.x, eyeHeight, level.spawn.z);
    yaw = level.spawn.yaw;
    pitch = 0;
    updateLook();
    playTime = messageTime = 0;
    message.hidden = interaction.hidden = true;
    objective.textContent = '接通从石棺到门的彩线';
  }

  function updateControls() {
    const look = document.pointerLockElement === canvas ? '鼠标转向' : '拖动鼠标或方向键转向';
    controls.textContent = `WASD 移动  ·  ${look}  ·  E / 点击互动  ·  Esc 暂停`;
  }

  function play() {
    if (phase !== 'paused') reset();
    phase = 'playing';
    keys.clear();
    pointerActive = false;
    overlay.hidden = true;
    hud.hidden = false;
    canvas.focus();
    updateControls();
    try {
      canvas.requestPointerLock?.()?.catch(updateControls);
    } catch {
      updateControls();
    }
  }

  function showPanel(next, heading, copy, action) {
    phase = next;
    keys.clear();
    drag = null;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    hud.hidden = true;
    title.textContent = heading;
    title.classList.add('translated');
    description.textContent = copy;
    panelAction.textContent = action;
    panelControls.hidden = true;
    overlay.hidden = false;
    panelAction.focus();
  }

  function pause() {
    if (phase === 'playing') showPanel('paused', '暂停', '墓室里的进度保留了。', '继续探索');
  }

  function complete() {
    const seconds = Math.max(1, Math.round(playTime));
    const time = seconds < 60 ? `${seconds} 秒` : `${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒`;
    showPanel('complete', '走出了古墓', `用时 ${time}。`, '重新开始');
  }

  function status(text, seconds = 2.8) {
    message.textContent = text;
    message.hidden = false;
    messageTime = seconds;
  }

  function hitAt(position) {
    ray.setFromCamera(position, camera);
    return ray.intersectObjects(tomb.targets, false)[0];
  }

  function aimedAt() {
    if (pointerActive && !drag && document.pointerLockElement !== canvas) {
      const hovered = hitAt(pointer);
      if (hovered) return hovered;
    }
    return hitAt(center);
  }

  function targetName(target) {
    const glyph = target.type === 'tile' ? level.mural.tiles[target.index].glyph : target.glyph;
    return `${glyphNames[glyph]}${target.type === 'tile' ? '石板' : '石钮'}`;
  }

  function interact(hit) {
    if (!hit) {
      status('将鼠标或画面中央准星对准石板或石钮。');
      return;
    }
    const target = hit.object.userData.action;
    if (hit.distance > interactionDistance) {
      status(`距离太远，请走近${targetName(target)}。`);
      return;
    }
    if (target.type === 'tile') {
      if (!puzzle.rotate(target.index)) {
        status('壁画已接通。按亮光经过的图案顺序操作石钮。');
        return;
      }
      tomb.rotate(target.index);
      status(`${targetName(target)}已顺时针转动。`, 1.2);
      if (puzzle.state.route) {
        tomb.reveal(puzzle.state.route);
        objective.textContent = '照着壁画上的顺序按石钮';
        status('壁画接通了。留意亮光经过的图案。', 4.5);
      }
      return;
    }

    const result = puzzle.press(target.glyph);
    if (result === 'locked') {
      status(puzzle.state.doorOpen ? '石门已经打开，可以走出去了。' : '石钮被锁住了。先接通壁画。');
      return;
    }
    tomb.showInputs(puzzle.state.inputs.length, result === 'wrong');
    if (result === 'entered') status(`${targetName(target)}已按下（${puzzle.state.inputs.length}/3）。`, 1.6);
    if (result === 'wrong') status('顺序不对。可以重新按三次。');
    if (result === 'opened') {
      objective.textContent = '穿过石门离开';
      status('石门正在升起。');
    }
  }

  function updatePrompt(hit) {
    const target = hit?.object.userData.action;
    const reachable = Boolean(hit && hit.distance <= interactionDistance);
    let text = '';
    if (target?.type === 'tile' && !puzzle.state.route) text = `转动${targetName(target)}`;
    if (target?.type === 'button' && !puzzle.state.doorOpen) {
      text = puzzle.state.route ? `按下${glyphNames[target.glyph]}石钮` : '查看石钮';
    }
    if (text && !reachable) text = `走近${targetName(target)}后互动`;
    interaction.hidden = !text;
    interaction.querySelector('kbd').hidden = !reachable;
    if (interactionText.textContent !== text) interactionText.textContent = text;
    reticle.classList.toggle('target', Boolean(text && reachable));
    tomb.highlight(text ? hit.object : null, reachable);
    canvas.style.cursor = drag ? 'grabbing' : text && reachable ? 'pointer' : 'grab';
  }

  function move(dt) {
    yaw += (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))) * 1.9 * dt;
    pitch += (Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown'))) * 1.45 * dt;
    const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
    const strafe = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const distance = speed * dt / Math.max(1, Math.hypot(forward, strafe));
    const dx = (strafe * Math.cos(yaw) - forward * Math.sin(yaw)) * distance;
    const dz = (-strafe * Math.sin(yaw) - forward * Math.cos(yaw)) * distance;
    const point = camera.position;
    if (tomb.canMove(point.x + dx, point.z)) point.x += dx;
    if (tomb.canMove(point.x, point.z + dz)) point.z += dz;
    updateLook();
  }

  function frame(now) {
    const dt = lastFrame === undefined ? 0 : Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    if (phase === 'playing') {
      playTime += dt;
      tomb.update(dt, puzzle.state.doorOpen);
      move(dt);
      if (messageTime > 0) {
        messageTime -= dt;
        if (messageTime <= 0) message.hidden = true;
      }
      updatePrompt(aimedAt());
      if (puzzle.state.doorOpen && tomb.crossedExit(camera.position.x, camera.position.z)) complete();
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  panelAction.addEventListener('click', play);
  window.addEventListener('resize', resize);
  window.addEventListener('blur', pause);
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    if (hadPointerLock && !locked) pause();
    hadPointerLock = locked;
    updateControls();
  });
  document.addEventListener('pointerlockerror', updateControls);
  document.addEventListener('keydown', (event) => {
    if (phase !== 'playing' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'Escape') pause();
    if (moveKeys.includes(event.code)) {
      event.preventDefault();
      keys.add(event.code);
    }
    if ((event.code === 'KeyE' || event.key.toLowerCase() === 'e') && !event.repeat) {
      event.preventDefault();
      interact(aimedAt());
    }
  });
  document.addEventListener('keyup', (event) => keys.delete(event.code));
  canvas.addEventListener('pointerdown', (event) => {
    if (phase !== 'playing' || event.button !== 0) return;
    canvas.focus();
    if (document.pointerLockElement === canvas) {
      interact(aimedAt());
      return;
    }
    drag = { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!drag || event.button !== 0) return;
    const clicked = !drag.moved;
    drag = null;
    pointerActive = false;
    if (clicked && phase === 'playing') {
      setPointer(event);
      interact(aimedAt());
    }
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });

  function setPointer(event) {
    const bounds = canvas.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
    pointerActive = true;
  }

  document.addEventListener('mousemove', (event) => {
    if (phase !== 'playing') return;
    if (document.pointerLockElement === canvas) {
      pointerActive = false;
      yaw -= event.movementX * sensitivity;
      pitch -= event.movementY * sensitivity;
    } else if (drag) {
      pointerActive = false;
      drag.moved ||= Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5;
      yaw -= (event.clientX - drag.x) * sensitivity;
      pitch -= (event.clientY - drag.y) * sensitivity;
      drag.x = event.clientX;
      drag.y = event.clientY;
    } else {
      setPointer(event);
    }
    updateLook();
  });

  resize();
  reset();
  // Opt-in, observation-only diagnostics for replaying the shipped HTML with
  // real browser input. Returned values are copies; no gameplay controls leak.
  if (window.location.hash === '#verify') {
    Object.defineProperty(window, '__muralSnapshot', {
      value: () => ({
        phase, playTime,
        puzzle: structuredClone(puzzle.state),
        camera: { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw, pitch },
        pointerLocked: document.pointerLockElement === canvas,
        tomb: tomb.snapshot(),
        targets: tomb.targets.map((target) => {
          const projected = target.position.clone().project(camera);
          return {
            ...target.userData.action,
            position: target.position.toArray(),
            screen: { x: (projected.x + 1) * window.innerWidth / 2, y: (1 - projected.y) * window.innerHeight / 2 },
            distance: camera.position.distanceTo(target.position),
          };
        }),
      }),
    });
  }
  requestAnimationFrame(frame);
}
