import {describe, expect, it} from 'vitest';
import {act, createGame} from '../src/game/engine';
import {content, localizeMessage} from '../src/content/localized';
import {legacyMessages, legacyNotes, messages, v1} from '../src/content/messages';
import * as english from '../src/content/english';
import type {EnemyKind} from '../src/game/types';

const en = content('en'), ru = content('ru');
const englishLine = (text:string)=>localizeMessage(text,'en');
function checkLine(text:string) {
 expect(localizeMessage(text,'ru')).toBe(text);
 const translated = englishLine(text);
 expect(translated).toMatch(/[A-Za-z]/);
 expect(translated).not.toMatch(/[а-яё]|undefined|\$\{/i);
}

// Compare every leaf, including all gameplay data and optional feature fields.
function compare(original:unknown, translated:unknown) {
 if (typeof original==='string' && /[а-яё]/i.test(original)) {
  expect(translated).toMatch(/[A-Za-z]/);
  expect(translated).not.toMatch(/[а-яё]|undefined|\$\{/i);
 } else if (original && typeof original==='object') {
  expect(Object.keys(translated as object).sort()).toEqual(Object.keys(original).sort());
  for (const [id,value] of Object.entries(original)) compare(value,(translated as Record<string,unknown>)[id]);
 } else expect(translated).toEqual(original);
}

describe('localized campaign',()=>{
 it('translates all authored text, retaining identifiers, stats, maps and dialogue lengths',()=>{
  compare(ru,en);
  expect(Object.keys(english.items).sort()).toEqual(Object.keys(ru.ITEMS).sort());
  expect(Object.keys(english.spells).sort()).toEqual(Object.keys(ru.SPELLS).sort());
  expect(Object.keys(english.features).sort()).toEqual(ru.LEVELS.flatMap(l=>l.features.map(f=>f.id)).sort());
  expect(english.levels).toHaveLength(ru.LEVELS.length);
  expect(ru.DIALOGS.intro).toEqual([
   'Искрик: Назови имя. Здесь даже стены всё забывают.',
   'Жорж: Жорж Феанор Тихо. Запомни с первого раза.',
   'Искрик: Три имени? У меня памяти всего на два.',
   'Жорж: Тогда ищи выход. Остальное запомню сам.',
  ]);
 });
 it('covers fixed messages, dialogue, journal notes, transitions and authored loot',()=>{
  for (const pair of Object.values(messages)) {
   checkLine(pair.ru);
   expect(englishLine(pair.ru)).toBe(pair.en);
  }
  for (const line of [...Object.keys(legacyMessages),...Object.keys(legacyNotes),...Object.values(ru.DIALOGS).flat()]) checkLine(line);
  for (const level of ru.LEVELS) {
   checkLine(level.name);
   for (const f of level.features) {
    checkLine(f.name);
    if (f.text) expect(englishLine(f.text)).toBe(english.features[f.id].text);
    if (f.kind==='door') checkLine(v1.open(f.name));
    if (f.items) {
     const line = v1.loot(f);
     checkLine(line);
     for (const [id,n] of Object.entries(f.items)) expect(englishLine(line)).toContain(`${en.ITEMS[id].name} ×${n}`);
     if (f.gold) expect(englishLine(line)).toContain(`${f.gold} coins`);
    }
   }
  }
 });
 it('retains parameters and all combat variants',()=>{
  for (const kind of Object.keys(ru.ENEMIES) as EnemyKind[]) {
   const {name,xp,gold} = en.ENEMIES[kind];
   expect(englishLine(v1.kill(kind))).toBe(`${name} defeated. +${xp} XP, +${gold} coins.`);
   for (const critical of [false,true]) for (const resist of [0.5,1,1.5]) {
    const line = englishLine(v1.hit(kind,27,critical,resist));
    expect(line).toBe(`${critical?'Critical hit! ':''}${name}: −27${resist>1?' · vulnerable':resist<1?' · resisted':''}.`);
   }
   checkLine(v1.hurt(ru.ENEMIES[kind].name,5));
  }
  for (const pair of [messages.rift,messages.burn,messages.curse,messages.shot,messages.steam]) {
   expect(englishLine(v1.hurt(pair.ru,12))).toBe(`${pair.en}: −12 health.`);
  }
  for (const {cost} of Object.values(ru.SPELLS)) expect(englishLine(v1.energy(cost))).toContain(`${cost} Energy`);
  for (const id of Object.keys(ru.ITEMS)) {
   for (const encode of [v1.buy,v1.equip,v1.need,v1.drink]) expect(englishLine(encode(id))).toContain(en.ITEMS[id].name);
  }
  for (const n of [1,2]) expect(englishLine(v1.sign(n))).toContain(`${n}/3`);
  for (const n of [0,1,2]) expect(englishLine(v1.bridge(n))).toContain(['0','I','II'][n]);
  for (const n of [2,3,4]) expect(englishLine(v1.level(n))).toContain(`Level ${n}!`);
 });
 it('reads pre-editorial v1 logs without translating unrelated fragments',()=>{
  expect(englishLine('Плесневый шорох: −7.')).toBe('Mold Crawler: −7.');
  expect(englishLine('Походный сундук: Тоник фокуса ×1, Болты × 12 ×18 · 20 монет.')).toBe('Supply Chest: Energy Potion ×1, Crossbow Bolts ×18 · 20 coins.');
  expect(englishLine('Нужно 8 фокуса. R — выждать.')).toContain('8 Energy');
  for (const unknown of ['','Запись: Горение','Someone: −7.','Медный ключ: unknown ×1.']) expect(englishLine(unknown)).toBe(unknown);
 });
 it('switches a serialized log in place without touching state or replacing v1 strings',()=>{
  const state = createGame();
  state.player.x=4;
  state.player.facing=1;
  const loot = act(state,{type:'interact'});
  expect(loot.message).toBe('Сундук с припасами: Лечебный настой ×2, Зелье энергии ×1, Короткий арбалет ×1, Арбалетные болты ×18 · 20 монет.');
  const saved = JSON.stringify(state);
  const loaded = JSON.parse(saved);
  const translated = loaded.log.map(englishLine);
  expect(translated.join(' ')).not.toMatch(/[а-яё]/i);
  expect(translated).toContain(englishLine(loot.message));
  expect(loaded.log.map((line:string)=>localizeMessage(line,'ru'))).toEqual(state.log);
  expect(JSON.stringify(loaded)).toBe(saved);
 });
});
