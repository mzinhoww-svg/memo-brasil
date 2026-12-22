// Gera os assets responsivos do Revela 2.0 a partir de design-system/revela/ (fonte da verdade).
// Saída: web/public/revela/** em WebP (e AVIF onde compensa), os logos, os ícones do PWA e o favicon.
// Imagem que mudou de desenho ganha NOME NOVO (o navegador e o WhatsApp guardam pelo endereço); o arquivo antigo fica em public/.
// Uso: npm run gen:revela
import sharp from "sharp";
import { mkdir, copyFile, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const src = (p) => join(root, "design-system", "revela", p);
const out = (p) => join(root, "web", "public", "revela", p);

const jobs = [];
async function webp(input, output, width, opts = {}) {
  await mkdir(dirname(out(output)), { recursive: true });
  let img = sharp(src(input));
  if (width) img = img.resize({ width, withoutEnlargement: true });
  await img.webp({ quality: opts.quality ?? 80, alphaQuality: 90, effort: 5 }).toFile(out(output));
  jobs.push(output);
}
/** Tira a borda vazia do render e deixa com 900 px de largura. */
async function recorte(input, output) {
  await mkdir(dirname(out(output)), { recursive: true });
  const cheio = await sharp(src(input)).trim().png().toBuffer();
  await sharp(cheio).resize({ width: 900 }).webp({ quality: 82, alphaQuality: 90, effort: 5 }).toFile(out(output));
  jobs.push(output);
}
async function avif(input, output, width) {
  await mkdir(dirname(out(output)), { recursive: true });
  await sharp(src(input)).resize({ width, withoutEnlargement: true }).avif({ quality: 55, effort: 4 }).toFile(out(output));
  jobs.push(output);
}

// Câmeras 3D por embalagem (render com alfa, 3/4 frontal)
for (const w of ["festa", "casamento", "aniversario", "noite"]) {
  for (const size of [360, 640, 960]) await webp(`3d/clean/cam-${w}.png`, `3d/camera-${w}-${size}.webp`, size);
  await avif(`3d/clean/cam-${w}.png`, `3d/camera-${w}-640.avif`, 640);
  // amostras de material para o seletor de embalagem
  await webp(`embalagens/wrap-${w}.png`, `embalagens/capa-${w}.webp`, 640, { quality: 78 });
  // telas do desenho (revela/screens): câmera recortada, com os textos de exemplo, e o rótulo aberto
  await recorte(`3d/cam-${w}.png`, `ref/camera-${w}.webp`);
  await mkdir(dirname(out("ref/x")), { recursive: true });
  await copyFile(src(`embalagens/label-${w}.jpg`), out(`ref/rotulo-${w}.jpg`));
}
await recorte("3d/cam-hero.png", "ref/camera-hero.webp");
await copyFile(src("cenas/sc-camera.jpg"), out("ref/sc-maquina.jpg"));
for (const o of ["balloons", "cake", "confetti", "disco", "rings"]) await webp(`3d/obj-${o}.png`, `3d/obj-${o}.webp`, 480);

// Cenas de mockup: só para a festa de exemplo (/exemplo)
for (const c of ["aliancas", "baloes", "bolo", "bolo-natural", "brinde", "camera", "pista"]) {
  const nome = c === "camera" ? "maquina" : c; // a câmera da mesa mudou de letra
  await webp(`cenas/sc-${c}.jpg`, `exemplo/sc-${nome}-360.webp`, 360, { quality: 72 });
  await webp(`cenas/sc-${c}.jpg`, `exemplo/sc-${nome}-720.webp`, 720, { quality: 74 });
}

// Efeitos de pós
await webp("efeitos/fx-grain.png", "fx/grain.webp", 512, { quality: 70 });
await webp("efeitos/fx-bloom.png", "fx/bloom.webp", 600, { quality: 70 });
await webp("efeitos/leak.png", "fx/leak.webp", 390, { quality: 60 });

// Logos (SVG), gerados por design-system/revela/codigo/logos.py
await mkdir(out("logos"), { recursive: true });
for (const f of ["simbolo", "icone-pequeno", "simbolo-sobre-cor", "simbolo-tinta", "marca-tinta", "marca-papel"]) await copyFile(src(`logos/revela-${f}.svg`), out(`logos/revela-${f}.svg`));

// Ícones do PWA e favicon
const pwa = join(root, "web", "public", "pwa");
await mkdir(pwa, { recursive: true });
/** Desenha o SVG já no tamanho pedido, sem reamostrar um PNG. */
const icone = (nome, lado) => sharp(src(`logos/revela-${nome}.svg`), { density: Math.max(72, (72 * lado) / 64) }).resize(lado, lado).png({ compressionLevel: 9 });
for (const s of [192, 512]) await icone("simbolo", s).toFile(join(pwa, `revela-${s}.png`));
await icone("icone-mascaravel", 512).flatten().toFile(join(pwa, "revela-maskable-512.png"));
await icone("icone-apple", 180).flatten().toFile(join(pwa, "revela-apple-180.png"));
const favicons = await Promise.all([["icone-pequeno", 16], ["icone-pequeno", 32], ["simbolo", 48]].map(async ([n, lado]) => ({ lado, png: await icone(n, lado).ensureAlpha().toBuffer() })));
await writeFile(join(root, "web", "src", "app", "favicon.ico"), ico(favicons));

/** Contêiner ICO com PNG dentro (aceito por todos os navegadores atuais). */
function ico(itens) {
  const cab = Buffer.alloc(6 + 16 * itens.length);
  cab.writeUInt16LE(1, 2);
  cab.writeUInt16LE(itens.length, 4);
  let onde = cab.length;
  itens.forEach(({ lado, png }, i) => {
    const e = 6 + 16 * i;
    cab.writeUInt8(lado, e);
    cab.writeUInt8(lado, e + 1);
    cab.writeUInt16LE(1, e + 4);
    cab.writeUInt16LE(32, e + 6);
    cab.writeUInt32LE(png.length, e + 8);
    cab.writeUInt32LE(onde, e + 12);
    onde += png.length;
  });
  return Buffer.concat([cab, ...itens.map((i) => i.png)]);
}

let total = 0;
for (const j of jobs) total += (await stat(out(j))).size;
console.log(`${jobs.length} arquivos gerados em web/public/revela/, ${(total / 1024).toFixed(0)} KB (sem vídeo).`);
