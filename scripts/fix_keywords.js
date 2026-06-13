import fs from 'fs';
import path from 'path';

const filePath = path.join(process.cwd(), 'scripts', 'version_metadata_localizations.json');
const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

// Apply specific shortenings to keep keywords strictly under 100 characters
if (data.fi) data.fi.keywords = "levytila,tallennustila,puhdistaja,visualisoija,kansion koko,levykartta,analysaattori,roskakori";
if (data.hu) data.hu.keywords = "lemezterület,tárhely,tisztító,vizualizáló,mappaméret,lemez térkép,elemző,kuka,mac tisztítás";
if (data.it) data.it.keywords = "spazio disco,archiviazione,pulizia,visualizzatore,dimensione cartella,mappa disco,analizzatore";
if (data.pl) data.pl.keywords = "miejsce na dysku,pamięć,czyszczenie,wizualizacja,rozmiar folderu,mapa dysku,analizator,kosz,mac";
if (data['pt-BR']) data['pt-BR'].keywords = "espaço em disco,armazenamento,limpeza,visualizador,tamanho de pasta,mapa de disco,analisador,lixo";
if (data['pt-PT']) data['pt-PT'].keywords = "espaço em disco,armazenamento,limpeza,visualizador,tamanho de pasta,mapa de disco,analisador,lixo";
if (data.ro) data.ro.keywords = "spatiu disc,stocare,curatare,vizualizator,dimensiune dosar,harta disc,analizator,cos gunoi,mac";
if (data.sk) data.sk.keywords = "diskový priestor,úložisko,čistič,vizualizátor,veľkosť priečinka,mapa disku,analyzátor,kôš,mac";
if (data.th) data.th.keywords = "พื้นที่ดิสก์,พื้นที่เก็บข้อมูล,ตัวล้างพื้นที่,ตัวแสดงภาพดิสก์,ขนาดโฟลเดอร์,ถังขยะ,ล้างเครื่องmac";
if (data.uk) data.uk.keywords = "дисковий простір,очищення диска,аналізатор диска,розмір папок,карта диска,смітник,очистити мак";

fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
console.log('✓ Successfully shortened keywords in version_metadata_localizations.json');
