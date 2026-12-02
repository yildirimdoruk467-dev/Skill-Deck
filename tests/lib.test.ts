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
  insideDir,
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

test('research: a non-YouTube video link is dropped, a YouTube one rebuilt from its id', async () => {
  const reply = parseResearch(
    '{"tr":"t","en":"e","url":"https://x.dev","videos":{"p:v":"https://vimeo.com/1","p:w":"https://youtu.be/abcdefghijk","p:x":"https://youtu.be/abcdefghijk"}}',
    ['p:v', 'p:w'],
  )
  expect(reply?.videos['p:v']).toBe(null)
  expect(reply?.videos['p:w']).toBe('https://www.youtube.com/watch?v=abcdefghijk')
  // Not asked for: a page cannot add videos to other skills.
  expect('p:x' in (reply?.videos ?? {})).toBe(false)
  expect(parseResearch('{"tr":"t","en":"e","url":"javascript:alert(1)"}')?.info.url).toBe(undefined)
  expect(youtubeId('https://www.youtube.com/watch?v=abcdefghijk&t=3')).toBe('abcdefghijk')
})

test('youtube id: only an https link on a YouTube host counts', async () => {
  expect(youtubeId('https://evil.example/youtube.com/watch?v=abcdefghijk')).toBe(undefined)
  expect(youtubeId('https://youtube.com.evil.example/watch?v=abcdefghijk')).toBe(undefined)
  expect(youtubeId('https://evil.example/?u=youtu.be/abcdefghijk')).toBe(undefined)
  expect(youtubeId('http://youtu.be/abcdefghijk')).toBe(undefined)
  expect(youtubeId('file:///youtu.be/abcdefghijk')).toBe(undefined)
  expect(youtubeId('https://www.youtube.com/shorts/abcdefghijk')).toBe('abcdefghijk')
  expect(youtubeId('https://youtu.be/abcdefghijk?t=4')).toBe('abcdefghijk')
})

test('video reply: fewer than 4 frames is refused', async () => {
  const dir = 'C:/Users/u/.claude/skill-deck/videos/a'
  expect(parseVideoReply(`{"frames":["${dir}/a.png","${dir}/b.png","${dir}/c.png"]}`, dir)).toBe(undefined)
  expect(parseVideoReply(`{"frames":["${dir}/a.png","${dir}/b.png","${dir}/c.png","${dir}/d.jpg"]}`, dir)?.frames.length).toBe(4)
})

test('video reply: frames and video outside the skill folder are dropped', async () => {
  const dir = 'C:/Users/u/.claude/skill-deck/videos/a'
  const inside = ['1', '2', '3', '4'].map(n => `"${dir}/f${n}.png"`).join(',')
  const reply = parseVideoReply(`{"frames":[${inside},"C:/Users/u/.ssh/id.png"],"video":"C:/Windows/x.mp4"}`, dir)
  expect(reply?.frames.length).toBe(4)
  expect(reply?.video).toBe(undefined)
  expect(parseVideoReply(`{"frames":[${inside}],"video":"${dir}/v.exe"}`, dir)?.video).toBe(undefined)
  expect(parseVideoReply(`{"frames":[${inside}],"video":"${dir}/v.mp4"}`, dir)?.video).toBe(`${dir}/v.mp4`)
})

test('inside dir: no parent steps, network shares or look-alike folders', async () => {
  const dir = 'C:\\Users\\u\\videos\\a'
  expect(insideDir('C:/Users/u/videos/a/f.png', dir)).toBe(true)
  expect(insideDir('c:\\users\\u\\videos\\a\\f.png', dir)).toBe(true)
  expect(insideDir('C:/Users/u/videos/a/../b/f.png', dir)).toBe(false)
  expect(insideDir('C:/Users/u/videos/ab/f.png', dir)).toBe(false)
  expect(insideDir('//server/share/f.png', '//server/share')).toBe(false)
  expect(insideDir('C:/Users/u/videos/a', dir)).toBe(false)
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
