import {mkdir,copyFile,cp,readFile} from 'node:fs/promises';
import {products, views, layouts, productAsset, media} from '../config.js';
await mkdir('dist',{recursive:true});
for (const file of ['index.html','style.css','app.js','enhancements.js','config.js']) await copyFile(file,`dist/${file}`);
await cp('assets','dist/assets',{recursive:true});
for(const product of products) for(const view of views) for(const layout of layouts) {const asset=productAsset(product,view.id,layout.id);const svg=await readFile(asset,'utf8');if(!svg.includes('<svg'))throw new Error(`Ilustrație invalidă: ${asset}`);}
for(const item of Object.values(media)) {const file=await readFile(item.src);if(file.toString('ascii',0,4)!=='RIFF'||file.toString('ascii',8,12)!=='WEBP')throw new Error(`Imagine invalidă: ${item.src}`);await readFile(item.preview);for(const candidate of item.srcSet.split(',')) await readFile(candidate.trim().split(' ')[0]);}
console.log('Build static complet: dist/ — SVG-uri și imagini furnizate validate.');
