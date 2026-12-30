/** W teža+ponovitve · B lastna teža (+dodatek) · A s pomočjo · R samo ponovitve · D trajanje · C razdalja+čas */
export type ExType = 'W' | 'B' | 'A' | 'R' | 'D' | 'C'
export type SetType = 'N' | 'W' | 'D' | 'F'

export interface Exercise {
  id: string; n: string; t: ExType; m: string; s: string[]; e: string
  a: string; c: string[]
  /** izbrana vaja: ima slovenska navodila in animacijo */
  x?: 1; custom?: 1
}
export interface WSet { id: string; t: SetType; w?: number; r?: number; d?: number; km?: number; rpe?: number; done?: boolean; /** kdaj je bila označena, samo med treningom */ at?: number }
export interface WItem { id: string; ex: string; sets: WSet[]; note?: string; rest?: number; ss?: number }
export interface Doc { name: string; note?: string; items: WItem[] }
export interface Workout extends Doc { id: string; day: string; start: number; end: number; tpl?: string }
export interface Template extends Doc { id: string; folder?: string; order: number; used?: number; /** zadnje ročno urejanje */ mod?: number }
export interface Folder { id: string; name: string; order: number }
export interface ActiveWorkout extends Doc { id: string; start: number; tpl?: string }

/** kcal, beljakovine, OH, maščobe, vlaknine, sladkorji, nasičene, sol */
export type Macros = number[]
export type Portion = [label: string, grams: number]
export interface Food {
  id: string; n: string; br?: string; a?: string; g?: string; m: Macros; s: Portion[]; u?: 'g' | 'ml'
  code?: string; src: 'base' | 'off' | 'me' | 'rec'
}
export interface SavedFood extends Food { fav?: 0 | 1; uses: number; last: number; amt?: number; pi?: number }
export type MealId = 'z' | 'k' | 'v' | 'p'
export interface Entry {
  id: string; day: string; meal: MealId; at: number
  food?: string; n: string; br?: string
  /** skupne vrednosti vnosa */
  m: Macros
  g?: number; u?: 'g' | 'ml'; label?: string
}
export interface SavedMeal { id: string; n: string; items: Omit<Entry, 'id' | 'day' | 'meal' | 'at'>[] }
export interface Recipe { id: string; n: string; servings: number; items: { n: string; g: number; u?: 'g' | 'ml'; m: Macros }[] }
export interface Day { day: string; water?: number; sleep?: number; mood?: number; energy?: number; steps?: number; note?: string; habits?: Record<string, boolean> }
export interface Measure { id: string; day: string; type: string; v: number }
export interface Habit { id: string; n: string }

export interface Goals { kcal: number; p: number; c: number; f: number; water: number; weight?: number }
export interface Profile {
  name?: string; sex: 'm' | 'z'
  /** datum rojstva; age je samo še v starejših zapisih brez datuma */
  born?: string; age?: number
  height: number
  /** teža ob zadnjem izračunu ciljev */
  weight: number
  activity: number; rate: number
}
export interface Settings {
  theme: 'auto' | 'light' | 'dark'; rest: number; warmRest: number; autoRest: boolean; sound: boolean; awake: boolean
  bar: number; plates: number[]; checkin: boolean; water: boolean; cup: number; onboarded: boolean; lastBackup?: number; /** opomnik za kopijo je odložen do */ snooze?: number
  /** začetek uporabe */ since?: number; /** do katere stopnje je že vprašala za mnenje */ asked?: number
}
