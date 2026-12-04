import {t} from './i18n.js';

export const types = [
  ['Unable to identify',''],
  ['The Pebble Collection','Separate hard lumps.'],
  ['The Rocky Road','Sausage-shaped but lumpy.'],
  ['The Earthquake','Sausage-shaped with surface cracks.'],
  ['The Zen Master','Smooth, soft, sausage-shaped.'],
  ['The Soft Squad','Soft blobs with clear edges.'],
  ['The Chaos','Fluffy or mushy pieces with ragged edges.'],
  ['The Tsunami','Watery, without solid pieces.']
];

const shapes = [
  '<path d="M37 18a11 11 0 1 1 17 10c-4 3-7 5-7 9m0 7h.01" fill="none"/>',
  '<path d="M15 30q4-9 13-6t6 13-15 6-4-13Zm28-13q5-7 13-3t3 13-14 3-2-13Zm18 19q5-9 15-6t6 12-15 5-6-11Z"/>',
  '<path d="M11 37q-8-7 2-17 7-6 15-2 7-12 17-5 8-7 19 0 11-2 16 7 11 0 11 10t-14 14q-9 7-19 1-12 7-21 1-12 4-17-2-9 0-9-7Z"/>',
  '<path d="M11 37C4 27 16 12 30 14c25 3 35-5 52 3 12 6 9 23-5 26-11 3-54 8-66-6Z"/><path d="m31 15-5 10 8 4-5 14m22-27 4 9-5 6 9 13m7-27 3 10 10 4" fill="none"/>',
  '<path d="M11 35C4 22 17 13 32 14c17 2 28-6 46-2 18 5 17 25 0 30-12 3-58 10-67-7Z"/>',
  '<path d="M10 31c0-14 23-20 27-4 4 14-27 21-27 4Zm32-12c0-12 20-12 22 0 2 12-22 13-22 0Zm17 20c0-9 18-14 25-8 9 9-4 18-16 17-6-1-9-5-9-9Z"/>',
  '<path d="m8 34 5-6-1-5 8-3 5-7 7 5 8-2 3 6 7 2-2 8-7 2-4 9-8-2-7 5-5-6-8 1Zm45 2 8-4 1-7 7-1 6-7 7 7 6 1-2 7 5 7-8 5-8-2-8 3-3-5-10 1Z"/>',
  '<path d="M8 32q8-11 24-11 11-9 27-5 18-1 27 9 13 7 4 14-5 6-25 5-20 6-31 0-19 1-26-12Z"/><path d="M22 33q12-6 28-2m4 5q8-4 18-3m-7-8q7-2 12 1" fill="none"/>'
];

export const typeLabel = type => type == null ? t('Unclassified (older entry)') :
  `${type ? type + ' · ' : ''}${t(types[type][0])}`;

export function bristolOptions() {
  return [1,2,3,4,5,6,7,0].map(type => `<label class="stool-option">
    <input type="radio" name="type" value="${type}">
    <svg viewBox="0 0 100 58" aria-hidden="true" fill="#d2a477" stroke="#573a28" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${shapes[type]}</svg>
    <strong>${typeLabel(type)}</strong>${type ? `<span>${t(types[type][1])}</span>` : ''}
  </label>`).join('');
}
