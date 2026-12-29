import type { Front, Leg, Move, Prop, Side, V } from './rig'

/* ---------- pogoste drže ---------- */
const F0 = 0, ST: V = [120, 172]
const stand = (a: Side['a'], x: Partial<Side> = {}): Side => ({ h: [120, 95], t: 0, a, l: ST, f: F0, ...x })
const front = (el: V, ha: V, x: Partial<Front> = {}): Front => ({ c: [130, 95], el, ha, kn: [3, 39], an: [1, 37], ...x })
const seatF = (el: V, ha: V, x: Partial<Front> = {}): Front => ({ c: [130, 128], el, ha, kn: [9, 9], an: [1, 35], ...x })
/** leže na klopi, glava levo */
const lie = (a: Side['a'], x: Partial<Side> = {}): Side => ({ h: [150, 126], t: -90, a, l: [184, 172], f: F0, ...x })
const BENCH: Prop = ['bench', 64, 172, 136]
const inc = (a: Side['a'], x: Partial<Side> = {}): Side => ({ h: [142, 130], t: -58, a, l: [186, 172], f: F0, ...x })
const INC: Prop[] = [['pad', 113, 125, 66, 7, 32], ['pad', 152, 142, 34, 7], ['line', 118, 134, 112, 176, 5], ['line', 156, 145, 156, 176, 5]]
const sit = (a: Side['a'], x: Partial<Side> = {}): Side => ({ h: [108, 128], t: -4, a, l: [146, 172], f: F0, ...x })
const SEAT: Prop[] = [['pad', 116, 142, 44, 8], ['pad', 92, 104, 7, 58, -4], ['line', 116, 146, 116, 177, 6]]
const STOOL: Prop[] = [['pad', 112, 142, 40, 8], ['line', 112, 146, 112, 177, 6]]
const PULL: Prop[] = [['line', 128, -20, 206, -20, 5], ['line', 204, -20, 204, 177, 5]]
const hinge = (a: Side['a'], x: Partial<Side> = {}): Side => ({ h: [98, 102], t: 68, n: -28, a, l: ST, f: F0, ...x })
const hang: Prop[] = [['dot', 121, 1, 4], ['line', 60, -4, 182, -4, 3], ['line', 60, -4, 60, 177, 4]]
const OBAR: Prop[] = [['dot', 101, 88, 4], ['line', 40, 84, 40, 177, 4], ['line', 40, 84, 104, 84, 3]]
const curl = (q: Prop[], b = 132): Move => ({ p: [stand({ a: 0, e: 8 }), stand({ a: 9, e: b })], q })
const push = (h: V): Side => ({ s: h, t: 67, n: -20, a: [168, 169], l: [48, 167], f: 58 })
const squat = (a: Side['a'], q: Prop[], h: V = [97, 133], t = 38): Move => ({ p: [stand(a), { h, t, n: -22, a, l: ST, f: F0 }], q, ms: 3000 })
const BACKARM: Side['a'] = { r: -28, e: 148 }, RACK: Side['a'] = { r: 82, e: 146 }, HOLD: Side['a'] = { r: 26, e: 118 }

export const MOVES: Record<string, Move> = {
  /* prsi */
  'Barbell_Bench_Press_-_Medium_Grip': { p: [lie([106, 72]), lie([113, 109])], q: [BENCH, ['bb']] },
  Dumbbell_Bench_Press: { p: [lie([106, 74]), lie([112, 112])], q: [BENCH, ['db', 45]] },
  'Barbell_Incline_Bench_Press_-_Medium_Grip': { p: [inc([106, 54]), inc([116, 92])], q: [...INC, ['bb']] },
  Incline_Dumbbell_Press: { p: [inc([106, 56]), inc([116, 95])], q: [...INC, ['db', 45]] },
  Decline_Barbell_Bench_Press: { p: [lie([98, 80], { h: [140, 116], t: -106, l: [180, 142], f: 80 }), lie([108, 112], { h: [140, 116], t: -106, l: [180, 142], f: 80 })], q: [['pad', 118, 132, 80, 7, -16], ['line', 94, 142, 94, 177, 5], ['line', 150, 126, 150, 177, 5], ['pad', 176, 150, 9, 9], ['bb']] },
  Smith_Machine_Bench_Press: { p: [lie([110, 73]), lie([110, 109])], q: [['line', 110, -18, 110, 177, 3], BENCH, ['bb']] },
  Smith_Machine_Incline_Bench_Press: { p: [inc([112, 56]), inc([112, 90])], q: [['line', 112, -18, 112, 177, 3], ...INC, ['bb']] },
  Machine_Bench_Press: { p: [sit([122, 90]), sit([152, 86])], q: [...SEAT, ['lev', 150, 8]] },
  Leverage_Incline_Chest_Press: { p: [sit([121, 82], { t: -16 }), sit([139, 52], { t: -16 })], q: [['pad', 116, 142, 44, 8], ['pad', 87, 107, 7, 58, -16], ['line', 116, 146, 116, 177, 6], ['lev', 178, 128]] },
  Dumbbell_Flyes: { p: [front([24, 4], [23, -4], { c: [130, 100], kn: [12, 28], an: [2, 28] }), front([13, 3], [-23, -5], { c: [130, 100], kn: [12, 28], an: [2, 28] })], q: [['pad', 130, 72, 30, 120], ['fdb']] },
  Butterfly: { p: [seatF([24, 2], [10, -23]), seatF([10, 5], [-15, -20])], q: [['pad', 130, 92, 34, 76], ['pad', 130, 142, 46, 8]] },
  Cable_Crossover: { p: [front([24, -2], [21, -7], { kn: [6, 38], an: [2, 37] }), front([10, 22], [-18, 15], { kn: [6, 38], an: [2, 37] })], q: [['line', 244, -20, 244, 177, 4], ['line', 16, -20, 16, 177, 4], ['fcable', 242, 0]] },
  Low_Cable_Crossover: { p: [front([18, 20], [16, 17], { kn: [6, 38], an: [2, 37] }), front([10, 6], [-17, -17], { kn: [6, 38], an: [2, 37] })], q: [['line', 244, -20, 244, 177, 4], ['line', 16, -20, 16, 177, 4], ['fcable', 242, 168]] },
  Pushups: { p: [push([165, 118]), { ...push([168, 151]), t: 81 }] },
  'Dips_-_Chest_Version': { p: [{ s: [121, 46], t: 14, a: [122, 92], l: { a: 6, k: 72 } }, { s: [131, 78], t: 34, n: -10, a: [122, 92], l: { a: 14, k: 104 } }], q: [['line', 92, 101, 156, 101, 5], ['line', 96, 101, 96, 177, 4], ['line', 152, 101, 152, 177, 4]] },
  'Dips_-_Triceps_Version': { p: [{ s: [121, 46], t: 0, a: [122, 92], l: { a: 2, k: 60 } }, { s: [123, 76], t: 7, a: [122, 92], l: { a: 8, k: 94 } }], q: [['line', 92, 101, 156, 101, 5], ['line', 96, 101, 96, 177, 4], ['line', 152, 101, 152, 177, 4]] },
  Dip_Machine: { p: [{ s: [121, 34], t: 5, a: [122, 80], l: { a: 6, k: 94 } }, { s: [127, 64], t: 20, a: [122, 80], l: { a: 14, k: 104 } }], q: [['line', 92, 89, 156, 89, 5], ['line', 156, 89, 156, 177, 4], ['lev', 196, 150, 'shin'], ['line', 196, 60, 196, 177, 5]] },
  'Straight-Arm_Dumbbell_Pullover': { p: [lie({ a: 182, e: 12 }), lie({ a: 254, e: 22 })], q: [BENCH, ['db', 90]] },
  /* hrbet */
  Barbell_Deadlift: { p: [{ h: [96, 128], t: 58, n: -30, a: [130, 153], l: ST, f: F0 }, stand([124, 94])], q: [['bb']], ms: 3000 },
  Sumo_Deadlift: { p: [front([-3, 27], [-3, 24], { c: [130, 130], tl: 34, kn: [28, 6], an: [5, 34], hd: [0, -15] }), front([-3, 27], [-3, 24], { c: [130, 100], kn: [17, 34], an: [11, 34] })], q: [['fbb', 19]], ms: 3000 },
  Romanian_Deadlift: { p: [stand([124, 94]), hinge([131, 132])], q: [['bb', undefined, 17]], ms: 3000 },
  'Stiff-Legged_Dumbbell_Deadlift': { p: [stand([125, 94]), hinge([131, 132])], q: [['db', 90]], ms: 3000 },
  Trap_Bar_Deadlift: { p: [{ h: [98, 128], t: 46, n: -24, a: [122, 147], l: ST, f: F0 }, stand([121, 94])], q: [['bb']], ms: 3000 },
  Rack_Pulls: { p: [{ h: [103, 104], t: 47, n: -20, a: [130, 116], l: ST, f: F0 }, stand([124, 94])], q: [['line', 116, 128, 152, 128, 5], ['line', 150, -10, 150, 177, 5], ['bb', undefined, 17]] },
  Bent_Over_Barbell_Row: { p: [hinge([137, 124], { h: [101, 104], t: 56 }), hinge([123, 98], { h: [101, 104], t: 56 })], q: [['bb', undefined, 16]] },
  'Reverse_Grip_Bent-Over_Rows': { p: [hinge([134, 122], { h: [102, 103], t: 48 }), hinge([118, 101], { h: [102, 103], t: 48 })], q: [['bb', undefined, 16]] },
  'One-Arm_Dumbbell_Row': { p: [{ h: [95, 97], t: 78, n: -18, a: [142, 134], a2: [153, 134], l: [88, 172], l2: [58, 135], f: F0, f2: 60 }, { h: [95, 97], t: 78, n: -18, a: [116, 100], a2: [153, 134], l: [88, 172], l2: [58, 135], f: F0, f2: 60 }], q: [['bench', 44, 172, 143], ['db', 90]], one: 1 },
  Dumbbell_Incline_Row: { p: [{ h: [92, 118], t: 52, n: -14, a: [136, 134], l: [66, 170], f: 40 }, { h: [92, 118], t: 52, n: -14, a: [113, 106], l: [66, 170], f: 40 }], q: [['pad', 121, 111, 66, 7, -38], ['line', 120, 116, 128, 177, 5], ['db', 90]] },
  'T-Bar_Row_with_Handle': { p: [hinge([137, 122], { h: [100, 105], t: 50 }), hinge([122, 99], { h: [100, 105], t: 50 })], q: [['lev', 30, 172], ['bb', undefined, 15]] },
  Seated_Cable_Rows: { p: [{ h: [92, 137], t: 16, a: [152, 106], l: [160, 144], f: -72 }, { h: [92, 137], t: -5, a: [104, 118], l: [160, 144], f: -72 }], q: [['pad', 96, 151, 64, 8], ['line', 80, 155, 80, 177, 5], ['pad', 176, 142, 6, 34, 10], ['line', 226, 30, 226, 177, 5], ['cable', 224, 112]] },
  Leverage_Iso_Row: { p: [sit([148, 96], { t: 3 }), sit([112, 104], { t: -3 })], q: [...STOOL, ['pad', 128, 98, 8, 36], ['line', 130, 112, 130, 177, 5], ['lev', 176, 172]] },
  Inverted_Row: { p: [{ s: [98, 139], t: -76, n: 12, a: [100, 93], l: [214, 168], f: -60 }, { s: [104, 108], t: -61, n: 8, a: [100, 93], l: [214, 168], f: -60 }], q: OBAR },
  Pullups: { p: [{ s: [120, 53], t: 2, a: [121, 6], l: { a: 6, k: 50 } }, { s: [111, 24], t: -10, a: [121, 6], l: { a: 14, k: 66 } }], q: hang },
  'Chin-Up': { p: [{ s: [120, 53], t: 2, a: [121, 6], l: { a: 6, k: 50 } }, { s: [109, 25], t: -7, a: [121, 6], l: { a: 22, k: 74 } }], q: hang },
  'Band_Assisted_Pull-Up': { p: [{ s: [120, 53], t: 2, a: [121, 6], l: { a: 10, k: 94 } }, { s: [111, 24], t: -8, a: [121, 6], l: { a: 14, k: 98 } }], q: [...hang, ['lev', 200, 160, 'shin'], ['line', 200, 40, 200, 177, 5]] },
  'Wide-Grip_Lat_Pulldown': { p: [sit([117, 33], { t: -4 }), sit([122, 72], { t: -16 })], q: [...STOOL, ['pad', 136, 114, 22, 9], ...PULL, ['cable', 124, -14]] },
  'Close-Grip_Front_Lat_Pulldown': { p: [sit([117, 34], { t: 0 }), sit([120, 84], { t: -14 })], q: [...STOOL, ['pad', 136, 114, 22, 9], ...PULL, ['cable', 126, -14]] },
  Underhand_Cable_Pulldowns: { p: [sit([117, 34], { t: 0 }), sit([119, 82], { t: -10 })], q: [...STOOL, ['pad', 136, 114, 22, 9], ...PULL, ['cable', 126, -14]] },
  One_Arm_Lat_Pulldown: { p: [sit([121, 34], { t: 5, a2: [134, 122] }), sit([113, 88], { t: -4, a2: [134, 122] })], q: [...STOOL, ['pad', 136, 114, 22, 9], ...PULL, ['cable', 132, -14]] },
  'Straight-Arm_Pulldown': { p: [stand({ a: 118, e: 8 }, { h: [110, 97], t: 22 }), stand({ a: 6, e: 8 }, { h: [112, 96], t: 12 })], q: [['line', 214, -20, 214, 177, 5], ['cable', 212, -8]] },
  Hyperextensions_Back_Extensions: { p: [{ h: [118, 104], t: 132, a: { r: 44, e: 122 }, l: [64, 154], f: 42 }, { h: [118, 104], t: 48, a: { r: 44, e: 122 }, l: [64, 154], f: 42 }], q: [['pad', 122, 118, 36, 9, -44], ['line', 122, 122, 122, 177, 5], ['line', 62, 172, 128, 124, 4], ['pad', 58, 146, 10, 10]] },
  Good_Morning: { p: [stand(BACKARM), hinge(BACKARM)], q: [['bb', 'back', 17]] },
  Barbell_Shrug: { p: [front([2, 26], [0, 24], { sh: 2 }), front([3, 26], [-1, 24], { sh: -7, hd: [0, -13] })], q: [['fbb']], ms: 2000 },
  Dumbbell_Shrug: { p: [front([5, 26], [2, 24], { sh: 2 }), front([5, 26], [2, 24], { sh: -7, hd: [0, -13] })], q: [['fdb']], ms: 2000 },
  Face_Pull: { p: [front([7, 5], [-11, -5]), front([24, -3], [-5, -22])], q: [['fcable', 137, 26]] },
  /* noge */
  Barbell_Squat: squat(BACKARM, [['bb', 'back']]),
  Front_Barbell_Squat: squat(RACK, [['bb', 'front']], [100, 135], 22),
  Goblet_Squat: squat(HOLD, [['db', 0]], [98, 135], 25),
  Bodyweight_Squat: { p: [stand({ a: 8, e: 8 }), { h: [96, 134], t: 34, n: -20, a: { a: 88, e: 4 }, l: ST, f: F0 }], ms: 2800 },
  Smith_Machine_Squat: { p: [stand(BACKARM, { l: [131, 172] }), { h: [102, 134], t: 21, a: BACKARM, l: [131, 172], f: F0 }], q: [['line', 111, -18, 111, 177, 3], ['bb', 'back']], ms: 3000 },
  Hack_Squat: { p: [{ h: [112, 106], t: -26, a: { r: 40, e: 130 }, l: [158, 164], f: 20 }, { h: [126, 135], t: -26, a: { r: 40, e: 130 }, l: [158, 164], f: 20 }], q: [['line', 58, 10, 142, 177, 5], ['line', 140, 164, 184, 180, 7], ['roll', 'back', 7]] },
  Leg_Press: { p: [{ h: [88, 138], t: -44, a: { r: 10, e: 20 }, l: [142, 86] }, { h: [88, 138], t: -44, a: { r: 10, e: 20 }, l: [116, 108] }], q: [['pad', 66, 126, 62, 8, 46], ['pad', 96, 152, 34, 8], ['line', 72, 134, 66, 177, 5], ['line', 100, 154, 206, 48, 3], ['plate']], ms: 2800 },
  Barbell_Lunge: { p: [stand(BACKARM, { l2: [116, 172] }), { h: [118, 126], t: 3, a: BACKARM, l: [150, 172], l2: [76, 165], f: F0, f2: 52 }], q: [['bb', 'back']], ms: 2800 },
  Dumbbell_Lunges: { p: [stand([121, 96], { l2: [116, 172] }), { h: [118, 126], t: 3, a: [122, 126], l: [150, 172], l2: [76, 165], f: F0, f2: 52 }], q: [['db', 90]], ms: 2800 },
  Split_Squat_with_Dumbbells: { p: [{ h: [118, 98], t: 5, a: [122, 98], l: [136, 172], l2: [66, 130], f: F0, f2: 72 }, { h: [112, 124], t: 14, n: -8, a: [124, 126], l: [136, 172], l2: [66, 130], f: F0, f2: 72 }], q: [['bench', 30, 88, 138], ['db', 90]], ms: 2800 },
  Dumbbell_Step_Ups: { p: [{ h: [122, 100], t: 12, a: [128, 102], l: [152, 136], l2: [112, 172], f: F0, f2: 12 }, { h: [152, 59], t: 0, a: [153, 60], l: [152, 136], l2: [146, 136], f: F0, f2: F0 }], q: [['box', 128, 143, 62, 35], ['db', 90]], ms: 2800 },
  Leg_Extensions: { p: [sit([112, 130], { h: [104, 126], t: -8, l: { a: 88, k: 92 }, f: undefined }), sit([112, 130], { h: [104, 126], t: -8, l: { a: 88, k: 6 }, f: undefined })], q: [['pad', 122, 141, 60, 8], ['pad', 86, 102, 7, 58, -8], ['line', 116, 144, 116, 177, 6], ['lev', 144, 126, 'shin'], ['roll', 'shin', 5]] },
  Lying_Leg_Curls: { p: [{ h: [118, 124], t: 90, n: -14, a: [172, 142], l: { a: -90, k: 4 } }, { h: [118, 124], t: 90, n: -14, a: [172, 142], l: { a: -90, k: 118 } }], q: [['pad', 128, 138, 110, 8], ['line', 92, 142, 92, 177, 5], ['line', 168, 142, 168, 177, 5], ['lev', 78, 126, 'calf'], ['roll', 'calf', 5]] },
  Seated_Leg_Curl: { p: [sit([118, 128], { h: [104, 126], t: -10, l: { a: 88, k: 6 }, f: undefined }), sit([118, 128], { h: [104, 126], t: -10, l: { a: 88, k: 108 }, f: undefined })], q: [['pad', 122, 141, 60, 8], ['pad', 85, 102, 7, 58, -10], ['line', 116, 144, 116, 177, 6], ['pad', 132, 112, 18, 8], ['lev', 144, 126, 'calf'], ['roll', 'calf', 5]] },
  Barbell_Hip_Thrust: { p: [{ s: [84, 120], t: -44, a: [122, 142], l: [168, 172], f: F0 }, { s: [84, 119], t: -88, n: 24, a: [126, 108], l: [168, 172], f: F0 }], q: [['bench', 40, 90, 129], ['bb', 'hip']] },
  Barbell_Glute_Bridge: { p: [{ s: [74, 166], t: -91, a: [122, 148], l: [160, 172], f: F0 }, { s: [74, 165], t: -119, n: 28, a: [118, 134], l: [160, 172], f: F0 }], q: [['bb', 'hip', 16]] },
  Butt_Lift_Bridge: { p: [{ s: [74, 166], t: -91, a: { a: 88, e: 0 }, l: [160, 172], f: F0 }, { s: [74, 165], t: -119, n: 28, a: { a: 82, e: 0 }, l: [160, 172], f: F0 }] },
  'One-Legged_Cable_Kickback': { p: [{ h: [112, 96], t: 24, a: [170, 82], l: { a: 14, k: 14 }, l2: [118, 172], f2: F0 }, { h: [112, 96], t: 32, n: -8, a: [170, 82], l: { a: -46, k: 12 }, l2: [118, 172], f2: F0 }], q: [['line', 198, -10, 198, 177, 5], ['line', 172, 86, 198, 86, 4], ['cable', 196, 168, 'ankle']] },
  Pull_Through: { p: [hinge([116, 126]), stand([124, 94])], q: [['line', 28, 60, 28, 177, 5], ['cable', 30, 152]] },
  Thigh_Abductor: { p: [seatF([8, 24], [-2, 22], { kn: [2, 10] }), seatF([8, 24], [-2, 22], { kn: [25, 6], an: [3, 34] })], q: [['pad', 130, 92, 38, 72], ['pad', 130, 142, 50, 8]] },
  Thigh_Adductor: { p: [seatF([8, 24], [-2, 22], { kn: [25, 6], an: [3, 34] }), seatF([8, 24], [-2, 22], { kn: [2, 10] })], q: [['pad', 130, 92, 38, 72], ['pad', 130, 142, 50, 8]] },
  Standing_Calf_Raises: { p: [stand(RACK, { h: [120, 89], l: [120, 166], f: -14 }), stand(RACK, { h: [120, 74], l: [118, 151], f: 40 })], q: [['box', 124, 170, 30, 8], ['line', 168, -18, 168, 177, 5], ['lev', 168, 24, 'front']], ms: 2000 },
  Seated_Calf_Raise: { p: [sit([136, 118], { t: 4, l: [144, 166], f: -12 }), sit([136, 112], { t: 4, l: [142, 153], f: 38 })], q: [...STOOL, ['box', 148, 170, 28, 8], ['lev', 190, 118]], ms: 2000 },
  Calf_Press_On_The_Leg_Press_Machine: { p: [{ h: [88, 138], t: -44, a: { r: 10, e: 20 }, l: [138, 86], f: -152 }, { h: [88, 138], t: -44, a: { r: 10, e: 20 }, l: [140, 84], f: -98 }], q: [['pad', 66, 126, 62, 8, 46], ['pad', 96, 152, 34, 8], ['line', 72, 134, 66, 177, 5], ['line', 100, 154, 206, 48, 3], ['plate']], ms: 2000 },
  /* ramena */
  Standing_Military_Press: { p: [stand([132, 42]), stand([122, -3], { n: 6 })], q: [['bb', undefined, 17]] },
  Seated_Barbell_Military_Press: { p: [sit([124, 74], { t: -2 }), sit([110, 29], { t: -2 })], q: [...SEAT, ['bb']] },
  Dumbbell_Shoulder_Press: { p: [seatF([22, 13], [-1, -24]), seatF([12, -25], [-8, -23])], q: [['pad', 130, 92, 38, 72], ['pad', 130, 142, 46, 8], ['fdb']] },
  Arnold_Dumbbell_Press: { p: [seatF([5, 22], [-6, -23]), seatF([22, 4], [0, -24]), seatF([12, -25], [-8, -23])], q: [['pad', 130, 92, 38, 72], ['pad', 130, 142, 46, 8], ['fdb']] },
  Machine_Shoulder_Military_Press: { p: [sit([122, 72]), sit([112, 36])], q: [...SEAT, ['lev', 58, 60], ['line', 58, 60, 58, 177, 5]] },
  Side_Lateral_Raise: { p: [front([4, 26], [2, 24]), front([26, -3], [24, 1])], q: [['fdb']] },
  Cable_Seated_Lateral_Raise: { p: [front([4, 26], [-6, 23], { el2: [10, 24], ha2: [-14, 16] }), front([26, -3], [24, 1], { el2: [10, 24], ha2: [-14, 16] })], q: [['line', 16, -20, 16, 177, 4], ['fcable', 18, 168, 1]] },
  Front_Dumbbell_Raise: { p: [stand({ a: 5, e: 6 }, { a2: { a: 5, e: 6 } }), stand({ a: 92, e: 4 }, { a2: { a: 5, e: 6 } })], q: [['db', 0]] },
  'Seated_Bent-Over_Rear_Delt_Raise': { p: [front([2, 25], [-4, 23], { c: [130, 104], tl: 28, kn: [5, 32], an: [1, 35], hd: [0, 2] }), front([26, 2], [23, 2], { c: [130, 104], tl: 28, kn: [5, 32], an: [1, 35], hd: [0, 2] })], q: [['fdb']] },
  Reverse_Machine_Flyes: { v: 'b', p: [seatF([12, 3], [-12, -3]), seatF([26, 0], [24, 2])], q: [['pad', 130, 142, 46, 8]] },
  Upright_Barbell_Row: { p: [front([3, 26], [-4, 24]), front([25, -7], [-18, 13])], q: [['fbb', 14]] },
  /* roke */
  Barbell_Curl: curl([['bb', undefined, 15]]), 'EZ-Bar_Curl': curl([['bb', undefined, 12]]), Dumbbell_Bicep_Curl: curl([['db']]), Hammer_Curls: curl([['db', 0]], 124),
  Standing_Biceps_Cable_Curl: curl([['line', 204, 40, 204, 177, 5], ['cable', 202, 168]]), 'Cable_Hammer_Curls_-_Rope_Attachment': curl([['line', 204, 40, 204, 177, 5], ['cable', 202, 168]], 124),
  Reverse_Barbell_Curl: curl([['bb', undefined, 12]], 120),
  Incline_Dumbbell_Curl: { p: [inc({ a: 2, e: 6 }, { t: -40, h: [138, 130] }), inc({ a: 4, e: 128 }, { t: -40, h: [138, 130] })], q: [['pad', 113, 114, 66, 7, 50], ['pad', 146, 142, 36, 7], ['line', 114, 120, 108, 176, 5], ['line', 150, 145, 150, 176, 5], ['db']] },
  Preacher_Curl: { p: [sit({ a: 52, e: 8 }, { t: 12, h: [100, 128] }), sit({ a: 52, e: 112 }, { t: 12, h: [100, 128] })], q: [...STOOL, ['pad', 130, 110, 38, 8, 40], ['line', 132, 114, 138, 177, 5], ['bb', undefined, 12]] },
  Machine_Preacher_Curls: { p: [sit({ a: 56, e: 8 }, { t: 12, h: [100, 128] }), sit({ a: 56, e: 112 }, { t: 12, h: [100, 128] })], q: [...STOOL, ['pad', 130, 109, 38, 8, 36], ['line', 132, 114, 138, 177, 5], ['lev', 134, 100]] },
  Concentration_Curls: { p: [sit({ a: 14, e: 6 }, { t: 42, n: -8, a2: [140, 122] }), sit({ a: 18, e: 122 }, { t: 42, n: -8, a2: [140, 122] })], q: [...STOOL, ['db']], one: 1 },
  Triceps_Pushdown: { p: [stand({ a: 6, e: 104 }, { t: 8, h: [116, 96] }), stand({ a: 4, e: 6 }, { t: 8, h: [116, 96] })], q: [['line', 186, -20, 186, 177, 5], ['line', 150, -20, 186, 0, 4], ['cable', 152, -14]] },
  'Triceps_Pushdown_-_Rope_Attachment': { p: [stand({ a: 6, e: 108 }, { t: 10, h: [115, 96] }), stand({ a: 0, e: 2 }, { t: 10, h: [115, 96] })], q: [['line', 186, -20, 186, 177, 5], ['line', 150, -20, 186, 0, 4], ['cable', 152, -14]] },
  Triceps_Overhead_Extension_with_Rope: { p: [stand({ a: 152, e: 116 }, { t: 26, h: [110, 97], l: [132, 172], l2: [92, 170], f2: 20 }), stand({ a: 138, e: 6 }, { t: 26, h: [110, 97], l: [132, 172], l2: [92, 170], f2: 20 })], q: [['line', 30, -20, 30, 177, 5], ['cable', 32, 30]] },
  Standing_Dumbbell_Triceps_Extension: { p: [stand({ a: 176, e: 122 }), stand({ a: 176, e: 8 })], q: [['db', 0]] },
  'EZ-Bar_Skullcrusher': { p: [lie({ a: 192, e: 4 }), lie({ a: 196, e: 98 })], q: [BENCH, ['bb', undefined, 12]] },
  'Close-Grip_Barbell_Bench_Press': { p: [lie([106, 72]), lie([118, 110])], q: [BENCH, ['bb']] },
  Tricep_Dumbbell_Kickback: { p: [hinge({ a: -64, e: 78 }, { h: [101, 102], t: 60 }), hinge({ a: -66, e: 4 }, { h: [101, 102], t: 60 })], q: [['db']] },
  Bench_Dips: { p: [{ s: [94, 88], t: -4, a: [88, 131], l: [168, 170], f: -40 }, { s: [99, 114], t: -2, a: [88, 131], l: [168, 170], f: -40 }], q: [['bench', 40, 94, 140]] },
  'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench': { p: [sit([146, 122], { t: 30, h: [96, 128], w: -38 }), sit([146, 122], { t: 30, h: [96, 128], w: 48 })], q: [['pad', 100, 142, 40, 8], ['line', 100, 146, 100, 177, 6], ['bb', undefined, 12]], ms: 1800 },
  /* trup */
  Plank: { p: [{ s: [170, 140], t: 76, n: -14, a: { a: 2, e: 88 }, l: [50, 167], f: 62 }, { s: [170, 138.5], t: 77, n: -14, a: { a: 1, e: 89 }, l: [50, 167], f: 62 }], hold: 1, ms: 3600 },
  Side_Bridge: { p: [front([4, 25], [-6, 20], { c: [130, 140], el2: [25, 5], ha2: [6, 22], kn: [-3, 39], an: [-2, 37], }), front([4, 25], [-6, 20], { c: [130, 138.5], el2: [25, 5], ha2: [6, 22], kn: [-3, 39], an: [-2, 37] })], rot: -72, hold: 1, ms: 3600 },
  Hanging_Leg_Raise: { p: [{ s: [120, 53], t: 0, a: [121, 6], l: { a: 6, k: 30 } }, { s: [120, 53], t: -8, a: [121, 6], l: { a: 96, k: 6 } }], q: hang },
  Knee_Hip_Raise_On_Parallel_Bars: { p: [{ h: [112, 98], t: 0, a: { a: 2, e: 88 }, l: { a: 2, k: 6 } }, { h: [112, 96], t: -4, a: { a: 2, e: 88 }, l: { a: 106, k: 96 } }], q: [['pad', 97, 70, 8, 56], ['line', 88, 30, 88, 177, 5], ['pad', 130, 85, 34, 6], ['line', 88, 88, 146, 88, 4]] },
  Cable_Crunch: { p: [{ h: [112, 130], t: 14, a: { r: 128, e: 118 }, l: { a: 0, k: 90 } }, { h: [108, 130], t: 82, n: 22, a: { r: 128, e: 118 }, l: { a: 6, k: 96 } }], q: [['line', 196, -20, 196, 177, 5], ['line', 158, -20, 196, 0, 4], ['cable', 160, -14]] },
  Crunches: { p: [{ h: [126, 166], t: -90, a: { r: 150, e: 142 }, l: [176, 172], f: F0 }, { h: [126, 166], t: -64, n: 16, a: { r: 150, e: 142 }, l: [176, 172], f: F0 }], ms: 2200 },
  'Sit-Up': { p: [{ h: [126, 166], t: -90, a: { r: 34, e: 140 }, l: [176, 172], f: F0 }, { h: [126, 166], t: -8, n: 10, a: { r: 34, e: 140 }, l: [176, 172], f: F0 }] },
  Reverse_Crunch: { p: [{ s: [74, 166], t: -90, a: { a: 88, e: 0 }, l: { a: 176, k: 88 } }, { s: [74, 166], t: -112, n: 22, a: { a: 88, e: 0 }, l: { a: 222, k: 110 } }] },
  Russian_Twist: { p: [seatF([8, 16], [6, 12], { c: [130, 150], tl: 42, kn: [10, -14], an: [2, 30], el2: [2, 19], ha2: [-24, 8] }), seatF([2, 19], [-24, 8], { c: [130, 150], tl: 42, kn: [10, -14], an: [2, 30], el2: [8, 16], ha2: [6, 12] })], ms: 2200 },
  Ab_Roller: { p: [{ h: [106, 130], t: 74, n: 4, a: [158, 163], l: { a: -14, k: 76 } }, { h: [126, 144], t: 88, n: -6, a: [216, 163], l: { a: -49, k: 41 } }], q: [['wheel']] },
  Dead_Bug: { p: [{ h: [126, 166], t: -90, a: { a: 180, e: 0 }, l: { a: 180, k: 90 } }, { h: [126, 166], t: -90, a: { a: 258, e: 0 }, a2: { a: 180, e: 0 }, l: { a: 180, k: 90 }, l2: { a: 98, k: 6 } }] },
  Air_Bike: { p: [{ h: [126, 166], t: -64, n: 14, a: { r: 140, e: 142 }, l: { a: 158, k: 96 }, l2: { a: 100, k: 8 } }, { h: [126, 166], t: -64, n: 14, a: { r: 140, e: 142 }, l: { a: 100, k: 8 }, l2: { a: 158, k: 96 } }], ms: 2000 },
  Pallof_Press: { p: [stand([134, 68]), stand([168, 60])], q: [['line', 218, -10, 218, 177, 5], ['cable', 216, 64]] },
  Ab_Crunch_Machine: { p: [sit({ r: 118, e: 104 }, { t: -6 }), sit({ r: 118, e: 104 }, { t: 40, n: 14 })], q: [['pad', 116, 142, 44, 8], ['pad', 90, 104, 7, 58, -6], ['line', 116, 146, 116, 177, 6], ['lev', 116, 112]] },
  /* celo telo, kardio */
  'One-Arm_Kettlebell_Swings': { p: [hinge({ a: -40, e: 4 }, { t: 60, h: [98, 104] }), stand({ a: 84, e: 4 })], q: [['kb']], ms: 1700 },
  Power_Clean: { p: [{ h: [96, 128], t: 56, n: -28, a: [130, 153], l: ST, f: F0 }, stand([125, 90], { h: [122, 92], f: 14, l: [118, 168] }), stand([132, 58], { h: [108, 108], t: 10 }), stand([131, 44])], q: [['bb']], ms: 3400 },
  Burpees: { p: [stand([122, 96]), { h: [98, 138], t: 66, a: [146, 168], l: [116, 172], f: F0 }, { s: [165, 118], t: 67, a: [168, 169], l: [48, 167], f: 58 }, { h: [98, 138], t: 66, a: [146, 168], l: [116, 172], f: F0 }, { h: [120, 80], t: 0, a: { a: 174, e: 6 }, l: [118, 156], f: 50 }], cyc: 1, ms: 4200 },
  Mountain_Climbers: { p: [{ s: [165, 119], t: 72, a: [168, 169], l: [48, 167], l2: [112, 158], f: 58, f2: 30 }, { s: [165, 119], t: 72, a: [168, 169], l: [112, 158], l2: [48, 167], f: 30, f2: 58 }], cyc: 1, ms: 1100 },
  Rope_Jumping: { p: [front([10, 24], [15, 12]), front([10, 24], [15, 13], { c: [130, 84] })], q: [['rope']], cyc: 1, ms: 700 },
  Rowing_Stationary: { p: [{ h: [106, 146], t: 26, a: [172, 128], l: [152, 150], f: -46 }, { h: [78, 146], t: 8, a: [140, 122], l: [152, 150], f: -46 }, { h: [77, 146], t: -22, a: [82, 122], l: [152, 150], f: -46 }], q: [['line', 40, 160, 214, 160, 5], ['line', 208, 118, 208, 177, 6], ['line', 48, 160, 48, 177, 5], ['pad', 164, 150, 6, 26, -34], ['cable', 206, 126]], ms: 2600 },
}

/* ---------- ciklična gibanja ---------- */
const run = (big: boolean): Side[] => {
  const k = big ? 1 : 0.62, L: Leg[] = big ? [{ a: 40, k: 34 }, { a: 8, k: 22 }, { a: -28, k: 28 }, { a: 14, k: 104 }] : [{ a: 24, k: 4 }, { a: 4, k: 8 }, { a: -20, k: 14 }, { a: 10, k: 52 }]
  return [0, 1, 2, 3].map(i => ({ h: [120, (big ? 90 : 95) + (i % 2 ? 2 : -1)], t: big ? 9 : 2, a: { a: [-42, -4, 38, 4][i] * k, e: big ? 88 : 18 }, a2: { a: [38, 4, -42, -4][i] * k, e: big ? 88 : 18 }, l: L[i], l2: L[(i + 2) % 4] }))
}
const TREAD: Prop[] = [['pad', 126, 176, 150, 5], ['line', 196, 174, 208, 84, 5], ['line', 184, 88, 212, 80, 5]]
const treadmill = (p: Side[]): Side[] => p.map(x => ({ ...x, h: [x.h![0], x.h![1] - 5] }))
Object.assign(MOVES, {
  Running_Outdoor: { p: run(true), cyc: 1, ms: 900 }, Running_Treadmill: { p: treadmill(run(true)), q: TREAD, cyc: 1, ms: 900 }, Walking_Outdoor: { p: run(false), cyc: 1, ms: 1400 },
} satisfies Record<string, Move>)
const pedal = (c: V, r: number, ry: number, hip: V, t: number, a: V, turn: 1 | -1, lift = 0): Side[] => Array.from({ length: 8 }, (_, i) => {
  const at = (o: number): V => { const w = (turn * (i + o) * Math.PI) / 4; return [c[0] + r * Math.cos(w) - 3, c[1] + ry * Math.sin(w) - 6 - lift] }
  return { h: hip, t, a, l: at(0), l2: at(4), f: 8 }
})
MOVES.Bicycling_Stationary = { p: pedal([128, 146], 13, 13, [98, 88], 30, [152, 82], 1), q: [['line', 98, 104, 114, 170, 5], ['line', 86, 101, 110, 101, 7], ['line', 114, 146, 158, 150, 5], ['line', 158, 88, 166, 172, 5], ['line', 90, 176, 180, 176, 6], ['crank', 128, 146]], cyc: 1, ms: 1100 }
MOVES.Bicycling = { p: pedal([122, 142], 13, 13, [94, 84], 46, [158, 88], 1), q: [['ring', 74, 146, 31], ['ring', 188, 146, 31], ['dot', 74, 146, 3], ['dot', 188, 146, 3], ['line', 74, 146, 96, 100, 3], ['line', 96, 100, 122, 142, 3], ['line', 122, 142, 166, 100, 3], ['line', 96, 104, 164, 102, 3], ['line', 160, 90, 188, 146, 3], ['line', 84, 97, 104, 97, 6], ['crank', 122, 142]], cyc: 1, ms: 1100 }
MOVES.Elliptical_Trainer = { p: pedal([122, 162], 30, 9, [116, 90], 4, [150, 84], 1).map((x, i) => ({ ...x, a: [150 - 14 * Math.cos((i * Math.PI) / 4), 80] as V, a2: [150 + 14 * Math.cos((i * Math.PI) / 4), 80] as V })), q: [['line', 74, 172, 196, 172, 5], ['line', 172, 60, 180, 172, 5], ['line', 160, 62, 184, 58, 5]], cyc: 1, ms: 1500 }
MOVES.Stairmaster = { p: pedal([132, 160], 10, 18, [116, 82], 10, [160, 84], 1), q: [['box', 100, 172, 26, 6], ['box', 126, 160, 26, 18], ['box', 152, 146, 26, 32], ['line', 182, 60, 186, 177, 5], ['line', 156, 92, 184, 80, 4]], cyc: 1, ms: 1500 }
