import { describe, expect, it } from 'vitest'
import { askStage, feedbackText, usage } from '../src/lib/feedback'

const D = 864e5, now = new Date(2026, 11, 29, 20).getTime()
describe('mnenje', () => {
  it('vpraša po enem in po štirih tednih', () => { expect([undefined, now, now - 6.9 * D, now - 7 * D, now - 27 * D, now - 28 * D].map(s => askStage(s, now))).toEqual([0, 0, 0, 1, 1, 2]) })
  it('šteje različne dni v zadnjih 28', () => {
    expect(usage(now - 40 * D, '2026-12-29', ['2026-12-29', '2026-12-29', '2026-12-02', '2026-12-01', '2027-01-01'], ['2026-12-28', '2026-12-29', '2026-11-01'], now)).toEqual({ days: 41, active: 3, workouts: 2 })
  })
  it('besedilo vsebuje samo izpolnjeno', () => {
    expect(feedbackText({ bad: '  Napaka ', keep: 'da' }, 'Različica x')).toBe('Mnenje o aplikaciji Forma\n\nMoti me ali ne deluje: Napaka\n\nBi jo uporabljal(a) naprej: da\n\nRazličica x')
    expect(feedbackText({ pay: '10 €' }, 'x', { days: 9, active: 5, workouts: 3 })).toContain('dni z vnosom 5, treningov 3')
  })
})
