import { DIALOGS } from './dialogs.ru';
import { ENEMIES, ITEMS, SPELLS, STATUS_NAMES, XP_THRESHOLDS } from './items';
import { LEVELS } from './levels';
import { legacyMessages, legacyNotes, messages, v1 } from './messages';
import * as english from './english';
import type { EnemyKind } from '../game/types';

export type Locale = 'en' | 'ru';

const ru = { ITEMS, SPELLS, ENEMIES, STATUS_NAMES, LEVELS, DIALOGS, heroName: messages.hero.ru };
type Catalog = Omit<typeof ru, 'ENEMIES'> & {
 ENEMIES: { [K in EnemyKind]: Omit<typeof ENEMIES[K], 'name'|'hint'> & {name:string; hint:string} };
};

function translate<T, U>(source: Record<string,T>, apply:(id:string, value:T)=>U): Record<string,U> {
 return Object.fromEntries(Object.entries(source).map(([id,value])=>[id,apply(id,value)]));
}

const en: Catalog = {
 heroName: messages.hero.en,
 DIALOGS: english.dialogs,
 STATUS_NAMES: english.statuses,
 ITEMS: translate(ITEMS, (id,item)=>{
  const [name,description] = english.items[id as keyof typeof english.items];
  return {...item,name,description};
 }),
 SPELLS: translate(SPELLS, (id,spell)=>{
  const [name,shortName,description] = english.spells[id as keyof typeof english.spells];
  return {...spell,name,shortName,description};
 }),
 ENEMIES: translate(ENEMIES, (id,enemy)=>{
  const [name,hint] = english.enemies[id as EnemyKind];
  return {...enemy,name,hint};
 }) as Catalog['ENEMIES'],
 LEVELS: LEVELS.map(level=>({
  ...level, ...english.levels[level.id],
  features: level.features.map(feature=>({...feature,...english.features[feature.id]})),
 })),
};

export function content(locale:Locale): Catalog {
 return locale === 'ru' ? ru : en;
}

// Index exact v1 sentences for finite combinations. Never replace fragments of
// arbitrary saved text. Damage and loot carry variable numbers, decoded below.
const lines = new Map<string,string>();
for (const pair of Object.values(messages)) lines.set(pair.ru,pair.en);
for (const [line,id] of Object.entries(legacyMessages)) lines.set(line,messages[id].en);
for (const [line,id] of Object.entries(legacyNotes)) lines.set(line,english.features[id].text!);
for (const id of Object.keys(DIALOGS) as (keyof typeof DIALOGS)[]) {
 DIALOGS[id].forEach((line,i)=>lines.set(line,en.DIALOGS[id][i]));
}

const itemNames = new Map<string,string>();
const oldItems: Record<string,string> = {
 focus:'Рунный фокус', bolts:'Болты × 12', full:'Большой настой', strength:'Тоник силы', focusTonic:'Тоник фокуса',
};
for (const [id,item] of Object.entries(ITEMS)) {
 const name = en.ITEMS[id].name;
 const old = oldItems[id] ?? item.name;
 itemNames.set(item.name,name);
 itemNames.set(old,name);
 lines.set(v1.drink(id),`You drank ${id==='focusTonic'?'an':'a'} ${name}.`);
 lines.set(v1.need(id),`You need the ${name}.`);
 lines.set(v1.equip(id),`Equipped: ${name}.`);
 lines.set(v1.buy(id),`Bought: ${name}.`);
 lines.set(`${old} использован.`,`Used: ${name}.`);
 lines.set(`Нужно: ${old}.`,`You need the ${name}.`);
 lines.set(`В руках: ${old}.`,`Equipped: ${name}.`);
 lines.set(`Куплено: ${old}.`,`Bought: ${name}.`);
}
lines.set('Нужно: три руны.',messages.needSigns.en);
lines.set('Нужно: восстановить печать.',messages.needSeal.en);
lines.set('Нужно: совместить мост.',messages.needBridge.en);
const sources = new Map<string,string>();
const oldFeatures: Record<string,string> = {
 supplies:'Походный сундук', shortcut:'Служебный шлюз', memoryChest:'Кольцо памяти', archiveChest:'Снаряжение архивиста',
};
for (const level of LEVELS) {
 lines.set(level.name,en.LEVELS[level.id].name);
 for (const f of level.features) {
  const {name,text} = english.features[f.id];
  lines.set(f.name,name);
  if (f.text) lines.set(f.text,text!);
  if (f.kind==='door') {
   lines.set(v1.open(f.name),`Passage opened: ${name}.`);
   lines.set(`${oldFeatures[f.id] ?? f.name}: открыто.`,`Passage opened: ${name}.`);
  }
  if (f.items) {
   sources.set(f.name,name);
   if (oldFeatures[f.id]) sources.set(oldFeatures[f.id],name);
  }
 }
}
for (const {cost} of Object.values(SPELLS)) {
 const line = `You need ${cost} Energy. Press R to wait a turn and regain Energy.`;
 lines.set(v1.energy(cost),line);
 lines.set(`Нужно ${cost} фокуса. R — выждать.`,line);
}
for (let level=2;level<=XP_THRESHOLDS.length;level++) {
 const line = `Level ${level}! +12 max health, +3 damage and +5 max Energy.`;
 lines.set(v1.level(level),line);
 lines.set(`Уровень ${level}: +12 здоровья, +3 к урону, +5 фокуса.`,line);
}
for (const count of [1,2]) {
 const line = `Correct. Signs lit: ${count}/3.`;
 lines.set(v1.sign(count),line);
 lines.set(`Верно. Горит печатей: ${count}/3.`,line);
}
['0','I','II'].forEach((position,i)=>{
 const line = `Bridge position: ${position}.`;
 lines.set(v1.bridge(i),line);
 lines.set(`Мост в положении ${position}.`,line);
});

const damageNames = new Map<string,string>();
for (const pair of [messages.rift,messages.shot,messages.curse,messages.steam,messages.burn]) {
 damageNames.set(pair.ru,pair.en);
}
damageNames.set('Стёртая строка',messages.curse.en);
for (const kind of Object.keys(ENEMIES) as EnemyKind[]) {
 const {name,xp,gold} = en.ENEMIES[kind];
 const line = `${name} defeated. +${xp} XP, +${gold} coins.`;
 damageNames.set(ENEMIES[kind].name,name);
 lines.set(v1.kill(kind),line);
 if (kind==='mold') {
  damageNames.set('Плесневый шорох',name);
  lines.set(`Плесневый шорох повержен. +${xp} опыта, +${gold} монет.`,line);
 }
}

function combat(text:string): string | undefined {
 const hit = /^(Критический удар! )?([^:]+): −(\d+)( здоровья| · уязвимость| · сопротивление)?\.$/.exec(text);
 if (!hit) return;
 const [,critical,source,amount,effect] = hit;
 const name = damageNames.get(source);
 if (!name) return;
 if (effect===' здоровья') return `${name}: −${amount} health.`;
 const result = effect===' · уязвимость'?' · vulnerable':effect===' · сопротивление'?' · resisted':'';
 return `${critical?'Critical hit! ':''}${name}: −${amount}${result}.`;
}

function loot(text:string): string | undefined {
 const found = /^([^:]+): ([^·]+?)(?: · (\d+) монет(?:а|ы)?)?\.$/.exec(text);
 if (!found) return;
 const [,source,contents,gold] = found;
 const name = sources.get(source);
 if (!name) return;
 const items:string[] = [];
 for (const entry of contents.split(', ')) {
  const stack = /^(.+) ×(\d+)$/.exec(entry);
  if (!stack) return;
  const item = itemNames.get(stack[1]);
  if (!item) return;
  items.push(`${item} ×${stack[2]}`);
 }
 const coins = gold ? ` · ${gold} ${gold==='1'?'coin':'coins'}` : '';
 return `${name}: ${items.join(', ')}${coins}.`;
}

export function localizeMessage(text:string,locale:Locale): string {
 if (locale==='ru') return text;
 return lines.get(text) ?? combat(text) ?? loot(text) ?? text;
}
