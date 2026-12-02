import { expect, test } from 'claude-code/testing'

import {
  checkbox,
  compatScore,
  extractJson,
  filmstrip,
  filterListing,
  parseCompat,
  parseFrontmatter,
  parseListing,
  parseResearch,
  parseTags,
  parseVideoReply,
  youtubeId,
} from '../hooks/lib'

test('frontmatter: name, folded description and body', async () => {
  const fm = parseFrontmatter('---\nname: demo\ndescription: >\n  Makes short\n  videos\n---\n# Body\ntext')
  expect(fm.name).toBe('demo')
  expect(fm.description).toBe('Makes short videos')
  expect(fm.body.startsWith('# Body')).toBe(true)
})

test('listing: parsed, and a turned-off skill is left out', async () => {
  const listing = '- ecc:plan: Plans work\n- graphify\n- canva:brand-check (canva:canva-brand-check)\nother line'
  expect(parseListing(listing).map(l => l.id)).toEqual(['ecc:plan', 'graphify', 'canva:brand-check'])
  const filtered = filterListing(listing, new Set(['ecc:plan']))
  expect(filtered.includes('ecc:plan')).toBe(false)
  expect(filtered.includes('graphify')).toBe(true)
  expect(filtered.includes('other line')).toBe(true)
})

test('tags: only ids of the batch are kept, both languages filled', async () => {
  const batch = [{ id: 'a:x', group: 'a', path: '/x', description: 'd', stamp: '1:1' }]
  const reply = '```json\n[{"id":"a:x","tr":"Kısa video","en":"","video":true},{"id":"zzz","tr":"no"}]\n```'
  const tags = parseTags(reply, batch)
  expect(Object.keys(tags)).toEqual(['a:x'])
  expect(tags['a:x']?.en).toBe('Kısa video')
  expect(tags['a:x']?.isVideo).toBe(true)
  expect(tags['a:x']?.isPaid).toBe(false)
})

test('json: object found after prose', async () => {
  expect(extractJson('Here you go: {"a": 1}')).toEqual({ a: 1 })
  expect(extractJson('nothing')).toBe(undefined)
})

test('research: a non-YouTube video link is dropped', async () => {
  const reply = parseResearch('{"tr":"t","en":"e","url":"https://x.dev","videos":{"p:v":"https://vimeo.com/1","p:w":"https://youtu.be/abcdefghijk"}}')
  expect(reply?.videos['p:v']).toBe(null)
  expect(reply?.videos['p:w']).toBe('https://youtu.be/abcdefghijk')
  expect(youtubeId('https://www.youtube.com/watch?v=abcdefghijk&t=3')).toBe('abcdefghijk')
})

test('video reply: fewer than 4 frames is refused', async () => {
  expect(parseVideoReply('{"frames":["/a.png","/b.png","/c.png"]}')).toBe(undefined)
  expect(parseVideoReply('{"frames":["/a.png","/b.png","/c.png","/d.jpg"]}')?.frames.length).toBe(4)
})

test('compat: unknown plugins dropped, bar falls only when both sides are on', async () => {
  const pairs = parseCompat('[{"a":"x","b":"y","penalty":30,"tr":"r","en":"r"},{"a":"x","b":"ghost","penalty":10}]', new Set(['x', 'y', 'z']))
  expect(pairs.length).toBe(1)
  expect(compatScore(pairs, new Set(['x', 'y'])).score).toBe(70)
  expect(compatScore(pairs, new Set(['x', 'z'])).score).toBe(100)
  const many = [1, 2, 3, 4].map(i => ({ a: 'x', b: `y${i}`, penalty: 40, tr: '', en: '' }))
  expect(compatScore(many, new Set(['x', 'y1', 'y2', 'y3', 'y4'])).score).toBe(0)
})

test('filmstrip: one image per frame', async () => {
  const svg = filmstrip(['data:a', 'data:b', 'data:c', 'data:d'])
  expect(svg.match(/<image /g)?.length).toBe(4)
})

test('checkbox: ticked when on, empty when off, half when some', async () => {
  expect(checkbox(3, 3)).toBe('☑')
  expect(checkbox(0, 3)).toBe('☐')
  expect(checkbox(1, 3)).toBe('▣')
})
