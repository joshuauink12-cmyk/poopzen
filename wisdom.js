import {choose,frames,revelations} from './ceremony.js';
import {cancelReward,revealFeedback} from './zen-audio.js';
import {snapshot,track} from './hall-store.js';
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

function discoveries(){
  const {images,quotes}=snapshot();
  dialog.querySelector('#finds').textContent=t('Artwork')+' '+images.length+'/200   ·   '+t('Quotes')+' '+quotes.length+'/500';
}

function unavailableImage() {
  placeholder.textContent=t('Image unavailable.');
  picture.hidden = true;
  placeholder.hidden = false;
}

picture.addEventListener('load', () => {
  if (!picture.naturalWidth || !current?.src) return;
  if(dialog.open && picture.getAttribute('src')===current.src) track('images',{id:current.imageId});
  discoveries();
  picture.hidden = false;
  placeholder.hidden = true;
});
picture.addEventListener('error', unavailableImage);

function renderWisdom({image,quote}) {
  const src = image ? `wisdom/images/${image.id}.webp` : '';
  const licenseName = image?.license === 'Public domain' ? t('Public domain') : image?.license;
  const credit = image ? t('Source')+' · '+image.title : '';
  const text = quote?.[language] ?? t('The minutes of this meeting are unavailable.');
  current = {
    src,imageId:image?.id,frame:dialog.dataset.frame,
    text,
    author:quote?.author ?? '',
    credit,
    // Preserve the work's source and license in the share image without any journal context.
    attribution: image ? [t('Image')+' · '+image.title,image.author,licenseName,t('Resized and converted to WebP.'),image.source,image.licenseUrl,
      image.category==='public-figures'?t('Image and quote paired at random. No endorsement implied.'):t('Artwork and quotation selected independently.')] : []
  };
  if(quote) track('quotes',{id:quote.id});
  discoveries();
  quoteText.textContent = text;
  quoteText.classList.toggle('long-quote',text.length>100);
  quoteAuthor.parentElement.hidden = !current.author;
  if (quote?.source) quoteAuthor.href = quote.source;
  else quoteAuthor.removeAttribute('href');
  quoteAuthor.textContent = current.author?t('Quote')+' · '+current.author:'';
  dialog.querySelector('#art-byline').textContent=image?t('Image')+' · '+image.author+' · ':'';
  dialog.querySelector('figcaption').hidden=!image;
  const license = dialog.querySelector('#wisdom-license');
  license.hidden = !image;
  license.textContent = licenseName ?? '';
  if (image) license.href = image.licenseUrl;
  else license.removeAttribute('href');
  dialog.querySelector('#wisdom-changes').textContent = image ? [
    t('Resized and converted to WebP.'),
    image.category === 'public-figures' ? t('Image and quote paired at random. No endorsement implied.') : t('Artwork and quotation selected independently.')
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
  if(src){
    placeholder.textContent=t('Preparing artwork…');
    picture.src=src;
  }
}

const credits=dialog.querySelector('.art-info');
credits.addEventListener('toggle',()=>{if(dialog.open&&credits.open) track('credits');});
dialog.addEventListener('close',()=>{
  if(dialog.open) return;
  cancelReward();
  current=null;
});
window.addEventListener('hashchange',()=>{if(dialog.open) dialog.close();});

export function openWisdom() {
  dialog.dataset.frame=choose(frames);
  dialog.querySelector('#proclamation').textContent=choose(revelations)[language==='es'?1:0];
  renderWisdom(nextWisdom());
  for(const panel of dialog.querySelectorAll('details')) panel.open=false;
  dialog.showModal();
  revealFeedback(dialog);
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
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d');
  const dark=card.frame==='nocturne';
  const [paper,ink,bronze]=dark?['#102d26','#fff7e5','#d8b576']:['#fbf7ec','#173d30','#896329'];
  const width=896, center=540;
  const quoteFont=(card.text.length>100?46:56)+'px Georgia, serif';
  const leading=card.text.length>100?59:69;
  const creditsFont='23px system-ui, sans-serif';
  ctx.font=quoteFont;
  const lines=wrapText(ctx,'“'+card.text+'”',width);
  ctx.font=creditsFont;
  const credits=image?card.attribution.flatMap(part=>wrapText(ctx,part,width)):[];
  const textHeight=leading*lines.length+(card.author?66:0);
  const footerHeight=credits.length?credits.length*30+100:64;
  const room=Math.min(740,2400-304-textHeight-footerHeight);
  const scale=image?Math.min(width/image.naturalWidth,room/image.naturalHeight):0;
  const w=Math.round((image?.naturalWidth||0)*scale);
  const h=Math.round((image?.naturalHeight||0)*scale);
  canvas.width=1080;
  canvas.height=Math.max(1350,304+h+textHeight+footerHeight);
  const bottom=canvas.height-footerHeight;
  ctx.fillStyle=paper;
  ctx.fillRect(0,0,1080,canvas.height);
  ctx.strokeStyle=bronze;
  ctx.lineWidth=2;
  ctx.strokeRect(32,32,1016,canvas.height-64);
  ctx.lineWidth=1;
  ctx.strokeRect(40,40,1000,canvas.height-80);
  ctx.textAlign='center';
  ctx.fillStyle=ink;
  ctx.font='600 27px system-ui, sans-serif';
  ctx.fillText('PoopZen   /   '+t('Words of Shitdom'),center,111);
  const top=167;
  if(image){
    ctx.lineWidth=3;
    ctx.strokeRect(center-w/2-10,top-10,w+20,h+20);
    ctx.drawImage(image,center-w/2,top,w,h);
  }
  let y=top+h+(bottom-top-h-textHeight)/2+4;
  ctx.font=quoteFont;
  for(const line of lines){
    ctx.fillText(line,center,y+leading*.73);
    y+=leading;
  }
  if(card.author){
    ctx.font='600 29px system-ui, sans-serif';
    ctx.fillText(t('Quote')+' · '+card.author,center,y+49,width);
  }
  ctx.fillStyle=bronze;
  for(const side of [-1,1]) ctx.fillRect(center+side*112-75,bottom-18,150,2);
  ctx.save();
  ctx.translate(center,bottom-17);
  ctx.rotate(Math.PI/4);
  ctx.fillRect(-9,-9,18,18);
  ctx.restore();
  ctx.fillStyle=ink;
  ctx.font=creditsFont;
  credits.forEach((line,i)=>ctx.fillText(line,center,bottom+36+30*i));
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
