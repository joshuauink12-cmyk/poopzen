import {copyFile, mkdir} from 'node:fs/promises';

const assets = ['index.html','style.css','app.js','icon.svg','mascot.svg','data.js','i18n.js','bristol.js','views.js','zen.js'];
const dist = new URL('../dist/',import.meta.url);
await mkdir(dist,{recursive:true});
await Promise.all(assets.map(name => copyFile(new URL('../'+name,import.meta.url),new URL(name,dist))));
