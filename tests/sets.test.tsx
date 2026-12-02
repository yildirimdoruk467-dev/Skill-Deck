import { expect, test } from 'claude-code/testing'

import { contextSummary, formatTokens, lineCosts, offForSet, parseSets } from '../hooks/lib'

test('cost: each listed line costs about a token per four characters', async () => {
  const costs = lineCosts('- a:x: twelve chars\n- b:y\nnot a skill')
  expect(costs['a:x']).toBe(Math.ceil(('- a:x: twelve chars'.length + 1) / 4))
  expect(Object.keys(costs).length).toBe(2)
})

test('cost: share saved by the skills that are off', async () => {
  const list = ['a', 'b', 'c', 'd'].map(id => ({ id, group: 'g', path: '', description: '', stamp: '' }))
  const costs = { a: 10, b: 10, c: 10, d: 10 }
  expect(contextSummary(list, new Set(['c', 'd']), costs)).toEqual({ on: 20, total: 40, savedPct: 50 })
  expect(formatTokens(3140, 'tr')).toBe('3,1k')
  expect(formatTokens(3140, 'en')).toBe('3.1k')
  expect(formatTokens(512, 'tr')).toBe('512')
})

test('sets: suggestions keep known ids and need two of them', async () => {
  const known = new Set(['a:1', 'a:2', 'b:3'])
  const found = parseSets('[{"tr":"Oyun","en":"Games","ids":["a:1","a:2","ghost"]},{"tr":"Tek","ids":["b:3"]}]', known, 'x')
  expect(found.length).toBe(1)
  expect(found[0]?.ids).toEqual(['a:1', 'a:2'])
  expect(found[0]?.suggested).toBe(true)
})

test('sets: a set leaves on only its skills and the always-on ones', async () => {
  expect(offForSet(['a', 'b', 'c', 'core'], ['a'], ['core'])).toEqual(['b', 'c'])
})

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

const band = {
  plugin: 'skill-deck',
  component: 'AbovePrompt',
  surface: 'desktop',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 30, bodyColumns: 80, scroll: { offset: 0, bodyRows: 29 } },
}
const inv = (ids: string[]) => ({ shape: 'inv-1', value: ids.map(id => ({ id, group: id.split(':')[0], path: '', description: '', stamp: '' })) })

test('the band shows the listing cost and what is saved', async ($, on) => {
  liveState(on, {
    inventory: inv(['a:1', 'a:2']),
    costs: { shape: 'costs-1', value: { 'a:1': 1500, 'a:2': 500 } },
    off: ['a:2'],
  })
  const ui = await $.ui.mount(band as never)
  expect((await ui.find({ type: 'Text', text: /1,5k token · %25 tasarruf/ }))?.text).toBe('1/2 açık · ~1,5k token · %25 tasarruf')
  await ui.unmount()
})

test('pressing a set turns on only its skills and switches to manual', async ($, on) => {
  const values: Record<string, unknown> = {
    inventory: inv(['a:1', 'a:2', 'b:3', 'ultimate-coder:ultimate-coder']),
    sets: { shape: 'sets-1', value: [{ id: 'g', tr: 'Oyun', en: 'Games', ids: ['a:1'], suggested: true }] },
    auto: true,
    manual: ['b:3'],
    off: [],
    bandOpen: true,
  }
  liveState(on, values)
  on('ui.toast', (() => ({ value: undefined })) as any)
  on('store.set', (() => ({ value: undefined })) as any)
  const ui = await $.ui.mount(band as never)
  await ui.press({ key: 'sa-g' })
  expect(values.off).toEqual(['a:2', 'b:3'])
  expect(values.auto).toBe(false)
  expect(values.manual).toEqual([])
  await ui.unmount()
})
