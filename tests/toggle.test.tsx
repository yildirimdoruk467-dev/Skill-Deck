import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'skill-deck',
  component: 'Pane',
  requestId: 'skill-deck',
  props: {
    title: 'Skill Deck',
    isFocused: false,
    bodyColumns: 50,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const


/** Stands for the engine's state: the seeded keys, nothing else. */
function seed(on: any, values: Record<string, unknown>) {
  on('state.get', (_: unknown, e: any) =>
    e.key in values ? { value: { value: values[e.key], version: 1 } } : { value: { version: 0 } },
  )
  on('state.set', (_: unknown, e: any) => ({ value: { version: 2 } }))
}

const LISTING = '- ecc:plan: Plans work before coding\n- graphify: Turns input into a graph'

test('a skill turned off in the panel is denied and left out of the listing', async ($, on) => {
  on('tool.call', () => ({ result: {} }))
  on('prompt.attachment', (_, e) => ({ text: e.text }))

  seed(on, { off: ['ecc:plan'] })

  const denied = await (($ as unknown as { tool: { call: (input: unknown) => Promise<unknown> } }).tool.call)({ tool: 'Skill', skill: 'ecc:plan' })
  // A plugin's own $.tool.call is answered { deny } where a session's call errors.
  expect((denied as { deny?: string }).deny).toBe('Bu skill Skill Deck panelinden bu sohbet için kapatıldı.')
  const allowed = await (($ as unknown as { tool: { call: (input: unknown) => Promise<unknown> } }).tool.call)({ tool: 'Skill', skill: 'graphify' })
  expect((allowed as { deny?: string }).deny).toBe(undefined)

  const listed = await $.prompt.attachment({ type: 'skill_listing', text: LISTING } as never)
  expect((listed.text ?? '').includes('ecc:plan')).toBe(false)
  expect((listed.text ?? '').includes('graphify')).toBe(true)
})

test('the pane draws its bar placeholder on every surface with a pane', async ($, on) => {
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /Uyumluluk henüz ölçülmedi/ }))?.text).toBe('Uyumluluk henüz ölçülmedi')
    await ui.unmount()
  }
})

test('the bar falls when two clashing plugins are both on', async ($, on) => {
  seed(on, {
    inventory: {
      shape: 'inv-1',
      value: [
        { id: 'a:one', group: 'a', path: '', description: '', stamp: '' },
        { id: 'b:two', group: 'b', path: '', description: '', stamp: '' },
      ],
    },
    compat: { shape: 'compat-1', value: [{ a: 'a', b: 'b', penalty: 30, tr: 'çakışıyor', en: 'clash' }] },
  })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const clash = await ui.find({ type: 'Text', text: /−30 a × b/ })
  expect(clash?.text).toBe('−30 a × b: çakışıyor')
  await ui.unmount()
})

test('each skill shows its tag and one-line description without a click', async ($, on) => {
  seed(on, {
    inventory: { shape: 'inv-1', value: [{ id: 'a:one', group: 'a', path: '', description: 'long', stamp: '1' }] },
    tags: {
      shape: 'tags-1',
      value: { 'a:one': { tr: 'Kısa video', en: 'Short video', dtr: 'Kısa videolar yapar.', den: 'Makes short videos.', isVideo: true, isPaid: false, stamp: '1' } },
    },
    open: ['a'],
  })
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /Kısa video ▶/ }))?.text).toBe('Kısa video ▶')
    expect((await ui.find({ type: 'Text', text: /Kısa videolar yapar/ }))?.text).toBe('Kısa videolar yapar.')
    expect(await ui.find({ type: 'Button', text: /☑/ })).toBeTruthy()
    await ui.unmount()
  }
})

test('a plugin shows its best-at label and a video skill its 4 frames without a click', async ($, on) => {
  const frame = 'data:image/png;base64,' + 'A'.repeat(40)
  seed(on, {
    inventory: { shape: 'inv-1', value: [{ id: 'router:router', group: 'router', path: '', description: '', stamp: '1' }] },
    tags: {
      shape: 'tags-1',
      value: { 'router:router': { tr: 'Video üretme', en: 'Video making', dtr: 'x', den: 'x', isVideo: true, isPaid: false, stamp: '1' } },
    },
    groupTags: { shape: 'gtags-1', value: { router: { tr: 'Oyun geliştirme yönlendirme', en: 'Game dev routing' } } },
    frames: { shape: 'frames-1', value: { 'router:router': { status: 'made', frames: [frame, frame, frame, frame] } } },
    open: ['router'],
  })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /Oyun geliştirme/ }))?.text).toBe('Oyun geliştirme yönlendirme')
  const svg = (await ui.find({ type: 'Svg' })) as { props?: { source?: string } } | undefined
  expect((svg?.props?.source ?? '').match(/<image /g)?.length).toBe(4)
  await ui.unmount()
})

test('the band folds to one row and opens to the deck, like Ultimate Coder', async ($, on) => {
  seed(on, {
    inventory: { shape: 'inv-1', value: [{ id: 'ecc:plan', group: 'ecc', path: '', description: 'Plans', stamp: '' }] },
    bandOpen: false,
  })
  const band = { plugin: 'skill-deck', component: 'AbovePrompt', surface: 'desktop',
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 30, bodyColumns: 80, scroll: { offset: 0, bodyRows: 29 } } }
  const ui = await $.ui.mount(band as never)
  expect((await ui.find({ type: 'Text', text: 'Skill Deck' }))?.text).toBe('Skill Deck')
  expect((await ui.find({ type: 'Text', text: /1\/1 açık/ }))?.text?.startsWith('1/1 açık')).toBe(true)
  await ui.unmount()
})

test('pressing the band button opens the deck', async ($, on) => {
  const values: Record<string, unknown> = {
    inventory: { shape: 'inv-1', value: [{ id: 'ecc:plan', group: 'ecc', path: '', description: 'Plans', stamp: '' }] },
    bandOpen: false,
  }
  const versions: Record<string, number> = {}
  on('state.get', ((_: unknown, e: any) =>
    e.key in values ? { value: { value: values[e.key], version: versions[e.key] ?? 1 } } : { value: { version: 0 } }) as any)
  on('state.set', ((_: unknown, e: any) => {
    values[e.key] = e.value
    versions[e.key] = (versions[e.key] ?? 1) + 1
    return { value: { isSet: true, version: versions[e.key] ?? 1 } }
  }) as any)
  const band = { plugin: 'skill-deck', component: 'AbovePrompt', surface: 'desktop',
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 30, bodyColumns: 80, scroll: { offset: 0, bodyRows: 29 } } }
  const ui = await $.ui.mount(band as never)
  await ui.press({ key: 'fold' })
  expect(values.bandOpen).toBe(true)
  const ui2 = await $.ui.mount(band as never)
  expect((await ui2.find({ type: 'Input' })) !== undefined).toBe(true)
  await ui2.unmount()
  await ui.unmount()
})
