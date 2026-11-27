// Reads the screenshot reproduce.sh takes of two 100x100 dp Views, each with outlineWidth: 8 and outlineOffset: -16,
// so a ring 8 to 16 dp inside the box: the first holds a pink child filling it, the second nothing. Samples the middle
// of the ring's left side and the box's centre in each. Exits 1 while the ring shows on the empty View and the child's
// pink shows where the ring is on the other, 0 once the ring draws over the child, 2 when the run cannot tell.
// Usage: node check-outline.mjs <screenshot.png> <over a child l,t,r,b> <no child l,t,r,b>
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

function fail(message) {
  console.log(`step failed: ${message}`);
  process.exit(2);
}

function paeth(left, up, upLeft) {
  const estimate = left + up - upLeft;
  const toLeft = Math.abs(estimate - left);
  const toUp = Math.abs(estimate - up);
  const toUpLeft = Math.abs(estimate - upLeft);
  if (toLeft <= toUp && toLeft <= toUpLeft) {
    return left;
  }
  return toUp <= toUpLeft ? up : upLeft;
}

function predictor(filter, left, up, upLeft) {
  switch (filter) {
    case 0:
      return 0;
    case 1:
      return left;
    case 2:
      return up;
    case 3:
      return (left + up) >> 1;
    case 4:
      return paeth(left, up, upLeft);
    default:
      throw new Error(`unknown PNG row filter ${filter}`);
  }
}

function decodePng(path) {
  const file = readFileSync(path);
  if (file.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    throw new Error(`${path} is not a PNG`);
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  const compressed = [];
  while (offset < file.length) {
    const length = file.readUInt32BE(offset);
    const type = file.toString('latin1', offset + 4, offset + 8);
    const body = file.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      const [bitDepth, colorType] = [body[8], body[9]];
      const interlaced = body[12] !== 0;
      if (bitDepth !== 8 || interlaced || (colorType !== 2 && colorType !== 6)) {
        throw new Error(`${path} is not an 8-bit, non-interlaced RGB or RGBA PNG`);
      }
      channels = colorType === 6 ? 4 : 3;
    } else if (type === 'IDAT') {
      compressed.push(body);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }
  const filtered = inflateSync(Buffer.concat(compressed));
  const stride = width * channels;
  const pixels = Buffer.alloc(height * stride);
  const emptyRow = Buffer.alloc(stride);
  for (let row = 0; row < height; row += 1) {
    const filter = filtered[row * (stride + 1)];
    const line = filtered.subarray(row * (stride + 1) + 1, (row + 1) * (stride + 1));
    const current = pixels.subarray(row * stride, (row + 1) * stride);
    const previous = row > 0 ? pixels.subarray((row - 1) * stride, row * stride) : emptyRow;
    for (let index = 0; index < stride; index += 1) {
      const left = index >= channels ? current[index - channels] : 0;
      const upLeft = index >= channels ? previous[index - channels] : 0;
      current[index] = (line[index] + predictor(filter, left, previous[index], upLeft)) & 0xff;
    }
  }
  return { width, height, channels, pixels };
}

function parseBounds(argument, what, image) {
  const match = /^(\d+),(\d+),(\d+),(\d+)$/.exec(argument ?? '');
  if (!match) {
    fail(`the bounds of the ${what} are "${argument}", not "<left>,<top>,<right>,<bottom>"`);
  }
  const [left, top, right, bottom] = match.slice(1).map(Number);
  if (left >= right || top >= bottom || right > image.width || bottom > image.height) {
    fail(`the bounds of the ${what}, ${argument}, are not inside the ${image.width}x${image.height} screenshot`);
  }
  return { left, top, right, bottom };
}

function colourAt(image, x, y) {
  const at = (Math.round(y) * image.width + Math.round(x)) * image.channels;
  return [image.pixels[at], image.pixels[at + 1], image.pixels[at + 2]];
}

const named = {
  'blue (the outline)': [0x00, 0x00, 0xff],
  'pink (the child)': [0xff, 0xc0, 0xcb],
  'light blue (the background)': [0xad, 0xd8, 0xe6],
};

function nameOf(colour) {
  for (const [name, [r, g, b]] of Object.entries(named)) {
    if (Math.abs(colour[0] - r) <= 12 && Math.abs(colour[1] - g) <= 12 && Math.abs(colour[2] - b) <= 12) {
      return name;
    }
  }
  return `rgb(${colour.join(', ')})`;
}

// The middle of the ring's left side, 12 dp in from the box's left edge, and the box's centre.
function sample(image, box, what) {
  const dp = (box.right - box.left) / 100;
  const middle = (box.top + box.bottom) / 2;
  const ring = nameOf(colourAt(image, box.left + 12 * dp, middle));
  const centre = nameOf(colourAt(image, (box.left + box.right) / 2, middle));
  console.log(`${what}: ${(box.right - box.left)}x${box.bottom - box.top} px; 12 dp inside its left edge, where the ring is: ${ring}; its centre: ${centre}`);
  return { ring, centre };
}

const [screenshot, overChildArgument, noChildArgument] = process.argv.slice(2);
let image;
try {
  image = decodePng(screenshot);
} catch (error) {
  fail(error.message);
}
const overChild = sample(image, parseBounds(overChildArgument, 'view with a child', image), 'outline over a child');
const noChild = sample(image, parseBounds(noChildArgument, 'view with no child', image), 'outline, no child');

if (noChild.ring !== 'blue (the outline)' || noChild.centre !== 'light blue (the background)') {
  console.log('SUMMARY: the view with no child does not show the ring where the run looks for it, so the run cannot tell');
  process.exit(2);
}
if (overChild.ring === 'blue (the outline)') {
  console.log('SUMMARY: the outline draws over the child, as CSS paints an outline over the element\'s content; exit 0');
  process.exit(0);
}
if (overChild.ring === 'pink (the child)') {
  console.log('SUMMARY: the outline lies under the child that covers the view, so the child hides it; exit 1');
  process.exit(1);
}
console.log(`SUMMARY: where the ring is on the view with a child the run finds ${overChild.ring}, neither the outline nor the child`);
process.exit(2);
