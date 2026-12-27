/** Verkleint een foto tot hoogstens 1400 px en haalt zo ook de verborgen gegevens (plaats, toestel) eruit. */
export async function verklein(bestand) {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(bestand.type)) throw new Error('Kies een foto (JPG, PNG of WebP).');
  if (bestand.size > 20e6) throw new Error('Deze foto is te groot. Kies er een van minder dan 20 MB.');
  const b = await createImageBitmap(bestand).catch(() => { throw new Error('Deze foto kan niet geopend worden.'); }), f = Math.min(1, 1400 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * f); c.height = Math.round(b.height * f); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close();
  return new Promise((ok, nee) => c.toBlob((x) => (x ? ok(x) : nee(new Error('Bewaren van de foto lukt niet.'))), 'image/jpeg', 0.78));
}
