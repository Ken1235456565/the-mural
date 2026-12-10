import * as THREE from 'three';
import { buttonTexture, endTexture, stoneTexture, tileTexture } from './art.js';
import { level } from './level.js';
import { gridSize } from './puzzle.js';

const { room, mural, buttons } = level;
const halfDoor = room.doorWidth / 2;
const playerRadius = 0.22;
const quarterTurn = Math.PI / 2;

export function createTomb(scene) {
  const stone = stoneTexture();
  const floor = new THREE.MeshStandardMaterial({ color: '#69686b', roughness: 0.96 });
  const frame = new THREE.MeshStandardMaterial({ color: '#68625c', roughness: 0.88 });
  const trim = new THREE.MeshStandardMaterial({ color: '#74604c', roughness: 0.76 });
  const brass = new THREE.MeshStandardMaterial({ color: '#a48151', metalness: 0.45, roughness: 0.5 });
  const wood = new THREE.MeshStandardMaterial({ color: '#504038', roughness: 0.9 });
  const targets = [];
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
  const selection = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.5, -0.5, 0), new THREE.Vector3(0.5, -0.5, 0),
      new THREE.Vector3(0.5, 0.5, 0), new THREE.Vector3(-0.5, 0.5, 0),
    ]),
    new THREE.LineBasicMaterial({ color: '#ffe5a8' }),
  );
  selection.visible = false;
  scene.add(selection);

  function box(width, height, depth, material, x, y, z, parent = scene) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function face(width, height, map, x, y, z, parent = scene) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map }));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function registerTarget(surface, action) {
    const { width, height } = surface.geometry.parameters;
    // Keep the interaction area steady while the stone face rotates.
    const target = new THREE.Mesh(new THREE.PlaneGeometry(width + 0.04, height + 0.04), hitMaterial);
    target.position.copy(surface.position);
    target.position.z += 0.008;
    target.userData.action = action;
    targets.push(target);
    scene.add(target);
  }

  function masonry(width, height, depth, x, y, z, angle = 0) {
    const map = stone.clone();
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(width / 1.45, height / 0.55);
    map.needsUpdate = true;
    const material = new THREE.MeshStandardMaterial({ color: '#8f8178', map, roughness: 0.96 });
    const mesh = box(width, height, depth, material, x, y, z);
    mesh.rotation.y = angle;
    return mesh;
  }

  const width = room.halfWidth * 2;
  const depth = room.back - room.front;
  const doorLeft = room.doorX - halfDoor;
  const doorRight = room.doorX + halfDoor;
  const middleY = room.height / 2;
  const hallDepth = room.front - room.hallEnd;
  const hallZ = (room.front + room.hallEnd) / 2;

  masonry(doorLeft + room.halfWidth, room.height, 0.3, (doorLeft - room.halfWidth) / 2, middleY, room.front - 0.15);
  masonry(room.halfWidth - doorRight, room.height, 0.3, (doorRight + room.halfWidth) / 2, middleY, room.front - 0.15);
  masonry(width, room.height, 0.3, 0, middleY, room.back + 0.15);
  for (const side of [-1, 1]) {
    masonry(depth, room.height, 0.3, side * (room.halfWidth + 0.15), middleY, 0, quarterTurn);
    masonry(hallDepth, room.doorHeight, 0.25, room.doorX + side * (halfDoor + 0.125), room.doorHeight / 2, hallZ, quarterTurn);
  }
  box(width, 0.2, depth, floor, 0, -0.1, 0);
  box(width, 0.15, depth, frame, 0, room.height + 0.075, 0);
  box(room.doorWidth, 0.18, hallDepth, trim, room.doorX, -0.09, hallZ);
  box(room.doorWidth, 0.2, hallDepth, frame, room.doorX, room.doorHeight + 0.1, hallZ);
  box(room.doorWidth + 0.4, room.height - room.doorHeight, 0.4, frame, room.doorX, (room.doorHeight + room.height) / 2, room.front - 0.17);
  box(room.doorWidth, room.doorHeight, 0.06, new THREE.MeshBasicMaterial({ color: '#f5c784' }), room.doorX, room.doorHeight / 2, room.hallEnd);

  for (const x of [-5.32, -0.14, 2.21, 4.29, 5.32]) {
    box(0.18, room.height, 0.22, frame, x, middleY, room.front + 0.09);
    box(0.29, 0.18, 0.27, trim, x, 0.09, room.front + 0.1);
    box(0.28, 0.18, 0.27, trim, x, room.height - 0.09, room.front + 0.1);
  }
  for (const y of [0.25, 2.83, 3.05]) {
    box(7.75, 0.07, 0.12, trim, -1.58, y, room.front + 0.07);
  }
  for (const x of [doorLeft - 0.055, doorRight + 0.055]) {
    box(0.12, room.doorHeight, 0.28, brass, x, room.doorHeight / 2, room.front + 0.06);
  }
  box(room.doorWidth + 0.45, 0.18, 0.29, trim, room.doorX, room.doorHeight + 0.075, room.front + 0.05);
  box(room.doorWidth, 0.034, 0.44, brass, room.doorX, 0.012, room.front + 0.13);

  const door = new THREE.Group();
  door.position.set(room.doorX, 0, room.front - 0.075);
  scene.add(door);
  box(room.doorWidth, room.doorHeight, 0.19, frame, 0, room.doorHeight / 2, 0, door);
  box(room.doorWidth - 0.22, room.doorHeight - 0.24, 0.055, wood, 0, room.doorHeight / 2, 0.11, door);
  for (const y of [0.37, 1.38, 2.35]) {
    box(room.doorWidth - 0.14, 0.065, 0.06, brass, 0, y, 0.148, door);
  }
  for (const x of [-0.6, 0.6]) {
    box(0.036, 2.3, 0.032, brass, x, room.doorHeight / 2, 0.16, door);
  }
  const doorSeal = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.018, 8, 30), brass);
  doorSeal.position.set(0, 1.63, 0.18);
  door.add(doorSeal);

  scene.add(new THREE.HemisphereLight('#d7d6e6', '#8f6243', 2.15));
  const wallLight = new THREE.DirectionalLight('#ffdcab', 2.15);
  wallLight.position.set(-3, 6, 5);
  scene.add(wallLight);
  const exitLight = new THREE.PointLight('#ffc476', 20, 8, 2);
  exitLight.position.set(room.doorX, 1.6, room.front - 1.1);
  scene.add(exitLight);

  const faceZ = room.front + 0.134;
  const tileCount = mural.tiles.length;
  const muralWidth = tileCount * mural.size;
  const muralLeft = mural.x - muralWidth / 2;
  const plaqueWidth = mural.size * 0.8125;
  const tileTop = mural.y + mural.size / 2;
  box(muralWidth + plaqueWidth * 2 + 0.19, mural.size + 0.22, 0.11, trim, mural.x, mural.y, faceZ - 0.08);
  box(muralWidth + plaqueWidth * 2 + 0.31, 0.085, 0.24, frame, mural.x, mural.y - mural.size / 2 - 0.10, faceZ - 0.09);

  const plaques = [true, false].map((entry) => {
    const height = entry ? mural.entryHeight : mural.exitHeight;
    const x = mural.x + (entry ? -1 : 1) * (muralWidth + plaqueWidth) / 2;
    const dark = endTexture(height, entry, false);
    const lit = endTexture(height, entry, true);
    return { mesh: face(plaqueWidth, mural.size, dark, x, mural.y, faceZ), dark, lit };
  });
  const tiles = mural.tiles.map((tile, index) => {
    const x = muralLeft + (index + 0.5) * mural.size;
    const dark = tileTexture(tile, false);
    const lit = tileTexture(tile, true);
    const mesh = face(mural.size, mural.size, dark, x, mural.y, faceZ);
    registerTarget(mesh, { type: 'tile', index });
    return { mesh, dark, lit, angle: 0 };
  });

  buttons.glyphs.forEach((glyph, index) => {
    const x = buttons.x + (index - (buttons.glyphs.length - 1) / 2) * 0.49;
    box(0.45, 0.45, 0.11, trim, x, buttons.y, faceZ - 0.055);
    const mesh = face(0.37, 0.37, buttonTexture(glyph), x, buttons.y, faceZ + 0.004);
    registerTarget(mesh, { type: 'button', glyph });
  });
  const indicators = tiles.map((_, index) => {
    const x = buttons.x + (index - (tileCount - 1) / 2) * 0.14;
    const material = new THREE.MeshBasicMaterial({ color: '#655449' });
    box(0.095, 0.058, 0.047, material, x, buttons.y + 0.31, faceZ - 0.026);
    return material;
  });

  const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff4c2' }));
  scene.add(pulse);
  let revealPath = null;
  let revealTime = 0;
  let doorLift = 0;
  let wrongTime = 0;
  let inputCount = 0;

  function light(surface, on) {
    surface.mesh.material.map = on ? surface.lit : surface.dark;
  }

  return {
    targets,
    snapshot() {
      return {
        doorLift, inputCount, wrongTime,
        revealActive: Boolean(revealPath),
        pulseVisible: pulse.visible,
        tileAngles: tiles.map((tile) => tile.angle),
        tileRotations: tiles.map((tile) => tile.mesh.rotation.z),
        tileLit: tiles.map((tile) => tile.mesh.material.map === tile.lit),
        plaqueLit: plaques.map((plaque) => plaque.mesh.material.map === plaque.lit),
        indicators: indicators.map((material) => material.color.getHexString()),
      };
    },
    highlight(target, reachable) {
      selection.visible = Boolean(target);
      if (!target) return;
      selection.position.copy(target.position);
      selection.position.z += 0.01;
      const { width, height } = target.geometry.parameters;
      selection.scale.set(width + 0.03, height + 0.03, 1);
      selection.material.color.set(reachable ? '#ffe5a8' : '#a38a6a');
    },
    reset(turns) {
      selection.visible = false;
      tiles.forEach((tile, index) => {
        tile.angle = -turns[index] * quarterTurn;
        tile.mesh.rotation.z = tile.angle;
        light(tile, false);
      });
      plaques.forEach((plaque) => light(plaque, false));
      revealPath = null;
      revealTime = 0;
      pulse.visible = false;
      door.position.y = doorLift = wrongTime = inputCount = 0;
      indicators.forEach((material) => material.color.set('#655449'));
    },
    rotate(index) {
      tiles[index].angle -= quarterTurn;
    },
    reveal(route) {
      const start = new THREE.Vector3(plaques[0].mesh.position.x, mural.y, faceZ + 0.037);
      const end = new THREE.Vector3(plaques[1].mesh.position.x, mural.y, faceZ + 0.037);
      const points = route.flatMap((segment, index) => segment.map(([x, y]) => new THREE.Vector3(
        muralLeft + (index + x / gridSize) * mural.size,
        tileTop - y / gridSize * mural.size,
        start.z,
      )));
      points.unshift(start);
      points.push(end);
      revealPath = new THREE.CurvePath();
      for (let index = 1; index < points.length; index += 1) {
        if (!points[index - 1].equals(points[index])) {
          revealPath.add(new THREE.LineCurve3(points[index - 1], points[index]));
        }
      }
      revealTime = -0.22;
    },
    showInputs(count, wrong) {
      inputCount = count;
      wrongTime = wrong ? 0.55 : 0;
    },
    update(dt, opened) {
      tiles.forEach(({ mesh, angle }) => {
        const turn = THREE.MathUtils.damp(mesh.rotation.z, angle, 17, dt);
        mesh.rotation.z = Math.abs(turn - angle) < 0.002 ? angle : turn;
        const extent = Math.abs(Math.sin(mesh.rotation.z)) + Math.abs(Math.cos(mesh.rotation.z));
        mesh.scale.setScalar(1 / extent);
      });
      if (revealPath) {
        revealTime += dt;
        const elapsed = Math.max(0, revealTime);
        const pulsePosition = (elapsed % 4.4) / 2.45;
        pulse.visible = revealTime >= 0 && pulsePosition < 1;
        if (pulse.visible) pulse.position.copy(revealPath.getPoint(pulsePosition));
        light(plaques[0], revealTime >= 0);
        tiles.forEach((tile, index) => light(tile, elapsed > 2.45 * (index + 1) / (tileCount + 1)));
        light(plaques[1], elapsed > 2.25);
      }
      doorLift = Math.min(room.doorHeight + 0.15, doorLift + (opened ? dt * 1.7 : 0));
      door.position.y = doorLift;
      wrongTime = Math.max(0, wrongTime - dt);
      indicators.forEach((material, index) => {
        const failed = wrongTime > 0 && Math.floor(wrongTime * 12) % 2 === 1;
        material.color.set(failed ? '#ff7a53' : index < inputCount ? '#fbd48b' : '#655449');
      });
    },
    canMove(x, z) {
      if (Math.abs(x) > room.halfWidth - playerRadius || z > room.back - playerRadius) return false;
      if (z >= room.front + playerRadius) return true;
      return doorLift > 2.03 && Math.abs(x - room.doorX) < halfDoor - playerRadius && z > room.hallEnd + playerRadius;
    },
    crossedExit(x, z) {
      return z < room.front - 0.18 && Math.abs(x - room.doorX) < halfDoor;
    },
  };
}
