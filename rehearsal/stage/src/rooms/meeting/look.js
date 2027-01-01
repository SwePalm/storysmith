// The meeting room: what it looks like, and where things are. Metres. The floor is y = 0. The screen hangs at -z, the table runs away from it, the windows are at +x.
export const SCREEN = { w: 2.95, h: 1.66, x: 0.35, y: 0.98, z: -2.96 }; // y: lower edge
export const TABLE = { x: 0.3, z: 1.55, w: 1.5, l: 4.9, h: 0.74 };
export const MIRROR = TABLE.h + 0.001; // the height of the surface that shines
export const MARK = [-1.95, -1.75]; // where the presenter stands
export const WALKS = [
  [0.22, 0.15],
  [0.02, 0.4],
  [-0.15, 0.1],
  [0.18, 0.45],
  [0, 0.05],
]; // and where a few steps may take them, from there
// where the presenter's eyes go: the picture, one colleague after the other, and the one who gets the last words
export const EYES = {
  screen: [0.3, 1.8, -2.96],
  room: [
    [-0.85, 1.18, 0.5],
    [1.45, 1.18, 1.4],
    [0.3, 1.18, 4.4],
    [1.45, 1.18, 3.1],
    [-0.85, 1.18, 2.3],
    [1.45, 1.18, -0.3],
    [-0.85, 1.18, 3.1],
  ],
  last: [0.1, 1.18, 4.3],
  seats: [0.35, 1.8, -2.96], // the picture, seen from the seats
  middle: 2.2, // how far out the middle of the room is, for the feet and the chest
};
export const HEADSET = false; // in a small room nobody needs a microphone
export const ROOM = {
  plaster: "#cfc6b8",
  felt: ["#a39684", "#8d816f"], // the panels on the wall behind the presenter
  oak: ["#c79a68", "#7c5230"],
  carpet: "#7d7b78",
  chairs: ["#8a4f2c", "#c98a5c"], // the leather and its sheen
  metal: "#1b1b1c",
};
export const PEOPLE = {
  close: true, // there are few of them and the cameras are among them
  ways: [2, 0, 4, 2, 1, 4, 2, 3, 4, 0, 1, 2], // how each of them keeps their hands
  cap: 0.75,
  empty: 0,
  tops: [
    "#4f6f86",
    "#c9bfae",
    "#a8562f",
    "#e3ddd1",
    "#3f5a4e",
    "#b08d4f",
    "#7d4038",
    "#8fa3b4",
    "#39445a",
    "#d3c3b4",
    "#6a4a66",
    "#9db0a4",
  ],
  jackets: ["#3a4354", "#5a4f45", "#59635a", "#2f3338"],
  jacketed: 0.45,
};
