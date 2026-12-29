import type { SetType, WItem } from '../types'
import { uid } from '../db'
type Ex = [id: string, sets: number, reps: number, rest?: number]
export interface Program { n: string; d: string; days: { n: string; ex: Ex[] }[] }
export const PROGRAMS: Program[] = [
  { n: 'Celo telo, 2–3× na teden', d: 'Za začetek ali kadar imaš malo časa', days: [
    { n: 'Celo telo A', ex: [['Barbell_Squat', 3, 6, 180], ['Barbell_Bench_Press_-_Medium_Grip', 3, 6, 180], ['Seated_Cable_Rows', 3, 10], ['Side_Lateral_Raise', 3, 15, 75], ['Plank', 3, 40, 60]] },
    { n: 'Celo telo B', ex: [['Romanian_Deadlift', 3, 8, 180], ['Dumbbell_Shoulder_Press', 3, 8], ['Wide-Grip_Lat_Pulldown', 3, 10], ['Leg_Press', 3, 10], ['Dumbbell_Bicep_Curl', 2, 12, 75], ['Triceps_Pushdown_-_Rope_Attachment', 2, 12, 75]] }] },
  { n: 'Zgornji / spodnji del, 4×', d: 'Vsaka mišica dvakrat na teden', days: [
    { n: 'Zgornji del 1', ex: [['Barbell_Bench_Press_-_Medium_Grip', 4, 6, 180], ['Bent_Over_Barbell_Row', 4, 8, 150], ['Dumbbell_Shoulder_Press', 3, 10], ['Wide-Grip_Lat_Pulldown', 3, 10], ['Dumbbell_Bicep_Curl', 3, 12, 75], ['Triceps_Pushdown_-_Rope_Attachment', 3, 12, 75]] },
    { n: 'Spodnji del 1', ex: [['Barbell_Squat', 4, 6, 180], ['Romanian_Deadlift', 3, 8, 150], ['Leg_Extensions', 3, 12, 90], ['Standing_Calf_Raises', 4, 12, 60], ['Hanging_Leg_Raise', 3, 10, 60]] },
    { n: 'Zgornji del 2', ex: [['Incline_Dumbbell_Press', 4, 8, 150], ['Pullups', 4, 8, 150], ['Butterfly', 3, 12, 90], ['Seated_Cable_Rows', 3, 10], ['Side_Lateral_Raise', 4, 15, 60], ['Face_Pull', 3, 15, 60]] },
    { n: 'Spodnji del 2', ex: [['Barbell_Hip_Thrust', 4, 8, 150], ['Leg_Press', 3, 12, 150], ['Seated_Leg_Curl', 3, 12, 90], ['Split_Squat_with_Dumbbells', 3, 10], ['Seated_Calf_Raise', 4, 15, 60]] }] },
  { n: 'Potisk / poteg / noge, 3–6×', d: 'Klasični PPL', days: [
    { n: 'Potisk', ex: [['Barbell_Bench_Press_-_Medium_Grip', 4, 6, 180], ['Incline_Dumbbell_Press', 3, 10], ['Standing_Military_Press', 3, 8, 150], ['Side_Lateral_Raise', 4, 15, 60], ['Triceps_Pushdown', 3, 12, 75], ['Triceps_Overhead_Extension_with_Rope', 3, 12, 75]] },
    { n: 'Poteg', ex: [['Barbell_Deadlift', 3, 5, 210], ['Pullups', 4, 8, 150], ['Seated_Cable_Rows', 3, 10], ['Face_Pull', 3, 15, 60], ['Barbell_Curl', 3, 10, 75], ['Hammer_Curls', 3, 12, 75]] },
    { n: 'Noge', ex: [['Barbell_Squat', 4, 6, 180], ['Romanian_Deadlift', 3, 8, 150], ['Leg_Press', 3, 12, 150], ['Lying_Leg_Curls', 3, 12, 90], ['Standing_Calf_Raises', 4, 12, 60]] }] },
  { n: 'Doma, brez opreme', d: 'Samo lastna teža', days: [
    { n: 'Doma', ex: [['Pushups', 4, 12, 90], ['Bodyweight_Squat', 4, 20, 90], ['Butt_Lift_Bridge', 3, 15, 60], ['Bench_Dips', 3, 12, 75], ['Plank', 3, 45, 60], ['Mountain_Climbers', 3, 30, 45]] }] },
]
const TIME = new Set(['Plank', 'Mountain_Climbers'])
export const toItems = (ex: Ex[]): WItem[] => ex.map(([id, sets, reps, rest]) => ({
  id: uid(), ex: id, rest, sets: Array.from({ length: sets }, () => ({ id: uid(), t: 'N' as SetType, ...(TIME.has(id) ? { d: reps } : { r: reps }) })),
}))
