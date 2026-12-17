export type GameScreen =
  | 'TITLE_MENU'
  | 'HERO_SELECT'
  | 'CUSTOMIZE'
  | 'PLAYING'
  | 'LEVEL_CLEAR'
  | 'VICTORY'
  | 'GAME_OVER';

export type HeroId = 'himen' | 'rysiek' | 'zbyszek' | 'klara';
export type PitchLevel = 'low' | 'mid' | 'high';
export type RhythmGrade = 'PERFECT' | 'GOOD' | 'MISS';

export type HatId = 'none' | 'viking' | 'crown' | 'cap' | 'afro' | 'tophat' | 'hardhat';
export type OutfitId = 'classic' | 'gold' | 'punk' | 'royal' | 'forest' | 'crimson';
export type BrassFinishId = 'white' | 'brass' | 'silver' | 'gold24k' | 'chrome' | 'glam';

export interface HeroAppearance {
  hat: HatId;
  outfit: OutfitId;
  brassFinish: BrassFinishId;
}

export interface AudioUpgrades {
  tubeAmp: number;       // 0..5: +damage primary wave
  subwoofer: number;     // 0..5: +super / Bass Drop damage & radius
  goldMute: number;      // 0..5: +energy gain on rhythm hits
  pitchMaster: number;   // 0..5: wider PERFECT rhythm window & pitch bonus
  reinforcedCone: number;// 0..5: +max HP
}

export interface PlayerSaveData {
  decibels: number;
  highScore: number;
  unlockedLevels: number; // 1..3
  upgrades: AudioUpgrades;
  p1Appearance: HeroAppearance;
  p2Appearance: HeroAppearance;
  selectedP1Hero: HeroId;
  selectedP2Hero: HeroId;
  coopEnabled: boolean;
}

export interface HeroDefinition {
  id: HeroId;
  name: string;
  instrument: string;
  role: string;
  tagline: string;
  primaryName: string;
  primaryDesc: string;
  superName: string;
  superDesc: string;
  baseHp: number;
  moveSpeed: number;
  jumpForce: number;
  doubleJump: boolean;
  glide: boolean;
  fireCooldown: number;
  baseDamage: number;
  projectileSpeed: number;
  projectileStyle: 'bass_cone' | 'trumpet_burst' | 'trombone_slide' | 'piccolo_spiral';
  defaultPitch: PitchLevel;
  accentColor: string;
  battleCries: string[];
  superCry: string;
}

export type BossId =
  | 'wojki'
  | 'kapelmajster_jan'
  | 'pani_dyrektor'
  | 'himen_disco'
  | 'himen_kucharz'
  | 'himen_szlafrok';

export interface BossDefinition {
  id: BossId;
  name: string;
  title: string;
  instrument: string;
  isHimenBoss: boolean;
  maxHp: number;
  weakPitch: PitchLevel;
  introCry: string;
  phase2Cry: string;
  defeatCry: string;
  attackCries: string[];
  accentColor: string;
}

export type EnemyKind = 'clarinet_runner' | 'flute_jumper' | 'tuba_tank' | 'oboe_sniper' | 'trumpet_balloon';

export type PlatformKind = 'solid' | 'moving' | 'bounce' | 'beat_even' | 'beat_odd' | 'crumble';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  theme?: 'parade' | 'factory' | 'symphony';
}

export interface HazardDef {
  id: string;
  x: number;
  y: number;
  length: number;
  speed: number;
  phase: number;
}

export interface EnemySpawn {
  x: number;
  y: number;
  kind: EnemyKind;
}

export interface PickupSpawn {
  x: number;
  y: number;
  kind: 'decibel' | 'health' | 'energy' | 'patolog';
}

export interface LevelDef {
  index: number; // 0, 1, 2
  name: string;
  subtitle: string;
  bpm: number;
  theme: 'parade' | 'factory' | 'symphony';
  width: number;
  arenaStartX: number;
  bossSpawnX: number;
  bossSpawnY: number;
  himenRouteBoss: BossId;
  rivalRouteBoss: BossId;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  accentColor: string;
  platforms: PlatformDef[];
  hazards: HazardDef[];
  enemies: EnemySpawn[];
  pickups: PickupSpawn[];
}

export interface PlayerHudSnapshot {
  slot: 1 | 2;
  heroId: HeroId;
  heroName: string;
  instrument: string;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  pitch: PitchLevel;
  combo: number;
  alive: boolean;
  respawnTimer: number;
  lastGrade: RhythmGrade | null;
  lastHarmony: boolean;
  patologTimer: number;
}

export interface BossHudSnapshot {
  active: boolean;
  id: BossId;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  weakPitch: PitchLevel;
  phase: 1 | 2;
}

export interface HudSnapshot {
  levelIndex: number;
  levelName: string;
  score: number;
  decibelsEarned: number;
  bpm: number;
  beatPhase: number; // 0..1
  beatIndex: number;
  targetPitch: PitchLevel;
  players: PlayerHudSnapshot[];
  boss: BossHudSnapshot | null;
  paused: boolean;
  bossWarning: boolean;
  progress: number; // 0..1
}

export interface RunSummary {
  levelIndex: number;
  levelName: string;
  bossName: string;
  bossDefeatQuote: string;
  score: number;
  decibelsEarned: number;
  perfectHits: number;
  harmonyHits: number;
  maxCombo: number;
  victory: boolean;
  isFinalLevel: boolean;
}

export const PITCH_LABELS: Record<PitchLevel, { short: string; full: string; color: string; freq: number }> = {
  low: { short: 'NISKI', full: 'Niski Bas', color: '#f59e0b', freq: 110 },
  mid: { short: 'ŚREDNI', full: 'Średni Ton', color: '#38bdf8', freq: 220 },
  high: { short: 'WYSOKI', full: 'Wysoki Pisk', color: '#f472b6', freq: 440 },
};

export const HEROES: Record<HeroId, HeroDefinition> = {
  himen: {
    id: 'himen',
    name: 'HIMEN',
    instrument: 'Suzafon Bojowy',
    role: 'Ciężki Basowy Osiłek',
    tagline: 'Na potęgę suzafonu! Rozwala ściany dźwiękiem i drży od niego cała filharmonia.',
    primaryName: 'Fala Hałasu',
    primaryDesc: 'Potężny stożek fal dźwiękowych odrzucający całe szeregi wrogów.',
    superName: 'FARFOLENIE',
    superDesc: 'Niszczy wszystko falą niskich, rozstrojonych nut z suzafonu (zużywa 100% energii).',
    baseHp: 130,
    moveSpeed: 235,
    jumpForce: 530,
    doubleJump: false,
    glide: false,
    fireCooldown: 0.34,
    baseDamage: 24,
    projectileSpeed: 420,
    projectileStyle: 'bass_cone',
    defaultPitch: 'low',
    accentColor: '#f59e0b',
    battleCries: ['NA POTĘGĘ SUZAFONU!', 'BAAAAAS!', 'CISZA NA SALI!', 'POCZUJ WIBRACJE!'],
    superCry: 'FARFOLENIEEE!!',
  },
  rysiek: {
    id: 'rysiek',
    name: 'TRĄBCIAK RYSIEK',
    instrument: 'Trąbka Bojowa',
    role: 'Szybki Kaskader Fanfar',
    tagline: 'Błyskawiczny trębacz z podwójnym skokiem odrzutowym i szybkostrzelną serią nut.',
    primaryName: 'Seria Staccato',
    primaryDesc: 'Szybkie, celne pociski muzyczne z krótkim czasem przeładowania.',
    superName: 'FANFARA ODRZUTOWA',
    superDesc: 'Szarża przez ekran z deszczem złotych nut (zużywa 100% energii).',
    baseHp: 105,
    moveSpeed: 285,
    jumpForce: 540,
    doubleJump: true,
    glide: false,
    fireCooldown: 0.2,
    baseDamage: 15,
    projectileSpeed: 580,
    projectileStyle: 'trumpet_burst',
    defaultPitch: 'mid',
    accentColor: '#38bdf8',
    battleCries: ['TRUTU-TUTU!', 'POBUDKA!', 'JAZDA NA MAKS!', 'FANFARA!'],
    superCry: 'ZŁOTA FANFARA!!',
  },
  zbyszek: {
    id: 'zbyszek',
    name: 'PUZONISTA ZBYSZEK',
    instrument: 'Puzon Suwakowy',
    role: 'Mistrz Zasięgu i Odrzutu',
    tagline: 'Wysuwa suwak na dwa metry i zmiata muzyków jak miotłą. Skacze na odrzucie puzonu.',
    primaryName: 'Glissando-Bicz',
    primaryDesc: 'Przebijająca, długa fala suwakowa przeszywająca kilku wrogów naraz.',
    superName: 'MEGA-GLISSANDO',
    superDesc: 'Ogromny akustyczny promień przez całą szerokość ekranu (zużywa 100% energii).',
    baseHp: 115,
    moveSpeed: 255,
    jumpForce: 590,
    doubleJump: false,
    glide: false,
    fireCooldown: 0.3,
    baseDamage: 21,
    projectileSpeed: 500,
    projectileStyle: 'trombone_slide',
    defaultPitch: 'low',
    accentColor: '#fb7185',
    battleCries: ['BŁAAA-ŁAAAA!', 'UWAGA SUWAK!', 'JAZDA PO SKALI!', 'ŚLIZG BASU!'],
    superCry: 'MEGA GLISSANDOOO!!',
  },
  klara: {
    id: 'klara',
    name: 'FLECIARA KLARA',
    instrument: 'Flet Piccolo',
    role: 'Powietrzna Wirtuozka',
    tagline: 'Potrafi szybować w powietrzu i tłucze szybki sopranowym piskiem prosto w cel.',
    primaryName: 'Kłujące Ultradźwięki',
    primaryDesc: 'Lekko naprowadzane, wirujące wysokie tony łamiące szyki wroga.',
    superName: 'SZKŁOTŁUK SOPRANOWY',
    superDesc: 'Cyklon ultradźwiękowy rozsadzający wszystkich wokół (zużywa 100% energii).',
    baseHp: 95,
    moveSpeed: 300,
    jumpForce: 535,
    doubleJump: true,
    glide: true,
    fireCooldown: 0.22,
    baseDamage: 16,
    projectileSpeed: 540,
    projectileStyle: 'piccolo_spiral',
    defaultPitch: 'high',
    accentColor: '#e879f9',
    battleCries: ['PIIIIISK!', 'SZYBY LECĄ!', 'SOPRAN MOCY!', 'WYSOKIE C!'],
    superCry: 'SZKŁOTŁUK 9000 Hz!!',
  },
};

export const BOSSES: Record<BossId, BossDefinition> = {
  wojki: {
    id: 'wojki',
    name: 'WÓJKI',
    title: 'Trio Barytonhorn, Tenorhorn i Saksofon Tenorowy',
    instrument: 'Barytonhorn · Tenorhorn · Saksofon Tenorowy',
    isHimenBoss: false,
    maxHp: 500,
    weakPitch: 'low',
    introCry: 'Ej młody! My tu gramy na weselu! Polej no wody i jazda!',
    phase2Cry: 'CHŁOPAKI, PO PIĘĆDZIESIĄTCE! ZARAZ BĘDZIE OGIEŃ!',
    defeatCry: 'Ajajaj! Za mocny ten suzafon, aż nam woda wyparowała!',
    attackCries: ['NUTY OD WÓJKÓW!', 'PIĘĆDZIESIĄTKA!! ZDROWIE!', 'POLEWAJ I ZIEJ OGNIEM!'],
    accentColor: '#f97316',
  },
  kapelmajster_jan: {
    id: 'kapelmajster_jan',
    name: 'KAPELMAJSTER JAN',
    title: 'Otyły Kapelmistrz z Buławą',
    instrument: 'Buława i Chorał Sakralny',
    isHimenBoss: false,
    maxHp: 640,
    weakPitch: 'high',
    introCry: 'BACZNOŚĆ! Na moją buławę zagrasz teraz pieśń sakralną!',
    phase2Cry: 'OJ, COŚ MI W BRZUCHU BULGOCZE... CZAS NA NAWODNIENIE!!',
    defeatCry: 'Moja buława... muszę usiąść w zakrystii i popić miętę...',
    attackCries: ['ALLELUJA W RYTMIE!', 'NAWODNIENIE!! UUUUŁA!', 'CHÓR SAKRALNY!'],
    accentColor: '#eab308',
  },
  pani_dyrektor: {
    id: 'pani_dyrektor',
    name: 'PANI DYREKTOR',
    title: 'Królowa Wokalu i Budżetu',
    instrument: 'Śpiew Operowy i Czerwony Marker',
    isHimenBoss: false,
    maxHp: 800,
    weakPitch: 'mid',
    introCry: 'LAAA-LAAA! Kto pozwolił na taki hałas bez wniosku budżetowego?!',
    phase2Cry: 'KONIEC FINANSOWANIA! ZARAZ ZROBIĘ CI CIĘCIE BUDŻETOWE!',
    defeatCry: 'No dobrze... przyznaję wam dotację na nowy ustnik... LAAA!',
    attackCries: ['LAAA-LAAA-LAAA!!', 'CIĘCIE BUDŻETOWE!!', 'ODMAWIAM REFUNDACJI!'],
    accentColor: '#ec4899',
  },
  himen_disco: {
    id: 'himen_disco',
    name: 'HIMEN-DYSKOTEKOWY',
    title: 'Król Parkietu i Suzafonu',
    instrument: 'Suzafon Kula-Disco',
    isHimenBoss: true,
    maxHp: 470,
    weakPitch: 'high',
    introCry: 'YO! Chcesz zająć moje miejsce?! Najpierw przetańcz mój DISCO-BAS!',
    phase2Cry: 'WŁĄCZAM STROBOSKOP! MOONWALK NA SUZAFONIE!',
    defeatCry: 'O nie, moje afro się rozczesało! Widzimy się w fabryce!',
    attackCries: ['DISCO BAAAS!', 'KULA MOCY!', 'BUJAJ SIĘ DO RYTMU!'],
    accentColor: '#ec4899',
  },
  himen_kucharz: {
    id: 'himen_kucharz',
    name: 'HIMEN-KUCHARZ',
    title: 'Szef Kuchni Ciężkiego Brzmienia',
    instrument: 'Suzafon-Garnek Zupny',
    isHimenBoss: true,
    maxHp: 640,
    weakPitch: 'mid',
    introCry: 'BON APPÉTIT! Dziś w menu: zupa z dęciaków i klopsiki basowe!',
    phase2Cry: 'PRZYPALIŁEM SOS! PEŁNA PARA Z GARNKA!',
    defeatCry: 'Moja czapka kucharska! Ten makaron był al dente!',
    attackCries: ['KLOPSIK BASOWY!', 'PARA BUCH!', 'ZUPA DNIA: HAŁAS!'],
    accentColor: '#f97316',
  },
  himen_szlafrok: {
    id: 'himen_szlafrok',
    name: 'HIMEN-KRÓL SZLAFROKA',
    title: 'Piżamowy Cesarz Farfolenia',
    instrument: 'Biały Mega-Suzafon 3000',
    isHimenBoss: true,
    maxHp: 820,
    weakPitch: 'low',
    introCry: 'OBUDZILIŚCIE MNIE O SIÓDMEJ?! W KAPCIE I DO BOJU!',
    phase2Cry: 'DOŚĆ DRZEMKI! PEŁNE FARFOLENIE W SZLAFROKU!',
    defeatCry: 'Dobra, wygraliście... idę zaparzyć melisę. Szacun za rytm!',
    attackCries: ['PODUSZKA BASOWA!', 'KAPCIE GNIEWU!', 'TRZĘSIENIE PIŻAMY!'],
    accentColor: '#f43f5e',
  },
};

export const HAT_OPTIONS: { id: HatId; name: string; cost: number }[] = [
  { id: 'none', name: 'Bez nakrycia', cost: 0 },
  { id: 'cap', name: 'Czapka Z Daszkiem', cost: 0 },
  { id: 'viking', name: 'Hełm Wikinga', cost: 80 },
  { id: 'afro', name: 'Afro Disco', cost: 100 },
  { id: 'hardhat', name: 'Kask Budowlany', cost: 120 },
  { id: 'tophat', name: 'Cylinderek Maestra', cost: 150 },
  { id: 'crown', name: 'Korona Króla Basu', cost: 220 },
];

export const OUTFIT_PALETTES: Record<
  OutfitId,
  { name: string; primary: string; secondary: string; accent: string }
> = {
  classic: { name: 'Klasyczny', primary: '#b45309', secondary: '#78350f', accent: '#f59e0b' },
  gold: { name: 'Złoty Błysk', primary: '#eab308', secondary: '#a16207', accent: '#fef08a' },
  punk: { name: 'Neon Punk', primary: '#db2777', secondary: '#701a75', accent: '#22d3ee' },
  royal: { name: 'Królewski Purpur', primary: '#6d28d9', secondary: '#4c1d95', accent: '#fbbf24' },
  forest: { name: 'Leśny Morus', primary: '#15803d', secondary: '#14532d', accent: '#86efac' },
  crimson: { name: 'Ognisty Rock', primary: '#dc2626', secondary: '#7f1d1d', accent: '#fb923c' },
};

export const BRASS_PALETTES: Record<
  BrassFinishId,
  { name: string; main: string; light: string; dark: string }
> = {
  white: { name: 'Biały (Klasyczny)', main: '#f1f5f9', light: '#ffffff', dark: '#94a3b8' },
  brass: { name: 'Mosiądz', main: '#eab308', light: '#fef08a', dark: '#a16207' },
  silver: { name: 'Srebro', main: '#cbd5e1', light: '#f8fafc', dark: '#64748b' },
  gold24k: { name: 'Złoto 24K', main: '#f59e0b', light: '#fef9c3', dark: '#92400e' },
  chrome: { name: 'Platynowy Chrom', main: '#38bdf8', light: '#e0f2fe', dark: '#0369a1' },
  glam: { name: 'Różowy Glam', main: '#f472b6', light: '#fce7f3', dark: '#be185d' },
};

export interface UpgradeInfo {
  key: keyof AudioUpgrades;
  name: string;
  desc: string;
  baseCost: number;
  maxLevel: number;
  effectPerLevel: string;
}

export const UPGRADE_CATALOG: UpgradeInfo[] = [
  {
    key: 'tubeAmp',
    name: 'Wzmacniacz Lampowy',
    desc: 'Zwiększa moc podstawowych fal dźwiękowych o +15% na poziom.',
    baseCost: 70,
    maxLevel: 5,
    effectPerLevel: '+15% obrażeń',
  },
  {
    key: 'subwoofer',
    name: 'Subwoofer Basowy',
    desc: 'Wzmacnia Farfolenie i ataki Super o +22% siły i szerszą falę.',
    baseCost: 90,
    maxLevel: 5,
    effectPerLevel: '+22% mocy Super',
  },
  {
    key: 'goldMute',
    name: 'Złoty Tłumik',
    desc: 'Przyspiesza ładowanie energii po trafieniach w rytm o +20% na poziom.',
    baseCost: 80,
    maxLevel: 5,
    effectPerLevel: '+20% energii',
  },
  {
    key: 'pitchMaster',
    name: 'Korektor Pitch-Master',
    desc: 'Poszerza okno rytmiczne IDEALNIE i zwiększa bonus za wysokość dźwięku.',
    baseCost: 85,
    maxLevel: 5,
    effectPerLevel: '+okno rytmu i harmonia',
  },
  {
    key: 'reinforcedCone',
    name: 'Membrana Tytanowa',
    desc: 'Dodaje +20 maks. punktów zdrowia wszystkim graczom.',
    baseCost: 75,
    maxLevel: 5,
    effectPerLevel: '+20 maks. HP',
  },
];

export const DEFAULT_SAVE: PlayerSaveData = {
  decibels: 120,
  highScore: 0,
  unlockedLevels: 1,
  upgrades: {
    tubeAmp: 0,
    subwoofer: 0,
    goldMute: 0,
    pitchMaster: 0,
    reinforcedCone: 0,
  },
  p1Appearance: {
    hat: 'none',
    outfit: 'classic',
    brassFinish: 'white',
  },
  p2Appearance: {
    hat: 'cap',
    outfit: 'punk',
    brassFinish: 'silver',
  },
  selectedP1Hero: 'himen',
  selectedP2Hero: 'rysiek',
  coopEnabled: false,
};
