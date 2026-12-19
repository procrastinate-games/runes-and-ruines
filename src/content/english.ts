import type { DIALOGS } from './dialogs.ru';
import type { EnemyKind, Status } from '../game/types';

export const dialogs: typeof DIALOGS = {
 intro: [
  'Sparky: What’s your name? Even the walls forget things down here.',
  'Georges: Georges Feanor Tikho. Get it right the first time.',
  'Sparky: Three names? I’ve only got room for two.',
  'Georges: Then remember the way out. I’ll handle the rest.',
 ],
 antarion: [
  'Antarion Muzrael: Georges Feanor Tikho. I didn’t expect you quite so soon.',
  'Georges: Have we met?',
  'Antarion: I know your story. When the seal weakened, the monsters escaped from the locked halls. Restore the seal. Sun, Tree, Moon. In that order.',
  'Antarion: And if you fancy a bit of treasure, bring me the rune from the blue book in the next hall. Leave the red one alone.',
 ],
 handin: [
  'Antarion Muzrael: There it is. Now I can read the inscription and open the secret passage for you.',
  'Georges: Couldn’t you have fetched it yourself?',
  'Antarion: I’m the Keeper of the Library. If I leave, who’s going to tell visitors to leave the red book alone?',
 ],
 bessa: [
  'Bessa Three-Keys: Still breathing? Then you can still pay.',
  'Georges: Any discount for surviving the trip?',
  'Bessa: Surviving was your discount. Potions, bolts, steel. Take your pick.',
 ],
 boss: [
  'The Nameless Regent: All names shall fade. The seal shall fall.',
  'Georges: Georges Feanor Tikho. Try erasing that in one go.',
 ],
 ending: [
  'The seal is whole again. One by one, the lost names reappear in the stone.',
  'Sparky: You’ll be in the chronicles now. Assuming Antarion gets your names right.',
  'Georges: Tell him to keep it short. “Got out alive.”',
 ],
};

export const items = {
 sword: ['Traveler’s Sword', 'Deals 11 damage to an adjacent enemy. Each hit restores 3 Energy.'],
 iron: ['Guard’s Blade', 'An improved melee sword. Deals 17 damage and restores 3 Energy on hit.'],
 heavy: ['Unmarked Sword', 'A heavy blade from a hidden cache. Deals 23 damage and ignores 3 points of armor.'],
 crossbow: ['Short Crossbow', 'Deals 12 damage up to 5 tiles away. Each shot needs a bolt and a clear line of sight.'],
 focus: ['Rune Crystal', 'Lets you cast Spark, Fire Seal and Shockwave. You regain 2 Energy per round.'],
 bolts: ['Crossbow Bolts', 'One bolt per shot. Sold in bundles of 12.'],
 heal: ['Healing Draught', 'Restores 35 health. Press H to drink one without opening your bag.'],
 full: ['Strong Healing Draught', 'Fully restores your health.'],
 strength: ['Potion of Strength', 'Adds 5 damage for 8 rounds. Another dose refreshes the duration. The bonus stays at 5.'],
 focusTonic: ['Energy Potion', 'Restores 20 Energy for spellcasting.'],
 haste: ['Potion of Haste', 'Take two actions before enemies respond for 5 rounds. Watch the turn indicator for your next action.'],
 cleanse: ['Cleansing Salve', 'Removes Burning and Exhaustion.'],
 armor: ['Plate Vest', 'Permanently raises your armor from 2 to 5.'],
 copper: ['Copper Key', 'Opens the copper gate in the catacombs. You keep the key.'],
 mineKey: ['Miner’s Key', 'Opens both the door and the gate at the mine station. You keep the key.'],
 rune: ['Forgotten Rune', 'A rune from the blue book. Take it to Antarion so he can read the inscription.'],
 ring: ['Ring of Memory', 'A reward from the Keeper’s cache. Raises maximum Energy by 10.'],
};

export const spells = {
 spark: ['Spark', 'Spark', 'A bolt of lightning. Deals 14 damage up to 4 tiles away. Especially effective against Bone Sentries and Rune Archers.'],
 fire: ['Fire Seal', 'Seal', 'Deals 9 damage up to 4 tiles away. Sets the target and adjacent enemies on fire for 4 more damage per round for 3 rounds.'],
 echo: ['Shockwave', 'Wave', 'Deals 7 damage up to 2 tiles away. Pushes an enemy back one tile and stuns it for 1 round. It takes a few rounds before the same enemy can be stunned again.'],
};

export const enemies: Record<EnemyKind, [string, string]> = {
 mold: ['Mold Crawler', 'Weak to fire · melee attacks'],
 goblin: ['Goblin Seeker', 'Chases you around obstacles · melee attacks'],
 guard: ['Bone Sentry', '7 armor · weak to lightning · acts every other round'],
 archer: ['Rune Archer', 'Range of 5 tiles · takes aim before firing'],
 scribe: ['Shadow Scribe', 'Drains Energy · keeps its distance · weak to fire'],
 boss: ['Nameless Regent', 'Two phases · leave the red zone before he strikes'],
};
export const statuses: Record<Status['id'], string> = {
 strength: 'Strength', haste: 'Haste', burn: 'Burning', weaken: 'Exhaustion', stun: 'Stunned',
};

export const levels = [
 {name:'Border Catacombs', subtitle:'I · UNDER STONE AND ASH', objective:'Find the Copper Key and open the way to the mines.'},
 {name:'Ringing Mines', subtitle:'II · IRON REMEMBERS', objective:'Find the key to the station and rotate the bridge into place.'},
 {name:'Archive of Forgotten Truths', subtitle:'III · THE LAST NAME', objective:'Speak to Antarion. Restore the seal and stop the Regent.'},
];

export const features: Record<string, {name:string; text?:string}> = {
 introNote: {name:'Entrance Inscription', text:'WASD to move, Q/E to turn, F to interact. Each step costs a turn. Turning only costs a turn when enemies are alert. Sparky says, “Take your time. They’ll wait. It’s not as if they have plans.”'},
 supplies: {name:'Supply Chest'},
 firstSpring: {name:'Quiet Spring', text:'The water restores health and Energy. You can only drink from this spring once.'},
 copper: {name:'Copper Key'},
 catDoor: {name:'Copper Gate'},
 runeHint: {name:'Note on the Three Signs', text:'“First the SUN rises. Then the TREE reaches for the light. Last comes the MOON.” Press the signs on the gate in that order. On the back, someone has scrawled, “The Keeper of Forgotten Truths lives in the Archive.”'},
 runeLock: {name:'Three Rune Seals'},
 runeGate: {name:'Rune Gate'},
 catSecret: {name:'Wall with a Glowing Seam'},
 catTreasure: {name:'Chest of the Forgotten Watch'},
 toMines: {name:'Descent to the Ringing Mines'},
 backCat: {name:'Stairs to the Catacombs'},
 bessa: {name:'Bessa Three-Keys'},
 tradeNote: {name:'Quartermaster’s Note', text:'Bessa looks after the miners. Show her you value their work. If you want to haggle, try “Skilled hands deserve a fair price.” Threats won’t get you anywhere.'},
 mineKey: {name:'Miner’s Key'},
 mineSecret: {name:'Crack in the Rock'},
 mineDoor: {name:'Station Door'},
 stationGate: {name:'Station Gate'},
 bridgeHint: {name:'Bridge Plans', text:'The plans mark the northern route with II. Rotate the bridge to position II. The mechanism also unlocks the side door to the station.'},
 bridgeSwitch: {name:'Swing Bridge Controls'},
 bridge: {name:'Swing Bridge'},
 mineCache: {name:'Miners’ Supplies'},
 mineSpring: {name:'Underground Spring'},
 shortcut: {name:'Station Side Door'},
 mineLoot: {name:'Station Crate'},
 toArchive: {name:'Stairs to the Archive'},
 backMines: {name:'Back to the Mines'},
 antarion_muzrael: {name:'Antarion Muzrael'},
 archiveSpring: {name:'Bowl of Memory'},
 riddle: {name:'Keeper’s Riddle', text:'“Shut, I hold my tongue. Open me and I’ll tell you a tale.” A note below reads, “Find the blue book in the next hall. The Forgotten Rune is hidden inside. Leave the red book alone.”'},
 forgottenRune: {name:'Blue Book'},
 archiveSecret: {name:'Secret Library Passage'},
 memoryChest: {name:'Keeper’s Chest'},
 sealHint: {name:'Lectern Inscription', text:'“The Sun gives light. The Tree holds up the vault. The Moon keeps the silence.” Press the signs on the seal in this order. SUN → TREE → MOON.'},
 mainSeal: {name:'Seal of Asterna'},
 sealGate: {name:'Gate to the Hall of Seals'},
 eastSealGate: {name:'Eastern Seal'},
 archiveChest: {name:'Archivist’s Chest'},
 pillarLeft: {name:'Left Seal Pillar'},
 pillarRight: {name:'Right Seal Pillar'},
};
