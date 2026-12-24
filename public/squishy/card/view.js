// Framing inside the card: the smallest width and height that must fit, and where the camera points (coordinates of the toy itself, origin in the middle of the body, y up).
// The embedded page, the still pictures (tools/squishy_poster.cjs) and the mitten on page 3 all use these values so that they line up. Render the still pictures again after changing them.
export const VIEW = {
  gingerbread: { w: 7.1, h: 9.75, x: -.43, y: .80 },
  sock: { w: 6.5, h: 8.75, x: 0, y: .90 },
  snowman: { w: 6.5, h: 8.75, x: 0, y: .90 },
};
