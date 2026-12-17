import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {drawWisdom} from '../wisdom-decks.js';

const dir = new URL('../wisdom/',import.meta.url);
const read = async name => JSON.parse(await readFile(new URL(name,dir),'utf8'));
const [images,quotes] = await Promise.all([read('images.json'),read('quotes.json')]);

function distribution(items) {
  const counts = {};
  for (const {category} of items) counts[category] = (counts[category] ?? 0) + 1;
  return counts;
}

test('curated offline library has complete reuse records, valid WebP files and no detected duplicates', async () => {
  assert.deepEqual(distribution(images),{
    historical:25,'public-figures':20,occupations:25,paintings:25,medieval:20,
    fantasy:20,vintage:20,animals:20,science:15,objects:10
  });
  assert.equal(new Set(images.map(item => item.id)).size,images.length);
  assert.equal(new Set(images.map(item => item.sourceSha1)).size,images.length);
  assert.equal(new Set(images.map(item => item.sha256)).size,images.length);
  const bytes = images.reduce((size,image) => size+image.bytes,0);
  assert.ok(bytes >= 4_000_000 && bytes <= 15_000_000, `Compressed library: ${bytes} bytes`);
  assert.equal((await readdir(new URL('images/',dir))).length,images.length);
  const hashes = images.map(({dHash}) => {
    assert.match(dHash,/^[\da-f]{16}$/);
    return BigInt('0x'+dHash);
  });
  for (const [index,image] of images.entries()) {
    assert.match(image.id,/^\d+$/);
    assert.ok(image.title && image.author && image.alt.en && image.alt.es && image.rightsBasis.length);
    assert.match(image.source,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    // Never infer a photograph's public-domain status from tags on its subject.
    const byTags = image.rightsBasis.filter(tag => tag.startsWith('CC-BY-'));
    if (byTags.length) {
      assert.ok(byTags.includes(image.license.replaceAll(' ','-')),image.id);
      const path = image.license.slice(3).toLowerCase().replace(' ','/');
      assert.equal(image.licenseUrl.replace(/\/$/,''),'https://creativecommons.org/licenses/'+path);
    }
    assert.match(image.license,/^(Public domain|CC0|CC BY [\d.]+)$/);
    assert.match(image.licenseUrl,/^https:\/\//);
    assert.equal(image.attributionRequired,image.license.startsWith('CC BY'));
    assert.ok(Math.max(image.width,image.height) <= 960 && Math.min(image.width,image.height) > 0);
    const file = await readFile(new URL(`images/${image.id}.webp`,dir));
    assert.equal(file.toString('ascii',0,4),'RIFF');
    assert.equal(file.toString('ascii',8,12),'WEBP');
    assert.equal(file.toString('ascii',12,16),'VP8 ');
    assert.equal((file.readUInt16LE(26) & 0x3fff),image.width);
    assert.equal((file.readUInt16LE(28) & 0x3fff),image.height);
    assert.equal(file.readUInt32LE(16) + (file.readUInt32LE(16) % 2) + 20,file.length);
    assert.equal(file.readUInt32LE(4) + 8,file.length);
    assert.equal(file.length,image.bytes);
    assert.ok(file.length <= 150_000);
    assert.equal(createHash('sha256').update(file).digest('hex'),image.sha256);
    for (let other = 0; other < index; other++) {
      const differences = (hashes[index] ^ hashes[other]).toString(2).replaceAll('0','').length;
      assert.ok(differences > 4,`Possible duplicate: ${image.id} and ${images[other].id}`);
    }
  }
});

test('each of the 500 quotes has distinct English and Spanish wording, with sources for real attributions', () => {
  assert.deepEqual(distribution(quotes),{
    historical:100,everyday:100,absurd:100,philosophy:75,bureaucratic:50,awkward:50,bowel:25
  });
  for (const key of ['id','en','es']) assert.equal(new Set(quotes.map(item => item[key])).size,500);
  for (const quote of quotes) {
    for (const key of ['en','es']) assert.ok(quote[key].trim().split(/\s+/).length >= 3);
    if (quote.category === 'historical') {
      assert.ok(quote.author && quote.work);
      assert.match(quote.source,/^https:\/\/www\.gutenberg\.org\/ebooks\/\d+$/);
      assert.equal(quote.license,'Public domain');
    } else assert.equal(quote.author,undefined);
  }
});

test('independent persistable decks exhaust each library before repeating and avoid category streaks when possible', () => {
  let seed = 113;
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  let previous, lastImage, lastQuote;
  const seen = {images:new Set(),quotes:new Set()};
  for (let n = 0; n < 1000; n++) {
    if (n % images.length === 0) seen.images.clear();
    if (n % quotes.length === 0) seen.quotes.clear();
    const {state,image,quote} = drawWisdom(images,quotes,previous,random);
    assert.ok(!seen.images.has(image.id) && !seen.quotes.has(quote.id));
    if (previous?.images.queue.some(id => images.find(row => row.id === id).category !== lastImage.category)) {
      assert.notEqual(lastImage.category,image.category);
    }
    assert.notEqual(lastImage?.id,image.id);
    assert.notEqual(lastQuote?.id,quote.id);
    seen.images.add(image.id);
    seen.quotes.add(quote.id);
    lastImage = image;
    lastQuote = quote;
    previous = JSON.parse(JSON.stringify(state));
  }
  const recovered = drawWisdom(images,quotes,{images:{queue:['missing']},quotes:{queue:null}},random);
  assert.ok(recovered.image && recovered.quote);
  assert.deepEqual(drawWisdom([],[],null).state,{images:{queue:[],last:null},quotes:{queue:[],last:null}});
});

test('replacement pictures inherit queue positions and cannot repeat the last draw', () => {
  for (const [old,id] of [['62549853','67144751'],['117978368','29521734'],['127245304','42812335'],['231792','33527'],['148344970','6640482']]) {
    const current = drawWisdom(images,quotes,{images:{queue:[old,id,'91281949']}});
    assert.equal(current.image.id,id);
    assert.deepEqual(current.state.images.queue,['91281949']);
    const next = drawWisdom(images,quotes,{images:{last:old,queue:[id,'91281949']}});
    assert.equal(next.image.id,'91281949');
    assert.deepEqual(next.state.images.queue,[]);
  }
});

test('reviewed image credits survive the production build', async () => {
  const credits = await readFile(new URL('../dist/wisdom-credits.html',import.meta.url),'utf8');
  const catalog = await import('../dist/wisdom-data.js');
  for (const id of ['67144751','29521734','42812335','33527','6640482','91281949','19005805','506856']) {
    const image = images.find(item=>item.id===id);
    const line = credits.split('\n').find(row=>row.includes(image.source));
    const built = catalog.images.find(item=>item.id===id);
    for (const key of ['title','author','license','licenseUrl','source']) {
      assert.equal(built[key],image[key]);
      assert.ok(line.includes(image[key]),id+' '+key);
    }
  }
});
