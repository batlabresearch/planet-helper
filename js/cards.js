// Things to read: sentences with planet names in three languages, and the table of numbers.
import { BY } from './data.js';
import { COLS, cell } from './stages.js';
import { say } from './voice.js';
import { sfx } from './sfx.js';
import { icon } from './icons.js';

export const name3 = id => `<b lang="en">${BY[id].en}</b> <i lang="ko">${BY[id].ko}</i> <i lang="zh-CN">${BY[id].zh}</i>`;
/** 'It is not {mars}.' as HTML. */
export const rich = t => t.replace(/\{(\w+)\}/g, (_, id) => `<span class="n3">${name3(id)}</span>`);
export const ear = '<span class="ear" role="img" aria-label="Listen">' + icon('ear') + '</span>';
export const table = (list, cols = COLS) => `<table class="nums"><tr><th></th>${cols.map(([k, t, u]) => `<th data-c="${k}">${t}<small>${u}</small></th>`).join('')}</tr>${list.map(id => `<tr data-r="${id}"><th class="n3">${name3(id)}</th>${cols.map(([k]) => `<td data-id="${id}" data-k="${k}">${cell(id, k)}</td>`).join('')}</tr>`).join('')}</table>`;
/** Reads the lines one by one while each one lights up. False when the child did something else. */
export async function readAll(items) {
  for (const [e, t] of items) { e.classList.add('now'); const ok = await say(t); e.classList.remove('now'); if (!ok) return false; }
  return true;
}
export const nope = b => { sfx.soft(); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); };
