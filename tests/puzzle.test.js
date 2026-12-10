import assert from 'node:assert/strict';
import test from 'node:test';
import { level } from '../src/level.js';
import { connectedRoute, createPuzzle, gridSize } from '../src/puzzle.js';

function solvedPuzzle(order = [0, 1, 2]) {
  const puzzle = createPuzzle(level.mural);
  for (const index of order) {
    for (let count = 0; count < (4 - level.mural.tiles[index].start) % 4; count += 1) {
      assert.equal(puzzle.rotate(index), true);
    }
  }
  assert.ok(puzzle.state.route);
  return puzzle;
}

test('original level begins disconnected, with empty inputs and a closed door', () => {
  const puzzle = createPuzzle(level.mural);
  assert.deepEqual(puzzle.state, { turns: [1, 2, 3], route: null, inputs: [], doorOpen: false });
  for (const glyph of level.buttons.glyphs) assert.equal(puzzle.press(glyph), 'locked');
  assert.deepEqual(puzzle.state.inputs, []);
});

test('all 64 original tile orientations have exactly one connected solution', () => {
  const solutions = [];
  for (let a = 0; a < 4; a += 1) {
    for (let b = 0; b < 4; b += 1) {
      for (let c = 0; c < 4; c += 1) {
        if (connectedRoute(level.mural, [a, b, c])) solutions.push([a, b, c]);
      }
    }
  }
  assert.deepEqual(solutions, [[0, 0, 0]]);
});

test('the connected route joins every edge and the fixed entry and exit', () => {
  const route = connectedRoute(level.mural, [0, 0, 0]);
  assert.equal(route.length, 3);
  let height = level.mural.entryHeight;
  for (const segment of route) {
    assert.deepEqual(segment[0], [0, height]);
    assert.equal(segment.at(-1)[0], gridSize);
    height = segment.at(-1)[1];
  }
  assert.equal(height, level.mural.exitHeight);
});

test('a broken fixed endpoint prevents connection (explicit synthetic mutation)', () => {
  const changedEntry = { ...level.mural, entryHeight: 3 };
  const changedExit = { ...level.mural, exitHeight: 5 };
  assert.equal(connectedRoute(changedEntry, [0, 0, 0]), null);
  assert.equal(connectedRoute(changedExit, [0, 0, 0]), null);
});

test('clockwise turns wrap at four and freeze once connected, in all six tile orders', () => {
  for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
    const puzzle = solvedPuzzle(order);
    assert.deepEqual(puzzle.state.turns, [0, 0, 0]);
    for (const index of order) assert.equal(puzzle.rotate(index), false);
    assert.deepEqual(puzzle.state.turns, [0, 0, 0]);
  }
});

test('all 27 three-symbol sequences: only water/lamp/bird opens; all 26 wrong paths recover', () => {
  let opened = 0;
  let wrong = 0;
  for (const a of level.buttons.glyphs) {
    for (const b of level.buttons.glyphs) {
      for (const c of level.buttons.glyphs) {
        const puzzle = solvedPuzzle();
        const route = structuredClone(puzzle.state.route);
        assert.equal(puzzle.press(a), 'entered');
        assert.equal(puzzle.state.doorOpen, false);
        assert.equal(puzzle.press(b), 'entered');
        assert.equal(puzzle.state.doorOpen, false);
        const result = puzzle.press(c);
        if ([a, b, c].join('/') === 'water/lamp/bird') {
          opened += 1;
          assert.equal(result, 'opened');
          assert.equal(puzzle.state.doorOpen, true);
        } else {
          wrong += 1;
          assert.equal(result, 'wrong');
          assert.equal(puzzle.state.doorOpen, false);
          assert.deepEqual(puzzle.state.inputs, []);
          assert.deepEqual(puzzle.state.route, route);
          for (const glyph of ['water', 'lamp']) assert.equal(puzzle.press(glyph), 'entered');
          assert.equal(puzzle.press('bird'), 'opened');
        }
      }
    }
  }
  assert.deepEqual({ opened, wrong }, { opened: 1, wrong: 26 });
});

test('open door ignores additional input', () => {
  const puzzle = solvedPuzzle();
  for (const glyph of ['water', 'lamp', 'bird']) puzzle.press(glyph);
  const state = structuredClone(puzzle.state);
  assert.equal(puzzle.press('water'), 'locked');
  assert.deepEqual(puzzle.state, state);
});

test('fresh sessions share no rotations, route or input arrays with a completed session', () => {
  const previous = solvedPuzzle();
  for (const glyph of ['water', 'lamp', 'bird']) previous.press(glyph);
  const fresh = createPuzzle(level.mural);
  const independent = createPuzzle(level.mural);
  assert.deepEqual(fresh.state, { turns: [1, 2, 3], route: null, inputs: [], doorOpen: false });
  fresh.rotate(0);
  assert.deepEqual(independent.state.turns, [1, 2, 3]);
  assert.deepEqual(previous.state.turns, [0, 0, 0]);
  assert.deepEqual(level.mural.tiles.map((tile) => tile.start), [1, 2, 3]);
});
