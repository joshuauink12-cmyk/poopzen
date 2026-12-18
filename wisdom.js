import {track} from './hall-store.js';
import {drawWisdom, wisdomKey} from './wisdom-decks.js';
import {language, t} from './i18n.js';

const dialog = document.querySelector('#recap-dialog');
const picture = dialog.querySelector('#wisdom-image');
const placeholder = dialog.querySelector('#wisdom-placeholder');
const quoteText = dialog.querySelector('#wisdom-quote');
const quoteAuthor = dialog.querySelector('#wisdom-author');
const imageCredit = dialog.querySelector('#wisdom-image-credit');
const shareButton = dialog.querySelector('#wisdom-share');
const shareStatus = dialog.querySelector('#wisdom-status');
let memory;
let persistenceUnavailable = false;
let current;
let catalog;
let catalogReady;
export function prepareWisdom() {
  // Start loading during registration, leaving unrelated routes catalog-free.
  return catalogReady ??= import('./wisdom-data.js').then(data => {
    if (Array.isArray(data.images) && Array.isArray(data.quotes)) catalog = data;
  }).catch(() => { /* A missing catalog must not keep the journal from loading. */ });
}

function nextWisdom() {
  if (!catalog) return {image:null,quote:null};
  let previous = memory;
  if (!persistenceUnavailable) {
    try {
      const stored = JSON.parse(localStorage.getItem(wisdomKey) ?? 'null');
      if (stored) previous = stored;
    } catch { /* Use the last valid decks from this session. */ }
  }
  const {image,quote,state} = drawWisdom(catalog.images,catalog.quotes,previous);
  memory = state;
  try { localStorage.setItem(wisdomKey,JSON.stringify(state)); }
  catch { persistenceUnavailable = true; }
  return {image,quote};
}

function unavailableImage() {
  picture.hidden = true;
  placeholder.hidden = false;
}

picture.addEventListener('load', () => {
  if (!picture.naturalWidth || !current?.src) return;
  if(dialog.open && picture.getAttribute('src')===current.src) track('images',{id:current.imageId});
  picture.hidden = false;
  placeholder.hidden = true;
});
picture.addEventListener('error', unavailableImage);

function renderWisdom({image,quote}) {
  const src = image ? `wisdom/images/${image.id}.webp` : '';
  const licenseName = image?.license === 'Public domain' ? t('Public domain') : image?.license;
  const credit = image ? [image.title,image.author].join(' · ') : '';
  const text = quote?.[language] ?? t('The minutes of this meeting are unavailable.');
  current = {
    src,imageId:image?.id,
    text,
    author:quote?.author ?? '',
    credit,
    // Preserve the work's source and license in the share image without any journal context.
    attribution: image ? [image.title,image.author,licenseName,t('Resized and converted to WebP.'),image.source,image.licenseUrl,
      ...(image.category === 'public-figures' ? [t('Image and quote paired at random. No endorsement implied.')] : [])] : []
  };
  if(quote) track('quotes',{id:quote.id});
  quoteText.textContent = text;
  quoteAuthor.parentElement.hidden = !current.author;
  if (quote?.source) quoteAuthor.href = quote.source;
  else quoteAuthor.removeAttribute('href');
  quoteAuthor.textContent = current.author;
  const license = dialog.querySelector('#wisdom-license');
  license.hidden = !image;
  license.textContent = licenseName ?? '';
  if (image) license.href = image.licenseUrl;
  else license.removeAttribute('href');
  dialog.querySelector('#wisdom-changes').textContent = image ? [
    t('Resized and converted to WebP.'),
    image.category === 'public-figures' ? t('Image and quote paired at random. No endorsement implied.') : ''
  ].join(' ').trim() : '';
  imageCredit.textContent = credit;
  imageCredit.hidden = !image;
  if (image) imageCredit.href = image.source;
  else imageCredit.removeAttribute('href');
  picture.removeAttribute('src');
  picture.alt = image ? (image.alt?.[language] ?? image.title) : '';
  unavailableImage();
  shareStatus.textContent = '';
  shareButton.disabled = false;
  if (src) picture.src = src;
}

const credits=dialog.querySelector('details');
credits.addEventListener('toggle',()=>{if(dialog.open&&credits.open) track('credits');});
export function openWisdom() {
  renderWisdom(nextWisdom());
  dialog.querySelector('details').open = false;
  dialog.showModal();
  dialog.querySelector('.wisdom-content').scrollTop = 0;
  if (!catalog) {
    const fallback = current;
    prepareWisdom().then(() => {
      if (catalog && dialog.open && current === fallback) renderWisdom(nextWisdom());
    });
  }
}

function wrapText(context,text,width) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && context.measureText(line + ' ' + word).width > width) {
      lines.push(line);
      line = '';
    }
    for (const character of (line ? ' ' : '') + word) {
      if (line && context.measureText(line + character).width > width) {
        lines.push(line);
        line = '';
      }
      line += character;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function cardCanvas(card,image) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  const context = canvas.getContext('2d');
  const bodyWidth = 904;
  const left = 88;
  const quoteFont = '48px Georgia, serif';
  const creditFont = '26px system-ui, sans-serif';
  context.font = quoteFont;
  const quote = wrapText(context, `“${card.text}”`,bodyWidth);
  context.font = creditFont;
  const attribution = (image ? card.attribution : []).flatMap(part => wrapText(context,part,bodyWidth));
  const scale = image ? Math.min(bodyWidth / image.naturalWidth,560 / image.naturalHeight) : 0;
  const imageHeight = Math.round((image?.naturalHeight ?? 0) * scale);
  canvas.height = 190 + (imageHeight ? imageHeight + 48 : 0) + quote.length * 58 +
    (card.author ? 60 : 0) + (attribution.length ? attribution.length * 31 + 34 : 0);
  context.fillStyle = '#f6f1e7';
  context.fillRect(0,0,canvas.width,canvas.height);
  context.fillStyle = '#203b32';
  context.font = '26px system-ui, sans-serif';
  context.fillText('PoopZen · ' + t('Words of Shitdom'),left,70);
  let y = 110;
  if (image) {
    const width = Math.round(image.naturalWidth * scale);
    context.drawImage(image,(canvas.width - width) / 2,y,width,imageHeight);
    y += imageHeight + 48;
  }
  context.font = quoteFont;
  for (const line of quote) {
    context.fillText(line,left,y + 45);
    y += 58;
  }
  if (card.author) {
    context.font = '30px system-ui, sans-serif';
    context.fillText(card.author,left,y + 25,bodyWidth);
    y += 60;
  }
  if (attribution.length) {
    context.fillStyle = '#43564d';
    context.font = creditFont;
    y += 29;
    for (const line of attribution) {
      context.fillText(line,left,y + 20);
      y += 31;
    }
  }
  return canvas;
}

function downloadImage(blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'poopzen-wisdom.png';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url),30_000);
}

async function shareWisdom() {
  const card = current;
  if (!card || shareButton.disabled) return;
  shareButton.disabled = true;
  shareStatus.textContent = '';
  try {
    if (card.src && !picture.complete) {
      // Only sharing waits for a pending picture. Continue always stays usable.
      await Promise.race([picture.decode().catch(() => {}),new Promise(resolve => setTimeout(resolve,1500))]);
    }
    if (!dialog.open || current !== card) return;
    const image = card.src && !picture.hidden && picture.naturalWidth ? picture : null;
    const canvas = cardCanvas(card,image);
    const native = window.Capacitor;
    if (native?.getPlatform?.() === 'android' && typeof native.nativePromise === 'function') {
      await native.nativePromise('WisdomShare','share',{png:canvas.toDataURL('image/png').split(',')[1]});
      track('share');
      return;
    }
    const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
    if (!blob) throw new Error('Empty image');
    if (!dialog.open || current !== card) return;
    const file = new File([blob],'poopzen-wisdom.png',{type:'image/png'});
    if (navigator.canShare?.({files:[file]}) && navigator.share) {
      try {
        await navigator.share({files:[file]});
        track('share');
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    downloadImage(blob);
    track('share');
  } catch {
    if (current === card) shareStatus.textContent = t('Could not share this image.');
  } finally {
    if (current === card) shareButton.disabled = false;
  }
}

shareButton.addEventListener('click',shareWisdom);
