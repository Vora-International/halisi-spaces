// one photo becomes two smaller ones. Drawing it again also removes the place and phone details hidden in it
export async function shrink(file) {
  let img;
  try {
    img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`${file.name} could not be opened. Use a JPG, PNG or WebP photo.`);
  }
  const make = (max, q) =>
    new Promise((ok, no) => {
      const k = Math.min(1, max / Math.max(img.width, img.height)),
        c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      const done = (b) => (b ? ok(b) : no(new Error('This phone could not prepare the photo.')));
      // Safari cannot write WebP, and hands back a PNG instead
      c.toBlob((b) => (b?.type === 'image/webp' ? ok(b) : c.toBlob(done, 'image/jpeg', q)), 'image/webp', q);
    });
  if (img.width < 600 && img.height < 600)
    throw new Error(`${file.name} is too small. Use the photo from the camera, not a screenshot.`);
  const r = { big: await make(1600, 0.82), small: await make(720, 0.78) };
  img.close?.();
  return r;
}
// sends one prepared photo and gives back its name
export async function sendPhoto(x, put, smallOf) {
  const n = crypto.randomUUID() + (x.big.type === 'image/webp' ? '.webp' : '.jpg');
  await put(smallOf(n), x.small);
  await put(n, x.big);
  return n;
}
