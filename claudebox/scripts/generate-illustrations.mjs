// Generează ilustrațiile de concept (SVG static) din modelele din js/lib/models.js.
// Rulare: npm run illustrations
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderScene, svgDocument, makeCamera } from '../js/lib/iso.js';
import {
  taburetAssembled, taburetFlat, masaAssembled, masaFlat, raftAssembled, raftFlat,
  openBox, corrugatedSample, productCamera, TABURET, MASA, RAFT,
} from '../js/lib/models.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'assets', 'ilustratii');

/** @type {{ file: string, title: string, slabs: any[], camera: any, crop?: { at: number[], w: number, h: number }, shadow?: boolean, extra?: (cam: any) => string, padding?: number }[]} */
const jobs = [];

// Taburet „Muchie”
jobs.push(
  { file: 'taburet-perspectiva.svg', title: 'Taburet Muchie, perspectivă', slabs: taburetAssembled(), camera: productCamera('taburet') },
  { file: 'taburet-unghi.svg', title: 'Taburet Muchie, văzut din stânga', slabs: taburetAssembled(), camera: productCamera('taburet', {}, { azimuth: -36, elevation: 15 }) },
  { file: 'taburet-plat.svg', title: 'Taburet Muchie, piesele plate', slabs: taburetFlat(), camera: makeCamera({ azimuth: 18, elevation: 50, scale: 10, distance: 420, target: [20, 25, 0] }) },
  {
    file: 'taburet-detaliu.svg', title: 'Taburet Muchie, detaliu: urechea nervurii trecută prin fanta laturii',
    slabs: taburetAssembled(), camera: productCamera('taburet', {}, { azimuth: 48, elevation: 14, scale: 10 }),
    crop: { at: [TABURET.W - TABURET.inset, TABURET.D / 2, TABURET.tabZ + 8], w: 260, h: 260 }, shadow: false,
  },
);

// Masă laterală „Strat”
jobs.push(
  { file: 'masa-perspectiva.svg', title: 'Masă laterală Strat, perspectivă', slabs: masaAssembled(), camera: productCamera('masa') },
  { file: 'masa-unghi.svg', title: 'Masă laterală Strat, văzută din stânga', slabs: masaAssembled(), camera: productCamera('masa', {}, { azimuth: -34, elevation: 16 }) },
  { file: 'masa-plat.svg', title: 'Masă laterală Strat, piesele plate', slabs: masaFlat(), camera: makeCamera({ azimuth: 10, elevation: 58, scale: 10, distance: 520, target: [22, -20, 0] }) },
  {
    file: 'masa-detaliu.svg', title: 'Masă laterală Strat, detaliu: perforațiile și blatul cu bordură',
    slabs: masaAssembled(), camera: productCamera('masa', {}, { azimuth: 52, elevation: 18 }),
    crop: { at: [MASA.W - MASA.over, MASA.D * 0.62, MASA.H - 12], w: 300, h: 300 }, shadow: false,
  },
);

// Raft modular „Fantă”
jobs.push(
  { file: 'raft-perspectiva.svg', title: 'Raft modular Fantă, trei module în dispunere compactă', slabs: raftAssembled(), camera: productCamera('raft') },
  {
    file: 'raft-unghi.svg', title: 'Raft modular Fantă, patru module așezate orizontal',
    slabs: raftAssembled({ modules: 4, layout: 'orizontal' }),
    camera: productCamera('raft', { module: '4', dispunere: 'orizontal' }, { azimuth: -24, elevation: 18 }),
  },
  { file: 'raft-plat.svg', title: 'Raft modular Fantă, piesele plate ale unui modul', slabs: raftFlat(), camera: makeCamera({ azimuth: 14, elevation: 55, scale: 10, distance: 480, target: [50, 30, 0] }) },
  {
    file: 'raft-detaliu.svg', title: 'Raft modular Fantă, detaliu: urechile trecute prin capac',
    slabs: raftAssembled({ modules: 2, layout: 'orizontal', decor: false }),
    camera: productCamera('raft', { module: '2', dispunere: 'orizontal' }, { azimuth: 40, elevation: 30 }),
    crop: { at: [RAFT.W * 2 - 4, RAFT.D * 0.45, RAFT.H - 4], w: 280, h: 280 }, shadow: false,
  },
);

// Coș gol: o cutie deschisă
jobs.push({ file: 'cos-gol.svg', title: 'Cutie de carton deschisă și goală', slabs: openBox(), camera: makeCamera({ azimuth: 30, elevation: 34, scale: 10, distance: 300, target: [20, 15, 12] }) });

// Straturile cartonului ondulat
{
  const sample = corrugatedSample(6);
  const cam = makeCamera({ azimuth: 34, elevation: 30, scale: 12, target: [15, 10, 6] });
  jobs.push({
    file: 'material-straturi.svg',
    title: 'Straturile cartonului ondulat: fața interioară, miezul ondulat și fața exterioară',
    slabs: [...sample.bottom, ...sample.core, ...sample.top],
    camera: cam,
    padding: 40,
    extra: (c) => {
      const markers = [
        { n: 3, p: [30, 0, 0.25] },
        { n: 2, p: [30, 0, 0.5 + 6 + 2.2] },
        { n: 1, p: [30, 0, 0.5 + 6 + 4.4 + 6 + 0.25] },
      ];
      return markers.map(({ n, p }) => {
        const [x, y] = c.project(p);
        const lx = x + 46;
        return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}H${(lx - 14).toFixed(1)}" stroke="#1C1A17" fill="none" style="stroke-width:1.2px"/>` +
          `<circle cx="${lx.toFixed(1)}" cy="${y.toFixed(1)}" r="14" fill="#1C1A17"/>` +
          `<text x="${lx.toFixed(1)}" y="${(y + 5.5).toFixed(1)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#FFF8EE">${n}</text>`;
      }).join('');
    },
  });
}

await mkdir(outDir, { recursive: true });
for (const job of jobs) {
  const result = renderScene(job.slabs, job.camera, { shadow: job.shadow ?? true, idPrefix: 'il' });
  /** @type {[number, number, number, number] | undefined} */
  let viewBox;
  if (job.crop) {
    const [x, y] = job.camera.project(job.crop.at);
    viewBox = [x - job.crop.w / 2, y - job.crop.h / 2, job.crop.w, job.crop.h];
  }
  const extra = job.extra ? job.extra(job.camera) : '';
  if (job.extra) {
    // lăsăm loc pentru marcaje în dreapta
    result.bounds[2] += 70;
  }
  const svg = svgDocument({
    result, title: `Ilustrație de concept: ${job.title}`, idPrefix: 'il',
    padding: job.padding ?? 28, viewBox, extra,
  });
  await writeFile(join(outDir, job.file), svg + '\n');
  console.log(`✓ ${job.file} (${(svg.length / 1024).toFixed(1)} KB)`);
}
