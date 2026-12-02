import { expect, test } from 'claude-code/testing'

import { costMultiple, gainText, seldomUseful, bump, NOTES_HEADER, listKey, parseLookalikes, candidateText, catalogText,finalPrompt, isCore, parseCandidates, skillDetail, voteFinal, withTwins, nextOff, offNote, parsePick, parseSameTask, parseTags, resolvePick } from '../hooks/lib'

const pairs = [{ a: 'ultimate-coder', b: 'superpowers', penalty: 20, tr: '', en: 'both are coding methods' }]
const groupOf = (id: string) => id.slice(0, id.indexOf(':'))

test('tags: strengths, avoid and the always-on mark are read', async () => {
  const batch = [{ id: 'a:x', group: 'a', path: '', description: '', stamp: '1' }]
  const tags = parseTags('[{"id":"a:x","tr":"t","en":"e","strong":["one","two",3],"avoid":"slides","core":true}]', batch)
  expect(tags['a:x']?.strong).toEqual(['one', 'two'])
  expect(tags['a:x']?.avoid).toBe('slides')
  expect(tags['a:x']?.core).toBe(true)
})

test('always-on: the user edit wins over the default and the scan mark', async () => {
  expect(isCore('ultimate-coder:ultimate-coder', undefined, {})).toBe(true)
  expect(isCore('ultimate-coder:ultimate-coder', undefined, { 'ultimate-coder:ultimate-coder': false })).toBe(false)
  const tag = { tr: '', en: '', dtr: '', den: '', isVideo: false, isPaid: false, stamp: '', core: true }
  expect(isCore('a:x', tag, {})).toBe(true)
  expect(isCore('a:y', undefined, {})).toBe(false)
})

test('pick: no cap, always-on kept, unknown ids dropped', async () => {
  const known = new Set(['a:1', 'a:2', 'b:3', 'ultimate-coder:ultimate-coder'])
  const chosen = parsePick('{"task":"t","skills":["a:1","a:2","b:3","ghost"],"drop":[]}', known)
  expect(chosen?.skills).toEqual(['a:1', 'a:2', 'b:3'])
  const on = resolvePick({ matched: chosen?.skills ?? [], core: ['ultimate-coder:ultimate-coder'], drop: [], pairs, groupOf })
  expect(on.length).toBe(4)
})

test('pick: a drop only lands where an always-on skill and a match clash', async () => {
  const core = ['ultimate-coder:ultimate-coder']
  // Clash: the always-on skill may be dropped for the match.
  const clash = resolvePick({ matched: ['superpowers:plan'], core, drop: ['ultimate-coder:ultimate-coder'], pairs, groupOf })
  expect(clash).toEqual(['superpowers:plan'])
  // No clash: the drop is ignored.
  const calm = resolvePick({ matched: ['a:1'], core, drop: ['ultimate-coder:ultimate-coder'], pairs, groupOf })
  expect(calm.includes('ultimate-coder:ultimate-coder')).toBe(true)
  // Both sides asked to go: one stays.
  const both = resolvePick({ matched: ['superpowers:plan'], core, drop: ['ultimate-coder:ultimate-coder', 'superpowers:plan'], pairs, groupOf })
  expect(both.length).toBe(1)
})

test('off list: skills set by hand keep their state', async () => {
  // c was turned on by hand and d off by hand; the pick wants only a.
  expect(nextOff(['a', 'b', 'c', 'd'], ['a'], ['c', 'd'], ['d'])).toEqual(['b', 'd'])
})

test('note: the shorter list is named', async () => {
  expect(offNote(['a', 'b', 'c'], ['b', 'c']).includes('only these skills are on')).toBe(true)
  expect(offNote(['a', 'b', 'c'], ['c']).includes('turned off')).toBe(true)
  expect(offNote(['a'], []).includes('every skill is on')).toBe(true)
})

test('same task and catalog lines', async () => {
  expect(parseSameTask('{"same":false,"task":"new"}')).toEqual({ same: false, task: 'new' })
  expect(parseSameTask('{"task":"x"}')).toBe(undefined)
  const tagMap = { 'a:x': { tr: '', en: 'E', dtr: '', den: '', isVideo: false, isPaid: false, stamp: '', strong: ['s1', 's2'], avoid: 'v' } }
  expect(catalogText([{ id: 'a:x', group: 'a', path: '', description: '', stamp: '' }], tagMap)).toBe('- a:x: [E] s1; s2 | avoid: v')
})

test('look-alike notes: parsed for known skills, shown with a header only when present', async () => {
  const known = new Set(['p:scan', 'p:review'])
  const notes = parseLookalikes(
    '```json\n[{"id":"p:scan","note":"leaked secrets in a repo;  a code change: p:review"},{"id":"q:gone","note":"x"},{"id":"p:review","note":""}]\n```',
    known,
  )
  expect(notes).toEqual({ 'p:scan': 'leaked secrets in a repo; a code change: p:review' })
  expect(parseLookalikes('no json here', known)).toEqual({})
  // A reply cut off mid-array keeps its whole rows.
  expect(parseLookalikes('[{"id": "p:scan", "note": "a \\"quoted\\" job"}, {"id": "p:review", "note": "cut', known)).toEqual({ 'p:scan': 'a "quoted" job' })
  const list = [
    { id: 'p:scan', group: 'p', path: '', description: '', stamp: '1' },
    { id: 'p:review', group: 'p', path: '', description: '', stamp: '1' },
  ]
  const tagMap = { 'p:scan': { tr: '', en: 'Scan', dtr: '', den: '', isVideo: false, isPaid: false, stamp: '', strong: ['secrets'] } }
  const text = catalogText(list, tagMap, notes)
  expect(text.split('\n')[0]).toBe(NOTES_HEADER)
  expect(text.includes('- p:scan: [Scan] secrets | choose: leaked secrets in a repo; a code change: p:review')).toBe(true)
  expect(catalogText(list, tagMap, {}).startsWith('- p:scan')).toBe(true)
  // The key follows ids and stamps, not their order.
  expect(listKey(list)).toBe(listKey([...list].reverse()))
  expect(listKey(list) === listKey([{ ...list[0]!, stamp: '2' }, list[1]!])).toBe(false)
})

/** Engine state for a test: seeded keys that writes update. */
function liveState(on: any, values: Record<string, unknown>) {
  const versions: Record<string, number> = {}
  on('state.get', ((_: unknown, e: any) =>
    e.key in values ? { value: { value: values[e.key], version: versions[e.key] ?? 1 } } : { value: { version: 0 } }) as any)
  on('state.set', ((_: unknown, e: any) => {
    values[e.key] = e.value
    versions[e.key] = (versions[e.key] ?? 1) + 1

    return { value: { isSet: true, version: versions[e.key] ?? 1 } }
  }) as any)
}

const tag = (core = false) => ({ tr: 't', en: 'e', dtr: '', den: '', isVideo: false, isPaid: false, stamp: '', strong: ['s'], core })
const ids = ['a:1', 'a:2', 'b:3', 'c:4', 'ultimate-coder:ultimate-coder']

test('a new task turns on what Haiku picked, keeps always-on and hand-set skills', async ($, on) => {
  const values: Record<string, unknown> = {
    inventory: { shape: 'inv-1', value: ids.map(id => ({ id, group: groupOf(id), path: '', description: '', stamp: '' })) },
    tags: { shape: 'tags-1', value: Object.fromEntries(ids.map(id => [id, tag(id.startsWith('ultimate'))])) },
    auto: true,
    manual: ['c:4'],
    off: [],
  }
  liveState(on, values)
  let asked = 0
  on('model.complete', (() => {
    asked += 1

    return { value: { isAnswered: true, text: '{"task":"make a video","skills":["a:1"],"drop":[]}' } }
  }) as any)
  let seen: readonly string[] = []
  on('prompt.submit', ((_: unknown, e: any) => {
    seen = e.context ?? []

    return { text: e.text, context: e.context }
  }) as any)
  on('ui.toast', (() => ({ value: undefined })) as any)
  await $.prompt.submit({ text: 'make me a short video', origin: { kind: 'composer' }, wait: false } as never)
  expect(asked).toBe(1)
  expect(values.off).toEqual(['a:2', 'b:3'])
  expect((values.pick as { task: string }).task).toBe('make a video')
  expect(String(seen[0] ?? '').includes('turned off')).toBe(true)
  expect(String(seen[0] ?? '').includes('a:2, b:3')).toBe(true)
})

test('the same task keeps the pick; manual mode never asks', async ($, on) => {
  const values: Record<string, unknown> = {
    inventory: { shape: 'inv-1', value: ids.map(id => ({ id, group: groupOf(id), path: '', description: '', stamp: '' })) },
    tags: { shape: 'tags-1', value: Object.fromEntries(ids.map(id => [id, tag()])) },
    auto: true,
    pick: { task: 'make a video', on: ['a:1'] },
    off: ['a:2'],
  }
  liveState(on, values)
  let asked = 0
  on('model.complete', (() => {
    asked += 1

    return { value: { isAnswered: true, text: '{"same":true,"task":"make a video"}' } }
  }) as any)
  on('prompt.submit', ((_: unknown, e: any) => ({ text: e.text, context: e.context })) as any)
  on('ui.toast', (() => ({ value: undefined })) as any)
  await $.prompt.submit({ text: 'make it longer', origin: { kind: 'composer' }, wait: false } as never)
  expect(asked).toBe(1)
  expect(values.off).toEqual(['a:2'])
  values.auto = false
  await $.prompt.submit({ text: 'now write a poem', origin: { kind: 'composer' }, wait: false } as never)
  expect(asked).toBe(1)
})

test('the band shows the Oto button and the deck an always-on star', async ($, on) => {
  liveState(on, {
    inventory: { shape: 'inv-1', value: [{ id: 'ultimate-coder:ultimate-coder', group: 'ultimate-coder', path: '', description: '', stamp: '' }] },
    open: ['ultimate-coder'],
    bandOpen: true,
  })
  const band = { plugin: 'skill-deck', component: 'AbovePrompt', surface: 'desktop',
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 30, bodyColumns: 80, scroll: { offset: 0, bodyRows: 29 } } }
  const ui = await $.ui.mount(band as never)
  expect(await ui.find({ type: 'Button', text: /Oto/ })).toBeTruthy()
  expect(await ui.find({ type: 'Button', text: /★ hep açık/ })).toBeTruthy()
  await ui.unmount()
})

test('twins: copies of one skill come along, same names in other plugins do not', async () => {
  const all = ['anthropic-skills:pptx', 'example-skills:pptx', 'canva:edit-design', 'canva:canva-edit-design',
    'claude-api', 'example-skills:claude-api', 'mempalace:audit', 'ultimate-coder:audit', 'code-review', 'ecc:code-review']
  expect(withTwins(['anthropic-skills:pptx'], all).sort()).toEqual(['anthropic-skills:pptx', 'example-skills:pptx'])
  expect(withTwins(['canva:canva-edit-design'], all).sort()).toEqual(['canva:canva-edit-design', 'canva:edit-design'])
  expect(withTwins(['claude-api'], all).sort()).toEqual(['claude-api', 'example-skills:claude-api'])
  expect(withTwins(['mempalace:audit'], all)).toEqual(['mempalace:audit'])
  expect(withTwins(['code-review'], all)).toEqual(['code-review'])
})

test('pick: strong fits are kept, related ones only when nothing fits strongly', async () => {
  const known = new Set(['a:1', 'a:2', 'b:3'])
  const mixed = parsePick('{"skills":[{"id":"a:1","fit":"high"},{"id":"a:2","fit":"medium"},{"id":"ghost","fit":"high"}]}', known)
  expect(mixed?.skills).toEqual(['a:1'])
  const weak = parsePick('{"skills":[{"id":"a:2","fit":"medium"},{"id":"b:3","fit":"medium"}]}', known)
  expect(weak?.skills).toEqual(['a:2', 'b:3'])
  expect(parsePick('{"skills":["a:1",{"id":"b:3"}]}', known)?.skills).toEqual(['a:1', 'b:3'])
})

test('stage one: candidates keep strong fits first and cap at the limit', async () => {
  const known = new Set(['a:1', 'a:2', 'b:3'])
  const found = parseCandidates('{"task":"t","skills":[{"id":"a:2","fit":"medium"},{"id":"a:1","fit":"high"},"b:3","ghost"]}', known)
  expect(found?.all).toEqual(['a:1', 'b:3', 'a:2'])
  expect(found?.strong).toEqual(['a:1', 'b:3'])
  expect(parseCandidates('{"skills":["a:1"],"drop":["b:3","ghost"]}', known)?.drop).toEqual(['b:3'])
  const many = Array.from({ length: 30 }, (_, i) => `x:${i}`)
  expect(parseCandidates(JSON.stringify({ skills: many }), new Set(many))?.all.length).toBe(15)
})

test('stage two: candidates carry their own description, the prompt names the clashes', async () => {
  const entry = { id: 'a:x', group: 'a', path: '', description: 'Does  one\nthing well', stamp: '' }
  const tagMap = { 'a:x': { tr: '', en: 'E', dtr: '', den: 'fallback', isVideo: false, isPaid: false, stamp: '', strong: ['s'] } }
  expect(candidateText([entry], tagMap)).toBe('- a:x: [E] s\n  description: Does one thing well')
  expect(candidateText([{ ...entry, description: '' }], tagMap).endsWith('description: fallback')).toBe(true)
  const prompt = finalPrompt('msg', 'sum', 'CANDS', ['core:c'], pairs)
  expect(prompt.includes('ultimate-coder × superpowers')).toBe(true)
  expect(prompt.includes('CANDS') && prompt.includes('Task summary: sum')).toBe(true)
})

test('auto mode: one call, stage one strong fits stand, related ones stay off', async ($, on) => {
  const values: Record<string, unknown> = {
    inventory: { shape: 'inv-1', value: ids.map(id => ({ id, group: groupOf(id), path: '', description: 'd', stamp: '' })) },
    tags: { shape: 'tags-1', value: Object.fromEntries(ids.map(id => [id, tag(id.startsWith('ultimate'))])) },
    auto: true,
    off: [],
  }
  liveState(on, values)
  const systems: string[] = []
  on('model.complete', ((_: unknown, e: any) => {
    systems.push(String(e.system ?? ''))

    return { value: { isAnswered: true, text: '{"task":"t","skills":[{"id":"a:1","fit":"high"},{"id":"a:2","fit":"high"},{"id":"b:3","fit":"medium"}]}' } }
  }) as any)
  on('prompt.submit', ((_: unknown, e: any) => ({ text: e.text, context: e.context })) as any)
  on('ui.toast', (() => ({ value: undefined })) as any)
  await $.prompt.submit({ text: 'build the thing', origin: { kind: 'composer' }, wait: false } as never)
  expect(systems.length).toBe(1)
  expect(systems[0]?.startsWith('You shortlist')).toBe(true)
  expect(values.off).toEqual(['b:3', 'c:4'])
})

test('detail: the description comes first, then the "when to use" section, within the limit', async () => {
  const body = '# Title\nintro text\n```\ncode\n```\n## When to Use\n- converting a screenshot\n## Other\nmore'
  const detail = skillDetail('Turns designs into Vue.', body)
  expect(detail.startsWith('Turns designs into Vue. ## When to Use - converting a screenshot')).toBe(true)
  expect(skillDetail('d', 'no heading here').endsWith('no heading here')).toBe(true)
  expect(skillDetail('x'.repeat(3000), 'body').length).toBe(1500)
  expect(skillDetail('d', 'a'.repeat(5000)).length <= 1500).toBe(true)
})

test('vote: both votes keep a skill; no overlap or one vote keeps all', async () => {
  const v = (skills: string[], drop: string[] = []) => ({ task: 't', skills, drop })
  expect(voteFinal(v(['a', 'b', 'c']), v(['b', 'a', 'd']))?.skills).toEqual(['a', 'b'])
  expect(voteFinal(v(['a']), v(['b']))?.skills).toEqual(['a', 'b'])
  expect(voteFinal(undefined, v(['b'], ['x']))).toEqual(v(['b'], ['x']))
  expect(voteFinal(v([]), undefined)).toBe(undefined)
  expect(voteFinal(v(['a'], ['x']), v(['a'], ['y']))?.drop).toEqual([])
  expect(voteFinal(v(['a'], ['x', 'y']), v(['a'], ['y']))?.drop).toEqual(['y'])
})

test('a clash never switches off a picked skill; the always-on side yields', async ($, on) => {
  const values: Record<string, unknown> = {
    inventory: { shape: 'inv-1', value: ids.map(id => ({ id, group: groupOf(id), path: '', description: 'd', stamp: '' })) },
    tags: { shape: 'tags-1', value: Object.fromEntries(ids.map(id => [id, tag(id.startsWith('ultimate'))])) },
    compat: { shape: 'compat-1', value: [{ a: 'a', b: 'ultimate-coder', penalty: 30, tr: '', en: 'clash' }] },
    auto: true,
    off: [],
  }
  liveState(on, values)
  let drop = '["a:1"]'
  let prompt = ''
  on('model.complete', ((_: unknown, e: any) => {
    if (String(e.system ?? '').startsWith('You shortlist')) {
      prompt = JSON.stringify(e.prompt ?? '')
      return { value: { isAnswered: true, text: `{"task":"t","skills":[{"id":"a:1","fit":"high"}],"drop":${drop}}` } }
    }

    return { value: { isAnswered: true, text: '{"same":false,"task":"new"}' } }
  }) as any)
  on('prompt.submit', ((_: unknown, e: any) => ({ text: e.text, context: e.context })) as any)
  on('ui.toast', (() => ({ value: undefined })) as any)
  await $.prompt.submit({ text: 'first task here', origin: { kind: 'composer' }, wait: false } as never)
  expect(prompt.includes('a × ultimate-coder: clash')).toBe(true)
  expect((values.off as string[]).includes('a:1')).toBe(false)
  drop = '["ultimate-coder:ultimate-coder"]'
  await $.prompt.submit({ text: 'a different task', origin: { kind: 'composer' }, wait: false } as never)
  expect((values.off as string[]).includes('ultimate-coder:ultimate-coder')).toBe(true)
  expect((values.off as string[]).includes('a:1')).toBe(false)
})

test('model choice: cost multiple from the token mix, gain shown only when measured', async () => {
  expect(costMultiple('haiku')).toBe(1)
  expect(costMultiple('sonnet') > 8 && costMultiple('sonnet') < 16).toBe(true)
  expect(Math.abs(costMultiple('opus') - costMultiple('sonnet') * 2) <= 0.2).toBe(true)
  // A model that writes ten times the output costs more than its prices alone say.
  const haiku = { input: 0, cacheRead: 0, cacheWrite: 0, output: 1000 }
  expect(costMultiple('sonnet', { haiku, sonnet: { ...haiku, output: 10_000 } })).toBe(200)
  expect(gainText('sonnet', null, 'tr').includes('henüz ölçülmedi')).toBe(true)
  const r = (hit: number, prec: number, noise: number) => ({ hitRate: hit, recall: hit, precision: prec, ms: 6000, spent: haiku, noise })
  const ab = { date: 'd', results: { haiku: r(0.97, 0.86, 2), sonnet: r(0.98, 0.87, 1.5), opus: r(0.99, 0.95, 1) } }
  expect(gainText('sonnet', ab, 'tr')).toBe('isabet +1 · kapsama +1 · kesinlik +1 (şans payı içinde) · 6.0 sn')
  expect(gainText('opus', ab, 'en')).toBe('hit +2 · recall +2 · precision +9 · 6.0 s')
})

test('learning from use: a skill picked often, never called and turned off is marked', async () => {
  let use = bump({}, ['a:1', 'b:2'], 'picked')
  for (let i = 0; i < 4; i++) use = bump(use, ['a:1', 'b:2'], 'picked')
  use = bump(bump(use, ['a:1', 'b:2'], 'rejected'), ['a:1', 'b:2'], 'rejected')
  use = bump(use, ['b:2'], 'used')
  expect(use['a:1']).toEqual({ picked: 5, used: 0, rejected: 2 })
  expect([...seldomUseful(use)]).toEqual(['a:1'])
  const line = catalogText([{ id: 'a:1', group: 'a', path: '', description: 'x', stamp: '' }], {}, {}, seldomUseful(use))
  expect(line.endsWith('| rarely useful here')).toBe(true)
})
