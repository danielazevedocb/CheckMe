import { Buffer } from 'node:buffer';
import { resolve } from 'node:path';
import sharp from 'sharp';

const IMAGES_DIR = resolve('assets', 'images');
const SOURCE = resolve(IMAGES_DIR, 'icon-source.png');

const GREEN = { r: 18, g: 212, b: 159 };
const HOODIE = { r: 255, g: 92, b: 34 };
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

/**
 * Medidas na arte original (1024x1024). O círculo contém a pessoa inteira, menos o moletom,
 * que continua até a borda de baixo. Ao trocar a arte, atualize estes valores.
 */
const ART = { centerX: 515, centerY: 535, radius: 368, hoodieBottom: 846 };

/** O Android mostra 72 dos 108 dp de cada camada e só garante o círculo central de 66 dp. */
const LAYER_SIZE = 1080;
const VISIBLE_SIZE = 720;
const SAFE_RADIUS = 325;

/** Troca o fundo verde por transparência e devolve a pessoa na posição final da camada. */
async function createForeground() {
  const { data, info } = await sharp(SOURCE).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const scale = SAFE_RADIUS / ART.radius;
  // Altura da arte necessária para o moletom chegar ao fim da camada.
  const artHeight = Math.ceil(ART.centerY + LAYER_SIZE / 2 / scale) + 1;
  const pixels = Buffer.alloc(width * artHeight * 4);

  for (let y = 0; y < artHeight; y += 1) {
    const sourceY = Math.min(y, ART.hoodieBottom, height - 1);
    for (let x = 0; x < width; x += 1) {
      const from = (sourceY * width + x) * 3;
      const to = (y * width + x) * 4;
      const distance = Math.hypot(data[from] - GREEN.r, data[from + 1] - GREEN.g, data[from + 2] - GREEN.b);
      const alpha = Math.min(1, Math.max(0, (distance - 28) / 60));
      if (alpha === 0) continue;

      if (y > ART.hoodieBottom) {
        // Cor lisa: repetir a última linha da arte deixaria riscos verticais.
        pixels.set([HOODIE.r, HOODIE.g, HOODIE.b, Math.round(alpha * 255)], to);
        continue;
      }

      // Retira o verde misturado nas bordas suavizadas.
      const unmix = (value, green) => Math.min(255, Math.max(0, Math.round((value - green * (1 - alpha)) / alpha)));
      pixels[to] = unmix(data[from], GREEN.r);
      pixels[to + 1] = unmix(data[from + 1], GREEN.g);
      pixels[to + 2] = unmix(data[from + 2], GREEN.b);
      pixels[to + 3] = Math.round(alpha * 255);
    }
  }

  const person = await sharp(pixels, { raw: { width, height: artHeight, channels: 4 } })
    .resize(Math.round(width * scale), Math.round(artHeight * scale), { fit: 'fill' })
    .png()
    .toBuffer();
  const left = Math.round(LAYER_SIZE / 2 - ART.centerX * scale);
  const top = Math.round(LAYER_SIZE / 2 - ART.centerY * scale);
  const personHeight = Math.min(Math.round(artHeight * scale), LAYER_SIZE - top);

  return sharp({ create: { width: LAYER_SIZE, height: LAYER_SIZE, channels: 4, background: TRANSPARENT } })
    .composite([
      {
        input: await sharp(person)
          .extract({ left: 0, top: 0, width: Math.round(width * scale), height: personHeight })
          .toBuffer(),
        left,
        top,
      },
    ])
    .png()
    .toBuffer();
}

/** Parte da camada que aparece na tela, sobre o fundo verde. */
async function createVisibleIcon(foreground) {
  const offset = (LAYER_SIZE - VISIBLE_SIZE) / 2;
  const flat = await sharp(foreground).flatten({ background: GREEN }).toBuffer();
  return sharp(flat)
    .extract({ left: offset, top: offset, width: VISIBLE_SIZE, height: VISIBLE_SIZE })
    .png()
    .toBuffer();
}

/** O Android usa só a transparência desta imagem, então ela é um símbolo próprio, e não a ilustração. */
const MONOCHROME_SVG = `
  <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 108 108">
    <mask id="m">
      <rect width="108" height="108" fill="white"/>
      <rect x="42" y="30" width="24" height="12" rx="4" fill="black"/>
      <path d="M43 60 l8 8 l15 -17" fill="none" stroke="black" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    </mask>
    <g transform="translate(54 54) scale(0.82) translate(-54 -55)">
      <rect x="33" y="33" width="42" height="50" rx="7" fill="white" mask="url(#m)"/>
      <rect x="45" y="27" width="18" height="12" rx="4" fill="white"/>
    </g>
  </svg>`;

const save = (image, name) => image.png().toFile(resolve(IMAGES_DIR, name));

async function main() {
  const foreground = await createForeground();
  const icon = await createVisibleIcon(foreground);
  const splashSize = 1024;
  const circle = Buffer.from(
    `<svg width="${splashSize}" height="${splashSize}"><circle cx="512" cy="512" r="512"/></svg>`,
  );

  await Promise.all([
    save(sharp(icon).resize(1024, 1024).removeAlpha(), 'icon.png'),
    save(sharp(icon).resize(256, 256).removeAlpha(), 'favicon.png'),
    save(sharp(foreground), 'android-icon-foreground.png'),
    save(
      sharp({ create: { width: LAYER_SIZE, height: LAYER_SIZE, channels: 3, background: GREEN } }),
      'android-icon-background.png',
    ),
    save(sharp(Buffer.from(MONOCHROME_SVG)), 'android-icon-monochrome.png'),
    // O círculo verde mantém o cabelo visível sobre o fundo escuro da abertura.
    save(
      sharp(icon).resize(splashSize, splashSize).ensureAlpha().composite([{ input: circle, blend: 'dest-in' }]),
      'splash-icon.png',
    ),
  ]);
  console.log('✔ Assets atualizados a partir de icon-source.png');
}

main().catch((error) => {
  console.error('Erro ao gerar assets', error);
  process.exitCode = 1;
});
