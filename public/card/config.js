// Settings for the whole card. Text, picture paths and thresholds of each page live in pages/<page>/config.js
export const CARD = {
  // Names normally come from the link (made by send.html, see sign.js). These are the defaults for links without names. Leave empty to show nothing
  to: '',
  from: '',
  note: '',          // A short note from the sender, used on the last page
  pages: ['cracker', 'stamps', 'squishy', 'fortune'],
  backgrounds: [1, 2, 2, 2],   // Whether each page uses background 1 or background 2
  snow: 46,          // Amount of falling snow, 0 turns it off
  music: true,       // Soft music box, follows the sound switch in the top right corner
  musicVolume: 0.16,
};
