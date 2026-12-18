import {buildWisdom} from './build-wisdom.mjs';
import {cp, copyFile, mkdir, readdir, rm} from 'node:fs/promises';

const assets = ['ceremony.js','hall-catalog.js','hall-images.js','hall-engine.js','hall-store.js','hall.js','wake.js','index.html','privacy.html','about.html','style.css','app.js','icon.svg','mascot.svg','data.js','locations.js','i18n.js','bristol.js','views.js','zen.js','zen-audio.js','meditation.js','narration.js','wisdom.js','wisdom-decks.js'];
const dist = new URL('../dist/',import.meta.url);
await rm(dist,{recursive:true,force:true});
const audio = await readdir(new URL('../audio/',import.meta.url));
for (const name of audio.filter(name => name.endsWith('.mp3'))) assets.push('audio/'+name);
assets.push('audio/LICENSE.txt','audio/manifest.json');
await mkdir(new URL('audio/',dist),{recursive:true});
await Promise.all(assets.map(name => copyFile(new URL('../'+name,import.meta.url),new URL(name,dist))));

await cp(new URL('../narration/',import.meta.url),new URL('narration/',dist),{recursive:true});
await cp(new URL('../revelation/',import.meta.url),new URL('revelation/',dist),{recursive:true});
await buildWisdom();
