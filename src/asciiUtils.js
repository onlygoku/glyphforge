// Character sets for image-to-ASCII
export const CHAR_SETS = {
  standard:  ' .:-=+*#%@',
  detailed:  ' .\',;!|lI?/\\rjft()1{}[]?-_+~<>i!lI;:,.',
  blocks:    ' ░▒▓█',
  minimal:   ' .:+#@',
  matrix:    ' .01',
  bold:      ' +#@',
};

export function imageToAscii(imageData, width, charSet, inverted) {
  const chars = inverted ? [...charSet].reverse().join('') : charSet;
  const { data, width: iw, height: ih } = imageData;

  const aspectRatio = 0.5; // chars are ~2x tall as wide
  const height = Math.round((ih / iw) * width * aspectRatio);

  const lines = [];

  for (let row = 0; row < height; row++) {
    let line = '';
    for (let col = 0; col < width; col++) {
      const srcX = Math.floor((col / width) * iw);
      const srcY = Math.floor((row / height) * ih);
      const idx = (srcY * iw + srcX) * 4;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];

      // Luminance
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) * (a / 255);
      const charIdx = Math.floor((lum / 255) * (chars.length - 1));
      line += chars[charIdx];
    }
    lines.push(line);
  }

  return lines.join('\n');
}

export function imageToColorAscii(imageData, width, charSet, inverted) {
  const chars = inverted ? [...charSet].reverse().join('') : charSet;
  const { data, width: iw, height: ih } = imageData;

  const aspectRatio = 0.5;
  const height = Math.round((ih / iw) * width * aspectRatio);

  const spans = [];

  for (let row = 0; row < height; row++) {
    const rowSpans = [];
    for (let col = 0; col < width; col++) {
      const srcX = Math.floor((col / width) * iw);
      const srcY = Math.floor((row / height) * ih);
      const idx = (srcY * iw + srcX) * 4;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];

      const lum = (0.299 * r + 0.587 * g + 0.114 * b) * (a / 255);
      const charIdx = Math.floor((lum / 255) * (chars.length - 1));
      const ch = chars[charIdx];

      rowSpans.push({ ch, r, g, b, a });
    }
    spans.push(rowSpans);
  }

  return spans;
}

// Simple text-to-ASCII using block characters
export const TEXT_FONTS = {
  big: {
    A: ['  #  ', ' # # ', '#####', '#   #', '#   #'],
    B: ['#### ', '#   #', '#### ', '#   #', '#### '],
    C: [' ####', '#    ', '#    ', '#    ', ' ####'],
    D: ['#### ', '#   #', '#   #', '#   #', '#### '],
    E: ['#####', '#    ', '###  ', '#    ', '#####'],
    F: ['#####', '#    ', '###  ', '#    ', '#    '],
    G: [' ####', '#    ', '# ###', '#   #', ' ####'],
    H: ['#   #', '#   #', '#####', '#   #', '#   #'],
    I: ['#####', '  #  ', '  #  ', '  #  ', '#####'],
    J: ['#####', '   # ', '   # ', '#  # ', ' ##  '],
    K: ['#   #', '#  # ', '###  ', '#  # ', '#   #'],
    L: ['#    ', '#    ', '#    ', '#    ', '#####'],
    M: ['#   #', '## ##', '# # #', '#   #', '#   #'],
    N: ['#   #', '##  #', '# # #', '#  ##', '#   #'],
    O: [' ### ', '#   #', '#   #', '#   #', ' ### '],
    P: ['#### ', '#   #', '#### ', '#    ', '#    '],
    Q: [' ### ', '#   #', '# # #', '#  # ', ' ## #'],
    R: ['#### ', '#   #', '#### ', '#  # ', '#   #'],
    S: [' ####', '#    ', ' ### ', '    #', '#### '],
    T: ['#####', '  #  ', '  #  ', '  #  ', '  #  '],
    U: ['#   #', '#   #', '#   #', '#   #', ' ### '],
    V: ['#   #', '#   #', '#   #', ' # # ', '  #  '],
    W: ['#   #', '#   #', '# # #', '## ##', '#   #'],
    X: ['#   #', ' # # ', '  #  ', ' # # ', '#   #'],
    Y: ['#   #', ' # # ', '  #  ', '  #  ', '  #  '],
    Z: ['#####', '   # ', '  #  ', ' #   ', '#####'],
    ' ': ['     ', '     ', '     ', '     ', '     '],
    '0': [' ### ', '#  ##', '# # #', '##  #', ' ### '],
    '1': ['  ## ', ' # # ', '  #  ', '  #  ', '#####'],
    '2': [' ### ', '#   #', '  ## ', ' #   ', '#####'],
    '3': ['#### ', '    #', ' ### ', '    #', '#### '],
    '4': ['#   #', '#   #', '#####', '    #', '    #'],
    '5': ['#####', '#    ', '#### ', '    #', '#### '],
    '6': [' ### ', '#    ', '#### ', '#   #', ' ### '],
    '7': ['#####', '    #', '   # ', '  #  ', '  #  '],
    '8': [' ### ', '#   #', ' ### ', '#   #', ' ### '],
    '9': [' ### ', '#   #', ' ####', '    #', ' ### '],
    '!': ['  #  ', '  #  ', '  #  ', '     ', '  #  '],
    '?': [' ### ', '#   #', '  ## ', '     ', '  #  '],
    '.': ['     ', '     ', '     ', '     ', '  #  '],
    ',': ['     ', '     ', '     ', '  #  ', ' #   '],
    '-': ['     ', '     ', '#####', '     ', '     '],
    '+': ['     ', '  #  ', '#####', '  #  ', '     '],
    ':': ['     ', '  #  ', '     ', '  #  ', '     '],
  }
};

export function textToAscii(text, fontKey = 'big', fillChar = '#', bgChar = ' ') {
  const font = TEXT_FONTS[fontKey];
  if (!font) return text;

  const upper = text.toUpperCase();
  const rows = 5;
  const lines = Array(rows).fill('');

  for (const ch of upper) {
    const glyph = font[ch] || font[' '];
    for (let r = 0; r < rows; r++) {
      const row = glyph[r] || '     ';
      lines[r] += row.replace(/#/g, fillChar).replace(/ /g, bgChar) + (bgChar === ' ' ? ' ' : bgChar);
    }
  }

  return lines.join('\n');
}

// Preset ASCII art
export const PRESETS = {
  skull: `
     ░░░░░░░░░░░
    ░░░░░░░░░░░░░
   ░░░░░░░░░░░░░░░
   ░░  ░░░░░  ░░░
   ░░  ░░░░░  ░░░
   ░░░░░░░░░░░░░░░
    ░░░▄▄░░▄▄░░░
     ░░░░░░░░░░░
      ░░░████░░░`.trim(),

  cat: `
  /\\_____/\\
 /  o   o  \\
( ==  ^  == )
 )         (
(           )
 (_________) `,

  robot: `
  _____
 |     |
 | o o |
 |  ^  |
 |_____|
 |_| |_|
 |_| |_|`,

  rocket: `
    /\\
   /  \\
  / /\\ \\
 / /  \\ \\
/_/____\\_\\
|   __   |
|  |  |  |
|__|  |__|
   |  |
  _|  |_
 (_    _)
   |  |
  /|  |\\
 / |  | \\
/__|  |__\\`,

  heart: `
  ***   ***
 *****  *****
*************
 ***********
  *********
   *******
    *****
     ***
      *`,

  sword: `
      /\\
     /  \\
    /    \\
   /  /\\  \\
  /  /  \\  \\
 /  /    \\  \\
/__/______\\__\\
     ||
     ||
     ||
    _||_`,
};
