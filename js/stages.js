// What changes from year to year. Stage 1 is for age 3 and lives in the games themselves; stages 2 to 5 are for ages 4 to 7.
// Every sentence of stages 2 to 5 is written here and nowhere else: tools/lines2.mjs reads this file and records what it finds.
// {earth} is read in three languages and has to end its sentence. {x} stands for any planet, {n} for a number.
import { PLANETS, NUM, cap, shuffle, pick } from './data.js';

/* ---------- numbers ----------
   far = million km from the Sun, day = hours from noon to noon, pull = gravity (Earth = 1). NASA Planetary Fact Sheet, rounded.
   New moons are still being found, so the big families say "more than". */
export const DATA = {
  mercury: { far: 58, day: 4223, moons: 0, pull: .4 }, venus: { far: 108, day: 2802, moons: 0, pull: .9 },
  earth: { far: 150, day: 24, moons: 1, pull: 1 }, mars: { far: 228, day: 24.7, moons: 2, pull: .4 },
  jupiter: { far: 778, day: 9.9, moons: 100, pull: 2.4, more: true }, saturn: { far: 1432, day: 10.7, moons: 280, pull: .9, more: true },
  uranus: { far: 2867, day: 17.2, moons: 28, pull: .9, more: true }, neptune: { far: 4515, day: 16.1, moons: 16, pull: 1.1 },
};
export const COLS = [['far', 'From the Sun', 'million km'], ['day', 'Day', 'hours'], ['moons', 'Moons', ''], ['pull', 'Pull', 'Earth = 1']];
export const cell = (id, k) => k === 'moons' ? DATA[id].moons + (DATA[id].more ? '+' : '') : DATA[id][k].toLocaleString('en-US');
const ORDER = PLANETS.map(p => p.id), SIZE = ['mercury', 'mars', 'venus', 'earth', 'neptune', 'uranus', 'saturn', 'jupiter'];
export const giant = id => ORDER.indexOf(id) > 3;
const at = id => ORDER.indexOf(id), big = id => SIZE.indexOf(id);

/* ---------- what a planet tells when it is tapped ---------- */
export const TALK = {
  2: {
    sun: ['I am in the middle.', 'All the planets go around me.'],
    mercury: ['I am the first planet from the Sun.', 'I am only a little bigger than the Moon.'],
    venus: ['I am the second planet from the Sun.', 'I am almost as big as {earth}.'],
    earth: ['I am the third planet from the Sun.', 'I spin around once every day.'],
    mars: ['I am the fourth planet from the Sun.', 'I am about half as wide as {earth}.'],
    jupiter: ['I am the fifth planet from the Sun.', 'All the other planets could fit inside me!'],
    saturn: ['I am the sixth planet from the Sun.', 'You can see my rings with a small telescope.'],
    uranus: ['I am the seventh planet from the Sun.', 'I have rings too, but they are hard to see.'],
    neptune: ['I am the eighth planet from the Sun.', 'I am very far away, and it is always windy here.'],
  },
  3: {
    sun: ['I look so bright, because I am the closest star.', 'I spin, too!'],
    mercury: ['I have many craters, because space rocks hit me.', 'I go around the Sun in only eighty-eight days.'],
    venus: ['I am so hot, because my thick air keeps the heat in.', 'I spin the other way from most planets.'],
    earth: ['When I spin, you get day and night.', 'I go around the Sun once a year.'],
    mars: ['I am red, because my dust is rusty.', 'My day is only a little longer than your day.'],
    jupiter: ['I spin faster than any other planet.', 'I have no hard ground, because I am made of gas.'],
    saturn: ['My rings are very wide, but very thin.', 'Tiny moons help to keep my rings in shape.'],
    uranus: ['I lie on my side, maybe because something big hit me.', 'I go around the Sun in eighty-four years.'],
    neptune: ['I am so cold, because I am so far from the Sun.', 'My winds are faster than a jet plane.'],
  },
  4: {
    sun: ['My pull holds all the planets.', 'I am almost five billion years old.'],
    mercury: ['I have no moons.', 'My year is only eighty-eight days long.', 'I have almost no air.'],
    venus: ['I spin backwards, and very slowly.', 'My clouds are made of acid.', 'I am the hottest planet, but not the closest to the Sun.'],
    earth: ['I have one moon.', 'Most of me is covered with water.', 'Plants and animals live on me.'],
    mars: ['I have two small moons.', 'My color comes from rust.', 'My tallest volcano is the tallest of all.'],
    jupiter: ['My biggest moon is bigger than {mercury}.', 'My red storm is wider than {earth}.', 'I am heavier than all the other planets together.'],
    saturn: ['One of my moons has lakes and rivers.', 'I am light for my size. I could float on water!', 'My rings are made of ice and rock.'],
    uranus: ['Each of my seasons is twenty-one years long.', 'I spin on my side, like a rolling ball.', 'Most of my moons are named after people in old plays.'],
    neptune: ['My biggest moon goes around me backwards.', 'You cannot see me without a telescope.', 'My winds are the fastest of all.'],
  },
  5: {
    sun: ['My surface is about five thousand five hundred degrees hot.', 'I am more than one hundred times wider than {earth}.'],
    mercury: ['I am fifty-eight million kilometers from the Sun.', 'My days are burning hot, but my nights are freezing cold.'],
    venus: ['It is about four hundred and sixty degrees here, even at night.', 'My air pushes ninety times harder than your air.'],
    earth: ['I am one hundred and fifty million kilometers from the Sun.', 'Sunlight needs about eight minutes to reach me.'],
    mars: ['You would weigh less than half as much here.', 'My tallest volcano is more than two times higher than your tallest mountain.'],
    jupiter: ['My day is only ten hours long.', 'You would feel more than two times heavier here.'],
    saturn: ['I am almost ten times farther from the Sun than you are.', 'My day is less than eleven hours long.'],
    uranus: ['Sunlight needs almost three hours to reach me.', 'It is about two hundred degrees below zero here.'],
    neptune: ['Sunlight needs about four hours to reach me.', 'I have gone around the Sun only once since people found me.'],
  },
};

/* ---------- rocket ---------- */
export const LAUNCH = {
  2: { guide: ["Let's fly to space! We need to count down.", 'These are big numbers! Start with the biggest one.', 'Then count down, one by one.', 'Your turn!'], start: 'Find the biggest number!', rest: 'Great! Now count with me!' },
  3: { guide: ["Let's fly to space! We need to count down.", 'Every ball has two numbers. Put them together!', 'You can count the dots.', 'Your turn!'], ask: 'Which one makes {n}?', wrong: 'That makes {n}.' },
  4: {
    guide: ["Let's make a plan for the rocket!", 'The rocket has to reach the planet.', 'Tap the arrows. Every arrow is one step.', 'Watch out for the space rocks!', 'When your plan is ready, tap the red button.', 'Your turn!'],
    idle: 'Tap the arrows to make a plan.', rock: 'Oh no, a space rock! Change your plan.', short: 'Not there yet! Add more steps.', off: 'Oops! That is off the map.', good: 'What a good plan!', again: 'One more trip! This one is harder.', dots: 'Look at the little dots. They can help you.',
  },
  5: {
    guide: ['The rocket has to reach the yellow ring.', 'First, make a guess. How many tanks of fuel?', 'Tap plus or minus to change the fuel.', 'Then tap the red button, and see how high it goes.', 'The list remembers every try. It helps you to find the answer!', 'Your turn!'],
    where: { mars: 'We are on {mars}.', earth: 'We are on {earth}.' }, idle: 'How many tanks of fuel do you need?', low: 'Too low! Try more fuel.', high: 'Too high! Try less fuel.', good: 'Just right! You found it!', weak: 'The pull is weak here, so you need only a little fuel.', strong: 'The pull is strong here, so you need a lot of fuel.', next: 'Now we are on another planet. Try again!', list: 'Look at the list. How high does one tank go?',
  },
};
export const sum = (a, b) => `${cap(NUM[a])} and ${NUM[b]} make ${NUM[a + b]}!`;

/* ---------- planet mail ---------- */
export const POST = {
  2: { guide: ['You are the mail carrier!', 'This time there are two clues. Listen to both!', 'Then find the planet, and drag the letter to it.', 'Your turn!'], ask: 'Who is this letter for?', again: 'Listen to both clues again.' },
  3: { guide: ['You are the mail carrier!', 'Listen to all the clues, and think!', 'Only one planet fits every clue.', 'Your turn!'], ask: 'Who is this letter for?', again: 'That does not fit this clue.' },
  4: { guide: ['Oh, this letter has no name on it!', 'Read it by yourself. Who wrote it?', 'Then drag the letter back to that planet.', 'If it is hard, tap the letter, and I will read it.', 'Your turn!'], ask: 'Read the letter. Who wrote it?', again: 'I did not write this letter.' },
  5: { guide: ['Oh, this letter has no name on it!', 'Read the letter, and look at the table.', 'Which planet fits every sentence?', 'If it is hard, tap the letter, and I will read it.', 'Your turn!'], ask: 'Use the table. Who wrote this letter?', again: 'Look at my numbers. This does not fit me.' },
};
export const next = x => ({ t: `It is next to {${x}}.`, f: i => Math.abs(at(i) - at(x)) === 1 });
export const LOOK = {
  gray: { t: 'It is gray.', f: i => i === 'mercury' }, yellow: { t: 'It is light yellow.', f: i => i === 'venus' }, blue: { t: 'It is blue.', f: i => i === 'earth' || i === 'neptune' }, red: { t: 'It is red.', f: i => i === 'mars' },
  stripes: { t: 'It has lots of stripes.', f: i => i === 'jupiter' }, rings: { t: 'You can see its rings.', f: i => i === 'saturn' || i === 'uranus' }, pale: { t: 'It is light blue.', f: i => i === 'uranus' },
  small: { t: 'It is a small planet.', f: i => !giant(i) }, big: { t: 'It is a big planet.', f: i => giant(i) }, sun: { t: 'It is next to the Sun.', f: i => i === 'mercury' },
};
const TWO = {
  mercury: [['gray', 'venus'], ['small', 'sun']], venus: [['yellow', 'earth'], ['small', 'mercury']], earth: [['blue', 'mars'], ['blue', 'venus']], mars: [['red', 'earth'], ['small', 'jupiter']],
  jupiter: [['stripes', 'saturn'], ['big', 'mars']], saturn: [['rings', 'jupiter'], ['big', 'jupiter']], uranus: [['pale', 'saturn'], ['pale', 'neptune']], neptune: [['blue', 'uranus']],
};
/** Two clues, and five neighbours in a row that really are neighbours. */
export function twoClues(id) {
  const [a, b] = pick(TWO[id]), n = Math.max(0, Math.min(3, at(id) - 1 - (Math.random() * 3 | 0)));
  return { list: ORDER.slice(n, n + 5), clues: [LOOK[a], LOOK[b] ?? next(b)] };
}
export const LOGIC = [
  x => ({ t: `It is bigger than {${x}}.`, f: i => big(i) > big(x) }), x => ({ t: `It is smaller than {${x}}.`, f: i => big(i) < big(x) }),
  x => ({ t: `It is farther from the Sun than {${x}}.`, f: i => at(i) > at(x) }), x => ({ t: `It is closer to the Sun than {${x}}.`, f: i => at(i) < at(x) }), x => ({ t: `It is not {${x}}.`, f: i => i !== x }),
];
export const HALF = [{ t: 'It is big, but it is not the biggest.', f: i => giant(i) && i !== 'jupiter' }, { t: 'It is small, but it is not the smallest.', f: i => !giant(i) && i !== 'mercury' }];
/** Every group of 2 or 3 statements that leaves exactly one planet, and where no statement is useless. */
function fits(list, id, all) {
  const ok = all.filter(c => c.f(id) && !list.every(c.f)), left = g => list.filter(i => g.every(c => c.f(i))).length, out = [];
  for (let a = 0; a < ok.length; a++) for (let b = a + 1; b < ok.length; b++) {
    if (left([ok[a], ok[b]]) === 1) { if (left([ok[a]]) > 1 && left([ok[b]]) > 1) out.push([ok[a], ok[b]]); continue; }
    for (let c = b + 1; c < ok.length; c++) { const g = [ok[a], ok[b], ok[c]]; if (left(g) === 1 && [0, 1, 2].every(k => left(g.filter((_, i) => i !== k)) > 1)) out.push(g); }
  }
  return out;
}
export function logicClues(id) {
  for (; ;) {
    const list = [id, ...shuffle(ORDER.filter(i => i !== id)).slice(0, 4)].sort((a, b) => at(a) - at(b)), all = [...HALF, ...list.filter(x => x !== id).flatMap(x => LOGIC.map((m, k) => ({ ...m(x), k })))];
    const g = fits(list, id, all).filter(g => new Set(g.map(c => c.k ?? 9)).size === g.length); if (g.length) return { list, clues: shuffle(pick(g)) };      // never two clues of the same kind
  }
}
export function wroteIt(id) { return { list: [id, ...shuffle(ORDER.filter(i => i !== id)).slice(0, 5)].sort((a, b) => at(a) - at(b)), clues: shuffle(TALK[4][id]).slice(0, 2).map(t => ({ t, f: i => i === id })) }; }
export const NUMBERS = [
  { t: 'My day is shorter than twelve hours.', f: d => d.day < 12 }, { t: 'My day is longer than one hundred hours.', f: d => d.day > 100 }, { t: 'My day is between twenty and thirty hours long.', f: d => d.day > 20 && d.day < 30 }, { t: 'My day is between fifteen and twenty hours long.', f: d => d.day > 15 && d.day < 20 },
  { t: 'I have more than twenty moons.', f: d => d.moons > 20 }, { t: 'I have fewer than three moons.', f: d => d.moons < 3 },
  { t: 'My pull is less than one half.', f: d => d.pull < .5 }, { t: 'I pull harder than {earth}.', f: d => d.pull > 1 }, { t: 'I pull a little less than {earth}.', f: d => d.pull > .8 && d.pull < 1 },
  { t: 'I am more than one thousand million kilometers from the Sun.', f: d => d.far > 1000 }, { t: 'I am less than two hundred million kilometers from the Sun.', f: d => d.far < 200 },
].map(c => ({ t: c.t, f: i => c.f(DATA[i]) }));
export function tableClues(id) {
  for (; ;) { const list = [id, ...shuffle(ORDER.filter(i => i !== id)).slice(0, 4)].sort((a, b) => at(a) - at(b)), g = fits(list, id, NUMBERS); if (g.length) return { list, clues: shuffle(pick(g)) }; }
}

/* ---------- planet bath ---------- */
export const BATH = {
  2: { guide: ['This planet is all dirty! Rub it clean.', 'Then tell me who it is.', 'And then, read a word! Which word is right?', 'Your turn!'], ask: 'Read the words. Which one is right for me?', no: 'Hmm, not that one. Think again!' },
  3: { guide: ['This planet is all dirty! Rub it clean.', 'Then the planet asks you two questions.', 'Listen to the answers, and tap the right one.', 'Your turn!'], kind: 'Am I a rocky planet, or a giant planet?', rocky: 'Yes! I am small, and I have hard ground.', giant: 'Yes! I am a giant, and I have no hard ground.', no: 'Hmm, not that one. Think again!', why: 'Yes! That is why!' },
  4: { guide: ['This planet is all dirty! Rub it clean.', 'Then read the sentences by yourself.', 'Only one of them is true. Tap it!', 'Your turn!'], ask: 'Read the sentences. Which one is true?', no: 'That is not true for me.', yes: 'Yes! That is true.' },
  5: { guide: ['This planet is all dirty! Rub it clean.', 'Then look at the table. It is full of numbers!', 'Find the answer, and tap it in the table.', 'Your turn!'], no: 'Not that one. Look at the numbers again.', yes: 'Exactly! You can read a table!' },
};
// short words to read: right ones and wrong ones
export const WORDS = {
  mercury: [['Rock!', 'Hot!'], ['Wet!', 'Ring!', 'Big!']], venus: [['Hot!', 'Rock!'], ['Ice!', 'Wet!', 'Ring!']], earth: [['Home!', 'Wet!', 'Blue!'], ['Ring!', 'Gas!', 'Red!']], mars: [['Red!', 'Dust!', 'Rock!'], ['Gas!', 'Ring!', 'Big!']],
  jupiter: [['Big!', 'Gas!', 'Storm!'], ['Home!', 'Rock!', 'Blue!']], saturn: [['Ring!', 'Gas!'], ['Rock!', 'Red!', 'Home!']], uranus: [['Cold!', 'Ice!'], ['Hot!', 'Red!', 'Rock!']], neptune: [['Wind!', 'Cold!', 'Blue!'], ['Hot!', 'Red!', 'Home!']],
};
// question, right answer, two wrong answers; the letters are the pictures on the cards
export const WHY = {
  mercury: ['Why do I have so many holes?', ['hit', 'Space rocks hit me, again and again.'], ['rain', 'It rains here every day.'], ['dig', 'Animals dig holes in me.']],
  venus: ['Why am I the hottest planet?', ['air', 'My thick air keeps the heat in.'], ['big', 'I am the biggest planet.'], ['near', 'I touch the Sun.']],
  earth: ['Why am I blue?', ['water', 'I have a lot of water.'], ['ice', 'I am made of ice.'], ['paint', 'Somebody painted me.']],
  mars: ['Why am I red?', ['rust', 'I am covered with rusty dust.'], ['near', 'I touch the Sun.'], ['berry', 'I am full of strawberries.']],
  jupiter: ['Why do I have stripes?', ['wind', 'Strong winds blow my clouds around.'], ['paint', 'Somebody painted me.'], ['hit', 'Space rocks hit me, again and again.']],
  saturn: ['What are my rings made of?', ['ice', 'Many pieces of ice and rock.'], ['paint', 'Paper and paint.'], ['water', 'Rivers of water.']],
  uranus: ['Why am I lying on my side?', ['hit', 'Maybe something big hit me long ago.'], ['sleep', 'I am sleeping.'], ['wind', 'The wind pushed me over.']],
  neptune: ['Why am I so cold?', ['far', 'I am very far from the Sun.'], ['water', 'I am full of cold water.'], ['ice', 'Somebody put me in a freezer.']],
};
const ALSO = { 'I have no moons.': ['venus'], 'I have almost no air.': ['mars'], 'My biggest moon is bigger than {mercury}.': ['saturn'], 'My rings are made of ice and rock.': ['uranus', 'neptune', 'jupiter'], 'You cannot see me without a telescope.': ['uranus'], 'My winds are the fastest of all.': ['saturn'] };
/** One true sentence and two false ones about this planet. */
export function trueFalse(id) {
  const t = pick(TALK[4][id]), no = shuffle(ORDER.filter(o => o !== id).flatMap(o => TALK[4][o]).filter(s => !ALSO[s]?.includes(id) && !(id === 'mercury' && /mercury/.test(s)) && !(id === 'earth' && /earth/.test(s)))).slice(0, 2);
  return shuffle([[t, 1], ...no.map(s => [s, 0])]);
}
// questions about a table of four planets: k = column, g = which cell is right
export const TABLE = [
  { t: 'How many hours long is my day?', k: 'day', me: 1 }, { t: 'How many moons do I have?', k: 'moons', me: 1 }, { t: 'How far am I from the Sun?', k: 'far', me: 1 }, { t: 'How strong is my pull?', k: 'pull', me: 1 },
  { t: 'Which planet has the shortest day?', k: 'day', g: Math.min }, { t: 'Which planet has the longest day?', k: 'day', g: Math.max }, { t: 'Which planet has the most moons?', k: 'moons', g: Math.max }, { t: 'Which planet is the farthest from the Sun?', k: 'far', g: Math.max }, { t: 'On which planet would you feel the heaviest?', k: 'pull', g: Math.max }, { t: 'On which planet would you feel the lightest?', k: 'pull', g: Math.min },
];
/** Questions that have exactly one right cell in this table. */
export const askTable = (list, me) => shuffle(TABLE.filter(q => q.me === me && (q.me || list.filter(i => DATA[i][q.k] === q.g(...list.map(j => DATA[j][q.k]))).length === 1)))[0];
export const isRight = (q, list, id, i) => q.me ? i === id : DATA[i][q.k] === q.g(...list.map(j => DATA[j][q.k]));

/* ---------- planet workshop: orders ---------- */
export const WANT = {
  orange: { t: 'I want an orange planet.', c: 'ry' }, green: { t: 'I want a green planet.', c: 'yb' }, purple: { t: 'I want a purple planet.', c: 'rb' }, pink: { t: 'I want a pink planet.', c: 'rw' }, sky: { t: 'I want a light blue planet.', c: 'bw' },
  m1: { t: 'I want one moon.', m: 1 }, m2: { t: 'I want two moons.', m: 2 }, m3: { t: 'I want three moons.', m: 3 }, ring: { t: 'I want a ring.', r: 1 }, plain: { t: 'I want no ring.', r: 0 },
  dayS: { t: 'I want short days.', d: 1 }, dayL: { t: 'I want long days.', d: 0 }, yearS: { t: 'I want short years.', y: 1 }, yearL: { t: 'I want long years.', y: 0 },
  seasons: { t: 'I want four seasons.', s: 1 }, none: { t: 'I want no seasons.', s: 0 }, wild: { t: 'I want very strong seasons.', s: 2 },
  weak: { t: 'I want a weak pull. I like to jump!', p: 0 }, same: { t: 'I want the same pull as {earth}.', p: 1 }, strong: { t: 'I want a strong pull.', p: 2 }, water: { t: 'I want water, not ice and not steam.', w: 1 },
};
const colors = ['orange', 'green', 'purple', 'pink', 'sky'], moons = ['m1', 'm2', 'm3'];
export const order = n => (n === 2 ? [pick(colors), pick([...moons, 'ring'])] : n === 3 ? [pick(colors), pick(['dayS', 'dayL']), pick(['yearS', 'yearL'])] : n === 4 ? [pick(colors), pick([...moons, 'ring', 'plain']), pick(['seasons', 'none', 'wild']), pick(['dayS', 'dayL'])] : ['water', pick(['weak', 'same', 'strong'])]).map(k => ({ k, ...WANT[k] }));
export const SHOP = {
  2: { guide: ['Somebody wants a new planet!', 'Look at the order. Which color, and what else?', 'Mix two paints to make the color.', 'When you finish, tap the red button.', 'Your turn!'] },
  3: { guide: ['Somebody wants a new planet!', 'Listen to the order, and mix the color.', 'Then tap the clock. Make it spin, and choose how far it is from the Sun.', 'When you finish, tap the red button.', 'Your turn!'] },
  4: { guide: ['Somebody wrote you a letter!', 'Read the order by yourself.', 'Tap here to lean the planet over. That makes the seasons!', 'If it is hard, tap the letter, and I will read it.', 'Your turn!'] },
  5: { guide: ['Welcome to the planet lab!', 'Can you make a planet with water on it?', 'Choose the air and the size.', 'Then tap the red button, and make a guess before we test it.', 'Your turn!'] },
  spin: ['A slow spin! The days are long.', 'A fast spin! The days are short.'], orbit: ['Far from the Sun! The years are long.', 'Close to the Sun! The years are short.'],
  tilt: ['Straight up! There are no seasons.', 'It leans a little! Now there are four seasons.', 'It lies on its side! The seasons are very strong.'],
  air: ['Only a little air!', 'Air like at home!', 'Very thick air! It keeps the heat in.'], size: ['A small planet! The pull is weak.', 'A middle planet!', 'A big planet! The pull is strong.'],
  near: 'This planet is close to the Sun.', middle: 'This planet is not too close, and not too far.', away: 'This planet is far from the Sun.',
  guess: 'What will happen to the water? Make a guess!', right: 'You guessed right!', look: 'Oh, look at that!', ice: 'It is too cold. The water is ice.', water: 'The water is just right! Fish could swim here.', steam: 'It is too hot. The water is steam.', change: 'Change the air, and test it again.',
  perfect: 'Perfect! That is just what I wanted!', check: 'Almost! Look at the order again.',
};
/** The test in the lab. zone 0 close, 1 middle, 2 far; air 0 a little, 1 like at home, 2 thick. The degrees are easy numbers made for the game (15 for the middle with air like at home is the real Earth); that more air and more sun mean more warmth is real. */
export const degrees = (zone, air) => [[20, 110, 200], [-15, 15, 105], [-60, -40, 20]][zone][air];
export const waterIs = (zone, air) => degrees(zone, air) <= 0 ? 'ice' : degrees(zone, air) >= 100 ? 'steam' : 'water';

/* ---------- names of the stages for the parent screen (Korean, never read aloud) ---------- */
export const AGES = ['만 3세', '만 4세', '만 5세', '만 6세', '만 7세'];
export const ABOUT = {
  launch: ['카운트다운', ['10 이하의 수에서 거꾸로 세기', '13~20에서 거꾸로 세기', '두 수를 더하며 거꾸로 세기', '화살표로 비행 계획 짜기', '연료를 예측하고 실험하기']],
  bath: ['행성 목욕', ['누구인지 맞히기', '짧은 영어 단어 읽기', '이유 찾기, 암석 행성과 거대 행성 나누기', '영어 문장을 읽고 맞는 것 고르기', '표에서 답 찾기']],
  post: ['행성 우체국', ['단서 1개', '단서 2개: 색과 이웃', '비교하고 빼며 추리하기', '편지를 직접 읽기', '표와 비교해 찾기']],
  workshop: ['행성 공방', ['마음대로 만들기', '주문대로 색 섞기', '자전과 공전 고르기', '기울기와 계절, 주문 읽기', '물이 있는 행성 실험']],
  talk: ['행성 이야기', ['생김새와 특징', '순서와 크기', '이유, 하루와 한 해', '위성과 계절', '숫자로 비교하기']],
};
