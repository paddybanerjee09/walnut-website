import { copyFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';

// Optional offline preparation only. Builds consume the committed outputs.
for (const folder of ['brand', 'portraits', 'fonts']) {
  await mkdir('public/' + folder, { recursive: true });
}
const logo = sharp('assets/walnut-assets/WalnutLogo_Asset.png');
await logo.clone().resize(64).png({ palette: true }).toFile('public/brand/favicon.png');
for (const width of [128, 320, 640]) {
  await logo.clone().resize(width).webp({ quality: 91 }).toFile(`public/brand/walnut-${width}.webp`);
}
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#fff2ce' } })
  .composite([{ input: await logo.clone().resize(540).png().toBuffer() }])
  .png({ palette: true }).toFile('public/brand/share.png');

// Resize the complete frame. The CSS focal points own the crop.
for (const person of ['Summer_Maloor', 'Laisha_Soni', 'Jahanvi_Shah', 'Paddy_Banerjee', 'David_Jedlovsky']) {
  const src = `assets/headshots/${person}_Headshot.${person === 'Paddy_Banerjee' ? 'jpeg' : 'png'}`;
  const name = person.split('_')[0].toLowerCase();
  for (const edge of [320, 640]) {
    await sharp(src).autoOrient()
      .resize(edge, edge, { fit: 'outside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toFile(`public/portraits/${name}-${edge}.webp`);
  }
}
for (const file of ['Caligo.ttf', 'Roman.ttf']) {
  await copyFile('assets/fonts/' + file, 'public/fonts/' + file);
}
