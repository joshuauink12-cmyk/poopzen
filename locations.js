export const locations = [
  ['home','⌂','Home'],['work','💼','Work / Office'],['public','🚻','Public Restroom'],
  ['restaurant','☕','Restaurant / Café'],['school','🎓','School / University'],['gym','🏋','Gym'],
  ['hotel','🛎','Hotel'],['travel','🧳','While Traveling'],['guest','🚪',"Someone Else’s Home"],
  ['outdoors','🌿','Outdoors'],['other','📍','Other']
];

export function locationLabel(entry, translate) {
  return entry.location === 'other' && entry.locationText
    ? entry.locationText : translate(locations.find(([id]) => id === entry.location)?.[2] ?? '');
}
