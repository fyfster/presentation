import {initEnhancements} from '../enhancements.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {brand,products,faqs,policies,views,layouts,productAsset,media,photoStories,customization} from '../config.js';
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const code=(await readFile(new URL('../app.js',import.meta.url),'utf8')).replace(/^import .*?;\n/gm,'');
function boot(saved){const dom=new JSDOM(html,{url:'https://pliu.test/',runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window;w.initEnhancements=initEnhancements;w.brand=brand;w.products=products;w.faqs=faqs;w.policies=policies;w.views=views;w.layouts=layouts;w.productAsset=productAsset;w.media=media;w.photoStories=photoStories;w.customization=customization;w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.IntersectionObserver=class{observe(){}disconnect(){}};w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};if(saved)w.localStorage.setItem('pliu-cart',saved);w.eval(code);return dom;}
function route(w,hash){w.location.hash=hash;w.dispatchEvent(new w.HashChangeEvent('hashchange'));}
function click(w,selector){const el=w.document.querySelector(selector);assert.ok(el,selector);el.click();}
test('catalog, toate paginile de produs și politicile incomplete',()=>{const d=boot();const w=d.window;assert.equal(w.document.querySelectorAll('.product-card').length,3);for(const p of products){route(w,`produs/${p.id}`);assert.equal(w.document.querySelector('h1').textContent,p.name);assert.equal(w.document.querySelector('.gallery-image').getAttribute('src'),p.image);click(w,'[data-view="1"]');assert.equal(w.document.querySelector('.gallery-image').getAttribute('src'),productAsset(p,'exploded'));click(w,'[data-view="2"]');assert.equal(w.document.querySelector('.gallery-image').getAttribute('src'),'assets/imbinare.svg');}for(const key of Object.keys(policies)){route(w,`info/${key}`);assert.match(w.document.querySelector('main').textContent,/nu este completată/);}d.window.close();});
test('adăugare, cantitate, total, persistență, eliminare și coș gol',()=>{const d=boot();const w=d.window;route(w,'produs/taburet');w.document.querySelector('#quantity').value='2';click(w,'#add-product');assert.equal(w.document.querySelector('#cart-count').textContent,'2');assert.match(w.document.querySelector('#toast').textContent,/adăugat/);assert.match(w.document.querySelector('#cart-total').textContent,/378/);assert.deepEqual(JSON.parse(w.localStorage.getItem('pliu-cart')),{taburet:2});click(w,'#cart-open');assert.equal(w.document.querySelector('#cart').open,true);const q=w.document.querySelector('[data-cart-qty]');q.value='3';q.dispatchEvent(new w.Event('change',{bubbles:true}));assert.match(w.document.querySelector('#cart-total').textContent,/567/);const copy=boot(w.localStorage.getItem('pliu-cart'));assert.equal(copy.window.document.querySelector('#cart-count').textContent,'3');copy.window.close();click(w,'[data-remove]');assert.equal(w.document.querySelector('#cart-count').textContent,'0');assert.match(w.document.querySelector('#cart-items').textContent,/este gol/);assert.equal(w.document.querySelector('#cart-total').textContent,'');d.window.close();});
test('date corupte în storage, limite și cantități invalide',()=>{for(const saved of ['invalid','null','{"taburet":-2,"masa":"9","raft":999}']){const d=boot(saved);assert.ok(Number(d.window.document.querySelector('#cart-count').textContent)<=99);d.window.close();}const d=boot();const w=d.window;route(w,'produs/masa');w.document.querySelector('#quantity').value='0';click(w,'#add-product');assert.equal(w.document.querySelector('#cart-count').textContent,'0');d.window.close();});
test('montaj selectabil, meniu mobil și întrebări',()=>{const d=boot();const w=d.window;for(let i=0;i<3;i++){click(w,`[data-step="${i}"]`);assert.equal(w.document.querySelector('.assembly-art').dataset.stage,String(i));assert.equal(w.document.querySelectorAll('[data-step][aria-pressed="true"]').length,1);}click(w,'#menu-toggle');assert.equal(w.document.querySelector('#menu-toggle').getAttribute('aria-expanded'),'true');w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(w.document.querySelector('#menu-toggle').getAttribute('aria-expanded'),'false');assert.equal(w.document.querySelectorAll('details').length,7);assert.ok(w.document.querySelector('details summary'));d.window.close();});

test('atelier: produse, vederi distincte și configurații conceptuale ale raftului',()=>{const d=boot();const w=d.window;click(w,'[data-studio-product="raft"]');assert.equal(w.document.querySelector('#studio-layouts').hidden,false);click(w,'[data-studio-view="exploded"]');click(w,'[data-layout-choice="raft-wide"][data-target="studio"]');assert.equal(w.document.querySelector('#studio-image').getAttribute('src'),'assets/raft-wide-exploded.svg');assert.equal(w.document.querySelector('#studio-link').getAttribute('href'),'#produs/raft');click(w,'[data-studio-product="masa"]');assert.equal(w.document.querySelector('#studio-layouts').hidden,true);assert.equal(w.document.querySelector('#studio-image').getAttribute('src'),'assets/masa-exploded.svg');route(w,'produs/raft');click(w,'[data-layout-choice="raft-tall"][data-target="detail"]');assert.equal(w.document.querySelector('.gallery-image').getAttribute('src'),'assets/raft-tall.svg');click(w,'#add-product');assert.deepEqual(JSON.parse(w.localStorage.getItem('pliu-cart')),{raft:1});assert.match(w.document.querySelector('#cart-total').textContent,/429/);d.window.close();});

test('imagini furnizate: prima secțiune, galerie foto și vederile recepției',()=>{const d=boot();const w=d.window;assert.equal(w.document.querySelector('.hero-product').getAttribute('src'),media.receptie.src);assert.equal(w.document.querySelectorAll('.photo-story').length,3);click(w,'[data-story="receptieSide"]');assert.equal(w.document.querySelector('[data-story-image="receptieSide"]').hidden,false);assert.equal(w.document.querySelector('[data-story-image="receptie"]').hidden,true);route(w,'produs/taburet');click(w,'[data-photo="taburetSide"]');assert.equal(w.document.querySelector('.gallery-image').getAttribute('src'),media.taburetSide.src);assert.equal(w.document.querySelector('.detail-art .concept').textContent,'Imagine furnizată');click(w,'[data-view="1"]');assert.equal(w.document.querySelector('.detail-art .concept').textContent,'Ilustrație de concept');assert.match(w.document.querySelector('.view-caption').textContent,/separat de produsul fotografiat/);click(w,'[data-photo="taburet"]');assert.equal(w.document.querySelector('.gallery-image').getAttribute('src'),media.taburet.src);assert.equal(w.document.querySelectorAll('[data-view][aria-pressed="true"]').length,0);d.window.close();});

test('vizualizator: galerie, tastatură, zoom și revenirea focusului',()=>{
 const d=boot();const w=d.window;
 route(w,'produs/taburet');
 const trigger=w.document.querySelector('.detail-art [data-enlarge]');trigger.click();
 const viewer=w.document.querySelector('#image-viewer');
 assert.equal(viewer.open,true);
 assert.equal(viewer.querySelector('#viewer-image').getAttribute('src'),media.taburet.src);
 viewer.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
 assert.equal(viewer.querySelector('#viewer-image').getAttribute('src'),media.taburetSide.src);
 click(w,'[data-viewer-zoom]');
 assert.equal(viewer.querySelector('[data-viewer-zoom]').getAttribute('aria-pressed'),'true');
 viewer.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));
 assert.equal(viewer.querySelector('#viewer-image').getAttribute('src'),media.taburetSide.src);
 click(w,'[data-viewer-close]');
 assert.equal(viewer.open,false);
 assert.equal(w.document.activeElement,trigger);
 assert.equal(w.document.body.classList.contains('modal-open'),false);
 d.window.close();
});

test('vizualizator: perspectiva selectată a recepției și închiderea la navigare',()=>{
 const d=boot();const w=d.window;
 click(w,'[data-story="receptieSide"]');
 click(w,'.story-1 [data-enlarge]');
 const viewer=w.document.querySelector('#image-viewer');
 assert.equal(viewer.querySelector('img').getAttribute('src'),media.receptieSide.src);
 click(w,'[data-viewer-prev]');
 assert.equal(viewer.querySelector('img').getAttribute('src'),media.receptie.src);
 route(w,'produs/masa');
 assert.equal(viewer.open,false);
 assert.equal(w.document.querySelectorAll('#image-viewer').length,1);
 assert.equal(w.document.title,`${products[1].name} · ${brand.name}`);
 d.window.close();
});

test('partajare: fallback manual și copiere reală a URL-ului cu prefixul demo',async()=>{
 const d=boot();const w=d.window;
 w.history.replaceState(null,'','/demo/boxdesign/');
 route(w,'produs/taburet');
 click(w,'[data-share-product]');
 await Promise.resolve();
 const fallback=w.document.querySelector('.share-fallback');
 assert.equal(fallback.hidden,false);
 assert.equal(fallback.querySelector('input').value,'https://pliu.test/demo/boxdesign/#produs/taburet');
 let copied;
 Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async text=>{copied=text;}},configurable:true});
 click(w,'[data-share-product]');
 await Promise.resolve();
 assert.equal(copied,w.location.href);
 assert.match(w.document.querySelector('#toast').textContent,/a fost copiat/);
 route(w,'%invalid');
 assert.ok(w.document.querySelector('.hero'));
 d.window.close();
});

test('identitate, ancore fără duplicate și metadate pentru subfolderul publicat',()=>{
 const d=boot();const w=d.window;
 const ids=[...w.document.querySelectorAll('[id]')].map(el=>el.id);
 assert.equal(new Set(ids).size,ids.length);
 assert.equal(w.document.querySelector('header .logo').textContent,'CartonDesign');
 assert.ok(w.document.querySelector('.closing#contact'));
 assert.equal(w.document.querySelector('link[rel="canonical"]').href,brand.siteUrl);
 assert.equal(w.document.querySelector('meta[property="og:site_name"]').content,brand.name);
 assert.equal(w.document.querySelector('.contact-panel a[href^="mailto:"]'),null);
 d.window.close();
});

test('personalizare la comandă: grafica este un exemplu, opțiuni selectabile și acces din produs',()=>{const d=boot();const w=d.window;assert.equal(w.document.querySelector('header .logo').textContent,'CartonDesign');const section=w.document.querySelector('#personalizare');assert.match(section.textContent,/Everest Ropack/);assert.match(section.textContent,/orice imagine/i);assert.equal(section.querySelector('img').getAttribute('src'),media.receptie.src);for(const option of customization.options){click(w,`[data-customization="${option.id}"]`);assert.equal(w.document.querySelector('#customization-description h3').textContent,option.title);assert.equal(w.document.querySelectorAll('[data-customization][aria-pressed="true"]').length,1);}assert.equal(section.querySelector('img').getAttribute('src'),media.receptie.src);route(w,'produs/taburet');assert.ok(w.document.querySelector('.product-custom-note a[href="#personalizare"]'));d.window.close();});
