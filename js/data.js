// Planet data. r = size on the home screen, orbit = distance on the home screen,
// row = size in the mail game. Sizes and distances are squeezed to fit, but their order is real.
// Text rule: a planet name is always written {id}, so the voice reads it in English, Korean and Chinese.
export const PLANETS = [
  { id: 'mercury', en: 'Mercury', ko: '수성', zh: '水星', r: .75, orbit: 6, tilt: 0, speed: 1.5, row: .5,
    facts: ['I am the smallest planet.', 'I am the closest planet to the Sun.', 'I run around the Sun very, very fast!'],
    clues: [{ t: 'the smallest planet', h: 'Look for the tiny one!' }, { t: 'the planet closest to the Sun', h: 'Look right next to the Sun!' }] },
  { id: 'venus', en: 'Venus', ko: '금성', zh: '金星', r: 1.05, orbit: 8.6, tilt: .05, speed: 1.15, row: .74,
    facts: ['I am the hottest planet. Phew!', 'I am covered in thick clouds.', 'I spin very, very slowly.'],
    clues: [{ t: 'the hottest planet', h: 'It has thick, creamy clouds!', no: ['mercury'] }, { t: 'the planet with thick, hot clouds', h: 'It is the hottest one!', no: ['jupiter', 'saturn'] }] },
  { id: 'earth', en: 'Earth', ko: '지구', zh: '地球', r: 1.1, orbit: 11.4, tilt: .41, speed: 1, row: .78,
    facts: ['I am your home!', 'I have lots and lots of water.', 'I have one Moon.'],
    clues: [{ t: 'the planet where you live', h: 'It is blue, green, and white!' }, { t: 'the planet with trees and animals', h: 'It is our home!' }] },
  { id: 'mars', en: 'Mars', ko: '화성', zh: '火星', r: .88, orbit: 14.2, tilt: .44, speed: .82, row: .62,
    facts: ['I am red and dusty.', 'Robots drive on me. Beep beep!', 'I have a giant volcano.'],
    clues: [{ t: 'the red planet', h: 'It is red and dusty!', no: ['jupiter'] }, { t: 'the planet where robots drive around', h: 'It is the red one!' }] },
  { id: 'jupiter', en: 'Jupiter', ko: '목성', zh: '木星', r: 2.5, orbit: 18.6, tilt: .05, speed: .6, row: 1.5,
    facts: ['I am the biggest planet!', 'I have a giant red storm.', 'I have lots of stripes.'],
    clues: [{ t: 'the biggest planet', h: 'Look for the giant one!' }, { t: 'the planet with a big red storm', h: 'It is huge, and it has stripes!', no: ['mars'] }] },
  { id: 'saturn', en: 'Saturn', ko: '토성', zh: '土星', r: 2, orbit: 24, tilt: .47, speed: .46, row: 1.15,
    facts: ['I have big, beautiful rings.', 'My rings are made of ice and rocks.', 'I have the most moons!'],
    clues: [{ t: 'the planet with big rings', h: 'Look for the big rings!', no: ['uranus'] }, { t: 'the planet wearing icy rings', h: 'Look for the big rings!', no: ['uranus'] }] },
  { id: 'uranus', en: 'Uranus', ko: '천왕성', zh: '天王星', r: 1.55, orbit: 28.8, tilt: 1.71, speed: .34, row: .95,
    facts: ['I roll around on my side!', 'I am icy and very cold.', 'I have thin, thin rings.'],
    clues: [{ t: 'the planet that rolls on its side', h: 'It is light blue, like ice!' }, { t: 'the light blue, icy planet', h: 'Look for the pale blue one!', no: ['neptune', 'earth'] }] },
  { id: 'neptune', en: 'Neptune', ko: '해왕성', zh: '海王星', r: 1.5, orbit: 33, tilt: .49, speed: .27, row: .92,
    facts: ['I am the farthest planet from the Sun.', 'I have super fast winds. Whoosh!', 'It is dark and cold here.'],
    clues: [{ t: 'the planet farthest from the Sun', h: 'Look far, far away from the Sun!' }, { t: 'the blue planet with super fast winds', h: 'It is the last one!', no: ['earth', 'uranus'] }] },
];
export const SUN = { id: 'sun', en: 'Sun', ko: '태양', zh: '太阳',
  facts: ['I am a star!', 'I give you light, and I keep you warm.', 'I am much, much bigger than all the planets.'] };
export const BY = Object.fromEntries([...PLANETS, SUN].map(p => [p.id, p]));

export const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
export const cap = s => s[0].toUpperCase() + s.slice(1);

// Which planet calls on the 1st, 2nd, 3rd ... day of playing. Repeats every eight days.
export const CALL_ORDER = ['saturn', 'mars', 'jupiter', 'earth', 'neptune', 'venus', 'uranus', 'mercury'];

// Something small to do away from the screen, one per day.
export const OFFSCREEN = [
  'Tonight, look out the window. Can you find the Moon?',
  'Find three round things in your home!',
  'Stretch up high, like a rocket!',
  'Can you spin slowly, like a planet?',
  'Draw a planet on paper. Any color you like!',
  'Tell someone about your favorite planet.',
  'Walk around a chair. The chair is the Sun, and you are a planet!',
];
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = a => a[Math.random() * a.length | 0];
