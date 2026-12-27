// The eight stops of the trip: which place, its sky (high, low), and what Loop does on arrival.
export const STOPS = [
  { name: 'The shop', place: 'shop', sky: ['#8fc3d3', '#ffe6bf'], owner: 'worried', act: l => l.sayHello(), inside: 'shop-inside', acts: [l => l.sayHello(), l => l.present('left', 2.6)] },
  { name: 'Nature Care', place: 'nursery', sky: ['#a9d0c6', '#ffedc4'], act: l => l.present('left', 2.6), inside: 'nursery-inside', acts: [l => l.holdHead(1.4), l => l.present('left', 2.6), l => l.thumbsUp(1.8)] },
  { name: 'Nature Touch', place: 'garden', sky: ['#86bfd6', '#ffe9c8'], act: l => l.present('left', 2.6), inside: 'garden-inside', acts: [l => l.holdHead(1.4), l => l.present('left', 2.6), l => l.thumbsUp(1.8)] },
  { name: 'Techno Creations', place: 'office', sky: ['#e8b08f', '#ffe6bf'], act: l => l.thumbsUp(2), inside: 'office-inside', acts: [l => l.holdHead(1.4), l => l.present('left', 2.6), l => l.thumbsUp(1.8)] },
  { name: 'Two demos', place: 'workshop', sky: ['#9cc6cb', '#ffe9c8'], act: l => l.present('left', 2.6), inside: 'workshop-inside', acts: [l => l.present('left', 2.6), l => l.present('left', 2.6), l => l.sayHello(), l => l.thumbsUp(1.8)] },
  { name: 'Trophy room', place: 'trophies', sky: ['#a4cdce', '#ffe8bd'], act: l => l.present('left', 2.6), inside: 'trophies-inside', acts: [l => l.present('left', 2.6), l => l.thumbsUp(1.8), l => l.sayHello(), l => l.present('left', 2.6)] },
  { name: 'Contact', place: 'phone', sky: ['#e3a98d', '#ffe0b0'], act: l => l.callMe('left', 2.4) },
  { name: 'Back at the shop', place: 'shop', sky: ['#d98d74', '#ffd49a'], owner: 'free', act: l => l.sayHello() },
];
/** What Loop does while a video plays: he watches it quietly, with a paw behind his ear now and then. */
export const LISTEN = [l => l.wait(1.5), l => l.listen('left', 5), l => l.wait(2.5), l => l.nod(2), l => l.wait(3.5)];
