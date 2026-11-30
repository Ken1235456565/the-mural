export const gridSize = 8;

export function tileRoute({ left, right }) {
  return [[0, left], [1.7, left], [4, 4], [6.3, right], [8, right]];
}

function rotatePoint([x, y], turns) {
  for (let step = 0; step < turns; step += 1) {
    [x, y] = [gridSize - y, x];
  }
  return [x, y];
}

export function connectedRoute(mural, turns) {
  let height = mural.entryHeight;
  const segments = [];

  for (const [index, tile] of mural.tiles.entries()) {
    const points = tileRoute(tile).map((point) => rotatePoint(point, turns[index]));
    if (points[0][0] > points.at(-1)[0]) points.reverse();
    if (points[0][0] !== 0 || points[0][1] !== height || points.at(-1)[0] !== gridSize) {
      return null;
    }
    height = points.at(-1)[1];
    segments.push(points);
  }
  return height === mural.exitHeight ? segments : null;
}

export function createPuzzle(mural) {
  const state = {
    turns: mural.tiles.map((tile) => tile.start),
    route: null,
    inputs: [],
    doorOpen: false,
  };
  const answer = mural.tiles.map((tile) => tile.glyph);

  return {
    state,
    rotate(index) {
      if (state.route) return false;
      state.turns[index] = (state.turns[index] + 1) % 4;
      state.route = connectedRoute(mural, state.turns);
      return true;
    },
    press(glyph) {
      if (!state.route || state.doorOpen) return 'locked';
      state.inputs.push(glyph);
      if (state.inputs.length < answer.length) return 'entered';
      if (answer.every((sign, index) => sign === state.inputs[index])) {
        state.doorOpen = true;
        return 'opened';
      }
      state.inputs.length = 0;
      return 'wrong';
    },
  };
}
