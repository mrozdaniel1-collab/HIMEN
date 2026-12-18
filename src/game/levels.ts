import type { LevelDef } from './types.ts';

export const LEVELS: LevelDef[] = [
  // =========================================================================
  // POZIOM 1: PLAC DEFILAD HAŁASU
  // =========================================================================
  {
    index: 0,
    name: 'Plac Defilad Hałasu',
    subtitle: 'Defilada strażaków OSP, bębny-trampoliny i folkowe starcie z WÓJKAMI',
    bpm: 120,
    theme: 'parade',
    width: 3100,
    arenaStartX: 2260,
    bossSpawnX: 2820,
    bossSpawnY: 420,
    himenRouteBoss: 'wojki',
    rivalRouteBoss: 'himen_disco',
    skyTop: '#1e1b4b',
    skyBottom: '#4c1d95',
    groundColor: '#92400e',
    accentColor: '#f59e0b',
    platforms: [
      // Ground stretches with fun gaps
      { id: 'g1', x: 0, y: 460, w: 680, h: 120, kind: 'solid' },
      { id: 'g2', x: 820, y: 460, w: 540, h: 120, kind: 'solid' },
      { id: 'g3', x: 1520, y: 460, w: 560, h: 120, kind: 'solid' },
      // Boss Arena floor
      { id: 'g_arena', x: 2180, y: 460, w: 940, h: 120, kind: 'solid' },

      // Bouncing Timpani Drums!
      { id: 'b1', x: 580, y: 436, w: 72, h: 24, kind: 'bounce' },
      { id: 'b2', x: 1380, y: 430, w: 72, h: 24, kind: 'bounce' },
      { id: 'b3', x: 2340, y: 436, w: 68, h: 24, kind: 'bounce' },

      // Elevated platforms & moving parade floats
      { id: 'p1', x: 290, y: 360, w: 140, h: 20, kind: 'solid' },
      { id: 'p2', x: 700, y: 340, w: 110, h: 20, kind: 'moving', moveAxis: 'y', moveRange: 55, moveSpeed: 2.2 },
      { id: 'p3', x: 960, y: 340, w: 150, h: 20, kind: 'solid' },
      { id: 'p4', x: 1160, y: 260, w: 120, h: 20, kind: 'beat_even' },
      { id: 'p5', x: 1340, y: 260, w: 120, h: 20, kind: 'beat_odd' },
      { id: 'p6', x: 1640, y: 345, w: 150, h: 20, kind: 'moving', moveAxis: 'x', moveRange: 95, moveSpeed: 1.9 },
      { id: 'p7', x: 1930, y: 290, w: 140, h: 20, kind: 'crumble' },

      // Boss Arena tactical platforms
      { id: 'ap1', x: 2460, y: 345, w: 140, h: 18, kind: 'solid' },
      { id: 'ap2', x: 2740, y: 325, w: 140, h: 18, kind: 'solid' },
    ],
    hazards: [
      { id: 'm1', x: 1120, y: 120, length: 130, speed: 2.2, phase: 0 },
      { id: 'm2', x: 1860, y: 110, length: 135, speed: 2.5, phase: 1.5 },
    ],
    enemies: [
      { x: 420, y: 460, kind: 'clarinet_runner' },
      { x: 540, y: 460, kind: 'flute_jumper' },
      { x: 940, y: 460, kind: 'clarinet_runner' },
      { x: 1030, y: 340, kind: 'oboe_sniper' },
      { x: 1230, y: 460, kind: 'tuba_tank' },
      { x: 1500, y: 290, kind: 'trumpet_balloon' },
      { x: 1680, y: 460, kind: 'clarinet_runner' },
      { x: 1840, y: 460, kind: 'flute_jumper' },
      { x: 1980, y: 460, kind: 'tuba_tank' },
      { x: 2060, y: 280, kind: 'trumpet_balloon' },
    ],
    pickups: [
      { x: 355, y: 325, kind: 'decibel' },
      { x: 750, y: 250, kind: 'decibel' },
      { x: 1035, y: 295, kind: 'patolog' },
      { x: 1215, y: 220, kind: 'energy' },
      { x: 1400, y: 220, kind: 'decibel' },
      { x: 1710, y: 300, kind: 'health' },
      { x: 2000, y: 250, kind: 'energy' },
      { x: 2240, y: 420, kind: 'health' },
    ],
  },

  // =========================================================================
  // POZIOM 2: FABRYKA PISZCZAŁEK
  // =========================================================================
  {
    index: 1,
    name: 'Fabryka Piszczałek',
    subtitle: 'Remiza i fabryka piszczałek, strażacy OSP i sakralny Kapelmajster JAN',
    bpm: 128,
    theme: 'factory',
    width: 3250,
    arenaStartX: 2400,
    bossSpawnX: 2940,
    bossSpawnY: 420,
    himenRouteBoss: 'kapelmajster_jan',
    rivalRouteBoss: 'himen_kucharz',
    skyTop: '#1c1917',
    skyBottom: '#431407',
    groundColor: '#57534e',
    accentColor: '#f97316',
    platforms: [
      { id: 'f_g1', x: 0, y: 460, w: 540, h: 120, kind: 'solid' },
      { id: 'f_g2', x: 760, y: 460, w: 460, h: 120, kind: 'solid' },
      { id: 'f_g3', x: 1440, y: 460, w: 460, h: 120, kind: 'solid' },
      { id: 'f_g4', x: 2040, y: 460, w: 220, h: 120, kind: 'solid' },
      { id: 'f_arena', x: 2340, y: 460, w: 940, h: 120, kind: 'solid' },

      // Dynamic factory platforms
      { id: 'fp1', x: 560, y: 380, w: 120, h: 20, kind: 'moving', moveAxis: 'x', moveRange: 80, moveSpeed: 2.3 },
      { id: 'fp2', x: 460, y: 436, w: 68, h: 24, kind: 'bounce' },
      { id: 'fp3', x: 860, y: 340, w: 130, h: 20, kind: 'beat_even' },
      { id: 'fp4', x: 1050, y: 270, w: 130, h: 20, kind: 'beat_odd' },
      { id: 'fp5', x: 1245, y: 350, w: 125, h: 20, kind: 'moving', moveAxis: 'y', moveRange: 75, moveSpeed: 2.5 },
      { id: 'fp6', x: 1580, y: 335, w: 140, h: 20, kind: 'crumble' },
      { id: 'fp7', x: 1840, y: 350, w: 120, h: 20, kind: 'moving', moveAxis: 'x', moveRange: 75, moveSpeed: 2.6 },
      { id: 'fp8', x: 2150, y: 436, w: 68, h: 24, kind: 'bounce' },

      // Arena ledges
      { id: 'fa1', x: 2520, y: 340, w: 130, h: 18, kind: 'moving', moveAxis: 'y', moveRange: 45, moveSpeed: 2.0 },
      { id: 'fa2', x: 2820, y: 340, w: 140, h: 18, kind: 'solid' },
      { id: 'fa3', x: 2460, y: 436, w: 64, h: 24, kind: 'bounce' },
    ],
    hazards: [
      { id: 'fm1', x: 960, y: 105, length: 145, speed: 2.6, phase: 0.4 },
      { id: 'fm2', x: 1650, y: 105, length: 145, speed: 2.9, phase: 1.9 },
      { id: 'fm3', x: 2140, y: 100, length: 135, speed: 3.1, phase: 0.8 },
    ],
    enemies: [
      { x: 340, y: 460, kind: 'tuba_tank' },
      { x: 440, y: 460, kind: 'clarinet_runner' },
      { x: 840, y: 460, kind: 'flute_jumper' },
      { x: 1020, y: 460, kind: 'tuba_tank' },
      { x: 1120, y: 270, kind: 'oboe_sniper' },
      { x: 1340, y: 260, kind: 'trumpet_balloon' },
      { x: 1560, y: 460, kind: 'clarinet_runner' },
      { x: 1730, y: 460, kind: 'tuba_tank' },
      { x: 1790, y: 270, kind: 'trumpet_balloon' },
      { x: 2080, y: 460, kind: 'oboe_sniper' },
      { x: 2210, y: 460, kind: 'flute_jumper' },
    ],
    pickups: [
      { x: 620, y: 335, kind: 'decibel' },
      { x: 920, y: 295, kind: 'energy' },
      { x: 1110, y: 225, kind: 'decibel' },
      { x: 1295, y: 245, kind: 'patolog' },
      { x: 1640, y: 290, kind: 'health' },
      { x: 1900, y: 300, kind: 'decibel' },
      { x: 2220, y: 380, kind: 'energy' },
      { x: 2390, y: 420, kind: 'health' },
    ],
  },

  // =========================================================================
  // POZIOM 3: WIELKA SALA SYMFONICZNA
  // =========================================================================
  {
    index: 2,
    name: 'Wielka Sala Symfoniczna',
    subtitle: 'Wielka gala orkiestry OSP, żyrandole i disco-finał z PANIĄ DYREKTOR!',
    bpm: 134,
    theme: 'symphony',
    width: 3400,
    arenaStartX: 2520,
    bossSpawnX: 3080,
    bossSpawnY: 420,
    himenRouteBoss: 'pani_dyrektor',
    rivalRouteBoss: 'himen_szlafrok',
    skyTop: '#2e0820',
    skyBottom: '#581c36',
    groundColor: '#7f1d1d',
    accentColor: '#eab308',
    platforms: [
      { id: 's_g1', x: 0, y: 460, w: 500, h: 120, kind: 'solid' },
      { id: 's_g2', x: 940, y: 460, w: 420, h: 120, kind: 'solid' },
      { id: 's_g3', x: 1740, y: 460, w: 480, h: 120, kind: 'solid' },
      { id: 's_arena', x: 2460, y: 460, w: 960, h: 120, kind: 'solid' },

      // Rhythm chandelier bridge!
      { id: 'sp1', x: 540, y: 390, w: 115, h: 20, kind: 'beat_even' },
      { id: 'sp2', x: 700, y: 340, w: 115, h: 20, kind: 'beat_odd' },
      { id: 'sp3', x: 840, y: 390, w: 95, h: 20, kind: 'solid' },

      { id: 'sp4', x: 1100, y: 436, w: 68, h: 24, kind: 'bounce' },
      { id: 'sp5', x: 1240, y: 300, w: 140, h: 20, kind: 'crumble' },
      { id: 'sp6', x: 1440, y: 340, w: 125, h: 20, kind: 'moving', moveAxis: 'x', moveRange: 100, moveSpeed: 2.7 },
      { id: 'sp7', x: 1620, y: 260, w: 120, h: 20, kind: 'beat_even' },
      { id: 'sp8', x: 1940, y: 340, w: 150, h: 20, kind: 'solid' },
      { id: 'sp9', x: 2240, y: 365, w: 120, h: 20, kind: 'moving', moveAxis: 'y', moveRange: 70, moveSpeed: 2.8 },

      // Grand Stage Boss Arena platforms
      { id: 'sa1', x: 2620, y: 340, w: 135, h: 18, kind: 'solid' },
      { id: 'sa2', x: 2880, y: 270, w: 135, h: 18, kind: 'moving', moveAxis: 'x', moveRange: 75, moveSpeed: 2.1 },
      { id: 'sa3', x: 3140, y: 340, w: 135, h: 18, kind: 'solid' },
      { id: 'sa4', x: 2560, y: 436, w: 66, h: 24, kind: 'bounce' },
    ],
    hazards: [
      { id: 'sm1', x: 675, y: 100, length: 140, speed: 2.8, phase: 0 },
      { id: 'sm2', x: 1510, y: 95, length: 150, speed: 3.0, phase: 1.2 },
      { id: 'sm3', x: 2030, y: 100, length: 145, speed: 3.1, phase: 2.4 },
    ],
    enemies: [
      { x: 350, y: 460, kind: 'clarinet_runner' },
      { x: 450, y: 460, kind: 'tuba_tank' },
      { x: 750, y: 240, kind: 'trumpet_balloon' },
      { x: 1020, y: 460, kind: 'flute_jumper' },
      { x: 1220, y: 460, kind: 'tuba_tank' },
      { x: 1300, y: 300, kind: 'oboe_sniper' },
      { x: 1540, y: 220, kind: 'trumpet_balloon' },
      { x: 1820, y: 460, kind: 'clarinet_runner' },
      { x: 1960, y: 340, kind: 'oboe_sniper' },
      { x: 2060, y: 460, kind: 'tuba_tank' },
      { x: 2150, y: 460, kind: 'flute_jumper' },
      { x: 2320, y: 250, kind: 'trumpet_balloon' },
    ],
    pickups: [
      { x: 590, y: 345, kind: 'decibel' },
      { x: 750, y: 295, kind: 'energy' },
      { x: 1300, y: 255, kind: 'health' },
      { x: 1490, y: 290, kind: 'patolog' },
      { x: 1675, y: 215, kind: 'decibel' },
      { x: 2010, y: 295, kind: 'energy' },
      { x: 2295, y: 280, kind: 'decibel' },
      { x: 2520, y: 420, kind: 'health' },
    ],
  },
];
