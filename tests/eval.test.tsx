import { expect, test } from 'claude-code/testing'

import { GOLD_SAME, GOLD_TASKS } from '../hooks/gold'
import { scoreEval } from '../hooks/lib'

test('score: a failed call is a miss, recall is per task', async () => {
  const score = scoreEval(
    [
      { text: 'a', gold: ['x', 'y'], matched: ['x', 'z'], ms: 100, isAnswered: true },
      { text: 'b', gold: ['q'], matched: ['q'], ms: 300, isAnswered: true },
      { text: 'c', gold: ['r'], matched: [], ms: 0, isAnswered: false },
    ],
    [{ expected: true, got: true }, { expected: false, got: true }, { expected: false }],
  )
  expect(score.hitRate).toBe(0.667)
  expect(score.recall).toBe(0.5)
  expect(score.avgMatched).toBe(1.5)
  expect(score.avgMs).toBe(200)
  expect(score.sameAccuracy).toBe(0.333)
  expect(score.sameAnswered).toBe(2)
})

test('score: an always-on skill counts as a hit but not as a pick', async () => {
  const score = scoreEval([{ text: 'a', gold: ['core'], ok: [], matched: ['x'], on: ['x', 'core'], ms: 1, isAnswered: true }], [])
  expect(score.hitRate).toBe(1)
  expect(score.precision).toBe(0)
})

test('score: precision counts picks that were gold or acceptable', async () => {
  const score = scoreEval(
    [
      { text: 'a', gold: ['x'], ok: ['y'], matched: ['x', 'y', 'z', 'w'], ms: 1, isAnswered: true },
      { text: 'b', gold: ['q'], ok: [], matched: ['q'], ms: 1, isAnswered: true },
    ],
    [],
  )
  expect(score.precision).toBe(0.6)
  expect(scoreEval([{ text: 'c', gold: ['x'], matched: ['x'], ms: 1, isAnswered: true }], []).precision).toBe(-1)
})

test('gold set: every task names at least one skill', async () => {
  expect(GOLD_TASKS.length >= 40).toBe(true)
  expect(GOLD_TASKS.every(task => task.gold.length > 0)).toBe(true)
  expect(GOLD_SAME.some(pair => pair.same) && GOLD_SAME.some(pair => !pair.same)).toBe(true)
})

test('/skill-deck eval refuses before the scan has tagged skills', async ($, on) => {
  on('state.get', (() => ({ value: { version: 0 } })) as any)
  const result: any = await ($ as any).command.run({ command: 'skill-deck', args: 'eval' })
  expect(String(result?.text ?? '').startsWith('Önce tarama skill etiketlerini bitirmeli')).toBe(true)
})

test('/skill-deck eval right after start finds the skills itself instead of refusing', async ($, on) => {
  // The scan has not filled the inventory yet; the tags are kept from before.
  const values: Record<string, unknown> = {
    tags: { shape: 'tags-1', value: { 'a:one': { tr: 't', en: 'e', dtr: '', den: '', isVideo: false, isPaid: false, stamp: '' } } },
  }
  on('state.get', ((_: unknown, e: any) =>
    e.key in values ? { value: { value: values[e.key], version: 1 } } : { value: { version: 0 } }) as any)
  on('state.set', ((_: unknown, e: any) => {
    values[e.key] = e.value

    return { value: { isSet: true, version: 2 } }
  }) as any)
  on('env.get', (() => ({ value: '/home/test' })) as any)
  on('session.cwd', (() => ({ value: '/home/test' })) as any)
  on('store.get', ((_: unknown, e: any) => ({ value: e.key === 'listing' ? '- a:one: Does one thing' : undefined })) as any)
  let written = ''
  on('model.complete', (() => ({ value: { isAnswered: false, reason: 'offline' } })) as any)
  on('fs.write', ((_: unknown, e: any) => {
    written = String(e.text ?? '')

    return { value: undefined }
  }) as any)
  on('ui.toast', (() => ({ value: undefined })) as any)
  on('ui.log', (() => ({ value: undefined })) as any)
  const result: any = await ($ as any).command.run({ command: 'skill-deck', args: 'eval' })
  expect(String(result?.text ?? '')).toBe('Skill Deck ölçümü başladı; birkaç dakika sürer. Bittiğinde bildirim çıkar.')
  expect(((values.inventory as any)?.value ?? []).map((s: any) => s.id)).toEqual(['a:one'])
  // Let the background run finish inside the test.
  for (let i = 0; i < 100 && !written; i++) await new Promise(done => (globalThis as any).setTimeout(done, 20))
  expect(JSON.parse(written).tuning.score.tasks).toBe(0)
})

test('/skill-deck eval ab runs every picker model twice and keeps the merged result', async ($, on) => {
  const ids = ['blender-skills:retopology', 'blender-skills:sculpting', 'x:other']
  const values: Record<string, unknown> = {
    inventory: { shape: 'inv-1', value: ids.map(id => ({ id, group: id.split(':')[0], path: '', description: 'd', stamp: '' })) },
    tags: { shape: 'tags-1', value: Object.fromEntries(ids.map(id => [id, { tr: 't', en: 'e', dtr: '', den: '', isVideo: false, isPaid: false, stamp: '' }])) },
  }
  on('state.get', ((_: unknown, e: any) =>
    e.key in values ? { value: { value: values[e.key], version: 1 } } : { value: { version: 0 } }) as any)
  on('state.set', ((_: unknown, e: any) => {
    values[e.key] = e.value

    return { value: { isSet: true, version: 2 } }
  }) as any)
  on('env.get', (() => ({ value: '/home/test' })) as any)
  on('session.cwd', (() => ({ value: '/home/test' })) as any)
  on('store.set', (() => ({ value: undefined })) as any)
  const models: string[] = []
  on('model.complete', ((_: unknown, e: any) => {
    models.push(String(e.model))
    // Haiku over-picks; Sonnet and Opus pick only the right one.
    const text = String(e.model).includes('haiku')
      ? '{"task":"t","skills":[{"id":"blender-skills:retopology","fit":"high"},{"id":"blender-skills:sculpting","fit":"high"}]}'
      : '{"task":"t","skills":[{"id":"blender-skills:retopology","fit":"high"}]}'
    return { value: { isAnswered: true, text, usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 100 } } }
  }) as any)
  let written = ''
  on('fs.write', ((_: unknown, e: any) => {
    written = String(e.text ?? '')

    return { value: undefined }
  }) as any)
  on('ui.toast', (() => ({ value: undefined })) as any)
  on('ui.log', (() => ({ value: undefined })) as any)
  const result: any = await ($ as any).command.run({ command: 'skill-deck', args: 'eval ab' })
  expect(String(result?.text ?? '').startsWith('Skill Deck model')).toBe(true)
  for (let i = 0; i < 100 && !written; i++) await new Promise(done => (globalThis as any).setTimeout(done, 20))
  const out = JSON.parse(written)
  // Only the fresh-set task whose gold is installed runs: one shortlist per model per run.
  expect(models.filter(m => m.includes('haiku')).length).toBe(2)
  expect(models.filter(m => m.includes('sonnet')).length).toBe(2)
  expect(models.filter(m => m.includes('opus')).length).toBe(2)
  expect(Object.keys(out.variants)).toEqual(['haiku', 'sonnet', 'opus', 'haiku-again', 'sonnet-again', 'opus-again'])
  expect(out.variants.haiku.rows[0].matched).toEqual(['blender-skills:retopology', 'blender-skills:sculpting'])
  expect(out.variants.opus.rows[0].matched).toEqual(['blender-skills:retopology'])
  expect(out.models.opus.spent).toEqual({ input: 10, cacheRead: 100, cacheWrite: 0, output: 5 })
  expect(out.models.haiku.noise).toBe(0)
  const kept = (values.modelAb as any)?.value ?? values.modelAb
  expect(Object.keys(kept.results)).toEqual(['haiku', 'sonnet', 'opus'])
})
