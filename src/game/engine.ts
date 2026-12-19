import { messages, v1 } from '../content/messages';
import { DIALOGS } from '../content/dialogs.ru';
import { LEVELS, DIRS } from '../content/levels';
import { ENEMIES, ITEMS, SPELLS, XP_THRESHOLDS, SHOP } from '../content/items';
import { contextFeature, distance, features, lineOfSight, occupied, pathStep, reveal, solid, zoneState } from './grid';
import { random } from './rng';
import type { Enemy, Intent, Result, State, Status } from './types';
export function createGame(difficulty:'normal'|'story'='normal'):State {
 const s:State={version:1,seed:91731,zone:0,zones:LEVELS.map(l=>({enemies:l.enemies.map((e,i)=>({...e,id:`${l.id}:${i}`,hp:ENEMIES[e.kind].hp,maxHp:ENEMIES[e.kind].hp,alert:false,statuses:[],cooldown:0,phase:1})),opened:[],known:[],visited:[],runeInput:[],bridge:0})),player:{id:'georges_feanor_tikho',name:messages.hero.ru,...LEVELS[0].start,facing:0,hp:80,maxHp:80,focus:35,maxFocus:35,armor:2,level:1,xp:0,gold:25,inventory:{sword:1,focus:1,heal:3,focusTonic:1,cleanse:1},equipped:'sword',statuses:[]},flags:{},turns:0,cycles:0,hasteQueue:0,kills:0,secrets:[],notes:[],mode:'playing',difficulty,log:[messages.welcome.ru],purchases:{},played:0};reveal(s);return s;
}
export function message(s:State,text:string):void {s.log=[...s.log.slice(-7),text];}
export const hasStatus=(statuses:Status[],id:Status['id'])=>statuses.some(v=>v.id===id&&v.remaining>0);
export function addStatus(statuses:Status[],id:Status['id'],remaining:number):void {const found=statuses.find(v=>v.id===id);if(found)found.remaining=Math.max(found.remaining,remaining);else statuses.push({id,remaining});}
export function target(s:State,range=5):Enemy|undefined {
 const d=DIRS[s.player.facing];for(let i=1;i<=range;i++){const x=s.player.x+d.x*i,y=s.player.y+d.y*i;if(solid(s,x,y))return;
 const e=zoneState(s).enemies.find(e=>e.hp>0&&e.x===x&&e.y===y);if(e)return e;
 }return;
}
export function alertEnemies(s:State):Enemy[]{return zoneState(s).enemies.filter(e=>e.hp>0&&(e.alert||distance(e,s.player)<=5&&lineOfSight(s,e,s.player)));}
function rewardKill(s:State,e:Enemy):void {
 if(e.hp>0||s.flags[`dead:${e.id}`])return;s.flags[`dead:${e.id}`]=true;s.kills++;s.player.xp+=ENEMIES[e.kind].xp;s.player.gold+=ENEMIES[e.kind].gold;message(s,v1.kill(e.kind));
 if(e.kind==='boss'){s.flags.bossDefeated=true;s.mode='victory';message(s,messages.victory.ru);}
 while(s.player.level<4&&s.player.xp>=XP_THRESHOLDS[s.player.level]){s.player.level++;s.player.maxHp+=12;s.player.hp=Math.min(s.player.maxHp,s.player.hp+28);s.player.maxFocus+=5;s.player.focus=s.player.maxFocus;message(s,v1.level(s.player.level));}
}
function hit(s:State,e:Enemy,base:number,element?:string):number {
 const roll=Math.floor(random(s)*5)-2,critical=random(s)<0.1;const armor=element?0:Math.max(0,ENEMIES[e.kind].armor-(s.player.equipped==='heavy'?3:0));
 const resist=element?(ENEMIES[e.kind].resist as Record<string,number>)[element]??1:1;
 const damage=Math.max(1,Math.round((base+(s.player.level-1)*3+(hasStatus(s.player.statuses,'strength')?5:0)+roll-armor)*resist*(critical?1.5:1)));
 e.hp=Math.max(0,e.hp-damage);e.alert=true;message(s,v1.hit(e.kind,damage,critical,resist));rewardKill(s,e);return damage;
}
function hurt(s:State,amount:number,name:string,magic=false):void {
 const n=Math.max(1,Math.round((amount-(magic?0:s.player.armor))*(s.difficulty==='story'?0.6:1)));s.player.hp=Math.max(0,s.player.hp-n);message(s,v1.hurt(name,n));
}
function enemyTick(s:State):void {
 const p=s.player;s.cycles++;
 for(const e of zoneState(s).enemies){if(e.hp<=0)continue;
  if(hasStatus(e.statuses,'burn')){e.hp=Math.max(0,e.hp-4);rewardKill(s,e);}
  const stunned=hasStatus(e.statuses,'stun');e.statuses=e.statuses.map(v=>({...v,remaining:v.remaining-1})).filter(v=>v.remaining>0);if(e.cooldown>0)e.cooldown--;
  if(e.hp<=0||stunned||s.mode!=='playing')continue;
  const n=distance(e,p),los=lineOfSight(s,e,p);if(n<=6&&los){if(e.kind==='boss'&&!e.alert)for(const line of DIALOGS.boss)message(s,line);e.alert=true;}if(!e.alert||n>12)continue;
  if(e.kind==='guard'&&s.cycles%2===1)continue;
  if(e.kind==='boss'){
   e.aoeCooldown=Math.max(0,(e.aoeCooldown??0)-1);
   // Resolve an already telegraphed rift with the radius shown to the player.
   const radius=e.phase===2?1:0;
   if(e.hp<=e.maxHp/2&&e.phase===1){e.phase=2;message(s,messages.phaseTwo.ru);}
   if(e.tell){if((e.windup??1)>1){e.windup!--;message(s,messages.widening.ru);continue;}if(distance(p,e.tell)<=radius)hurt(s,22,messages.rift.ru,true);else message(s,messages.missed.ru);e.tell=undefined;e.aoeCooldown=4;continue;}
   if(los&&n<=5&&s.cycles%3===0&&e.aoeCooldown===0){e.tell={x:p.x,y:p.y};e.windup=e.phase===2?2:1;message(s,e.phase===2?messages.wideRift.ru:messages.narrowRift.ru);continue;}
  }
  if(e.kind==='archer'&&los&&n<=5){if(e.tell){hurt(s,ENEMIES[e.kind].attack,messages.shot.ru);e.tell=undefined;}else{e.tell={x:p.x,y:p.y};message(s,messages.aiming.ru);}continue;}
  if(e.kind==='archer')e.tell=undefined;
  if(e.kind==='scribe'&&n<=3&&los){hurt(s,7,messages.curse.ru,true);p.focus=Math.max(0,p.focus-4);addStatus(p.statuses,'weaken',3);
   if(n<3){const step=DIRS.map(d=>({x:e.x+d.x,y:e.y+d.y})).find(q=>distance(q,p)>n&&!solid(s,q.x,q.y)&&!occupied(s,q.x,q.y)&&distance(q,p)>0);if(step)Object.assign(e,step);}continue;}
  if(n===1){hurt(s,ENEMIES[e.kind].attack,ENEMIES[e.kind].name);continue;}
  const step=pathStep(s,e,p,e.id);if(step&&distance(step,p)>0)Object.assign(e,step);
 }
 if(s.zone===1&&s.cycles%4===2)message(s,messages.hissing.ru);
 if(s.zone===1&&s.cycles%4===3&&p.x===9&&p.y===8)hurt(s,10,messages.steam.ru,true);
 if(hasStatus(p.statuses,'burn'))hurt(s,4,messages.burn.ru,true);
 p.focus=Math.min(p.maxFocus,p.focus+(hasStatus(p.statuses,'weaken')?0:2));p.statuses=p.statuses.map(v=>({...v,remaining:v.remaining-1})).filter(v=>v.remaining>0);
 if(p.hp<=0){s.mode='defeat';message(s,messages.defeat.ru);}
}
function consume(s:State,item:string):Result {
 const p=s.player;if(!p.inventory[item]||!ITEMS[item]||ITEMS[item].type!=='consumable'||item==='bolts')return {ok:false,costTurn:false,message:messages.unusable.ru};
 if((item==='heal'||item==='full')&&p.hp===p.maxHp)return {ok:false,costTurn:false,message:messages.healthy.ru};
 if(item==='focusTonic'&&p.focus===p.maxFocus)return {ok:false,costTurn:false,message:messages.charged.ru};
 if(item==='cleanse'&&!p.statuses.some(v=>v.id==='burn'||v.id==='weaken'))return {ok:false,costTurn:false,message:messages.clean.ru};
 p.inventory[item]--;if(item==='heal')p.hp=Math.min(p.maxHp,p.hp+35);if(item==='full')p.hp=p.maxHp;if(item==='focusTonic')p.focus=Math.min(p.maxFocus,p.focus+20);
 if(item==='strength')addStatus(p.statuses,'strength',9);if(item==='haste'){addStatus(p.statuses,'haste',6);s.hasteQueue=1;}
 if(item==='cleanse')p.statuses=p.statuses.filter(v=>v.id!=='weaken'&&v.id!=='burn');
 return {ok:true,costTurn:true,message:item==='cleanse'?messages.cleansed.ru:v1.drink(item),effect:'heal'};
}
function loot(s:State,f:ReturnType<typeof features>[number]):void {
 const p=s.player;if(f.items)for(const [id,n] of Object.entries(f.items)){p.inventory[id]=(p.inventory[id]??0)+n;if(id==='ring'){p.maxFocus+=10;p.focus=p.maxFocus;}}
 p.gold+=f.gold??0;zoneState(s).opened.push(f.id);
 if(f.kind==='rune')s.flags.forgottenRuneFound=true;
}
function interact(s:State,choice?:number|string):Result {
 const f=contextFeature(s),z=zoneState(s);if(!f)return {ok:false,costTurn:false,message:messages.noObject.ru};
 const result:Result={ok:true,costTurn:true,message:f.name};
 if(f.kind==='exit'||f.kind==='back'){
  const next=f.to!;s.zone=next;const pos=f.kind==='back'?LEVELS[next].arrival:LEVELS[next].start;Object.assign(s.player,pos);s.player.facing=f.kind==='back'?2:0;s.hasteQueue=0;reveal(s);result.message=LEVELS[next].name;result.checkpoint=true;result.costTurn=false;return result;
 }
 if(f.kind==='door'){
  if(!s.player.inventory[f.requires!]&&!s.flags[f.requires!])return {ok:false,costTurn:false,message:ITEMS[f.requires!]?v1.need(f.requires!):f.requires==='catPuzzle'?messages.needSigns.ru:f.requires==='sealSolved'?messages.needSeal.ru:messages.needBridge.ru};
  z.opened.push(f.id);return {...result,message:v1.open(f.name),checkpoint:true};
 }
 if(f.kind==='secret'){
  if(f.requires&&!s.flags[f.requires])return {ok:false,costTurn:false,message:messages.needRune.ru};
  loot(s,f);if(!s.secrets.includes(f.id))s.secrets.push(f.id);return {...result,message:messages.secret.ru,checkpoint:true,effect:'secret'};
 }
 if(f.kind==='chest'||f.kind==='key'||f.kind==='rune'){loot(s,f);return {...result,message:v1.loot(f),checkpoint:true,effect:'loot'};}
 if(f.kind==='note'){if(!s.notes.includes(f.id))s.notes.push(f.id);return {...result,message:f.text??'',costTurn:false,panel:'note'};}
 if(f.kind==='spring'){if(z.opened.includes(f.id))return {ok:false,costTurn:false,message:messages.dry.ru};z.opened.push(f.id);s.player.hp=s.player.maxHp;s.player.focus=s.player.maxFocus;return {...result,message:messages.restored.ru,checkpoint:true,effect:'heal'};}
 if(f.kind==='merchant')return {...result,message:messages.merchant.ru,costTurn:false,panel:'shop'};
 if(f.kind==='antarion'){
  const first=!s.flags.antarionMet;s.flags.antarionMet=true;s.flags.antarionQuestAccepted=true;
  if(s.player.inventory.rune&&!s.flags.antarionQuestCompleted){s.flags.antarionQuestCompleted=true;s.flags.antarionSecretOpened=true;s.player.gold+=25;return {...result,message:messages.returned.ru,panel:'antarion',checkpoint:true};}
  return {...result,message:first?messages.quest.ru:messages.waiting.ru,panel:'antarion',costTurn:first,checkpoint:first};
 }
 if(f.kind==='runes'||f.kind==='seal'){
  const flag=f.kind==='runes'?'catPuzzle':'sealSolved';if(s.flags[flag])return {ok:false,costTurn:false,message:f.kind==='seal'?messages.sealed.ru:messages.unlocked.ru};
  if(typeof choice!=='number')return {...result,costTurn:false,panel:f.kind==='runes'?'runes':'seal',message:messages.puzzle.ru};
  z.runeInput.push(choice);if(z.runeInput[z.runeInput.length-1]!==[0,1,2][z.runeInput.length-1]){z.runeInput=[];return {...result,panel:f.kind==='runes'?'runes':'seal',message:messages.wrong.ru};}
  if(z.runeInput.length===3){s.flags[flag]=true;z.runeInput=[];return {...result,message:messages.solved.ru,checkpoint:true,effect:'secret'};}
  return {...result,panel:f.kind==='runes'?'runes':'seal',message:v1.sign(z.runeInput.length)};
 }
 if(f.kind==='bridgeSwitch'){
  if(choice!=='rotate')return {...result,costTurn:false,panel:'bridge',message:messages.bridgeHint.ru};
  z.bridge=(z.bridge+1)%3;if(z.bridge===2)s.flags.bridgeSolved=true;return {...result,panel:'bridge',message:z.bridge===2?messages.aligned.ru:v1.bridge(z.bridge),checkpoint:z.bridge===2};
 }
 if(f.kind==='pillar'){
  if(z.opened.includes(f.id))return {ok:false,costTurn:false,message:messages.active.ru};z.opened.push(f.id);const boss=z.enemies.find(e=>e.kind==='boss');if(boss&&boss.hp>0){boss.hp=Math.max(1,boss.hp-18);boss.tell=undefined;addStatus(boss.statuses,'stun',1);}return {...result,message:messages.pillar.ru,effect:'spark'};
 }
 return {ok:false,costTurn:false,message:messages.inactive.ru};
}
export function act(s:State,a:Intent):Result {
 if(s.mode!=='playing')return {ok:false,costTurn:false,message:messages.ended.ru};const p=s.player;let r:Result={ok:true,costTurn:true,message:''};
 if(a.type==='turn'){p.facing=(p.facing+a.delta+4)%4;r.costTurn=alertEnemies(s).length>0;}
 if(a.type==='move'){const d=DIRS[(p.facing+a.relative+4)%4],x=p.x+d.x,y=p.y+d.y;if(solid(s,x,y)||occupied(s,x,y))r={ok:false,costTurn:false,message:messages.blocked.ru};else{p.x=x;p.y=y;}}
 if(a.type==='wait')r.message=hasStatus(p.statuses,'weaken')?messages.exhausted.ru:messages.wait.ru;
 if(a.type==='equip'){if(!p.inventory[a.item]||ITEMS[a.item]?.type!=='weapon')r={ok:false,costTurn:false,message:messages.missing.ru};else{p.equipped=a.item;r={ok:true,costTurn:false,message:v1.equip(a.item)};}}
 if(a.type==='attack'||a.type==='cast'){
  const spell=a.type==='cast'?a.spell:p.equipped==='focus'?'spark':undefined;const def=spell?SPELLS[spell]:undefined;const ranged=p.equipped==='crossbow';const e=target(s,def?.range??(ranged?5:1));
  if(!e)r={ok:false,costTurn:false,message:messages.noTarget.ru};
  else if(def&&p.focus<def.cost)r={ok:false,costTurn:false,message:v1.energy(def.cost)};
  else if(!def&&ranged&&!p.inventory.bolts)r={ok:false,costTurn:false,message:messages.empty.ru};
  else if(a.type==='cast'&&!def)r={ok:false,costTurn:false,message:messages.unknown.ru};
  else if(def){p.focus-=def.cost;const targets=spell==='fire'?zoneState(s).enemies.filter(q=>q.hp>0&&distance(q,e)<=1&&lineOfSight(s,e,q)):[e];for(const q of targets){r.damage=hit(s,q,def.damage,spell);if(spell==='fire')addStatus(q.statuses,'burn',3);if(spell==='echo'&&q.cooldown===0){addStatus(q.statuses,'stun',1);q.cooldown=3;q.tell=undefined;const d=DIRS[p.facing],x=q.x+d.x,y=q.y+d.y;if(!solid(s,x,y)&&!occupied(s,x,y))Object.assign(q,{x,y});}}r.effect=spell;}
  else{if(ranged)p.inventory.bolts--;r.damage=hit(s,e,ranged?12:p.equipped==='heavy'?23:p.equipped==='iron'?17:11);if(!ranged)p.focus=Math.min(p.maxFocus,p.focus+3);r.effect=ranged?'bolt':'sword';}
 }
 if(a.type==='use')r=consume(s,a.item);
 if(a.type==='interact')r=interact(s,a.choice);
 if(a.type==='buy'){
  const f=features(s).find(f=>f.kind==='merchant');const item=ITEMS[a.item],price=Math.ceil((item?.price??0)*(s.flags.discount?0.9:1));
  if(!f||distance(p,f)>1||!SHOP.includes(a.item)||!item)r={ok:false,costTurn:false,message:messages.tooFar.ru};
  else if((item.type==='weapon'||item.type==='upgrade')&&p.inventory[a.item])r={ok:false,costTurn:false,message:messages.owned.ru};
  else if(p.gold<price)r={ok:false,costTurn:false,message:messages.poor.ru};
  else{p.gold-=price;p.inventory[a.item]=(p.inventory[a.item]??0)+(a.item==='bolts'?12:1);s.purchases[a.item]=(s.purchases[a.item]??0)+1;if(a.item==='armor')p.armor=5;r={ok:true,costTurn:true,message:v1.buy(a.item),checkpoint:true,effect:'loot'};}
 }
 if(a.type==='negotiate'){
  if(!features(s).some(f=>f.kind==='merchant'&&distance(p,f)<=1))r={ok:false,costTurn:false,message:messages.tooFar.ru};
  else if(s.flags.negotiated)r={ok:false,costTurn:false,message:messages.agreed.ru};
  else{s.flags.negotiated=true;s.flags.discount=a.choice===1&&s.notes.includes('tradeNote');r={ok:true,costTurn:true,message:s.flags.discount?messages.discount.ru:messages.refused.ru,checkpoint:true};}
 }
 if(r.message)message(s,r.message);
 if(r.ok&&r.costTurn){s.turns++;const h=hasStatus(p.statuses,'haste');if(h&&s.hasteQueue===0){s.hasteQueue=1;}else{s.hasteQueue=0;if(s.mode==='playing')enemyTick(s);}}
 reveal(s);if(p.hp<=0)s.mode='defeat';if(s.flags.bossDefeated)r.checkpoint=true;return r;
}
