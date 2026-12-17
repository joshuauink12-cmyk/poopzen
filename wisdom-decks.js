export const wisdomKey = 'poopzen.wisdom-decks.v1';

function shuffle(ids,random) {
  const queue = [...ids];
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [queue[i],queue[j]] = [queue[j],queue[i]];
  }
  return queue;
}

function draw(library,deck,random,spaceCategories = false) {
  const byId = new Map(library.map(item => [item.id,item]));
  let queue = Array.isArray(deck?.queue) ?
    [...new Set(deck.queue.filter(id => byId.has(id) && id !== deck.last))] : [];
  if (!queue.length) queue = shuffle(byId.keys(),random);
  if (!queue.length) return {item:null,state:{queue:[],last:null}};
  const lastCategory = spaceCategories ? byId.get(deck?.last)?.category : undefined;
  const differentCategory = lastCategory ? queue.findIndex(id => byId.get(id).category !== lastCategory) : -1;
  const differentItem = queue.findIndex(id => id !== deck?.last);
  const index = differentCategory >= 0 ? differentCategory : Math.max(differentItem,0);
  const [id] = queue.splice(index,1);
  return {item:byId.get(id),state:{queue,last:id}};
}

export function drawWisdom(images,quotes,previous,random = Math.random) {
  const image = draw(images,previous?.images,random,true);
  // Quote categories do not influence either deck's order.
  const quote = draw(quotes,previous?.quotes,random);
  return {image:image.item,quote:quote.item,state:{images:image.state,quotes:quote.state}};
}
