import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { AutoPick, CompatPair, FrameSet, GroupInfo, GroupTag, Lang, Progress, SkillEntry, SkillSet, SkillTag } from '../types'
import type { GoldSameTask, GoldTask } from './gold'
import { GOLD_SAME, GOLD_TASKS } from './gold'
import { FRESH_SAME, FRESH_TASKS } from './fresh'
import { HOLDOUT_SAME, HOLDOUT_TASKS } from './holdout'
import type { EvalRow, EvalSame, EvalScore } from './lib'
import {
  withTwins,
  scoreEval,
  SETS_SYSTEM,
  contextSummary,
  costOf,
  formatTokens,
  lineCosts,
  offForSet,
  parseSets,
  setsPrompt,
  PICK_MODEL,
  PICK_SYSTEM,
  FINAL_SYSTEM,
  candidateText,
  finalPrompt,
  parseCandidates,
  AB_VARIANTS,
  LOOKALIKE_SYSTEM,
  PICK_CHOICES,
  PICK_MODELS,
  bump,
  costMultiple,
  gainText,
  mergeRuns,
  pickChoice,
  seldomUseful,
  type ModelAb,
  type PickChoice,
  type TokenMix,
  type UseCount,
  NOTE_SLICE,
  lookalikeAsk,
  listKey,
  lookalikePrompt,
  parseLookalikes,
  skillDetail,
  voteFinal,
  SAME_TASK_SYSTEM,
  catalogText,
  isCore,
  nextOff,
  offNote,
  parsePick,
  parseSameTask,
  pickPrompt,
  resolvePick,
  sameTaskPrompt,
  COMPAT_MODEL,
  COMPAT_SYSTEM,
  EXCERPT_CHARS,
  GROUP_TAG_SYSTEM,
  PHASES,
  RESEARCH_AGENT_MODEL,
  RESEARCH_AGENT_TYPE,
  WEB_TOOLS,
  TAG_BATCH,
  TAG_MODEL,
  TAG_SYSTEM,
  VIDEO_AGENT_MODEL,
  TAG_VERSION,
  checkbox,
  chunk,
  compatPrompt,
  compatScore,
  fallbackTag,
  filmstrip,
  filterListing,
  groupOfListed,
  groupTagPrompt,
  groupsKey,
  mimeOf,
  normalizeSkill,
  parseCompat,
  parseFrontmatter,
  parseGroupTags,
  parseListing,
  parseResearch,
  parseTags,
  parseVideoReply,
  pool,
  researchPrompt,
  t,
  tagPrompt,
  videoPrompt,
  youtubeFrameUrls,
  youtubeId,
  youtubeUrl,
} from './lib'

const PANE = 'skill-deck'
const COMMAND = 'skill-deck'
/** A subagent that has not reported after this long is given up on. */
const AGENT_TIMEOUT_MS = 20 * 60 * 1000
const AGENT_PREFIX = 'skill-deck:'

// Session values the drawing reads. The shape tags decline what an older
// version stored if a field changes.
const inventory = atom({ plugin: 'skill-deck', key: 'inventory' } as const, [] as SkillEntry[], { shape: 'inv-1' })
const tags = atom({ plugin: 'skill-deck', key: 'tags' } as const, {} as Record<string, SkillTag>, { shape: 'tags-1' })
const groups = atom({ plugin: 'skill-deck', key: 'groups' } as const, {} as Record<string, GroupInfo>, { shape: 'groups-1' })
const groupTags = atom({ plugin: 'skill-deck', key: 'groupTags' } as const, {} as Record<string, GroupTag>, { shape: 'gtags-1' })
const compat = atom({ plugin: 'skill-deck', key: 'compat' } as const, [] as CompatPair[], { shape: 'compat-1' })
const frames = atom({ plugin: 'skill-deck', key: 'frames' } as const, {} as Record<string, FrameSet>, { shape: 'frames-1' })
/** Which model shortlists skills in auto mode. */
const pickModel = atom({ plugin: 'skill-deck', key: 'pickModel' } as const, 'haiku' as PickChoice)
/** The last model A/B, for the panel's measured gains. */
const modelAb = atom({ plugin: 'skill-deck', key: 'modelAb' } as const, null as ModelAb | null, { shape: 'model-ab-1' })
/** Learning from use: per skill, picked / called / turned off after a pick. */
const usage = atom({ plugin: 'skill-deck', key: 'usage' } as const, {} as Record<string, UseCount>, { shape: 'usage-1' })
/** Per skill with look-alikes: when to choose it over them. */
const lookalikes = atom({ plugin: 'skill-deck', key: 'lookalikes' } as const, {} as Record<string, string>, { shape: 'lookalikes-1' })
const off =atom({ plugin: 'skill-deck', key: 'off' } as const, [] as string[])
const open = atom({ plugin: 'skill-deck', key: 'open' } as const, [] as string[])
const selected = atom({ plugin: 'skill-deck', key: 'selected' } as const, '')
const query = atom({ plugin: 'skill-deck', key: 'query' } as const, '')
const lang = atom({ plugin: 'skill-deck', key: 'lang' } as const, 'tr' as Lang)
const progress = atom({ plugin: 'skill-deck', key: 'progress' } as const, null as Progress | null)
const told = atom({ plugin: 'skill-deck', key: 'told' } as const, '')
const bandOpen = atom({ plugin: 'skill-deck', key: 'bandOpen' } as const, false)
/** Auto mode: the deck picks the skills for each new task. */
const auto = atom({ plugin: 'skill-deck', key: 'auto' } as const, true)
/** Skills the user turned on or off by hand; auto mode leaves them as they are. */
const manual = atom({ plugin: 'skill-deck', key: 'manual' } as const, [] as string[])
/** The user's own always-on choices, over the scan's mark. */
const coreEdits = atom({ plugin: 'skill-deck', key: 'coreEdits' } as const, {} as Record<string, boolean>)
const pick = atom({ plugin: 'skill-deck', key: 'pick' } as const, null as AutoPick | null)
const picking = atom({ plugin: 'skill-deck', key: 'picking' } as const, false)
/** The skill whose sample-video button waits for the user's confirmation. */
const videoAsk = atom({ plugin: 'skill-deck', key: 'videoAsk' } as const, '')
const sets = atom({ plugin: 'skill-deck', key: 'sets' } as const, [] as SkillSet[], { shape: 'sets-1' })
const setName = atom({ plugin: 'skill-deck', key: 'setName' } as const, '')
/** Tokens each skill's line of the listing costs. */
const costs = atom({ plugin: 'skill-deck', key: 'costs' } as const, {} as Record<string, number>, { shape: 'costs-1' })

// Keys in `$.store`, kept across sessions.
const STORE = {
  tags: 'tags-1',
  groups: 'groups-1',
  groupTags: 'grouptags-1',
  compat: 'compat-1',
  lookalikes: 'lookalikes-1',
  pickModel: 'pick-model',
  modelAb: 'model-ab-1',
  usage: 'usage-1',
  frames: 'frames-1',
  lang: 'lang',
  listing: 'listing',
  researched: 'researched-1',
  videoTried: 'video-tried-1',
  auto: 'auto',
  coreEdits: 'core-edits-1',
  sets: 'sets-1',
  setsSuggested: 'sets-suggested-1',
} as const

// Module variables start over on a reload; nothing here must outlive one.
let scanning: Promise<void> | undefined
let rescanWanted = false
const waiting = new Map<string, (text: string) => void>()
const early = new Map<string, string>()
/** group name -> GitHub repository of its marketplace, for the research step. */
let repos: Record<string, string> = {}

const slash = (path: string) => path.replace(/\\/g, '/').replace(/\/+$/, '')
const safeName = (id: string) => id.replace(/[^A-Za-z0-9_-]+/g, '_')

async function storeGet<T>($: any, key: string, fallback: T): Promise<T> {
  try {
    const value = await $.store.get(key)

    return (value ?? fallback) as T
  } catch {
    return fallback
  }
}

async function readJson<T>($: any, path: string): Promise<T | undefined> {
  try {
    return JSON.parse(await $.fs.read(path)) as T
  } catch {
    return undefined
  }
}

async function home($: any): Promise<string> {
  return slash((await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME')) ?? '')
}

// ---------------------------------------------------------------- finding skills

type PluginRecord = { installPath: string }
type Installed = { plugins?: Record<string, PluginRecord | PluginRecord[]> }
type Marketplaces = Record<string, { source?: { repo?: string } }>
type Settings = { enabledPlugins?: Record<string, boolean> }

async function skillsIn($: any, dir: string, group: string, prefix: string): Promise<SkillEntry[]> {
  let entries: { name: string; kind: string }[]
  try {
    entries = await $.fs.list(dir)
  } catch {
    return []
  }
  const out: SkillEntry[] = []
  for (const entry of entries) {
    if (entry.kind !== 'dir') continue
    const path = `${dir}/${entry.name}/SKILL.md`
    try {
      const stat = await $.fs.stat(path)
      const head = await $.fs.read(path, { as: 'text', length: 4000 })
      const fm = parseFrontmatter(head)
      const name = fm.name || entry.name
      out.push({
        id: prefix ? `${prefix}:${name}` : name,
        group,
        path,
        description: fm.description.slice(0, 400),
        stamp: `${TAG_VERSION}|${stat.size}:${Math.round(stat.mtimeMs)}`,
      })
    } catch {
      // a folder without SKILL.md is not a skill
    }
  }

  return out
}

async function findSkills($: any): Promise<SkillEntry[]> {
  const root = await home($)
  const claude = `${root}/.claude`
  const installed = (await readJson<Installed>($, `${claude}/plugins/installed_plugins.json`))?.plugins ?? {}
  const enabled = (await readJson<Settings>($, `${claude}/settings.json`))?.enabledPlugins ?? {}
  const markets = (await readJson<Marketplaces>($, `${claude}/plugins/known_marketplaces.json`)) ?? {}

  const found: SkillEntry[] = []
  const nextRepos: Record<string, string> = {}
  for (const [key, value] of Object.entries(installed)) {
    if (enabled[key] === false) continue
    const record = Array.isArray(value) ? value[0] : value
    if (!record?.installPath) continue
    const [name = key, market] = key.split('@')
    const repo = market ? markets[market]?.source?.repo : undefined
    if (repo) nextRepos[name] = repo
    found.push(...(await skillsIn($, `${slash(record.installPath)}/skills`, name, name)))
  }
  repos = nextRepos
  found.push(...(await skillsIn($, `${claude}/skills`, 'personal', '')))
  const cwd = slash(await $.session.cwd())
  if (cwd && cwd !== root) found.push(...(await skillsIn($, `${cwd}/.claude/skills`, 'project', '')))

  // What the engine lists but no file here claims: built-ins, synced skills.
  const known = new Set(found.map(s => s.id))
  const listing = await storeGet<string>($, STORE.listing, '')
  for (const listed of parseListing(listing)) {
    if (known.has(listed.id)) continue
    known.add(listed.id)
    found.push({
      id: listed.id,
      group: groupOfListed(listed.id),
      path: '',
      description: listed.description.slice(0, 400),
      stamp: `${TAG_VERSION}|listed:${listed.description.length}`,
    })
  }

  return found.sort((a, b) => a.group.localeCompare(b.group) || a.id.localeCompare(b.id))
}

// ---------------------------------------------------------------- subagents

/** Research agents in flight: the tool.call hook lets them use only the web tools. */
const webOnly = new Set<string>()

async function runAgent(
  $: any,
  prompt: string,
  description: string,
  model: string,
  subagentType = 'general-purpose',
): Promise<string | undefined> {
  const spawned = await $.agent.spawn({ prompt, description: `${AGENT_PREFIX} ${description}`, subagentType, model })
  if (spawned.deny || !spawned.agentId) return undefined
  const id: string = spawned.agentId
  // Kept for the session: an agent given up on may still be running.
  if (subagentType === RESEARCH_AGENT_TYPE) webOnly.add(id)

  return waitReport($, id)
}

async function waitReport($: any, id: string): Promise<string | undefined> {
  const already = early.get(id)
  if (already !== undefined) {
    early.delete(id)

    return already
  }
  const report = new Promise<string>(resolve => waiting.set(id, resolve))
  const timeout = $.clock.sleep(AGENT_TIMEOUT_MS).then(() => undefined)
  const text = await Promise.race([report, timeout])
  waiting.delete(id)

  return text
}

// ---------------------------------------------------------------- the scan

async function setProgress($: any, phase: string, done: number, total: number) {
  await update($, progress, () => ({ phase, done, total }))
}

async function tagAll($: any, list: SkillEntry[]) {
  const known = await read($, tags)
  const todo = list.filter(s => known[s.id]?.stamp !== s.stamp)
  if (todo.length === 0) return
  const batches = chunk(todo, TAG_BATCH)
  let done = 0
  await setProgress($, 'tagging', 0, todo.length)
  await pool(batches, 3, async batch => {
    const withText: { entry: SkillEntry; excerpt: string }[] = []
    for (const entry of batch) {
      let excerpt = ''
      if (entry.path) {
        try {
          const text = await $.fs.read(entry.path, { as: 'text', length: EXCERPT_CHARS + 2000 })
          excerpt = parseFrontmatter(text).body.slice(0, EXCERPT_CHARS)
        } catch {
          excerpt = ''
        }
      }
      withText.push({ entry, excerpt })
    }
    const reply = await $.model.complete({
      model: TAG_MODEL,
      system: TAG_SYSTEM,
      prompt: tagPrompt(withText),
      maxTokens: 7000,
      effort: 'low',
      timeoutMs: 120_000,
    })
    const parsed = reply.isAnswered ? parseTags(reply.text, batch) : {}
    for (const entry of batch) parsed[entry.id] ??= fallbackTag(entry)
    const next = await update($, tags, all => ({ ...all, ...parsed }))
    await $.store.set(STORE.tags, next)
    done += batch.length
    await setProgress($, 'tagging', done, todo.length)
  })
}

/** One short best-at label per plugin, from its skills' tags: a single cheap call. */
async function groupTagAll($: any, list: SkillEntry[]) {
  const have = await read($, groupTags)
  const names = [...new Set(list.map(s => s.group))].filter(g => !have[g])
  if (names.length === 0) return
  const tagMap = await read($, tags)
  const info = await read($, groups)
  const summary = names.map(group => ({
    group,
    info: info[group],
    labels: list.filter(s => s.group === group).map(s => tagMap[s.id]?.en ?? s.id),
  }))
  const reply = await $.model.complete({
    model: TAG_MODEL,
    system: GROUP_TAG_SYSTEM,
    prompt: groupTagPrompt(summary),
    maxTokens: 4000,
    effort: 'low',
    timeoutMs: 120_000,
  })
  if (!reply.isAnswered) return
  const parsed = parseGroupTags(reply.text, new Set(names))
  const next = await update($, groupTags, all => ({ ...all, ...parsed }))
  await $.store.set(STORE.groupTags, next)
}

async function researchAll($: any, list: SkillEntry[]) {
  const researched = await storeGet<string[]>($, STORE.researched, [])
  const pluginGroups = [...new Set(list.filter(s => s.path && s.group !== 'personal' && s.group !== 'project').map(s => s.group))]
  const todo = pluginGroups.filter(g => !researched.includes(g))
  if (todo.length === 0) return
  const tagMap = await read($, tags)
  let done = 0
  await setProgress($, 'research', 0, todo.length)
  await pool(todo, 2, async group => {
    const videoSkills = list.filter(s => s.group === group && tagMap[s.id]?.isVideo).map(s => s.id)
    const text = await runAgent(
      $,
      researchPrompt(group, repos[group], videoSkills),
      `research ${group}`,
      RESEARCH_AGENT_MODEL,
      RESEARCH_AGENT_TYPE,
    )
    const reply = text ? parseResearch(text, videoSkills) : undefined
    if (reply) {
      const nextGroups = await update($, groups, all => ({ ...all, [group]: reply.info }))
      await $.store.set(STORE.groups, nextGroups)
      for (const [id, url] of Object.entries(reply.videos)) {
        if (url) await saveYoutubeFrames($, id, url)
      }
    }
    // Marked even when it failed, so a dead link is not searched every session.
    const marked = await storeGet<string[]>($, STORE.researched, [])
    await $.store.set(STORE.researched, [...new Set([...marked, group])])
    done += 1
    await setProgress($, 'research', done, todo.length)
  })
}

/** A frame small enough that four of them fit in one Svg (the pane caps its source at 128 KiB). */
const FRAME_MAX = 16_000

const THUMB_SCRIPT = [
  '$b=[Console]::In.ReadToEnd().Trim()',
  'Add-Type -AssemblyName System.Drawing',
  '$ms=New-Object IO.MemoryStream(,[Convert]::FromBase64String($b))',
  '$src=[Drawing.Image]::FromStream($ms)',
  '$bmp=New-Object Drawing.Bitmap 128,72',
  '$g=[Drawing.Graphics]::FromImage($bmp)',
  "$g.InterpolationMode='HighQualityBicubic'",
  '$g.DrawImage($src,0,0,128,72)',
  "$enc=[Drawing.Imaging.ImageCodecInfo]::GetImageEncoders()|Where-Object{$_.MimeType -eq 'image/jpeg'}",
  '$p=New-Object Drawing.Imaging.EncoderParameters 1',
  '$p.Param[0]=New-Object Drawing.Imaging.EncoderParameter([Drawing.Imaging.Encoder]::Quality,[long]70)',
  '$out=New-Object IO.MemoryStream',
  '$bmp.Save($out,$enc,$p)',
  '[Convert]::ToBase64String($out.ToArray())',
].join(';')

/** Shrinks one data-URI frame to a 128x72 JPEG; undefined when it cannot be made small. */
async function thumb($: any, uri: string): Promise<string | undefined> {
  if (uri.length <= FRAME_MAX) return uri
  const base64 = uri.slice(uri.indexOf(',') + 1)
  try {
    const ran = await $.process.run(['powershell', '-NoProfile', '-NonInteractive', '-Command', THUMB_SCRIPT], {
      stdin: base64,
      timeoutMs: 30_000,
    })
    const out = String(ran.stdout ?? '').trim()
    if (ran.exitCode === 0 && out.length > 200 && out.length <= FRAME_MAX) return `data:image/jpeg;base64,${out}`
  } catch {
    // no PowerShell here
  }

  return undefined
}

async function thumbs($: any, uris: readonly string[]): Promise<string[]> {
  const out: string[] = []
  for (const uri of uris) {
    const small = await thumb($, uri)
    if (small) out.push(small)
  }

  return out
}

/** Frames stored before thumbnails existed are shrunk once. */
async function shrinkStoredFrames($: any) {
  const all = await read($, frames)
  for (const [id, set] of Object.entries(all)) {
    if (!set.frames.some(f => f.length > FRAME_MAX)) continue
    const small = await thumbs($, set.frames.slice(0, 4))
    await saveFrames($, id, small.length >= 4 ? { ...set, frames: small } : { status: 'none', frames: [], url: set.url })
  }
}

async function saveFrames($: any, id: string, set: FrameSet) {
  const next = await update($, frames, all => ({ ...all, [id]: set }))
  await $.store.set(STORE.frames, next)
}

async function saveYoutubeFrames($: any, id: string, url: string): Promise<boolean> {
  const video = youtubeId(url)
  if (!video) return false
  const dir = `${await home($)}/.claude/skill-deck/frames/${safeName(id)}`
  const images: string[] = []
  for (const [i, frameUrl] of youtubeFrameUrls(video).entries()) {
    const file = `${dir}/yt${i + 1}.jpg`
    const ran = await $.process.run(['curl', '-sfL', '--create-dirs', '-o', file, frameUrl], { timeoutMs: 30_000 })
    if (ran.exitCode !== 0) continue
    try {
      const bytes = await $.fs.read(file, { as: 'bytes' })
      // YouTube answers a missing still with a tiny grey placeholder.
      if (bytes.base64.length > 2000) images.push(`data:image/jpeg;base64,${bytes.base64}`)
    } catch {
      // skip this frame
    }
  }
  const small = await thumbs($, images)
  if (small.length < 4) return false
  await saveFrames($, id, { status: 'found', frames: small, url })

  return true
}

/**
 * The link the panel may open for an example: a YouTube link rebuilt from its
 * id, or a made video inside Skill Deck's own videos folder. Older stored
 * values that pass neither check get no link.
 */
function safeExampleUrl(example: FrameSet): string | undefined {
  if (!example.url) return undefined
  if (example.status === 'found') {
    const id = youtubeId(example.url)

    return id ? youtubeUrl(id) : undefined
  }
  const path = example.url.replace(/^file:\/\/\/?/, '')

  return /\/\.claude\/skill-deck\/videos\/[^/]+\/[^/]+\.(mp4|webm|mov)$/i.test(path) && !path.split('/').includes('..') ? example.url : undefined
}

/** The skill whose sample video is being made, so the panel shows it and a second press waits. */
let videoBusy = ''

/**
 * Makes one sample video, only when the user asked for it in the panel and
 * confirmed: the agent runs a third-party skill on this computer. Its frames
 * and video are read only from the skill's own folder.
 */
async function makeVideo($: any, id: string) {
  if (videoBusy) return
  const entry = (await read($, inventory)).find(s => s.id === id)
  const tag = (await read($, tags))[id]
  // A paid skill only gets an example found online, never one made here.
  if (!entry || !tag?.isVideo || tag.isPaid === true) return
  videoBusy = id
  await setProgress($, 'video', 0, 1)
  try {
    const dir = `${slash(await home($))}/.claude/skill-deck/videos/${safeName(entry.id)}`
    const text = await runAgent($, videoPrompt(entry.id, dir), `sample video ${entry.id}`, VIDEO_AGENT_MODEL)
    const reply = text ? parseVideoReply(text, dir) : undefined
    const images: string[] = []
    for (const path of reply?.frames.slice(0, 6) ?? []) {
      try {
        const bytes = await $.fs.read(path, { as: 'bytes' })
        if (bytes.base64.length < 120_000) images.push(`data:${mimeOf(path)};base64,${bytes.base64}`)
      } catch {
        // skip this frame
      }
    }
    const url = reply?.video ? `file:///${slash(reply.video).replace(/^\//, '')}` : undefined
    const small = await thumbs($, images.slice(0, 4))
    await saveFrames($, entry.id, small.length >= 4 ? { status: 'made', frames: small, url } : { status: 'none', frames: [] })
  } finally {
    videoBusy = ''
    // A running scan keeps showing its own progress.
    if (!scanning) await update($, progress, () => null)
  }
}

async function compatAll($: any, list: SkillEntry[]) {
  const names = [...new Set(list.map(s => s.group))]
  const key = groupsKey(names)
  const stored = await storeGet<{ key: string; pairs: CompatPair[] } | null>($, STORE.compat, null)
  if (stored?.key === key) return
  await setProgress($, 'compat', 0, 1)
  const tagMap = await read($, tags)
  const info = await read($, groups)
  const summary = names.map(group => {
    const members = list.filter(s => s.group === group)

    return { group, info: info[group], count: members.length, labels: members.map(s => tagMap[s.id]?.en ?? s.id) }
  })
  const reply = await $.model.complete({
    model: COMPAT_MODEL,
    system: COMPAT_SYSTEM,
    prompt: compatPrompt(summary),
    maxTokens: 6000,
    effort: 'low',
    timeoutMs: 180_000,
  })
  if (!reply.isAnswered) return
  const pairs = parseCompat(reply.text, new Set(names))
  await update($, compat, () => pairs)
  await $.store.set(STORE.compat, { key, pairs })
}

/**
 * Once per skill list: Sonnet reads the whole catalog, finds skills a picker
 * could confuse and writes for each when to choose it over its look-alikes.
 * The notes ride in the cached catalog, so picks cost no extra call.
 */
async function lookalikeAll($: any, list: SkillEntry[]) {
  const tagMap = await read($, tags)
  if (!isReady(list, tagMap)) return
  const key = listKey(list)
  const stored = await storeGet<{ key: string; notes: Record<string, string> } | null>($, STORE.lookalikes, null)
  if (stored?.key === key) return
  const known = new Set(list.map(s => s.id))
  const catalog = lookalikePrompt(list, tagMap)
  const slices = chunk(list.map(s => s.id), NOTE_SLICE)
  const notes: Record<string, string> = {}
  let failed = 0
  let done = 0
  await setProgress($, 'lookalike', 0, slices.length)
  // Every call reads the whole catalog (cached) and writes notes for one slice of it.
  const run = async (ids: string[]) => {
    const reply = await $.model
      .complete({
        model: COMPAT_MODEL,
        system: LOOKALIKE_SYSTEM,
        prompt: [{ text: catalog, cache: true }, { text: lookalikeAsk(ids) }],
        maxTokens: 12_000,
        effort: 'low',
        timeoutMs: 300_000,
      })
      .catch(() => undefined)
    if (reply?.isAnswered) Object.assign(notes, parseLookalikes(reply.text, known))
    else failed += 1
    done += 1
    await setProgress($, 'lookalike', done, slices.length)
  }
  if (slices[0]) await run(slices[0])
  await pool(slices.slice(1), 3, run)
  $.ui.log(`skill-deck: ${Object.keys(notes).length} look-alike notes, ${failed}/${slices.length} calls failed`)
  if (Object.keys(notes).length === 0) return
  await update($, lookalikes, () => notes)
  // Kept without the key when a call failed, so the next scan writes them again.
  await $.store.set(STORE.lookalikes, { key: failed === 0 ? key : '', notes })
}

/** Once, after tagging: Haiku proposes a few named sets from the tags. */
async function suggestSets($: any, list: SkillEntry[]) {
  if (await storeGet<boolean>($, STORE.setsSuggested, false)) return
  const tagMap = await read($, tags)
  if (list.length === 0 || list.filter(s => tagMap[s.id]).length < list.length / 2) return
  await setProgress($, 'sets', 0, 1)
  const reply = await $.model.complete({
    model: TAG_MODEL,
    system: SETS_SYSTEM,
    prompt: setsPrompt(list, tagMap),
    maxTokens: 4000,
    effort: 'low',
    timeoutMs: 120_000,
  })
  if (!reply.isAnswered) return
  const found = parseSets(reply.text, new Set(list.map(s => s.id)), Date.now().toString(36))
  if (found.length === 0) return
  const next = await update($, sets, now => [...now, ...found])
  await $.store.set(STORE.sets, next)
  await $.store.set(STORE.setsSuggested, true)
}

async function scan($: any) {
  await setProgress($, 'inventory', 0, 1)
  // The inventory first: auto mode and the eval wait on it, frames do not.
  const list = await findSkills($)
  await update($, inventory, () => list)
  await shrinkStoredFrames($)
  await tagAll($, list)
  await groupTagAll($, list)
  await suggestSets($, list)
  await researchAll($, list)
  await compatAll($, list)
  // Notes cost Sonnet calls whenever a skill changes; written only while auto mode uses them.
  if (NOTES_DEFAULT) await lookalikeAll($, list)
}

/** Starts a scan of whatever is new, or queues one behind a running scan. */
function startScan($: any) {
  if (scanning) {
    rescanWanted = true

    return
  }
  scanning = (async () => {
    try {
      do {
        rescanWanted = false
        await scan($)
      } while (rescanWanted)
    } catch (error) {
      $.ui.log(`skill-deck: scan stopped: ${String(error).slice(0, 300)}`)
    } finally {
      scanning = undefined
      await update($, progress, () => null)
    }
  })()
}

// ---------------------------------------------------------------- auto mode

/** Prompts a person sent: typed here, from the desktop app or an SDK host. */
const PERSON_ORIGINS = new Set(['composer', 'bridge', 'sdk'])

function wantsPick(e: any): boolean {
  if (e.command || e.isMeta) return false
  const kind = e.origin?.kind
  if (kind && !PERSON_ORIGINS.has(kind)) return false

  return String(e.text ?? '').trim().length >= 3
}

/**
 * Picks the skills for the task in `text` when it is a new task: Haiku first
 * checks whether the task changed, then reads the catalog and picks.
 * Any failure leaves the skills as they are.
 */
/** Tokens a reply spent, summed by the eval. */
type Spent = { input: number; cacheRead: number; cacheWrite: number; output: number }

function addUsage(spent: Spent | undefined, reply: any) {
  const u = reply?.usage
  if (!spent || !u) return
  spent.input += u.input_tokens ?? 0
  spent.cacheRead += u.cache_read_input_tokens ?? 0
  spent.cacheWrite += u.cache_creation_input_tokens ?? 0
  spent.output += u.output_tokens ?? 0
}

function isReady(list: readonly SkillEntry[], tagMap: Readonly<Record<string, SkillTag>>): boolean {
  return list.length > 0 && list.filter(s => tagMap[s.id]).length >= list.length / 2
}

/** Haiku's verdict on whether `text` continues `task`; undefined when it gave none. */
async function askSame($: any, task: string, text: string, spent?: Spent): Promise<boolean | undefined> {
  const check = await $.model.complete({
    model: PICK_MODEL,
    system: SAME_TASK_SYSTEM,
    prompt: sameTaskPrompt(task, text),
    maxTokens: 300,
    effort: 'low',
    timeoutMs: 20_000,
  })
  addUsage(spent, check)

  return check.isAnswered ? parseSameTask(check.text)?.same : undefined
}

/** Each candidate's own SKILL.md words for stage two; built-ins keep their listed line. */
async function candidateDetails($: any, candidates: readonly SkillEntry[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  await Promise.all(
    candidates.map(async s => {
      if (!s.path) return
      try {
        const fm = parseFrontmatter(await $.fs.read(s.path, { as: 'text', length: 12_000 }))
        out[s.id] = skillDetail(fm.description || s.description, fm.body)
      } catch {
        // an unreadable file keeps the short description
      }
    }),
  )

  return out
}

type Found = { task: string; all: string[]; strong: string[]; drop: string[] }
type FinalOptions = { long: boolean; votes: 1 | 2 }
type Final = { task: string; picked: string[]; drop: string[] }

/**
 * Auto mode's final choice: none, stage one's strong fits stand. The A/B run
 * of 2026-12-01 (100 held-out tasks) put stage one alone ahead of every
 * stage-two variant: hit 99%, recall 99%, precision 84.5%, 2.9 s, against at
 * best 97%, 97%, 83.5%, 5.9 s; stage two threw away right picks. The variants
 * stay for `/skill-deck eval ab`.
 */
const FINAL_DEFAULT: FinalOptions | null = null

/**
 * Whether auto mode's catalog carries the look-alike notes, and whether the
 * scan writes them. Off: the A/B of 2026-12-01 (235 notes, each variant run
 * twice) gave precision about +1 point and hit and recall about -0.5, all within
 * run-to-run noise, at 0.3 s more per pick.
 */
const NOTES_DEFAULT = false

/** What the catalog carries besides the tags, and which model reads it. */
type CatalogInput = { notes: Readonly<Record<string, string>>; seldom: ReadonlySet<string>; model: string }

/** Stage one: the picker model (Haiku unless the panel says otherwise) shortlists from the cached catalog. */
async function shortlist(
  $: any,
  text: string,
  list: readonly SkillEntry[],
  tagMap: Readonly<Record<string, SkillTag>>,
  core: readonly string[],
  pairs: readonly CompatPair[],
  input: CatalogInput,
  spent?: Spent,
): Promise<Found | undefined> {
  const reply = await $.model.complete({
    model: input.model,
    system: PICK_SYSTEM,
    // The catalog opens the prompt and is cached, so later picks read it cheaply.
    prompt: [{ text: catalogText(list, tagMap, input.notes, input.seldom), cache: true }, { text: pickPrompt(text, core, pairs) }],
    // Sonnet and Opus think before they answer; the room keeps the JSON whole.
    maxTokens: 8000,
    effort: 'low',
    timeoutMs: 60_000,
  })
  addUsage(spent, reply)
  if (!reply.isAnswered) return undefined

  return parseCandidates(reply.text, new Set(list.map(s => s.id)))
}

/**
 * Stage two: Haiku keeps the best candidate per part of the task. With
 * `long` it reads each candidate's own SKILL.md words; with two votes the
 * second sees the candidates in reverse and only skills both kept stay, so a
 * pick that only came from its place in the list falls away. One candidate
 * or none leaves nothing to compare; failed choices fall back to stage one's strong fits.
 */
async function finalChoice(
  $: any,
  text: string,
  found: Found,
  input: {
    list: readonly SkillEntry[]
    tagMap: Readonly<Record<string, SkillTag>>
    core: readonly string[]
    pairs: readonly CompatPair[]
    options: FinalOptions | null
    details?: Record<string, string>
  },
  spent?: Spent,
): Promise<Final> {
  const fallback: Final = { task: found.task, picked: found.strong.length > 0 ? found.strong : found.all, drop: found.drop }
  const options = input.options
  if (!options || found.all.length <= 1) return fallback
  const byId = new Map(input.list.map(s => [s.id, s]))
  const candidates = found.all.map(id => byId.get(id)).filter((s): s is SkillEntry => s !== undefined)
  const details = options.long ? (input.details ?? (await candidateDetails($, candidates))) : {}
  const known = new Set([...found.all, ...input.core])
  const vote = async (order: readonly SkillEntry[]) => {
    const final = await $.model
      .complete({
        model: PICK_MODEL,
        system: FINAL_SYSTEM,
        prompt: finalPrompt(text, found.task, candidateText(order, input.tagMap, details), input.core, input.pairs),
        maxTokens: 2000,
        effort: 'low',
        timeoutMs: 45_000,
      })
      .catch(() => undefined)
    addUsage(spent, final)
    const chosen = final?.isAnswered ? parsePick(final.text, known) : undefined

    return chosen ? { ...chosen, skills: chosen.skills.filter(id => found.all.includes(id)) } : undefined
  }
  const votes = options.votes === 2 ? [vote(candidates), vote([...candidates].reverse())] : [vote(candidates)]
  const [first, second] = await Promise.all(votes)
  const agreed = voteFinal(first, second)
  if (!agreed) return fallback

  return { task: agreed.task || found.task, picked: agreed.skills, drop: agreed.drop }
}

/** The picked skills with their twins, resolved against always-on and clashes. */
function settle(list: readonly SkillEntry[], final: Final, core: readonly string[], pairs: readonly CompatPair[]) {
  const groupById = new Map(list.map(s => [s.id, s.group]))
  const matched = withTwins(final.picked, list.map(s => s.id))
  // A skill the final choice kept for this task is never dropped for a clash:
  // only the always-on side yields. Dropping a kept skill lost right picks.
  const yields = final.drop.filter(id => !matched.includes(id))
  const on = resolvePick({ matched, core, drop: yields, pairs, groupOf: id => groupById.get(id) ?? id })

  return { matched, on }
}

/** The skills for a task: stage one's shortlist and, when FINAL_DEFAULT asks, stage two's choice, settled. */
async function choose(
  $: any,
  text: string,
  list: readonly SkillEntry[],
  tagMap: Readonly<Record<string, SkillTag>>,
  spent?: Spent,
): Promise<{ task: string; matched: string[]; on: string[] } | undefined> {
  const edits = await read($, coreEdits)
  const core = list.filter(s => isCore(s.id, tagMap[s.id], edits)).map(s => s.id)
  const pairs = await read($, compat)
  const input: CatalogInput = {
    notes: NOTES_DEFAULT ? await read($, lookalikes) : {},
    seldom: seldomUseful(await read($, usage)),
    model: PICK_MODELS[await read($, pickModel)].model,
  }
  const found = await shortlist($, text, list, tagMap, core, pairs, input, spent)
  if (!found) return undefined
  const final = await finalChoice($, text, found, { list, tagMap, core, pairs, options: FINAL_DEFAULT }, spent)

  return { task: final.task, ...settle(list, final, core, pairs) }
}

/**
 * The inventory, found now when the session's scan has not filled it yet:
 * it is not kept across sessions, and a prompt can come before the scan.
 */
async function ensureInventory($: any): Promise<SkillEntry[]> {
  const list = await read($, inventory)
  if (list.length > 0) return list
  let found: SkillEntry[]
  try {
    found = await findSkills($)
  } catch {
    return list
  }
  await update($, inventory, () => found)

  return found
}

/** Changes the use counts and keeps them across sessions. Counting never stops a pick or a toggle. */
async function saveUsage($: any, change: (now: Record<string, UseCount>) => Record<string, UseCount>) {
  try {
    const next = await update($, usage, change)
    await $.store.set(STORE.usage, next)
  } catch {
    // the counts are a nicety
  }
}

async function autoPick($: any, text: string) {
  const list = await ensureInventory($)
  const tagMap = await read($, tags)
  // Before the first scan has tagged most skills there is nothing to pick from.
  if (!isReady(list, tagMap)) return
  const current = await read($, pick)
  if (current?.task) {
    const same = await askSame($, current.task, text)
    if (same !== false) return
  }
  await update($, picking, () => true)
  try {
    const chosen = await choose($, text, list, tagMap)
    if (!chosen) return
    const ids = list.map(s => s.id)
    const on = chosen.on
    // Learning from use: what auto mode turned on for this task.
    if (chosen.matched.length > 0) await saveUsage($, now => bump(now, chosen.matched, 'picked'))
    const nextList = nextOff(ids, on, await read($, manual), await read($, off))
    await update($, off, () => nextList)
    await update($, pick, () => ({ task: chosen.task || text.trim().slice(0, 120), on }))
    $.ui.toast(`${t(await read($, lang), 'newPick')}: ${ids.length - nextList.length}`)
  } finally {
    await update($, picking, () => false)
  }
}

let evaluating = false

/** One set's run: every task through the pick, every pair through the task check. */
async function runSet(
  $: any,
  tasks: readonly GoldTask[],
  pairs: readonly GoldSameTask[],
  ctx: { list: SkillEntry[]; tagMap: Record<string, SkillTag>; spent: Spent; tick: () => Promise<void> },
) {
  const all = ctx.list.map(s => s.id)
  const ids = new Set(all)
  const usable = tasks
    .map(task => ({ ...task, gold: task.gold.filter(id => ids.has(id)), ok: task.ok?.filter(id => ids.has(id)) }))
    .filter(task => task.gold.length > 0)
  const rows: EvalRow[] = []
  const same: EvalSame[] = []
  const runTask = async (task: (typeof usable)[number]) => {
    const started = Date.now()
    const chosen = await choose($, task.text, ctx.list, ctx.tagMap, ctx.spent).catch(() => undefined)
    // A copy of an acceptable skill is acceptable too.
    const ok = task.ok ? withTwins([...task.gold, ...task.ok], all) : undefined
    rows.push({ text: task.text, gold: task.gold, ok, matched: chosen?.matched ?? [], on: chosen?.on ?? [], ms: Date.now() - started, isAnswered: Boolean(chosen) })
    await ctx.tick()
  }
  // The first pick writes the catalog to the cache; the rest read it.
  if (usable[0]) await runTask(usable[0])
  await pool(usable.slice(1), 3, runTask)
  await pool(pairs, 3, async pair => {
    const got = await askSame($, pair.task, pair.message, ctx.spent).catch(() => undefined)
    same.push({ expected: pair.same, got })
    await ctx.tick()
  })

  return { score: scoreEval(rows, same), rows, same }
}

/**
 * Runs the sets through the same pick code auto mode uses, changing no
 * skill: the hand-written tuning set, and two held-out sets a separate model wrote,
 * which no change is tuned against (the newer one was written after the
 * older one's misses had been read). Writes ~/.claude/skill-deck/eval-<date>.json.
 */
async function runEval($: any): Promise<void> {
  const list = await read($, inventory)
  const tagMap = await read($, tags)
  const spent: Spent = { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 }
  const total =
    GOLD_TASKS.length + GOLD_SAME.length + HOLDOUT_TASKS.length + HOLDOUT_SAME.length + FRESH_TASKS.length + FRESH_SAME.length
  let done = 0
  await setProgress($, 'eval', 0, total)
  const tick = async () => {
    done += 1
    await setProgress($, 'eval', done, total)
  }
  const ctx = { list, tagMap, spent, tick }
  const tuning = await runSet($, GOLD_TASKS, GOLD_SAME, ctx)
  const holdout = await runSet($, HOLDOUT_TASKS, HOLDOUT_SAME, ctx)
  const fresh = await runSet($, FRESH_TASKS, FRESH_SAME, ctx)
  const date = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
  const path = `${await home($)}/.claude/skill-deck/eval-${date}.json`
  await $.fs.write(path, JSON.stringify({ date, skills: list.length, spent, fresh, holdout, tuning, score: fresh.score }, null, 2))
  const pct = (n: number) => `%${Math.round(n * 100)}`
  const line = (h: EvalScore) => `${pct(h.hitRate)} · ${pct(h.recall)} · ${h.precision >= 0 ? pct(h.precision) : '-'} · ${h.avgMatched}`
  // The new held-out set first: the older one has been read while tuning.
  $.ui.toast(`${t(await read($, lang), 'evalDone')}: ${line(fresh.score)} (eski set: ${line(holdout.score)})`)
  $.ui.log(`skill-deck: eval written to ${path}`)
}

/**
 * The model A/B: every task of the newer held-out set is shortlisted by
 * Haiku, Sonnet and Opus, each twice, so a gain can be told from chance.
 * Writes ~/.claude/skill-deck/eval-ab-<date>.json and keeps each model's
 * merged result for the panel.
 */
async function runAb($: any): Promise<void> {
  const list = await read($, inventory)
  const tagMap = await read($, tags)
  const edits = await read($, coreEdits)
  const core = list.filter(s => isCore(s.id, tagMap[s.id], edits)).map(s => s.id)
  const pairs = await read($, compat)
  const seldom = seldomUseful(await read($, usage))
  const all = list.map(s => s.id)
  const known = new Set(all)
  const usable = FRESH_TASKS.map(task => ({ ...task, gold: task.gold.filter(id => known.has(id)), ok: task.ok?.filter(id => known.has(id)) })).filter(
    task => task.gold.length > 0,
  )
  const runs = AB_VARIANTS.map(v => ({ ...v, spent: { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 } as Spent, rows: [] as EvalRow[] }))
  let done = 0
  await setProgress($, 'eval', 0, usable.length)
  const runTask = async (task: (typeof usable)[number]) => {
    const ok = task.ok ? withTwins([...task.gold, ...task.ok], all) : undefined
    for (const run of runs) {
      const started = Date.now()
      const input: CatalogInput = { notes: {}, seldom, model: PICK_MODELS[run.choice].model }
      const found = await shortlist($, task.text, list, tagMap, core, pairs, input, run.spent).catch(() => undefined)
      const settled = found
        ? settle(list, await finalChoice($, task.text, found, { list, tagMap, core, pairs, options: null }, run.spent), core, pairs)
        : undefined
      run.rows.push({ text: task.text, gold: task.gold, ok, matched: settled?.matched ?? [], on: settled?.on ?? [], ms: Date.now() - started, isAnswered: Boolean(found) })
    }
    done += 1
    await setProgress($, 'eval', done, usable.length)
  }
  // The first task writes each model's catalog to its cache; the rest read it.
  if (usable[0]) await runTask(usable[0])
  await pool(usable.slice(1), 3, runTask)
  const scored = runs.map(run => ({ ...run, score: scoreEval(run.rows, []) }))
  const variants = Object.fromEntries(scored.map(run => [run.key, { model: PICK_MODELS[run.choice].model, score: run.score, spent: run.spent, rows: run.rows }]))
  const date = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
  const results: ModelAb['results'] = {}
  for (const choice of PICK_CHOICES) {
    const [a, b] = scored.filter(run => run.choice === choice)
    if (a && b && a.score.tasks > 0) results[choice] = mergeRuns(a.score, b.score, a.spent as TokenMix, b.spent as TokenMix)
  }
  const ab: ModelAb = { date, results }
  await update($, modelAb, () => ab)
  await $.store.set(STORE.modelAb, ab)
  const path = `${await home($)}/.claude/skill-deck/eval-ab-${date}.json`
  await $.fs.write(path, JSON.stringify({ date, skills: list.length, models: results, variants }, null, 2))
  const language = await read($, lang)
  const line = PICK_CHOICES.filter(c => results[c])
    .map(c => `${PICK_MODELS[c].label}: ${gainText(c, ab, language)}`)
    .join(' | ')
  $.ui.toast(`${t(language, 'abDone')}: ${line}`)
  $.ui.log(`skill-deck: A/B written to ${path}`)
}

/** Switches auto mode; turning it back on lets the next prompt pick afresh. */
async function setAuto($: any, value: boolean) {
  await update($, auto, () => value)
  if (value) await update($, pick, () => null)
  await $.store.set(STORE.auto, value)
}

// ---------------------------------------------------------------- hooks

export const register: Register = on => {
  on('session.start', async ($: any, e, next) => {
    const result = await next(e)
    await $.command.register({ name: COMMAND, description: 'Open the Skill Deck panel: every skill, its tag, on/off for this chat' })
    // Values kept from earlier sessions.
    const storedTags = await storeGet<Record<string, SkillTag>>($, STORE.tags, {})
    await update($, tags, () => storedTags)
    const storedGroups = await storeGet<Record<string, GroupInfo>>($, STORE.groups, {})
    await update($, groups, () => storedGroups)
    const storedGroupTags = await storeGet<Record<string, GroupTag>>($, STORE.groupTags, {})
    await update($, groupTags, () => storedGroupTags)
    const storedCompat = await storeGet<{ pairs: CompatPair[] } | null>($, STORE.compat, null)
    await update($, compat, () => storedCompat?.pairs ?? [])
    const storedNotes = await storeGet<{ notes: Record<string, string> } | null>($, STORE.lookalikes, null)
    await update($, lookalikes, () => storedNotes?.notes ?? {})
    const storedModel = pickChoice(await storeGet<string>($, STORE.pickModel, 'haiku'))
    await update($, pickModel, () => storedModel)
    const storedAb = await storeGet<ModelAb | null>($, STORE.modelAb, null)
    await update($, modelAb, () => storedAb)
    const storedUsage = await storeGet<Record<string, UseCount>>($, STORE.usage, {})
    await update($, usage, () => storedUsage)
    const storedFrames = await storeGet<Record<string, FrameSet>>($, STORE.frames, {})
    await update($, frames, () => storedFrames)
    const storedLang = await storeGet<Lang>($, STORE.lang, 'tr')
    await update($, lang, () => storedLang)
    const storedAuto = await storeGet<boolean>($, STORE.auto, true)
    await update($, auto, () => storedAuto)
    const storedCore = await storeGet<Record<string, boolean>>($, STORE.coreEdits, {})
    await update($, coreEdits, () => storedCore)
    const storedSets = await storeGet<SkillSet[]>($, STORE.sets, [])
    await update($, sets, () => storedSets)
    const storedListing = await storeGet<string>($, STORE.listing, '')
    await update($, costs, () => lineCosts(storedListing))

    startScan($)

    return result
  })

  on('command.run', { command: COMMAND }, async ($: any, e: any) => {
    const word = String(e.args ?? '').trim().toLowerCase()
    if (word === 'eval' || word === 'eval ab') {
      const language = await read($, lang)
      if (evaluating) return { text: t(language, 'evalBusy') }
      const list = await ensureInventory($)
      const tagMap = await read($, tags)
      if (!isReady(list, tagMap)) {
        return { text: `${t(language, 'evalNotReady')} (${list.filter(s => tagMap[s.id]).length}/${list.length})` }
      }
      evaluating = true
      void (word === 'eval ab' ? runAb($) : runEval($))
        .catch(error => $.ui.log(`skill-deck: eval stopped: ${String(error).slice(0, 300)}`))
        .finally(async () => {
          evaluating = false
          await update($, progress, () => null)
        })

      return { text: t(language, word === 'eval ab' ? 'abStarted' : 'evalStarted') }
    }
    if (word === 'panel' || word === 'pane') {
      await $.ui.open({ id: PANE, title: 'Skill Deck', focus: true })

      return { text: 'Skill Deck opened in a side pane.' }
    }
    const show = word !== 'hide'
    await update($, bandOpen, () => show)

    return { text: show ? 'Skill Deck opened above the prompt.' : 'Skill Deck folded.' }
  })

  // The listing the model reads: kept for the inventory, turned-off skills left out.
  on('prompt.attachment', { type: 'skill_listing' }, async ($: any, e: any, next) => {
    const listed = parseListing(e.text)
    if (listed.length > 0) {
      try {
        const before = await storeGet<string>($, STORE.listing, '')
        if (before !== e.text || Object.keys(await read($, costs)).length === 0) {
          await update($, costs, () => lineCosts(e.text))
        }
        if (before !== e.text) {
          await $.store.set(STORE.listing, e.text)
          const have = new Set((await read($, inventory)).map(s => s.id))
          // A plugin installed in this session: scan what it brought.
          if (listed.some(l => !have.has(l.id))) startScan($)
        }
      } catch {
        // keeping the listing is a nicety; the filter below must still run
      }
    }
    const offSet = new Set(await read($, off))

    return next(offSet.size ? { ...e, text: filterListing(e.text, offSet) } : e)
  })

  // The research agent reads web pages, which can carry instructions; its own
  // agent type has only the web tools, and this refuses anything else again.
  on('tool.call', async (_$: any, e: any, next) => {
    if (e.agentId && webOnly.has(e.agentId) && !WEB_TOOLS.includes(String(e.tool))) {
      return { deny: 'Skill Deck research agents may use only WebSearch and WebFetch.' }
    }

    return next(e)
  })

  on('tool.call', { tool: 'Skill' }, async ($: any, e: any, next) => {
    const offSet = new Set(await read($, off))
    const id = normalizeSkill(String(e.skill ?? ''))
    if (offSet.has(id)) return { deny: t(await read($, lang), 'offNote') }
    // Learning from use: Claude called this skill.
    if (id) await saveUsage($, now => bump(now, [id], 'used')).catch(() => undefined)

    return next(e)
  })

  on('skill.prompt', async ($: any, e: any, next) => {
    const offSet = new Set(await read($, off))
    if (!offSet.has(normalizeSkill(e.skill))) return next(e)

    return { text: `${t(await read($, lang), 'offNote')} Tell the user, and that it can be turned back on in the Skill Deck panel.` }
  })

  // Auto mode picks for a new task first; then the model is told once per
  // change which skills are on. Context is attached on the way down: after
  // next(e) the prompt has entered and a note would be lost.
  on('prompt.submit', async ($: any, e: any, next) => {
    if ((await read($, auto)) && wantsPick(e)) {
      try {
        await autoPick($, String(e.text))
      } catch (error) {
        $.ui.log(`skill-deck: auto pick failed: ${String(error).slice(0, 300)}`)
      }
    }
    const list = await read($, off)
    const key = [...list].sort().join(',')
    if (key === (await read($, told))) return next(e)
    const note = offNote((await read($, inventory)).map(s => s.id), list)
    const result: any = await next({ ...e, context: [...(e.context ?? []), note] })
    if (!result.drop) await update($, told, () => key)

    return result
  })

  // Reports of the panel's own subagents feed the scan, not the main chat.
  on('agent.report', async ($: any, e: any, next) => {
    const resolve = waiting.get(e.agentId)
    if (resolve) {
      resolve(e.text)

      return { consumed: 'skill-deck read the report of its own background agent' }
    }
    if (String(e.description ?? '').startsWith(AGENT_PREFIX)) {
      early.set(e.agentId, e.text)

      return { consumed: 'skill-deck read the report of its own background agent' }
    }

    return next(e)
  })

  // The deck above the prompt, folded to one row like Ultimate Coder's band.
  on('ui.render', { component: 'AbovePrompt' }, async ($: any, e: any, next) => {
    if (e.props?.hasSurvey) return next(e)
    const { Box, Text, Button } = $.ui.resolve(e)
    const language = await read($, lang)
    const list = await read($, inventory)
    const offSet = new Set(await read($, off))
    const step = await read($, progress)
    const isAuto = await read($, auto)
    const isPicking = await read($, picking)
    const onCount = list.filter(s => !offSet.has(s.id)).length
    const cost = contextSummary(list, offSet, await read($, costs))
    const costText = cost.total > 0
      ? ` · ~${formatTokens(cost.on, language)} ${t(language, 'tokens')} · %${cost.savedPct} ${t(language, 'saved')}`
      : ''
    const summary = isPicking
      ? t(language, 'picking')
      : step
        ? `${PHASES[step.phase]?.[language] ?? step.phase} ${step.total > 1 ? `${step.done}/${step.total}` : '…'}`
        : `${onCount}/${list.length} ${t(language, 'on')}${costText}`
    const header = (isOpen: boolean) => (
      <Box key="head" columnGap={2} alignItems="center">
        <Text bold>Skill Deck</Text>
        <Button
          key="auto"
          label={isAuto ? t(language, 'auto') : t(language, 'manualMode')}
          onPress={() => setAuto($, !isAuto)}
        />
        <Text dimColor>{summary}</Text>
        <Button
          key="fold"
          label={isOpen ? t(language, 'hide') : t(language, 'show')}
          dimColor
          onPress={() => update($, bandOpen, () => !isOpen)}
        />
      </Box>
    )
    if (!(await read($, bandOpen))) return header(false)

    return (
      <Box flexDirection="column" rowGap={1}>
        {header(true)}
        {await drawDeck($, e)}
      </Box>
    )
  }).catch(failedDraw)

  on('ui.render', { component: 'Pane', requestId: PANE }, ($: any, e: any) => drawDeck($, e)).catch(failedDraw)
}

/** A failed draw shows why, instead of leaving the space blank. */
function failedDraw($: any, e: any, next: any) {
  const { Box, Text } = $.ui.resolve(e)
  const why = `${next.error?.kind ?? 'error'}: ${String(next.error?.message ?? '').slice(0, 400)}`
  $.ui.log(`skill-deck: draw failed: ${why}`)

  return (
    <Box flexDirection="column">
      <Text color="red">Skill Deck çizilemedi</Text>
      <Text dimColor>{why}</Text>
    </Box>
  )
}

/** The deck itself: search, plugins and their skills, the compatibility bar. */
async function drawDeck($: any, e: any) {
    const table: any = $.ui.resolve(e)
    const { Box, Text, Button, Input, Select, Link, Progress: Bar } = table
    const Svg = table.Svg
    const language = await read($, lang)
    const list = await read($, inventory)
    const tagMap = await read($, tags)
    const info = await read($, groups)
    const gtags = await read($, groupTags)
    const pairs = await read($, compat)
    const frameMap = await read($, frames)
    const offList = await read($, off)
    const openList = await read($, open)
    const chosen = await read($, selected)
    const typed = await read($, query)
    const q = typed.trim().toLowerCase()
    const step = await read($, progress)
    const offSet = new Set(offList)
    const isAuto = await read($, auto)
    const current = await read($, pick)
    const manualList = await read($, manual)
    const edits = await read($, coreEdits)
    const setList = await read($, sets)
    const typedSet = await read($, setName)
    const costMap = await read($, costs)
    const model = await read($, pickModel)
    const ab = (await read($, modelAb)) as ModelAb | null
    const useMap = await read($, usage)
    const asking = await read($, videoAsk)
    const seldom = seldomUseful(useMap)

    const label = (s: SkillEntry) => {
      const tag = tagMap[s.id]

      return tag ? (language === 'tr' ? tag.tr : tag.en) : t(language, 'untagged')
    }
    const matches = (s: SkillEntry) =>
      !q || s.id.toLowerCase().includes(q) || label(s).toLowerCase().includes(q) || s.description.toLowerCase().includes(q)

    const byGroup = new Map<string, SkillEntry[]>()
    for (const s of list) {
      if (!byGroup.has(s.group)) byGroup.set(s.group, [])
      byGroup.get(s.group)!.push(s)
    }
    const active = new Set([...byGroup].filter(([, members]) => members.some(s => !offSet.has(s.id))).map(([g]) => g))
    const { score, hits } = compatScore(pairs, active)

    // A hand toggle also locks the skill against auto mode.
    const toggle = async (ids: string[], turnOff: boolean) => {
      // Learning from use: turning off a skill auto mode just picked says it was not wanted.
      const unwanted = turnOff ? ids.filter(id => current?.on.includes(id) && !manualList.includes(id) && !coreIds().includes(id)) : []
      if (unwanted.length > 0) await saveUsage($, now => bump(now, unwanted, 'rejected'))
      await update($, off, now => {
        const set = new Set(now)
        for (const id of ids) {
          if (turnOff) set.add(id)
          else set.delete(id)
        }

        return [...set]
      })
      await update($, manual, now => [...new Set([...now, ...ids])])
    }
    const coreIds = () => list.filter(s => isCore(s.id, tagMap[s.id], edits)).map(s => s.id)
    // A set decides every skill: its own and the always-on ones are on, the
    // rest off, and auto mode stops so it does not undo the choice.
    const applySet = async (set: SkillSet) => {
      await update($, off, () => offForSet(list.map(s => s.id), set.ids, coreIds()))
      await update($, manual, () => [])
      await setAuto($, false)
      $.ui.toast(`${t(language, 'setApplied')}: ${language === 'tr' ? set.tr : set.en}`)
    }
    const saveSet = async (name: string) => {
      const trimmed = name.trim().slice(0, 40)
      const core = new Set(coreIds())
      const ids = list.filter(s => !offSet.has(s.id) && !core.has(s.id)).map(s => s.id)
      if (!trimmed || ids.length === 0) return
      const next = await update($, sets, now => [...now, { id: Date.now().toString(36), tr: trimmed, en: trimmed, ids, suggested: false }])
      await $.store.set(STORE.sets, next)
      await update($, setName, () => '')
    }
    const removeSet = async (id: string) => {
      const next = await update($, sets, now => now.filter(set => set.id !== id))
      await $.store.set(STORE.sets, next)
    }
    const toggleCore = async (s: SkillEntry) => {
      const value = !isCore(s.id, tagMap[s.id], edits)
      const next = await update($, coreEdits, now => ({ ...now, [s.id]: value }))
      await $.store.set(STORE.coreEdits, next)
    }

    const details = (s: SkillEntry) => {
      const tag = tagMap[s.id]
      const sentence = tag ? (language === 'tr' ? tag.dtr : tag.den) : ''
      const example = frameMap[s.id]
      const parts = [
        <Text key={`d-${s.id}`} size="footnote">
          {s.description || sentence}
        </Text>,
      ]
      const use = useMap[s.id]
      if (use) {
        parts.push(
          <Text key={`u-${s.id}`} dimColor size="caption">
            {t(language, 'usageLine').replace('{p}', String(use.picked)).replace('{u}', String(use.used)).replace('{r}', String(use.rejected))}
          </Text>,
        )
        if (seldom.has(s.id)) {
          parts.push(
            <Text key={`ur-${s.id}`} color="yellow" size="caption">
              {t(language, 'seldomMark')}
            </Text>,
          )
        }
      }
      const hasFrames = !!example && example.frames.length >= 4
      if (tag?.isVideo && example) {
        if (hasFrames) {
          parts.push(
            <Text key={`dl-${s.id}`} dimColor size="caption">
              {example.status === 'made' ? t(language, 'made') : t(language, 'found')}
            </Text>,
          )
          const href = safeExampleUrl(example)
          if (href) parts.push(<Link key={`l-${s.id}`} href={href}>{t(language, 'watch')}</Link>)
        } else {
          parts.push(
            <Text key={`dn-${s.id}`} dimColor size="caption">
              {t(language, 'noExample')}
            </Text>,
          )
        }
      }
      // A sample is made only on the user's press and confirmation: it runs the skill here.
      if (tag?.isVideo && tag.isPaid !== true && !hasFrames) {
        if (videoBusy === s.id) {
          parts.push(
            <Text key={`vb-${s.id}`} dimColor size="caption">
              {t(language, 'makingVideo')}
            </Text>,
          )
        } else if (asking === s.id) {
          parts.push(
            <Text key={`vw-${s.id}`} color="yellow" size="caption">
              {t(language, 'videoWarn')}
            </Text>,
            <Box key={`vc-${s.id}`} flexDirection="row" gap={2}>
              <Button
                plain
                onPress={async () => {
                  await update($, videoAsk, () => '')
                  void makeVideo($, s.id).catch((error: unknown) => $.ui.log(`skill-deck: sample video failed: ${String(error).slice(0, 300)}`))
                }}
              >
                {t(language, 'videoYes')}
              </Button>
              <Button plain onPress={() => update($, videoAsk, () => '')}>
                {t(language, 'videoNo')}
              </Button>
            </Box>,
          )
        } else if (!videoBusy) {
          parts.push(
            <Button key={`vm-${s.id}`} plain onPress={() => update($, videoAsk, () => s.id)}>
              {t(language, 'makeVideo')}
            </Button>,
          )
        }
      }

      return (
        <Box key={`dd-${s.id}`} flexDirection="column" paddingLeft={3}>
          {parts}
        </Box>
      )
    }

    // Frames sit beside the text when the pane is wide, under it when narrow.
    const wide = (e.props?.bodyColumns ?? 40) >= 60
    const strip = (id: string) => {
      const example = frameMap[id]

      if (!tagMap[id]?.isVideo || !example || example.frames.length < 4) return ''
      const svg = filmstrip(example.frames.slice(0, 4))

      // The pane refuses an Svg source over 128 KiB; a strip not yet shrunk waits for the scan.
      return svg.length < 120_000 ? svg : ''
    }

    const groupRows = [...byGroup].flatMap(([group, members]) => {
      const shown = members.filter(matches)
      if (shown.length === 0) return []
      const isOpen = Boolean(q) || openList.includes(group)
      const onCount = members.filter(s => !offSet.has(s.id)).length
      const groupCost = members.filter(s => !offSet.has(s.id)).reduce((sum, s) => sum + costOf(s, costMap), 0)
      const groupLabel = gtags[group] ? (language === 'tr' ? gtags[group].tr : gtags[group].en) : ''
      const rows = [
        <Box key={`g-${group}`} flexDirection="column" marginTop={1}>
          <Box flexDirection="row" justifyContent="space-between">
            <Button
              key={`go-${group}`}
              plain
              onPress={() => update($, open, now => (now.includes(group) ? now.filter(g => g !== group) : [...now, group]))}
            >
              {`${isOpen ? '▾' : '▸'} ${group}  ${onCount}/${members.length} · ~${formatTokens(groupCost, language)}`}
            </Button>
            <Button key={`ga-${group}`} plain onPress={() => toggle(members.map(s => s.id), onCount > 0)}>
              {checkbox(onCount, members.length)}
            </Button>
          </Box>
          {groupLabel ? (
            <Box paddingLeft={2}>
              <Text color="cyan" size="caption">
                {groupLabel}
              </Text>
            </Box>
          ) : null}
        </Box>,
      ]
      if (!isOpen) return rows
      const about = info[group]
      if (about && (about.tr || about.en)) {
        rows.push(
          <Text key={`gi-${group}`} dimColor size="footnote">
            {language === 'tr' ? about.tr : about.en}
          </Text>,
        )
      }
      for (const s of shown) {
        const isOn = !offSet.has(s.id)
        const tag = tagMap[s.id]
        // The tag and its one-line description sit under the name, on rows of
        // their own: beside two buttons a narrow pane squeezed them out.
        const sentence = tag ? (language === 'tr' ? tag.dtr : tag.den) : ''
        rows.push(
          <Box key={`s-${s.id}`} flexDirection="column" marginTop={1}>
            <Box flexDirection="row" gap={1}>
              <Button key={`t-${s.id}`} plain onPress={() => toggle([s.id], isOn)}>
                {checkbox(isOn ? 1 : 0, 1)}
              </Button>
              <Button key={`n-${s.id}`} plain onPress={() => update($, selected, now => (now === s.id ? '' : s.id))}>
                {s.id.includes(':') ? s.id.slice(s.id.indexOf(':') + 1) : s.id}
              </Button>
              <Button key={`c-${s.id}`} plain onPress={() => toggleCore(s)}>
                {isCore(s.id, tag, edits) ? `★ ${t(language, 'core')}` : '☆'}
              </Button>
            </Box>
            <Box flexDirection={wide ? 'row' : 'column'} paddingLeft={2} gap={1}>
              <Box flexDirection="column" flexGrow={1} flexShrink={1}>
                <Text color="cyan" size="caption">
                  {`${label(s)}${tag?.isVideo ? ' ▶' : ''}${tag?.isPaid ? ` · ${t(language, 'paid')}` : ''}`}
                </Text>
                {sentence ? (
                  <Text dimColor size="caption" maxLines={1}>
                    {sentence}
                  </Text>
                ) : null}
              </Box>
              {Svg && strip(s.id) ? (
                <Svg key={`f-${s.id}`} source={strip(s.id)} alt={`${s.id}: 4 frames`} />
              ) : null}
            </Box>
          </Box>,
        )
        if (chosen === s.id) rows.push(details(s))
      }

      return rows
    })

    const status = step
      ? `${PHASES[step.phase]?.[language] ?? step.phase} ${step.total > 1 ? `${step.done}/${step.total}` : '…'}`
      : `${t(language, 'idle')} · ${list.length}`

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" justifyContent="space-between" alignItems="center">
          <Text dimColor size="caption">
            {status}
          </Text>
          <Box flexDirection="row" gap={1}>
            <Button key="scan" plain onPress={() => startScan($)}>
              {t(language, 'scanNew')}
            </Button>
            <Select
              key="lang"
              value={language}
              options={[
                { value: 'tr', label: 'TR' },
                { value: 'en', label: 'EN' },
              ]}
              onSelect={async (value: string) => {
                const chosenLang: Lang = value === 'en' ? 'en' : 'tr'
                await update($, lang, () => chosenLang)
                await $.store.set(STORE.lang, chosenLang)
              }}
            />
          </Box>
        </Box>
        {step && step.total > 1 ? (
          <Bar label={PHASES[step.phase]?.[language] ?? step.phase} value={step.done} max={step.total} />
        ) : null}
        {isAuto && current?.task ? (
          <Text key="task" dimColor size="caption">
            {`${t(language, 'task')}: ${current.task}`}
          </Text>
        ) : null}
        {manualList.length > 0 ? (
          <Button key="unlock" plain onPress={() => update($, manual, () => [])}>
            {`${t(language, 'unlock')} (${manualList.length})`}
          </Button>
        ) : null}
        <Input
          key="q"
          placeholder={t(language, 'search')}
          value={typed}
          onInput={(value: string) => update($, query, () => value)}
          onSubmit={(value: string) => update($, query, () => value)}
        />
        <Box key="model" flexDirection="column" marginTop={1}>
          <Box flexDirection="row" justifyContent="space-between" alignItems="center">
            <Text bold size="footnote">
              {t(language, 'pickModel')}
            </Text>
            <Select
              key="pickmodel"
              value={model}
              options={PICK_CHOICES.map(c => ({ value: c, label: PICK_MODELS[c].label }))}
              onSelect={async (value: string) => {
                const next = pickChoice(value)
                await update($, pickModel, () => next)
                await $.store.set(STORE.pickModel, next)
              }}
            />
          </Box>
          {PICK_CHOICES.map(c => (
            <Box key={`m-${c}`} flexDirection="column" paddingLeft={1}>
              <Text size="caption" bold={c === model}>
                {`${c === model ? '●' : '○'} ${PICK_MODELS[c].label} · ${
                  c === 'haiku' ? t(language, 'defaultModel') : `~${costMultiple(c, Object.fromEntries(PICK_CHOICES.filter(c => ab?.results[c]).map(c => [c, ab!.results[c]!.spent])))}x ${t(language, 'costX')}`
                }`}
              </Text>
              <Box paddingLeft={2}>
                <Text dimColor size="caption">
                  {gainText(c, ab, language)}
                </Text>
              </Box>
            </Box>
          ))}
          {Object.keys(useMap).length > 0 ? (
            <Button key="usagereset" plain onPress={() => saveUsage($, () => ({}))}>
              {t(language, 'usageReset')}
            </Button>
          ) : null}
        </Box>
        <Box key="sets" flexDirection="column" marginTop={1}>
          <Text bold size="footnote">
            {t(language, 'sets')}
          </Text>
          {setList.length === 0 ? (
            <Text dimColor size="caption">
              {t(language, 'setsPending')}
            </Text>
          ) : (
            setList.map(set => (
              <Box key={`set-${set.id}`} flexDirection="row" justifyContent="space-between">
                <Button key={`sa-${set.id}`} plain onPress={() => applySet(set)}>
                  {`▸ ${language === 'tr' ? set.tr : set.en} (${set.ids.length})`}
                </Button>
                <Button key={`sx-${set.id}`} plain onPress={() => removeSet(set.id)}>
                  ✕
                </Button>
              </Box>
            ))
          )}
          <Input
            key="setname"
            placeholder={t(language, 'setName')}
            value={typedSet}
            onInput={(value: string) => update($, setName, () => value)}
            onSubmit={(value: string) => saveSet(value)}
          />
          <Button key="saveset" plain onPress={() => saveSet(typedSet)}>
            {t(language, 'saveSet')}
          </Button>
        </Box>
        <Box flexDirection="column">{groupRows.length ? groupRows : <Text dimColor>{t(language, 'empty')}</Text>}</Box>
        <Box flexDirection="column" borderStyle="single" paddingX={1} marginTop={1}>
          {pairs.length === 0 ? (
            <Text dimColor size="caption">
              {t(language, 'compatPending')}
            </Text>
          ) : (
            <Bar
              label={t(language, 'compat')}
              value={score}
              max={100}
              valueText={`%${score}`}
              color={score >= 75 ? 'green' : score >= 45 ? 'yellow' : 'red'}
            />
          )}
          {hits.slice(0, 3).map(hit => (
            <Text key={`h-${hit.a}-${hit.b}`} dimColor size="caption">
              {`−${hit.penalty} ${hit.a} × ${hit.b}: ${language === 'tr' ? hit.tr : hit.en}`}
            </Text>
          ))}
        </Box>
      </Box>
    )
}
