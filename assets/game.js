// PRESSURE SYSTEM - an original weather-mischief game.
// You are the sky over Bayside, a tiny Gulf Coast town. Zap, freeze, soak, gust and pollinate the
// townsfolk (cartoon discomfort only: nobody is ever hurt for long, and nobody dies), discover chain
// reactions for the Prank Almanac, beat challenges, keep the town's suspicion down, and make
// Channel 7's Chet Barometer look bad. Live Weather Mode brings in the real weather in Milton, FL.
'use strict';

// ---------- basics ----------

const W = 480, H = 270;          // the visible window, in world pixels
const WORLD_W = 1440;            // downtown (0-480), Shoreline Park (480-960) and Seaside Lane (960-1440)
const R_EDGE = WORLD_W - 12;     // walkers stay left of this
const LAGOON_X = 800;            // the marina lagoon runs from here...
const LAGOON_END = 960;          // ...to here, where Seaside Lane begins
const LANE_X1 = 976, LANE_X2 = 1428;   // Seaside Lane residents stay between these
// Where someone may walk: lane folks stay on their side of the lagoon, everyone else on theirs
const clampWalk = (p, x) => p.lane ? clamp(x, LANE_X1 + 4, LANE_X2 - 4) : clamp(x, WATER_X + 10, LAGOON_X - 8);
let camX = 0, camTarget = 0;     // camera: 0 = town, 480 = park, 960 = Seaside Lane
const cv = document.getElementById('world');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

function store(key, value) {
    try {
        if (value === undefined) return localStorage.getItem(key);
        localStorage.setItem(key, value);
    } catch (e) { return null; }
}

const MILTON = { lat: 30.6604, lon: -87.0473 };
// ?auto=1 = screen saver mode (Bayside plays itself). In a desktop browser, ?date=2026-10-31 previews a holiday
// and ?dusk=1 starts the fishing tournament.
const QUERY = new URLSearchParams(location.search);
const AUTO = QUERY.get('auto') === '1';
const TEST = window.Android ? new URLSearchParams('') : QUERY;
const today = () => TEST.get('date') ? new Date(TEST.get('date') + 'T12:00:00') : new Date();

// ---------- the town ----------

const WATER_X = 150;          // the bay is left of this
const PIER = { x1: 14, x2: 150, y: 200 };
const PUDDLE = { x1: 326, x2: 372, y1: 219, y2: 232 };   // the dip at the bus stop
const TREE = { x: 312, y: 168, r: 24 };
const SPOTS = {
    garden: { x: 222, y: 222 }, field: { x: 180, y: 227 }, tree: { x: 292, y: 225 },
    bus: { x: 348, y: 226 }, market: { x: 398, y: 227 }, gazebo: { x: 442, y: 221 }, beach: { x: 166, y: 232 },
    guard: { x: 158, y: 231 }, cart: { x: 262, y: 226 }
};
let cart = { meltT: 0 };   // Sal's ice cream cart

// Original cast. Colors: skin, shirt, pants, hair; each has a hat or none.
const CAST = [
    { id: 'gus', name: 'GUS', skin: '#e8b48a', shirt: '#ffd23a', pants: '#3a4a6a', hair: '#cfcfcf', hat: 'souwester', hatColor: '#ffd23a',
      routine: [['fish', 6]], onPier: true, beard: true },
    { id: 'dot', name: 'DOT', skin: '#c88a5a', shirt: '#5bb05b', pants: '#7a4a2a', hair: '#7a3a1a', hat: 'sunhat', hatColor: '#f0d8a0', glasses: true,
      routine: [['garden', 6], ['bus', 2], ['market', 2], ['icecream', 1]] },
    { id: 'kip', name: 'KIP', skin: '#f0c8a0', shirt: '#e84a3a', pants: '#3a6ad0', hair: '#4a2a1a', hat: 'cap', hatColor: '#3a6ad0', small: true,
      routine: [['kite', 5], ['bus', 2], ['beach', 2], ['icecream', 2]] },
    { id: 'reggie', name: 'REGGIE', skin: '#a86a3a', shirt: '#ff8a1a', pants: '#2a2a3a', hair: '#1a1a1a', hat: 'goggles', hatColor: '#7fe3ff',
      routine: [['drone', 6], ['market', 2], ['bus', 1], ['icecream', 1]] },
    { id: 'mayor', name: 'MAYOR PLUMLEY', skin: '#f0c0a0', shirt: '#2a2a3a', pants: '#2a2a3a', hair: '#e0e0e0', hat: 'tophat', hatColor: '#1a1a1a', sash: true, wide: true, stache: true,
      routine: [['market', 2], ['bus', 2], ['stroll', 2], ['icecream', 1]] },
    // Bev keeps watch over the bay from her chair on the beach
    { id: 'bev', name: 'BEV', skin: '#d8a070', shirt: '#e83a3a', pants: '#e83a3a', hair: '#f0d060', hat: 'visor', hatColor: '#ffffff', longHair: true,
      routine: [['guard', 8], ['stroll', 1]] },
    // Sal runs the ice cream cart
    { id: 'sal', name: 'SAL', skin: '#e8c0a0', shirt: '#ffffff', pants: '#5a7ad0', hair: '#3a2a1a', hat: 'paper', hatColor: '#ffffff', wide: true, stache: true,
      routine: [['cart', 10]] },
    // Pepper, Kip's dog: follows Kip and fetches any hat that hits the ground. Weather only ruffles her fur.
    { id: 'pepper', name: 'PEPPER', dog: true, skin: '#c8843a', shirt: '#c8843a', pants: '#c8843a', hair: '#7a4a1a', hat: 'none', small: true,
      routine: [['follow', 10]] },
    // Shoreline Park: three sunbathers on their towels
    { id: 'lorna', name: 'LORNA', skin: '#f0c8a0', shirt: '#ff7ab0', pants: '#ff7ab0', hair: '#c8401a', longHair: true, hat: 'shades', hatColor: '#1a1a1a',
      routine: [['sunbathe', 10]], towel: { x: 505, y: 229, c: '#3ac8e8' }, park: true },
    { id: 'hank', name: 'HANK', skin: '#d89060', shirt: '#3a8ae8', pants: '#3a8ae8', hair: '#8a8a8a', hat: 'shades', hatColor: '#1a1a1a', wide: true,
      routine: [['sunbathe', 10]], towel: { x: 538, y: 231, c: '#ffd23a' }, park: true },
    { id: 'twyla', name: 'TWYLA', skin: '#8a5a3a', shirt: '#9a5ae8', pants: '#9a5ae8', hair: '#1a1a1a', longHair: true, hat: 'shades', hatColor: '#1a1a1a',
      routine: [['sunbathe', 10]], towel: { x: 572, y: 229, c: '#e84a3a' }, park: true },
    // Shoreline Park: a pickup ball game
    { id: 'moe', name: 'MOE', skin: '#e8b48a', shirt: '#3aa04a', pants: '#e0e0e0', hair: '#3a2a1a', hat: 'cap', hatColor: '#3aa04a', small: true,
      routine: [['pitch', 10]], park: true },
    { id: 'junie', name: 'JUNIE', skin: '#a86a3a', shirt: '#e8c03a', pants: '#e0e0e0', hair: '#1a1a1a', hat: 'helmet', hatColor: '#2a4ac8', small: true,
      routine: [['bat', 10]], park: true },
    { id: 'ace', name: 'ACE', skin: '#f0c8a0', shirt: '#e84a3a', pants: '#e0e0e0', hair: '#e8c060', hat: 'cap', hatColor: '#e84a3a', small: true,
      routine: [['field', 10]], park: true },
    // The dusk fishing tournament brings two more anglers to the pier
    { id: 'ola', name: 'OLA', skin: '#c88a5a', shirt: '#3ac8a0', pants: '#3a4a6a', hair: '#e0e0e0', hat: 'bucket', hatColor: '#c8b070',
      routine: [['fish', 6]], onPier: true, tourney: true },
    { id: 'buck', name: 'BUCK', skin: '#e8b48a', shirt: '#c83a3a', pants: '#3a4a6a', hair: '#7a4a1a', hat: 'bucket', hatColor: '#5a7a3a', wide: true, beard: true,
      routine: [['fish', 6]], onPier: true, tourney: true },
    // Seaside Lane, past the marina: Grandma Opal and the twins (they stay on the lane)
    { id: 'opal', name: 'OPAL', skin: '#f0c8a8', shirt: '#9a6ad0', pants: '#5a4a8a', hair: '#d8d8e0', hat: 'none', glasses: true,
      routine: [['porch', 6], ['mailbox', 2], ['lanegarden', 3], ['lanestroll', 2]], lane: true },
    { id: 'milo', name: 'MILO', skin: '#c88a5a', shirt: '#3ac8a0', pants: '#3a4a8a', hair: '#2a1a0a', hat: 'cap', hatColor: '#e8302a', small: true,
      routine: [['swing', 5], ['lanestroll', 3], ['sprinkler', 2], ['pool', 3]], lane: true },
    { id: 'mae', name: 'MAE', skin: '#c88a5a', shirt: '#ffd23a', pants: '#e84a8a', hair: '#2a1a0a', hat: 'none', longHair: true, small: true,
      routine: [['swing', 5], ['lanestroll', 3], ['sprinkler', 2], ['pool', 3]], lane: true }
];
// Ball field and marina spots in Shoreline Park
const PARK = { mound: { x: 690, y: 224 }, plate: { x: 650, y: 229 }, outfield: { x: 742, y: 216 }, dugout: { x: 772, y: 230 } };
let ball = { phase: 'wait', t: 0, x: 690, y: 214, delayT: 0 };
let boats = [{ x: 862, y: 206, vx: 0, c: '#ffffff', stripe: '#e84a3a' }, { x: 926, y: 212, vx: 0, c: '#ffe14a', stripe: '#3a6ad0' }];
let parkUmbrella = { x: 552, y: 206, flyT: 0, vx: 0, vy: 0 };
let tourney = { endsAt: -1, announced: false };   // dusk fishing tournament
const visible = p => !(p.tourney && clock >= tourney.endsAt);

let people = [];

function makePeople() {
    people = CAST.map((c, i) => Object.assign({}, c, {
        x: c.lane ? rnd(LANE_X1 + 20, LANE_X2 - 20) : c.towel ? c.towel.x : c.park ? 640 + (i % 3) * 40 : c.onPier ? 70 + (c.tourney ? 30 + i * 4 : 0) : 200 + (i % 6) * 50,
        y: c.towel ? c.towel.y : c.onPier ? PIER.y : 226, tx: null, ty: null, face: 1,
        activity: c.onPier ? 'fish' : 'idle', wait: rnd(1, 4),
        zapT: 0, zapFull: 0, staticT: 0, frozenT: 0, wetT: 0, pollenT: 0, sneezeIn: 0, downT: 0,
        swim: null, bootsT: 0, hatOff: false, zapLog: [], vx: 0, angryT: 0, sayT: 0, say: '', staticAge: 0,
        heatT: 0, heatedAt: -99, bonkT: 0, lostT: 0, dizzyT: 0, coneT: 0, spun: null, puddleHit: 0
    }));
}

const P = id => people.find(p => p.id === id);

// ---------- game state ----------

const TOOLS = [
    { id: 'zap', name: 'ZAP', ico: '⚡', cool: 1.2 },
    { id: 'static', name: 'STATIC', ico: '✦', cool: 2.5 },
    { id: 'freeze', name: 'FREEZE', ico: '❄', cool: 5 },
    { id: 'downpour', name: 'DOWNPOUR', ico: '☂', cool: 5 },
    { id: 'gust', name: 'GUST', ico: '≋', cool: 1.5 },
    { id: 'pollen', name: 'POLLEN', ico: '✿', cool: 4 },
    { id: 'heat', name: 'HEAT WAVE', ico: '♨', cool: 5 },
    { id: 'hail', name: 'HAIL', ico: '⁂', cool: 4 },
    { id: 'fog', name: 'FOG', ico: '≡', cool: 8 },
    { id: 'mosquito', name: 'MOSQUITOES', ico: '⁘', cool: 6 },
    // Drag across the sky to paint a rainbow (it also works during a protest)
    { id: 'rainbow', name: 'RAINBOW', ico: '◠', cool: 8 },
    // Unlocked once 10 pranks are in the Almanac
    { id: 'twister', name: 'TWISTER', ico: '@', cool: 10, unlockAt: 10 }
];
const BASIC_TOOLS = ['zap', 'static', 'freeze', 'downpour', 'gust', 'pollen'];   // the Perfect Storm set
const toolLocked = t => t.unlockAt && found.size < t.unlockAt;
let fogBanks = [];   // rolling fog: { x, t, life }
let hailFalls = [];  // hailstorms: { x, y, t, life }
let twister = null;  // { x, y, dir, t, life, carried: [] }
let swarms = [];     // mosquito swarms: { x, y, t, life, target, biteIn, bitten: Set }
let rainbows = [];   // { x1, x2, y, t, life, pot: { x, y, taken } }
let tool = 'zap';
const cooldown = {};
const toolUseTimes = {};   // for the Perfect Storm
let clock = 0;
let score = 0;
let suspicion = 0;
let protest = false;
let sunCool = 0;
let windT = 0;             // gust or live wind keeps the kite up
let puddleT = 0;           // the bus-stop puddle is wet
let puddleZapT = 0;        // the wet puddle is charged and shocks anyone who steps in
let clouds = [];           // personal rain clouds
let fx = [];               // bolts, particles, floating words
let hats = [];             // hats in flight
let drone = { x: 320, y: 180, stuckT: 0, downT: 0 };
let mayorSpeechIn = 25, mayorSpeechT = 0;
let flash = 0;
let started = false;

// ---------- the Prank Almanac and challenges ----------

const ALMANAC = [
    ['bus_buzz', 'BUS STOP BUZZ', 'Zap the wet bus-stop puddle with two or more people standing in it.'],
    ['handshake', 'HANDSHAKE HAZARD', 'A citizen full of static bumps into someone else. SNAP!'],
    ['fish_stick', 'FISH STICK', 'Freeze Gus while he is fishing.'],
    ['kite', 'KITE CONDUCTOR', 'Zap Kip\'s kite and let the string do the rest.'],
    ['drone_tree', 'DRONE IN A TREE', 'Gust Reggie\'s drone into the oak tree.'],
    ['hat_trick', 'HAT TRICK', 'Blow the mayor\'s top hat clean off.'],
    ['sneeze_domino', 'SNEEZE DOMINO', 'A pollen sneeze blows someone else\'s hat off.'],
    ['soggy_speech', 'SOGGY SPEECH', 'Rain on the mayor during his big speech.'],
    ['watering_can', 'WATERING CAN WALLOP', 'Charge Dot with static, then let her grab her metal watering can.'],
    ['thaw_shock', 'THAW SHOCK', 'Zap a frozen citizen.'],
    ['swim_lesson', 'SWIM LESSON', 'Gust someone into the bay.'],
    ['double', 'DOUBLE TROUBLE', 'Zap the same citizen twice within 3 seconds.'],
    ['mass_chill', 'MASS CHILL', 'Freeze three or more citizens at once.'],
    ['wrong_again', 'WRONG AGAIN, CHET', 'Do the opposite of Chet\'s forecast.'],
    ['perfect_storm', 'PERFECT STORM', 'Use the six original weather tools within 20 seconds.'],
    ['electric_slide', 'ELECTRIC SLIDE', 'Someone walks into a charged puddle.'],
    ['lifeguard_down', 'WHO SAVES THE LIFEGUARD?', 'Gust Bev into the bay.'],
    ['fetch', 'FETCH!', 'Pepper brings a lost hat back to its owner.'],
    ['meltdown', 'MELTDOWN', 'Hit Sal\'s ice cream cart with a heat wave.'],
    ['brain_freeze', 'BRAIN FREEZE', 'Freeze someone holding an ice cream cone.'],
    ['sunburn_shiver', 'SUNBURN SHIVER', 'Heat wave someone, then freeze them within 5 seconds.'],
    ['bare_bonk', 'BARE-HEADED BONK', 'Hail on someone who already lost their hat.'],
    ['fog_bump', 'FOG BUMP', 'Two lost citizens walk into each other in the fog.'],
    ['twister_toss', 'TWISTER TOSS', 'Let a twister pick someone up and spin them.'],
    ['well_done', 'WELL DONE', 'Heat wave two sunbathers at once.'],
    ['beach_blanket', 'BEACH BLANKET BLOWOUT', 'Gust the beach umbrella away.'],
    ['rain_delay', 'RAIN DELAY', 'Rain or hail on the ball game.'],
    ['curveball', 'ELECTRIC CURVEBALL', 'Zap the baseball in mid-air.'],
    ['bumper_boats', 'BUMPER BOATS', 'Gust a boat into the other one or the dock.'],
    ['lights_out', 'LIGHTS OUT', 'Zap near the porch lights at night until three go dark.'],
    ['catch_of_the_day', 'CATCH OF THE DAY', 'Knock an angler into the bay during the dusk fishing tournament.'],
    ['bug_zapper', 'BUG ZAPPER', 'Zap a mosquito swarm out of the air.'],
    ['swat_team', 'SWAT TEAM', 'One mosquito swarm bites three different people.'],
    ['rainbow_bait', 'RAINBOW BAIT', 'Prank someone while they gaze at a rainbow.'],
    ['fools_gold', 'FOOL\'S GOLD', 'End a rainbow right next to someone. They\'ll go looking for the gold.'],
    ['skating_rink', 'SKATING RINK', 'Freeze the bay or the lagoon, then gust someone onto the ice.'],
    ['black_ice', 'BLACK ICE', 'Freeze the wet bus-stop puddle and let someone slip on it.'],
    ['icicle_drop', 'ICICLE DROP', 'Freeze an awning or the gazebo, then zap or hail the icicles onto someone.'],
    ['ice_sculpture', 'ICE SCULPTURE', 'Freeze the fountain mid-splash.'],
    ['fire_drill', 'FIRE DRILL', 'Zap a trash can, hedge, bench, grill or the cafe awning. The fire truck is on its way!'],
    ['five_alarm', 'FIVE-ALARM', 'Have three things on fire at once.'],
    ['rain_check', 'RAIN CHECK', 'Put out a fire with rain before the fire truck gets there.'],
    ['typo', 'TYPO', 'Zap a shop sign.'],
    ['leaky_tower', 'WATER TOWER LEAK', 'Zap the water tower.'],
    ['car_alarm', 'WEE-OO WEE-OO', 'Zap the mayor\'s car.'],
    ['scramble', 'SCOREBOARD SCRAMBLE', 'Zap the ball field scoreboard.'],
    ['flash_flood', 'FLASH FLOOD', 'Three Downpours within 20 seconds flood Main Street.'],
    ['apple_cart', 'UPSET THE APPLE CART', 'Hail on the market fruit stand.'],
    ['downspout', 'DOWNSPOUT', 'Rain on a building until its gutter soaks someone.'],
    ['laundry_day', 'LAUNDRY DAY', 'Gust the park laundry onto someone\'s head.'],
    ['trash_talk', 'TRASH TALK', 'Gust a trash can over.'],
    ['inside_out', 'INSIDE OUT', 'Gust the market awning inside out.'],
    ['wilted', 'WILTED', 'Heat wave Dot\'s garden.'],
    ['popcorn', 'POPCORN SHOWER', 'Heat wave the snack shack.'],
    ['bee_line', 'BEE LINE', 'Pollen the garden or a hedge until the bees chase someone.'],
    ['night_light', 'NIGHT LIGHT', 'After dark, lead mosquitoes into the cafe\'s bug zapper.'],
    ['special_delivery', 'SPECIAL DELIVERY', 'Zap the mailbox on Seaside Lane.'],
    ['loop_de_loop', 'LOOP-DE-LOOP', 'Gust a twin on the Seaside Lane swings.'],
    ['frozen_sprinkler', 'FROZEN SPRINKLER', 'Freeze the lawn sprinkler on Seaside Lane.'],
    ['grand_finale', 'GRAND FINALE', 'Fireworks festival: zap the sky over the bay.'],
    ['damp_squib', 'DAMP SQUIB', 'Fireworks festival: rain on the show.'],
    ['crab_pinch', 'CRAB WALK', 'Crab invasion: let the crabs pinch three different people.'],
    ['crab_cannon', 'CRAB CANNON', 'Crab invasion: gust four crabs back toward the bay at once.'],
    ['snack_attack', 'SNACK ATTACK', 'Seagull infestation: the gulls steal three things.'],
    ['squawk', 'SQUAWK!', 'Seagull infestation: zap a seagull.'],
    ['close_encounter', 'CLOSE ENCOUNTER', 'UFO sighting: zap the UFO.'],
    ['icebound', 'ICEBOUND', 'Pirate ship: freeze the bay with the ship in it.'],
    ['white_flag', 'WHITE FLAG', 'Pirate ship: zap the pirate flag.'],
    ['frozen_derby', 'FROZEN DERBY', 'Fishing competition: freeze the bay mid-contest.'],
    ['wipeout', 'WIPEOUT', 'Surfing competition: gust up a monster wave.'],
    ['frozen_wave', 'SURF\'S DOWN', 'Surfing competition: freeze the bay with the surfers on it.'],
    ['riptide', 'RIPTIDE', 'Coastal flooding: gust someone standing in the surge.'],
    ['beware_of_dog', 'BEWARE OF DOG', 'Zap Biscuit\'s doghouse on Seaside Lane and let him chase someone.'],
    ['wet_dog', 'WET DOG', 'Rain on Biscuit\'s doghouse so he shakes himself dry on the neighbors.'],
    ['gnome_tipping', 'GNOME TIPPING', 'Gust over Gerald the garden gnome.'],
    ['gnome_alone', 'IT MOVED!', 'Zap Gerald the gnome and watch him waddle.'],
    ['off_her_rocker', 'OFF HER ROCKER', 'Gust Opal while she rocks on her porch.'],
    ['chimney_sweep', 'CHIMNEY SWEEP', 'Zap a cottage chimney to puff soot on the folks below.'],
    ['tiny_rink', 'TINY RINK', 'Freeze the kiddie pool with a twin in it.'],
    ['dry_spell', 'DRY SPELL', 'Heat wave the kiddie pool dry.'],
    ['weathervane', 'DIRECT HIT', 'Zap the weathervane on the pink cottage.']
];
// Holiday-only pranks (shown separately; they only work while the holiday decorations are up)
const HOLIDAY_PRANKS = [
    ['pumpkin_bowling', 'PUMPKIN BOWLING', 'Halloween: gust the porch pumpkins down the street.'],
    ['white_christmas', 'WHITE CHRISTMAS', 'Christmas: freeze the town and it snows in Florida.'],
    ['zaptacular', 'ZAP-TACULAR', 'Fourth of July: zap the flagpole for fireworks.'],
    ['bead_storm', 'BEAD STORM', 'Mardi Gras: gust the beads off the balconies.'],
    ['overbaked', 'OVERBAKED', 'Thanksgiving: heat wave the pie table.'],
    ['snowman', 'SNOWMAN MELTDOWN', 'Winter (Dec-Feb): heat wave the snowman by the fountain.'],
    ['spooky_fog', 'SPOOKY FOG', 'Halloween celebration (October): fog Seaside Lane.'],
    ['unmasked', 'UNMASKED', 'Halloween celebration (October): gust the sheet off a little ghost.'],
    ['soggy_sleigh', 'SOGGY SLEIGH', 'Christmas parade (December): rain on Santa.'],
    ['cold_feet', 'COLD FEET', 'Christmas parade (December): freeze the marching band.'],
    ['balloon_escape', 'UP, UP AND AWAY', 'Christmas parade (December): gust the snowman balloon loose.'],
    ['spin_cycle', 'SPIN CYCLE', 'Summer carnival (May-Aug): zap the Ferris wheel.'],
    ['sticky_situation', 'STICKY SITUATION', 'Summer carnival (May-Aug): heat wave someone\'s cotton candy.']
];
let found = new Set(JSON.parse(store('ps_almanac') || '[]'));

const CHALLENGES = [
    { id: 'shock', name: 'SHOCK THERAPY', goal: 'Zap 3 different citizens within 30 seconds.' },
    { id: 'cold', name: 'COLD SNAP', goal: 'Freeze 2 or more citizens with one blast.' },
    { id: 'parade', name: 'RAIN ON HIS PARADE', goal: 'Soak the mayor during his speech at the gazebo.' },
    { id: 'chet3', name: 'THREE STRIKES, CHET', goal: 'Make Chet\'s forecast wrong 3 times.' },
    { id: 'rush', name: 'RUSH HOUR', goal: 'Chain-zap the bus stop puddle.' },
    { id: 'grounded', name: 'GROUNDED', goal: 'Get Reggie\'s drone stuck in the tree.' },
    { id: 'melt', name: 'MELTDOWN MONDAY', goal: 'Melt Sal\'s ice cream cart with a heat wave.' },
    { id: 'fog2', name: 'LOST AND FOUND', goal: 'Cause 2 fog bumps.' },
    { id: 'fetch2', name: 'GOOD DOG', goal: 'Get Pepper to fetch 2 hats.' }
];
let stars = JSON.parse(store('ps_stars') || '{}');
let active = null;   // { id, start, data }

const settings = {
    live: store('ps_live') !== 'off',
    music: store('ps_music') !== 'off',
    sfx: store('ps_sfx') !== 'off'
};

// ---------- Chet Barometer ----------

const FORECASTS = [
    { say: 'SUNNY AND DRY ALL DAY, FOLKS! NOT A DROP!', breaks: ['downpour', 'zap'] },
    { say: 'CALM WINDS TODAY. PERFECT KITE WEATHER... OR NOT!', breaks: ['gust'] },
    { say: 'WARM AND TOASTY! LEAVE THE JACKET HOME!', breaks: ['freeze'] },
    { say: 'CLEAR AIR, LOW POLLEN. BREATHE EASY, BAYSIDE!', breaks: ['pollen'] },
    { say: 'ZERO CHANCE OF STORMS. I GUARANTEE IT.', breaks: ['zap', 'static', 'hail', 'twister'] },
    { say: 'COOL AND COMFY. NO HEAT IN SIGHT!', breaks: ['heat'] },
    { say: 'CRYSTAL CLEAR VISIBILITY ALL DAY!', breaks: ['fog'] },
    { say: 'A BUG-FREE EVENING, FOLKS. NOT ONE SKEETER!', breaks: ['mosquito'] },
    { say: 'GRAY AND DREARY. NO COLOR IN THE SKY TODAY.', breaks: ['rainbow'] }
];
const PANIC = [
    'UH... SCATTERED... ZAPS?', 'THE MODELS DID NOT SHOW THIS!', 'I... I NEED TO CALL MY MOTHER.',
    'THAT IS NOT WHAT THE RADAR SAID!', 'FOLKS, I STAND BY MY FORECAST. MOSTLY.', 'WHO IS DOING THIS?!'
];
let chet = { forecast: null, wrong: false, nextIn: 3, say: 'WELCOME TO BAYSIDE WEATHER!', panicT: 0, wrongCount: 0 };

function chetSays(text, panic) {
    chet.say = text;
    if (panic) chet.panicT = 4;
    $('chetSay').textContent = text;
}

// ---------- live weather (Milton, FL) ----------

let live = { ok: false, temp: null, code: null, isDay: null, wind: 0, cloud: 0 };
let fetchSeq = 0;
const pendingFetch = {};
window.onFetch = (id, code, body) => { const r = pendingFetch[id]; delete pendingFetch[id]; if (r) r(code === 200 ? body : ''); };

function httpGet(url) {
    return new Promise(res => {
        if (window.Android && Android.fetch) {
            const id = 'f' + (++fetchSeq);
            pendingFetch[id] = res;
            Android.fetch(id, url);
        } else {
            fetch(url).then(r => r.ok ? r.text() : '').then(res).catch(() => res(''));
        }
    });
}

async function getLive() {
    if (!settings.live) { live.ok = false; updateLiveLabel(); return; }
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${MILTON.lat}&longitude=${MILTON.lon}` +
        '&current=temperature_2m,weather_code,is_day,wind_speed_10m,cloud_cover&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto';
    try {
        const j = JSON.parse(await httpGet(url) || 'null');
        if (j && j.current) {
            live = { ok: true, temp: j.current.temperature_2m, code: j.current.weather_code, isDay: j.current.is_day, wind: j.current.wind_speed_10m, cloud: j.current.cloud_cover };
        }
    } catch (e) { /* keep the last reading */ }
    updateLiveLabel();
}

const liveRaining = () => live.ok && live.code != null && ((live.code >= 51 && live.code <= 67) || (live.code >= 80 && live.code <= 82) || live.code >= 95);
const liveWindy = () => live.ok && live.wind >= 10;

function isDay() {
    if (live.ok && live.isDay != null) return live.isDay === 1;
    const h = new Date().getHours();
    return h >= 6 && h < 18;
}

function updateLiveLabel() {
    if (!settings.live) { $('live').textContent = 'LIVE WEATHER: OFF'; return; }
    if (!live.ok) { $('live').textContent = 'LIVE: MILTON --'; return; }
    const words = liveRaining() ? 'RAIN' : live.code >= 45 && live.code <= 48 ? 'FOG' : live.cloud > 70 ? 'CLOUDY' : live.cloud > 30 ? 'PARTLY CLOUDY' : 'CLEAR';
    $('live').textContent = 'LIVE: MILTON ' + Math.round(live.temp) + '° ' + words + (liveRaining() ? ' (RAIN BONUS!)' : '');
}

// ---------- sound (all synthesized, original) ----------

let ac = null;
const music = new Audio('music.m4a');
music.loop = true;
music.volume = 0.35;

function audioStart() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
    if (ac && ac.state === 'suspended') ac.resume();
    if (settings.music) music.play().catch(() => {});
}

function tone(type, f1, f2, dur, vol, delay = 0) {
    if (!ac || !settings.sfx) return;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
}

function noise(dur, vol, freq = 1200, q = 1, delay = 0) {
    if (!ac || !settings.sfx) return;
    const t = ac.currentTime + delay;
    const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf;
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(ac.destination);
    src.start(t);
}

const SFX = {
    zap() { noise(0.35, 0.5, 2500, 0.7); for (let i = 0; i < 6; i++) tone('sawtooth', rnd(150, 900), rnd(60, 300), 0.06, 0.18, i * 0.05); },
    snap() { tone('square', 2200, 400, 0.08, 0.3); noise(0.08, 0.4, 4000, 2); },
    fizzle() { tone('triangle', 400, 120, 0.3, 0.2); },
    freeze() { [1600, 1300, 1000, 800].forEach((f, i) => tone('triangle', f, f * 0.98, 0.25, 0.18, i * 0.07)); noise(0.5, 0.15, 6000, 0.5); },
    rain() { noise(1.2, 0.25, 900, 0.4); },
    gust() { noise(0.8, 0.35, 500, 0.6); tone('sine', 200, 600, 0.6, 0.05); },
    pollen() { [880, 1100, 1320].forEach((f, i) => tone('sine', f, f, 0.12, 0.08, i * 0.06)); },
    sneeze() { noise(0.12, 0.3, 1500, 1); tone('square', 600, 200, 0.18, 0.15, 0.1); noise(0.25, 0.35, 3000, 0.8, 0.12); },
    splash() { noise(0.5, 0.45, 700, 0.5); },
    unlock() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone('square', f, f, 0.1, 0.12, i * 0.07)); },
    sun() { [392, 494, 587, 784].forEach((f, i) => tone('triangle', f, f, 0.3, 0.12, i * 0.05)); },
    heat() { tone('sawtooth', 120, 60, 1.0, 0.08); noise(1.0, 0.12, 300, 0.5); },
    hail() { for (let i = 0; i < 14; i++) tone('square', rnd(1800, 2600), rnd(1200, 1800), 0.03, 0.08, i * 0.12 + rnd(0, 0.06)); },
    fog() { tone('sine', 110, 105, 1.6, 0.18); tone('sine', 165, 160, 1.6, 0.1); },
    twister() { noise(2.0, 0.3, 400, 0.4); tone('sine', 150, 500, 1.8, 0.06); },
    bonk() { tone('square', 500, 200, 0.08, 0.15); },
    bat() { noise(0.06, 0.4, 3000, 2); tone('square', 900, 300, 0.06, 0.12); },
    pop() { noise(0.3, 0.35, 1800, 0.7); [0, 0.08, 0.16].forEach(d => tone('triangle', rnd(600, 1400), rnd(200, 400), 0.4, 0.08, d)); },
    coin() { tone('square', 988, 988, 0.08, 0.12); tone('square', 1319, 1319, 0.25, 0.12, 0.08); },
    mosquito() { const o = ac && settings.sfx ? 1 : 0; if (!o) return; for (let i = 0; i < 8; i++) tone('sawtooth', rnd(560, 640), rnd(540, 660), 0.12, 0.035, i * 0.1); },
    slap() { noise(0.07, 0.4, 2500, 1.5); },
    rainbow() { [523, 587, 659, 784, 880, 988, 1047].forEach((f, i) => tone('triangle', f, f, 0.35, 0.07, i * 0.06)); },
    woof() { tone('square', 300, 180, 0.09, 0.15); tone('square', 320, 200, 0.09, 0.15, 0.14); },
    protest() { [0, 0.25, 0.5].forEach(d => tone('square', 220, 220, 0.15, 0.12, d)); }
};
const buzz = ms => { try { if (window.Android && Android.buzz) Android.buzz(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ } };

// ---------- effects ----------

function word(x, y, text, color = '#ffe14a') { fx.push({ k: 'word', x, y, text, color, t: 0, life: 1.4 }); }
function particles(x, y, n, color, spread = 10, up = 20, life = 1) {
    for (let i = 0; i < n; i++) fx.push({ k: 'dot', x: x + rnd(-spread, spread), y: y + rnd(-spread, spread), vx: rnd(-15, 15), vy: rnd(-up, -up / 3), color, t: 0, life: rnd(life * 0.5, life) });
}
function bolt(x, y) {
    const pts = [[x + rnd(-30, 30), 0]];
    let cx = pts[0][0];
    for (let yy = 20; yy < y; yy += rnd(14, 24)) { cx += rnd(-12, 12) + (x - cx) * 0.25; pts.push([cx, yy]); }
    pts.push([x, y]);
    fx.push({ k: 'bolt', pts, t: 0, life: 0.3 });
    flash = 0.25;
}

// Points also go into the bank, which the upgrades shop spends (not in screen saver mode)
let bankSaveAt = 0;
function addScore(n) {
    if (AUTO) return;
    score += n; bank += n;
    if (clock - bankSaveAt > 2) { bankSaveAt = clock; store('ps_bank', String(bank)); }
    updateScore();
}
function addSuspicion(n) { if (!protest) suspicion = clamp(suspicion + n, 0, 100); }

function unlock(id) {
    stat('combo');   // every chain reaction counts toward the daily card, new or not
    if (AUTO) { if (Math.random() < 0.5) news(id); return; }
    if (found.has(id)) { if (Math.random() < 0.25) news(id); return; }
    news(id);
    found.add(id);
    store('ps_almanac', JSON.stringify([...found]));
    const a = ALMANAC.find(x => x[0] === id) || HOLIDAY_PRANKS.find(x => x[0] === id);
    const base = ALMANAC.filter(x => found.has(x[0])).length;
    toast('NEW PRANK! ' + a[1], HOLIDAY_PRANKS.includes(a) ? 'HOLIDAY PRANK!' : 'PRANK ALMANAC ' + base + ' / ' + ALMANAC.length);
    SFX.unlock();
    addScore(100);
}

let toastTimer = null;
function toast(big, small) {
    $('toast').innerHTML = '<div class="big">' + big + '</div><div class="small">' + small + '</div>';
    $('toast').classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.add('hidden'), 2600);
}

function sayP(p, text, time = 1.6) { p.say = text; p.sayT = time; }

// ---------- what each tool does ----------

const bodyY = p => p.swim ? p.y : p.y - (p.small ? 11 : 15);

function personAt(x, y, slack = 9) {
    let best = null, bd = 1e9;
    for (const p of people) {
        const d = dist(x, y, p.x, bodyY(p));
        if (d < (p.small ? 12 : 16) + slack && d < bd) { best = p; bd = d; }
    }
    return best;
}

const inPuddle = p => !p.swim && !p.onPier && p.x >= PUDDLE.x1 && p.x <= PUDDLE.x2 && p.y >= PUDDLE.y1 - 4;
const puddleWet = () => puddleT > 0 || liveRaining();

// The core shock. Returns true if it landed.
function shock(p, big = true) {
    // Pepper the dog is never shocked: she just barks and bolts
    if (p.dog) { word(p.x, p.y - 20, 'WOOF!'); p.tx = clamp(p.x + rnd(-60, 60), 160, R_EDGE); p.ty = 228; return false; }
    if (p.spun) return false;
    if (blocked(p, 'zap')) { fx.push({ k: 'arc', x1: p.x, y1: p.y - 40, x2: p.x, y2: p.y - 26, t: 0, life: 0.3 }); return false; }
    lastVictim = p; sucker(p);
    annoy(p, big ? 'shock' : 'snap');
    stat('zap');
    if (p.bootsT > 0) { word(p.x, p.y - 30, 'FZZT... BOOTS!', '#7fe3ff'); SFX.fizzle(); return false; }
    if (p.frozenT > 0) {
        p.frozenT = 0;
        particles(p.x, p.y - 15, 14, '#ffffff', 8, 30, 1.4);
        word(p.x, p.y - 34, 'HISSSS!', '#ffffff');
        unlock('thaw_shock');
    }
    const now = clock;
    if (p.zapLog.some(t => now - t < 3)) unlock('double');
    p.zapLog = p.zapLog.filter(t => now - t < 45).concat(now);
    if (p.zapLog.length >= 3 && p.bootsT <= 0) {
        // Zapped too often: they put on rubber boots for a while
        p.bootsT = 25;
        setTimeout(() => { sayP(p, 'RUBBER BOOTS ON!', 2); }, 1500);
    }
    p.zapT = big ? 2.4 : 1.2;
    p.zapFull = p.zapT;
    p.staticT = 0;
    p.angryT = 4;
    particles(p.x, p.y - 20, 8, '#3a3a3a', 6, 25, 1.6);
    addScore(big ? 10 : 6);
    if (active && active.id === 'shock') {
        active.data.hits = (active.data.hits || []).filter(h => now - h.t < 30).concat({ id: p.id, t: now });
        if (new Set(active.data.hits.map(h => h.id)).size >= 3) completeChallenge();
    }
    return true;
}

// Pranking someone who's gazing up at a rainbow
function sucker(p) { if (p && p.awe > 0) { p.awe = 0; word(p.x, p.y - 50, 'HEY! NO FAIR!', '#ff9ad0'); unlock('rainbow_bait'); } }

// Mosquitoes: the nearest person who isn't already scratching (Pepper just snaps at them)
function nearestForSwarm(s) {
    let best = null, bd = 90;
    for (const p of people) {
        if (p.dog || p.swim || p.spun || !visible(p) || s.bitten.has(p)) continue;
        const d = dist(s.x, s.y, p.x, bodyY(p));
        if (d < bd) { bd = d; best = p; }
    }
    return best;
}
function updateSwarms(dt) {
    swarms.forEach(s => {
        s.t += dt;
        if (!s.target || s.target.swim || s.target.spun || !visible(s.target)) s.target = nearestForSwarm(s);
        const tx = s.target ? s.target.x : s.x + Math.sin(s.t * 2) * 10, ty = s.target ? bodyY(s.target) - 4 : s.y;
        const d = dist(s.x, s.y, tx, ty);
        if (d > 2) { s.x += (tx - s.x) / d * Math.min(d, 45 * dt); s.y += (ty - s.y) / d * Math.min(d, 45 * dt); }
        s.biteIn -= dt;
        if (s.target && d < 8 && s.biteIn <= 0) {
            const p = s.target;
            s.biteIn = 1.1;
            if (blocked(p, 'mosquito')) { s.bitten.add(p); s.target = null; return; }
            p.itchT = 8; p.bites = Math.min(6, (p.bites || 0) + 1);
            word(p.x + rnd(-6, 6), p.y - 34, pick(['BZZT!', 'OW!', 'SLAP!', 'ITCHY!']), '#ff9a9a'); SFX.slap();
            annoy(p, 'itch'); stat('bite'); sucker(p); lastVictim = p; addScore(5);
            if (Math.random() < 0.5) sayP(p, pick(['GET AWAY!', 'SKEETERS!', 'I\'M BEING EATEN ALIVE!', 'SHOO! SHOO!']), 1.6);
            // After a couple of bites they move on to someone new
            if (p.bites >= 2 || Math.random() < 0.4) { s.bitten.add(p); s.target = nearestForSwarm(s); }
            if (s.bitten.size >= 3) unlock('swat_team');
        }
        // Pepper snaps at a swarm that comes close
        const dog = P('pepper');
        if (dist(s.x, s.y, dog.x, dog.y - 8) < 14 && Math.random() < dt * 2) { word(dog.x, dog.y - 20, 'SNAP!'); SFX.woof(); }
    });
    swarms = swarms.filter(s => s.t < s.life);
}

// Rainbows: drag across the sky. Folks underneath stop and stare, calm down a little, and go looking for the gold.
function paintRainbow(x1, y1, x2, y2) {
    if (Math.abs(x2 - x1) < 30) { x1 -= 50; x2 += 50; }
    const a = Math.min(x1, x2), b = Math.max(x1, x2), base = clamp(Math.max(y1, y2), 110, 224);
    const end = x2 >= x1 ? b : a;   // the end where the swipe finished gets the pot of gold
    rainbows.push({ x1: a, x2: b, y: base, t: 0, life: 12, pot: { x: end > LAGOON_END ? clamp(end, LANE_X1 + 10, LANE_X2 - 10) : clamp(end, WATER_X + 10, LAGOON_X - 10), y: base + 2, taken: base < 200 } });
    SFX.rainbow(); stat('rainbow');
    suspicion = clamp(suspicion - 10, 0, 100);
    if (protest && suspicion < 40) endProtest('A RAINBOW! THE PROTEST IS BREAKING UP!');
    people.forEach(p => {
        if (p.dog || p.swim || p.spun || p.frozenT > 0 || p.zapT > 0 || !visible(p) || p.x < a - 10 || p.x > b + 10) return;
        p.awe = 4; p.grump = Math.max(0, (p.grump || 0) - 15);
        sayP(p, pick(['OOOH, A RAINBOW!', 'WOW, LOOK!', 'SO PRETTY!', 'DOUBLE RAINBOW?!']), 2.2);
    });
    // Someone close to where it touches down goes digging for gold
    const near = base < 200 ? null : people.filter(p => !p.dog && !p.swim && !p.onPier && !p.spun && visible(p) && Math.abs(p.x - end) < 30)
        .sort((p, q) => Math.abs(p.x - end) - Math.abs(q.x - end))[0];
    if (near) {
        near.awe = 0; near.goldRun = rainbows[rainbows.length - 1];
        near.tx = clampWalk(near, end); near.ty = clamp(base + 2, 218, 232); near.wait = 2.5; near.activity = 'gold';
        sayP(near, 'IS THAT... GOLD?!', 2);
    }
    addScore(8);
}
function endProtest(msg) {
    protest = false;
    stat('protest');
    people.forEach(p => { p.grump = Math.max(0, (p.grump || 0) - 30); });
    chetSays(msg);
    people.forEach(p => { if (p.activity === 'protest') { p.activity = 'idle'; p.wait = rnd(0.5, 2); } });
}

// A tool's full cooldown: real rain halves Downpour's, and Quick Charge trims every tool's
function coolFor(t) {
    let c = t.cool * (1 - 0.12 * lv('quick'));
    if (t.id === 'downpour' && liveRaining()) c /= 2;   // real rain outside = rain bonus
    return c;
}

// Rain or hail over the ball field calls a rain delay
function rainOnField(x) {
    if (x < 615 || x > 795 || ball.delayT > 0) return;
    ball.delayT = 12;
    ['moe', 'junie', 'ace'].forEach(id => { const p = P(id); if (!p.swim && !p.spun) { p.tx = null; sayP(p, pick(['RAIN DELAY!', 'EVERYBODY IN!', 'AWW, MAN!'])); } });
    unlock('rain_delay'); addScore(15);
}

// Holiday-only pranks: each only works while that holiday's decorations are up
const FLAG = { x: 443, y: 166 };
const PIE_TABLE = { x: 398, y: 224 };
function holidayZap(x, y) {
    if (hol && hol.key === 'july4' && dist(x, y, FLAG.x, FLAG.y) < 18) {
        for (let i = 0; i < 5; i++) setTimeout(() => {
            const fx0 = FLAG.x + rnd(-90, 90), fy0 = rnd(50, 110), c = pick(['#ff3a3a', '#ffffff', '#5a8aff', '#ffe14a']);
            fx.push({ k: 'firework', x: fx0, y: fy0, c, t: 0, life: 1.2 }); SFX.pop();
        }, 250 + i * 380);
        word(FLAG.x, FLAG.y - 14, 'ZAP-TACULAR!', '#ff5a5a');
        unlock('zaptacular'); addScore(25);
        return true;
    }
    return false;
}

// Night: zapping near a porch light knocks it out for a while
function porchZap(x, y) {
    if (isDay() && !isDusk()) return;
    let hit = false;
    PORCH.forEach(([lx, ly], i) => { if (dist(x, y, lx, ly) < 40) { porchOff[i] = 22; hit = true; } });
    if (!hit) return;
    if (porchOff.filter(t => t > 0).length >= 3) unlock('lights_out');
    addScore(5);
}

function useTool(id, x, y, ex, ey) {
    if (protest && id !== 'sun' && id !== 'rainbow') { chetSays('THE TOWN IS PROTESTING! TRY SUNSHINE OR A RAINBOW...'); return; }
    if ((cooldown[id] || 0) > 0) return;
    const t = TOOLS.find(t => t.id === id);
    if (toolLocked(t)) { toast('TWISTER LOCKED', 'FIND ' + t.unlockAt + ' PRANKS IN THE ALMANAC TO UNLOCK IT'); return; }
    cooldown[id] = coolFor(t);
    toolUseTimes[id] = clock;
    if (BASIC_TOOLS.every(k => toolUseTimes[k] != null && clock - toolUseTimes[k] <= 20)) unlock('perfect_storm');
    checkForecast(id);
    addSuspicion(6);
    if (id !== 'zap') { townTool(id, x, y, ex, ey); laneTool(id, x, y, ex, ey); if (ev && ev.def.tool) ev.def.tool(id, x, y, ex, ey, ev.s); }

    if (id === 'zap') {
        // The kite string carries the charge down to Kip
        const kite = kitePos();
        if (kite && dist(x, y, kite.x, kite.y) < 16) {
            bolt(kite.x, kite.y); SFX.zap(); buzz(120);
            const kip = P('kip');
            fx.push({ k: 'string', x1: kite.x, y1: kite.y, x2: kip.x, y2: kip.y - 18, t: 0, life: 0.5 });
            if (shock(kip)) { word(kip.x, kip.y - 40, 'ZZZAP!'); unlock('kite'); }
            return;
        }
        // The drone fizzles out of the sky
        if (!drone.stuckT && !drone.downT && droneFlying() && dist(x, y, drone.x, drone.y) < 14) {
            bolt(drone.x, drone.y); SFX.zap();
            drone.downT = 6; particles(drone.x, drone.y, 10, '#555555', 4, 20, 1.5);
            word(drone.x, drone.y - 10, 'BZZT!'); sayP(P('reggie'), 'MY DRONE!!'); addScore(10);
            return;
        }
        // Zap a mosquito swarm out of the air
        const sw = swarms.find(s => dist(x, y, s.x, s.y) < 16);
        if (sw) {
            bolt(sw.x, sw.y); SFX.zap(); particles(sw.x, sw.y, 12, '#3a3a3a', 6, 10, 1);
            word(sw.x, sw.y - 12, 'CRACKLE!', '#7fe3ff');
            swarms = swarms.filter(s => s !== sw);
            unlock('bug_zapper'); addScore(15);
            return;
        }
        // A zap to the ball in mid-flight makes it zigzag
        if ((ball.phase === 'fly' || ball.phase === 'pitch') && dist(x, y, ball.x, ball.y) < 14) {
            bolt(ball.x, ball.y); SFX.zap();
            ball.phase = 'curve'; ball.t = 0;
            word(ball.x, ball.y - 12, 'ZIG-ZAG!');
            unlock('curveball'); addScore(15);
            return;
        }
        if (holidayZap(x, y)) { bolt(FLAG.x, FLAG.y); SFX.zap(); return; }
        porchZap(x, y);
        const target = personAt(x, y);
        if (ev && ev.def.zap && ev.def.zap(x, y, target, ev.s)) return;
        if (laneZap(x, y, target) || townZap(x, y, target)) return;
        // A generous target: anywhere on or just around the puddle
        const onPuddle = x >= PUDDLE.x1 - 10 && x <= PUDDLE.x2 + 10 && y >= PUDDLE.y1 - 14 && y <= PUDDLE.y2 + 12;
        if (puddleIce && onPuddle && !target) { bolt((PUDDLE.x1 + PUDDLE.x2) / 2, PUDDLE.y1 + 6); SFX.fizzle(); word((PUDDLE.x1 + PUDDLE.x2) / 2, PUDDLE.y1 - 20, 'IT\'S FROZEN SOLID!', '#bfefff'); return; }
        if (onPuddle && !target && !puddleWet()) {
            bolt((PUDDLE.x1 + PUDDLE.x2) / 2, PUDDLE.y1 + 6); SFX.fizzle();
            word((PUDDLE.x1 + PUDDLE.x2) / 2, PUDDLE.y1 - 20, 'IT\'S DRY! RAIN ON IT FIRST', '#7fe3ff');
            return;
        }
        if (!puddleIce && puddleWet() && (onPuddle || (target && inPuddle(target)))) {
            bolt((PUDDLE.x1 + PUDDLE.x2) / 2, PUDDLE.y1 + 6); SFX.zap(); buzz(200);
            // The water stays charged for a few seconds: anyone who walks in gets it too
            puddleZapT = 4;
            word((PUDDLE.x1 + PUDDLE.x2) / 2, PUDDLE.y1 - 22, 'CHARGED!', '#7fe3ff');
            const victims = people.filter(inPuddle);
            let landed = 0;
            victims.forEach(p => { p.puddleHit = clock; if (shock(p)) landed++; });
            if (landed) word((PUDDLE.x1 + PUDDLE.x2) / 2, PUDDLE.y1 - 40, landed > 1 ? 'MEGA ZAP!' : 'ZZZAP!');
            if (landed >= 2) {
                unlock('bus_buzz');
                addScore(30);
                if (active && active.id === 'rush') completeChallenge();
            }
            return;
        }
        bolt(x, target ? target.y - 16 : y); SFX.zap(); buzz(120);
        if (target && shock(target)) {
            word(target.x, target.y - 40, pick(['ZZZAP!', 'KRAK!', 'BZZZT!']));
            // Zap Power: the bolt arcs on to people standing close by
            const L = lv('zap');
            if (L) people.filter(o => o !== target && !o.dog && !o.swim && visible(o) && dist(o.x, o.y, target.x, target.y) < 18 * L + 10)
                .slice(0, L).forEach(o => {
                    fx.push({ k: 'arc', x1: target.x, y1: target.y - 16, x2: o.x, y2: o.y - 16, t: 0, life: 0.4 });
                    shock(o, false);
                });
        }
    } else if (id === 'static') {
        const p = personAt(x, y, 14);
        if (!p) { cooldown[id] = 0.3; return; }
        if (blocked(p, 'static')) return;
        annoy(p, 'snap');
        p.staticT = 9; p.staticAge = 0;
        SFX.pollen();
        word(p.x, p.y - 36, 'CRACKLE...', '#7fe3ff');
        sayP(p, 'WHY IS MY HAIR...?', 2);
        addScore(5);
    } else if (id === 'freeze') {
        SFX.freeze(); buzz(60);
        const R = 48 * (1 + 0.2 * lv('freeze'));
        fx.push({ k: 'ring', x, y, r: R - 3, color: '#bfefff', t: 0, life: 0.6 });
        particles(x, y, 30, '#ffffff', R - 8, 10, 1.2);
        const hit = people.filter(p => !p.swim && !p.dog && !p.spun && visible(p) && dist(x, y, p.x, bodyY(p)) < R && !blocked(p, 'freeze'));
        swarms = swarms.filter(s => { if (dist(x, y, s.x, s.y) < R) { word(s.x, s.y - 8, 'FROZEN BUGS!', '#bfefff'); particles(s.x, s.y, 6, '#ffffff', 4, 2, 1); return false; } return true; });
        if (hol && hol.key === 'xmas') {
            snowT = 14;
            word(x, y - 56, 'LET IT SNOW!', '#ffffff');
            unlock('white_christmas');
        }
        hit.forEach(p => {
            annoy(p, 'freeze'); stat('freeze'); lastVictim = p; sucker(p);
            p.frozenT = 4.5; p.zapT = 0;
            if (p.id === 'gus' && p.activity === 'fish') unlock('fish_stick');
            if (p.coneT > 0) { unlock('brain_freeze'); word(p.x, p.y - 44, 'BRAIN FREEZE!', '#bfefff'); }
            if (clock - p.heatedAt < 5) { unlock('sunburn_shiver'); word(p.x, p.y - 44, 'SIZZLE-BRRR!', '#ff9a6a'); p.heatT = 0; }
            addScore(10);
        });
        people.filter(p => p.dog && dist(x, y, p.x, bodyY(p)) < 48).forEach(p => { word(p.x, p.y - 20, 'YIP!'); p.tx = clamp(p.x + 50, 160, R_EDGE); });
        if (hit.length) word(x, y - 40, 'BRRRR!', '#bfefff');
        if (hit.length >= 3) unlock('mass_chill');
        if (hit.length >= 2 && active && active.id === 'cold') completeChallenge();
    } else if (id === 'downpour') {
        const p = personAt(x, y, 18);
        SFX.rain();
        const soak = q => {
            if (blocked(q, 'downpour')) return;
            clouds.push({ p: q, t: 0, life: 6 });
            sayP(q, pick(['OH COME ON!', 'NOT AGAIN!', 'I JUST GOT DRY!']), 2);
            annoy(q, 'soak'); lastVictim = q; sucker(q);
            if (q.id === 'mayor') stat('soak_mayor');
            rainOnField(q.x);
            if (q.id === 'mayor' && mayorSpeechT > 0) {
                unlock('soggy_speech');
                if (active && active.id === 'parade') completeChallenge();
            }
        };
        if (p && visible(p)) {
            soak(p);
            // Extra Clouds: the next nearest people get one too
            people.filter(o => o !== p && !o.swim && !o.dog && visible(o) && dist(o.x, o.y, p.x, p.y) < 70)
                .sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y)).slice(0, lv('rain')).forEach(soak);
        } else {
            clouds.push({ x, y, t: 0, life: 5 });
            rainOnField(x);
        }
        addScore(8);
    } else if (id === 'gust') {
        doGust(x, y, ex, ey);
    } else if (id === 'pollen') {
        SFX.pollen();
        particles(x, y, 40, '#ffe14a', 45, 6, 2);
        people.filter(p => !p.swim && !p.spun && visible(p) && dist(x, y, p.x, bodyY(p)) < 52 && !blocked(p, 'pollen')).forEach(p => {
            p.pollenT = 8; p.sneezeIn = rnd(0.8, 1.6); addScore(6); annoy(p, 'pollen');
        });
    } else if (id === 'heat') {
        SFX.heat();
        fx.push({ k: 'heat', x, y, t: 0, life: 1.6 });
        let tanned = 0;
        if (hol && hol.key === 'thanks' && dist(x, y, PIE_TABLE.x, PIE_TABLE.y) < 50 && pieSmokeT <= 0) {
            pieSmokeT = 12;
            word(PIE_TABLE.x, PIE_TABLE.y - 26, 'OVERBAKED!', '#ff9a3a');
            unlock('overbaked'); addScore(20);
        }
        people.filter(p => !p.swim && !p.spun && visible(p) && dist(x, y, p.x, bodyY(p)) < 55).forEach(p => {
            if (p.dog) { sayP(p, 'PANT PANT', 1.5); return; }
            if (blocked(p, 'heat')) return;
            annoy(p, 'heat'); stat('heat'); lastVictim = p;
            if (p.towel) tanned++;
            p.heatT = 9; p.heatedAt = clock; p.frozenT = 0;
            sayP(p, pick(['SO... HOT...', 'I\'M MELTING!', 'WHO TURNED UP THE SUN?!']), 2);
            if (p.coneT > 0) { p.coneT = 0; word(p.x, p.y - 30, 'SPLAT!', '#ff9ad0'); }
            addScore(8);
        });
        if (tanned >= 2) { word(x, y - 50, 'WELL DONE!', '#ff6a4a'); unlock('well_done'); }
        if (dist(x, y, SPOTS.cart.x, SPOTS.cart.y - 10) < 60 && cart.meltT <= 0) {
            cart.meltT = 12;
            word(SPOTS.cart.x, SPOTS.cart.y - 40, 'MELTDOWN!', '#ff9ad0');
            sayP(P('sal'), 'MY ROCKY ROAD!!', 2.5);
            unlock('meltdown');
            addScore(25);
            if (active && active.id === 'melt') completeChallenge();
        }
    } else if (id === 'hail') {
        SFX.hail();
        hailFalls.push({ x, y, t: 0, life: 2.5 });
        rainOnField(x);
        people.filter(p => !p.swim && !p.spun && visible(p) && dist(x, y, p.x, bodyY(p)) < 52).forEach(p => {
            if (p.dog) { word(p.x, p.y - 20, 'YIP!'); p.tx = clamp(p.x + (p.x < x ? -60 : 60), 160, LAGOON_X - 8); return; }
            if (p.frozenT > 0 || blocked(p, 'hail')) return;
            annoy(p, 'hail'); lastVictim = p; sucker(p);
            p.bonkT = 3;
            if (p.hatOff || p.hat === 'goggles') { unlock('bare_bonk'); word(p.x, p.y - 44, 'BONK! BONK!', '#ffffff'); }
            else word(p.x, p.y - 40, 'OW! OW!', '#ffffff');
            // Run for cover, away from the hail
            p.tx = clampWalk(p, p.x + (p.x < x ? -70 : 70)); p.ty = p.y; p.wait = 2;
            if (!p.onPier) p.activity = 'flee';
            addScore(8);
        });
        if (droneFlying() && !drone.stuckT && dist(x, y, drone.x, drone.y) < 55) { drone.downT = 4; word(drone.x, drone.y - 10, 'CLONK!'); sayP(P('reggie'), 'NOT THE PROPELLERS!'); }
    } else if (id === 'fog') {
        SFX.fog();
        fogBanks.push({ x, t: 0, life: 12 + 4 * lv('fog') });
        people.filter(p => !p.swim && !p.dog && !p.onPier && Math.abs(p.x - x) < 75).forEach(p => {
            annoy(p, 'fog');
            p.lostT = 9 + 3 * lv('fog'); p.tx = null; p.activity = 'lost';
            sayP(p, pick(['WHERE AM I?', 'HELLO?!', 'I CAN\'T SEE MY HAND!']), 2);
            addScore(6);
        });
        if (Math.abs(P('gus').x - x) < 90) sayP(P('gus'), 'FOG HORN TIME!', 2);
    } else if (id === 'mosquito') {
        SFX.mosquito();
        const p = personAt(x, y, 20);
        const target = p && visible(p) && !p.dog ? p : null;
        swarms.push({ x, y: y - 10, t: 0, life: 9, target, biteIn: 0.6, bitten: new Set() });
        word(x, y - 20, 'BZZZZ...', '#c8c8c8');
        addScore(6);
    } else if (id === 'rainbow') {
        paintRainbow(x, y, ex, ey);
    } else if (id === 'twister') {
        SFX.twister();
        const tl = x > LAGOON_END;   // a twister on Seaside Lane stays on the lane
        twister = { x: tl ? clamp(x, LANE_X1 + 10, LANE_X2 - 10) : clamp(x, WATER_X + 10, LAGOON_X - 10), lo: tl ? LANE_X1 + 6 : WATER_X + 6, hi: tl ? LANE_X2 - 6 : LAGOON_X - 6, y: 230, dir: x < 300 || (x > 480 && x < 640) ? 1 : -1, t: 0, life: 5.5, carried: [] };
        addScore(10);
    }
}

function doGust(x1, y1, x2, y2) {
    let dx = x2 - x1, dy = y2 - y1;
    let len = Math.hypot(dx, dy);
    if (len < 12) { dx = 1; dy = 0; len = 1; x2 = x1 + 60; y2 = y1; }
    const ux = dx / len, uy = dy / len;
    SFX.gust();
    fx.push({ k: 'gust', x1, y1, x2, y2, t: 0, life: 0.7 });
    windT = Math.max(windT, 12);
    // Distance from a point to the swipe line
    const near = (px, py, r) => {
        const t = clamp(((px - x1) * dx + (py - y1) * dy) / (len * len), 0, 1);
        return dist(px, py, x1 + dx * t, y1 + dy * t) < r;
    };
    if (droneFlying() && !drone.stuckT && near(drone.x, drone.y, 45)) {
        drone.stuckT = 10; drone.x = TREE.x + rnd(-8, 8); drone.y = TREE.y + rnd(-6, 6);
        word(TREE.x, TREE.y - 30, 'CRUNCH!'); sayP(P('reggie'), 'NO-GO! NO-GO!', 2.5);
        unlock('drone_tree'); addScore(15);
        if (active && active.id === 'grounded') completeChallenge();
    }
    // Gale Force: a wider, harder push
    const L = lv('gust'), reach = 42 * (1 + 0.25 * L), push = 110 * (1 + 0.3 * L);
    // Mosquitoes get blown off course and have to find someone new
    swarms.forEach(s => { if (near(s.x, s.y, reach + 10)) { s.x += ux * 90; s.y += uy * 30; s.target = null; word(s.x, s.y - 10, 'BZZ?!', '#c8c8c8'); } });
    // Marina boats drift off and bump into things
    boats.forEach(b => { if (near(b.x, b.y, 50)) { b.vx += ux * 150 * (1 + 0.3 * L); } });
    // The beach umbrella takes off
    if (parkUmbrella.flyT <= 0 && near(parkUmbrella.x, parkUmbrella.y + 10, 40)) {
        parkUmbrella.flyT = 6; parkUmbrella.vx = (ux || 1) * 70; parkUmbrella.vy = -60;
        word(parkUmbrella.x, parkUmbrella.y - 16, 'FWOOMP!', '#ffffff');
        sayP(P('hank'), 'MY SHADE!', 2);
        unlock('beach_blanket'); addScore(15);
    }
    // Halloween: porch pumpkins go bowling down the street
    if (hol && hol.key === 'halloween') pumpkins.forEach(k => {
        if (k.vx === 0 && near(k.x, k.y, 40)) { k.vx = (ux >= 0 ? 1 : -1) * 90; k.rolled = true; word(k.x, k.y - 10, 'ROLL!', '#ff9a2a'); unlock('pumpkin_bowling'); }
    });
    // Mardi Gras: beads blow off the balconies
    if (hol && hol.key === 'mardigras' && beads.length === 0 && Math.min(y1, y2) < 185 && Math.max(x1, x2) > 170 && Math.min(x1, x2) < 450) {
        for (let i = 0; i < 18; i++) beads.push({ x: rnd(180, 440), y: rnd(150, 165), vx: ux * rnd(30, 90), vy: rnd(-40, 0), c: pick(HOLIDAY_LOOK.mardigras.colors), t: 0 });
        word(310, 140, 'BEAD STORM!', '#ffd700');
        unlock('bead_storm'); addScore(20);
    }
    people.forEach(p => {
        if (p.swim || p.spun || p.frozenT > 0 || !visible(p) || !near(p.x, bodyY(p), reach)) return;
        if (p.dog) {   // Pepper just tumbles a bit, then shakes it off
            p.vx = ux * 60; p.downT = 1; word(p.x, p.y - 18, 'ARF!');
            return;
        }
        if (blocked(p, 'gust')) return;
        annoy(p, 'gust'); lastVictim = p; sucker(p);
        addScore(6);
        if (!p.hatOff && p.hat !== 'goggles' && p.hat !== 'none') {
            p.hatOff = true; stat('hats');
            hats.push({ owner: p, x: p.x, y: p.y - 28, vx: ux * 90 + rnd(-10, 10), vy: -60 + uy * 30, t: 0 });
            if (p.id === 'mayor') unlock('hat_trick');
        }
        if (p.onPier) {   // straight off the pier
            fallIn(p);
            return;
        }
        p.vx = ux * push;
        p.downT = 2;
        sayP(p, pick(['WHOA!', 'HEY!', 'MY HAT!']));
    });
}

function fallIn(p, lagoon) {
    if (p.spun || p.swim || p.skate) return;   // already airborne in a twister or in the water
    if (lagoon ? lagoonIce : bayIce) { startSkate(p, lagoon); return; }
    p.swim = { t: 0, fromPier: !!p.onPier, lagoon: !!lagoon };
    p.x = lagoon ? (p.lane ? LANE_X1 - 22 : LAGOON_X + 22) : p.onPier ? clamp(p.x - 20, 20, 140) : 120;
    if (p.tourney && clock < tourney.endsAt) { unlock('catch_of_the_day'); news('catch_of_the_day', p); }
    p.y = 214;
    p.downT = 0; p.vx = 0;
    p.wetT = 20;
    stat('bay'); annoy(p, 'soak'); lastVictim = p;
    particles(p.x, 212, 16, '#7fc8ff', 8, 40, 1);
    word(p.x, 190, 'SPLASH!', '#7fc8ff');
    SFX.splash();
    unlock('swim_lesson');
    if (p.id === 'bev') { unlock('lifeguard_down'); setTimeout(() => sayP(p, 'I\'M FINE! I\'M A LIFEGUARD!', 2.5), 800); }
    addScore(15);
}

// ---------- townsfolk moods and defenses ----------

// How much each kind of mischief annoys someone (out of 100)
const GRUMP = { shock: 15, snap: 10, freeze: 12, soak: 10, gust: 8, pollen: 6, heat: 8, hail: 10, fog: 5, twister: 15, itch: 7 };
// At 80 grumpiness a citizen breaks out a defense, which lasts until they calm down below 40
const DEFENSES = {
    mayor: { name: 'LIGHTNING ROD', blocks: ['zap', 'static'] }, gus: { name: 'BIG UMBRELLA', blocks: ['downpour', 'hail'] },
    dot: { name: 'WOOLLY SCARF', blocks: ['freeze'] }, kip: { name: 'BIKE HELMET', blocks: ['hail'] },
    reggie: { name: 'DUST MASK', blocks: ['pollen'] }, bev: { name: 'SPF 100', blocks: ['heat', 'mosquito'] },
    sal: { name: 'CART UMBRELLA', blocks: ['downpour', 'hail'] }, lorna: { name: 'BEACH HAT', blocks: ['heat', 'mosquito'] },
    hank: { name: 'BEACH HAT', blocks: ['heat', 'mosquito'] }, twyla: { name: 'BEACH HAT', blocks: ['heat', 'mosquito'] },
    moe: { name: 'RAIN JACKET', blocks: ['downpour'] }, junie: { name: 'RAIN JACKET', blocks: ['downpour'] }, ace: { name: 'RAIN JACKET', blocks: ['downpour'] },
    ola: { name: 'WADERS', blocks: ['downpour'] }, buck: { name: 'WADERS', blocks: ['downpour'] }
};
const GRUMBLES = {
    mayor: ['I\'LL HAVE THE SKY INVESTIGATED!', 'THIS IS AN OUTRAGE!', 'I\'M CALLING A TOWN MEETING!'],
    gus: ['FIFTY YEARS ON THIS PIER...', 'THE FISH ARE LAUGHING AT ME.', 'BAH!'],
    dot: ['MY POOR TOMATOES!', 'THE SKY IS BEING RUDE TODAY.', 'HMPH!'],
    kip: ['NOT FAIR!', 'I\'M TELLING MOM!', 'THE SKY IS A BULLY!'],
    reggie: ['THIS IS NOT SAFE FLYING WEATHER!', 'FILING A COMPLAINT!', 'NO-GO! ALL DAY!'],
    bev: ['THIS IS A NO-WEATHER ZONE!', 'TWEEEET! KNOCK IT OFF!'],
    sal: ['WHO WANTS SOUP? NOBODY!', 'BAD FOR BUSINESS!']
};
const grumbleFor = p => GRUMBLES[p.id] || ['UGH, THIS WEATHER!', 'WHY ME?!', 'I WANT A REFUND!'];

function annoy(p, kind) {
    if (!p || p.dog) return;
    p.grump = clamp((p.grump || 0) + (GRUMP[kind] || 6), 0, 100);
    if (p.park) stat('park');
    if (p.grump >= 80 && !p.defense && DEFENSES[p.id]) {
        p.defense = DEFENSES[p.id];
        setTimeout(() => sayP(p, 'THAT\'S IT! ' + p.defense.name + '!', 2.2), 1200);
        news('defense', p);
    } else if (p.grump > 50 && Math.random() < 0.35) {
        setTimeout(() => sayP(p, pick(grumbleFor(p)), 2), 1600);
    }
}

// True (and a "BLOCKED" notice) if this person's defense stops this tool
function blocked(p, toolId) {
    if (!p || !p.defense || !p.defense.blocks.includes(toolId)) return false;
    word(p.x, p.y - 44, 'BLOCKED! ' + p.defense.name, '#7fe3ff');
    SFX.fizzle();
    return true;
}

// ---------- Mischief bank and the upgrades shop ----------

let bank = AUTO ? 0 : Number(store('ps_bank') || 0);
const UPGRADES = [
    { id: 'zap', name: 'ZAP POWER', desc: 'ZAPS ARC TO PEOPLE NEARBY', cost: [300, 800, 2000] },
    { id: 'freeze', name: 'BIG FREEZE', desc: 'WIDER FREEZE BLASTS', cost: [250, 700, 1800] },
    { id: 'fog', name: 'THICK FOG', desc: 'FOG LASTS LONGER', cost: [200, 600, 1500] },
    { id: 'rain', name: 'EXTRA CLOUDS', desc: 'DOWNPOUR ALSO SOAKS THE NEXT NEAREST PERSON', cost: [500, 1500] },
    { id: 'gust', name: 'GALE FORCE', desc: 'GUSTS PUSH HARDER AND WIDER', cost: [250, 700, 1800] },
    { id: 'quick', name: 'QUICK CHARGE', desc: 'SHORTER COOLDOWNS FOR EVERY TOOL', cost: [400, 1000, 2500] }
];
let upg = JSON.parse(store('ps_upg') || '{}');
const lv = id => AUTO ? 1 : (upg[id] || 0);

function buy(id) {
    const u = UPGRADES.find(u => u.id === id);
    const level = upg[id] || 0;
    if (level >= u.cost.length || bank < u.cost[level]) return;
    bank -= u.cost[level];
    upg[id] = level + 1;
    store('ps_upg', JSON.stringify(upg)); store('ps_bank', String(bank));
    SFX.coin();
    toast('UPGRADE BOUGHT!', u.name + ' LEVEL ' + upg[id]);
    updateScore();
}

function updateScore() { $('score').textContent = 'MISCHIEF ' + score + '  ·  BANK ' + bank; }

// ---------- Daily Forecast Card ----------

const DAILY_POOL = [
    { id: 'zap5', text: 'ZAP 5 TOWNSFOLK', stat: 'zap', n: 5 },
    { id: 'freeze4', text: 'FREEZE 4 TOWNSFOLK', stat: 'freeze', n: 4 },
    { id: 'mayor2', text: 'SOAK THE MAYOR TWICE', stat: 'soak_mayor', n: 2 },
    { id: 'chet2', text: 'MAKE CHET WRONG TWICE', stat: 'chet_wrong', n: 2 },
    { id: 'bay2', text: 'SEND 2 PEOPLE SWIMMING', stat: 'bay', n: 2 },
    { id: 'hats4', text: 'KNOCK OFF 4 HATS', stat: 'hats', n: 4 },
    { id: 'combo3', text: 'PULL OFF 3 CHAIN REACTIONS', stat: 'combo', n: 3 },
    { id: 'sneeze6', text: 'CAUSE 6 SNEEZES', stat: 'sneeze', n: 6 },
    { id: 'heat3', text: 'HEAT WAVE 3 PEOPLE', stat: 'heat', n: 3 },
    { id: 'park3', text: 'PRANK 3 PEOPLE IN SHORELINE PARK', stat: 'park', n: 3 },
    { id: 'fetch1', text: 'GET PEPPER TO FETCH A HAT', stat: 'fetch', n: 1 },
    { id: 'protest1', text: 'CALM DOWN A PROTEST', stat: 'protest', n: 1 },
    { id: 'bite4', text: 'GET 4 MOSQUITO BITES', stat: 'bite', n: 4 },
    { id: 'rainbow2', text: 'PAINT 2 RAINBOWS', stat: 'rainbow', n: 2 }
];
const dayKey = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();

// Today's three goals: the same all day, different tomorrow
function dailyGoals() {
    const key = dayKey(new Date());
    let seed = 0;
    for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const pool = DAILY_POOL.slice(), out = [];
    while (out.length < 3) { seed = (seed * 1103515245 + 12345) >>> 0; out.push(pool.splice(seed % pool.length, 1)[0]); }
    return out;
}
let daily = JSON.parse(store('ps_daily') || '{}');
if (daily.day !== dayKey(new Date())) daily = { day: dayKey(new Date()), prog: {}, done: [], paid: false };
let streak = JSON.parse(store('ps_streak') || '{"count":0,"last":""}');

function stat(name, n = 1) {
    if (AUTO) return;
    if (daily.day !== dayKey(new Date())) daily = { day: dayKey(new Date()), prog: {}, done: [], paid: false };
    for (const g of dailyGoals()) {
        if (g.stat !== name || daily.done.includes(g.id)) continue;
        daily.prog[g.id] = (daily.prog[g.id] || 0) + n;
        if (daily.prog[g.id] >= g.n) {
            daily.done.push(g.id);
            toast('DAILY GOAL DONE!', g.text + '  (' + daily.done.length + ' / 3)');
            SFX.coin();
            addScore(150);
        }
    }
    if (daily.done.length === 3 && !daily.paid) {
        daily.paid = true;
        const y = new Date(); y.setDate(y.getDate() - 1);
        streak.count = streak.last === dayKey(y) ? streak.count + 1 : 1;
        streak.last = daily.day;
        store('ps_streak', JSON.stringify(streak));
        const bonus = 250 + 100 * Math.min(streak.count, 10);
        setTimeout(() => toast('DAILY CARD COMPLETE!', 'STREAK: ' + streak.count + ' DAY' + (streak.count > 1 ? 'S' : '') + '  ·  +' + bonus + ' BONUS'), 2800);
        addScore(bonus);
    }
    store('ps_daily', JSON.stringify(daily));
    updateDailyBadge();
}

function updateDailyBadge() { $('dailyBadge').textContent = 'DAILY ' + daily.done.length + '/3  ·  STREAK ' + streak.count; }

// ---------- Bayside News (Chet's headlines) and the scrapbook ----------

const NEWS = {
    bus_buzz: ['COMMUTERS GET A JOLT AT THE BUS STOP', 'BUS STOP PUDDLE DECLARED "SPICY"'],
    handshake: ['HANDSHAKE ENDS IN SPARKS, HURT FEELINGS', '{n} NOW FIST-BUMPS ONLY'],
    fish_stick: ['{n} FROZEN SOLID MID-CAST, FISH UNIMPRESSED', 'LOCAL ANGLER BECOMES ICE SCULPTURE'],
    kite: ['KITE FLIGHT ENDS WITH SHOCKING TWIST', '{n} RETIRES FROM KITE FLYING AT AGE 9'],
    drone_tree: ['DRONE SPOTTED NESTING IN OAK TREE', 'OAK TREE NOW OWNS A DRONE'],
    hat_trick: ['MAYOR\'S HAT LAST SEEN HEADING FOR ALABAMA', 'TOP HAT GOES MISSING, MAYOR GOES BALD'],
    sneeze_domino: ['SNEEZE CAUSES HAT-LOSS CHAIN REACTION', 'ALLERGY SEASON GETS PERSONAL'],
    soggy_speech: ['MAYOR\'S SPEECH WATERED DOWN, LITERALLY', 'RAIN CLOUD HECKLES MAYOR'],
    watering_can: ['GARDENER SHOCKED BY OWN WATERING CAN', 'TOMATOES WITNESS ELECTRIFYING EVENT'],
    thaw_shock: ['FROZEN RESIDENT THAWED THE HARD WAY', '{n} STEAMED, BOTH WAYS'],
    swim_lesson: ['{n} TAKES UNPLANNED SWIM', 'BAYSIDE BAY GAINS ONE (1) SWIMMER'],
    double: ['{n} ZAPPED TWICE, CALLS IT "A LOT"', 'LIGHTNING STRIKES TWICE, SCIENTISTS CONFUSED'],
    mass_chill: ['FLASH FREEZE TURNS STREET INTO SCULPTURE GARDEN', 'THREE RESIDENTS CHILLING, NOT BY CHOICE'],
    wrong_again: ['LOCAL WEATHERMAN WRONG AGAIN', 'FORECAST: CHET. ACCURACY: ZERO.'],
    perfect_storm: ['ALL WEATHER HAPPENS AT ONCE, TOWN BAFFLED', 'METEOROLOGISTS CALL IT "A LOT OF WEATHER"'],
    electric_slide: ['{n} WALKS INTO PUDDLE, DOES NEW DANCE', 'BUS STOP PUDDLE STRIKES AGAIN'],
    lifeguard_down: ['LIFEGUARD NEEDS LIFEGUARD', '{n}: "I MEANT TO DO THAT"'],
    fetch: ['GOOD DOG RETURNS HAT, TOWN WEEPS WITH JOY', 'PEPPER NAMED PET OF THE YEAR'],
    meltdown: ['ICE CREAM CART MELTS, ROCKY ROAD NOW A RIVER', 'SAL DECLARES SOUP OF THE DAY'],
    brain_freeze: ['RESIDENT GETS WORLD\'S WORST BRAIN FREEZE', '{n} FROZEN MID-LICK'],
    sunburn_shiver: ['{n} SUNBURNED AND FROZEN IN 5 SECONDS FLAT', 'HOT THEN COLD: A LOCAL STORY'],
    bare_bonk: ['HAIL TARGETS THE HATLESS', '{n} BUYS A HELMET'],
    fog_bump: ['FOG CAUSES TWO-PERSON PILEUP', 'RESIDENTS INTRODUCE THEMSELVES BY BONKING'],
    twister_toss: ['{n} TAKES SURPRISE TWISTER RIDE, GIVES IT 2 STARS', 'TINY TORNADO TOURS TOWN'],
    well_done: ['SUNBATHERS COOKED TO WELL DONE', 'BEACH DAY TURNS INTO BBQ'],
    beach_blanket: ['BEACH UMBRELLA FLEES SHORELINE PARK', 'UMBRELLA SEEKS NEW LIFE ELSEWHERE'],
    rain_delay: ['BALL GAME CALLED FOR "VERY TARGETED RAIN"', 'RAIN DELAY AT SHORELINE PARK'],
    curveball: ['PITCHER THROWS ELECTRIC CURVEBALL, DENIES IT', 'BALL ZIGZAGS, PHYSICS FILES COMPLAINT'],
    bumper_boats: ['MARINA BECOMES BUMPER BOAT ARENA', 'BOATS COLLIDE, BLAME THE WIND'],
    lights_out: ['PORCH LIGHTS GO DARK ACROSS BAYSIDE', 'POWER COMPANY BLAMES "SOMEONE UPSTAIRS"'],
    catch_of_the_day: ['ANGLER CATCHES THE BAY, NO FISH', 'TOURNAMENT CONTESTANT GOES IN AFTER THE FISH'],
    pumpkin_bowling: ['PUMPKINS ROLL DOWN MAIN STREET, STRIKE!', 'HALLOWEEN DECOR GOES BOWLING'],
    white_christmas: ['IT\'S SNOWING IN FLORIDA. NOBODY KNOWS WHAT TO DO.', 'SNOW HITS BAYSIDE, TOWN PANICS JOYFULLY'],
    zaptacular: ['FLAGPOLE PUTS ON SURPRISE FIREWORKS SHOW', 'LIGHTNING DOES THE FIREWORKS THIS YEAR'],
    bead_storm: ['MARDI GRAS BEADS RAIN FROM THE SKY', 'BEAD SHORTAGE AFTER FREAK WIND'],
    overbaked: ['PIE TABLE OVERBAKED, PIES NOW CHARCOAL', 'THANKSGIVING PIES COOKED BY THE SKY'],
    bug_zapper: ['SKY ZAPS MOSQUITOES, TOWN SAYS THANKS (FOR ONCE)', 'BUG SWARM GOES OUT WITH A CRACKLE'],
    swat_team: ['MOSQUITO SWARM TOURS BAYSIDE, BITES EVERYONE', 'CALAMINE LOTION SELLS OUT'],
    rainbow_bait: ['{n} DISTRACTED BY RAINBOW, REGRETS IT', 'RAINBOW USED AS BAIT, AUTHORITIES SAY'],
    fools_gold: ['{n} DIGS AT END OF RAINBOW, FINDS DIRT', 'NO GOLD AT RAINBOW\'S END, RESIDENT REPORTS'],
    skating_rink: ['{n} TAKES UP FIGURE SKATING, UNWILLINGLY', 'BAY FREEZES, RESIDENT SLIDES ACROSS IT'],
    black_ice: ['BUS STOP PUDDLE NOW AN ICE RINK', '{n} DOES A TRIPLE SPIN AT THE BUS STOP'],
    icicle_drop: ['ICICLES FALL ON {n}, IN FLORIDA', 'AWNING ICICLES CLAIM A HAT'],
    ice_sculpture: ['FOUNTAIN FREEZES MID-SPLASH, CALLED "ART"', 'TOWN FOUNTAIN NOW AN ICE SCULPTURE'],
    fire_drill: ['FIRE TRUCK RACES DOWN MAIN STREET', 'LIGHTNING STARTS SMALL FIRE, TRUCK SAVES THE DAY'],
    five_alarm: ['THREE SMALL FIRES AT ONCE, FIRE CHIEF NEEDS A NAP', 'FIRE TRUCK WORKING OVERTIME'],
    rain_check: ['RAIN PUTS OUT FIRE BEFORE TRUCK ARRIVES', 'FIRE TRUCK SHOWS UP, NOTHING TO DO'],
    typo: ['SHOP SIGN SPELLS GIBBERISH', 'LOCAL SIGN HAS A BAD DAY'],
    leaky_tower: ['WATER TOWER SPRINGS A LEAK', 'FREE SHOWERS ON MAIN STREET'],
    car_alarm: ['MAYOR SPRINTS TO CAR IN BATHROBE', 'CAR ALARM WAKES WHOLE TOWN'],
    scramble: ['SCOREBOARD SAYS 88 TO -3, PLAYERS PROTEST', 'BALL GAME SCORE CANNOT BE TRUSTED'],
    flash_flood: ['MAIN STREET BECOMES A RIVER', 'KIP DECLARES FLOOD "THE BEST DAY EVER"'],
    apple_cart: ['HAIL KNOCKS FRUIT DOWN MAIN STREET', 'ORANGES ON THE LOOSE'],
    downspout: ['{n} SOAKED BY OVERFLOWING GUTTER', 'GUTTERS FAIL, RESIDENTS DON\'T'],
    laundry_day: ['{n} WEARS SOMEONE ELSE\'S SOCK AS A HAT', 'LAUNDRY TAKES FLIGHT AT SHORELINE PARK'],
    trash_talk: ['TRASH CAN BLOWN OVER, LID STILL ROLLING', 'WIND TAKES OUT THE TRASH'],
    inside_out: ['MARKET AWNING TURNED INSIDE OUT', 'MARKET AWNING TRIES TO FLY AWAY'],
    wilted: ['DOT\'S GARDEN WILTS IN SURPRISE HEAT', 'TOMATOES DECLARE IT "TOO HOT"'],
    popcorn: ['SNACK SHACK POPCORN RAINS ON BALL GAME', 'IT\'S RAINING POPCORN, PLAYERS NOT COMPLAINING'],
    bee_line: ['BEES CHASE {n} THROUGH TOWN', 'GARDEN BLOOMS, BEES GET IDEAS'],
    night_light: ['CAFE BUG ZAPPER HAS A BIG NIGHT', 'MOSQUITOES FLY INTO THE LIGHT'],
    snowman: ['SNOWMAN MELTS IN SURPRISE HEAT WAVE', 'KIP HOLDS FUNERAL FOR SNOWMAN'],
    special_delivery: ['MAILBOX EXPLODES WITH LETTERS ON SEASIDE LANE', 'OPAL\'S MAIL DELIVERED... EVERYWHERE'],
    loop_de_loop: ['{n} SWINGS ALL THE WAY AROUND', 'SWING SET GOES FULL CIRCLE'],
    frozen_sprinkler: ['LAWN SPRINKLER FREEZES MID-SPRAY', 'SEASIDE LANE GETS AN ICE SCULPTURE'],
    grand_finale: ['LIGHTNING JOINS FIREWORKS SHOW', 'BEST FIREWORKS FINALE IN BAYSIDE HISTORY'],
    damp_squib: ['FIREWORKS FESTIVAL FIZZLES IN RAIN', 'SOGGY FIREWORKS, SADDER CROWD'],
    crab_pinch: ['CRABS PINCH THEIR WAY UP MAIN STREET', 'TOES NOT SAFE IN BAYSIDE'],
    crab_cannon: ['WIND FLINGS CRABS BACK INTO THE BAY', 'CRABS GO FLYING, LITERALLY'],
    snack_attack: ['SEAGULLS ON A SNACK-STEALING SPREE', 'HOLD ONTO YOUR HATS: GULLS'],
    squawk: ['SEAGULL ZAPPED, LEAVES IN A HURRY', 'GULL GETS A SHOCK, KEEPS FEATHERS'],
    close_encounter: ['UFO ZAPPED, FLEES BAYSIDE', 'CHET: "I SAW NOTHING. NOTHING!"'],
    icebound: ['PIRATE SHIP FROZEN IN THE BAY', 'PIRATES DISCOVER FLORIDA HAS ICE'],
    white_flag: ['PIRATES SURRENDER TO THE SKY', 'PIRATE SHIP RAISES WHITE FLAG'],
    frozen_derby: ['FISHING DERBY GOES ON ICE', 'ANGLERS SWITCH TO ICE FISHING MID-CONTEST'],
    wipeout: ['MONSTER WAVE WIPES OUT SURF CONTEST', 'SURFERS WIPE OUT, JUDGES GIVE 10s'],
    frozen_wave: ['SURFERS FROZEN MID-WAVE', 'SURF CONTEST CANCELED: BAY IS ICE'],
    riptide: ['{n} SWEPT AWAY BY STORM SURGE', 'FLOOD WATERS GIVE {n} A FREE SWIM'],
    beware_of_dog: ['BISCUIT THE DOG CHASES {n} DOWN SEASIDE LANE', 'LANE DOG WAKES UP GRUMPY'],
    wet_dog: ['WET DOG SHAKES OFF ON NEIGHBORS', 'BISCUIT\'S BATH BECOMES EVERYONE\'S BATH'],
    gnome_tipping: ['GARDEN GNOME TOPPLED BY WIND', 'GERALD THE GNOME TAKES A TUMBLE'],
    gnome_alone: ['RESIDENT SWEARS GARDEN GNOME MOVED', 'GNOME SPOTTED WALKING, DENIES IT'],
    off_her_rocker: ['OPAL BLOWN OFF HER ROCKING CHAIR', 'PORCH ROCKER TIPS IN FREAK GUST'],
    chimney_sweep: ['CHIMNEY PUFFS SOOT ON SEASIDE LANE', 'RESIDENTS COVERED IN SOOT, BLAME SKY'],
    tiny_rink: ['KIDDIE POOL FREEZES INTO ICE RINK', 'TWINS GO SKATING IN JULY... OR WHENEVER'],
    dry_spell: ['KIDDIE POOL EVAPORATES', 'TWINS LEFT WITH AN EMPTY POOL'],
    weathervane: ['LIGHTNING STRIKES WEATHERVANE', 'WEATHERVANE SPINS LIKE A TOP'],
    spooky_fog: ['FOG SPOOKS TRICK-OR-TREATERS', 'SEASIDE LANE: TOO SPOOKY'],
    unmasked: ['LITTLE GHOST UNMASKED BY WIND', 'HALLOWEEN GHOST REVEALED AS {n}'],
    soggy_sleigh: ['SANTA\'S SLEIGH GETS SOAKED', 'SOGGY SANTA WAVES ANYWAY'],
    cold_feet: ['MARCHING BAND FREEZES MID-STEP', 'PARADE BAND GETS COLD FEET'],
    balloon_escape: ['PARADE BALLOON FLOATS OFF TO SEA', 'SNOWMAN BALLOON LAST SEEN OVER ALABAMA'],
    spin_cycle: ['FERRIS WHEEL GOES HAYWIRE', 'CARNIVAL RIDE BECOMES SPIN CYCLE'],
    sticky_situation: ['COTTON CANDY MELTS IN HEAT WAVE', 'CARNIVAL GOERS STUCK TO THEIR SNACKS'],
    defense: ['{n} FIGHTS BACK WITH NEW GEAR', '{n}: "THE SKY WON\'T GET ME TWICE"'],
    protest: ['TOWN PROTESTS THE WEATHER, WEATHER UNMOVED', 'RESIDENTS DEMAND A NEW SKY'],
    tourney: ['FISHING TOURNAMENT BEGINS ON THE PIER', 'ANGLERS GATHER FOR DUSK TOURNAMENT']
};
let lastNewsAt = -99;
let lastVictim = null;
let scrapbook = JSON.parse(store('ps_news') || '[]');

function news(key, p) {
    const lines = NEWS[key];
    if (!lines || clock - lastNewsAt < 10) return;
    lastNewsAt = clock;
    const who = p || lastVictim;
    const h = pick(lines).replace('{n}', who ? who.name : 'LOCAL RESIDENT');
    chetSays('BREAKING: ' + h, true);
    if (AUTO) return;
    const d = new Date();
    scrapbook.unshift({ d: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase() + ' ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), h });
    scrapbook = scrapbook.slice(0, 60);
    store('ps_news', JSON.stringify(scrapbook));
}

// ---------- holidays (the same 12 as Retro Weather; decorations start 14 days ahead) ----------

function dayNo(y, m, d) { return Math.round(Date.UTC(y, m, d) / 86400000); }
function easterDate(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
}
function holidayDates(y) {
    const ea = easterDate(y), e = dayNo(y, ea.getMonth(), ea.getDate());
    const nth = (mo, wd, n) => 1 + (wd - new Date(y, mo, 1).getDay() + 7) % 7 + (n - 1) * 7;
    const lastMon = mo => { const last = new Date(y, mo + 1, 0); return last.getDate() - (last.getDay() + 6) % 7; };
    return {
        newyear: dayNo(y, 0, 1), mardigras: e - 47, valentine: dayNo(y, 1, 14), stpat: dayNo(y, 2, 17), easter: e,
        memorial: dayNo(y, 4, lastMon(4)), july4: dayNo(y, 6, 4), labor: dayNo(y, 8, nth(8, 1, 1)),
        halloween: dayNo(y, 9, 31), veterans: dayNo(y, 10, 11), thanks: dayNo(y, 10, nth(10, 4, 4)), xmas: dayNo(y, 11, 25)
    };
}
const HOLIDAY_LOOK = {
    newyear: { name: 'NEW YEAR\'S', colors: ['#ffd700', '#c0c0c0', '#1a1a3a'] }, mardigras: { name: 'MARDI GRAS', colors: ['#7a2ac8', '#2ac85a', '#ffd700'] },
    valentine: { name: 'VALENTINE\'S DAY', colors: ['#ff5a8a', '#ffffff', '#c8001a'] }, stpat: { name: 'ST. PATRICK\'S DAY', colors: ['#2ac85a', '#ffffff', '#ffa02a'] },
    easter: { name: 'EASTER', colors: ['#ffb0e0', '#b0e0ff', '#fff0a0'] }, memorial: { name: 'MEMORIAL DAY', colors: ['#c8001a', '#ffffff', '#1a3ac8'] },
    july4: { name: 'THE FOURTH', colors: ['#c8001a', '#ffffff', '#1a3ac8'] }, labor: { name: 'LABOR DAY', colors: ['#3a6ad0', '#ffd23a', '#ffffff'] },
    halloween: { name: 'HALLOWEEN', colors: ['#ff7a00', '#1a1a1a', '#9a3ac8'] }, veterans: { name: 'VETERANS DAY', colors: ['#c8001a', '#ffffff', '#1a3ac8'] },
    thanks: { name: 'THANKSGIVING', colors: ['#c86a1a', '#ffd23a', '#8a3a1a'] }, xmas: { name: 'CHRISTMAS', colors: ['#c8001a', '#2ac85a', '#ffd700'] }
};
function holiday() {
    const d = today(), t = dayNo(d.getFullYear(), d.getMonth(), d.getDate());
    let best = null;
    for (const y of [d.getFullYear(), d.getFullYear() + 1]) {
        const dates = holidayDates(y);
        for (const k in dates) { const left = dates[k] - t; if (left >= 0 && left <= 14 && (!best || left < best.left)) best = { key: k, left }; }
    }
    return best;
}
let hol = holiday();
let pumpkins = [190, 258, 346].map(x => ({ x, home: x, y: 232, vx: 0, rolled: false }));
let beads = [];      // Mardi Gras beads in flight
let snowT = 0;       // Christmas snowfall
let pieSmokeT = 0;   // Thanksgiving: overbaked pies

// ---------- night: porch lights and fireflies ----------

const PORCH = [[197, 186], [231, 186], [264, 186], [353, 186], [389, 186], [429, 186]];   // beside each door
let porchOff = PORCH.map(() => 0);   // seconds each porch light stays dark

// ---------- Chet's forecasts ----------

function checkForecast(toolId) {
    if (!chet.forecast || chet.wrong) return;
    if (!chet.forecast.breaks.includes(toolId)) return;
    chet.wrong = true;
    chet.wrongCount++;
    stat('chet_wrong');
    chetSays(pick(PANIC), true);
    unlock('wrong_again');
    addScore(20);
    if (active && active.id === 'chet3') {
        active.data.n = (active.data.n || 0) + 1;
        updateChallengeBar();
        if (active.data.n >= 3) completeChallenge();
    }
}

function nextForecast() {
    chet.forecast = pick(FORECASTS);
    chet.wrong = false;
    chetSays(chet.forecast.say);
}

// ---------- challenges ----------

function startChallenge(id) {
    active = { id, start: clock, data: {} };
    updateChallengeBar();
    closePanel();
}

function updateChallengeBar() {
    const bar = $('challengeBar');
    if (!active) { bar.classList.add('hidden'); return; }
    const c = CHALLENGES.find(c => c.id === active.id);
    let extra = '';
    if (active.id === 'chet3') extra = '  (' + (active.data.n || 0) + ' / 3)';
    bar.textContent = 'CHALLENGE: ' + c.name + ' - ' + c.goal + extra;
    bar.classList.remove('hidden');
}

function completeChallenge() {
    const c = CHALLENGES.find(c => c.id === active.id);
    const secs = clock - active.start;
    const s = secs <= 60 ? 3 : secs <= 150 ? 2 : 1;
    if ((stars[c.id] || 0) < s) { stars[c.id] = s; store('ps_stars', JSON.stringify(stars)); }
    toast('CHALLENGE COMPLETE!', c.name + '  ' + '★'.repeat(s) + '☆'.repeat(3 - s) + '  (' + Math.round(secs) + ' SEC)');
    SFX.unlock();
    addScore(100 * s);
    active = null;
    updateChallengeBar();
}

// ---------- suspicion and protests ----------

function sunshine() {
    if (sunCool > 0) return;
    sunCool = 2;
    audioStart();
    SFX.sun();
    suspicion = clamp(suspicion - 25, 0, 100);
    clouds = [];
    townThaw();
    people.forEach(p => { p.frozenT = 0; p.pollenT = 0; });
    fx.push({ k: 'sun', t: 0, life: 1.2 });
    people.forEach(p => { if (!p.swim) sayP(p, pick(['AHHH, NICE.', 'NOW THAT\'S WEATHER.', 'FINALLY!']), 1.5); });
    if (protest && suspicion < 40) endProtest('THE PROTEST IS BREAKING UP. SUNSHINE SAVES THE DAY!');
}

function startProtest() {
    protest = true;
    SFX.protest();
    lastNewsAt = -99; news('protest');
    if (!AUTO) toast('THE TOWN IS FED UP!', 'TAP SUNSHINE TO CALM THEM DOWN');
    // Downtown folks march at the gazebo end of Main Street; the park crowd protests by the ball field
    let n = 0, m = 0, l = 0;
    people.forEach(p => {
        if (p.onPier || p.swim || p.dog || !visible(p)) return;
        p.activity = 'protest'; p.ty = 226;
        p.tx = p.lane ? 1110 + (l++) * 26 : p.park ? 600 + (m++) * 22 : 220 + (n++) * 24;
    });
}

// ---------- citizens' routines ----------

function chooseActivity(p) {
    if (p.lane) { laneChoose(p); return; }   // Seaside Lane residents have their own routine
    if (p.onPier) { p.activity = 'fish'; p.wait = rnd(4, 9); p.tx = p.tourney ? rnd(90, 140) : rnd(40, 120); p.ty = PIER.y; return; }
    // Shoreline Park regulars stay at their spots
    if (p.towel) { p.activity = 'sunbathe'; p.tx = p.towel.x; p.ty = p.towel.y; p.wait = rnd(20, 40); return; }
    if (p.routine[0][0] === 'pitch' || p.routine[0][0] === 'bat' || p.routine[0][0] === 'field') {
        p.activity = ball.delayT > 0 ? 'dugout' : p.routine[0][0];
        const s = ball.delayT > 0 ? { x: PARK.dugout.x + (p.id === 'moe' ? -8 : p.id === 'ace' ? 8 : 0), y: PARK.dugout.y }
            : p.activity === 'pitch' ? PARK.mound : p.activity === 'bat' ? PARK.plate : PARK.outfield;
        p.tx = s.x; p.ty = s.y; p.wait = ball.delayT > 0 ? ball.delayT : 30;
        return;
    }
    if (p.id === 'mayor' && mayorSpeechIn <= 0) {
        // wait > 0 so the speech starts when he gets there (it was left at 0 from his last errand, so it never began)
        p.activity = 'speech'; p.tx = SPOTS.gazebo.x; p.ty = SPOTS.gazebo.y; p.wait = 1; p.speechStarted = false; mayorSpeechIn = rnd(45, 60);
        return;
    }
    const bag = [];
    p.routine.forEach(([a, w]) => { for (let i = 0; i < w; i++) bag.push(a); });
    const a = pick(bag);
    p.activity = a;
    if (a === 'follow') { p.wait = 1; p.tx = p.x; p.ty = p.y; return; }   // Pepper, steered every frame
    const spot = a === 'kite' ? SPOTS.field : a === 'drone' ? SPOTS.tree : a === 'stroll' ? { x: rnd(200, 460), y: 226 } : a === 'park' ? { x: rnd(500, 780), y: rnd(222, 230) }
        : a === 'icecream' ? { x: SPOTS.cart.x + 14, y: SPOTS.cart.y + 2 } : SPOTS[a];
    p.tx = spot.x + (a === 'cart' || a === 'guard' || a === 'icecream' ? 0 : rnd(-10, 10));
    p.ty = spot.y + (a === 'cart' || a === 'guard' ? 0 : rnd(-2, 3));
    if (a === 'cart') p.tx = SPOTS.cart.x - 12;
    if (a === 'bus') { p.tx = rnd(PUDDLE.x1 + 6, PUDDLE.x2 - 6); p.ty = 227; }
    p.wait = a === 'bus' ? rnd(8, 14) : a === 'icecream' ? 2.5 : a === 'cart' || a === 'guard' ? rnd(12, 20) : rnd(6, 12);
}

function update(dt) {
    clock += dt;
    for (const k in cooldown) cooldown[k] = Math.max(0, cooldown[k] - dt);
    sunCool = Math.max(0, sunCool - dt);
    windT = Math.max(0, windT - dt);
    puddleT = Math.max(0, puddleT - dt);
    puddleZapT = Math.max(0, puddleZapT - dt);
    if (puddleZapT > 0) {
        // Anyone who steps into the charged water gets a jolt (once per charge)
        people.forEach(p => {
            if (p.dog || !inPuddle(p) || (p.puddleHit && clock - p.puddleHit < 4.5)) return;
            p.puddleHit = clock;
            fx.push({ k: 'arc', x1: p.x - 6, y1: PUDDLE.y1 + 6, x2: p.x, y2: p.y - 14, t: 0, life: 0.35 });
            SFX.zap(); buzz(120);
            if (shock(p)) { word(p.x, p.y - 40, 'YEEOWCH!'); unlock('electric_slide'); }
        });
    }
    flash = Math.max(0, flash - dt);
    mayorSpeechIn -= dt;
    if (mayorSpeechT > 0) mayorSpeechT -= dt;
    chet.panicT = Math.max(0, chet.panicT - dt);
    chet.nextIn -= dt;
    if (chet.nextIn <= 0) { nextForecast(); chet.nextIn = 30; }

    // Suspicion slowly fades; when it maxes out, the town protests
    if (!protest && suspicion >= 99.5) startProtest();
    if (!protest) suspicion = Math.max(0, suspicion - dt * 0.8);
    setStyle($('suspFill'), 'width', Math.round(suspicion) + '%');
    setClass($('suspicion'), 'protest', protest);

    // Rain clouds follow their person and fill the bus-stop puddle
    clouds.forEach(c => {
        c.t += dt;
        const cx = c.p ? c.p.x : c.x;
        if (cx >= PUDDLE.x1 - 20 && cx <= PUDDLE.x2 + 20) puddleT = Math.max(puddleT, 25);
        if (c.p) { c.p.wetT = Math.max(c.p.wetT, 15); }
    });
    clouds = clouds.filter(c => c.t < c.life);

    // The drone
    if (drone.stuckT > 0) { drone.stuckT -= dt; if (drone.stuckT <= 0) { drone.downT = 2; } }
    else if (drone.downT > 0) { drone.downT -= dt; drone.y = Math.min(drone.y + 60 * dt, 220); }
    else {
        const r = P('reggie');
        const tx = r.x + 26 + Math.sin(clock * 1.3) * 18, ty = r.y - 48 + Math.sin(clock * 2.1) * 6;
        drone.x += (tx - drone.x) * Math.min(1, dt * 2);
        drone.y += (ty - drone.y) * Math.min(1, dt * 2);
    }

    people.forEach(p => updatePerson(p, dt));

    // Static carriers SNAP whoever they bump into
    people.forEach(a => {
        if (a.staticT <= 0 || a.swim) return;
        a.staticAge += dt;
        if (a.staticAge < 0.6) return;
        for (const b of people) {
            if (b === a || b.swim || b.onPier !== a.onPier) continue;
            if (Math.abs(a.x - b.x) < 9 && Math.abs(a.y - b.y) < 8) {
                a.staticT = 0;
                fx.push({ k: 'arc', x1: a.x, y1: a.y - 15, x2: b.x, y2: b.y - 15, t: 0, life: 0.35 });
                word((a.x + b.x) / 2, a.y - 42, 'SNAP!!', '#7fe3ff');
                SFX.snap(); buzz(80);
                shock(a, false); shock(b, false);
                unlock('handshake');
                addScore(15);
                break;
            }
        }
        // Dot grabs her metal watering can
        if (a.id === 'dot' && a.staticT > 0 && a.activity === 'garden' && Math.abs(a.x - SPOTS.garden.x) < 14 && a.staticAge > 1.5) {
            a.staticT = 0;
            fx.push({ k: 'arc', x1: a.x, y1: a.y - 10, x2: SPOTS.garden.x + 14, y2: SPOTS.garden.y - 4, t: 0, life: 0.4 });
            word(a.x, a.y - 42, 'WALLOP!', '#7fe3ff');
            SFX.snap(); buzz(80);
            shock(a, false);
            unlock('watering_can');
            addScore(15);
        }
    });

    // Hats fly, then drift back to their owners
    hats.forEach(h => {
        h.t += dt;
        h.vy += 120 * dt;
        h.x += h.vx * dt; h.y += h.vy * dt;
        if (h.y > 236) { h.y = 236; h.vx *= 0.6; h.vy = 0; }
    });
    // Pepper fetches hats off the ground and brings them back to their owners
    const dog = P('pepper');
    if (dog.carry) {
        const h = dog.carry, o = h.owner;
        h.x = dog.x + dog.face * 5; h.y = dog.y - 6; h.vx = 0; h.vy = 0;
        // Pepper stays on land: for someone on the pier she drops the hat at the foot of it and it's passed along
        const ox = clamp(o.swim ? WATER_X + 8 : o.x - 6 * o.face, WATER_X + 8, LAGOON_X - 8), oy = clamp(o.swim || o.onPier ? 230 : o.y, 220, 234);
        const pierDrop = o.onPier && !o.swim && Math.abs(dog.x - ox) < 4;
        if (!pierDrop && (o.swim || o.spun || Math.abs(dog.x - o.x) > 8 || Math.abs(dog.y - o.y) > 6)) {
            dog.tx = ox; dog.ty = oy;
        } else {
            o.hatOff = false;
            hats = hats.filter(x => x !== h);
            dog.carry = null;
            word(o.x, o.y - 40, 'FETCH!'); SFX.woof();
            sayP(o, pick(['GOOD DOG!', 'THANKS, PEPPER!', 'WHO\'S A GOOD GIRL?']), 1.8);
            unlock('fetch'); addScore(20); stat('fetch');
            if (active && active.id === 'fetch2') { active.data.n = (active.data.n || 0) + 1; updateChallengeBar(); if (active.data.n >= 2) completeChallenge(); }
        }
    } else if (dog.downT <= 0 && !dog.spun) {
        const h = hats.find(h => !h.carried && h.y >= 235 && h.x > WATER_X + 4 && h.t < 5.5);
        if (h) {
            dog.tx = h.x; dog.ty = 230; dog.chasing = true;
            if (Math.abs(dog.x - h.x) < 5) { h.carried = true; dog.carry = h; SFX.woof(); word(dog.x, dog.y - 18, 'WOOF!'); }
        } else dog.chasing = false;
    }
    hats = hats.filter(h => {
        // A hat nobody fetches drifts back to its owner after a while
        if ((h.t > 6 && !h.carried) || h.t > 14) {
            h.owner.hatOff = false;
            if (dog.carry === h) dog.carry = null;
            return false;
        }
        return true;
    });

    // The twister: rolls along the ground, scoops people up, spins them, drops them dizzy
    if (twister) {
        twister.t += dt;
        twister.x += twister.dir * 45 * dt;
        if (twister.x < twister.lo || twister.x > twister.hi) twister.dir *= -1;
        people.forEach(p => {
            if (p.dog || p.swim || p.onPier || p.spun || p.frozenT > 0 || Math.abs(p.x - twister.x) > 12) return;
            p.spun = { a: rnd(0, 6) };
            twister.carried.push(p);
            sayP(p, pick(['WHEEEE!', 'PUT ME DOWN!', 'I\'M FLYING!']), 2);
            annoy(p, 'twister'); lastVictim = p;
            if (!p.hatOff && p.hat !== 'none' && p.hat !== 'goggles') { p.hatOff = true; stat('hats'); hats.push({ owner: p, x: p.x, y: p.y - 40, vx: rnd(-40, 40), vy: -120, t: 0 }); }
            unlock('twister_toss'); addScore(20);
        });
        twister.carried.forEach((p, i) => {
            p.spun.a += dt * 6;
            p.x = twister.x + Math.cos(p.spun.a) * 14;
            p.y = 226 - 30 - i * 10 + Math.sin(p.spun.a) * 4;
        });
        if (twister.t >= twister.life) {
            twister.carried.forEach(p => {
                p.spun = null; p.y = 226; p.x = clampWalk(p, p.x);
                p.dizzyT = 3.5; p.downT = 1.2; p.vx = 0; p.tx = null;
                sayP(p, 'I SEE STARS...', 2);
            });
            twister = null;
        }
    }

    // Fog: lost citizens wander and walk into each other
    fogBanks.forEach(f => { f.t += dt; });
    fogBanks = fogBanks.filter(f => f.t < f.life);
    const lost = people.filter(p => p.lostT > 0 && !p.swim && !p.spun && p.downT <= 0 && p.frozenT <= 0 && p.zapT <= 0);
    for (let i = 0; i < lost.length; i++) for (let j = i + 1; j < lost.length; j++) {
        const a = lost[i], b = lost[j];
        if (Math.abs(a.x - b.x) < 7 && Math.abs(a.y - b.y) < 6) {
            [a, b].forEach(p => { p.downT = 1.3; p.vx = (p === a ? -1 : 1) * 40; p.dizzyT = 2.5; p.tx = null; });
            word((a.x + b.x) / 2, a.y - 36, 'BONK!', '#ffffff'); SFX.bonk();
            unlock('fog_bump'); addScore(15);
            if (active && active.id === 'fog2') { active.data.n = (active.data.n || 0) + 1; updateChallengeBar(); if (active.data.n >= 2) completeChallenge(); }
        }
    }

    hailFalls.forEach(h => { h.t += dt; });
    hailFalls = hailFalls.filter(h => h.t < h.life);
    cart.meltT = Math.max(0, cart.meltT - dt);

    // Moods: grumpiness fades; below 40 a citizen puts their defense away
    people.forEach(p => {
        if (!p.grump) return;
        p.grump = Math.max(0, p.grump - dt * 0.5);
        if (p.defense && p.grump < 40) { p.defense = null; if (!p.swim && visible(p)) sayP(p, pick(['OK... I\'M CALM NOW.', 'MAYBE IT WAS NOTHING.', 'FINE. FINE!']), 2); }
    });

    // Holidays and night
    if (Math.floor(clock / 60) !== Math.floor((clock - dt) / 60)) hol = holiday();
    porchOff = porchOff.map(t => Math.max(0, t - dt));
    snowT = Math.max(0, snowT - dt);
    pieSmokeT = Math.max(0, pieSmokeT - dt);
    pumpkins.forEach(k => {
        if (!k.vx) return;
        k.x += k.vx * dt; k.spin = (k.spin || 0) + k.vx * dt;
        people.forEach(p => {
            if (p.dog || p.swim || p.spun || p.downT > 0 || !visible(p) || Math.abs(p.x - k.x) > 6 || Math.abs(p.y - 226) > 8) return;
            p.downT = 1.4; p.vx = k.vx * 0.5; word(p.x, p.y - 30, 'STRIKE!', '#ff9a2a'); SFX.bonk(); addScore(10); annoy(p, 'gust');
        });
        if (k.x < WATER_X + 8 || k.x > LAGOON_X - 8) { k.vx = 0; setTimeout(() => { k.x = k.home; }, 8000); }
    });
    beads.forEach(b => { b.t += dt; b.vy += 80 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > 234) { b.y = 234; b.vx *= 0.5; b.vy = 0; } });
    if (beads.length && beads.every(b => b.t > 12)) beads = [];

    updateSwarms(dt);
    townUpdate(dt);
    laneUpdate(dt);
    eventsUpdate(dt);
    people.forEach(p => { if (p.candyT > 0) p.candyT -= dt; });
    rainbows.forEach(r => { r.t += dt; });
    rainbows = rainbows.filter(r => r.t < r.life);
    updatePark(dt);
    // Camera glides between the town and Shoreline Park
    camX += (camTarget - camX) * Math.min(1, dt * 5);
    setClass($('panL'), 'hidden', camTarget <= 0 || AUTO);
    setClass($('panR'), 'hidden', camTarget >= WORLD_W - W || AUTO);
    setText($('panL'), camTarget > 480 ? '◀ PARK' : '◀ TOWN');
    setText($('panR'), camTarget < 480 ? 'PARK ▶' : 'LANE ▶');
    if (!AUTO) setText($('areaName'), camTarget >= 960 ? 'SEASIDE LANE' : camTarget > 0 ? 'SHORELINE PARK' : 'DOWNTOWN BAYSIDE');

    fx.forEach(f => {
        f.t += dt;
        if (f.k === 'dot') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 25 * dt; }
        if (f.k === 'word') f.y -= 14 * dt;
    });
    fx = fx.filter(f => f.t < f.life);

    // Ambient sparkle for live rain (and Christmas snow)
    if (liveRaining() && Math.random() < dt * 30) fx.push({ k: 'drop', x: camX + rnd(0, W), y: rnd(0, 40), t: 0, life: 1.2 });
    if (snowT > 0 && Math.random() < dt * 40) fx.push({ k: 'snow', x: camX + rnd(0, W), y: rnd(-10, 30), ph: rnd(0, 6), t: 0, life: 5 });
    if (autoT !== null) autopilot(dt);
    musicMood(dt);

    updateToolbar();
}

// ---------- Shoreline Park: the ball game, the boats, the beach umbrella, the dusk tournament ----------

const ready = p => p.zapT <= 0 && p.frozenT <= 0 && p.downT <= 0 && !p.swim && !p.spun && p.lostT <= 0 && Math.abs(p.tx - p.x) < 3;

function updatePark(dt) {
    // Ball game: pitch, hit, catch, throw back, repeat. Rain or hail on the field calls a rain delay.
    ball.delayT = Math.max(0, ball.delayT - dt);
    const moe = P('moe'), junie = P('junie'), ace = P('ace');
    if (ball.delayT > 0) {
        ball.phase = 'wait';
        [moe, junie, ace].forEach(p => { if (p.activity !== 'dugout') p.tx = null; });
    } else if (ready(moe) && ready(junie) && ready(ace) && moe.activity === 'pitch') {
        ball.t += dt;
        if (ball.phase === 'wait' && ball.t > 1.5) { ball.phase = 'pitch'; ball.t = 0; }
        if (ball.phase === 'pitch') {
            const k = Math.min(1, ball.t / 0.7);
            ball.x = moe.x + (junie.x + 4 - moe.x) * k; ball.y = moe.y - 12 + (junie.y - 10 - (moe.y - 12)) * k;
            if (k >= 1) { ball.phase = 'fly'; ball.t = 0; SFX.bat(); word(junie.x, junie.y - 30, pick(['CRACK!', 'THWACK!', 'BLOOP!']), '#ffffff'); }
        } else if (ball.phase === 'fly') {
            const k = Math.min(1, ball.t / 1.6);
            ball.x = junie.x + (ace.x - junie.x) * k; ball.y = junie.y - 10 + (ace.y - 12 - (junie.y - 10)) * k - Math.sin(k * Math.PI) * 60;
            if (k >= 1) { ball.phase = 'return'; ball.t = 0; if (Math.random() < 0.3) sayP(ace, pick(['GOT IT!', 'MINE!', 'EASY OUT!'])); }
        } else if (ball.phase === 'return') {
            const k = Math.min(1, ball.t / 0.9);
            ball.x = ace.x + (moe.x - ace.x) * k; ball.y = ace.y - 12 + (moe.y - 12 - (ace.y - 12)) * k - Math.sin(k * Math.PI) * 15;
            if (k >= 1) { ball.phase = 'wait'; ball.t = 0; }
        } else if (ball.phase === 'curve') {
            ball.x += Math.sin(ball.t * 30) * 4; ball.y += 40 * dt;
            if (ball.t > 1.2) { ball.phase = 'wait'; ball.t = 0; sayP(junie, 'WHAT KIND OF PITCH WAS THAT?!', 2); }
        }
    } else {
        ball.phase = 'wait';
        ball.x = moe.x; ball.y = moe.y - 12;
    }
    // Boats drift after a gust and bump into each other or the dock
    boats.forEach(b => {
        if (lagoonIce) { b.vx = 0; return; }   // frozen in place
        b.x += b.vx * dt;
        b.vx *= Math.pow(0.3, dt);
        b.y = (b === boats[0] ? 206 : 212) + Math.sin(clock * 2 + b.x) * 1.5;
        const hitDock = b.x < LAGOON_X + 28, hitEdge = b.x > LAGOON_END - 18;
        const other = boats.find(o => o !== b && Math.abs(o.x - b.x) < 26);
        if ((hitDock || hitEdge || other) && Math.abs(b.vx) > 12) {
            word(b.x, b.y - 18, 'BONK!', '#ffffff'); SFX.bonk();
            if (other) other.vx += b.vx * 0.6;
            b.vx = -b.vx * 0.4;
            unlock('bumper_boats'); addScore(15);
        }
        b.x = clamp(b.x, LAGOON_X + 26, LAGOON_END - 16);
    });
    // The beach umbrella tumbles away, then the sunbathers set it back up
    if (parkUmbrella.flyT > 0) {
        parkUmbrella.flyT -= dt;
        parkUmbrella.x += parkUmbrella.vx * dt; parkUmbrella.y += parkUmbrella.vy * dt;
        parkUmbrella.vy += 60 * dt;
        if (parkUmbrella.y > 226) { parkUmbrella.y = 226; parkUmbrella.vy = -20; }
        if (parkUmbrella.flyT <= 0) { parkUmbrella.x = 552; parkUmbrella.y = 206; }
    }
    // Dusk fishing tournament: once a day near sunset (or any time, every few minutes, in the preview)
    const dusk = isDusk();
    if (dusk && tourney.endsAt < clock && !tourney.announced) {
        tourney.endsAt = clock + 120; tourney.announced = true;
        chetSays('LIVE FROM THE PIER: THE BAYSIDE FISHING TOURNAMENT IS ON!');
        news('tourney', P('gus'));
    }
    if (!dusk) tourney.announced = false;
}

// Around sunset (5 to 7 PM), for the fishing tournament and fireflies
function isDusk() {
    const h = new Date().getHours() + new Date().getMinutes() / 60;
    return TEST.get('dusk') ? true : h >= 17 && h < 19;
}

function updatePerson(p, dt) {
    // Tournament anglers only exist during the tournament
    if (!visible(p)) { p.x = -200; p.swim = null; p.downT = 0; return; }
    if (p.tourney && p.x < 0) { p.x = rnd(95, 140); p.y = PIER.y; p.tx = null; }
    p.sayT = Math.max(0, p.sayT - dt);
    p.angryT = Math.max(0, p.angryT - dt);
    p.bootsT = Math.max(0, p.bootsT - dt);
    p.wetT = Math.max(0, p.wetT - dt);
    p.staticT = Math.max(0, p.staticT - dt);
    p.heatT = Math.max(0, p.heatT - dt);
    p.bonkT = Math.max(0, p.bonkT - dt);
    p.dizzyT = Math.max(0, p.dizzyT - dt);
    p.coneT = Math.max(0, p.coneT - dt);
    p.itchT = Math.max(0, (p.itchT || 0) - dt);
    if (!p.itchT) p.bites = 0;
    // Gazing at a rainbow: they stand still and stare
    if (p.awe > 0) { p.awe -= dt; if (p.zapT <= 0 && p.frozenT <= 0 && p.downT <= 0 && !p.swim) { if (p.awe <= 0) p.tx = null; return; } }
    if (p.lostT > 0) { p.lostT -= dt; if (p.lostT <= 0) { p.tx = null; sayP(p, 'OH, THERE\'S THE BUS STOP.', 1.5); } }
    if (p.spun) return;   // the twister has them
    if (p.itchT > 0 && !p.dog && Math.random() < dt * 0.6) word(p.x, p.y - 36, pick(['SCRATCH!', 'ITCHY!', 'SLAP!']), '#ff9a9a');
    if (p.heatT > 0 && Math.random() < dt * 3) particles(p.x + rnd(-3, 3), p.y - 22, 1, '#9ad0f0', 1, 2, 0.5);   // sweat
    if (p.zapT > 0) { p.zapT -= dt; if (Math.random() < dt * 6) particles(p.x, p.y - 26, 1, '#555555', 2, 15, 1.2); return; }
    if (p.frozenT > 0) { p.frozenT -= dt; if (p.frozenT <= 0) { sayP(p, 'BRRR... H-HEY!', 1.5); } return; }
    // Pollen: sneezing fits that blow nearby hats away
    if (p.pollenT > 0) {
        p.pollenT -= dt;
        p.sneezeIn -= dt;
        if (p.sneezeIn <= 0) {
            p.sneezeIn = rnd(1.4, 2.4);
            word(p.x + p.face * 10, p.y - 30, 'ACHOO!', '#ffe14a');
            SFX.sneeze(); stat('sneeze');
            particles(p.x + p.face * 8, p.y - 18, 6, '#ffffff', 3, 5, 0.6);
            people.forEach(o => {
                if (o === p || o.swim || o.hatOff || o.hat === 'goggles' || o.hat === 'none') return;
                if (Math.abs(o.x - p.x) < 34 && Math.abs(o.y - p.y) < 14) {
                    o.hatOff = true; stat('hats');
                    hats.push({ owner: o, x: o.x, y: o.y - 28, vx: Math.sign(o.x - p.x || 1) * 70, vy: -70, t: 0 });
                    sayP(o, 'GROSS!');
                    unlock('sneeze_domino');
                    addScore(10);
                }
            });
        }
    }
    if (p.skate) { updateSkate(p, dt); return; }
    // In the bay: swim back, then climb out dripping
    if (p.swim) {
        p.swim.t += dt;
        const shore = p.swim.lagoon ? (p.lane ? LANE_X1 + 4 : LAGOON_X - 4) : p.swim.fromPier ? 40 : WATER_X + 6;
        p.x += Math.sign(shore - p.x) * 14 * dt;
        if (p.swim.t > 4 || Math.abs(p.x - shore) < 2) {
            const lag = p.swim.lagoon;
            p.swim = null;
            if (p.onPier) { p.x = 60; p.y = PIER.y; } else if (lag) { p.x = p.lane ? LANE_X1 + 8 : LAGOON_X - 8; p.y = 230; } else { p.x = WATER_X + 8; p.y = 230; }
            sayP(p, pick(['PTOOEY!', 'UGH, SEAWEED!', 'I SAW A FISH!']), 1.8);
            p.wait = 1;
        }
        return;
    }
    // Knocked over by a gust
    if (p.downT > 0) {
        p.downT -= dt;
        p.x += p.vx * dt;
        p.vx *= Math.pow(0.05, dt);
        if (p.dog) p.x = Math.max(p.x, WATER_X + 6);   // Pepper never ends up in the bay
        if (!p.onPier && p.x < WATER_X - 4) { fallIn(p); return; }
        if (!p.dog && !p.lane && p.x > LAGOON_X + 4) { fallIn(p, true); return; }   // into the marina lagoon
        if (p.lane && p.x < LANE_X1 - 4) { fallIn(p, true); return; }              // off the lane side into the lagoon
        p.x = clamp(p.x, WATER_X - 6, p.dog ? LAGOON_X - 6 : R_EDGE);
        return;
    }
    // Pepper trots after Kip unless she's after a hat (steered in update)
    if (p.dog && !p.carry && !p.chasing && p.activity === 'follow') {
        const kip = P('kip');
        if (Math.abs(p.x - (kip.x - 12)) > 14 || Math.abs(p.y - kip.y) > 6) { p.tx = clamp(kip.x - 12, WATER_X + 8, LAGOON_X - 8); p.ty = clamp(kip.y, 220, 234); }
    }
    // Lost in the fog: wander about at random
    if (p.lostT > 0 && (p.tx == null || (Math.abs(p.tx - p.x) < 2 && Math.abs(p.ty - p.y) < 2))) {
        p.tx = clampWalk(p, p.x + rnd(-40, 40)); p.ty = clamp(p.y + rnd(-6, 6), 218, 232);
    }
    // Normal routine
    if (p.tx == null) chooseActivity(p);
    const dx = p.tx - p.x, dy = p.ty - p.y;
    if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1) {
        const sp = (p.wetT > 0 ? 14 : 20) * (p.small ? 1.2 : 1) * (p.heatT > 0 ? 0.55 : 1) * (p.dog ? 1.6 : 1) * (p.lostT > 0 ? 0.6 : 1);
        const d = Math.hypot(dx, dy);
        p.x += dx / d * sp * dt; p.y += dy / d * sp * dt;
        p.face = dx < 0 ? -1 : 1;
        if (p.dog) { p.x = clamp(p.x, WATER_X + 6, LAGOON_X - 6); p.y = clamp(p.y, 218, 236); }   // never on the water or in the air
    } else if (p.activity !== 'protest') {
        if (p.activity === 'speech' && mayorSpeechT <= 0 && p.wait > 0 && !p.speechStarted) {
            p.speechStarted = true; mayorSpeechT = 15; p.wait = 15;
            sayP(p, 'MY FELLOW BAYSIDERS...', 3);
        }
        if (p.dog || p.lostT > 0) return;
        p.wait -= dt;
        if (p.activity === 'speech' && Math.random() < dt * 0.4) sayP(p, pick(['A NEW PARKING LOT!', 'LOWER TAXES!', 'MORE PARADES!', 'VOTE PLUMLEY!']), 2.5);
        if (p.activity === 'cart' && Math.random() < dt * 0.15) sayP(p, cart.meltT > 0 ? 'IT\'S ALL SOUP NOW...' : pick(['ICE CREAM!', 'GET YOUR SCOOPS!', 'TWO FOR ONE!']), 2);
        if (p.activity === 'guard' && Math.random() < dt * 0.08) sayP(p, pick(['NO RUNNING ON THE PIER!', 'TWEEEET!', 'SWIM SAFE!']), 2);
        if (p.wait <= 0) {
            if (p.activity === 'gold') {
                sayP(p, pick(['AWW, IT\'S JUST DIRT.', 'NO GOLD?! RIP-OFF!', 'THE LEPRECHAUN LIED!']), 2.2);
                if (p.goldRun) p.goldRun.pot.taken = true;
                p.goldRun = null; unlock('fools_gold'); addScore(15);
            }
            if (p.activity === 'icecream') {
                if (cart.meltT > 0) sayP(p, 'IT\'S... SOUP?', 1.6);
                else { p.coneT = 20; sayP(p, 'MMM, ROCKY ROAD!', 1.6); }
            }
            p.speechStarted = false; p.tx = null;
        }
    }
}

// ---------- an interactive town: things the weather can freeze, burn, flood, tip over and blow away ----------
// Everything puts itself right after a while, except frozen water, which waits for Sunshine.
// Fire only ever touches objects (trash cans, hedges, a bench, the grill, the cafe awning), never people.

const camY = 20;   // the world sits 20 px higher, so Main Street's road (the car, the fire truck, floods) shows above the toolbar

let bayIce = false, lagoonIce = false, puddleIce = false, fountainIce = false;
const ICICLE_SPOTS = [{ key: 'cafe', x1: 329, x2: 365, y: 187 }, { key: 'market', x1: 381, x2: 419, y: 208 }, { key: 'gazebo', x1: 427, x2: 459, y: 192 }];
let icicles = {};
let fallingIce = [];
const FOUNTAIN = { x: 478, y: 228 };
const CAR = { x: 299, y: 248, alarmT: 0, dentT: 0 };
const FLAMMABLE = [
    { id: 'trash1', x: 376, y: 229, can: true }, { id: 'trash2', x: 618, y: 229, can: true },
    { id: 'hedge1', x: 180, y: 199 }, { id: 'hedge2', x: 436, y: 199 },
    { id: 'grill', x: 596, y: 228 }, { id: 'awning', x: 347, y: 184, high: true }, { id: 'bench', x: 298, y: 228 }
];
FLAMMABLE.forEach(o => { o.fireT = 0; o.sootT = 0; o.served = false; o.tipT = 0; o.lidX = 0; o.lidV = 0; });
let truck = null;
const SIGNS = [{ s: 'TOWN HALL', x: 191, y: 154 }, { s: 'BAIT', x: 259, y: 158 }, { s: 'CAFE', x: 347, y: 164 }, { s: 'STORE', x: 423, y: 158 },
    { s: 'SNACKS', x: 730, y: 173 }, { s: 'SHORELINE', x: 523, y: 181 }];
let signGlitch = {};
let storeSwing = 0;
const TOWER = { x: 365, y: 130, leakT: 0 };
const SCORE = { home: 3, away: 2, glitchT: 0, nextAt: 50 };
const LINE = { x1: 1146, y1: 174, x2: 1236, y2: 174 };   // a backyard on Seaside Lane
let laundry = [];
let awningFlipT = 0;
let fruitStock = true, fruitBackAt = 0, rollingFruit = [];
const GUTTERS = [{ x: 211, y: 146, bx1: 172, bx2: 210, t: 0 }, { x: 276, y: 150, bx1: 243, bx2: 275, t: 0 },
    { x: 367, y: 156, bx1: 328, bx2: 366, t: 0 }, { x: 446, y: 150, bx1: 401, bx2: 445, t: 0 }];
let floodT = 0, rainLog = [];
let tar = { t: 0, x: 0 };
const SNOWMAN = { x: 494, y: 229, meltT: 0 };
let gardenWilt = false, bloomT = 0, bees = [];
let popT = 0, shackBackAt = 0;
const ZAPPER = { x: 357, y: 191 };
const HEDGES = [[174, 12], [197, 12], [232, 8], [264, 8], [330, 12], [404, 14], [429, 14]];

function lineY(x) { const k = (x - LINE.x1) / (LINE.x2 - LINE.x1); return LINE.y1 + (LINE.y2 - LINE.y1) * k + Math.sin(k * Math.PI) * 5; }
function hangLaundry() {
    laundry = [['shirt', '#ff7ab0', 1156], ['sock', '#ffffff', 1170], ['pants', '#3a6ad0', 1184], ['towel', '#ffd23a', 1199], ['sock', '#e84a3a', 1213], ['shirt', '#5be37d', 1226]]
        .map(([kind, c, hx]) => ({ kind, c, hx, x: hx, y: lineY(hx) + 1, vx: 0, vy: 0, state: 'hung', backAt: 0 }));
}
hangLaundry();
const isWinter = () => { const m = today().getMonth(); return m === 11 || m === 0 || m === 1; };
const nightish = () => !isDay() || isDusk();
function signText(s) { return signGlitch[s] > 0 ? [...s].map(ch => ch === ' ' || Math.random() < 0.5 ? ch : pick('#%&?!*0123456789XZQ'.split(''))).join('') : s; }
const swingDX = () => storeSwing > 0 ? Math.round(Math.sin(clock * 9) * 2 * Math.min(1, storeSwing)) : 0;

// ---- fire ----
function ignite(o) {
    if (o.fireT > 0) return;
    if (liveRaining() || clouds.some(c => Math.abs((c.p ? c.p.x : c.x) - o.x) < 18)) { word(o.x, o.y - 16, 'TOO WET!', '#7fc8ff'); SFX.fizzle(); return; }
    o.fireT = 14; o.served = false; o.sootT = 0;
    word(o.x, o.y - 20, 'FWOOSH!', '#ff9a2a'); noise(0.6, 0.3, 600, 0.6);
    people.forEach(p => {
        if (p.dog || p.swim || p.spun || p.onPier || !visible(p) || Math.abs(p.x - o.x) > 40 || p.zapT > 0 || p.frozenT > 0 || p.downT > 0 || p.activity === 'protest') return;
        p.tx = clampWalk(p, p.x + (p.x < o.x ? -60 : 60)); p.ty = p.y; p.wait = 2; p.activity = 'flee';
        sayP(p, pick(['FIRE! FIRE!', 'CALL THE FIRE TRUCK!', 'EEK!']), 1.8);
    });
    unlock('fire_drill'); addScore(15);
    if (FLAMMABLE.filter(f => f.fireT > 0).length >= 3) unlock('five_alarm');
}
function extinguish(o, byRain) {
    if (o.fireT <= 0) return;
    o.fireT = 0; o.sootT = 6;
    word(o.x, o.y - 18, 'FSSSH!', '#ffffff');
    particles(o.x, o.y - 8, 10, '#c8c8c8', 5, 18, 1.4);
    if (byRain && !(truck && truck.target === o && truck.phase !== 'drive')) unlock('rain_check');
}
function douseNear(x, r) { FLAMMABLE.forEach(o => { if (o.fireT > 0 && Math.abs(o.x - x) < r) extinguish(o, true); }); }

// ---- icicles ----
function dropIcicles(s) {
    if (!icicles[s.key]) return;
    icicles[s.key] = false;
    for (let xx = s.x1; xx <= s.x2; xx += 4) fallingIce.push({ x: xx, y: s.y + 2, vy: rnd(20, 50), hit: new Set() });
    word((s.x1 + s.x2) / 2, s.y - 8, 'CRACK!', '#bfefff');
}

// ---- tools touching the town ----
// Zap: returns true if it hit something in town (so it doesn't also zap a person)
function townZap(x, y, target) {
    for (const sg of SIGNS) if (Math.abs(x - sg.x) < 16 && Math.abs(y - sg.y) < 8) {
        bolt(sg.x, sg.y); SFX.zap(); signGlitch[sg.s] = 4;
        word(sg.x, sg.y - 10, 'BZZT!', '#7fe3ff'); unlock('typo'); addScore(10);
        return true;
    }
    if (x > 344 && x < 386 && y > 103 && y < 133) {
        bolt(TOWER.x, TOWER.y - 6); SFX.zap(); TOWER.leakT = 10;
        word(TOWER.x, TOWER.y - 30, 'SPRUNG A LEAK!', '#7fc8ff'); unlock('leaky_tower'); addScore(15);
        return true;
    }
    if (x > 706 && x < 754 && y > 139 && y < 163) {
        bolt(730, 150); SFX.zap(); SCORE.glitchT = 6;
        ['junie', 'moe', 'ace'].forEach((id, i) => setTimeout(() => sayP(P(id), pick(['THAT\'S NOT THE SCORE!', 'WE\'RE UP BY 85!', 'NEGATIVE THREE?!', 'BOOO!']), 2), 400 + i * 500));
        unlock('scramble'); addScore(15);
        return true;
    }
    for (const s of ICICLE_SPOTS) if (icicles[s.key] && x > s.x1 - 8 && x < s.x2 + 8 && y > s.y - 12 && y < s.y + 14) { bolt((s.x1 + s.x2) / 2, s.y); SFX.zap(); dropIcicles(s); return true; }
    const o = FLAMMABLE.filter(o => dist(x, y, o.x, o.y - 4) < 15 && (o.high || !target)).sort((a, b) => dist(x, y, a.x, a.y) - dist(x, y, b.x, b.y))[0];
    if (o) { bolt(o.x, o.y - 6); SFX.zap(); ignite(o); return true; }
    if (!target && Math.abs(x - CAR.x) < 16 && y > CAR.y - 16 && y < CAR.y + 4) {
        bolt(CAR.x, CAR.y - 12); SFX.zap(); CAR.alarmT = 6;
        const m = P('mayor');
        m.robeT = 10;
        if (!m.swim && !m.spun && mayorSpeechT <= 0 && m.frozenT <= 0) { m.activity = 'car'; m.tx = clamp(CAR.x + 14, WATER_X + 10, LAGOON_X - 10); m.ty = 232; m.wait = 4; }
        sayP(m, 'MY CAR!! IN MY BATHROBE!', 2.5);
        unlock('car_alarm'); addScore(15);
        return true;
    }
    return false;
}

// Every other tool: side effects on the town (never blocks the tool's normal effect)
function townTool(id, x, y, ex, ey) {
    if (id === 'freeze') {
        const R = 48 * (1 + 0.2 * lv('freeze'));
        if (x < WATER_X + 20 && y > 172 && !bayIce) { bayIce = true; word(70, 196, 'THE BAY FROZE!', '#bfefff'); sayP(P('gus'), 'ICE FISHING SEASON!', 2.5); }
        if (x > LAGOON_X - 20 && y > 186 && !lagoonIce) { lagoonIce = true; boats.forEach(b => { b.vx = 0; }); word(880, 210, 'FROZEN SOLID!', '#bfefff'); }
        if (puddleWet() && dist(x, y, (PUDDLE.x1 + PUDDLE.x2) / 2, PUDDLE.y1 + 6) < R + 10 && !puddleIce) { puddleIce = true; puddleZapT = 0; word((PUDDLE.x1 + PUDDLE.x2) / 2, PUDDLE.y1 - 10, 'ICE PATCH!', '#bfefff'); }
        if (dist(x, y, FOUNTAIN.x, FOUNTAIN.y - 8) < R + 12 && !fountainIce) { fountainIce = true; word(FOUNTAIN.x, FOUNTAIN.y - 26, 'ICE SCULPTURE!', '#bfefff'); unlock('ice_sculpture'); }
        ICICLE_SPOTS.forEach(s => { if (x > s.x1 - R && x < s.x2 + R && Math.abs(y - s.y) < 60) icicles[s.key] = true; });
        FLAMMABLE.forEach(o => { if (o.fireT > 0 && dist(x, y, o.x, o.y) < R) extinguish(o, false); });
    } else if (id === 'downpour') {
        const p = personAt(x, y, 18), rx = p ? p.x : x;
        douseNear(rx, 30);
        if (gardenWilt && rx > 190 && rx < 255) { gardenWilt = false; bloomT = 6; word(224, 200, 'PERKED UP!', '#5be37d'); sayP(P('dot'), 'MY TOMATOES ARE BACK!', 2); }
        rainLog = rainLog.filter(t => clock - t < 20).concat(clock);
        if (rainLog.length >= 3 && floodT <= 0) { floodT = 20; rainLog = []; word(rx, 222, 'FLASH FLOOD!', '#7fc8ff'); chetSays('BREAKING: MAIN STREET IS UNDERWATER!', true); unlock('flash_flood'); }
    } else if (id === 'hail') {
        douseNear(x, 40);
        if (Math.abs(x - CAR.x) < 45) { CAR.dentT = 20; word(CAR.x, CAR.y - 20, 'DENT! DENT!', '#ffffff'); setTimeout(() => sayP(P('mayor'), 'NOT THE PAINT JOB!', 2), 600); }
        if (fruitStock && Math.abs(x - 398) < 45) {
            fruitStock = false; fruitBackAt = clock + 15;
            for (let i = 0; i < 7; i++) rollingFruit.push({ x: 388 + i * 3, y: 209, vx: rnd(-50, 50), vy: rnd(-30, -5), c: pick(['#e83a2a', '#ff9a2a', '#ffe14a', '#5be37d']), t: 0, tripped: new Set() });
            word(398, 196, 'FRUIT SALAD!', '#ff9a2a'); unlock('apple_cart');
        }
        ICICLE_SPOTS.forEach(s => { if (icicles[s.key] && x > s.x1 - 40 && x < s.x2 + 40) dropIcicles(s); });
    } else if (id === 'heat') {
        if (isWinter() && SNOWMAN.meltT <= 0 && dist(x, y, SNOWMAN.x, SNOWMAN.y - 10) < 50) { SNOWMAN.meltT = 25; word(SNOWMAN.x, SNOWMAN.y - 26, 'MELTDOWN!', '#bfefff'); sayP(P('kip'), 'NOOO! MR. FROSTY!', 2); unlock('snowman'); }
        if (!gardenWilt && dist(x, y, 224, 216) < 50) { gardenWilt = true; word(224, 198, 'WILT...', '#c8a050'); sayP(P('dot'), 'MY POOR TOMATOES!', 2); unlock('wilted'); }
        if (clock > shackBackAt && x > 690 && x < 770 && y > 140 && y < 215) { popT = 4; shackBackAt = clock + 20; word(730, 158, 'POP! POP! POP!', '#fff6c0'); setTimeout(() => ['moe', 'junie', 'ace'].forEach(id => sayP(P(id), pick(['FREE POPCORN!', 'IT\'S RAINING SNACKS!', 'YUM!']), 2)), 800); unlock('popcorn'); }
        if (y > 220 && x > 150 && x < LAGOON_X) tar = { t: 6, x };
    } else if (id === 'pollen') {
        const nearGarden = dist(x, y, 224, 214) < 55, nearHedge = HEDGES.some(([hx, w]) => Math.abs(x - (hx + w / 2)) < 30 && y > 175 && y < 225);
        if (nearGarden || nearHedge) {
            bloomT = 12; word(x, y - 20, 'BLOOM!', '#ff9ad0');
            if (!bees.length) for (let i = 0; i < 3; i++) bees.push({ x: x + rnd(-6, 6), y: y - 6, t: 0, target: null, stung: new Set() });
        }
    } else if (id === 'fog') {
        tone('sine', 92, 86, 1.6, 0.3); tone('sine', 138, 130, 1.6, 0.15);
        word(23, 76, 'HOOOONK!', '#ffffff');
        people.forEach(p => { if (visible(p) && !p.swim && p.x > camX - 10 && p.x < camX + W + 10) { p.jumpT = 0.4; if (Math.random() < 0.3) sayP(p, pick(['YIKES!', 'WHAT WAS THAT?!', 'MY HEART!']), 1.5); } });
    } else if (id === 'gust') {
        let dx = ex - x, dy = ey - y, len = Math.hypot(dx, dy);
        if (len < 12) { dx = 60; dy = 0; ex = x + 60; ey = y; len = 60; }
        const ux = dx / len, reach = 42 * (1 + 0.25 * lv('gust'));
        const near = (px0, py0, r) => { const k = clamp(((px0 - x) * dx + (py0 - y) * dy) / (len * len), 0, 1); return dist(px0, py0, x + dx * k, y + dy * k) < r; };
        laundry.forEach(it => { if (it.state === 'hung' && near(it.x, it.y, reach + 10)) { it.state = 'fly'; it.vx = ux * rnd(60, 90); it.vy = rnd(-40, -20); } });
        FLAMMABLE.forEach(o => { if (o.can && o.tipT <= 0 && near(o.x, o.y - 5, reach)) { o.tipT = 12; o.lidX = o.x; o.lidV = (ux >= 0 ? 1 : -1) * 70; word(o.x, o.y - 16, 'CLANG!', '#c8c8c8'); SFX.bonk(); unlock('trash_talk'); } });
        if (awningFlipT <= 0 && near(398, 204, reach)) { awningFlipT = 10; word(398, 190, 'FWUMP!', '#ffffff'); sayP(P('dot'), 'THE AWNING!', 1.5); unlock('inside_out'); }
        if (near(423, 160, reach + 30)) storeSwing = 4;
        // Leaves and newspapers swirl along the swipe
        for (let i = 0; i < 6; i++) { const k = Math.random(); fx.push({ k: i < 2 ? 'paper' : 'leaf', x: x + dx * k, y: y + dy * k + rnd(-8, 8), vx: ux * rnd(50, 110), ph: rnd(0, 6), c: pick(['#5ab85a', '#c8a03a', '#e86a2a']), t: 0, life: 2.5 }); }
    } else if (id === 'rainbow') {
        const dog = P('pepper');
        setTimeout(() => { word(dog.x, dog.y - 22, 'ARF! ARF!'); SFX.woof(); }, 900);
    }
}

// Sunshine melts and dries everything
function townThaw() {
    laneThaw();
    if (ev && ev.def.thaw) ev.def.thaw(ev.s);
    if (bayIce) word(70, 196, 'DRIP... DRIP...', '#7fc8ff');
    if (lagoonIce) word(880, 210, 'SPLOOSH!', '#7fc8ff');
    bayIce = lagoonIce = puddleIce = fountainIce = false;
    icicles = {};
    floodT = 0; gardenWilt = false;
    FLAMMABLE.forEach(o => { if (o.fireT > 0) extinguish(o, false); });
    people.forEach(p => { if (p.skate) p.skate.t = Math.max(p.skate.t, 2.6); });
}

// ---- someone gusted onto the ice skates instead of swimming ----
function startSkate(p, lagoon) {
    p.skate = { t: 0, lagoon: !!lagoon, fromPier: !!p.onPier, vx: (lagoon && !p.lane ? 1 : -1) * rnd(55, 75) };
    p.x = lagoon ? (p.lane ? LANE_X1 - 10 : LAGOON_X + 10) : p.onPier ? clamp(p.x - 10, 20, 140) : WATER_X - 8;
    p.y = lagoon ? 226 : 214; p.downT = 0; p.vx = 0;
    word(p.x, p.y - 30, 'WHOOOA!', '#bfefff');
    tone('triangle', 900, 300, 0.6, 0.1);
    sayP(p, pick(['IT\'S FROZEN?!', 'WHEEEE!', 'I CAN\'T STOP!']), 2);
    unlock('skating_rink'); annoy(p, 'gust'); stat('bay'); addScore(15);
}
function updateSkate(p, dt) {
    const s = p.skate;
    s.t += dt;
    const lo = s.lagoon ? LAGOON_X + 6 : 8, hi = s.lagoon ? LAGOON_END - 8 : WATER_X - 4;
    if (s.t < 2.6) {
        p.x += s.vx * dt; s.vx *= Math.pow(0.5, dt);
        if (p.x < lo || p.x > hi) { p.x = clamp(p.x, lo, hi); s.vx = -s.vx * 0.7; word(p.x, p.y - 30, 'BONK!', '#ffffff'); }
        p.face = s.vx < 0 ? -1 : 1;
    } else {
        const shore = s.lagoon ? (p.lane ? LANE_X1 + 4 : LAGOON_X - 4) : s.fromPier ? 40 : WATER_X + 6;
        p.x += Math.sign(shore - p.x) * 16 * dt; p.face = shore < p.x ? -1 : 1;
        if (Math.abs(p.x - shore) < 2 || s.t > 10) {
            p.skate = null; p.tx = null; p.wait = 1;
            if (p.onPier) { p.x = 60; p.y = PIER.y; } else if (s.lagoon) { p.x = p.lane ? LANE_X1 + 8 : LAGOON_X - 8; p.y = 230; } else { p.x = WATER_X + 8; p.y = 230; }
            sayP(p, 'SOLID GROUND!', 1.5);
        }
    }
}

function townUpdate(dt) {
    for (const k in signGlitch) signGlitch[k] = Math.max(0, signGlitch[k] - dt);
    storeSwing = Math.max(0, storeSwing - dt);
    awningFlipT = Math.max(0, awningFlipT - dt);
    CAR.dentT = Math.max(0, CAR.dentT - dt);
    SCORE.glitchT = Math.max(0, SCORE.glitchT - dt);
    if (clock > SCORE.nextAt) { SCORE.nextAt = clock + rnd(40, 70); if (Math.random() < 0.5) SCORE.home++; else SCORE.away++; if (SCORE.home > 20 || SCORE.away > 20) SCORE.home = SCORE.away = 0; }
    floodT = Math.max(0, floodT - dt);
    if (live.ok && liveRaining() && live.code != null && [63, 65, 67, 81, 82, 95, 96, 99].includes(live.code)) floodT = Math.max(floodT, 2);   // heavy real rain
    tar.t = Math.max(0, tar.t - dt);
    bloomT = Math.max(0, bloomT - dt);
    popT = Math.max(0, popT - dt);
    SNOWMAN.meltT = Math.max(0, SNOWMAN.meltT - dt);
    if (!fruitStock && clock > fruitBackAt) fruitStock = true;
    if (liveRaining() && gardenWilt) gardenWilt = false;
    // Car alarm
    if (CAR.alarmT > 0) {
        CAR.alarmT -= dt;
        if (Math.floor(CAR.alarmT * 2) !== Math.floor((CAR.alarmT + dt) * 2)) { word(CAR.x, CAR.y - 24, 'WEE-OO!', Math.floor(CAR.alarmT * 2) % 2 ? '#ff3a3a' : '#5a8aff'); if (settings.sfx) tone('square', 880, 660, 0.4, 0.05); }
    }
    // Fires burn, smoke, then the truck (or the rain) puts them out
    FLAMMABLE.forEach(o => {
        o.sootT = Math.max(0, o.sootT - dt);
        if (o.can && o.tipT > 0) { o.tipT -= dt; o.lidX += o.lidV * dt; o.lidV *= Math.pow(0.3, dt); }
        if (o.fireT <= 0) return;
        o.fireT -= dt;
        if (Math.random() < dt * 6) particles(o.x + rnd(-3, 3), o.y - 12, 1, '#6a6a6a', 2, 14, 1.6);
        if (liveRaining() || clouds.some(c => Math.abs((c.p ? c.p.x : c.x) - o.x) < 16)) extinguish(o, true);
        if (o.fireT <= 0 && o.sootT <= 0) extinguish(o, false);
    });
    if (!truck) {
        const o = FLAMMABLE.find(o => o.fireT > 0 && !o.served);
        if (o) { o.served = true; truck = { x: Math.max(130, o.x - 220), target: o, phase: 'drive', t: 0 }; }
    }
    if (truck) {
        truck.t += dt;
        if (truck.phase === 'drive') {
            truck.x += 110 * dt;
            if (Math.floor(truck.t * 2) !== Math.floor((truck.t - dt) * 2) && settings.sfx) tone('square', truck.t % 1 < 0.5 ? 960 : 720, truck.t % 1 < 0.5 ? 720 : 960, 0.45, 0.04);
            if (truck.x >= truck.target.x - 22) { truck.phase = truck.target.fireT > 0 ? 'spray' : 'leave'; truck.t = 0; }
        } else if (truck.phase === 'spray') {
            const o = truck.target;
            if (Math.random() < 0.8) fx.push({ k: 'dot', x: truck.x + 10, y: 236, vx: (o.x - truck.x - 10) / 0.6, vy: (o.y - 242) / 0.6 - 15, color: '#9ad0f0', t: 0, life: 0.6 });
            if (truck.t > 1.4) {
                extinguish(o, false);
                const by = people.find(p => !p.dog && visible(p) && Math.abs(p.x - o.x) < 70);
                if (by) sayP(by, pick(['HOORAY!', 'MY HERO!', 'PHEW!']), 1.8);
                truck.phase = 'leave'; truck.t = 0;
            }
        } else {
            truck.x += 110 * dt;
            if (truck.x > Math.min(truck.target.x + 260, LAGOON_X + 20)) truck = null;
        }
    }
    // Icicles fall and bonk whoever is underneath
    fallingIce.forEach(f => {
        f.vy += 260 * dt; f.y += f.vy * dt;
        people.forEach(p => {
            if (p.dog || p.swim || f.hit.has(p) || Math.abs(p.x - f.x) > 5 || f.y < p.y - 24 || f.y > p.y - 8) return;
            f.hit.add(p);
            if (p.bonkT <= 0) { p.bonkT = 3; p.dizzyT = 2; word(p.x, p.y - 40, 'CLONK!', '#bfefff'); SFX.bonk(); sayP(p, 'OW! ICICLE!', 1.6); annoy(p, 'hail'); unlock('icicle_drop'); addScore(10); }
        });
    });
    fallingIce = fallingIce.filter(f => { if (f.y > 228) { particles(f.x, 226, 3, '#dff6ff', 2, 10, 0.5); return false; } return true; });
    // Black ice: anyone walking over the frozen puddle slips
    if (puddleIce) people.forEach(p => {
        if (p.dog || p.swim || p.spun || p.downT > 0 || p.frozenT > 0 || !inPuddle(p) || Math.abs(p.tx - p.x) < 2 || clock - (p.slipAt || -9) < 4) return;
        p.slipAt = clock; p.downT = 1.2; p.vx = p.face * 45;
        word(p.x, p.y - 32, 'WHOA-WHOA-WHOA!', '#bfefff'); SFX.bonk(); annoy(p, 'freeze'); unlock('black_ice'); addScore(10);
    });
    // Ice fishing
    if (bayIce && Math.random() < dt * 0.05) { const g = P('gus'); if (!g.swim && !g.skate) sayP(g, pick(['ICE FISHING!', 'BRRR, THE FISH ARE FROZEN TOO.', 'NOW THIS IS FISHING!']), 2); }
    // Water tower leak fills the puddle and drips on people below
    if (TOWER.leakT > 0) {
        TOWER.leakT -= dt; puddleT = Math.max(puddleT, 25);
        people.forEach(p => { if (!p.dog && Math.abs(p.x - TOWER.x) < 5 && clock - (p.leakAt || -9) > 3) { p.leakAt = clock; p.wetT = Math.max(p.wetT, 10); word(p.x, p.y - 34, 'DRIP!', '#7fc8ff'); } });
    }
    // Gutters overflow under rain clouds
    GUTTERS.forEach(g => {
        g.t = Math.max(0, g.t - dt);
        if (liveRaining() || clouds.some(c => { const cx = c.p ? c.p.x : c.x; return cx > g.bx1 - 10 && cx < g.bx2 + 10; })) g.t = Math.max(g.t, 1.5);
        if (g.t <= 0) return;
        people.forEach(p => {
            if (p.dog || p.swim || Math.abs(p.x - (g.x + 3)) > 4 || clock - (p.gutterAt || -9) < 4) return;
            p.gutterAt = clock; p.wetT = Math.max(p.wetT, 12);
            word(p.x, p.y - 36, 'GUTTER!', '#7fc8ff'); sayP(p, 'HEY!! GLUG!', 1.5); annoy(p, 'soak'); unlock('downspout'); addScore(10);
        });
    });
    // Flooded road: people near the curb get wet feet; Kip splashes in it on purpose
    if (floodT > 0) {
        people.forEach(p => { if (!p.dog && !p.swim && p.y > 230 && p.x > 150 && p.x < LAGOON_X) p.wetT = Math.max(p.wetT, 5); });
        const kip = P('kip');
        if (kip.activity !== 'splash' && !protest && !kip.swim && !kip.spun && kip.downT <= 0 && kip.frozenT <= 0 && kip.zapT <= 0 && kip.lostT <= 0 && !kip.skate && Math.random() < dt * 0.3) {
            kip.activity = 'splash'; kip.tx = rnd(190, 460); kip.ty = 234; kip.wait = 3;
        }
        if (kip.activity === 'splash' && Math.abs(kip.tx - kip.x) < 2 && Math.random() < dt * 2) { particles(kip.x, 236, 8, '#7fc8ff', 5, 30, 0.8); word(kip.x, kip.y - 32, 'SPLOOSH!', '#7fc8ff'); }
    }
    // Market fruit rolls down the street and trips people
    rollingFruit.forEach(f => {
        f.t += dt;
        if (f.y < 232) { f.vy += 160 * dt; f.y += f.vy * dt; if (f.y >= 232) { f.y = 232; f.vy = 0; } }
        f.x += f.vx * dt; f.vx *= Math.pow(0.6, dt);
        people.forEach(p => {
            if (p.dog || p.swim || f.tripped.has(p) || Math.abs(p.vx) > 0 || Math.abs(f.vx) < 10 || Math.abs(p.x - f.x) > 4 || Math.abs(p.y - f.y) > 6 || p.downT > 0) return;
            f.tripped.add(p); p.downT = 1; p.vx = f.vx * 0.5; word(p.x, p.y - 30, 'WHOOPS!', '#ff9a2a');
        });
    });
    rollingFruit = rollingFruit.filter(f => f.t < 7);
    // Laundry flies off the line and lands on someone's head
    laundry.forEach(it => {
        if (it.state === 'fly') {
            it.vy += 45 * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.vx *= Math.pow(0.5, dt);
            const p = people.find(p => !p.dog && !p.swim && visible(p) && !p.laundryT && Math.abs(p.x - it.x) < 7 && it.y >= p.y - 26 && it.y <= p.y - 8);
            if (p) {
                p.laundry = { kind: it.kind, c: it.c }; p.laundryT = 8; it.state = 'gone'; it.backAt = clock + 15;
                word(p.x, p.y - 40, it.kind === 'sock' ? 'SOCK HEAD!' : 'LAUNDRY DAY!', '#ffffff');
                sayP(p, pick(['WHO TURNED OUT THE LIGHTS?', 'IS THIS... A SOCK?!', 'I CAN\'T SEE!']), 2);
                annoy(p, 'gust'); unlock('laundry_day'); addScore(10);
            } else if (it.y > 234) { it.state = 'gone'; it.backAt = clock + 15; }
        } else if (it.state === 'gone' && clock > it.backAt) { it.state = 'hung'; it.x = it.hx; it.y = lineY(it.hx) + 1; }
    });
    // Bees chase people through the garden (no stings, just running and yelling)
    bees.forEach(b => {
        b.t += dt;
        if (!b.target || b.target.swim || b.stung.has(b.target)) {
            b.target = people.filter(p => !p.dog && !p.swim && !p.spun && visible(p) && !b.stung.has(p)).sort((p, q) => dist(b.x, b.y, p.x, p.y) - dist(b.x, b.y, q.x, q.y))[0] || null;
        }
        const tx = b.target ? b.target.x : b.x + Math.sin(b.t * 3) * 10, ty = b.target ? b.target.y - 18 : b.y;
        const d = dist(b.x, b.y, tx, ty);
        if (d > 1) { b.x += (tx - b.x) / d * Math.min(d, 55 * dt); b.y += (ty - b.y) / d * Math.min(d, 55 * dt) + Math.sin(b.t * 14) * 0.5; }
        if (b.target && d < 6) {
            const p = b.target;
            b.stung.add(p);
            if (p.downT <= 0 && p.frozenT <= 0 && p.zapT <= 0 && !p.onPier) { p.tx = clampWalk(p, p.x + (Math.random() < 0.5 ? -70 : 70)); p.ty = p.y; p.wait = 2; p.activity = 'flee'; }
            sayP(p, pick(['BEES! BEES!', 'NOT THE BEES!', 'AAAH!']), 1.6); annoy(p, 'pollen'); unlock('bee_line'); addScore(8);
        }
    });
    bees = bees.filter(b => b.t < 8);
    // The cafe's porch bug zapper catches mosquitoes after dark
    if (nightish()) swarms = swarms.filter(s => {
        if (dist(s.x, s.y, ZAPPER.x, ZAPPER.y) > 26) return true;
        fx.push({ k: 'arc', x1: s.x, y1: s.y, x2: ZAPPER.x, y2: ZAPPER.y, t: 0, life: 0.3 });
        word(ZAPPER.x, ZAPPER.y - 12, 'ZZT! ZZT!', '#7fe3ff'); SFX.snap(); unlock('night_light');
        return false;
    });
    // Popcorn rains on the ball field
    if (popT > 0 && Math.random() < dt * 25) fx.push({ k: 'pop', x: rnd(630, 770), y: rnd(130, 160), vx: rnd(-8, 8), ph: 0, t: 0, life: 2.2 });
    // People: jumps, bathrobes, laundry on heads
    people.forEach(p => {
        p.jumpT = Math.max(0, (p.jumpT || 0) - dt);
        p.robeT = Math.max(0, (p.robeT || 0) - dt);
        if (p.laundryT > 0) { p.laundryT -= dt; if (p.laundryT <= 0) { p.laundry = null; sayP(p, 'THAT\'S BETTER.', 1.2); } }
    });
    // Leaves, newspapers, popcorn
    fx.forEach(f => {
        if (f.k === 'paper' || f.k === 'leaf') { f.x += f.vx * dt; f.vx *= Math.pow(0.6, dt); f.y += Math.sin(clock * 5 + f.ph) * 0.6 + 12 * dt; }
        if (f.k === 'pop') { f.x += f.vx * dt; f.y = Math.min(f.y + 60 * dt, 226); }
    });
}

// ---- drawing ----
function outlined(rects, c) { rects.forEach(([x, y, w, h]) => px(x - 1, y - 1, w + 2, h + 2, INK)); rects.forEach(([x, y, w, h]) => px(x, y, w, h, c)); }

function drawIce(x, y, w, h) {
    ctx.globalAlpha = 0.88; px(x, y, w, h, '#d8f0ff'); ctx.globalAlpha = 1;
    for (let i = 7; i < w; i += 23) { px(x + i, y + 4 + (i * 7) % (h - 10), 6, 1, '#9ac8e8'); px(x + i + 5, y + 5 + (i * 7) % (h - 10), 4, 1, '#9ac8e8'); px(x + i + 2, y + 14 + (i * 3) % (h - 20), 1, 5, '#9ac8e8'); }
    for (let i = 3; i < w; i += 31) px(x + i, y + 2, 8, 1, '#ffffff');
}

function drawFlames(o) {
    const h = o.id === 'awning' ? 10 : o.id.startsWith('hedge') ? 9 : 8;
    for (let i = 0; i < 5; i++) {
        const fh = h * rnd(0.5, 1), fx0 = o.x - 6 + i * 3;
        px(fx0, o.y - 6 - fh, 3, fh, '#ff3a1a'); px(fx0 + 1, o.y - 5 - fh * 0.7, 1, fh * 0.7, '#ffb02a');
        if (i === 2) px(fx0 + 1, o.y - 4 - fh * 0.4, 1, fh * 0.4, '#fff08a');
    }
}

function drawGarden() {
    for (let i = 0; i < 4; i++) {
        px(206 + i * 9, 218, 6, 8, '#6a4a2a');
        if (gardenWilt) { px(207 + i * 9, 214, 4, 4, '#8a8a3a'); px(206 + i * 9 + (i % 2 ? 4 : 0), 216, 2, 2, '#a83a2a'); }
        else { px(207 + i * 9, 212, 4, 6, '#2e8a3a'); px(208 + i * 9, 211, 2, 2, '#e84a3a'); if (bloomT > 0) { px(206 + i * 9, 208, 3, 3, ['#ff9ad0', '#ffe14a', '#b05aff', '#ffffff'][i]); px(209 + i * 9, 206, 3, 3, ['#ffe14a', '#ff9ad0', '#ffffff', '#ff6a6a'][i]); } }
    }
    px(SPOTS.garden.x + 12, SPOTS.garden.y - 6, 8, 6, '#9aa8b8'); px(SPOTS.garden.x + 20, SPOTS.garden.y - 8, 4, 2, '#9aa8b8');
}

function drawLaundry(it, x, y) {
    const c = it.c;
    if (it.kind === 'shirt') outlined([[x - 4, y, 8, 6], [x - 6, y, 2, 3], [x + 4, y, 2, 3]], c);
    else if (it.kind === 'sock') outlined([[x - 1, y, 3, 5], [x - 1, y + 4, 5, 2]], c);
    else if (it.kind === 'pants') outlined([[x - 3, y, 7, 3], [x - 3, y + 3, 3, 5], [x + 1, y + 3, 3, 5]], c);
    else { outlined([[x - 4, y, 8, 8]], c); px(x - 4, y + 5, 8, 1, '#ffffff'); }
}

// Things behind the townsfolk
function drawTownBack(day) {
    // Hedge flowers in bloom
    if (bloomT > 0) HEDGES.forEach(([x, w], j) => { for (let i = 1; i < w - 1; i += 3) px(x + i, 194 + ((i + j) % 3), 2, 2, ['#ff9ad0', '#ffe14a', '#ffffff', '#b05aff'][(i + j) % 4]); });
    // Downspouts on the buildings, overflowing in the rain
    GUTTERS.forEach(g => {
        px(g.x - 1, g.y, 2, 200 - g.y, '#7a7a8a');
        if (g.t > 0) for (let i = 0; i < 6; i++) { const k = ((clock * 3 + i / 6) % 1); px(g.x + 1 + k * 4, 198 + k * 26, 1, 3, '#7fc8ff'); }
    });
    // Icicles hanging from the cafe awning, the market awning and the gazebo
    ICICLE_SPOTS.forEach(s => { if (icicles[s.key]) for (let xx = s.x1; xx <= s.x2; xx += 4) { px(xx, s.y, 2, 2, '#e8f8ff'); px(xx, s.y + 2, 1, 2 + (xx % 3), '#bfe8ff'); } });
    // The water tower leak
    if (TOWER.leakT > 0) {
        for (let yy = TOWER.y; yy < 224; yy += 3) px(TOWER.x + Math.sin(yy * 0.3 + clock * 8) * 1, yy, 1, 2, '#7fc8ff');
        if (Math.random() < 0.5) particles(TOWER.x, 224, 1, '#9ad0f0', 3, 10, 0.4);
    }
    // Market fruit on the stand
    if (fruitStock) for (let i = 0; i < 7; i++) px(388 + i * 3, 210, 2, 2, ['#e83a2a', '#ff9a2a', '#ffe14a', '#5be37d'][i % 4]);
    // The cafe's porch bug zapper (glows blue after dark)
    px(ZAPPER.x - 3, ZAPPER.y - 3, 6, 6, INK); px(ZAPPER.x - 2, ZAPPER.y - 2, 4, 4, nightish() ? '#7fa8ff' : '#5a6a8a');
    if (nightish()) { ctx.globalAlpha = 0.25; ctx.fillStyle = '#7fa8ff'; ctx.beginPath(); ctx.arc(ZAPPER.x, ZAPPER.y, 8, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    // Scoreboard on the snack shack roof
    px(716, 158, 2, 7, INK); px(742, 158, 2, 7, INK);
    px(709, 143, 42, 16, INK); px(710, 144, 40, 14, '#1a2a1a');
    ptext('HOME AWAY', 730, 145, '#ffe14a');
    const sc = SCORE.glitchT > 0 ? [pick(['88', '-3', '??', '99', '0']), pick(['88', '-3', '??', '11', '7'])] : [String(SCORE.home), String(SCORE.away)];
    ptext(sc[0], 719, 152, '#ff6a3a'); ptext(sc[1], 741, 152, '#ff6a3a');
    // Laundry line between two palms
    for (let x = LINE.x1; x < LINE.x2; x += 2) px(x, lineY(x), 2, 1, '#e8e0c0');
    laundry.forEach(it => { if (it.state === 'hung') drawLaundry(it, it.x, it.y + Math.round(Math.sin(clock * 2 + it.hx) * 0.6)); });
    // Fountain at the end of Main Street (an ice sculpture when frozen)
    const f = FOUNTAIN;
    outlined([[f.x - 11, f.y - 6, 22, 6]], '#b8b0a0'); px(f.x - 11, f.y - 6, 22, 1, '#d8d0c0');
    px(f.x - 9, f.y - 5, 18, 2, fountainIce ? '#dff6ff' : '#5aa0e0');
    outlined([[f.x - 1, f.y - 15, 3, 9]], '#b8b0a0');
    for (let i = 0; i < 12; i++) {
        const k = fountainIce ? (i % 6) / 6 + 0.08 : (clock * 1.4 + i / 12) % 1, side = i % 2 ? 1 : -1;
        const xx = f.x + side * k * 10, yy = f.y - 15 - Math.sin(k * Math.PI) * 9 + k * 9;
        px(xx, yy, fountainIce ? 2 : 1, fountainIce ? 2 : 2, fountainIce ? '#c8ecff' : '#9ad0f0');
    }
    if (fountainIce && Math.floor(clock * 3) % 3 === 0) px(f.x + 4, f.y - 20, 1, 1, '#ffffff');
    // Bench under the oak
    const bn = FLAMMABLE[6], bc = bn.sootT > 0 || bn.fireT > 0 ? '#3a2a20' : '#9a6a3a';
    outlined([[bn.x - 8, bn.y - 7, 16, 2], [bn.x - 8, bn.y - 4, 16, 2]], bc); px(bn.x - 7, bn.y - 2, 1, 2, INK); px(bn.x + 6, bn.y - 2, 1, 2, INK);
    // Trash cans (on their side after a gust, with the lid rolling away)
    FLAMMABLE.filter(o => o.can).forEach(o => {
        const c = o.sootT > 0 || o.fireT > 0 ? '#2a2a2a' : '#6a8a7a';
        if (o.tipT > 0) {
            outlined([[o.x - 6, o.y - 5, 11, 5]], c);
            px(o.x + 6, o.y - 2, 2, 1, '#e8e0c0'); px(o.x + 9, o.y - 1, 2, 1, '#c8a03a'); px(o.x + 12, o.y - 2, 1, 1, '#e86a2a');
            outlined([[o.lidX - 3, o.y - 3, 1, 4]], '#5a7a6a');
        } else { outlined([[o.x - 4, o.y - 10, 8, 10]], c); px(o.x - 5, o.y - 11, 10, 2, '#4a6a5a'); px(o.x - 2, o.y - 8, 1, 6, '#00000033'); }
    });
    // Grill in the park
    const gr = FLAMMABLE[4];
    outlined([[gr.x - 5, gr.y - 9, 10, 4]], gr.sootT > 0 ? '#1a1a1a' : '#2a2a2a'); px(gr.x - 4, gr.y - 5, 1, 5, INK); px(gr.x + 3, gr.y - 5, 1, 5, INK);
    if (gr.fireT <= 0 && Math.random() < 0.05) particles(gr.x, gr.y - 11, 1, '#c8c8c8', 1, 8, 1);
    // Soot on a hedge or the cafe awning that just burned
    FLAMMABLE.forEach(o => { if (!o.can && o.id !== 'bench' && o.id !== 'grill' && o.sootT > 0) { ctx.globalAlpha = 0.6; px(o.x - 8, o.y - (o.id === 'awning' ? 4 : 5), 16, 6, '#1a1a1a'); ctx.globalAlpha = 1; } });
    // Winter snowman (a puddle with a carrot and a hat after a heat wave)
    if (isWinter()) {
        const s = SNOWMAN;
        if (s.meltT > 0) { px(s.x - 8, s.y - 2, 16, 2, '#bfe8ff'); px(s.x - 2, s.y - 3, 3, 1, '#ff8a2a'); px(s.x + 3, s.y - 4, 5, 2, '#1a1a1a'); }
        else {
            outlined([[s.x - 5, s.y - 8, 10, 8], [s.x - 4, s.y - 14, 8, 6], [s.x - 3, s.y - 19, 6, 5]], '#ffffff');
            px(s.x - 1, s.y - 17, 1, 1, '#000'); px(s.x + 1, s.y - 17, 1, 1, '#000'); px(s.x + 3, s.y - 16, 3, 1, '#ff8a2a');
            outlined([[s.x - 3, s.y - 22, 6, 2]], '#1a1a1a'); px(s.x - 1, s.y - 11, 1, 1, '#000'); px(s.x - 1, s.y - 9, 1, 1, '#000');
        }
    }
    // Fires on the back objects
    FLAMMABLE.forEach(o => { if (o.fireT > 0) drawFlames(o); });
}

// Things in front of the townsfolk (on the road, in the air)
function drawTownFront() {
    // Flooded road
    if (floodT > 0) {
        const a = Math.min(1, floodT / 2) * 0.8;
        ctx.globalAlpha = a; px(150, 232, LAGOON_X - 150, 24, '#4a8ad0'); ctx.globalAlpha = 1;
        for (let i = 0; i < 14; i++) px(150 + ((i * 53 + clock * 12) % (LAGOON_X - 160)), 236 + (i % 4) * 4, 7, 1, '#bfe8ff');
    }
    // Tar bubbles in a heat wave
    if (tar.t > 0) for (let i = 0; i < 5; i++) { const r = (clock * 2 + i * 0.37) % 1; px(tar.x - 12 + i * 6, 244 - r * 2, 2 + Math.round(r * 2), 2, '#1a1a1a'); }
    // The mayor's car
    const c = CAR, flash = c.alarmT > 0 && Math.floor(clock * 6) % 2;
    outlined([[c.x - 13, c.y - 9, 26, 6], [c.x - 7, c.y - 14, 14, 5]], '#3a6ad0');
    px(c.x - 6, c.y - 13, 5, 3, '#a8d8f0'); px(c.x + 1, c.y - 13, 5, 3, '#a8d8f0');
    px(c.x - 13, c.y - 7, 2, 2, flash ? '#ffe14a' : '#fff6c0'); px(c.x + 11, c.y - 7, 2, 2, flash ? '#ff3a3a' : '#e83a2a');
    px(c.x - 4, c.y - 5, 8, 2, '#ffffff'); px(c.x - 2, c.y - 5, 4, 1, '#1a3ac8');
    if (c.dentT > 0) { px(c.x - 4, c.y - 14, 2, 1, '#1a3a8a'); px(c.x + 2, c.y - 14, 2, 1, '#1a3a8a'); px(c.x - 9, c.y - 9, 2, 1, '#1a3a8a'); px(c.x + 6, c.y - 9, 2, 1, '#1a3a8a'); }
    outlined([[c.x - 10, c.y - 3, 4, 3], [c.x + 6, c.y - 3, 4, 3]], '#2a2a2a');
    // The fire truck
    if (truck) {
        const x = Math.round(truck.x), y = 252;
        ctx.globalAlpha = truck.phase === 'leave' ? clamp(1 - (truck.x - truck.target.x - 200) / 60, 0, 1) : 1;
        outlined([[x - 16, y - 11, 24, 8], [x + 8, y - 13, 9, 10]], '#e8302a');
        px(x + 10, y - 12, 5, 4, '#a8d8f0'); px(x - 14, y - 14, 20, 2, '#c0c0c8');
        for (let i = 0; i < 5; i++) px(x - 13 + i * 4, y - 15, 1, 2, '#c0c0c8');
        px(x + 11, y - 15, 3, 2, Math.floor(clock * 8) % 2 ? '#ff3a3a' : '#5a8aff');
        px(x - 16, y - 7, 24, 1, '#ffffff');
        outlined([[x - 12, y - 3, 4, 3], [x + 10, y - 3, 4, 3]], '#2a2a2a');
        ctx.globalAlpha = 1;
    }
    // Rolling fruit, falling icicles, flying laundry
    rollingFruit.forEach(f => px(f.x - 1, f.y - 2, 3, 3, f.c));
    fallingIce.forEach(f => { px(f.x, f.y, 1, 4, '#dff6ff'); px(f.x - 1, f.y, 3, 1, '#ffffff'); });
    laundry.forEach(it => { if (it.state === 'fly') drawLaundry(it, it.x, it.y); });
    // Bees
    bees.forEach(b => { px(b.x - 1, b.y, 3, 2, '#ffd23a'); px(b.x, b.y, 1, 2, '#1a1420'); if (Math.floor(clock * 20) % 2) px(b.x - 1, b.y - 2, 2, 1, '#ffffff'); });
    // Birds perched along each rainbow, and leaves, newspapers and popcorn in the air
    rainbows.forEach(r => {
        if (r.t < 1.2 || r.t > r.life - 1) return;
        const cxr = (r.x1 + r.x2) / 2, rad = (r.x2 - r.x1) / 2;
        [0.32, 0.5, 0.66].forEach((k, i) => {
            const an = Math.PI * k, bx = cxr - Math.cos(an) * rad, by = r.y - Math.sin(an) * rad * 0.8 - 3;
            px(bx - 2, by - 1, 4, 3, '#3a3a4a'); px(bx + (i % 2 ? -3 : 2), by, 1, 1, '#ffa02a');
            if (Math.floor(clock * 2 + i) % 5 === 0) px(bx - 3, by - 3, 6, 1, '#3a3a4a');
        });
    });
    fx.forEach(f => {
        if (f.k === 'paper') { px(f.x - 2, f.y - 1, 5, 4, '#f0f0e8'); px(f.x - 1, f.y, 3, 1, '#8a8a8a'); px(f.x - 1, f.y + 2, 3, 1, '#8a8a8a'); }
        else if (f.k === 'leaf') px(f.x, f.y, 2, 1, f.c);
        else if (f.k === 'pop') { px(f.x, f.y, 2, 2, '#fff6d0'); px(f.x + 1, f.y, 1, 1, '#ffe14a'); }
    });
}

// ---------- Seaside Lane: beach cottages past the marina (the third area of town) ----------

const LANE_ACTS = ['porch', 'mailbox', 'lanegarden', 'lanestroll', 'swing', 'sprinkler', 'treat', 'watch'];
const LSPOTS = { porch: { x: 1046, y: 221 }, mailbox: { x: 1072, y: 226 }, lanegarden: { x: 1342, y: 224 }, swing1: { x: 1262, y: 229 }, swing2: { x: 1278, y: 229 }, sprinkler: { x: 1192, y: 231 } };
const COTTAGES = [{ x: 990, w: 50, wall: '#ffe08a', roof: '#c85a3a' }, { x: 1080, w: 50, wall: '#a8e0c8', roof: '#3a6a8a' }, { x: 1300, w: 50, wall: '#ffb0c8', roof: '#8a3a5a' }];
const MAILBOX = { x: 1066, y: 214, burstT: 0 };
const SPRINKLER = { x: 1192, y: 231, ice: false };
const DOGHOUSE = { x: 1374, y: 230, wakeT: 0 };
const GNOME = { x: 1404, y: 230, gone: false, tipT: 0, walkT: 0, ox: 0 };
// Biscuit, the lane's dog: asleep in his doghouse until you bother him (drawn like Pepper, with his own colors)
const BISCUIT = { out: false, x: 1374, y: 232, tx: 1374, face: -1, t: 0, target: null, caught: new Set(), shakeT: 0,
    skin: '#c8a06a', hair: '#8a6a3a', staticT: 0, heatT: 0, sayT: 0, say: '' };
const ROCKER = { x: 1050, y: 214, flipT: 0 };
const POOL = { x: 1162, y: 230, ice: false, dryT: 0 };   // the twins' inflatable kiddie pool
const VANE = { x: 1325, y: 132, a: 0, spinT: 0, glowT: 0 };   // weathervane on the pink cottage
const chimneyX = c => c.x + c.w - 14;   // chimney on the right side of each roof (top at y 145)
const SWINGS = { x1: 1252, x2: 1290, top: 190 };

function laneChoose(p) {
    if (p.activity === 'treat' || p.activity === 'watch') return false;
    const bag = [];
    p.routine.forEach(([a, w]) => { for (let i = 0; i < w; i++) bag.push(a); });
    const a = pick(bag);
    p.activity = a;
    const sp = a === 'swing' ? (p.id === 'milo' ? LSPOTS.swing1 : LSPOTS.swing2) : a === 'pool' ? { x: POOL.x + (p.id === 'milo' ? -5 : 5), y: 229 } : a === 'lanestroll' ? { x: rnd(LANE_X1 + 10, LANE_X2 - 10), y: rnd(222, 232) } : LSPOTS[a];
    p.tx = sp.x; p.ty = sp.y;
    p.wait = a === 'porch' ? rnd(15, 25) : a === 'swing' ? rnd(12, 20) : rnd(5, 10);
    return true;
}

function laneZap(x, y, target) {
    if (!target && Math.abs(x - MAILBOX.x) < 9 && y > MAILBOX.y - 10 && y < MAILBOX.y + 14) {
        bolt(MAILBOX.x, MAILBOX.y); SFX.zap(); MAILBOX.burstT = 6;
        for (let i = 0; i < 8; i++) fx.push({ k: 'paper', x: MAILBOX.x, y: MAILBOX.y - 2, vx: rnd(-70, 70), ph: rnd(0, 6), t: 0, life: 2.5 });
        word(MAILBOX.x, MAILBOX.y - 14, 'SPECIAL DELIVERY!', '#ffffff');
        setTimeout(() => sayP(P('opal'), 'MY GRANDKIDS\' LETTERS!', 2), 500);
        unlock('special_delivery'); addScore(15);
        return true;
    }
    // Zap the doghouse: Biscuit charges out and chases the lane folks around
    if (!target && Math.abs(x - DOGHOUSE.x) < 12 && y > 212 && y < 236) {
        bolt(DOGHOUSE.x, 216); SFX.zap(); SFX.woof();
        word(DOGHOUSE.x, 204, 'WOOF! WOOF! WOOF!');
        Object.assign(BISCUIT, { out: true, x: DOGHOUSE.x, y: 232, t: 0, target: null, caught: new Set() });
        return true;
    }
    // Zap the gnome: it comes to life and waddles about... then freezes when someone looks
    if (!target && !GNOME.gone && Math.abs(x - (GNOME.x + GNOME.ox)) < 9 && y > 212 && y < 236) {
        bolt(GNOME.x + GNOME.ox, 216); SFX.zap(); GNOME.walkT = 4; GNOME.tipT = 0;
        word(GNOME.x, 206, 'BZZT... HUP HUP!', '#7fe3ff');
        return true;
    }
    // Zap a chimney: a puff of soot over everyone near that cottage
    for (const c of COTTAGES) {
        const cx = chimneyX(c) + 3;
        if (Math.abs(x - cx) > 7 || y < 138 || y > 160) continue;
        bolt(cx, 145); SFX.zap(); noise(0.5, 0.3, 400, 0.5);
        particles(cx, 140, 20, '#2a2a2a', 10, 20, 2); c.sootT = 3;
        word(cx, 130, 'POOF!', '#8a8a8a');
        let hit = 0;
        people.forEach(p => { if (p.lane && !p.swim && Math.abs(p.x - (c.x + c.w / 2)) < 32) { p.sootT = 7; hit++; sayP(p, pick(['COUGH! COUGH!', 'WHO LIT THE FIREPLACE?!', 'I\'M ALL SOOTY!']), 1.8); annoy(p, 'shock'); } });
        if (hit) { unlock('chimney_sweep'); addScore(10 * hit); }
        return true;
    }
    // Zap the weathervane: a direct hit, spinning and glowing
    if (Math.abs(x - VANE.x) < 9 && y > VANE.y - 8 && y < VANE.y + 16) {
        bolt(VANE.x, VANE.y - 2); SFX.zap(); VANE.glowT = 3; VANE.spinT = 3;
        word(VANE.x, VANE.y - 14, 'DIRECT HIT!', '#ffe14a'); unlock('weathervane'); addScore(15);
        return true;
    }
    return false;
}

// Biscuit shakes himself dry all over whoever is near
function biscuitShake() {
    const bx = BISCUIT.out ? BISCUIT.x : DOGHOUSE.x;
    BISCUIT.shakeT = 1.4; DOGHOUSE.wakeT = Math.max(DOGHOUSE.wakeT, 2);
    word(bx, 206, 'SHAKE SHAKE SHAKE!', '#7fc8ff'); SFX.splash();
    for (let i = 0; i < 18; i++) fx.push({ k: 'dot', x: bx, y: 222, vx: rnd(-90, 90), vy: rnd(-60, -10), color: '#7fc8ff', t: 0, life: rnd(0.5, 1) });
    let hit = 0;
    people.forEach(p => { if (!p.dog && !p.swim && Math.abs(p.x - bx) < 34) { p.wetT = Math.max(p.wetT, 10); hit++; sayP(p, pick(['EWW! WET DOG!', 'BISCUIT, NO!', 'NOW I SMELL LIKE DOG!']), 1.8); } });
    if (hit) { unlock('wet_dog'); addScore(10 * hit); }
}

function laneTool(id, x, y, ex, ey) {
    if (x < LANE_X1 - 30) return;
    if (id === 'freeze' && !SPRINKLER.ice && dist(x, y, SPRINKLER.x, SPRINKLER.y - 6) < 55) { SPRINKLER.ice = true; word(SPRINKLER.x, SPRINKLER.y - 22, 'FROZEN FOUNTAIN... ER, SPRINKLER!', '#bfefff'); unlock('frozen_sprinkler'); }
    // Kiddie pool: freeze it into a tiny rink, dry it up with heat, refill it with rain
    if (id === 'freeze' && !POOL.ice && POOL.dryT <= 0 && dist(x, y, POOL.x, POOL.y) < 55) {
        POOL.ice = true; word(POOL.x, POOL.y - 18, 'TINY RINK!', '#bfefff');
        if (people.some(p => p.activity === 'pool' && Math.abs(p.tx - p.x) < 3)) unlock('tiny_rink');
    }
    if (id === 'heat' && POOL.dryT <= 0 && dist(x, y, POOL.x, POOL.y) < 55) {
        POOL.dryT = 25; POOL.ice = false; word(POOL.x, POOL.y - 18, 'EVAPORATED!', '#ff9a3a');
        people.filter(p => p.activity === 'pool').forEach(p => sayP(p, 'AWW! WHERE\'D THE WATER GO?', 1.8));
        unlock('dry_spell'); addScore(10);
    }
    if (id === 'downpour' && POOL.dryT > 0 && Math.abs(x - POOL.x) < 40) { POOL.dryT = 0; word(POOL.x, POOL.y - 18, 'REFILLED!', '#7fc8ff'); }
    // Rain on Biscuit or his doghouse: he shakes it off on the neighbors
    if (id === 'downpour' && (Math.abs(x - DOGHOUSE.x) < 30 || (BISCUIT.out && Math.abs(x - BISCUIT.x) < 25))) BISCUIT.shakeAt = clock + 1.2;   // on the game clock, so it can't be delayed
    if (id === 'gust') {
        let dx = ex - x, dy = ey - y, len = Math.hypot(dx, dy);
        if (len < 12) { dx = 60; dy = 0; len = 60; }
        const near = (px0, py0, r) => { const k = clamp(((px0 - x) * dx + (py0 - y) * dy) / (len * len), 0, 1); return dist(px0, py0, x + dx * k, y + dy * k) < r; };
        people.forEach(p => {
            if (p.activity !== 'swing' || Math.abs(p.tx - p.x) > 2 || !near(p.x, p.y - 14, 50)) return;
            p.loopT = 1.6; p.dizzyT = 3;
            word(p.x, p.y - 44, 'LOOP-DE-LOOP!', '#ffe14a'); sayP(p, 'WHEEEEEE!', 1.8);
            unlock('loop_de_loop'); addScore(15);
        });
        if (near(DOGHOUSE.x, 222, 40)) { DOGHOUSE.wakeT = 3; word(DOGHOUSE.x, 206, 'ARF?'); }
        const ux = dx / len;
        // The gnome tips over; Opal comes to stand him back up
        if (!GNOME.gone && GNOME.tipT <= 0 && near(GNOME.x + GNOME.ox, GNOME.y - 6, 40)) {
            GNOME.tipT = 10; GNOME.walkT = 0; GNOME.ox = clamp(GNOME.ox + (ux >= 0 ? 8 : -8), -14, 14);
            word(GNOME.x, 208, 'TIP!', '#ffffff'); unlock('gnome_tipping'); addScore(10);
            const o = P('opal');
            if (!o.swim && !o.spun && o.downT <= 0 && o.frozenT <= 0 && o.activity !== 'treat') { o.activity = 'gnome'; o.tx = clampWalk(o, GNOME.x + GNOME.ox - 8); o.ty = 230; o.wait = 3; sayP(o, 'GERALD! NO!', 1.8); }
        }
        // Opal gets blown right off her rocking chair
        const o = P('opal');
        if (o.activity === 'porch' && Math.abs(o.tx - o.x) < 3 && !o.swim && near(ROCKER.x, ROCKER.y, 45)) {
            ROCKER.flipT = 6; o.downT = Math.max(o.downT, 1.4); o.vx = ux * 40;
            word(ROCKER.x, 196, 'OFF HER ROCKER!', '#ffe14a'); sayP(o, 'WHOA, NELLIE!', 1.8);
            unlock('off_her_rocker'); addScore(15);
        }
        if (near(VANE.x, VANE.y + 4, 40)) VANE.spinT = 4;
    }
}
function laneThaw() { SPRINKLER.ice = false; POOL.ice = false; }

function laneUpdate(dt) {
    MAILBOX.burstT = Math.max(0, MAILBOX.burstT - dt);
    DOGHOUSE.wakeT = Math.max(0, DOGHOUSE.wakeT - dt);
    ROCKER.flipT = Math.max(0, ROCKER.flipT - dt);
    BISCUIT.shakeT = Math.max(0, BISCUIT.shakeT - dt);
    if (BISCUIT.shakeAt && clock >= BISCUIT.shakeAt) { BISCUIT.shakeAt = 0; biscuitShake(); }
    COTTAGES.forEach(c => { c.sootT = Math.max(0, (c.sootT || 0) - dt); });
    if (POOL.dryT > 0) { POOL.dryT -= dt; if (POOL.dryT <= 0) word(POOL.x, POOL.y - 18, 'REFILLED!', '#7fc8ff'); }
    // Weathervane: points with the wind, spins wildly after a gust
    VANE.glowT = Math.max(0, VANE.glowT - dt);
    if (VANE.spinT > 0) { VANE.spinT -= dt; VANE.a += dt * 14; } else VANE.a += (Math.sin(clock * 0.3) * 0.6 + (liveWindy() ? 0.8 : 0) - Math.sin(VANE.a) * 0.3) * dt;
    // The gnome: back on its feet after a tip, or waddling after a zap
    if (GNOME.tipT > 0) { GNOME.tipT -= dt; if (GNOME.tipT <= 0) { GNOME.ox = 0; const o = P('opal'); if (Math.abs(o.x - GNOME.x) < 40) sayP(o, 'THERE YOU GO, GERALD.', 1.8); } }
    if (GNOME.walkT > 0) {
        GNOME.walkT -= dt; GNOME.ox = clamp(GNOME.ox + Math.sin(clock * 3) * 14 * dt, -14, 14);
        if (GNOME.walkT <= 0) { const o = P('opal'); sayP(o, 'DID THAT GNOME JUST... MOVE?!', 2.2); unlock('gnome_alone'); addScore(15); }
    }
    // Biscuit chases the lane folks, then trots home and goes back to sleep
    const B = BISCUIT;
    if (B.out) {
        B.t += dt;
        if (B.t < 9 && (!B.target || B.target.swim || B.target.spun || B.caught.has(B.target)))
            B.target = people.filter(p => p.lane && !p.swim && !p.spun && visible(p) && !B.caught.has(p)).sort((p, q) => Math.abs(p.x - B.x) - Math.abs(q.x - B.x))[0] || null;
        const home = B.t >= 9 || !B.target;
        const tx = home ? DOGHOUSE.x : B.target.x, ty = home ? 232 : B.target.y;
        const d = dist(B.x, B.y, tx, ty);
        if (d > 1) { B.x += (tx - B.x) / d * Math.min(d, 55 * dt); B.y += (ty - B.y) / d * Math.min(d, 55 * dt); B.face = tx < B.x ? -1 : 1; }
        B.x = clamp(B.x, LANE_X1 + 6, LANE_X2 - 6); B.tx = tx;
        if (!home && d < 6) {
            const p = B.target;
            B.caught.add(p); p.jumpT = 0.4;
            if (p.downT <= 0 && p.frozenT <= 0) { p.tx = clampWalk(p, p.x + (p.x < B.x ? -70 : 70)); p.ty = p.y; p.wait = 2; p.activity = 'flee'; }
            word(p.x, p.y - 36, 'WOOF! WOOF!'); SFX.woof(); sayP(p, pick(['AAAH! BISCUIT!', 'NICE DOGGY! NICE DOGGY!', 'HE\'S AFTER MY SOCKS!']), 1.6);
            unlock('beware_of_dog'); addScore(10);
        }
        if (home && d < 3) { B.out = false; DOGHOUSE.wakeT = 1.5; }
    }
    people.forEach(p => {
        if (!p.lane) return;
        p.sootT = Math.max(0, (p.sootT || 0) - dt);
        // The kiddie pool: splashing, slipping on the ice, or sitting in an empty pool
        if (p.activity === 'pool' && Math.abs(p.tx - p.x) < 3 && p.downT <= 0 && p.frozenT <= 0) {
            if (POOL.ice) { if (Math.random() < dt * 0.8) { p.jumpT = 0.4; word(p.x, p.y - 32, pick(['WHEE! A RINK!', 'SLIP SLIDE!']), '#bfefff'); unlock('tiny_rink'); } }
            else if (POOL.dryT > 0) { if (Math.random() < dt * 0.1) sayP(p, 'AWW, IT\'S EMPTY.', 1.4); }
            else if (Math.random() < dt * 2) { particles(p.x, p.y - 2, 3, '#7fc8ff', 3, 18, 0.5); p.wetT = Math.max(p.wetT, 6); if (Math.random() < 0.1) word(p.x, p.y - 30, 'SPLASH!', '#7fc8ff'); }
        }
        p.loopT = Math.max(0, (p.loopT || 0) - dt);
        const swinging = p.activity === 'swing' && Math.abs(p.tx - p.x) < 2 && p.zapT <= 0 && p.frozenT <= 0;
        p.drawDX = p.loopT > 0 ? Math.sin(p.loopT * 8) * 10 : swinging ? Math.sin(clock * 2.5 + (p.id === 'mae' ? 1.5 : 0)) * 5 : 0;
        if (!SPRINKLER.ice && !p.swim && dist(p.x, p.y, SPRINKLER.x, SPRINKLER.y) < 16 && clock - (p.sprinkAt || -9) > 3) {
            p.sprinkAt = clock; p.wetT = Math.max(p.wetT, 6);
            if (p.small) sayP(p, pick(['WHEE, SPRINKLER!', 'SO COLD!', 'HA HA HA!']), 1.4);
        }
        if (p.activity === 'porch' && Math.random() < dt * 0.05) sayP(p, pick(['IN MY DAY, WEATHER WAS POLITE.', 'BACK IN \'62...', 'LOVELY EVENING.']), 2.2);
    });
}

function cottage(c, haunted) {
    const { x, w } = c, top = 160;
    const wall = haunted ? '#4a3a5a' : c.wall, roof = haunted ? '#2a1a3a' : c.roof;
    // Chimney (behind the roof edge), with a wisp of smoke on cool evenings or a soot cloud after a zap
    const chx = chimneyX(c);
    px(chx - 1, 144, 8, 14, INK); px(chx, 145, 6, 13, haunted ? '#3a2a3a' : '#a84a3a'); px(chx - 1, 143, 8, 2, '#5a5a5a');
    if (c.sootT > 0) { ctx.globalAlpha = Math.min(1, c.sootT); for (let i = 0; i < 4; i++) px(chx - 6 + i * 4, 128 - i % 2 * 3 - (3 - c.sootT) * 4, 8, 6, '#3a3a3a'); ctx.globalAlpha = 1; }
    else if (nightish() || isWinter()) for (let i = 0; i < 3; i++) { const k = (clock * 0.5 + i / 3) % 1; ctx.globalAlpha = 0.5 * (1 - k); px(chx + 1 + Math.sin(k * 6 + i) * 3, 140 - k * 22, 4, 3, '#d8d8e0'); ctx.globalAlpha = 1; }
    for (let r = 0; r < 16; r++) { const inset = Math.round((16 - r) * (w / 2 + 3) / 16); px(x - 3 + inset - 1, top - 16 + r, w + 6 - inset * 2 + 2, 1, INK); px(x - 3 + inset, top - 16 + r, w + 6 - inset * 2, 1, roof); }
    px(x - 1, top - 1, w + 2, 41, INK); px(x, top, w, 40, wall);
    px(x + 4, top + 1, w - 8, 1, '#ffffff33');
    const win = haunted ? (Math.floor(clock * 3) % 4 ? '#8aff6a' : '#4a8a3a') : nightish() ? '#ffd86a' : '#5a8ac8';
    [[x + 6, top + 10], [x + w - 15, top + 10]].forEach(([wx, wy]) => { px(wx - 1, wy - 1, 11, 10, INK); px(wx, wy, 9, 8, win); px(wx + 4, wy, 1, 8, INK); if (!haunted && !nightish()) px(wx, wy, 3, 2, '#a8d0f0'); });
    px(x + w / 2 - 4, top + 24, 9, 16, INK); px(x + w / 2 - 3, top + 25, 7, 15, haunted ? '#1a1a1a' : '#8a5a3a'); px(x + w / 2 + 2, top + 32, 1, 1, '#ffe14a');
    px(x + w / 2 - 7, 199, 15, 2, '#b8a890');
    if (haunted) {
        px(x + 7, top + 12, 5, 5, '#f0f0f0'); px(x + 8, top + 13, 1, 1, '#000'); px(x + 10, top + 13, 1, 1, '#000');   // a ghost in the window
        for (let i = 0; i < 6; i++) px(x + i, top + i, 1, 1, '#d8d8e0');   // cobweb
        for (let i = 0; i < 6; i++) px(x + w - 1 - i, top + i, 1, 1, '#d8d8e0');
    }
}

function drawLane(day) {
    // Footbridge over the lagoon, and the sandy bank on the lane side
    for (let x = LAGOON_X - 4; x < LANE_X1 + 4; x += 3) { const k = (x - LAGOON_X + 4) / (LANE_X1 - LAGOON_X + 8), yy = Math.round(197 - Math.sin(k * Math.PI) * 8); px(x, yy, 3, 2, '#8a6a4a'); if (x % 12 < 3) px(x, yy - 5, 1, 5, '#6a4a2a'); px(x, yy - 5, 3, 1, '#a8865a'); }
    px(LANE_X1 - 6, 200, 6, 70, '#e8d090');
    px(LANE_X1, 236, LANE_X2 - LANE_X1 + 12, 34, '#c8b890');
    for (let x = LANE_X1 + 6; x < LANE_X2; x += 17) px(x, 240 + (x % 5), 2, 1, '#a89870');
    // Street sign
    px(LANE_X1 + 6, 184, 2, 18, '#6a6a6a'); px(LANE_X1 - 6, 178, 46, 9, INK); px(LANE_X1 - 5, 179, 44, 7, '#2a8a4a');
    ptext('SEASIDE LN', LANE_X1 + 17, 180, '#ffffff');
    // Cottages (the middle one turns into a haunted house for Halloween)
    COTTAGES.forEach((c, i) => cottage(c, i === 1 && ev && ev.def.id === 'halloween'));
    // Weathervane on the pink cottage (spins after a gust, glows after a zap)
    {
        const v = VANE, len = Math.round(Math.cos(v.a) * 7), col = v.glowT > 0 && Math.floor(clock * 10) % 2 ? '#fff6a0' : '#2a2a3a';
        px(v.x, v.y, 1, 12, '#2a2a3a'); px(v.x - 3, v.y + 6, 7, 1, '#2a2a3a');
        px(v.x + Math.min(0, len), v.y + 1, Math.abs(len) + 1, 2, col);
        if (len !== 0) { px(v.x + len + (len > 0 ? 0 : -1), v.y, 2, 4, col); px(v.x - len - (len > 0 ? 2 : -1), v.y - 1, 2, 2, col); }
        if (v.glowT > 0 && Math.random() < 0.5) px(v.x + rnd(-6, 6), v.y + rnd(-4, 6), 1, 1, '#7fe3ff');
    }
    // Picket fences
    [[1040, 1080], [1130, 1146], [1350, 1428]].forEach(([a, b]) => { for (let x = a; x < b; x += 4) { px(x, 205, 2, 10, '#f0f0f0'); px(x, 204, 2, 1, '#d8d8d8'); } px(a, 208, b - a, 1, '#e0e0e0'); px(a, 212, b - a, 1, '#e0e0e0'); });
    // Porch rocking chair
    if (ROCKER.flipT > 0) { px(1042, 216, 13, 2, '#8a5a3a'); px(1040, 218, 3, 2, '#6a4a2a'); px(1052, 214, 2, 5, '#6a4a2a'); }   // tipped over backward
    else { const rk = Math.round(Math.sin(clock * 2) * 1); px(1052 + rk, 206, 2, 12, '#6a4a2a'); px(1046 + rk, 212, 8, 2, '#8a5a3a'); px(1044, 219, 12, 1, '#6a4a2a'); }
    // Kiddie pool (water, a tiny rink, or empty)
    const pl = POOL;
    px(pl.x - 13, pl.y - 6, 26, 7, INK); px(pl.x - 12, pl.y - 5, 24, 5, '#ff8ac0'); px(pl.x - 12, pl.y - 5, 24, 1, '#ffc0e0');
    px(pl.x - 10, pl.y - 4, 20, 3, pl.dryT > 0 ? '#e8c8d8' : pl.ice ? '#dff6ff' : '#5ab8f0');
    if (pl.ice) px(pl.x - 6, pl.y - 4, 5, 1, '#ffffff'); else if (pl.dryT <= 0) px(pl.x - 8 + Math.floor(clock * 3) % 12, pl.y - 3, 3, 1, '#bfe8ff');
    // Mailbox (letters burst out when zapped)
    px(MAILBOX.x - 1, MAILBOX.y + 4, 2, 12, '#6a4a2a');
    outlined([[MAILBOX.x - 5, MAILBOX.y - 2, 10, 6]], MAILBOX.burstT > 0 ? '#2a2a3a' : '#3a6ad0');
    px(MAILBOX.x + 5, MAILBOX.y - 5, 1, 5, '#e83a2a'); px(MAILBOX.x + 5, MAILBOX.y - 5, 3, 2, MAILBOX.burstT > 0 ? '#2a2a3a' : '#e83a2a');
    // Laundry poles
    px(LINE.x1 - 2, 170, 2, 32, '#8a6a4a'); px(LINE.x2, 170, 2, 32, '#8a6a4a');
    // Swing set (the twins' seats swing with them)
    px(SWINGS.x1, SWINGS.top, SWINGS.x2 - SWINGS.x1, 2, '#c84a3a');
    [SWINGS.x1, SWINGS.x2 - 2].forEach(lx => { px(lx - 3, SWINGS.top + 2, 2, 28, '#c84a3a'); px(lx + 3, SWINGS.top + 2, 2, 28, '#c84a3a'); });
    [['milo', LSPOTS.swing1.x], ['mae', LSPOTS.swing2.x]].forEach(([id, sx]) => {
        const p = P(id), on = p && p.activity === 'swing' && Math.abs(p.tx - p.x) < 2;
        const dx = on ? Math.round(p.drawDX || 0) : 0;
        ctx.strokeStyle = '#8a8a8a'; ctx.beginPath(); ctx.moveTo(sx - 3, SWINGS.top + 2); ctx.lineTo(sx - 3 + dx, 222); ctx.moveTo(sx + 3, SWINGS.top + 2); ctx.lineTo(sx + 3 + dx, 222); ctx.stroke();
        px(sx - 4 + dx, 222, 8, 2, '#6a4a2a');
    });
    // Sprinkler (an ice sculpture when frozen)
    const s = SPRINKLER;
    px(s.x - 2, s.y - 3, 5, 3, '#5a5a6a');
    for (let i = 0; i < 10; i++) {
        const k = s.ice ? i / 10 : (clock * 1.3 + i / 10) % 1, side = Math.sin(clock * (s.ice ? 0 : 1.5)) >= 0 ? 1 : -1, sd = s.ice ? (i % 2 ? 1 : -1) : side;
        px(s.x + sd * k * 16, s.y - 4 - Math.sin(k * Math.PI) * 12, s.ice ? 2 : 1, 2, s.ice ? '#c8ecff' : '#9ad0f0');
    }
    // Doghouse with Biscuit asleep inside (wakes up if you bother him)
    const d = DOGHOUSE;
    outlined([[d.x - 9, d.y - 12, 18, 12]], '#c84a3a');
    for (let r = 0; r < 5; r++) px(d.x - 10 + r * 2, d.y - 17 + r, 20 - r * 4, 1, '#8a3a2a');
    px(d.x - 3, d.y - 9, 7, 9, '#1a1420');
    if (BISCUIT.out) { /* the doghouse is empty: he's out on the lane */ }
    else if (d.wakeT > 0 || BISCUIT.shakeT > 0) { px(d.x - 3, d.y - 8, 7, 5, '#c8a06a'); px(d.x - 2, d.y - 7, 1, 2, '#000'); px(d.x + 2, d.y - 7, 1, 2, '#000'); px(d.x, d.y - 5, 2, 1, '#2a1a1a'); }
    else { px(d.x - 1, d.y - 3, 3, 2, '#c8a06a'); ptext('Z', d.x + 8, d.y - 22 - Math.floor(clock % 2) * 2, '#ffffff'); }
    px(d.x + 9, d.y - 2, 5, 2, '#5a8ad0');   // water bowl
    // Biscuit himself, out chasing people (he wobbles side to side while shaking off rain)
    if (BISCUIT.out) { const sx = BISCUIT.x; if (BISCUIT.shakeT > 0) BISCUIT.x = sx + Math.sin(clock * 40) * 1.5; drawDog(BISCUIT); BISCUIT.x = sx; }
    // Garden gnome, Gerald (tipped over, waddling, or standing proud)
    if (!GNOME.gone) {
        const g = GNOME, gx = Math.round(g.x + g.ox), hop = g.walkT > 0 ? -Math.round(Math.abs(Math.sin(clock * 8)) * 3) : 0, gy = g.y + hop;
        if (g.tipT > 0) { outlined([[gx - 3, gy - 4, 6, 4]], '#3a6ad0'); px(gx + 3, gy - 4, 3, 3, '#f0f0f0'); px(gx + 6, gy - 3, 4, 2, '#e83a2a'); px(gx + 10, gy - 3, 2, 1, '#e83a2a'); }
        else { outlined([[gx - 2, gy - 6, 5, 6]], '#3a6ad0'); px(gx - 2, gy - 9, 5, 3, '#f0f0f0'); px(gx - 1, gy - 13, 3, 4, '#e83a2a'); px(gx, gy - 15, 1, 2, '#e83a2a'); px(gx - 1, gy - 9, 1, 1, '#000'); px(gx + 1, gy - 9, 1, 1, '#000');
            if (g.walkT > 0) { px(gx - 2 + Math.floor(clock * 8) % 2, gy, 2, 1, '#1a1420'); px(gx + 1 - Math.floor(clock * 8) % 2, gy, 2, 1, '#1a1420'); } }
    }
    // Opal's flower bed
    for (let i = 0; i < 4; i++) { px(1334 + i * 5, 222, 4, 4, '#6a4a2a'); px(1335 + i * 5, 219, 2, 3, '#2e8a3a'); px(1335 + i * 5, 218, 2, 2, ['#ff9ad0', '#ffe14a', '#b05aff', '#ffffff'][i]); }
}

// ---------- random events: something happens in Bayside every few minutes ----------

let ev = null;                 // { def, t, dur, s }
let nextEventAt = 150;         // seconds of play before the first one
let lastEventId = null;
let eventsSeen = JSON.parse(store('ps_events') || '[]');
const month = () => today().getMonth();
const watchers = (lo, hi) => people.filter(p => !p.dog && !p.onPier && !p.swim && !p.spun && !p.lane && visible(p) && p.activity !== 'protest' && p.activity !== 'speech' && p.x > lo && p.x < hi);
function crowd(list, x1, x2, y1, y2) { list.forEach((p, i) => { p.activity = 'watch'; p.tx = x1 + (x2 - x1) * (i + 0.5) / list.length; p.ty = rnd(y1, y2); p.wait = 999; }); }
function dismiss() { people.forEach(p => { if (p.activity === 'watch' || p.activity === 'treat') { p.activity = 'idle'; p.tx = null; p.wait = 0.5; } }); }
function gustNear(x, y, ex, ey) {
    let dx = ex - x, dy = ey - y, len = Math.hypot(dx, dy);
    if (len < 12) { dx = 60; dy = 0; len = 60; }
    const f = (px0, py0, r) => { const k = clamp(((px0 - x) * dx + (py0 - y) * dy) / (len * len), 0, 1); return dist(px0, py0, x + dx * k, y + dy * k) < r; };
    f.ux = dx / len; f.uy = dy / len;
    return f;
}

const EVENTS = [
    {
        id: 'fireworks', name: 'FIREWORKS FESTIVAL', area: 0, dur: 90, hint: 'EVENINGS', when: () => nightish(),
        news: 'THE BAYSIDE FIREWORKS FESTIVAL IS ON! EVERYONE TO THE BEACH!',
        start(s) { s.next = 1; s.fizzleT = 0; crowd(watchers(150, 470).slice(0, 7), 165, 300, 222, 232); },
        update(dt, s) {
            s.fizzleT = Math.max(0, s.fizzleT - dt); s.next -= dt;
            if (s.fizzleT <= 0 && !liveRaining() && s.next <= 0) {
                s.next = rnd(0.7, 1.6);
                fx.push({ k: 'firework', x: rnd(20, 300), y: rnd(50, 110), c: pick(['#ff3a3a', '#ffe14a', '#5a8aff', '#5be37d', '#ff9ad0', '#ffffff']), t: 0, life: 1.2 }); SFX.pop();
                if (Math.random() < 0.3) { const w = people.find(p => p.activity === 'watch'); if (w) sayP(w, pick(['OOOOH!', 'AAAAH!', 'BEAUTIFUL!']), 1.2); }
            }
        },
        zap(x, y) {
            if (y > 150 || x > 330) return false;
            bolt(x, y);
            for (let i = 0; i < 8; i++) setTimeout(() => { fx.push({ k: 'firework', x: rnd(20, 320), y: rnd(40, 120), c: pick(['#ff3a3a', '#ffe14a', '#5a8aff', '#ffffff']), t: 0, life: 1.4 }); SFX.pop(); }, i * 120);
            word(160, 90, 'GRAND FINALE!', '#ffe14a'); unlock('grand_finale'); addScore(20);
            return true;
        },
        tool(id, x, y, ex, ey, s) {
            if ((id === 'downpour' || id === 'hail') && x < 330) {
                s.fizzleT = 8; word(160, 100, 'FIZZLE...', '#9ad0f0');
                people.filter(p => p.activity === 'watch').forEach(p => sayP(p, pick(['AWWW!', 'BOOO!', 'RAINED OUT!']), 1.6));
                unlock('damp_squib');
            }
        },
        end() { dismiss(); }
    },
    {
        id: 'halloween', name: 'HALLOWEEN CELEBRATION', area: 2, dur: 120, hint: 'OCTOBER', when: () => month() === 9,
        news: 'TRICK-OR-TREATERS ARE OUT ON SEASIDE LANE! WATCH FOR GHOSTS!',
        start(s) {
            ['kip', 'milo', 'mae'].forEach((id, i) => { const p = P(id); p.costume = ['ghost', 'pumpkin', 'witch'][i]; });
            ['milo', 'mae'].forEach((id, i) => { const p = P(id); p.activity = 'treat'; p.door = i; p.tx = COTTAGES[i].x + 25; p.ty = 222; p.wait = 999; });
        },
        update(dt, s) {
            ['milo', 'mae'].forEach(id => {
                const p = P(id);
                if (p.activity !== 'treat' || Math.abs(p.tx - p.x) > 2) return;
                if (!p.knockAt) { p.knockAt = clock; sayP(p, 'TRICK OR TREAT!', 1.8); if (Math.random() < 0.5) setTimeout(() => sayP(P('opal'), 'OH, HOW SPOOKY!', 1.6), 900); }
                if (clock - p.knockAt > 3) { p.knockAt = 0; p.door = (p.door + 1) % 3; p.tx = COTTAGES[p.door].x + 25; }
            });
        },
        tool(id, x, y, ex, ey) {
            if (id === 'fog' && x > LAGOON_END - 40) {
                people.filter(p => p.lane && !p.swim).forEach(p => { p.jumpT = 0.4; sayP(p, pick(['EEEEK!', 'GHOSTS!', 'I WANT MY MOMMY!']), 1.6); p.activity = 'idle'; p.tx = clampWalk(p, p.x + rnd(-80, 80)); p.wait = 2; });
                word(x, y - 30, 'SPOOOOKY!', '#8aff6a'); unlock('spooky_fog');
            }
            if (id === 'gust') {
                const near = gustNear(x, y, ex, ey);
                people.forEach(p => { if (p.costume === 'ghost' && near(p.x, p.y - 12, 45)) { p.costume = null; word(p.x, p.y - 40, 'IT\'S JUST ' + p.name + '!', '#ffffff'); sayP(p, 'HEY! MY COSTUME!', 1.6); unlock('unmasked'); } });
            }
        },
        end() { people.forEach(p => { p.costume = null; p.door = null; p.knockAt = 0; }); dismiss(); }
    },
    {
        id: 'parade', name: 'CHRISTMAS PARADE', area: 0, dur: 100, hint: 'DECEMBER', when: () => month() === 11,
        news: 'THE BAYSIDE CHRISTMAS PARADE IS ROLLING DOWN MAIN STREET!',
        start(s) {
            s.floats = [{ kind: 'band', x: 150, stopT: 0 }, { kind: 'santa', x: 90, stopT: 0, wet: 0 }, { kind: 'balloon', x: 30, stopT: 0, free: false, by: 150 }];
            crowd(watchers(150, 470).slice(0, 7), 175, 455, 230, 234);
        },
        update(dt, s) {
            s.floats.forEach(f => {
                f.stopT = Math.max(0, f.stopT - dt); f.wet = Math.max(0, (f.wet || 0) - dt);
                if (f.stopT <= 0) f.x += 16 * dt;
                if (f.free) f.by -= 25 * dt;
            });
            if (Math.random() < dt * 0.4) { const w = people.find(p => p.activity === 'watch'); if (w) sayP(w, pick(['MERRY CHRISTMAS!', 'HI SANTA!', 'YAY!']), 1.4); }
            if (s.floats.every(f => f.x > LAGOON_X + 30)) ev.t = ev.dur;
        },
        tool(id, x, y, ex, ey, s) {
            const santa = s.floats[1], band = s.floats[0], balloon = s.floats[2];
            if ((id === 'downpour' || id === 'hail') && Math.abs(x - santa.x) < 30) { santa.wet = 8; word(santa.x, 214, 'SOGGY SLEIGH!', '#7fc8ff'); unlock('soggy_sleigh'); }
            if (id === 'freeze' && Math.abs(x - band.x) < 50) { band.stopT = 5; word(band.x, 214, 'COLD FEET!', '#bfefff'); unlock('cold_feet'); }
            if (id === 'gust' && !balloon.free) { const near = gustNear(x, y, ex, ey); if (near(balloon.x, balloon.by, 40)) { balloon.free = true; word(balloon.x, balloon.by - 20, 'UP, UP AND AWAY!', '#ffffff'); unlock('balloon_escape'); } }
        },
        drawFront(s) {
            s.floats.forEach(f => {
                const x = Math.round(f.x), y = 252;
                if (f.kind === 'band') {
                    for (let i = 0; i < 4; i++) { const bx = x - 12 + i * 8, st = f.stopT > 0 ? 0 : Math.floor(clock * 6 + i) % 2;
                        outlined([[bx - 2, y - 14, 5, 7]], f.stopT > 0 ? '#9fd8f0' : '#e83a2a'); px(bx - 1, y - 18, 3, 4, '#f0c8a0'); px(bx - 2, y - 20, 5, 2, '#1a1a1a');
                        px(bx - 2 + st, y - 7, 2, 4, '#f0f0f0'); px(bx + 1 - st, y - 7, 2, 4, '#f0f0f0'); px(bx + 3, y - 12, 3, 3, '#ffe14a'); }
                } else if (f.kind === 'santa') {
                    outlined([[x - 16, y - 10, 30, 8]], '#c8302a'); px(x - 16, y - 4, 30, 1, '#ffd700'); px(x + 12, y - 14, 3, 6, '#c8302a');
                    outlined([[x - 6, y - 18, 8, 8]], '#e83a2a'); px(x - 5, y - 23, 6, 5, '#f0c8a0'); px(x - 6, y - 19, 8, 3, '#ffffff'); px(x - 5, y - 26, 6, 3, '#e83a2a'); px(x - 1, y - 27, 2, 1, '#ffffff');
                    px(x - 4, y - 22, 1, 1, '#000'); px(x - 1, y - 22, 1, 1, '#000');
                    outlined([[x - 14, y - 15, 6, 5]], '#8a5a3a');
                    if (f.wet > 0 && Math.random() < 0.4) particles(x, y - 22, 1, '#7fc8ff', 6, 2, 0.4);
                    px(x - 12, y - 1, 4, 2, '#1a1a1a'); px(x + 6, y - 1, 4, 2, '#1a1a1a');
                } else {
                    const bx = x, by = Math.round(f.by);
                    if (!f.free) { ctx.strokeStyle = '#e0e0e0'; ctx.beginPath(); ctx.moveTo(bx, by + 12); ctx.lineTo(bx - 8, y - 6); ctx.moveTo(bx, by + 12); ctx.lineTo(bx + 8, y - 6); ctx.stroke(); px(bx - 9, y - 8, 3, 8, '#3a6ad0'); px(bx + 7, y - 8, 3, 8, '#3a6ad0'); }
                    const blob = (cx, cy, r) => { for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); px(cx - w - 1, cy + dy, w * 2 + 2, 1, INK); } for (let dy = -r + 1; dy <= r - 1; dy++) { const w = Math.round(Math.sqrt((r - 1) * (r - 1) - dy * dy)); px(cx - w, cy + dy, w * 2, 1, '#ffffff'); } };
                    blob(bx, by + 4, 9); blob(bx, by - 9, 6);
                    px(bx - 3, by - 11, 2, 2, '#000'); px(bx + 2, by - 11, 2, 2, '#000'); px(bx, by - 9, 4, 1, '#ff8a2a'); px(bx - 5, by - 17, 10, 3, '#1a1a1a'); px(bx - 8, by - 2, 16, 2, '#e83a2a');
                }
            });
        },
        end() { dismiss(); }
    },
    {
        id: 'crabs', name: 'CRAB INVASION', area: 0, dur: 75, hint: 'ANY TIME', when: () => true,
        news: 'CRABS ARE MARCHING UP FROM THE BEACH! PROTECT YOUR TOES!',
        start(s) { s.crabs = []; s.pinched = new Set(); for (let i = 0; i < 10; i++) s.crabs.push({ x: rnd(150, 168), y: rnd(226, 236), vx: rnd(10, 25), t: -i * 0.8, cd: 0, flee: false, gone: false }); },
        update(dt, s) {
            s.crabs.forEach(c => {
                c.t += dt; if (c.t < 0 || c.gone) return;
                c.cd = Math.max(0, c.cd - dt);
                if (c.flee || ev.t > ev.dur - 12) c.vx = Math.min(c.vx, -60);
                else if (Math.random() < dt * 0.8) c.vx = rnd(-20, 35);
                c.x += c.vx * dt; c.y = clamp(c.y + Math.sin(c.t * 3) * 0.2, 222, 238);
                if (c.x < WATER_X - 6) { c.gone = true; particles(c.x, 230, 4, '#7fc8ff', 3, 10, 0.5); return; }
                c.x = Math.min(c.x, LAGOON_X - 10);
                if (c.cd > 0 || c.flee) return;
                const p = people.find(p => !p.dog && !p.swim && !p.spun && !p.onPier && visible(p) && Math.abs(p.x - c.x) < 4 && Math.abs(p.y - c.y) < 5);
                if (p) {
                    c.cd = 3; p.jumpT = 0.4; word(p.x, p.y - 34, 'PINCH!', '#ff6a4a'); sayP(p, pick(['OW! MY TOES!', 'YEOWCH!', 'GET OFF!']), 1.4); SFX.snap(); annoy(p, 'itch');
                    s.pinched.add(p.id); if (s.pinched.size >= 3) unlock('crab_pinch'); addScore(5);
                }
            });
        },
        tool(id, x, y, ex, ey, s) {
            if (id === 'gust') {
                const near = gustNear(x, y, ex, ey);
                let n = 0;
                s.crabs.forEach(c => { if (!c.gone && c.t >= 0 && near(c.x, c.y - 2, 45)) { c.vx = near.ux * 220; if (near.ux < 0) n++; word(c.x, c.y - 10, 'WHEE!', '#ff6a4a'); } });
                if (n >= 4) { setTimeout(() => unlock('crab_cannon'), 900); }
            }
            if (id === 'freeze' || id === 'hail') s.crabs.forEach(c => { if (!c.gone && dist(x, y, c.x, c.y) < 60) { c.flee = true; word(c.x, c.y - 10, 'SKITTER!', '#ff6a4a'); } });
        },
        drawFront(s) {
            s.crabs.forEach(c => {
                if (c.gone || c.t < 0) return;
                const x = Math.round(c.x), y = Math.round(c.y), k = Math.floor(clock * 10 + c.x) % 2;
                px(x - 4, y - 4, 9, 4, INK); px(x - 3, y - 3, 7, 2, '#e8402a');
                px(x - 5, y - 6 - k, 2, 2, '#e8402a'); px(x + 4, y - 6 - (1 - k), 2, 2, '#e8402a');
                px(x - 1, y - 5, 1, 1, '#000'); px(x + 1, y - 5, 1, 1, '#000');
                px(x - 3 + k, y, 1, 1, INK); px(x + 2 - k, y, 1, 1, INK);
            });
        },
        end(s) { }
    },
    {
        id: 'gulls', name: 'SEAGULL INFESTATION', area: 0, dur: 75, hint: 'DAYTIME', when: () => isDay(),
        news: 'SEAGULLS HAVE TAKEN OVER BAYSIDE! HIDE YOUR SNACKS!',
        start(s) { s.gulls = []; s.thefts = 0; for (let i = 0; i < 6; i++) s.gulls.push({ x: -20 - i * 20, y: 60 + i * 6, a: i, cx: rnd(180, 420), cy: rnd(90, 130), state: 'circle', target: null, carry: null, t: 0, next: rnd(2, 6) }); },
        update(dt, s) {
            const leaving = ev.t > ev.dur - 8;
            s.gulls.forEach(g => {
                g.t += dt; g.next -= dt;
                if (leaving || g.state === 'flee') { g.x += 70 * dt * (g.fleeDir || 1); g.y -= 30 * dt; if (g.state === 'flee' && g.t > 6 && !leaving) { g.state = 'circle'; g.y = 60; } if (g.carry) dropCarry(g); return; }
                if (g.state === 'circle') {
                    g.a += dt * 1.2;
                    const tx = g.cx + Math.cos(g.a) * 40, ty = g.cy + Math.sin(g.a) * 12;
                    g.x += (tx - g.x) * Math.min(1, dt * 1.5); g.y += (ty - g.y) * Math.min(1, dt * 1.5);
                    if (g.next <= 0) {
                        g.next = rnd(4, 8);
                        const prey = people.filter(p => !p.dog && !p.swim && !p.spun && visible(p) && !p.lane && (p.coneT > 0 || (!p.hatOff && !['none', 'goggles', 'shades'].includes(p.hat))));
                        if (prey.length) { g.target = pick(prey); g.state = 'swoop'; }
                    }
                } else if (g.state === 'swoop') {
                    const p = g.target, tx = p.x, ty = p.y - 22, d = dist(g.x, g.y, tx, ty);
                    g.x += (tx - g.x) / d * Math.min(d, 120 * dt); g.y += (ty - g.y) / d * Math.min(d, 120 * dt);
                    if (d < 4) {
                        if (p.coneT > 0) { p.coneT = 0; g.carry = { kind: 'cone' }; sayP(p, 'HEY! MY ICE CREAM!', 1.8); }
                        else if (!p.hatOff && !['none', 'goggles', 'shades'].includes(p.hat)) { p.hatOff = true; stat('hats'); g.carry = { kind: 'hat', owner: p }; sayP(p, 'HEY! MY HAT!', 1.8); }
                        tone('square', 1400, 900, 0.15, 0.08); word(p.x, p.y - 40, 'SQUAWK!', '#ffffff'); annoy(p, 'gust');
                        if (g.carry) { s.thefts++; if (s.thefts >= 3) unlock('snack_attack'); }
                        g.state = 'escape'; g.t = 0;
                    }
                } else if (g.state === 'escape') {
                    g.y -= 40 * dt; g.x += 30 * dt;
                    if (g.t > 3) { dropCarry(g); g.state = 'circle'; }
                }
            });
            function dropCarry(g) { if (g.carry && g.carry.kind === 'hat') hats.push({ owner: g.carry.owner, x: g.x, y: g.y, vx: rnd(-20, 20), vy: 0, t: 0 }); g.carry = null; }
        },
        zap(x, y, target, s) {
            const g = s.gulls.find(g => dist(x, y, g.x, g.y) < 12 && g.state !== 'flee');
            if (!g) return false;
            bolt(g.x, g.y); SFX.zap(); particles(g.x, g.y, 8, '#ffffff', 4, 6, 1.2);
            word(g.x, g.y - 10, 'SQUAWK!!', '#ffffff'); g.state = 'flee'; g.fleeDir = g.x < 300 ? -1 : 1; g.t = 0;
            if (g.carry && g.carry.kind === 'hat') hats.push({ owner: g.carry.owner, x: g.x, y: g.y, vx: 0, vy: 0, t: 0 }); g.carry = null;
            unlock('squawk'); addScore(10);
            return true;
        },
        tool(id, x, y, ex, ey, s) {
            if (id === 'gust') { const near = gustNear(x, y, ex, ey); s.gulls.forEach(g => { if (near(g.x, g.y, 60)) { g.state = 'flee'; g.fleeDir = near.ux >= 0 ? 1 : -1; g.t = 0; } }); }
        },
        drawFront(s) {
            s.gulls.forEach(g => {
                const x = Math.round(g.x), y = Math.round(g.y), up = Math.floor(clock * 8 + g.a) % 2;
                px(x - 3, y, 7, 3, '#f8f8f8'); px(x - 3, y + 2, 7, 1, '#c8c8d0'); px(x + 4, y + 1, 2, 1, '#ffb02a'); px(x + 2, y, 1, 1, '#000');
                if (up) { px(x - 4, y - 3, 3, 3, '#e0e0e8'); px(x + 1, y - 3, 3, 3, '#e0e0e8'); px(x - 4, y - 3, 1, 1, '#3a3a4a'); } else { px(x - 7, y + 1, 4, 1, '#e0e0e8'); px(x + 4, y + 1, 4, 1, '#e0e0e8'); }
                if (g.carry && g.carry.kind === 'cone') { px(x, y + 4, 2, 3, '#d8a050'); px(x - 1, y + 3, 4, 2, '#ff9ad0'); }
                if (g.carry && g.carry.kind === 'hat') drawHat({ hat: g.carry.owner.hat, hatColor: g.carry.owner.hatColor, hair: g.carry.owner.hair, face: 1 }, x, y + 6);
            });
        },
        end(s) { s.gulls.forEach(g => { if (g.carry && g.carry.kind === 'hat') g.carry.owner.hatOff = false; }); }
    },
    {
        id: 'ufo', name: 'UFO SIGHTING', area: -1, dur: 60, hint: 'AFTER DARK', when: () => nightish(),
        news: 'UNIDENTIFIED... SOMETHING... OVER BAYSIDE. I SEE NOTHING. CLEAR SKIES.',
        start(s) { s.x = camX + 240; s.y = -20; s.next = 3; s.beam = null; s.leaving = false; people.forEach(p => { if (!p.dog && visible(p) && Math.abs(p.x - s.x) < 240 && Math.random() < 0.5) sayP(p, pick(['UFO!!', 'IS THAT A... ?!', 'THEY\'RE HERE!']), 2); }); },
        update(dt, s) {
            if (s.leaving || ev.t > ev.dur - 4) { s.y -= 120 * dt; s.x += 160 * dt; if (s.y < -60) ev.t = ev.dur; if (s.beam) endBeam(s); return; }
            s.y += (70 - s.y) * Math.min(1, dt * 2);
            if (!s.beam) {
                s.x += Math.sin(clock * 0.7) * 20 * dt; s.next -= dt;
                if (s.next <= 0) {
                    const things = [];
                    FLAMMABLE.filter(o => o.can && o.tipT <= 0).forEach(o => things.push({ kind: 'can', x: o.x, y: o.y, ref: o }));
                    if (!GNOME.gone) things.push({ kind: 'gnome', x: GNOME.x, y: GNOME.y });
                    people.filter(p => !p.dog && !p.hatOff && visible(p) && !['none', 'goggles', 'shades'].includes(p.hat)).forEach(p => things.push({ kind: 'hat', x: p.x, y: p.y - 22, ref: p }));
                    const pickable = things.filter(t => Math.abs(t.x - s.x) < 260);
                    if (pickable.length) { s.beam = Object.assign(pick(pickable), { t: 0, lift: 0 }); if (s.beam.kind === 'hat') s.beam.ref.hatOff = true; if (s.beam.kind === 'gnome') GNOME.gone = true; if (s.beam.kind === 'can') s.beam.ref.tipT = 99; }
                    s.next = rnd(5, 9);
                }
            } else {
                const b = s.beam; b.t += dt;
                s.x += (b.x - s.x) * Math.min(1, dt * 2);
                b.lift = b.t < 2.5 ? Math.min(1, b.t / 2) : Math.max(0, 1 - (b.t - 2.5) / 1.5);
                if (b.t > 0.6 && !b.said) { b.said = true; const w = people.find(p => !p.dog && visible(p) && Math.abs(p.x - b.x) < 80); if (w) sayP(w, b.kind === 'hat' ? 'MY HAT! IT\'S... BEING ABDUCTED!' : b.kind === 'gnome' ? 'THEY TOOK THE GNOME!' : 'THEY\'RE TAKING OUR TRASH!', 2); }
                if (b.t > 4) endBeam(s);
            }
        },
        zap(x, y, target, s) {
            if (s.leaving || dist(x, y, s.x, s.y) > 20) return false;
            bolt(s.x, s.y + 4); SFX.zap(); word(s.x, s.y - 14, 'ZOOOOM!', '#8aff6a');
            s.leaving = true; chetSays('THE... THE OBJECT HAS LEFT. I NEED A NAP.', true);
            unlock('close_encounter'); addScore(25);
            return true;
        },
        drawFront(s) {
            if (s.beam) {
                const b = s.beam, top = s.y + 6, bot = b.y + 2;
                ctx.globalAlpha = 0.25 + Math.sin(clock * 12) * 0.05; ctx.fillStyle = '#c8ff8a';
                ctx.beginPath(); ctx.moveTo(s.x - 6, top); ctx.lineTo(s.x + 6, top); ctx.lineTo(b.x + 14, bot); ctx.lineTo(b.x - 14, bot); ctx.fill(); ctx.globalAlpha = 1;
                const iy = bot - (bot - top) * b.lift * 0.9;
                if (b.kind === 'can') outlined([[b.x - 4, iy - 10, 8, 10]], '#6a8a7a');
                else if (b.kind === 'gnome') { outlined([[b.x - 2, iy - 6, 5, 6]], '#3a6ad0'); px(b.x - 1, iy - 10, 3, 4, '#e83a2a'); }
                else drawHat({ hat: b.ref.hat, hatColor: b.ref.hatColor, hair: b.ref.hair, face: 1 }, b.x, iy);
            }
            const x = Math.round(s.x), y = Math.round(s.y);
            px(x - 13, y - 1, 26, 6, INK); px(x - 12, y, 24, 4, '#9aa8b8'); px(x - 12, y + 3, 24, 1, '#6a7888');
            px(x - 6, y - 6, 12, 6, INK); px(x - 5, y - 5, 10, 5, '#a8f0c8'); px(x - 3, y - 4, 3, 2, '#e0fff0');
            for (let i = 0; i < 5; i++) px(x - 10 + i * 5, y + 1, 2, 1, (Math.floor(clock * 8) + i) % 3 === 0 ? '#ff3a3a' : (Math.floor(clock * 8) + i) % 3 === 1 ? '#ffe14a' : '#5be37d');
        },
        end(s) { if (s.beam) endBeam(s); }
    },
    {
        id: 'pirates', name: 'PIRATE SHIP OFFSHORE', area: 0, dur: 90, hint: 'ANY TIME', when: () => true,
        news: 'A PIRATE SHIP HAS BEEN SPOTTED IN THE BAY! ARRR, FOLKS!',
        start(s) { s.x = -50; s.vx = 16; s.flag = 'skull'; s.next = 6; s.iceSaid = false; s.away = false; },
        update(dt, s) {
            if (bayIce && s.x > -20) { if (!s.iceSaid) { s.iceSaid = true; word(s.x, 160, 'ICEBOUND!', '#bfefff'); word(s.x, 148, 'ARRR... BRRR!', '#ffffff'); unlock('icebound'); } return; }
            if (s.away || ev.t > ev.dur - 14) { s.vx = Math.max(-30, s.vx - 20 * dt); }
            else if (s.x > 72) s.vx = Math.max(0, s.vx - 30 * dt);
            s.x += s.vx * dt;
            if (s.x < -70 && (s.away || ev.t > 10)) { ev.t = ev.dur; return; }
            s.next -= dt;
            if (s.vx < 3 && s.next <= 0 && s.flag === 'skull') {
                s.next = rnd(5, 8);
                word(s.x + 10, 170, 'BOOM!', '#ffe14a'); noise(0.4, 0.4, 300, 0.5);
                for (let i = 0; i < 16; i++) fx.push({ k: 'dot', x: s.x + 18, y: 184, vx: rnd(60, 140), vy: rnd(-70, -20), color: pick(['#ff3a3a', '#ffe14a', '#5a8aff', '#5be37d', '#ff9ad0']), t: 0, life: rnd(1, 1.8) });
                setTimeout(() => word(s.x, 150, pick(['ARRR!', 'SHIVER ME TIMBERS!', 'YO HO HO!']), '#ffffff'), 400);
                const w = people.find(p => !p.dog && visible(p) && p.x < 260 && !p.swim); if (w) sayP(w, pick(['CONFETTI?!', 'PIRATES! ...FRIENDLY ONES?', 'AHOY!']), 1.6);
            }
        },
        zap(x, y, target, s) {
            if (s.flag !== 'skull' || Math.abs(x - s.x) > 14 || y < 136 || y > 175) return false;
            bolt(s.x, 146); SFX.zap(); s.flag = 'white'; s.away = true;
            word(s.x, 136, 'WE SURRENDER!', '#ffffff'); unlock('white_flag'); addScore(20);
            return true;
        },
        tool(id, x, y, ex, ey, s) {
            if (id === 'gust' && !bayIce) { const near = gustNear(x, y, ex, ey); if (near(s.x, 175, 50)) { s.vx = near.ux * 60; if (near.ux < 0) { s.away = true; word(s.x, 150, 'ABANDON COURSE!', '#ffffff'); } } }
        },
        drawBay(s) {
            const x = Math.round(s.x), y = 198, rock = bayIce ? 0 : Math.round(Math.sin(clock * 1.5) * 1);
            outlined([[x - 20, y - 10 + rock, 40, 7], [x - 16, y - 4 + rock, 32, 3]], '#6a3a1a');
            px(x - 20, y - 8 + rock, 40, 1, '#ffd700');
            for (let i = 0; i < 4; i++) px(x - 12 + i * 8, y - 7 + rock, 2, 2, '#1a1a1a');
            px(x - 1, y - 46 + rock, 2, 37, '#4a2a10'); px(x - 13, y - 30 + rock, 2, 21, '#4a2a10');
            outlined([[x - 9, y - 42 + rock, 18, 12], [x - 20, y - 28 + rock, 12, 9]], '#f0e8d0');
            if (s.flag === 'skull') { outlined([[x + 1, y - 52 + rock, 10, 6]], '#1a1a1a'); px(x + 5, y - 51 + rock, 2, 2, '#ffffff'); px(x + 4, y - 48 + rock, 4, 1, '#ffffff'); }
            else outlined([[x + 1, y - 52 + rock, 10, 6]], '#ffffff');
        },
        end() { }
    },
    {
        id: 'derby', name: 'FISHING COMPETITION', area: 0, dur: 90, hint: 'DAYTIME', when: () => isDay() && !isDusk() && clock > tourney.endsAt,
        news: 'THE BAYSIDE FISHING DERBY IS ON! BIGGEST FISH WINS A TROPHY!',
        start(s) { tourney.endsAt = clock + 90; s.best = 0; s.who = ''; s.next = 6; s.frozenSaid = false; },
        update(dt, s) {
            if (bayIce) { if (!s.frozenSaid) { s.frozenSaid = true; chetSays('THE DERBY IS... ON ICE. LITERALLY.', true); unlock('frozen_derby'); } return; }
            s.next -= dt;
            if (s.next <= 0) {
                s.next = rnd(6, 11);
                const a = pick(['gus', 'ola', 'buck'].map(P).filter(p => !p.swim && !p.skate && p.frozenT <= 0));
                if (!a) return;
                const lb = Math.round(rnd(1, 12) * 10) / 10;
                word(a.x - 20, a.y - 40, 'GOT ONE! ' + lb + ' LB', '#5be37d'); particles(a.x - 24, 222, 6, '#7fc8ff', 3, 20, 0.6);
                if (lb > s.best) { s.best = lb; s.who = a.name; sayP(a, 'NEW RECORD!', 1.6); }
            }
        },
        drawBack(s) {
            px(136, 176, 2, 24, '#6a4a2a'); px(108, 166, 40, 12, INK); px(109, 167, 38, 10, '#f0e0c0');
            ptext('BIG FISH', 128, 168, '#3a6ad0'); ptext(s.best ? s.best + ' LB' : '--', 128, 174, '#c83a2a');
        },
        end() { tourney.endsAt = clock; }
    },
    {
        id: 'surf', name: 'SURFING COMPETITION', area: 0, dur: 90, hint: 'DAYTIME', when: () => isDay(),
        news: 'SURF\'S UP! THE BAYSIDE SURF CONTEST IS ON IN THE BAY!',
        start(s) { s.surfers = [{ x: 30, dir: 1, c: '#ff6a3a', board: '#ffe14a', wipe: 0 }, { x: 110, dir: -1, c: '#3ac8e8', board: '#ff9ad0', wipe: 0 }]; s.bigT = 0; s.frozeSaid = false; },
        update(dt, s) {
            s.bigT = Math.max(0, s.bigT - dt);
            if (bayIce) { if (!s.frozeSaid) { s.frozeSaid = true; word(70, 180, 'SURF\'S... FROZEN?!', '#bfefff'); unlock('frozen_wave'); } return; }
            s.surfers.forEach(u => {
                u.wipe = Math.max(0, u.wipe - dt);
                if (u.wipe > 0) return;
                u.x += u.dir * 30 * dt;
                if (u.x < 12 || u.x > 140) { u.dir *= -1; u.x = clamp(u.x, 12, 140); if (Math.random() < 0.4) word(u.x, 188, pick(['RADICAL!', 'GNARLY!', 'COWABUNGA... ER, NICE!']), '#ffffff'); }
            });
        },
        tool(id, x, y, ex, ey, s) {
            if (id === 'gust' && x < WATER_X + 30 && !bayIce) {
                s.bigT = 2.5; word(70, 180, 'MONSTER WAVE!', '#ffffff'); noise(1, 0.4, 400, 0.4);
                s.surfers.forEach(u => { u.wipe = 2.5; particles(u.x, 214, 10, '#ffffff', 6, 30, 0.8); });
                setTimeout(() => word(70, 196, 'WIPEOUT!', '#7fc8ff'), 500); unlock('wipeout');
            }
        },
        drawBack(s) {
            if (s.bigT > 0) { const h = Math.sin(s.bigT / 2.5 * Math.PI) * 14; px(0, 206 - h, WATER_X, 4 + h, '#e8f8ff'); px(0, 204 - h, WATER_X, 2, '#ffffff'); }
            s.surfers.forEach(u => {
                const x = Math.round(u.x), bob = bayIce ? 0 : Math.round(Math.sin(clock * 3 + u.x * 0.1) * 2), y = 214 + bob;
                if (u.wipe > 0 && !bayIce) { px(x - 4, y - 2, 8, 3, u.c); px(x + 4, y - 6, 2, 8, u.board); if (Math.random() < 0.4) particles(x, y, 1, '#ffffff', 4, 10, 0.4); return; }
                outlined([[x - 6, y, 12, 2]], u.board);
                outlined([[x - 2, y - 7, 4, 5]], u.c); outlined([[x - 2, y - 12, 4, 4]], '#e8b48a'); px(x + (u.dir > 0 ? 1 : -2), y - 11, 1, 1, '#000');
                px(x - 5, y - 6, 3, 1, u.c); px(x + 2, y - 6, 3, 1, u.c);
                if (bayIce) px(x - 7, y - 14, 14, 16, '#dff6ff55');
            });
        },
        end() { }
    },
    {
        id: 'carnival', name: 'SUMMER CARNIVAL', area: 1, dur: 120, hint: 'MAY TO AUGUST', when: () => month() >= 4 && month() <= 7,
        news: 'THE SUMMER CARNIVAL IS IN SHORELINE PARK! FERRIS WHEEL! COTTON CANDY!',
        start(s) { s.a = 0; s.spinT = 0; people.filter(p => !p.dog && !p.lane && visible(p) && Math.random() < 0.5).slice(0, 6).forEach(p => { p.candyT = 120; }); },
        update(dt, s) { s.spinT = Math.max(0, s.spinT - dt); s.a += dt * (s.spinT > 0 ? 3 : 0.35); },
        zap(x, y, target, s) {
            if (dist(x, y, 575, 160) > 30) return false;
            bolt(575, 136); SFX.zap(); s.spinT = 6; word(575, 124, 'SPIN CYCLE!', '#ff9ad0');
            ['lorna', 'hank', 'twyla'].forEach(id => sayP(P(id), pick(['IT\'S GOING TOO FAST!', 'WHEEE!', 'I\'M GONNA BE SICK!']), 2));
            unlock('spin_cycle'); addScore(20);
            return true;
        },
        tool(id, x, y) {
            if (id === 'heat') people.forEach(p => { if (p.candyT > 0 && dist(x, y, p.x, bodyY(p)) < 55) { p.candyT = 0; word(p.x, p.y - 36, 'STICKY!', '#ff9ad0'); sayP(p, 'MY COTTON CANDY MELTED!', 1.8); unlock('sticky_situation'); } });
        },
        drawBack(s) {
            const cx = 575, cy = 160, r = 26;
            px(cx - 1, cy, 3, 40, INK); ctx.strokeStyle = '#8a8a9a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 14, 200); ctx.lineTo(cx, cy); ctx.lineTo(cx + 14, 200); ctx.stroke(); ctx.lineWidth = 1;
            ctx.strokeStyle = '#c8c8d8'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
            for (let i = 0; i < 8; i++) {
                const an = s.a + i * Math.PI / 4, gx = cx + Math.cos(an) * r, gy = cy + Math.sin(an) * r;
                ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(gx, gy); ctx.stroke();
                outlined([[gx - 3, gy, 6, 5]], ['#e83a2a', '#ffe14a', '#3a8ae8', '#5be37d'][i % 4]);
            }
            for (let i = 0; i < 16; i++) { const an = s.a + i * Math.PI / 8, on = s.spinT > 0 ? Math.random() < 0.5 : (Math.floor(clock * 4) + i) % 2; if (on) px(cx + Math.cos(an) * (r + 2), cy + Math.sin(an) * (r + 2), 1, 1, pick(['#ffe14a', '#ff9ad0', '#ffffff'])); }
            px(cx - 2, cy - 2, 5, 5, '#e83a2a');
        },
        end() { people.forEach(p => { p.candyT = 0; }); }
    },
    {
        id: 'surge', name: 'COASTAL FLOODING', area: 0, dur: 60, hint: 'ANY TIME', when: () => true,
        news: 'STORM SURGE! THE BAY IS COMING UP OVER THE BEACH! MIND YOUR SHOES!',
        start(s) { s.level = 0; s.drain = false; s.boatX = WATER_X - 20; s.boatMax = WATER_X - 20; },
        update(dt, s) {
            const rising = ev.t < 15 && !s.drain, falling = s.drain || ev.t > ev.dur - 15;
            if (rising) s.level = Math.min(110, s.level + 8 * dt);
            if (falling) s.level = Math.max(0, s.level - (s.drain ? 25 : 8) * dt);
            if (s.drain && s.level <= 0) ev.t = ev.dur;
            s.boatMax = Math.max(s.boatMax, WATER_X + s.level - 18);
            s.boatX = Math.min(s.boatMax, WATER_X + s.level - 18 + Math.sin(clock) * 3);
            if (s.boatX < WATER_X - 18) s.boatX = s.boatMax;   // left high and dry on Main Street
            people.forEach(p => {
                if (p.dog || p.swim || p.onPier || p.lane || p.x > WATER_X + s.level) return;
                if (clock - (p.surgeAt || -9) > 6) { p.surgeAt = clock; sayP(p, pick(['MY SHOES!', 'THE WATER\'S RISING!', 'SQUISH SQUISH']), 1.5); }
                p.wetT = Math.max(p.wetT, 8);
            });
        },
        tool(id, x, y, ex, ey, s) {
            if (id !== 'gust') return;
            const near = gustNear(x, y, ex, ey);
            people.forEach(p => { if (!p.dog && !p.swim && !p.spun && !p.onPier && !p.lane && p.x < WATER_X + s.level && near(p.x, p.y - 14, 45)) { fallIn(p); word(p.x, p.y - 30, 'SWEPT AWAY!', '#7fc8ff'); unlock('riptide'); } });
        },
        thaw(s) { s.drain = true; },
        drawFront(s) {
            if (s.level > 0) {
                ctx.globalAlpha = 0.75; px(140, 214, WATER_X - 140 + s.level, 42, '#3a7ab8'); ctx.globalAlpha = 1;
                for (let i = 0; i < 8; i++) px(140 + ((i * 29 + clock * 10) % Math.max(10, WATER_X - 140 + s.level)), 218 + (i % 4) * 8, 6, 1, '#bfe8ff');
                px(WATER_X + s.level - 2, 214, 3, 42, '#e8f8ff');
            }
            const x = Math.round(s.boatX), y = 226;
            outlined([[x - 9, y - 4, 18, 5]], '#e8e0c8'); px(x - 9, y - 2, 18, 1, '#c83a2a'); px(x - 2, y - 6, 4, 2, '#8a6a4a');
        },
        end(s) { }
    }
];

function startEvent(id) {
    const def = EVENTS.find(e => e.id === id);
    if (!def) return;
    if (ev) endEvent();
    ev = { def, t: 0, dur: def.dur, s: {} };
    lastEventId = id;
    def.start(ev.s);
    chetSays('BREAKING: ' + def.news, true);
    SFX.unlock();
    if (!AUTO) {
        toast('EVENT! ' + def.name, def.area === 2 ? 'OVER ON SEASIDE LANE' : def.area === 1 ? 'IN SHORELINE PARK' : def.area === 0 ? 'DOWNTOWN AND THE BAY' : 'LOOK UP!');
        if (!eventsSeen.includes(id)) { eventsSeen.push(id); store('ps_events', JSON.stringify(eventsSeen)); }
    }
}
function endEvent() {
    if (!ev) return;
    ev.def.end && ev.def.end(ev.s);
    ev = null;
    nextEventAt = clock + rnd(180, 360);
}
function endBeam(s) {
    const b = s.beam;
    if (!b) return;
    if (b.kind === 'hat') b.ref.hatOff = false;
    if (b.kind === 'gnome') GNOME.gone = false;
    if (b.kind === 'can') b.ref.tipT = 0;
    s.beam = null;
}
function eventsUpdate(dt) {
    if (!ev) {
        if (clock >= nextEventAt) {
            const pool = EVENTS.filter(e => e.when() && e.id !== lastEventId);
            if (pool.length) startEvent(pick(pool).id); else nextEventAt = clock + 30;
        }
        setClass($('eventBar'), 'hidden', true);
        return;
    }
    ev.t += dt;
    ev.def.update && ev.def.update(dt, ev.s);
    setText($('eventBar'), '★ ' + ev.def.name + '  ·  ' + Math.max(0, Math.ceil(ev.dur - ev.t)) + 's');
    setClass($('eventBar'), 'hidden', false);
    if (ev && ev.t >= ev.dur) endEvent();
}
function drawCostume(p, x, top, h, bx, bw) {
    if (p.costume === 'ghost') { px(bx - 3, top - 2, bw + 6, h + 1, INK); px(bx - 2, top - 1, bw + 4, h - 1, '#f4f4f8'); px(x - 2, top + 3, 2, 3, '#000'); px(x + 1, top + 3, 2, 3, '#000'); for (let i = 0; i < bw + 4; i += 3) px(bx - 2 + i, top + h - 2, 2, 1, '#f4f4f8'); }
    else if (p.costume === 'pumpkin') { px(x - 6, top - 2, 13, 10, INK); px(x - 5, top - 1, 11, 8, '#ff7a00'); px(x, top - 4, 1, 3, '#3a7a2a'); px(x - 3, top + 2, 2, 2, '#1a1a1a'); px(x + 2, top + 2, 2, 2, '#1a1a1a'); px(x - 2, top + 5, 5, 1, '#1a1a1a'); }
    else if (p.costume === 'witch') { px(x - 7, top - 1, 14, 2, '#2a1a3a'); for (let r = 0; r < 7; r++) px(x - 3 + Math.floor(r / 2), top - 2 - r, 7 - r, 1, '#2a1a3a'); px(x - 3, top - 3, 7, 1, '#8a3ac8'); }
}

// ---------- drawing ----------

function px(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

// ---------- a crisp 3x5 pixel font (canvas text blurs when the world is scaled up) ----------
const GLYPHS = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
    K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
    Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
    4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
    9: '111101111001110', '!': '010010010000010', '?': '110001010000010', '.': '000000000000010', ',': '000000000010100',
    "'": '010010000000000', '"': '101101000000000', ':': '000010000010000', ';': '000010000010100', '-': '000000111000000',
    '+': '000010111010000', '/': '001001010100100', '(': '001010010010001', ')': '100010010010100', '&': '010101010101011',
    '°': '010101010000000', '·': '000000010000000', '*': '101010101000000', '#': '101111101111101', '=': '000111000111000',
    '%': '101001010100101', '…': '000000000000101'
};
// Each glyph's used columns, so punctuation sits snug
const GLYPH_COLS = {};
for (const k in GLYPHS) {
    const g = GLYPHS[k]; let a = 3, b = -1;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r * 3 + c] === '1') { a = Math.min(a, c); b = Math.max(b, c); }
    GLYPH_COLS[k] = /[A-Z0-9]/.test(k) ? [0, 2] : [a, b];
}
function ptextWidth(s, scale = 1) {
    let w = 0;
    for (const ch of s.toUpperCase()) { const c = GLYPH_COLS[ch]; w += ((c ? c[1] - c[0] + 1 : 2) + 1) * scale; }
    return Math.max(0, w - scale);
}
// Draws text with its top-left (or top-center) at x, y. outline: a color drawn around every pixel.
function ptext(s, x, y, color, align = 'center', scale = 1, outline = null) {
    s = s.toUpperCase();
    let cx = Math.round(align === 'center' ? x - ptextWidth(s, scale) / 2 : align === 'right' ? x - ptextWidth(s, scale) : x);
    y = Math.round(y);
    const pass = (col, ox, oy) => {
        let xx = cx;
        for (const ch of s) {
            const g = GLYPHS[ch], c = GLYPH_COLS[ch];
            if (!g) { xx += 3 * scale; continue; }
            ctx.fillStyle = col;
            for (let r = 0; r < 5; r++) for (let k = c[0]; k <= c[1]; k++) if (g[r * 3 + k] === '1') ctx.fillRect(xx + (k - c[0]) * scale + ox, y + r * scale + oy, scale, scale);
            xx += (c[1] - c[0] + 2) * scale;
        }
    };
    if (outline) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) pass(outline, ox, oy);
    pass(color, 0, 0);
}

function drawScene() {
    const day = isDay();
    // Sky
    const g = ctx.createLinearGradient(0, 0, 0, 200);
    if (day) { g.addColorStop(0, liveRaining() ? '#5a6a8a' : '#3a7ad8'); g.addColorStop(1, liveRaining() ? '#8a96aa' : '#9ad0f0'); }
    else { g.addColorStop(0, '#05081a'); g.addColorStop(1, '#1a2450'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 200);
    if (!day) { for (let i = 0; i < 40; i++) px((i * 97) % W, (i * 53) % 120, 1, 1, (i + Math.floor(clock * 2)) % 7 ? '#ffffff' : '#7f7fa0'); }
    // Sun or moon
    if (day && !liveRaining()) { px(400, 54, 18, 18, '#ffe14a'); px(398, 58, 22, 10, '#ffe14a'); px(404, 52, 10, 22, '#ffe14a'); }
    if (!day) { px(410, 40, 14, 14, '#f0f0d0'); px(416, 38, 10, 10, '#1a2450'); }
    // Background clouds (more when it's cloudy for real)
    const nClouds = live.ok ? Math.round(live.cloud / 20) + 1 : 2;
    for (let i = 0; i < nClouds; i++) {
        const cx = ((i * 137 + clock * (4 + i)) % (W + 80)) - 40;
        cloudShape(cx, 70 + (i % 3) * 18, day ? '#ffffff' : '#3a4470', 0.85);
    }
    // Dusk glow along the horizon
    if (isDusk()) { ctx.globalAlpha = 0.35; const dg = ctx.createLinearGradient(0, 120, 0, 200); dg.addColorStop(0, '#ff7a3a00'); dg.addColorStop(1, '#ff7a3a'); ctx.fillStyle = dg; ctx.fillRect(0, 120, W, 80); ctx.globalAlpha = 1; }
    // Everything below scrolls with the camera
    ctx.save();
    ctx.translate(-Math.round(camX), -camY);
    // Water tower behind Main Street
    const OL = '#1a1420';
    px(352, 128, 2, 30, OL); px(376, 128, 2, 30, OL); px(358, 130, 1, 26, OL); px(371, 130, 1, 26, OL);
    for (let i = 0; i < 3; i++) px(353, 134 + i * 8, 24, 1, OL);
    px(347, 110, 36, 20, OL); px(348, 111, 34, 18, '#b8c0c8'); px(348, 111, 34, 3, '#d8e0e8'); px(350, 106, 30, 5, OL); px(351, 107, 28, 4, '#98a0a8');
    ptext('BAYSIDE', 365, 117, '#3a4a5a');
    // Town buildings: outlined facades with a cornice, framed windows, a door and a sign
    const bld = [
        { x: 172, y: 146, w: 38, h: 54, c: '#e8a060', trim: '#b8603a', sign: 'TOWN HALL', clock: true },
        { x: 212, y: 160, w: 28, h: 40, c: '#e8d0a0', trim: '#a88050' },
        { x: 243, y: 150, w: 32, h: 50, c: '#6a9ac8', trim: '#3a5a8a', sign: 'BAIT' },
        { x: 328, y: 156, w: 38, h: 44, c: '#c86a7a', trim: '#8a3a4a', sign: 'CAFE', awning: '#ffffff' },
        { x: 368, y: 162, w: 30, h: 38, c: '#7ab88a', trim: '#4a7a5a' },
        { x: 401, y: 150, w: 44, h: 50, c: '#d07a4a', trim: '#8a4a2a', sign: 'STORE', brick: true }
    ];
    bld.forEach(b => {
        px(b.x - 1, b.y - 1, b.w + 2, b.h + 1, OL);
        px(b.x, b.y, b.w, b.h, b.c);
        if (b.brick) for (let yy = b.y + 6; yy < b.y + b.h; yy += 4) for (let xx = b.x + ((yy / 4) % 2 ? 2 : 6); xx < b.x + b.w - 2; xx += 8) px(xx, yy, 3, 1, '#00000022');
        px(b.x - 2, b.y - 2, b.w + 4, 4, b.trim); px(b.x - 2, b.y + 2, b.w + 4, 1, OL);
        if (b.clock) {
            px(b.x + b.w / 2 - 9, b.y - 10, 18, 9, OL); px(b.x + b.w / 2 - 8, b.y - 9, 16, 8, b.trim);
            px(b.x + b.w / 2 - 4, b.y - 8, 8, 7, OL); px(b.x + b.w / 2 - 3, b.y - 7, 6, 5, '#ffffff');
            const hr = new Date().getHours() % 12; px(b.x + b.w / 2, b.y - 6, 1, 2, OL); px(b.x + b.w / 2 + (hr < 6 ? 1 : -1), b.y - 4, 1, 1, OL);
        }
        if (b.sign) {
            const sw = ptextWidth(b.sign) + 4, sdx = b.sign === 'STORE' ? swingDX() : 0;
            px(b.x + b.w / 2 - sw / 2 - 1 + sdx, b.y + 4, sw + 2, 9, OL); px(b.x + b.w / 2 - sw / 2 + sdx, b.y + 5, sw, 7, '#f0e0c0');
            ptext(signText(b.sign), b.x + b.w / 2 + sdx, b.y + 6, '#5a3a2a');
        }
        const wy0 = b.y + (b.sign ? 15 : 7);
        for (let wy = wy0; wy < b.y + b.h - 14; wy += 12) for (let wx = b.x + 4; wx < b.x + b.w - 7; wx += 10) {
            px(wx - 1, wy - 1, 7, 8, OL); px(wx, wy, 5, 6, day ? '#5a8ac8' : '#ffd86a'); if (day) px(wx, wy, 2, 2, '#a8d0f0');
        }
        // Door, with a striped awning on the cafe
        const dx = b.x + Math.floor(b.w / 2) - 3;
        px(dx - 1, b.y + b.h - 13, 8, 13, OL); px(dx, b.y + b.h - 12, 6, 12, '#7a4a2a'); px(dx + 4, b.y + b.h - 6, 1, 1, '#ffe14a');
        if (b.awning) for (let i = 0; i < 6; i++) px(b.x - 1 + i * 6.7, b.y + b.h - 18, 7, 4, i % 2 ? b.awning : '#e84a3a');
    });
    // Hedges along the sidewalk
    [[174, 12], [197, 12], [232, 8], [264, 8], [330, 12], [404, 14], [429, 14]].forEach(([x, w]) => { px(x - 1, 193, w + 2, 8, OL); px(x, 194, w, 6, '#3a9a4a'); px(x + 1, 194, w - 2, 2, '#5ab85a'); });
    // Market awning, gazebo, bus stop
    if (awningFlipT > 0) for (let i = 0; i < 5; i++) px(380 + i * 8, 192 + Math.abs(i - 2) * 3 + (Math.floor(clock * 6) % 2), 8, 4, i % 2 ? '#ffffff' : '#e84a3a');   // blown inside out
    else for (let i = 0; i < 5; i++) px(380 + i * 8, 200, 8, 8, i % 2 ? '#ffffff' : '#e84a3a');
    px(382, 208, 2, 16, '#5a3a1a'); px(414, 208, 2, 16, '#5a3a1a');
    px(386, 212, 26, 6, '#e8a83a');
    px(426, 188, 34, 4, '#ffffff'); px(430, 184, 26, 4, '#ffffff'); px(436, 180, 14, 4, '#e84a3a');
    px(428, 192, 2, 28, '#ffffff'); px(456, 192, 2, 28, '#ffffff'); px(426, 216, 34, 4, '#c8b090');
    px(352, 190, 2, 30, '#7a7a8a'); px(346, 186, 14, 8, '#3a6ad0'); px(349, 188, 8, 4, '#ffffff');
    // Bev's lifeguard chair on the beach
    const g0 = SPOTS.guard;
    px(g0.x + 6, g0.y - 34, 2, 34, '#ffffff'); px(g0.x + 16, g0.y - 34, 2, 34, '#ffffff');
    px(g0.x + 4, g0.y - 36, 16, 3, '#e83a3a'); px(g0.x + 6, g0.y - 18, 12, 2, '#ffffff');
    // Sal's ice cream cart (a sticky pink puddle when it melts)
    const c0 = SPOTS.cart;
    if (cart.meltT > 0) { px(c0.x - 14, c0.y - 1, 30, 4, '#ff9ad0'); px(c0.x - 8, c0.y - 2, 12, 2, '#fff0c8'); }
    px(c0.x - 10, c0.y - 14, 22, 12, '#ffffff'); px(c0.x - 10, c0.y - 9, 22, 2, '#ff9ad0');
    px(c0.x - 8, c0.y - 2, 4, 4, '#3a3a3a'); px(c0.x + 6, c0.y - 2, 4, 4, '#3a3a3a');
    px(c0.x, c0.y - 30, 1, 16, '#7a7a8a');
    for (let i = 0; i < 4; i++) px(c0.x - 10 + i * 6, c0.y - 33 + Math.abs(i - 1.5) * 1.5, 6, 3, i % 2 ? '#ff9ad0' : '#ffffff');
    if (cart.meltT > 0 && Math.random() < 0.3) particles(c0.x + rnd(-8, 8), c0.y - 8, 1, '#ff9ad0', 1, 1, 0.6);
    // Oak tree
    px(TREE.x - 3, TREE.y, 7, 52, '#6a4a2a');
    {   // a big round oak, outlined like everything else
        const blob = (cx, cy, r, c) => { for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); px(cx - w, cy + dy, w * 2, 1, c); } };
        blob(TREE.x - 8, TREE.y - 6, 15, '#1a1420'); blob(TREE.x + 9, TREE.y - 4, 13, '#1a1420'); blob(TREE.x, TREE.y - 18, 15, '#1a1420');
        blob(TREE.x - 8, TREE.y - 6, 14, '#2e7a3a'); blob(TREE.x + 9, TREE.y - 4, 12, '#2e7a3a'); blob(TREE.x, TREE.y - 18, 14, '#3a9a4a');
        blob(TREE.x - 4, TREE.y - 23, 6, '#5ab85a');
    }
    // Ground and road
    px(150, 200, WORLD_W - 150, 70, '#4aa04a');
    px(150, 236, LAGOON_X - 150, 34, '#5a5a6a');
    for (let x = 160; x < LAGOON_X - 10; x += 24) px(x, 250, 12, 2, '#ffe14a');
    drawPark(day);
    drawLane(day);
    drawHoliday(day);
    // Garden with a metal watering can
    drawGarden();
    // Bus-stop puddle
    if (puddleIce) {
        px(PUDDLE.x1, PUDDLE.y1 + 4, PUDDLE.x2 - PUDDLE.x1, 8, '#d8f0ff'); px(PUDDLE.x1 + 5, PUDDLE.y1 + 5, 12, 1, '#ffffff'); px(PUDDLE.x1 + 22, PUDDLE.y1 + 8, 8, 1, '#9ac8e8');
    } else if (puddleWet()) {
        const charged = puddleZapT > 0;
        px(PUDDLE.x1, PUDDLE.y1 + 4, PUDDLE.x2 - PUDDLE.x1, 8, charged ? (Math.floor(clock * 12) % 2 ? '#bff6ff' : '#5ac8ff') : '#4a7ab0');
        px(PUDDLE.x1 + 4, PUDDLE.y1 + 5, 10, 1, '#9ad0f0');
        if (charged) {
            // Crackling arcs across the water
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                let ax = PUDDLE.x1 + rnd(0, 10);
                ctx.moveTo(ax, PUDDLE.y1 + rnd(4, 12));
                while (ax < PUDDLE.x2 - 4) { ax += rnd(4, 9); ctx.lineTo(ax, PUDDLE.y1 + rnd(2, 12)); }
                ctx.stroke();
            }
            if (Math.random() < 0.5) px(PUDDLE.x1 + rnd(0, 46), PUDDLE.y1 + rnd(-4, 4), 1, 2, '#ffffff');
        }
    } else {
        px(PUDDLE.x1 + 4, PUDDLE.y1 + 6, PUDDLE.x2 - PUDDLE.x1 - 8, 4, '#3e8a3e');
    }
    // Beach, bay, pier, lighthouse
    px(140, 196, 30, 74, '#e8d090');
    const wg = ctx.createLinearGradient(0, 180, 0, 270);
    wg.addColorStop(0, day ? '#2a8ac8' : '#0a2a5a'); wg.addColorStop(1, day ? '#1a5a9a' : '#051a3a');
    ctx.fillStyle = wg; ctx.fillRect(0, 180, WATER_X, 90);
    for (let i = 0; i < 12; i++) px(((i * 41 + clock * 8) % WATER_X), 190 + (i % 5) * 14, 8, 1, '#9ad0f0');
    if (bayIce) drawIce(0, 180, WATER_X, 90);
    if (ev && ev.def.drawBay) ev.def.drawBay(ev.s);   // the pirate ship sails behind the pier
    px(PIER.x1, PIER.y, PIER.x2 - PIER.x1, 4, '#8a6a4a');
    for (let x = PIER.x1 + 4; x < PIER.x2; x += 18) px(x, PIER.y + 4, 3, 30, '#5a4a3a');
    px(10, 150, 26, 40, '#5a5a6a');
    px(16, 96, 14, 56, '#f0f0f0'); px(16, 110, 14, 8, '#e84a3a'); px(16, 130, 14, 8, '#e84a3a');
    px(14, 90, 18, 8, '#3a3a4a'); px(18, 84, 10, 6, day ? '#c8d0e0' : '#ffe14a');
    if (!day || fogBanks.length || (live.ok && live.code >= 45 && live.code <= 48)) {
        const a = Math.sin(clock * 1.2);
        ctx.fillStyle = '#ffe14a30';
        ctx.beginPath(); ctx.moveTo(23, 87); ctx.lineTo(23 + a * 120, 70); ctx.lineTo(23 + a * 120, 104); ctx.fill();
    }
    drawTownBack(day);
    if (ev && ev.def.drawBack) ev.def.drawBack(ev.s, day);
    drawPorchLights(day);
}

// Shoreline Park: the beach, the ball field and the marina lagoon (world x 470 to 960)
function palm(x, y) {
    px(x, y, 3, 200 - y + 2, '#8a6a3a');
    px(x - 10, y - 2, 22, 3, '#2e8a3a'); px(x - 6, y - 6, 14, 4, '#3a9a4a');
    px(x - 13, y + 1, 5, 3, '#2e8a3a'); px(x + 11, y + 1, 5, 3, '#2e8a3a');
}

function drawPark(day) {
    // Far shore across the lagoon, palms, the park sign
    px(LAGOON_X, 190, LAGOON_END - LAGOON_X, 8, '#2e7a3a');
    // Rounded tree line behind the park
    const OLp = '#1a1420';
    const blob = (cx, cy, r, c) => { for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); px(cx - w, cy + dy, w * 2, 1, c); } };
    [[520, 184, 11], [548, 188, 9], [580, 180, 13], [646, 186, 10], [672, 178, 13], [770, 184, 11], [850, 178, 11], [905, 176, 13], [935, 182, 10]].forEach(([x, y, r]) => {
        px(x - 2, y, 4, 200 - y, OLp); px(x - 1, y, 2, 200 - y, '#7a5a3a');
        blob(x, y, r + 1, OLp); blob(x, y, r, '#2e8a3a'); blob(x - 3, y - 3, Math.round(r / 2), '#4aa84a');
    });
    // Snack shack behind the ball field
    px(709, 167, 42, 34, OLp); px(710, 168, 40, 32, '#f0d8a8'); px(708, 164, 44, 5, OLp); px(709, 165, 42, 3, '#c8603a');
    for (let i = 0; i < 6; i++) px(710 + i * 6.7, 178, 7, 4, i % 2 ? '#ffffff' : '#3a8ac8');
    px(714, 182, 32, 10, OLp); px(715, 183, 30, 8, day ? '#3a3a4a' : '#ffd86a');
    ptext(signText('SNACKS'), 730, 171, '#c8603a');
    // Bleachers by the backstop
    for (let i = 0; i < 3; i++) { px(600 + i * 4, 206 + i * 4, 26 - i * 8, 2, '#a8a8b8'); }
    palm(486, 160); palm(612, 168); palm(796, 158);
    px(508, 188, 2, 14, '#6a4a2a'); px(536, 188, 2, 14, '#6a4a2a');
    px(501, 174, 44, 15, '#1a1420'); px(502, 175, 42, 13, '#3a6ad0');
    ptext(signText('SHORELINE'), 523, 176, '#ffffff'); ptext('PARK', 523, 182, '#ffe14a');
    // Sand, towels and the beach umbrella
    px(490, 212, 112, 24, '#e8d090');
    for (let i = 0; i < 9; i++) px(494 + i * 12, 216 + (i % 3) * 6, 2, 1, '#d8c080');
    people.forEach(p => {
        if (!p.towel) return;
        const t = p.towel;
        px(t.x - 11, t.y - 3, 22, 5, t.c);
        px(t.x - 11, t.y - 2, 22, 1, '#ffffff');
    });
    const u = parkUmbrella;
    if (u.flyT <= 0) px(u.x, u.y, 1, 26, '#5a4a3a');
    const tilt = u.flyT > 0 ? Math.round(Math.sin(clock * 10) * 2) : 0;
    for (let i = 0; i < 5; i++) px(u.x - 12 + i * 5, u.y - 2 + Math.abs(i - 2) + tilt * (i - 2) / 2, 5, 3, i % 2 ? '#ffffff' : '#e84a3a');
    // Ball field: infield dirt, bases, backstop, dugout
    px(636, 216, 70, 18, '#c8a070');
    px(648, 228, 4, 2, '#ffffff'); px(668, 218, 4, 2, '#ffffff'); px(700, 228, 4, 2, '#ffffff');
    px(686, 223, 9, 3, '#b8905a');
    for (let i = 0; i < 6; i++) px(630 + i * 3, 206, 1, 22, '#a8a8b8');
    px(630, 206, 16, 1, '#a8a8b8'); px(630, 216, 16, 1, '#a8a8b8');
    px(756, 212, 34, 3, '#3a6ad0'); px(757, 215, 2, 16, '#3a6ad0'); px(787, 215, 2, 16, '#3a6ad0');
    px(760, 226, 26, 3, '#8a6a4a');
    if (ball.delayT > 0) { px(640, 222, 60, 3, '#4a7ab0'); }   // puddles on the infield
    // The marina lagoon, the dock and the boats
    const lg = ctx.createLinearGradient(0, 196, 0, 270);
    lg.addColorStop(0, day ? '#2a8ac8' : '#0a2a5a'); lg.addColorStop(1, day ? '#1a5a9a' : '#051a3a');
    ctx.fillStyle = lg; ctx.fillRect(LAGOON_X, 198, LAGOON_END - LAGOON_X, 72);
    px(LAGOON_X - 6, 200, 6, 70, '#e8d090');
    for (let i = 0; i < 8; i++) px(LAGOON_X + ((i * 47 + clock * 6) % (LAGOON_END - LAGOON_X)), 226 + (i % 4) * 11, 8, 1, '#9ad0f0');
    if (lagoonIce) drawIce(LAGOON_X, 198, LAGOON_END - LAGOON_X, 72);
    px(LAGOON_X, 218, 36, 3, '#8a6a4a');
    for (let x = LAGOON_X + 2; x < LAGOON_X + 36; x += 11) px(x, 221, 2, 14, '#5a4a3a');
    boats.forEach(b => {
        const x = Math.round(b.x), y = Math.round(b.y);
        px(x - 12, y, 24, 5, b.c); px(x - 10, y + 5, 20, 2, b.c); px(x - 12, y + 2, 24, 1, b.stripe);
        px(x - 4, y - 6, 9, 6, '#ffffff'); px(x - 2, y - 4, 2, 2, '#5aa0e0'); px(x + 1, y - 4, 2, 2, '#5aa0e0');
        px(x - 13, y + 7, 26, 1, '#9ad0f0');
    });
    // The dusk fishing tournament banner over the pier
    if (clock < tourney.endsAt) {
        px(66, 172, 1, 28, '#5a4a3a'); px(132, 172, 1, 28, '#5a4a3a');
        px(66, 172, 67, 9, '#e84a3a');
        ptext('FISHING TOURNEY', 99, 174, '#ffffff');
    }
}

// Holiday decorations (the same 12 holidays as Retro Weather, up to 14 days ahead)
function drawHoliday(day) {
    if (!hol) return;
    const look = HOLIDAY_LOOK[hol.key], cs = look.colors;
    // Bunting (or blinking lights at Christmas) along Main Street and over the ball field
    const string = (x1, x2, y) => {
        for (let x = x1, i = 0; x < x2; x += 6, i++) {
            const yy = y + Math.round(Math.sin((x - x1) / (x2 - x1) * Math.PI) * 5);
            if (hol.key === 'xmas') px(x, yy, 2, 2, (i + Math.floor(clock * 3)) % 3 === 0 ? '#3a3a3a' : cs[i % 3]);
            else { px(x, yy, 4, 2, cs[i % 3]); px(x + 1, yy + 2, 2, 2, cs[i % 3]); }
        }
        px(x1, y - 1, x2 - x1, 1, '#00000055');
    };
    string(172, 445, 147);   // tied from the Town Hall roof to the Store roof
    string(604, 792, 186);
    px(603, 186, 1, 48, '#6a6a6a'); px(792, 186, 1, 48, '#6a6a6a');
    // Banner over the street
    const greet = hol.left === 0 ? 'HAPPY ' + (hol.key === 'newyear' ? 'NEW YEAR' : look.name) + '!' : look.name + ' IN ' + hol.left + ' DAY' + (hol.left > 1 ? 'S' : '');
    const bw = ptextWidth(greet) + 10;
    // Hung between two wooden posts planted on the sidewalk, tied at each corner
    const bl = Math.round(318 - bw / 2), br = bl + bw;
    for (const pxx of [bl - 4, br + 1]) {
        px(pxx - 1, 123, 5, 78, '#1a1420'); px(pxx, 124, 3, 76, '#8a6a4a'); px(pxx, 124, 1, 76, '#a8865a');
        px(pxx - 1, 121, 5, 3, '#1a1420'); px(pxx, 122, 3, 1, '#ffe14a');   // gold finial
    }
    px(bl - 1, 125, 1, 2, '#e8e0c0'); px(br, 125, 1, 2, '#e8e0c0'); px(bl - 1, 136, 1, 2, '#e8e0c0'); px(br, 136, 1, 2, '#e8e0c0');   // ties
    px(bl - 1, 127, bw + 2, 12, '#1a1420');
    px(bl, 128, bw, 10, '#fff8e0'); px(bl, 128, bw, 1, cs[0]); px(bl, 137, bw, 1, cs[0]);
    ptext(greet, 318, 130, cs[0] === '#ffffff' ? '#c8001a' : cs[0]);
    // Special pieces
    if (['july4', 'memorial', 'veterans', 'labor'].includes(hol.key)) {
        px(FLAG.x, FLAG.y, 1, 14, '#e0e0e0');
        const wave = Math.floor(clock * 4) % 2;
        for (let r = 0; r < 5; r++) px(FLAG.x + 1, FLAG.y + r, 9 - (r % 2) * wave, 1, r % 2 ? '#ffffff' : '#c8001a');
        px(FLAG.x + 1, FLAG.y, 4, 3, '#1a3ac8');
    }
    if (hol.key === 'halloween') pumpkins.forEach(k => {
        const x = Math.round(k.x), sq = k.vx ? Math.floor(clock * 12) % 2 : 0;
        px(x - 3, k.y - 5 + sq, 7, 5 - sq, '#ff7a00'); px(x - 4, k.y - 4, 9, 3, '#ff7a00'); px(x, k.y - 6, 1, 1, '#3a7a2a');
        if (!day) { px(x - 2, k.y - 4, 1, 1, '#ffe14a'); px(x + 2, k.y - 4, 1, 1, '#ffe14a'); px(x - 1, k.y - 2, 3, 1, '#ffe14a'); }
    });
    if (hol.key === 'mardigras') {
        if (!beads.length) [182, 250, 336, 410].forEach(bx => { for (let i = 0; i < 9; i++) px(bx + i * 3, 162 + Math.round(Math.sin(i / 8 * Math.PI) * 4), 2, 2, cs[i % 3]); });
        beads.forEach(b => px(b.x, b.y, 2, 2, b.c));
    }
    if (hol.key === 'thanks') {
        const t = PIE_TABLE;
        px(t.x - 13, t.y - 8, 26, 2, '#8a5a2a'); px(t.x - 12, t.y - 6, 2, 6, '#6a4a2a'); px(t.x + 10, t.y - 6, 2, 6, '#6a4a2a');
        [-8, 0, 8].forEach(o => { px(t.x + o - 3, t.y - 10, 6, 2, pieSmokeT > 0 ? '#2a2a2a' : '#d8a050'); px(t.x + o - 2, t.y - 11, 4, 1, pieSmokeT > 0 ? '#3a3a3a' : '#c8803a'); });
        if (pieSmokeT > 0 && Math.random() < 0.4) particles(t.x + rnd(-8, 8), t.y - 12, 1, '#5a5a5a', 2, 12, 1.4);
    }
    if (hol.key === 'easter') [208, 220, 232].forEach((x, i) => { px(x, 226, 3, 4, cs[i]); px(x + 1, 225, 1, 1, cs[i]); });
    if (hol.key === 'valentine') [186, 256, 340, 414].forEach(x => { px(x, 168, 2, 2, '#ff5a8a'); px(x + 3, 168, 2, 2, '#ff5a8a'); px(x, 170, 5, 2, '#ff5a8a'); px(x + 1, 172, 3, 1, '#ff5a8a'); });
    if (snowT > 0) { px(150, 200, LAGOON_X - 150, 2, '#ffffff'); px(175, 148, 270, 2, '#ffffffa0'); }
}

// Night: porch lights along Main Street (zapping them knocks them out) and fireflies in the park
function drawPorchLights(day) {
    if (day && !isDusk()) return;
    PORCH.forEach(([x, y], i) => {
        const off = porchOff[i] > 0 && !(porchOff[i] > 19 && Math.random() < 0.4);
        px(x - 1, y - 2, 3, 3, off ? '#3a3a3a' : '#ffe88a');
        if (!off) { ctx.globalAlpha = 0.18; ctx.fillStyle = '#ffe88a'; ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    });
}
function drawFireflies(day) {
    if (day && !isDusk()) return;
    for (let i = 0; i < 22; i++) {
        if (Math.sin(clock * 2.6 + i * 2.3) < 0.2) continue;
        const park = i % 3 !== 0;
        const x = park ? 500 + ((i * 41 + Math.sin(clock * 0.4 + i) * 30) % 290) : 196 + ((i * 29 + Math.sin(clock * 0.5 + i) * 14) % 60);
        const y = 196 + Math.sin(clock * 0.7 + i * 1.7) * 10 + (i % 4) * 6;
        ctx.globalAlpha = 0.35; px(x - 1, y - 1, 3, 3, '#d8ff6a'); ctx.globalAlpha = 1;
        px(x, y, 1, 1, '#f4ffb0');
    }
}

function cloudShape(x, y, c, a) {
    ctx.globalAlpha = a;
    px(x, y + 6, 40, 10, c); px(x + 6, y, 20, 10, c); px(x + 20, y + 2, 14, 10, c);
    ctx.globalAlpha = 1;
}

function kitePos() {
    const kip = P('kip');
    if (!kip || kip.activity !== 'kite' || kip.swim || kip.downT > 0 || kip.frozenT > 0) return null;
    if (Math.abs(kip.x - kip.tx) > 3) return null;
    if (windT <= 0 && !liveWindy()) return null;
    return { x: kip.x + 34 + Math.sin(clock * 1.7) * 6, y: kip.y - 78 + Math.sin(clock * 2.3) * 5 };
}

function droneFlying() {
    const r = P('reggie');
    return r && r.activity === 'drone' && !r.swim && r.downT <= 0 && Math.abs(r.x - r.tx) < 4;
}

// ---------- townsfolk sprites: chunky big-head pixel style with dark outlines ----------
const INK = '#1a1420';   // outline color
function shadowAt(x, y, w) { ctx.globalAlpha = 0.28; px(x - w / 2, y - 1, w, 2, '#000'); px(x - w / 2 + 2, y, w - 4, 1, '#000'); ctx.globalAlpha = 1; }
// A filled box with a 1-pixel dark outline
function box(x, y, w, h, c) { px(x - 1, y - 1, w + 2, h + 2, INK); px(x, y, w, h, c); }

// Pepper: a small scruffy dog. Static puffs her fur into a ball; heat makes her pant.
function drawDog(p) {
    const x = Math.round(p.x), y = Math.round(p.y), f = p.face;
    shadowAt(x, y, 12);
    if (p.staticT > 0) {
        box(x - 7, y - 14, 14, 12, '#e8b06a'); px(x - 8, y - 11, 16, 6, '#e8b06a');
        px(x + f * 3, y - 10, 1, 2, '#000'); if (Math.random() < 0.6) px(x + rnd(-8, 8), y - rnd(2, 16), 1, 1, '#7fe3ff');
        return;
    }
    const step = Math.abs(p.tx - p.x) > 1.5 ? Math.floor(clock * 10) % 2 : 0;
    px(x - f * 7 - 1, y - 11 + (Math.floor(clock * 6) % 2), 3, 4, INK); px(x - f * 7, y - 10 + (Math.floor(clock * 6) % 2), 1, 3, p.hair);   // wagging tail
    px(x - 5 + (step ? 1 : 0), y - 4, 3, 4, INK); px(x + 2 - (step ? 1 : 0), y - 4, 3, 4, INK);           // legs
    px(x - 4 + (step ? 1 : 0), y - 4, 1, 3, p.skin); px(x + 3 - (step ? 1 : 0), y - 4, 1, 3, p.skin);
    box(x - 6, y - 9, 12, 5, p.skin);                                       // body
    box(x + f * 5 - 3, y - 14, 7, 7, p.skin);                               // head
    px(x + f * 5 - 3 + (f > 0 ? 0 : 5), y - 15, 2, 5, p.hair);              // floppy ear
    px(x + f * 9 - (f > 0 ? 1 : 0), y - 11, 2, 2, '#2a1a1a');               // nose
    px(x + f * 6, y - 12, 1, 2, '#000');                                    // eye
    px(x - 3, y - 9, 4, 2, p.hair);                                         // a patch
    if (p.heatT > 0 || p.sayT > 0 && p.say === 'PANT PANT') px(x + f * 7, y - 8, 2, 3, '#e85a7a');   // tongue
}

function drawPerson(p) {
    if (p.dog) { drawDog(p); return; }
    const x = Math.round(p.x + (p.drawDX || 0)), y = Math.round(p.y) - (p.jumpT > 0 ? 3 : 0);
    if (p.swim) {
        box(x - 5, y - 9, 10, 9, p.skin); px(x - 5, y - 9, 10, 3, p.hair);
        px(x - 3, y - 5, 1, 2, '#000'); px(x + 2, y - 5, 1, 2, '#000');
        px(x - 8, y, 16, 2, '#9ad0f0'); if (Math.floor(clock * 4) % 2) { px(x - 11, y - 2, 3, 2, '#ffffff'); px(x + 8, y - 1, 2, 2, '#ffffff'); }
        return;
    }
    const frozen = p.frozenT > 0;
    const zapFlash = p.zapT > 0 && p.zapFull - p.zapT < 0.45;
    const sooty = (p.zapT > 0 && !zapFlash) || p.sootT > 0;   // also after a chimney puff
    const dn = p.defense ? p.defense.name : '';
    // Sunbathers lie flat on their towels
    if (p.activity === 'sunbathe' && !frozen && p.zapT <= 0 && p.downT <= 0 && !p.lostT && Math.abs(p.x - p.tx) < 2) {
        const skin = p.heatT > 0 ? '#ff6a4a' : p.skin, f = p.towel.x < 540 ? 1 : -1;
        box(x - 10, y - 5, 15, 4, skin); px(x - 6, y - 5, 8, 4, p.shirt);
        box(x + f * 8 - 3, y - 8, 7, 7, skin); px(x + f * 8 - 3, y - 8, 7, 2, p.hair);
        if (!p.hatOff) px(x + f * 8 - 3, y - 5, 7, 2, '#1a1a1a');   // sunglasses
        if (dn) px(x + f * 8 - 5, y - 10, 11, 3, '#f0e0a0');        // a big beach hat over the face
        if (p.heatT > 0 && Math.random() < 0.3) particles(x + rnd(-6, 6), y - 6, 1, '#ffffff', 1, 6, 0.6);   // steam
        if (p.grump > 50) grumpCloud(x, y - 18);
        return;
    }
    shadowAt(x, y, p.wide ? 16 : 14);
    if (p.downT > 0) {   // lying flat
        const d = p.vx >= 0 ? 1 : -1;
        box(x - 11, y - 6, 18, 5, sooty ? '#333' : p.shirt); px(x - 11 + (d > 0 ? 0 : 12), y - 6, 6, 5, sooty ? '#2a2a2a' : p.pants);
        box(x + d * 10 - 4, y - 9, 8, 8, sooty ? '#5a4a3a' : p.skin); px(x + d * 10 - 4, y - 9, 8, 2, p.hair);
        px(x + d * 10 - 2, y - 6, 1, 1, '#000'); px(x + d * 10 + 1, y - 6, 1, 1, '#000');
        return;
    }
    const twitch = p.zapT > 0 && !zapFlash ? (Math.random() < 0.5 ? -1 : 1) : 0;
    const small = !!p.small;
    const hw = small ? 9 : 10, hh = small ? 8 : 9;                  // big head
    const bw = p.wide ? 11 : small ? 7 : 8, bh = small ? 5 : 6;    // body
    const lh = small ? 2 : 3;                                       // legs
    const h = hh + bh + lh + 1;
    const top = y - h;
    const hx = x - Math.floor(hw / 2) + twitch, bx = x - Math.floor(bw / 2) + twitch;
    const by = top + hh;
    if (zapFlash && Math.floor(clock * 20) % 2) {
        // Cartoon X-ray: a quick flash of the skeleton
        px(hx - 2, top - 2, hw + 4, h + 3, '#000000');
        px(hx + 1, top + 1, hw - 2, hh - 3, '#ffffff'); px(hx + 2, top + 3, 2, 2, '#000'); px(hx + hw - 4, top + 3, 2, 2, '#000');
        px(hx + 3, top + hh - 2, hw - 6, 1, '#ffffff');
        px(x, by, 1, bh, '#ffffff');
        for (let r = 0; r < 3; r++) px(bx + 1, by + 1 + r * 2, bw - 2, 1, '#ffffff');
        px(bx + 1, by + bh, 1, lh + 1, '#ffffff'); px(bx + bw - 2, by + bh, 1, lh + 1, '#ffffff');
        return;
    }
    const skin = frozen ? '#bfe8ff' : sooty ? '#5a4a3a' : p.heatT > 0 ? '#ff6a4a' : p.skin;   // lobster-red in a heat wave
    const baseShirt = p.robeT > 0 ? '#f0a0c8' : dn === 'RAIN JACKET' ? '#ffd23a' : p.shirt;   // bathrobe after the car alarm
    const shirt = frozen ? '#9fd8f0' : sooty ? '#3a3a3a' : (p.wetT > 0 ? shade(baseShirt) : baseShirt);
    const pants = frozen ? '#8fc8e0' : sooty ? '#2a2a2a' : dn === 'WADERS' ? '#3a5a3a' : p.pants;
    const hair = sooty ? '#1a1a1a' : frozen ? '#e0f4ff' : p.hair;
    const moving = !frozen && Math.abs(p.tx - p.x) > 1.5;
    const step = moving ? Math.floor(clock * 8) % 2 : 0;
    // Legs and shoes (red rubber boots when they've learned their lesson)
    const lw = small ? 2 : 3;
    const l1 = bx + 1 + (step ? -1 : 0), l2 = bx + bw - 1 - lw + (step ? 1 : 0);
    px(l1 - 1, by + bh, lw + 2, lh + 2, INK); px(l2 - 1, by + bh, lw + 2, lh + 2, INK);
    px(l1, by + bh, lw, lh, pants); px(l2, by + bh, lw, lh, pants);
    const shoe = p.bootsT > 0 ? '#e83a2a' : '#f0f0f0';
    px(l1 - (p.face < 0 ? 1 : 0), y - 1, lw + 1, 1, shoe); px(l2 - (p.face < 0 ? 1 : 0), y - 1, lw + 1, 1, shoe);
    // Arms (one raised when the mayor speechifies), then the body
    const armUp = p.activity === 'speech' && mayorSpeechT > 0 && p.id === 'mayor';
    px(bx - 3, by + (armUp ? -4 : 0), 4, armUp ? bh + 4 : bh, INK); px(bx + bw - 1, by, 4, bh, INK);
    px(bx - 2, by + (armUp ? -3 : 1), 2, armUp ? bh + 1 : bh - 2, shirt); px(bx + bw, by + 1, 2, bh - 2, shirt);
    px(bx - 2, by + (armUp ? -4 : bh - 1), 2, 1, skin); px(bx + bw, by + bh - 1, 2, 1, skin);   // hands
    box(bx, by, bw, bh, shirt);
    px(x - 1 + twitch, by, 2, 1, skin);   // neck
    if (p.sash && !sooty && !frozen) { for (let i = 0; i < bh; i++) px(bx + 1 + i, by + i, 2, 1, '#e83a2a'); }
    if (p.id === 'sal' && !sooty && !frozen) { px(x - 1, by, 3, 2, '#e84a3a'); }   // neckerchief
    if (p.id === 'reggie' && !sooty && !frozen) px(bx + 2, by + 2, bw - 4, 1, '#ffd23a');   // safety stripe
    // Head
    box(hx, top, hw, hh, skin);
    if (!(sooty || p.staticT > 0)) {
        px(hx, top, hw, 2, hair);
        px(p.face > 0 ? hx : hx + hw - 1, top + 2, 1, 3, hair);   // back of the head
        if (p.longHair) { px(hx - 1, top + 2, 2, hh, hair); px(hx + hw - 1, top + 2, 2, hh, hair); }
    }
    const eyeC = p.angryT > 0 ? '#c80000' : '#000';
    const e1 = hx + 2 + (p.face > 0 ? 1 : 0), e2 = e1 + (small ? 3 : 4);
    if (frozen) { px(e1, top + 4, 1, 1, '#000'); px(e2, top + 4, 1, 1, '#000'); }
    else { px(e1, top + 3, 1, 2, eyeC); px(e2, top + 3, 1, 2, eyeC); }
    if (p.glasses) { px(e1 - 1, top + 2, 3, 1, INK); px(e2 - 1, top + 2, 3, 1, INK); px(e1 - 1, top + 5, 3, 1, INK); px(e2 - 1, top + 5, 3, 1, INK); px(e1 + 1, top + 3, 2, 1, INK); }
    if (p.beard && !sooty) { px(hx + 1, top + hh - 3, hw - 2, 3, hair); px(hx, top + 4, 1, hh - 4, hair); px(hx + hw - 1, top + 4, 1, hh - 4, hair); }
    if (p.stache && !sooty) px(e1, top + 6, e2 - e1 + 1, 1, hair);
    if (sooty || p.zapT > 0) px(x - 1 + twitch, top + hh - 2, 2, 2, '#3a1a1a');           // shocked little "O" mouth
    else if (p.grump > 50 || p.angryT > 0) px(x - 1 + twitch, top + hh - 2, 3, 1, '#7a3a3a');
    if (p.pollenT > 0) px(x + twitch + (p.face > 0 ? 1 : -1), top + 5, 2, 2, '#e85a5a');   // red, itchy nose
    // Hair frizzed straight up after a shock or full of static; otherwise the hat
    if (sooty || p.staticT > 0) {
        for (let i = -4; i <= 4; i += 2) px(x + i + twitch, top - 5 - (Math.abs(i) < 3 ? 2 : 0), 1, 5 + (Math.abs(i) < 3 ? 2 : 0), hair);
    } else if (!p.hatOff) {
        drawHat(p, x + twitch, top);
    } else {
        px(hx, top - 1, hw, 2, hair);
    }
    if (p.laundryT > 0 && p.laundry) drawLaundry(p.laundry, x + twitch, top - 3);
    if (p.costume) drawCostume(p, x + twitch, top, h, bx, bw);
    // Sparks around a static carrier
    if (p.staticT > 0 && Math.random() < 0.6) px(x + rnd(-8, 8), top + rnd(-6, 16), 1, 1, '#7fe3ff');
    // Frozen: an ice block and an icicle on the nose
    if (frozen) {
        ctx.globalAlpha = 0.45; px(bx - 5, top - 5, bw + 10, h + 5, '#dff6ff'); ctx.globalAlpha = 1;
        px(bx - 5, top - 5, bw + 10, 1, '#ffffff'); px(bx - 5, top - 5, 1, h + 5, '#ffffff');
        px(x + p.face * 3, top + 6, 1, 3, '#ffffff');
    }
    // Dripping wet
    if (p.wetT > 0 && Math.random() < 0.3) particles(x + rnd(-5, 5), y - 6, 1, '#7fc8ff', 1, 2, 0.4);
    // Mosquito bites: red bumps, and an arm up scratching
    if (p.itchT > 0 && !frozen) {
        for (let i = 0; i < (p.bites || 1); i++) px(hx + 1 + (i * 3) % (hw - 2), top + 6 + (i % 2) * 2, 1, 1, '#e83a3a');
        if (Math.floor(clock * 8) % 2) { px(bx + bw - 1, by - 4, 4, 5, INK); px(bx + bw, by - 3, 2, 3, shirt); px(bx + bw, by - 4, 2, 1, skin); }
    }
    // Gazing at a rainbow: eyes up, mouth open
    if (p.awe > 0 && !frozen && !sooty) { px(e1, top + 3, 1, 2, skin); px(e2, top + 3, 1, 2, skin); px(e1, top + 2, 1, 2, '#000'); px(e2, top + 2, 1, 2, '#000'); px(x - 1 + twitch, top + hh - 3, 2, 2, '#5a1a1a'); }
    // Hail lumps on the head
    if (p.bonkT > 0) { px(x - 4, top - 3, 3, 3, '#ff9a9a'); px(x + 1, top - 4, 3, 4, '#ff9a9a'); }
    // Dizzy: little stars circling the head
    if (p.dizzyT > 0) for (let i = 0; i < 3; i++) { const a = clock * 5 + i * 2.1; px(x + Math.cos(a) * 9, top - 4 + Math.sin(a) * 2, 2, 2, '#ffe14a'); }
    // Ice cream cone in hand
    if (p.coneT > 0 && !frozen) { px(bx + bw + 1, by + 2, 2, 4, '#d8a050'); box(bx + bw, by - 1, 4, 3, '#ff9ad0'); }
    if (p.candyT > 0 && !frozen) { px(bx + bw + 1, by + 1, 1, 5, '#e8e0c0'); box(bx + bw - 1, by - 4, 5, 5, '#ffb0d8'); }   // carnival cotton candy
    // Bev's whistle
    if (p.id === 'bev') px(x + p.face * 2, by + 1, 1, 2, '#c0c0c0');
    // Props
    if ((p.id === 'gus' || p.id === 'ola' || p.id === 'buck') && p.activity === 'fish' && !frozen) {
        const hxp = bx - 2, hyp = by + bh - 1;
        ctx.strokeStyle = '#5a3a1a'; ctx.beginPath(); ctx.moveTo(hxp, hyp); ctx.lineTo(x - 20, top - 12); ctx.stroke();
        ctx.strokeStyle = '#ffffff60'; ctx.beginPath(); ctx.moveTo(x - 20, top - 12); ctx.lineTo(x - 26, 224); ctx.stroke();
        if (bayIce) px(x - 30, 223, 8, 2, '#1a3a6a');   // ice-fishing hole
    }
    if (p.id === 'reggie' && p.activity === 'drone') box(bx + bw, by + 2, 5, 3, '#2a2a2a');
    if (p.id === 'junie' && p.activity === 'bat' && !frozen && !sooty) { px(bx + bw + 1, by - 9, 2, 11, INK); px(bx + bw + 1, by - 8, 1, 10, '#c8a060'); }   // bat
    if (p.id === 'ace' && !frozen && !sooty) box(bx + bw, by + 1, 3, 3, '#a86a3a');   // glove
    // Defenses
    if (dn === 'LIGHTNING ROD') { px(x + 2, top - 22, 1, 14, '#c0c0c8'); px(x + 1, top - 23, 3, 1, '#ffe14a'); }
    else if (dn === 'BIG UMBRELLA' || dn === 'CART UMBRELLA') {
        const uc = dn === 'BIG UMBRELLA' ? '#3a6ad0' : '#ff9ad0';
        px(bx + bw + 2, top - 9, 1, 18, '#5a4a3a'); box(x - 9, top - 11, 22, 3, uc); px(x - 5, top - 14, 14, 3, uc);
    }
    else if (dn === 'WOOLLY SCARF') { px(bx, by, bw, 2, '#e84a8a'); px(bx + 1, by + 2, 2, 4, '#e84a8a'); }
    else if (dn === 'BIKE HELMET') box(hx, top - 3, hw, 3, '#e8e83a');
    else if (dn === 'DUST MASK') px(hx + 2, top + 5, hw - 4, 3, '#ffffff');
    else if (dn === 'SPF 100') px(x + (p.face > 0 ? 1 : -1), top + 5, 2, 1, '#ffffff');
    else if (dn === 'BEACH HAT') box(x - 8, top - 2, 16, 2, '#f0e0a0');
    if (p.grump > 50 && !frozen) grumpCloud(x, top - (dn === 'LIGHTNING ROD' ? 28 : p.hat === 'tophat' && !p.hatOff ? 20 : 12));
}

// A tiny storm cloud over a grumpy citizen's head
function grumpCloud(x, y) {
    px(x - 5, y - 1, 11, 5, INK); px(x - 4, y, 9, 3, '#6a6a7a'); px(x - 2, y - 3, 5, 3, INK); px(x - 1, y - 2, 3, 2, '#6a6a7a');
    if (Math.floor(clock * 3) % 2) px(x, y + 4, 1, 3, '#ffe14a');
}

// Hats, drawn twice: once offset in dark ink for the outline, then in color
function drawHat(p, x, top) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) hatShape(p, x + dx, top + dy, true);
    hatShape(p, x, top, false);
}
function hatShape(p, x, top, ink) {
    const c = ink ? INK : p.hatColor, k = col => ink ? INK : col, f = p.face || 1;
    if (p.hat === 'souwester') { px(x - 7, top, 14, 2, c); px(x - 5, top - 4, 10, 4, c); }
    else if (p.hat === 'sunhat') { px(x - 8, top, 16, 2, c); px(x - 5, top - 4, 10, 4, c); px(x - 5, top - 1, 10, 1, k('#e84a3a')); }
    else if (p.hat === 'cap') { px(x - 5, top - 3, 10, 4, c); px(f > 0 ? x + 3 : x - 8, top, 5, 2, c); px(x - 2, top - 2, 3, 2, k('#ffffff')); }
    else if (p.hat === 'tophat') { px(x - 7, top, 14, 2, c); px(x - 4, top - 10, 8, 10, c); px(x - 4, top - 3, 8, 2, k('#e83a2a')); }
    else if (p.hat === 'goggles') { px(x - 5, top + 2, 10, 1, k('#333333')); px(x - 4, top + 2, 3, 3, c); px(x + 1, top + 2, 3, 3, c); }
    else if (p.hat === 'visor') { px(x - 5, top, 10, 2, c); px(f > 0 ? x + 3 : x - 7, top + 1, 4, 1, c); }
    else if (p.hat === 'paper') { px(x - 5, top - 3, 10, 3, c); px(x - 3, top - 5, 6, 2, c); px(x - 5, top - 1, 10, 1, k('#ff9ad0')); }
    else if (p.hat === 'shades') { if (!ink) { px(x - 4, top + 3, 8, 2, c); px(x - 4, top + 3, 2, 1, '#5a5a7a'); } }
    else if (p.hat === 'helmet') { px(x - 6, top - 3, 12, 5, c); px(f > 0 ? x - 6 : x + 5, top + 2, 1, 3, c); px(x - 1, top - 3, 2, 5, k('#ffffff')); }
    else if (p.hat === 'bucket') { px(x - 7, top + 1, 14, 1, c); px(x - 5, top - 4, 10, 5, c); }
}

function shade(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) * 0.6, g = ((n >> 8) & 255) * 0.6, b = (n & 255) * 0.7;
    return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
}

function drawWorld() {
    drawScene();
    // Kite and string
    const kite = kitePos();
    if (kite) {
        const kip = P('kip');
        ctx.strokeStyle = '#ffffffa0'; ctx.beginPath(); ctx.moveTo(kip.x + 4, kip.y - 10); ctx.lineTo(kite.x, kite.y + 6); ctx.stroke();
        px(kite.x - 4, kite.y - 4, 8, 8, '#e84a3a'); px(kite.x - 1, kite.y - 6, 2, 12, '#ffe14a'); px(kite.x - 6, kite.y - 1, 12, 2, '#ffe14a');
        for (let i = 1; i < 4; i++) px(kite.x - 1 + Math.sin(clock * 5 + i) * 2, kite.y + 6 + i * 4, 2, 2, '#3a6ad0');
    }
    // Drone
    if (droneFlying() || drone.stuckT > 0 || drone.downT > 0) {
        px(drone.x - 5, drone.y - 1, 10, 3, '#3a3a4a'); px(drone.x - 7, drone.y - 3, 4, 1, '#aaaaaa'); px(drone.x + 3, drone.y - 3, 4, 1, '#aaaaaa');
        if (drone.stuckT <= 0 && drone.downT <= 0 && Math.floor(clock * 10) % 2) px(drone.x - 1, drone.y + 2, 2, 1, '#ff3a3a');
    }
    // Citizens, back to front
    // Rainbows (fade in and out), with a pot of gold where they touch down
    rainbows.forEach(r => {
        const a = Math.min(1, r.t * 2, (r.life - r.t) / 1.5) * 0.85;
        const cxr = (r.x1 + r.x2) / 2, rad = (r.x2 - r.x1) / 2;
        const cols = ['#ff3a3a', '#ff9a2a', '#ffe14a', '#5be37d', '#3aa0ff', '#5a5aff', '#b05aff'];
        ctx.globalAlpha = a;
        cols.forEach((c, i) => {
            const rr = rad - i * 2;
            if (rr < 4) return;
            const steps = Math.ceil(rr * 3.2); for (let k = 0; k <= steps; k++) { const an = Math.PI * k / steps; px(cxr - Math.cos(an) * rr, r.y - Math.sin(an) * rr * 0.8, 2, 2, c); }
        });
        ctx.globalAlpha = 1;
        if (!r.pot.taken) {
            const x = Math.round(r.pot.x), y = r.pot.y;
            px(x - 5, y - 6, 10, 6, '#1a1420'); px(x - 4, y - 5, 8, 5, '#2a2a3a'); px(x - 4, y - 7, 8, 2, '#ffd700');
            if (Math.floor(clock * 6) % 2) px(x + rnd(-4, 4), y - 9, 1, 1, '#ffffff');
        }
    });
    people.filter(visible).sort((a, b) => a.y - b.y).forEach(drawPerson);
    // Mosquito swarms: a jittery little cloud of specks
    swarms.forEach(s => {
        for (let i = 0; i < 7; i++) { const an = clock * (7 + i) + i * 1.9; px(s.x + Math.cos(an) * (3 + i % 3 * 2), s.y + Math.sin(an * 1.3) * 4, 1, 1, '#1a1420'); }
        if (Math.floor(clock * 10) % 2) px(s.x + rnd(-5, 5), s.y + rnd(-4, 4), 1, 1, '#d0d0d0');
    });
    // The ball (Moe holds it between pitches)
    if (ball.delayT <= 0 && P('moe').activity === 'pitch') px(ball.x - 1, ball.y - 1, 2, 2, '#ffffff');
    drawTownFront();
    if (ev && ev.def.drawFront) ev.def.drawFront(ev.s);
    drawFireflies(isDay());
    // Flying hats
    hats.forEach(h => drawHat({ hat: h.owner.hat, hatColor: h.owner.hatColor, hair: h.owner.hair, face: 1 }, h.x, h.y + 2));
    // The twister: a wobbling funnel of dust with its passengers riding along
    if (twister) {
        for (let i = 0; i < 14; i++) {
            const yy = 232 - i * 6, w = 4 + i * 2.2, wob = Math.sin(clock * 9 + i * 0.7) * (2 + i * 0.4);
            ctx.globalAlpha = 0.75; px(twister.x - w / 2 + wob, yy, w, 4, i % 2 ? '#a89a80' : '#c8bca0'); ctx.globalAlpha = 1;
        }
        particles(twister.x + rnd(-12, 12), 230, 1, '#8a7a5a', 2, 10, 0.6);
    }
    // Hail: white pellets bouncing down
    hailFalls.forEach(h => {
        for (let i = 0; i < 26; i++) {
            const hx = h.x - 48 + ((i * 37) % 96), hy = ((clock * 260 + i * 41) % 240) - 10;
            if (hy < h.y + 20) px(hx, hy, 2, 2, '#ffffff');
        }
    });
    // Heat shimmer
    fx.forEach(f => { if (f.k === 'heat') { ctx.globalAlpha = 0.25 * (1 - f.t / f.life); ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.arc(f.x, f.y, 56, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } });
    // Personal rain clouds
    clouds.forEach(c => {
        const cx = (c.p ? c.p.x : c.x) - 20, cy = (c.p ? c.p.y - 52 : c.y - 40);
        cloudShape(cx, cy, '#6a7488', 1);
        for (let i = 0; i < 6; i++) px(cx + 4 + i * 6, cy + 16 + ((clock * 90 + i * 17) % 30), 1, 4, '#9ad0f0');
    });
    // Effects
    fx.forEach(f => {
        const a = 1 - f.t / f.life;
        if (f.k === 'dot') { ctx.globalAlpha = a; px(f.x, f.y, 1, 1, f.color); ctx.globalAlpha = 1; }
        else if (f.k === 'drop') { px(f.x, f.y + f.t * 200, 1, 4, '#9ad0f080'); }
        else if (f.k === 'snow') { if (f.y + f.t * 40 < 236) px(f.x + Math.sin(clock * 2 + f.ph) * 3, f.y + f.t * 40, 1, 1, '#ffffff'); }
        else if (f.k === 'firework') {
            const r = 4 + f.t * 26;
            ctx.globalAlpha = a;
            for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; px(f.x + Math.cos(an) * r, f.y + Math.sin(an) * r + f.t * f.t * 8, 2, 2, f.c); }
            ctx.globalAlpha = 1;
        }
        else if (f.k === 'word') {
            ctx.globalAlpha = Math.min(1, a * 2);
            const sc = ptextWidth(f.text, 2) > 64 ? 1 : 2;
            ptext(f.text, f.x, f.y - 5 * sc, f.color, 'center', sc, '#1a1420');
            ctx.globalAlpha = 1;
        } else if (f.k === 'bolt') {
            ctx.lineWidth = 3; ctx.strokeStyle = '#fff6a0'; ctx.beginPath();
            f.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
            ctx.lineWidth = 1; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        } else if (f.k === 'arc' || f.k === 'string') {
            ctx.strokeStyle = f.k === 'arc' ? '#7fe3ff' : '#fff6a0'; ctx.lineWidth = 2; ctx.beginPath();
            const n = 6; ctx.moveTo(f.x1, f.y1);
            for (let i = 1; i < n; i++) ctx.lineTo(f.x1 + (f.x2 - f.x1) * i / n + rnd(-4, 4), f.y1 + (f.y2 - f.y1) * i / n + rnd(-4, 4));
            ctx.lineTo(f.x2, f.y2); ctx.stroke(); ctx.lineWidth = 1;
        } else if (f.k === 'ring') {
            ctx.strokeStyle = f.color; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.4 + f.t / f.life), 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
        } else if (f.k === 'gust') {
            ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = a;
            for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(f.x1, f.y1 + i * 8); ctx.lineTo(f.x1 + (f.x2 - f.x1) * (f.t / f.life + 0.3), f.y1 + (f.y2 - f.y1) * (f.t / f.life + 0.3) + i * 8); ctx.stroke(); }
            ctx.globalAlpha = 1;
        } else if (f.k === 'sun') {
            ctx.globalAlpha = a * 0.4; px(camX, 0, W, H, '#ffe14a'); ctx.globalAlpha = 1;
        }
    });
    // Speech bubbles
    // Bubbles that would overlap are stacked upward, with a longer tail down to the speaker
    const placed = [];
    people.filter(p => p.sayT > 0 && p.x >= camX - 10 && p.x <= camX + W + 10).sort((a, b) => b.y - a.y).forEach(p => {
        const w = ptextWidth(p.say) + 6;
        const bx = clamp(p.x, camX + w / 2 + 2, camX + W - w / 2 - 2), by0 = (p.swim ? p.y - 16 : p.y - (p.small ? 26 : 31)) - (p.hat === 'tophat' && !p.hatOff ? 8 : 4);
        let by = by0;
        for (let i = 0; i < 10 && placed.some(r => bx - w / 2 - 2 < r.x2 && bx + w / 2 + 2 > r.x1 && by - 11 < r.y2 && by + 3 > r.y1); i++) by -= 14;
        placed.push({ x1: bx - w / 2 - 1, x2: bx + w / 2 + 1, y1: by - 10, y2: by + 3, p, bx, by, by0, w });
    });
    // Tails first, then every box on top, so a long tail never cuts through someone else's words
    placed.forEach(({ p, by, by0 }) => {
        if (by < by0) { px(p.x - 1, by + 2, 3, by0 - by + 1, '#1a1420'); px(p.x, by + 2, 1, by0 - by, '#ffffff'); }
        px(p.x - 2, by0 + 2, 5, 3, '#1a1420'); px(p.x - 1, by0 + 1, 3, 3, '#ffffff');
    });
    placed.forEach(({ p, bx, by, w }) => {
        px(bx - w / 2 - 1, by - 10, w + 2, 13, '#1a1420'); px(bx - w / 2, by - 9, w, 11, '#ffffff');
        ptext(p.say, bx, by - 6, '#101020');
    });
    // Protest signs
    if (protest) people.forEach(p => {
        if (p.swim || p.onPier || p.dog || p.activity !== 'protest') return;
        px(p.x - 1, p.y - 34, 2, 12, '#7a5a3a'); px(p.x - 9, p.y - 44, 18, 10, '#ffffff');
        ptext(['NO!', 'STOP', 'SUN!'][people.indexOf(p) % 3], p.x, p.y - 42, '#c80000');
    });
    // Fog banks roll over everything
    fogBanks.forEach(f => {
        const a = Math.min(1, f.t * 2, (f.life - f.t) / 2) * 0.7;
        ctx.globalAlpha = a;
        for (let i = 0; i < 6; i++) cloudShape(f.x - 90 + i * 30 + Math.sin(clock + i) * 6, 186 + (i % 3) * 12, '#e8eef4', 1);
        px(f.x - 85, 200, 170, 36, '#e8eef4');
        ctx.globalAlpha = 1;
    });
    ctx.restore();
    // Lightning flash
    if (flash > 0) { ctx.globalAlpha = flash * 1.6; px(0, 0, W, H, '#ffffff'); ctx.globalAlpha = 1; }
}

// Chet's little TV portrait
const chetCtx = $('chetFace').getContext('2d');
function drawChet() {
    // Same chunky style as the townsfolk: big outlined head, solid black eyes
    const c = chetCtx;
    const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const ob = (x, y, w, h, col) => { r(x - 1, y - 1, w + 2, h + 2, '#1a1420'); r(x, y, w, h, col); };
    r(0, 0, 40, 30, '#2a3a7a');
    for (let i = 0; i < 40; i += 8) r(i, 0, 4, 30, '#3a4a9a');   // studio backdrop
    r(1, 2, 9, 7, '#1a1420'); r(2, 3, 7, 5, '#3a8a4a'); r(4, 4, 2, 2, '#ffe14a'); r(6, 5, 2, 1, '#ffffff');   // little weather map
    const panic = chet.panicT > 0;
    const j = panic ? (Math.random() < 0.5 ? -1 : 1) : 0;
    // Suit, shirt, red tie, and a desk
    ob(9 + j, 22, 22, 9, '#2a2a3a');
    r(17 + j, 22, 6, 5, '#ffffff'); r(19 + j, 22, 2, 7, '#e83a2a');
    r(7 + j, 22, 3, 6, '#1a1420'); r(30 + j, 22, 3, 6, '#1a1420');
    // Big head
    ob(11 + j, 6, 18, 15, '#f0c8a0');
    // Big swooped weatherman hair
    ob(10 + j, 2, 20, 5, '#c87a2a'); r(11 + j, 7, 2, 5, '#c87a2a'); r(27 + j, 7, 2, 5, '#c87a2a');
    r(13 + j, 7, 7, 2, '#c87a2a'); r(14 + j, 1, 8, 2, '#c87a2a'); r(12 + j, 3, 6, 1, '#e8a050');
    // Eyes (wide open when he panics), mouth
    if (panic) { ob(14 + j, 10, 4, 4, '#ffffff'); ob(22 + j, 10, 4, 4, '#ffffff'); r(15 + j, 11, 2, 2, '#000'); r(23 + j, 11, 2, 2, '#000'); r(18 + j, 16, 4, 3, '#5a1a1a'); }
    else { r(15 + j, 11, 2, 3, '#000'); r(23 + j, 11, 2, 3, '#000'); r(16 + j, 17, 8, 1, '#8a2a2a'); r(15 + j, 16, 1, 1, '#8a2a2a'); r(24 + j, 16, 1, 1, '#8a2a2a'); }
    r(12 + j, 15, 2, 1, '#f0a090'); r(26 + j, 15, 2, 1, '#f0a090');   // rosy cheeks
    if (panic) r(28, 9 + Math.floor(clock * 6) % 6, 2, 3, '#7fc8ff');   // sweat
    // Microphone
    ob(32, 19, 2, 10, '#666670'); ob(31, 15, 4, 4, '#2a2a2a');
}

// ---------- toolbar, panels ----------

// Some tool symbols aren't in every device's font (they showed as squares on the tablet), so these are pixel art
const PIXEL_ICONS = {
    mosquito: { pal: { K: '#c8c8d8', W: '#9ad0f0', R: '#ff6a6a' }, rows: [
        '............', '..W......W..', '...W....W...', '....WKKW....', '.....KK.....', '....KKKK....',
        '...K.KK.K...', '..K..KK..K..', '.....KR.....', '.....R......', '....R.......', '............'] },
    rainbow: { pal: { R: '#ff3a3a', O: '#ff9a2a', Y: '#ffe14a', G: '#5be37d', B: '#3aa0ff', V: '#b05aff' }, rows: [
        '............', '...RRRRRR...', '..ROOOOOOR..', '.ROYYYYYYOR.', 'ROYGGGGGGYOR', 'ROYGBBBBGYOR',
        'ROYGBVVBGYOR', 'ROYGB..BGYOR', 'ROYGB..BGYOR', 'ROYG....GYOR', '............', '............'] }
};
function pixelIcon(def) {
    const c = document.createElement('canvas'); c.width = 12; c.height = 12;
    const g = c.getContext('2d');
    def.rows.forEach((row, y) => [...row].forEach((ch, x) => { if (def.pal[ch]) { g.fillStyle = def.pal[ch]; g.fillRect(x, y, 1, 1); } }));
    return c.toDataURL();
}

function buildToolbar() {
    const bar = $('toolbar');
    TOOLS.forEach(t => {
        const b = document.createElement('button');
        b.className = 'tool';
        b.id = 'tool_' + t.id;
        b.innerHTML = '<span class="ico">' + (PIXEL_ICONS[t.id] ? '<img class="pxico" src="' + pixelIcon(PIXEL_ICONS[t.id]) + '">' : t.ico) + '</span><span class="name">' + t.name + '</span><div class="cool"></div>';
        b.addEventListener('pointerdown', e => { e.stopPropagation(); audioStart(); tool = t.id; updateToolbar(); });
        bar.appendChild(b);
    });
    const s = document.createElement('button');
    s.className = 'tool sun';
    s.id = 'tool_sun';
    s.innerHTML = '<span class="ico">☀</span><span class="name">SUNSHINE</span><div class="cool"></div>';
    s.addEventListener('pointerdown', e => { e.stopPropagation(); sunshine(); });
    bar.appendChild(s);
}

// DOM writes only when something changed (rewriting every frame made the toolbar flicker on the tablet)
function setText(el, s) { if (el._t !== s) { el._t = s; el.textContent = s; } }
function setStyle(el, prop, v) { const k = '_s' + prop; if (el[k] !== v) { el[k] = v; el.style[prop] = v; } }
function setClass(el, cls, on) { const k = '_c' + cls; if (el[k] !== on) { el[k] = on; el.classList.toggle(cls, on); } }
// The cooldown shade: a GPU transform in 5% steps instead of a height change
function setCool(b, frac) {
    const c = b._cool || (b._cool = b.querySelector('.cool'));
    setStyle(c, 'transform', 'scaleY(' + (Math.round(clamp(frac, 0, 1) * 20) / 20) + ')');
}

function updateToolbar() {
    TOOLS.forEach(t => {
        const b = $('tool_' + t.id);
        setClass(b, 'on', tool === t.id);
        setClass(b, 'off', protest || toolLocked(t));
        if (t.unlockAt) setText(b._name || (b._name = b.querySelector('.name')), toolLocked(t) ? '🔒 ' + found.size + '/' + t.unlockAt : t.name);
        setCool(b, (cooldown[t.id] || 0) / coolFor(t));
    });
    setClass($('tool_sun'), 'pulse', protest);
    setCool($('tool_sun'), sunCool / 2);
}

function openPanel(kind) {
    audioStart();
    $('panel').classList.remove('hidden');
    const body = $('panelBody');
    body.innerHTML = '';
    if (kind === 'almanac') {
        $('panelTitle').textContent = 'PRANK ALMANAC  ' + found.size + ' / ' + ALMANAC.length;
        ALMANAC.forEach(([id, name, desc], i) => {
            const got = found.has(id);
            const d = document.createElement('div');
            d.className = 'entry' + (got ? '' : ' locked');
            d.innerHTML = '<span class="n">' + (i + 1) + '</span><span class="t">' + (got ? name : '? ? ?') + '</span><span class="d">' + (got ? desc : 'HINT: ' + desc.split(' ').slice(0, 4).join(' ') + '...') + '</span>';
            body.appendChild(d);
        });
        // Holiday pranks: only while that holiday's decorations are up
        const h = document.createElement('div');
        h.className = 'note';
        h.textContent = 'HOLIDAY PRANKS' + (hol ? ' (DECORATIONS ARE UP FOR ' + HOLIDAY_LOOK[hol.key].name + ')' : ' (NO HOLIDAY RIGHT NOW)');
        body.appendChild(h);
        HOLIDAY_PRANKS.forEach(([id, name, desc]) => {
            const got = found.has(id);
            const d = document.createElement('div');
            d.className = 'entry holiday' + (got ? '' : ' locked');
            d.innerHTML = '<span class="n">★</span><span class="t">' + (got ? name : '? ? ?') + '</span><span class="d">' + desc + '</span>';
            body.appendChild(d);
        });
    } else if (kind === 'daily') {
        $('panelTitle').textContent = 'DAILY FORECAST CARD';
        dailyGoals().forEach(g => {
            const n = Math.min(g.n, daily.prog[g.id] || 0), done = daily.done.includes(g.id);
            const d = document.createElement('div');
            d.className = 'goal' + (done ? ' done' : '');
            d.innerHTML = '<div>' + (done ? '✔ ' : '') + g.text + '  (' + n + ' / ' + g.n + ')</div><div class="bar"><div style="width:' + (n / g.n * 100) + '%"></div></div>';
            body.appendChild(d);
        });
        const s = document.createElement('div');
        s.className = 'note';
        s.innerHTML = 'STREAK: ' + streak.count + ' DAY' + (streak.count === 1 ? '' : 'S') + '<br>EACH GOAL: +150.  ALL THREE: +250, PLUS 100 FOR EVERY DAY OF YOUR STREAK (UP TO 10).<br>NEW GOALS EVERY DAY AT MIDNIGHT. MISS A DAY AND THE STREAK STARTS OVER.';
        body.appendChild(s);
    } else if (kind === 'shop') {
        $('panelTitle').textContent = 'UPGRADES SHOP  ·  BANK ' + bank;
        UPGRADES.forEach(u => {
            const level = upg[u.id] || 0, max = level >= u.cost.length;
            const d = document.createElement('div');
            d.className = 'shopItem';
            d.innerHTML = '<button' + (max || bank < u.cost[level] ? ' disabled' : '') + '>' + (max ? 'MAXED' : 'BUY ' + u.cost[level]) + '</button>' +
                '<div>' + u.name + '  <span class="lvl">' + '■'.repeat(level) + '□'.repeat(u.cost.length - level) + '</span></div><div class="desc">' + u.desc + '</div>';
            d.querySelector('button').addEventListener('click', () => { buy(u.id); openPanel('shop'); });
            body.appendChild(d);
        });
        const n = document.createElement('div');
        n.className = 'note';
        n.textContent = 'EVERY MISCHIEF POINT YOU EARN GOES IN THE BANK. SPENDING DOESN\'T LOWER YOUR SCORE.';
        body.appendChild(n);
    } else if (kind === 'town') {
        $('panelTitle').textContent = 'TOWN MOODS';
        people.filter(p => !p.dog && !p.tourney).forEach(p => {
            const g = Math.round(p.grump || 0);
            const d = document.createElement('div');
            d.className = 'mood';
            const face = g >= 80 ? 'FURIOUS' : g >= 50 ? 'GRUMPY' : g >= 20 ? 'MIFFED' : 'CHEERY';
            d.innerHTML = '<span class="who">' + p.name + '</span><div class="bar"><div style="width:' + g + '%;background:' + (g >= 80 ? '#ff3a2a' : g >= 50 ? '#ffa02a' : '#5be37d') + '"></div></div>' +
                '<span class="def">' + face + (p.defense ? ' · ' + p.defense.name : DEFENSES[p.id] ? ' · AT 80: ' + DEFENSES[p.id].name : '') + '</span>';
            body.appendChild(d);
        });
        const n = document.createElement('div');
        n.className = 'note';
        n.textContent = 'PRANK SOMEONE ENOUGH AND THEY GEAR UP WITH A DEFENSE THAT BLOCKS SOME OF YOUR TOOLS. LEAVE THEM ALONE TO CALM THEM DOWN.';
        body.appendChild(n);
    } else if (kind === 'news') {
        $('panelTitle').textContent = 'BAYSIDE NEWS SCRAPBOOK';
        if (!scrapbook.length) body.innerHTML = '<div class="note">NO HEADLINES YET. CHET REPORTS EVERY CHAIN REACTION.</div>';
        scrapbook.forEach(c => {
            const d = document.createElement('div');
            d.className = 'clip';
            d.innerHTML = '<div class="when">CH 7 · ' + c.d + '</div><div class="h">' + c.h + '</div>';
            body.appendChild(d);
        });
    } else if (kind === 'events') {
        $('panelTitle').textContent = 'TOWN EVENTS  ' + eventsSeen.length + ' / ' + EVENTS.length + ' SEEN';
        EVENTS.forEach(e => {
            const seen = eventsSeen.includes(e.id);
            const d = document.createElement('div');
            d.className = 'entry' + (seen ? '' : ' locked');
            d.innerHTML = '<span class="n">' + (ev && ev.def === e ? '▶' : seen ? '✔' : '·') + '</span><span class="t">' + e.name + '</span><span class="d">WHEN: ' + e.hint + (ev && ev.def === e ? '  ·  HAPPENING NOW!' : '') + '</span>';
            body.appendChild(d);
        });
        const n = document.createElement('div');
        n.className = 'note';
        n.textContent = 'EVERY FEW MINUTES SOMETHING HAPPENS IN BAYSIDE. EACH EVENT HAS ITS OWN PRANKS IN THE ALMANAC.';
        body.appendChild(n);
    } else if (kind === 'challenges') {
        $('panelTitle').textContent = 'MISCHIEF CHALLENGES';
        CHALLENGES.forEach(c => {
            const d = document.createElement('div');
            d.className = 'chal';
            const s = stars[c.id] || 0;
            d.innerHTML = '<button>' + (active && active.id === c.id ? 'ACTIVE' : 'START') + '</button><div>' + c.name + '  <span class="stars">' + '★'.repeat(s) + '☆'.repeat(3 - s) + '</span></div><div>' + c.goal + '</div>';
            d.querySelector('button').addEventListener('click', () => startChallenge(c.id));
            body.appendChild(d);
        });
        const n = document.createElement('div');
        n.style.marginTop = '12px'; n.style.color = '#7fe3ff';
        n.textContent = 'STARS: 3 = UNDER 1 MINUTE, 2 = UNDER 2.5 MINUTES, 1 = DONE.';
        body.appendChild(n);
    } else {
        $('panelTitle').textContent = 'SETTINGS';
        const row = (label, key) => {
            const d = document.createElement('div');
            d.className = 'setting';
            d.innerHTML = '<button>' + (settings[key] ? 'ON' : 'OFF') + '</button>' + label;
            d.querySelector('button').addEventListener('click', () => {
                settings[key] = !settings[key];
                store('ps_' + key, settings[key] ? 'on' : 'off');
                if (key === 'music') { if (settings.music) music.play().catch(() => {}); else music.pause(); }
                if (key === 'live') getLive();
                openPanel('settings');
            });
            body.appendChild(d);
        };
        row('LIVE WEATHER MODE (REAL WEATHER IN MILTON, FL)', 'live');
        row('MUSIC', 'music');
        row('SOUND EFFECTS', 'sfx');
        const r = document.createElement('div');
        r.className = 'setting';
        r.innerHTML = '<button>RESET</button>RESET ALMANAC, STARS, BANK, UPGRADES AND NEWS';
        let armed = false;
        r.querySelector('button').addEventListener('click', e => {
            if (!armed) { armed = true; e.target.textContent = 'SURE?'; return; }
            found = new Set(); stars = {}; store('ps_almanac', '[]'); store('ps_stars', '{}');
            bank = 0; upg = {}; scrapbook = []; store('ps_bank', '0'); store('ps_upg', '{}'); store('ps_news', '[]'); updateScore();
            e.target.textContent = 'DONE';
        });
        body.appendChild(r);
    }
}

function closePanel() { $('panel').classList.add('hidden'); }

// ---------- input ----------

function worldPoint(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W + camX, y: (e.clientY - r.top) / r.height * H + camY };
}

let gustStart = null;
cv.addEventListener('pointerdown', e => {
    if (!started) return;
    audioStart();
    const p = worldPoint(e);
    if (tool === 'gust' || tool === 'rainbow') { gustStart = p; return; }
    useTool(tool, p.x, p.y);
});
cv.addEventListener('pointerup', e => {
    if (!started || (tool !== 'gust' && tool !== 'rainbow') || !gustStart) return;
    const p = worldPoint(e);
    useTool(tool, gustStart.x, gustStart.y, p.x, p.y);
    gustStart = null;
});

document.querySelectorAll('.menuBtn').forEach(b => b.addEventListener('click', () => openPanel(b.dataset.panel)));
$('panelClose').addEventListener('click', closePanel);
$('panL').addEventListener('pointerdown', e => { e.stopPropagation(); camTarget = Math.max(0, camTarget - 480); });
$('panR').addEventListener('pointerdown', e => { e.stopPropagation(); camTarget = Math.min(WORLD_W - W, camTarget + 480); });
$('title').addEventListener('pointerdown', () => {
    $('title').classList.add('hidden');
    started = true;
    audioStart();
    chet.nextIn = 3;
});

window.onAppPause = () => { music.pause(); if (!AUTO) store('ps_bank', String(bank)); };
window.onAppResume = () => { if (started && settings.music) music.play().catch(() => {}); };

// ---------- music: a day theme (two tracks), a night theme and a storm/protest theme ----------

const TRACKS = { day: ['music.m4a', 'music_day.m4a'], night: ['music_night.m4a'], storm: ['music_storm.m4a'] };
let mood = 'day', moodWant = 'day', moodHeld = 0, dayTrack = 0;
music.loop = false;
music.addEventListener('ended', () => {
    // Day alternates between its two tracks; night and storm loop
    if (mood === 'day') { dayTrack = (dayTrack + 1) % TRACKS.day.length; music.src = TRACKS.day[dayTrack]; }
    music.currentTime = 0;
    if (settings.music && started && !AUTO) music.play().catch(() => {});
});
function musicMood(dt) {
    const want = protest || liveRaining() || twister ? 'storm' : !isDay() ? 'night' : 'day';
    if (want !== moodWant) { moodWant = want; moodHeld = 0; }
    moodHeld += dt;
    if (moodWant === mood || moodHeld < 3) return;   // wait a few seconds so it doesn't flip back and forth
    mood = moodWant;
    music.src = mood === 'day' ? TRACKS.day[dayTrack] : TRACKS[mood][0];
    if (settings.music && started && !AUTO) music.play().catch(() => {});
}

// ---------- screen saver mode (?auto=1): Bayside plays itself, silently, with live Milton weather ----------

let autoT = null, autoCamT = 0, autoSunT = 0;
function autopilot(dt) {
    autoT -= dt; autoCamT += dt; autoSunT -= dt;
    // Swap between downtown and the park now and then
    // Follow an event to its part of town; otherwise tour downtown, the park and the lane
    if (ev && ev.def.area >= 0 && autoCamT > 8) { if (camTarget !== ev.def.area * 480) { camTarget = ev.def.area * 480; autoCamT = 0; } }
    else if (autoCamT > 40) { autoCamT = 0; camTarget = (camTarget + 480) % (WORLD_W); }
    if (protest) { if (autoSunT <= 0) { autoSunT = 3; sunshine(); } return; }
    if (autoT > 0) return;
    autoT = rnd(4, 8);
    // Tools that fit the real weather outside get picked more often
    const bag = ['zap', 'zap', 'static', 'freeze', 'downpour', 'gust', 'pollen', 'heat', 'hail', 'fog', 'mosquito', 'rainbow'];
    if (!toolLocked(TOOLS.find(t => t.id === 'twister'))) bag.push('twister');
    if (live.ok) {
        if (liveRaining()) bag.push('downpour', 'downpour', 'zap', 'zap', 'rainbow');
        if (live.temp != null && live.temp > 75) bag.push('mosquito', 'mosquito');
        if (live.temp != null && live.temp < 55) bag.push('freeze', 'freeze', 'hail');
        if (live.temp != null && live.temp > 85) bag.push('heat', 'heat', 'pollen');
        if (live.wind >= 10) bag.push('gust', 'gust');
        if (live.code >= 45 && live.code <= 48) bag.push('fog', 'fog');
    }
    const id = pick(bag);
    if ((cooldown[id] || 0) > 0) return;
    const inView = people.filter(p => visible(p) && !p.dog && !p.swim && !p.spun && p.x > camX + 20 && p.x < camX + W - 20);
    if (!inView.length) return;
    const p = pick(inView), dir = Math.random() < 0.5 ? -1 : 1;
    if (id === 'gust') useTool('gust', p.x - dir * 40, bodyY(p), p.x + dir * 40, bodyY(p));
    else if (id === 'rainbow') useTool('rainbow', camX + rnd(40, 200), rnd(140, 190), camX + rnd(280, 440), rnd(140, 190));
    else if (id === 'fog' || id === 'twister') useTool(id, p.x, p.y - 20);
    else useTool(id, p.x, bodyY(p));
}

function startAuto() {
    settings.sfx = false; settings.music = false;
    $('title').classList.add('hidden');
    ['toolbar', 'topRight', 'challengeBar'].forEach(id => $(id).classList.add('hidden'));
    document.body.classList.add('auto');
    started = true; autoT = 3; chet.nextIn = 3;
    const clockLabel = () => {
        const d = new Date();
        $('areaName').textContent = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) +
            (live.ok ? '  ·  MILTON ' + Math.round(live.temp) + '°' : '');
    };
    clockLabel(); setInterval(clockLabel, 10000);
}

// ---------- start ----------

function fit() {
    const w = document.documentElement.clientWidth || window.innerWidth;
    const h = document.documentElement.clientHeight || window.innerHeight;
    if (!w || !h) return;
    const s = Math.min(w / 1920, h / 1080);
    const st = $('stage');
    st.style.transform = `scale(${s})`;
    st.style.left = ((w - 1920 * s) / 2) + 'px';
    st.style.top = ((h - 1080 * s) / 2) + 'px';
}

let last = performance.now();
function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (started) update(dt);
    drawWorld();
    drawChet();
    requestAnimationFrame(frame);
}

fit();
window.addEventListener('resize', fit);
setTimeout(fit, 300);
makePeople();
buildToolbar();
updateToolbar();
updateScore();
updateDailyBadge();
if (AUTO) startAuto();
if (TEST.get('event')) setTimeout(() => startEvent(TEST.get('event')), 1500);   // preview only: ?event=crabs
getLive();
setInterval(getLive, 10 * 60 * 1000);
requestAnimationFrame(frame);
