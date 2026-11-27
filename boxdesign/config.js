export const brand = { name: 'CartonDesign', contactEmail: '', contactPhone: '', siteUrl: 'https://puslapunct.ro/demo/boxdesign/', contactNote: 'Datele de contact vor fi completate înainte de lansare.' };
// User-supplied images. No manufacturing specifications are inferred from them.
export const media = {
 taburet: {src:'assets/photos/taburet-fata.webp', preview:'assets/photos/taburet-fata-thumb.webp', srcSet:'assets/photos/taburet-fata-480.webp 480w, assets/photos/taburet-fata-800.webp 800w, assets/photos/taburet-fata.webp 1280w', width:1312, height:1199, alt:'Taburet din carton cu imprimeu geometric și muchii ondulate vizibile'},
 taburetSide: {src:'assets/photos/taburet-perspectiva.webp', preview:'assets/photos/taburet-perspectiva-thumb.webp', srcSet:'assets/photos/taburet-perspectiva-480.webp 480w, assets/photos/taburet-perspectiva-800.webp 800w, assets/photos/taburet-perspectiva.webp 1280w', width:1312, height:1199, alt:'Taburet din carton, vedere dintr-un alt unghi'},
 masa: {src:'assets/photos/masa-structura.webp', preview:'assets/photos/masa-structura-thumb.webp', srcSet:'assets/photos/masa-structura-480.webp 480w, assets/photos/masa-structura-800.webp 800w, assets/photos/masa-structura.webp 1280w', width:1536, height:1024, alt:'Masă din carton cu structură de lamele intersectate și suprafață grafică multicoloră'},
 scaun: {src:'assets/photos/scaun-imprimat.webp', preview:'assets/photos/scaun-imprimat-thumb.webp', srcSet:'assets/photos/scaun-imprimat-480.webp 480w, assets/photos/scaun-imprimat-800.webp 800w, assets/photos/scaun-imprimat.webp 1280w', width:1312, height:1199, alt:'Scaun din carton cu spătar înclinat și imprimeu geometric colorat'},
 pupitru: {src:'assets/photos/pupitru.webp', preview:'assets/photos/pupitru-thumb.webp', srcSet:'assets/photos/pupitru-480.webp 480w, assets/photos/pupitru-800.webp 800w, assets/photos/pupitru.webp 1280w', width:1312, height:1199, alt:'Pupitru din carton kraft cu suprafață albă și panou lateral perforat'},
 receptie: {src:'assets/photos/receptie-fata.webp', preview:'assets/photos/receptie-fata-thumb.webp', srcSet:'assets/photos/receptie-fata-480.webp 480w, assets/photos/receptie-fata-800.webp 800w, assets/photos/receptie-fata.webp 1280w', width:1536, height:1024, alt:'Recepție din carton kraft cu blat alb și inscripția Everest Ropack'},
 receptieSide: {src:'assets/photos/receptie-structura.webp', preview:'assets/photos/receptie-structura-thumb.webp', srcSet:'assets/photos/receptie-structura-480.webp 480w, assets/photos/receptie-structura-800.webp 800w, assets/photos/receptie-structura.webp 1280w', width:1536, height:1024, alt:'Recepție din carton, vedere cu muchii ondulate vizibile'}
};
export const photoStories = [
 {title:'Un loc pentru culoare.', category:'Scaun din carton', images:['scaun']},
 {title:'La prima întâlnire.', category:'Recepție din carton', images:['receptie','receptieSide']},
 {title:'Ideile au un punct de sprijin.', category:'Pupitru din carton', images:['pupitru']}
];
export const customization = {
 title: 'Grafica ta. Pe mobilierul tău.',
 description: 'Logo-ul, fotografia sau designul tău pot înlocui grafica din exemple. Personalizarea se realizează la comandă.',
 exampleNote: 'Everest Ropack este grafica exemplificată în fotografii, nu un imprimeu obligatoriu. Poți alege orice imagine sau identitate vizuală pentru comanda ta.',
 options: [
  {id:'logo', label:'Logo-ul tău', title:'Mobilier care vorbește despre brandul tău.', text:'În locul inscripției Everest Ropack se pot folosi numele, logo-ul și culorile brandului tău. Un punct de pornire pentru recepții, prezentări sau evenimente.'},
  {id:'imagine', label:'Orice imagine', title:'O fotografie. O ilustrație. Ideea ta.', text:'Poți propune o fotografie, o ilustrație sau o imagine proprie pentru suprafața personalizată. Grafica din fotografii este doar un exemplu de prezentare.'},
  {id:'design', label:'Design personalizat', title:'O grafică făcută pentru proiectul tău.', text:'Poți alege un design pentru o campanie, un eveniment sau un spațiu anume. Aspectul final și zonele de aplicare se stabilesc pentru produsul ales, înainte de confirmarea comenzii.'}
 ]
};
export const products = [
 {id:'taburet', name:'Taburet Plia', category:'Un loc în plus', price:189, dimensions:'32 × 32 × 43 cm', image:media.taburet.src, photo:'taburet', gallery:['taburet','taburetSide'], description:'Un volum simplu, cu o structură care surprinde. Un loc pentru pauzele mici din fiecare zi.'},
 {id:'masa', name:'Masă laterală Latura', category:'Aproape de tine', price:249, dimensions:'42 × 42 × 46 cm', image:media.masa.src, photo:'masa', gallery:['masa'], description:'Un mic punct de sprijin lângă canapea. Geometrie curată, textură caldă și loc pentru lucrurile tale.'},
 {id:'raft', name:'Raft modular Ritm', category:'Loc pentru ideile tale', price:429, dimensions:'72 × 28 × 76 cm', image:'assets/raft.svg', description:'O compoziție de spații deschise. Un concept modular pentru cărți, obiecte și noi aranjamente.'}
];
export const views = [
 {id: 'assembled', label: 'Montat'},
 {id: 'exploded', label: 'Piese separate'},
 {id: 'joint', label: 'Îmbinare'}
];
export const layouts = [
 {id: 'raft', label: 'Echilibrat', description: 'Două coloane, două niveluri.'},
 {id: 'raft-wide', label: 'Pe orizontală', description: 'Trei module într-un singur rând.'},
 {id: 'raft-tall', label: 'Pe verticală', description: 'O coloană, trei niveluri.'}
];
export function productAsset(product, view = 'assembled', layout = 'raft') {
 if (view === 'joint') return 'assets/imbinare.svg';
 const base = product.id === 'raft' ? layout : product.id;
 return `assets/${base}${view === 'exploded' ? '-exploded' : ''}.svg`;
}
export const faqs = [
 ['Pot înlocui grafica Everest Ropack cu designul meu?', 'Da. Everest Ropack este doar exemplul din fotografii. La comandă, grafica poate fi înlocuită cu logo-ul tău, o fotografie, o ilustrație sau un design personalizat. Fișierele, zonele de aplicare și aspectul final se stabilesc pentru produsul ales înainte de confirmarea comenzii.'],
 ['Cum se montează?', 'Conceptul folosește piese plane care se îmbină. Animația prezintă ideea de montaj; instrucțiunile tehnice verificate vor fi disponibile înainte de lansare.'],
 ['Ce greutate suportă?', 'Sarcina maximă este în curs de confirmare de către producător. Nu avem încă teste de rezistență verificate pentru aceste concepte.'],
 ['Cum se comportă la umezeală?', 'Comportamentul la umezeală și eventualele tratamente ale materialului sunt în curs de confirmare. Nu presupune că aceste concepte sunt potrivite pentru exterior sau spații umede.'],
 ['Cum se întreține?', 'Metoda de curățare și recomandările de întreținere vor fi completate după confirmarea materialului și a finisajelor.'],
 ['Cum se livrează?', 'Conceptul pornește de la ambalare în format plat. Ambalarea finală, costurile, zonele și termenele de livrare vor fi confirmate înainte de lansare.'],
 ['Cum se reciclează?', 'Compoziția, adezivii și finisajele trebuie confirmate înainte de a oferi indicații de reciclare. Instrucțiunile finale vor ține cont și de regulile locale de colectare.']
];
export const policies = {livrare:'Livrare', retur:'Retur', confidentialitate:'Confidențialitate', termeni:'Termeni și condiții'};
