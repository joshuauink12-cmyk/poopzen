import {copyFile, mkdir, readdir} from 'node:fs/promises';

const assets = ['index.html','privacy.html','about.html','style.css','app.js','icon.svg','mascot.svg','data.js','locations.js','i18n.js','bristol.js','views.js','zen.js','zen-audio.js','meditation.js'];
const dist = new URL('../dist/',import.meta.url);
const audio = await readdir(new URL('../audio/',import.meta.url));
for (const name of audio.filter(name => name.endsWith('.mp3'))) assets.push('audio/'+name);
assets.push('audio/LICENSE.txt');
await mkdir(new URL('audio/',dist),{recursive:true});
await Promise.all(assets.map(name => copyFile(new URL('../'+name,import.meta.url),new URL(name,dist))));
