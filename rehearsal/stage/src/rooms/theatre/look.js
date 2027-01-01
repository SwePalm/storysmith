// The theatre: what it looks like, and where things are. Metres. The stage floor is y = 0, its front edge z = 0, and the audience sits at +z.
export const SCREEN = { w: 7.2, h: 4.05, x: 0, y: 1.3, z: -4.7 }; // y: lower edge, metres above the stage
export const MIRROR = 0; // the height of the surface that shines
export const MARK = [-3.35, -1.75]; // where the presenter stands
export const WALKS = [
  [0.4, 0.2],
  [0.05, 0.6],
  [-0.25, 0.1],
  [0.35, 0.8],
  [0, 0.1],
]; // and where a few steps may take them, from there
// where the presenter's eyes go: the picture, one part of the room after the other, and the people who get the last words
export const EYES = {
  screen: [0.2, 2.9, -4.7],
  room: [
    [-2.2, 0.35, 3.4],
    [1.4, 0.4, 5.2],
    [0.6, 0.5, 6.0],
    [2.4, 0.35, 4.6],
    [-1.0, 0.45, 5.2],
    [0.4, 0.35, 3.0],
    [-3.3, 0.4, 4.6],
  ],
  last: [-2.3, 0.6, 5.2],
  seats: [0.3, 2.9, -4.7], // the picture, seen from the seats
  middle: 5, // how far out the middle of the room is, for the feet and the chest
};
export const HEADSET = true; // the microphone at the cheek
export const ROOM = {
  timber: ["#b08a5c", "#86603c"], // the slats behind the screen, from light to dark
  fins: "#8a5a34", // the timber along the side wall
  panels: "#4a4540",
  seats: ["#4a1d1c", "#a05048"], // the cloth and its sheen
};
export const PEOPLE = {
  empty: 0.06, // how much of the house is empty seats
  tops: [
    "#3f6b52",
    "#a8562f",
    "#c79a45",
    "#33505c",
    "#7d4038",
    "#5c6f8c",
    "#8b8f6a",
    "#b9a88e",
    "#4b3c34",
    "#6a4a66",
    "#2f3a34",
    "#94a7a0",
  ],
  jackets: ["#5a4636", "#3c4a3f", "#6f6a5e", "#2f3540"],
  jacketed: 0.22,
};
