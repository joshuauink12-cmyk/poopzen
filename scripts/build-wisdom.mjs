import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';

const root = new URL('../',import.meta.url);
const dist = new URL('dist/',root);
const read = async path => JSON.parse(await readFile(new URL(path,root),'utf8'));
const escape = text => String(text).replace(/[&<>"']/g,char => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[char]);

export async function buildWisdom() {
  const [images,quotes,template] = await Promise.all([
    read('wisdom/images.json'),read('wisdom/quotes.json'),readFile(new URL('wisdom/credits.html',root),'utf8')
  ]);
  const imageCredits = images.map(({title,author,license,source,licenseUrl}) =>
    `<li><a href="${escape(source)}">${escape(title)}</a> · ${escape(author)} · <a href="${escape(licenseUrl)}">${escape(license)}${license === 'Public domain' ? ' / <span lang="es">Dominio público</span>' : ''}</a></li>`).join('\n');
  const works = new Map(quotes.filter(quote => quote.source).map(quote => [quote.work,quote]));
  const quoteCredits = [...works.values()].map(({work,author,source}) =>
    `<li><a href="${escape(source)}">${escape(work)}</a> · ${escape(author)}</li>`).join('\n');
  await mkdir(new URL('wisdom/images/',dist),{recursive:true});
  await Promise.all([
    writeFile(new URL('wisdom-data.js',dist),`export const images = ${JSON.stringify(images.map(
      ({id,category,title,alt,source,author,license,licenseUrl}) => ({id,category,title,alt,source,author,license,licenseUrl})
    ))};\nexport const quotes = ${JSON.stringify(quotes.map(({id,en,es,author,source}) => ({id,en,es,author,source})))};\n`),
    writeFile(new URL('wisdom-credits.html',dist),template.replace('<!-- IMAGES -->',() => imageCredits).replace('<!-- QUOTES -->',() => quoteCredits)),
    copyFile(new URL('wisdom/images.json',root),new URL('wisdom/images.json',dist)),
    ...images.map(({id}) => copyFile(new URL(`wisdom/images/${id}.webp`,root),new URL(`wisdom/images/${id}.webp`,dist)))
  ]);
}
