import { key } from '../content/levels';
import { SHOP, XP_THRESHOLDS } from '../content/items';
import { content as localized, localizeMessage } from '../content/localized';
import { locale } from './language';
import { strings } from './strings';
import { version } from '../../package.json';
import { alertEnemies, target } from '../game/engine';
import { contextFeature, featureBlocked, zoneState } from '../game/grid';
import type { Intent, State } from '../game/types';
import type { Settings } from '../save/storage';
import { icon } from './icons';
export type Panel='start'|'intro'|'pause'|'help'|'inventory'|'map'|'journal'|'shop'|'antarion'|'runes'|'seal'|'bridge'|'note'|'newConfirm'|'';
export type UICommand=Intent|{type:'panel';panel:Panel}|{type:'start'}|{type:'continue'}|{type:'new'}|{type:'begin'}|{type:'save'}|{type:'load'}|{type:'retry'}|{type:'setting';setting:string}|{type:'difficulty'};
const gameVersion = 'v' + (import.meta.env.VITE_GAME_VERSION || version).replace(/^v/,'');
function buildInfo() {
 const commit = import.meta.env.VITE_GAME_COMMIT;
 return [gameVersion, commit || strings[locale].local, import.meta.env.VITE_BUILD_DATE].filter(Boolean).join(' · ');
}
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const message = (text:string) => esc(localizeMessage(String(text),locale));
function btn(label:string,action:string,cls='',title=''){return `<button class="${cls}" data-command="${esc(action)}" ${title?`title="${esc(title)}" aria-label="${esc(title)}"`:''}>${label}</button>`;}
function currentObjective(s:State):string {
 const u=strings[locale],{LEVELS}=localized(locale);
 if(s.flags.bossDefeated)return u.restored;
 if(s.zone===0)return s.flags.catPuzzle?u.descend:s.player.inventory.copper?u.clue:LEVELS[0].objective;
 if(s.zone===1)return s.flags.bridgeSolved?u.cross:s.player.inventory.mineKey?u.station:LEVELS[1].objective;
 return s.flags.sealSolved?u.regent:s.flags.antarionMet?u.repair:LEVELS[2].objective;
}
export class UI {
 root:HTMLElement;panel:Panel='start';settings:Settings;hasSave=false;sessionActive=false;saveMessage?:'saved'|'saveFailed'|'loadFailed';note='';difficulty:'normal'|'story'='normal';private state?:State;
 constructor(root:HTMLElement,settings:Settings,callback:(a:UICommand)=>void){this.root=root;this.settings=settings;
 root.addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLElement>('[data-command]');if(!b)return;const value=b.dataset.command!;if(value==='copy-build'){void this.copyBuild(b);return;}let a:UICommand;
 const [cmd,arg]=value.split(':');if(cmd==='panel')a={type:'panel',panel:arg as Panel};else if(cmd==='move')a={type:'move',relative:Number(arg)};else if(cmd==='turn')a={type:'turn',delta:Number(arg)};else if(cmd==='interact')a={type:'interact',choice:arg===undefined?undefined:arg==='rotate'?'rotate':Number(arg)};else if(cmd==='negotiate')a={type:'negotiate',choice:Number(arg)};else if(cmd==='cast')a={type:'cast',spell:arg};else if(cmd==='use'||cmd==='equip'||cmd==='buy')a={type:cmd,item:arg};else if(cmd==='setting')a={type:'setting',setting:arg};else a={type:cmd} as UICommand;callback(a);
 });}
 notify(text:UI['saveMessage']){this.saveMessage=text;if(this.state)this.render(this.state);}
 private async copyBuild(button:HTMLElement) {
  try {
   await navigator.clipboard.writeText(buildInfo());
   button.textContent=strings[locale].copied;
  } catch {
   button.textContent=strings[locale].manual;
   const code=this.root.querySelector('.build-info code');
   if(!code)return;
   const range=document.createRange();
   range.selectNodeContents(code);
   const selection=window.getSelection();
   selection?.removeAllRanges();
   selection?.addRange(range);
  }
 }
 relocalize() {
  if(!this.state)return;
  const open=Array.from(this.root.querySelectorAll('details'),el=>el.open);
  const scrollables='.overlay,.panel,.main-menu,.item-grid,.journal,.shop-grid';
  const offsets=Array.from(this.root.querySelectorAll(scrollables),el=>el.scrollTop);
  this.render(this.state);
  this.root.querySelectorAll('details').forEach((el,i)=>el.open=open[i]);
  this.root.querySelectorAll(scrollables).forEach((el,i)=>el.scrollTop=offsets[i]);
 }
 private map(s:State,small=false){const u=strings[locale],{LEVELS,ENEMIES}=localized(locale);const z=zoneState(s),l=LEVELS[s.zone],known=new Set(z.known),visited=new Set(z.visited);let html='';for(let y=0;y<17;y++)for(let x=0;x<17;x++){
 const k=key(x,y),seen=known.has(k),p=s.player.x===x&&s.player.y===y;let symbol='',label='';const f=l.features.find(f=>f.x===x&&f.y===y),enemy=z.enemies.find(e=>e.hp>0&&e.x===x&&e.y===y&&seen);
 if(p){symbol=['↑','→','↓','←'][s.player.facing];label=u.georges;}else if(seen&&f){symbol=f.kind==='exit'?'▼':f.kind==='back'?'▲':f.kind==='merchant'?u.merchantMark:f.kind==='antarion'?u.keeperMark:f.kind==='door'&&!z.opened.includes(f.id)?'╳':f.kind==='chest'&&!z.opened.includes(f.id)?'□':f.kind==='runes'||f.kind==='seal'?'◇':f.kind==='bridgeSwitch'?'↻':f.kind==='spring'&&!z.opened.includes(f.id)?'+':'';label=f.name;}
 if(enemy&&!p){symbol='•';label=ENEMIES[enemy.kind].name;}
 const wall=l.map[y][x]==='#'||!!f&&featureBlocked(s,f);html+=`<span class="tile ${!seen?'fog':wall?'wall':visited.has(k)?'visited':'floor'} ${p?'player':''} ${enemy?'enemy':''}" title="${esc(label)}">${symbol}</span>`;
 }return `<div class="dungeon-map ${small?'small-map':''}" aria-label="${u.mapAlt}">${html}</div>`;}
 render(s:State){this.state=s;
 const u=strings[locale],{LEVELS,ENEMIES,STATUS_NAMES,SPELLS,heroName}=localized(locale);
 const feature=contextFeature(s);
 const p=s.player,l=LEVELS[s.zone],t=target(s),alert=alertEnemies(s).length,f=feature&&l.features.find(v=>v.id===feature.id),xpNext=XP_THRESHOLDS[p.level]??p.xp;
 const status=p.statuses.filter(v=>Object.hasOwn(STATUS_NAMES,v.id)).map(v=>`<span title="${STATUS_NAMES[v.id]}: ${u.rounds(Number(v.remaining))}" class="status ${esc(v.id)}">${STATUS_NAMES[v.id]} <b>${v.remaining}</b></span>`).join('');
 const objective=currentObjective(s);
 const prompt=f?`${u.actions[f.kind]}: ${f.name}`:'';
 const weapon=p.equipped==='crossbow'?'crossbow':p.equipped==='focus'?'focus':'sword';
 this.root.innerHTML=`
 <div class="vignette"></div><div id="hit-flash"></div>
 <div ${this.panel||s.mode!=='playing'?'inert':''} class="hud ${this.panel==='start'?'behind-menu':''}">
  <header class="topbar"><button class="profile-mini" data-command="panel:inventory" aria-label="${u.profile}"><img src="./assets/art/portrait_georges.svg" alt="${u.portrait}"></button>
  <div class="player-info"><div class="name">${heroName} <span>${u.level} ${p.level}</span></div><div class="resources"><div class="resource hp"><i style="width:${p.hp/p.maxHp*100}%"></i><span>${u.health} <b>${p.hp} / ${p.maxHp}</b></span></div><div class="resource focus"><i style="width:${p.focus/p.maxFocus*100}%"></i><span>${u.energy} <b>${p.focus} / ${p.maxFocus}</b></span></div></div></div>
  <div class="place"><span>${l.subtitle}</span><b>${l.name}</b></div><div class="gold"><span>◈</span> ${p.gold}</div>
  <nav>${btn(icon('map'),'panel:map','icon-button',`${u.map} · M`)}${btn(icon('bag'),'panel:inventory','icon-button',`${u.equipment} · Tab`)}${btn(icon('journal'),'panel:journal','icon-button',`${u.journal} · J`)}${btn(icon('menu'),'panel:pause','icon-button',`${u.pause} · Esc`)}</nav></header>
  <div class="location-tag"><span class="tiny-line"></span> ${u.asterna} <span class="tiny-line"></span></div>
  <div class="objective"><small>${u.objective}</small><span>${objective}</span></div>
  <button class="minimap" data-command="panel:map" aria-label="${u.fullMap}">${this.map(s,true)}<span>${u.directions[p.facing]} · ${p.x}, ${p.y} <i>${u.map.toUpperCase()} [M]</i></span></button>
  <div class="enemy-target">${t?`<small>${ENEMIES[t.kind].hint}</small><strong>${ENEMIES[t.kind].name}${t.kind==='boss'?` · ${u.phase} ${Number(t.phase)}`:''}</strong><div class="enemy-bar"><i style="width:${t.hp/t.maxHp*100}%"></i><span>${t.hp} / ${t.maxHp}</span></div>${t.tell?`<em>${t.kind==='boss'?`${u.rift}: ${u.rounds(Number(t.windup??1)).toUpperCase()}`:u.aim}</em>`:''}${t.statuses.filter(v=>Object.hasOwn(STATUS_NAMES,v.id)).map(v=>`<span class="status">${STATUS_NAMES[v.id]}: ${u.rounds(Number(v.remaining))}</span>`).join('')}`:''}</div>
  <div class="crosshair">${t?'◇':'·'}</div>
  <div class="weapon-art ${weapon}" id="held-weapon">${this.weaponArt(weapon)}</div>
  <div class="context">${f?`${btn(`<kbd>F</kbd> ${esc(prompt)}`,'interact','context-button')}`:t?`<span>${u.combat}</span>`:''}</div>
  <div class="message-log" aria-live="polite">${s.log.slice(-2).map((m,i)=>`<p class="${i===0?'previous':''}">${message(m)}</p>`).join('')}</div>
  <div class="statuses">${status}</div>
  <div class="turn-label"><i class="${alert?'danger':''}"></i> ${alert?u.enemy:u.turn} <b>${s.turns}</b>${p.statuses.some(v=>v.id==='haste')?`<span>${u.haste} ${s.hasteQueue===1?'2':'1'} / 2</span>`:''}</div>
  <footer class="belt"><div class="compass">${icon('compass')}<span>${u.sparky}</span></div><div class="quickbar">
  ${btn(`<kbd>1</kbd>${icon('sword')}<small>${u.sword}</small>`,`equip:${p.inventory.heavy?'heavy':p.inventory.iron?'iron':'sword'}`,`slot ${weapon==='sword'?'selected':''}`)}
  ${btn(`<kbd>2</kbd>${icon('crossbow')}<small>${u.bolts(p.inventory.bolts??0)}</small>`,'equip:crossbow',`slot ${weapon==='crossbow'?'selected':''} ${!p.inventory.crossbow?'unavailable':''}`)}
  ${Object.entries(SPELLS).map(([id,v],i)=>btn(`<kbd>${i===0?'3':i===1?'4':'5'}</kbd>${icon(v.icon)}<small>${v.shortName} <b>${v.cost}</b></small>`,`cast:${id}`,`slot spell ${id} ${p.focus<v.cost?'unavailable':''}`,`${v.name} · ${v.cost} ${u.cost}. ${v.description}`)).join('')}
  ${btn(`<kbd>H</kbd>${icon('potion')}<small>${u.tonic} ×${p.inventory.heal??0}</small>`,'use:heal','slot potion')}
  </div><div class="desktop-actions">${btn(`<kbd>R</kbd> ${u.wait}`,'wait','wait-button')}${btn(`<kbd>SPACE</kbd> ${u.attack}`,'attack','attack-button')}</div></footer>
  <div class="touch-controls"><div class="dpad">${btn('↶','turn:-1','rotate',u.left)}${btn('↑','move:0','',u.forward)}${btn('↷','turn:1','rotate',u.right)}${btn('←','move:3','',u.strafeLeft)}${btn('↓','move:2','',u.back)}${btn('→','move:1','',u.strafeRight)}</div><div class="touch-actions">${btn(u.wait,'wait','touch-wait')}${btn(u.interact,'interact','touch-interact')}${btn(icon('sword')+` ${u.attack.toUpperCase()}`,'attack','touch-attack')}</div></div>
 </div>
 ${this.panel?this.overlay(s,xpNext):''}
 ${this.panel==='newConfirm'?'':s.mode==='defeat'?this.endScreen(s,false):s.mode==='victory'?this.endScreen(s,true):''}
 <div class="rotate-screen">${icon('compass')}<h2>${u.rotate}</h2><p>${u.landscape}</p><span>${u.device}</span></div>`;
 }
 private weaponArt(weapon:string){if(weapon==='crossbow')return `<svg viewBox="0 0 320 340"><path d="m154 315-28-191 27-36 37 31-3 196" fill="#73523c" stroke="#18232a" stroke-width="7"/><path d="M24 175q115-125 274-10l-26 22q-113-77-226 8z" fill="#6d7a78" stroke="#26363c" stroke-width="5"/><path d="m25 174 139 70 132-79" fill="none" stroke="#c4b68b" stroke-width="3"/><path d="m155 274 5-180 5-35 5 35-2 180" fill="#d3d6c7"/><path d="m136 299 27-21 28 20 29 42h-85z" fill="#675542"/></svg>`;if(weapon==='focus')return `<svg viewBox="0 0 320 340"><path d="m162 340 6-180 25-21 26 21 7 180" fill="#4b4540" stroke="#15252b" stroke-width="6"/><path d="m183 174-40-56 11-64 39-39 42 43 10 58-36 60z" fill="#9a865a" stroke="#26373d" stroke-width="7"/><path d="m192 139-27-40 8-37 21-24 23 26 7 35z" fill="#78c8d1" stroke="#c4efdf" stroke-width="4"/><path d="m150 271 34-22 24 14 24 77H132z" fill="#75634c"/></svg>`;return `<svg viewBox="0 0 320 430"><defs><linearGradient id="blade"><stop stop-color="#748c92"/><stop offset=".47" stop-color="#d6dbca"/><stop offset=".5" stop-color="#748a8e"/><stop offset="1" stop-color="#344e5c"/></linearGradient></defs><path d="m176 305-7-212 34-79 29 80-12 212" fill="url(#blade)" stroke="#263c45" stroke-width="4"/><path d="m203 38-2 256" stroke="#e9ead1" opacity=".55"/><path d="m147 296 39 9 53-14 19 14-23 13-53 3-42-11z" fill="#b49b61" stroke="#313d3d" stroke-width="5"/><path d="m184 321 36-1-3 72-31 2z" fill="#5a4132" stroke="#9a8556" stroke-width="3"/><path d="m186 335 31 9m-32 5 31 9m-31 5 30 9m-30 5 30 9" stroke="#a08a61" stroke-width="3"/><path d="m172 355 17-16 23 6 33 60 4 25H126l11-56 17-22z" fill="#78614c" stroke="#26353a" stroke-width="5"/><path d="m132 399 109-8 13 39H124z" fill="#283a40" stroke="#7e836e" stroke-width="4"/></svg>`;}
 private overlay(s:State,xpNext:number){
 const u=strings[locale],{LEVELS,ITEMS,SPELLS,DIALOGS,heroName}=localized(locale);
 const p=s.player;let content='',title='',sub='';const close=btn('×','panel:','close-button',u.return);
 if(this.panel==='start')return `<section class="main-menu"><small class="version">${esc(gameVersion)}</small><div class="menu-brand"><div class="eyebrow"><span></span> ${u.dungeons} <span></span></div><div class="title-rune">ᛟ</div><h1>${u.runes}<span class="amp"> &amp; </span>${u.ruins}</h1><div class="title-sub">${heroName.toUpperCase()}</div><p>${u.tagline}</p><div class="menu-buttons">${this.saveMessage==='loadFailed'?`<p role="alert">${u.loadFailed}</p>`:''}${this.hasSave?btn(`${u.resume} <span>→</span>`,'continue','primary'):''}${btn(`${this.hasSave?u.newGame:u.enter} <span>→</span>`,'start',this.hasSave?'secondary':'primary')}${btn(this.difficulty==='normal'?u.normal:u.story,'difficulty','difficulty-button')}${btn(u.help,'panel:help','text-button')}</div><div class="menu-foot">${u.three} <i>◇</i> ${u.one} <i>◇</i> ${u.time}</div></div><div class="menu-right"><span class="ornament">ᛟ</span><span>${u.remember}</span><small>${u.genre}</small></div></section>`;
 if(this.panel==='intro'){title=u.intro;sub=u.gates;content=`<div class="intro-layout"><img class="portrait" src="./assets/art/portrait_georges.svg" alt="${u.portrait}"><div>${DIALOGS.intro.map(t=>`<p class="dialogue-line">${esc(t)}</p>`).join('')}<div class="callout">${u.tutorial}</div>${btn(u.begin,'begin','primary')}</div></div>`;}
 if(this.panel==='pause'){title=u.pause;sub=u.paused;content=`<div class="pause-grid">${btn(u.resume,'panel:','primary')}${btn(u.save,'save','secondary')}${btn(u.load,'load','secondary')}${btn(u.controls,'panel:help','secondary')}${btn(this.settings.sound?u.soundOn:u.soundOff,'setting:sound','secondary')}${btn(this.settings.low?u.low:u.standard,'setting:low','secondary')}${btn(this.settings.fast?u.fast:u.smooth,'setting:fast','secondary')}${btn(u.restart,'panel:newConfirm','text-button')}</div><p class="save-note" role="status">${esc(this.saveMessage?u[this.saveMessage]:u.autosave)}</p><div class="build-info">${btn(u.copy,'copy-build','mini-button')}<code>${esc(buildInfo())}</code></div>`;}
 if(this.panel==='newConfirm'){title=u.confirm;sub=u.old;content=`<p>${u.replace}</p>${this.saveMessage?`<p role="status">${u[this.saveMessage]}</p>`:''}<div class="pause-grid">${this.sessionActive?btn(u.saveCurrent,'save','secondary'):''}${btn(u.newGame,'new','primary')}${btn(u.return,'panel:pause','secondary')}</div>`;}
 if(this.panel==='help'){title=u.noRush;sub=u.controls.toUpperCase();content=`<div class="help-grid"><p><kbd>W S</kbd> / <kbd>↑ ↓</kbd> ${u.walk}<br><kbd>A D</kbd> ${u.step}<br><kbd>Q E</kbd> ${u.turn90}<br><kbd>SPACE</kbd> ${u.attack} · <kbd>F</kbd> ${u.interact}<br><kbd>R</kbd> ${u.skip}</p><p><kbd>1</kbd> ${u.sword} · <kbd>2</kbd> ${u.crossbow}<br><kbd>3 4 5</kbd> ${Object.values(SPELLS).map(v=>v.name).join(' / ')}<br><kbd>H</kbd> ${ITEMS.heal.name}<br><kbd>Tab</kbd> ${u.equipment} · <kbd>M</kbd> ${u.map}<br><kbd>J</kbd> ${u.journal} · <kbd>Esc</kbd> ${u.pause}<br><kbd>L</kbd> ${u.language}</p></div><div class="callout">${u.rules}<br><br>${u.roundsHelp}<br><br>${u.touch}</div>${btn(u.ok,'panel:','primary')}`;}
 if(this.panel==='inventory'){title=u.equipment;sub=heroName.toUpperCase();content=`<div class="inventory-layout"><aside><img class="portrait" src="./assets/art/portrait_georges.svg" alt="${heroName}"><h3>${heroName}</h3><p>${u.elf} ${p.level}<br>${u.armor}: ${p.armor} · ${u.xp}: ${p.xp}${p.level<4?` / ${xpNext}`:` · ${u.max}`}<br>${u.money}: ${p.gold}</p><small>${u.bonus}</small></aside><div class="item-grid">${Object.entries(p.inventory).filter(([,n])=>n>0).map(([id,n])=>{const v=ITEMS[id];if(!Object.hasOwn(ITEMS,id)||!v)return '';return `<article class="item-card ${p.equipped===id?'equipped':''}">${icon(v.icon)}<div><h4>${v.name} <span>×${n}</span></h4><p>${v.description}</p>${v.type==='weapon'?btn(p.equipped===id?u.equipped:u.equip,`equip:${id}`,'mini-button'):v.type==='consumable'&&id!=='bolts'?btn(u.use,`use:${id}`,'mini-button'):''}</div></article>`;}).join('')}</div></div>`;}
 if(this.panel==='map'){title=LEVELS[s.zone].name;sub=u.halls;content=`<div class="map-layout">${this.map(s)}<aside><h3>${u.legend}</h3><p>${u.symbols}</p><p>${u.secrets}: ${s.secrets.length} / 3<br>${u.explored(zoneState(s).visited.length)}<br>${u.position}: ${p.x}, ${p.y}</p><small>${u.mapHelp}</small></aside></div>`;}
 if(this.panel==='journal'){title=u.quests;sub=u.diary;content=`<div class="journal"><article><small>${u.main}</small><h3>${u.stop}</h3><p>${currentObjective(s)}</p><p>${u.progress}: ${s.flags.bossDefeated?u.sealFixed:s.flags.sealSolved?u.hallOpen:s.flags.bridgeSolved?u.archiveOpen:s.flags.catPuzzle?u.catDone:u.cat}</p></article><article><small>${u.optional}</small><h3>${u.forgotten} ${s.flags.antarionQuestCompleted?'✓':''}</h3><p>${s.flags.antarionQuestCompleted?u.reward:s.flags.forgottenRuneFound?u.handIn:s.flags.antarionMet?u.book:u.meet}</p></article><article><small>${u.notes} · ${s.notes.length}</small>${LEVELS.flatMap(l=>l.features).filter(f=>s.notes.includes(f.id)).map(f=>`<details><summary>${esc(f.name)}</summary><p>${esc(f.text??'')}</p></details>`).join('')||`<p>${u.dust}</p>`}</article></div>`;}
 if(this.panel==='shop'){title=u.bessa;sub=`${u.workshop} · ${u.coins(p.gold)}${s.flags.discount?` · ${u.discount}`:''}`;content=`${DIALOGS.bessa.map(line=>`<p class="dialogue-line">${esc(line)}</p>`).join('')}<div class="shop-grid">${SHOP.map(id=>{const v=ITEMS[id],cost=Math.ceil(v.price*(s.flags.discount?0.9:1)),owned=(v.type==='weapon'||v.type==='upgrade')&&p.inventory[id];return `<article class="shop-card">${icon(v.icon)}<h4>${v.name}</h4><p>${v.description}</p>${btn(owned?u.bought:`${cost} ◈ · ${u.buy}`,`buy:${id}`,`mini-button ${owned||p.gold<cost?'unavailable':''}`)}</article>`;}).join('')}</div>${!s.flags.negotiated?`<details class="bargain"><summary>${u.bargain}</summary>${btn(u.threat,'negotiate:0','text-button')}${btn(u.fair,'negotiate:1','text-button')}${btn(u.free,'negotiate:2','text-button')}</details>`:`<p>${s.flags.discount?u.respect:u.done}</p>`}`;}
 if(this.panel==='antarion'){title=u.antarion;sub=u.keeper;content=`<div class="keeper-sigil">${icon('rune')}</div>${(s.flags.antarionQuestCompleted?DIALOGS.handin:DIALOGS.antarion).map(t=>`<p class="dialogue-line">${esc(t)}</p>`).join('')}<div class="callout">${s.flags.antarionQuestCompleted?u.passage:u.hint}</div>${btn(u.leave,'panel:','primary')}`;}
 if(this.panel==='note'){title=u.note;sub=u.light;content=`<p class="note-text">${message(this.note)}</p>${btn(u.memorize,'panel:','primary')}`;}
 if(this.panel==='runes'||this.panel==='seal'){title=this.panel==='seal'?u.seal:u.signs;sub=u.look;content=`<p>${u.lit}: ${zoneState(s).runeInput.length} / 3. ${u.mistake}</p><div class="rune-choices">${['sun','tree','moon'].map((v,i)=>btn(`${icon(v)}<span>${[u.sun,u.tree,u.moon][i]}</span>`,`interact:${i}`,'rune-button')).join('')}</div><p class="panel-feedback">${message(s.log.at(-1)??'')}</p>${btn(u.around,'panel:','secondary')}`;}
 if(this.panel==='bridge'){title=u.bridge;sub=u.mechanism;content=`<p>${u.required}: <b>II</b>. ${u.current}: <b>${['0','I','II'][zoneState(s).bridge]}</b>.</p><div class="bridge-diagram"><div class="bridge-rail" style="transform:rotate(${zoneState(s).bridge*90}deg)"></div><span>${u.north}</span></div>${btn(u.crank,'interact:rotate','primary')}<p class="panel-feedback">${message(s.log.at(-1)??'')}</p>`;}
 return `<section class="overlay"><div class="panel panel-${this.panel}">${this.panel==='intro'?'':close}<div class="eyebrow">${esc(sub)}</div><h2>${esc(title)}</h2>${content}</div></section>`;
 }
 private endScreen(s:State,victory:boolean){const u=strings[locale],{DIALOGS}=localized(locale);return `<section class="overlay ending"><div class="panel end-panel"><div class="end-rune">${victory?'ᛟ':'◇'}</div><div class="eyebrow">${victory?u.victory:u.defeat}</div><h2>${victory?u.nameRemains:u.interrupted}</h2>${victory?DIALOGS.ending.map(t=>`<p class="dialogue-line">${esc(t)}</p>`).join(''):`<p>${u.retryHint}</p>`}${this.saveMessage==='loadFailed'?`<p role="alert">${u.loadFailed}</p>`:''}<div class="end-stats"><div><b>${s.turns}</b><span>${u.turns}</span></div><div><b>${s.kills}</b><span>${u.kills}</span></div><div><b>${s.secrets.length}/3</b><span>${u.secrets.toUpperCase()}</span></div><div><b>${s.flags.antarionQuestCompleted?'1/1':'0/1'}</b><span>${u.questCount}</span></div></div>${victory?btn(u.newGame,'panel:newConfirm','primary'):btn(u.retry,'retry','primary')}${!victory?btn(u.restart,'panel:newConfirm','text-button'):''}</div></section>`;}
}
