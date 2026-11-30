// Mural heights are measured from the top, on an eight-unit grid.
export const level = {
  room: {
    halfWidth: 5.6, front: -4.25, back: 4.25, height: 3.45,
    doorX: 3.25, doorWidth: 1.76, doorHeight: 2.72, hallEnd: -7.1,
  },
  spawn: { x: -3.5, z: 3.2, yaw: -0.42 },
  mural: {
    x: -2.45, y: 1.66, size: 0.94,
    entryHeight: 2, exitHeight: 6,
    tiles: [
      { glyph: 'water', left: 2, right: 5, start: 1 },
      { glyph: 'lamp', left: 5, right: 4, start: 2 },
      { glyph: 'bird', left: 4, right: 6, start: 3 },
    ],
  },
  buttons: { x: 0.88, y: 1.38, glyphs: ['bird', 'water', 'lamp'] },
};
