// Pure helpers: parsing, prompts and scoring. Nothing here touches `$`,
// so the tests can call every function directly.

import type { CompatPair, GroupInfo, Lang, SkillEntry, SkillSet, SkillTag } from '../types'

export const TAG_MODEL = 'claude-haiku-5-5'
export const COMPAT_MODEL = 'claude-sonnet-5-5'
export const RESEARCH_AGENT_MODEL = 'haiku'
/** The plugin's own agent (agents/web-researcher.md): it has only the web tools. */
export const RESEARCH_AGENT_TYPE = 'skill-deck:web-researcher'
/** The only tools a research agent may call; enforced again in a tool.call hook. */
export const WEB_TOOLS: readonly string[] = ['WebSearch', 'WebFetch']
export const VIDEO_AGENT_MODEL = 'sonnet'
/** Characters of a SKILL.md body the tagger reads. */
export const EXCERPT_CHARS = 3000
export const TAG_BATCH = 15
/** Bumped when the tag prompt changes, so every skill is tagged again. */
export const TAG_VERSION = 'v3'

/** A box that is ticked when on, half-filled when some of a group is on. */
export function checkbox(on: number, total: number): string {
  return on === 0 ? '☐' : on === total ? '☑' : '▣'
}

// ---------------------------------------------------------------- parsing

export type Frontmatter = { name: string; description: string; body: string }

/** Reads `name` and `description` from a SKILL.md's YAML head, folded lines included. */
export function parseFrontmatter(text: string): Frontmatter {
  const clean = text.replace(/^﻿/, '').replace(/\r\n/g, '\n')
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(clean)
  if (!match) return { name: '', description: '', body: clean }
  const head = match[1] ?? ''
  const body = match[2] ?? ''

  return { name: field(head, 'name'), description: field(head, 'description'), body }
}

function field(head: string, key: string): string {
  const lines = head.split('\n')
  const at = lines.findIndex(line => line.startsWith(`${key}:`))
  if (at < 0) return ''
  let value = (lines[at] ?? '').slice(key.length + 1).trim()
  const isBlock = value === '|' || value === '>' || value === '>-' || value === '|-'
  if (isBlock) value = ''
  // Indented lines that follow belong to the same value.
  for (let i = at + 1; i < lines.length && /^\s+\S/.test(lines[i] ?? ''); i++) {
    value += (value ? ' ' : '') + (lines[i] ?? '').trim()
  }

  return unquote(value)
}

function unquote(value: string): string {
  const quoted = /^(["'])([\s\S]*)\1$/.exec(value)

  return quoted ? (quoted[2] ?? '') : value
}

/** One skill line of the engine's skill listing: `- name: description`. */
const LISTING_LINE = /^- ([A-Za-z0-9_.:@/-]+)(?: \([^)]*\))?(?::\s?(.*))?$/

export function parseListing(text: string): { id: string; description: string }[] {
  const out: { id: string; description: string }[] = []
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    const match = LISTING_LINE.exec(line)
    if (match?.[1]) out.push({ id: match[1], description: (match[2] ?? '').trim() })
  }

  return out
}

/** The listing with every line of a turned-off skill left out. */
export function filterListing(text: string, off: ReadonlySet<string>): string {
  if (off.size === 0) return text

  return text
    .split('\n')
    .filter(line => {
      const match = LISTING_LINE.exec(line.replace(/\r$/, ''))

      return !match?.[1] || !off.has(match[1])
    })
    .join('\n')
}

/** The group a listed id belongs to when no file on disk claims it. */
export function groupOfListed(id: string): string {
  const colon = id.indexOf(':')

  return colon > 0 ? id.slice(0, colon) : 'built-in'
}

/** The Skill tool's name for a skill, with a leading slash dropped. */
export function normalizeSkill(name: string): string {
  return name.trim().replace(/^\//, '')
}

// ---------------------------------------------------------------- JSON from a model

/** The first JSON array or object in a model's reply, fences allowed; undefined if none parses. */
export function extractJson(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text)
  const candidates = [fenced?.[1], text]
  for (const candidate of candidates) {
    if (!candidate) continue
    // Whichever bracket opens first is the outer value: an object holding an
    // array must not be read as that array.
    const firstArray = candidate.indexOf('[')
    const firstObject = candidate.indexOf('{')
    const arrayFirst = firstArray >= 0 && (firstObject < 0 || firstArray < firstObject)
    const shapes = arrayFirst
      ? ([['[', ']'], ['{', '}']] as const)
      : ([['{', '}'], ['[', ']']] as const)
    for (const [open, close] of shapes) {
      const start = candidate.indexOf(open)
      const end = candidate.lastIndexOf(close)
      if (start < 0 || end <= start) continue
      try {
        return JSON.parse(candidate.slice(start, end + 1))
      } catch {
        // try the next shape
      }
    }
  }

  return undefined
}

const str = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''

// ---------------------------------------------------------------- tagging

export const TAG_SYSTEM = [
  'You label Claude Code skills for a catalog panel.',
  'For every skill you are given, write what it is BEST at, judged from its own text.',
  'Reply with a JSON array only, one object per skill, in the order given:',
  '{"id": string, "tr": Turkish label of 2-4 words, "en": English label of 2-4 words,',
  '"dtr": the topic it helps with best, as one Turkish phrase (max 120 chars), "den": the same in English.',
  'dtr/den name WHAT it is best at helping with ("Matematik kavramlarını animasyonla anlatmak", "Explaining math concepts with animation"),',
  'not how it works, and never start with "This skill" or "Bu skill".',
  '"video": true only if the skill\'s main output is a video or animation file,',
  '"paid": true only if producing that output needs a paid API, credits or a subscription,',
  '"strong": 3-5 short English bullets (max 50 chars each) naming the concrete work it is strong at,',
  '"avoid": one short English phrase (max 80 chars) naming where it should NOT be used,',
  '"core": true only for a general working-method or quality skill that helps on almost any coding task',
  '(a senior-engineer coding discipline, a debugging method, verification before calling work done); false for any topic skill}.',
  'Labels name a use ("Kısa video üretimi", "Code review"), never the skill\'s own name.',
].join('\n')

export function tagPrompt(batch: readonly { entry: SkillEntry; excerpt: string }[]): string {
  return batch
    .map(
      ({ entry, excerpt }) =>
        `### id: ${entry.id}\ngroup: ${entry.group}\ndescription: ${entry.description}\n---\n${excerpt}`,
    )
    .join('\n\n')
}

export function parseTags(text: string, batch: readonly SkillEntry[]): Record<string, SkillTag> {
  const parsed = extractJson(text)
  const out: Record<string, SkillTag> = {}
  if (!Array.isArray(parsed)) return out
  const byId = new Map(batch.map(entry => [entry.id, entry]))
  for (const row of parsed) {
    if (!row || typeof row !== 'object') continue
    const r = row as Record<string, unknown>
    const entry = byId.get(str(r.id, 300))
    if (!entry) continue
    const tr = str(r.tr, 40)
    const en = str(r.en, 40)
    if (!tr && !en) continue
    out[entry.id] = {
      tr: tr || en,
      en: en || tr,
      dtr: str(r.dtr, 200),
      den: str(r.den, 200),
      isVideo: r.video === true,
      isPaid: r.paid === true,
      stamp: entry.stamp,
      strong: Array.isArray(r.strong) ? r.strong.map(b => str(b, 60)).filter(Boolean).slice(0, 5) : [],
      avoid: str(r.avoid, 100),
      core: r.core === true,
    }
  }

  return out
}

/** A tag from the description alone, used when the model call fails. */
export function fallbackTag(entry: SkillEntry): SkillTag {
  const words = entry.description.split(/\s+/).slice(0, 4).join(' ')

  return { tr: words, en: words, dtr: '', den: entry.description.slice(0, 200), isVideo: false, isPaid: false, stamp: entry.stamp }
}

// ---------------------------------------------------------------- plugin labels

export const GROUP_TAG_SYSTEM = [
  'You label Claude Code plugins for a catalog panel.',
  'For each plugin, name in 2-5 words the feature it is best at, as a topic',
  '("Kod yazma ve inceleme", "Video üretme", "Güvenlik taraması", "Servis bağlama" / "Code writing and review", "Video making").',
  'Reply with a JSON array only: [{"group": name, "tr": Turkish label, "en": English label}].',
].join('\n')

export function groupTagPrompt(groups: readonly { group: string; info?: GroupInfo; labels: string[] }[]): string {
  return groups
    .map(g => [`## ${g.group}`, g.info?.en ?? '', `skills: ${g.labels.slice(0, 15).join('; ')}`].join('\n'))
    .join('\n\n')
}

export function parseGroupTags(text: string, known: ReadonlySet<string>): Record<string, { tr: string; en: string }> {
  const parsed = extractJson(text)
  const out: Record<string, { tr: string; en: string }> = {}
  if (!Array.isArray(parsed)) return out
  for (const row of parsed) {
    if (!row || typeof row !== 'object') continue
    const r = row as Record<string, unknown>
    const group = str(r.group, 200)
    const tr = str(r.tr, 50)
    const en = str(r.en, 50)
    if (known.has(group) && (tr || en)) out[group] = { tr: tr || en, en: en || tr }
  }

  return out
}

// ---------------------------------------------------------------- research

export type ResearchReply = { info: GroupInfo; videos: Record<string, string | null> }

export function researchPrompt(group: string, repo: string | undefined, videoSkills: readonly string[]): string {
  const lines = [
    `Research the Claude Code plugin "${group}"${repo ? ` (repository: https://github.com/${repo})` : ''} on the web.`,
    'Find what people use it for and what it is best at. Use WebSearch and WebFetch; read the repository README if there is one.',
  ]
  if (videoSkills.length > 0) {
    lines.push(
      'These skills of it make videos: ' + videoSkills.join(', ') + '.',
      'For each, find one YouTube video that its page, author or a user says was made WITH that exact skill or plugin.',
      'Only a youtube.com or youtu.be link counts. If you are not sure the video was made with it, give null.',
    )
  }
  lines.push(
    'Do not install, download or run anything. Spend at most 6 searches.',
    'End with ONLY this JSON, nothing after it:',
    '{"tr": "one Turkish sentence on what it is best at", "en": "the same in English", "url": "homepage or repo URL or null",' +
      ' "videos": {"<skill id>": "<youtube url or null>"}}',
  )

  return lines.join('\n')
}

/**
 * The research reply. Web pages can steer what the agent writes, so only the
 * asked-for skills keep a video, and each link is rebuilt from its video id.
 */
export function parseResearch(text: string, videoSkills: readonly string[] = []): ResearchReply | undefined {
  const parsed = extractJson(text)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined
  const r = parsed as Record<string, unknown>
  const url = webUrl(str(r.url, 500))
  const asked = new Set(videoSkills)
  const videos: Record<string, string | null> = {}
  if (r.videos && typeof r.videos === 'object') {
    for (const [id, value] of Object.entries(r.videos as Record<string, unknown>)) {
      if (!asked.has(id)) continue
      const video = typeof value === 'string' ? youtubeId(value) : undefined
      videos[id] = video ? youtubeUrl(video) : null
    }
  }

  return { info: { tr: str(r.tr, 300), en: str(r.en, 300), url }, videos }
}

/** An http(s) URL as the URL parser reads it, or undefined. */
function webUrl(value: string): string | undefined {
  try {
    const parsed = new URL(value)

    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : undefined
  } catch {
    return undefined
  }
}

const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'])
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/

/** The 11-character video id of an https YouTube link, or undefined. */
export function youtubeId(url: string): string | undefined {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return undefined
  }
  if (parsed.protocol !== 'https:' || !YOUTUBE_HOSTS.has(parsed.hostname.toLowerCase())) return undefined
  const path = parsed.pathname.split('/').filter(Boolean)
  const id =
    parsed.hostname.toLowerCase() === 'youtu.be'
      ? path[0]
      : path[0] === 'watch'
        ? parsed.searchParams.get('v')
        : path[0] === 'shorts' || path[0] === 'embed'
          ? path[1]
          : undefined

  return id && VIDEO_ID.test(id) ? id : undefined
}

/** The one link form the panel ever opens for a YouTube video. */
export function youtubeUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`
}

/** The four frame stills YouTube keeps for every video: start, quarter, middle, three quarters. */
export function youtubeFrameUrls(id: string): string[] {
  return ['1', '2', '3', 'hqdefault'].map(name => `https://i.ytimg.com/vi/${id}/${name}.jpg`)
}

// ---------------------------------------------------------------- making a video

export function videoPrompt(skill: string, dir: string): string {
  return [
    `Make one very short sample (at most 5 seconds) that shows what the skill "${skill}" is best at.`,
    `Load it with the Skill tool ("${skill}") and use ONLY that skill and the tools it tells you to use.`,
    `Work only inside ${dir} (create it). Never spend money or credits and never call a paid API.`,
    'ffmpeg is not installed. Take 4 frames evenly spread over the video with the skill\'s own tooling',
    '(for example `npx remotion still --frame=N`, a renderer\'s screenshot command, or Manim\'s saved frames).',
    `Save them as ${dir}/f1.png ... ${dir}/f4.png (or .jpg), each about 320x180 and under 60 KB.`,
    'If the skill cannot make a video for free, stop at once.',
    'End with ONLY this JSON: {"frames": ["<absolute path>", ...], "video": "<absolute path or null>"}',
    'or {"error": "<why>"}.',
  ].join('\n')
}

export function parseVideoReply(text: string, dir: string): { frames: string[]; video?: string } | undefined {
  const parsed = extractJson(text)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined
  const r = parsed as Record<string, unknown>
  if (!Array.isArray(r.frames)) return undefined
  // Only files the agent made in its own folder are read or linked.
  const frames = r.frames.filter((f): f is string => typeof f === 'string' && /\.(png|jpe?g)$/i.test(f) && insideDir(f, dir))
  if (frames.length < 4) return undefined
  const video = typeof r.video === 'string' && /\.(mp4|webm|mov)$/i.test(r.video) && insideDir(r.video, dir) ? r.video : undefined

  return { frames, video }
}

/**
 * Whether `path` is a file under `dir`: no network share, no `..` step, no
 * other drive. Compared case-blind, as Windows paths are.
 */
export function insideDir(path: string, dir: string): boolean {
  const norm = (p: string) => p.replace(/\\/g, '/')
  const file = norm(path)
  const root = norm(dir).replace(/\/+$/, '')
  if (!root || file.startsWith('//') || file.split('/').some(step => step === '..' || step === '.')) return false

  return file.toLowerCase().startsWith(`${root.toLowerCase()}/`) && file.length > root.length + 1
}

export function mimeOf(path: string): string {
  return /\.png$/i.test(path) ? 'image/png' : 'image/jpeg'
}

/** A strip of frames side by side, as SVG source. */
export function filmstrip(frames: readonly string[], frameWidth = 48, frameHeight = 27): string {
  const gap = 2
  const width = frames.length * frameWidth + (frames.length - 1) * gap
  const images = frames
    .map(
      (href, i) =>
        `<image href="${href}" x="${i * (frameWidth + gap)}" y="0" width="${frameWidth}" height="${frameHeight}" preserveAspectRatio="xMidYMid slice"/>`,
    )
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${frameHeight}" viewBox="0 0 ${width} ${frameHeight}">${images}</svg>`
}

// ---------------------------------------------------------------- compatibility

export const COMPAT_SYSTEM = [
  'You judge which Claude Code plugins clash when they are switched on in the same chat.',
  'A clash is: two plugins whose skills give the model contradicting rules for the same work',
  '(two different "always do X first" process skills, two code-review or planning workflows that both claim to be mandatory),',
  'skills that trigger on the same request and fight over it, or hooks that block each other.',
  'Plugins that only cover different topics do not clash.',
  'Reply with a JSON array only: [{"a": plugin, "b": plugin, "penalty": 5-40, "tr": short Turkish reason, "en": short English reason}].',
  'penalty: 5 mild overlap, 20 real confusion, 40 they contradict each other. List only real clashes; [] if none.',
].join('\n')

export function compatPrompt(groups: readonly { group: string; info?: GroupInfo; labels: string[]; count: number }[]): string {
  return groups
    .map(
      g =>
        `## ${g.group} (${g.count} skills)\n${g.info?.en ?? ''}\nlabels: ${g.labels.slice(0, 14).join('; ')}`,
    )
    .join('\n\n')
}

export function parseCompat(text: string, known: ReadonlySet<string>): CompatPair[] {
  const parsed = extractJson(text)
  if (!Array.isArray(parsed)) return []
  const out: CompatPair[] = []
  for (const row of parsed) {
    if (!row || typeof row !== 'object') continue
    const r = row as Record<string, unknown>
    const a = str(r.a, 200)
    const b = str(r.b, 200)
    const penalty = typeof r.penalty === 'number' ? Math.round(r.penalty) : NaN
    if (!known.has(a) || !known.has(b) || a === b || !(penalty >= 1)) continue
    out.push({ a, b, penalty: Math.min(40, penalty), tr: str(r.tr, 160), en: str(r.en, 160) })
  }

  return out
}

/** The bar: 100 minus the penalties of every clashing pair whose both sides are on. */
export function compatScore(pairs: readonly CompatPair[], active: ReadonlySet<string>): { score: number; hits: CompatPair[] } {
  const hits = pairs.filter(p => active.has(p.a) && active.has(p.b)).sort((x, y) => y.penalty - x.penalty)
  const total = hits.reduce((sum, p) => sum + p.penalty, 0)

  return { score: Math.max(0, 100 - total), hits }
}

/** A key that changes whenever the set of plugins changes. */
export function groupsKey(groups: Iterable<string>): string {
  return [...groups].sort().join('|')
}

// ---------------------------------------------------------------- auto mode

export const PICK_MODEL = 'claude-haiku-5-5'
/** Skills that are always on unless the user says otherwise. */
export const DEFAULT_CORE: readonly string[] = ['ultimate-coder:ultimate-coder']
/** Characters of the prompt the picker reads. */
export const PICK_PROMPT_CHARS = 4000

/** Most candidates stage one may name. */
export const PICK_CANDIDATES = 15

/** Always-on: the user's own edit first, then the default list, then the scan's mark. */
export function isCore(id: string, tag: SkillTag | undefined, edits: Readonly<Record<string, boolean>>): boolean {
  const edit = edits[id]
  if (edit !== undefined) return edit

  return DEFAULT_CORE.includes(id) || tag?.core === true
}

export const SAME_TASK_SYSTEM = [
  'You decide whether a new chat message continues the current task or starts a new one.',
  'A follow-up, a correction, a question about the same work, "go on", "yes" or "fix that" is the same task.',
  'Work on a different subject, tool or deliverable is a new task.',
  'Reply with JSON only: {"same": true|false, "task": "one-line English summary of the task now"}.',
].join('\n')

export function sameTaskPrompt(previous: string, message: string): string {
  return `Current task: ${previous}\n\nNew message:\n${message.slice(0, PICK_PROMPT_CHARS)}`
}

export function parseSameTask(text: string): { same: boolean; task: string } | undefined {
  const parsed = extractJson(text)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined
  const r = parsed as Record<string, unknown>
  if (typeof r.same !== 'boolean') return undefined

  return { same: r.same, task: str(r.task, 200) }
}

// Auto mode picks in two stages. Stage one reads the cached one-line catalog
// and names candidates generously, so a needed skill is rarely missed. Stage
// two reads only those candidates' full descriptions and keeps, per part of
// the task, the single best skill, so near-duplicates do not all switch on.

export const PICK_SYSTEM = [
  'You shortlist Claude Code skills for a task. A catalog of every skill follows,',
  'one line each: id, what it is strong at, and where not to use it.',
  `Name every skill that could help with any part of the task, up to ${PICK_CANDIDATES}; leave out any whose "avoid" matches it.`,
  'Be generous: a later step reads the full descriptions and makes the final choice, so a missing skill cannot be recovered there.',
  'When several skills look alike, name them all so the later step can compare them.',
  'Rate each one: "high" when the task is squarely what it is for, "medium" when it is only related.',
  'Always-on skills are switched on by the caller; do not list them.',
  'When no skill fits (small talk, a plain question), list none.',
  'Clashing plugin pairs are given. When an always-on skill and a skill you rate "high" belong to a clashing pair,',
  'put the always-on one in "drop" if it fits this task worse.',
  'A line marked "rarely useful here" was picked for this user before and was neither used nor wanted:',
  'rate it "high" only when the task names its subject outright.',
  'Reply with JSON only: {"task": "one-line English summary", "skills": [{"id": id, "fit": "high"|"medium"}], "drop": [ids]}.',
].join('\n')

// ---------------------------------------------------------------- picker model

export type PickChoice = 'haiku' | 'sonnet' | 'opus'

export const PICK_CHOICES: readonly PickChoice[] = ['haiku', 'sonnet', 'opus']

export const PICK_MODELS: Readonly<Record<PickChoice, { model: string; label: string }>> = {
  haiku: { model: 'claude-haiku-5-5', label: 'Haiku 5.5' },
  sonnet: { model: 'claude-sonnet-5-5', label: 'Sonnet 5.5' },
  opus: { model: 'claude-opus-5-5', label: 'Opus 5.5' },
}

export function pickChoice(value: unknown): PickChoice {
  return value === 'sonnet' || value === 'opus' ? value : 'haiku'
}

export type TokenMix = { input: number; cacheRead: number; cacheWrite: number; output: number }

/**
 * Dollars per million tokens, Anthropic list prices of 2026-11. Haiku's cache
 * prices were not listed: taken at the usual 0.1x (read) and 1.25x (write) of input.
 */
export const PRICES: Readonly<Record<PickChoice, TokenMix>> = {
  haiku: { input: 0.1, cacheRead: 0.01, cacheWrite: 0.125, output: 0.5 },
  sonnet: { input: 2, cacheRead: 0.1, cacheWrite: 2.5, output: 10 },
  opus: { input: 4, cacheRead: 0.2, cacheWrite: 5, output: 20 },
}

/** The tokens of 100 Haiku picks in the eval of 2026-12-01: mostly the cached catalog read back. */
export const DEFAULT_MIX: TokenMix = { input: 71_235, cacheRead: 8_336_500, cacheWrite: 85_000, output: 41_000 }

export function dollars(choice: PickChoice, mix: TokenMix): number {
  const p = PRICES[choice]

  return (mix.input * p.input + mix.cacheRead * p.cacheRead + mix.cacheWrite * p.cacheWrite + mix.output * p.output) / 1_000_000
}

/**
 * What a pick with `choice` costs as a multiple of a Haiku pick. With measured
 * mixes (one per model, from `/skill-deck eval ab`) each model's own tokens
 * count, so a model that writes more pays for it; without, Haiku's mix stands for all.
 */
export function costMultiple(choice: PickChoice, mixes: Partial<Record<PickChoice, TokenMix>> = {}): number {
  const base = dollars('haiku', mixes.haiku ?? DEFAULT_MIX)
  const mine = dollars(choice, mixes[choice] ?? mixes.haiku ?? DEFAULT_MIX)

  return base > 0 ? Math.round((mine / base) * 10) / 10 : 1
}

/** One model's result in the model A/B: the mean of its two runs, and how far the two runs differ. */
export type ModelResult = { hitRate: number; recall: number; precision: number; ms: number; spent: TokenMix; noise: number }

export type ModelAb = { date: string; results: Partial<Record<PickChoice, ModelResult>> }

/** Two runs of one model become one result; `noise` is the largest gap between them, in points. */
export function mergeRuns(a: EvalScore, b: EvalScore, spentA: TokenMix, spentB: TokenMix): ModelResult {
  const mean = (x: number, y: number) => Math.round(((x + y) / 2) * 1000) / 1000
  const gap = Math.max(Math.abs(a.hitRate - b.hitRate), Math.abs(a.recall - b.recall), Math.abs(a.precision - b.precision))
  const half = (key: keyof TokenMix) => Math.round((spentA[key] + spentB[key]) / 2)

  return {
    hitRate: mean(a.hitRate, b.hitRate),
    recall: mean(a.recall, b.recall),
    precision: mean(a.precision, b.precision),
    ms: Math.round((a.avgMs + b.avgMs) / 2),
    spent: { input: half('input'), cacheRead: half('cacheRead'), cacheWrite: half('cacheWrite'), output: half('output') },
    noise: Math.round(gap * 1000) / 10,
  }
}

/**
 * The panel's line for a model's measured gain over Haiku, in points; a gain
 * no bigger than the runs' own spread is called noise.
 */
export function gainText(choice: PickChoice, ab: ModelAb | null, lang: Lang): string {
  const mine = ab?.results[choice]
  const base = ab?.results.haiku
  const secs = (ms: number) => `${(ms / 1000).toFixed(1)} ${lang === 'tr' ? 'sn' : 's'}`
  if (!mine || !base) return lang === 'tr' ? 'artı: henüz ölçülmedi (/skill-deck eval ab)' : 'gain: not measured yet (/skill-deck eval ab)'
  if (choice === 'haiku') {
    const pct = (n: number) => `%${Math.round(n * 1000) / 10}`
    return `${pct(mine.hitRate)} · ${pct(mine.recall)} · ${pct(mine.precision)} · ${secs(mine.ms)}`
  }
  const d = (x: number, y: number) => Math.round((x - y) * 1000) / 10
  const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`)
  const gains = [d(mine.hitRate, base.hitRate), d(mine.recall, base.recall), d(mine.precision, base.precision)]
  const noise = Math.max(mine.noise, base.noise, 1)
  const words = lang === 'tr' ? ['isabet', 'kapsama', 'kesinlik'] : ['hit', 'recall', 'precision']
  const line = gains.map((g, i) => `${words[i]} ${sign(g)}`).join(' · ')
  const verdict = gains.every(g => Math.abs(g) <= noise) ? (lang === 'tr' ? ' (şans payı içinde)' : ' (within noise)') : ''

  return `${line}${verdict} · ${secs(mine.ms)}`
}

// ---------------------------------------------------------------- learning from use

/** Per skill: how often auto mode turned it on, Claude called it, and the user turned it off after a pick. */
export type UseCount = { picked: number; used: number; rejected: number }

/** Picks, with no call and repeated turning off, after which a skill is marked "rarely useful here". */
export const SELDOM = { picked: 5, rejected: 2 } as const

export function seldomUseful(usage: Readonly<Record<string, UseCount>>): Set<string> {
  return new Set(
    Object.entries(usage)
      .filter(([, u]) => u.picked >= SELDOM.picked && u.used === 0 && u.rejected >= SELDOM.rejected)
      .map(([id]) => id),
  )
}

export function bump(usage: Readonly<Record<string, UseCount>>, ids: readonly string[], key: keyof UseCount): Record<string, UseCount> {
  const next = { ...usage }
  for (const id of ids) {
    const now = next[id] ?? { picked: 0, used: 0, rejected: 0 }
    next[id] = { ...now, [key]: now[key] + 1 }
  }

  return next
}

export const FINAL_SYSTEM = [
  'You make the final choice of which Claude Code skills to switch on for a task.',
  'You get the task and a shortlist of candidate skills, each with its full description.',
  'First split the task into its parts (for example: modelling, rigging, export).',
  'For each part, keep the one candidate that does that part best; when two candidates do the same job, keep only the better one.',
  'Keep candidates that cover different parts of the task, however many; that is not duplication.',
  'Drop candidates that only touch the task loosely or whose description says not to use them for this.',
  'Always-on skills are switched on by the caller; do not list them in "skills".',
  'Clashing plugin pairs are given. When an always-on skill and a skill you keep belong to a clashing pair,',
  'put the one that fits this task worse in "drop".',
  'Reply with JSON only: {"task": "one-line English summary", "skills": [ids], "drop": [ids]}.',
].join('\n')

/** Heads the catalog when it carries look-alike notes. */
export const NOTES_HEADER =
  'Lines with "choose:" tell a skill apart from its look-alikes. Rate high only the look-alike whose note matches this task.'

/**
 * One catalog line per skill: the stable block the picker caches. With
 * `notes`, a skill that has look-alikes gets a `choose:` note saying when to
 * take it over them.
 */
export function catalogText(
  list: readonly SkillEntry[],
  tagMap: Readonly<Record<string, SkillTag>>,
  notes: Readonly<Record<string, string>> = {},
  seldom: ReadonlySet<string> = new Set(),
): string {
  const lines = list.map(s => {
    const tag = tagMap[s.id]
    // The label names the skill's subject ("Codebase knowledge graph");
    // the bullets alone can leave it out, so both go in.
    const label = tag?.en ? `[${tag.en}] ` : ''
    const strong = tag?.strong?.length ? tag.strong.join('; ') : tag?.en ? '' : s.description.slice(0, 120)
    const avoid = tag?.avoid ? ` | avoid: ${tag.avoid}` : ''
    const note = notes[s.id] ? ` | choose: ${notes[s.id]}` : ''

    const rare = seldom.has(s.id) ? ' | rarely useful here' : ''

    return `- ${s.id}: ${label}${strong}${avoid}${note}${rare}`.trimEnd()
  })
  const noted = list.some(s => notes[s.id])

  return (noted ? [NOTES_HEADER, ...lines] : lines).join('\n')
}

// ---------------------------------------------------------------- look-alike notes

/** Most characters of one look-alike note. */
export const NOTE_CHARS = 160

export const LOOKALIKE_SYSTEM = [
  'You read a catalog of Claude Code skills that a fast model picks from, one task at a time.',
  'Find the skills it could confuse: two or more skills, in one plugin or across plugins, on the same subject',
  '(security scan vs security review, two brainstorming skills, a benchmark skill vs a benchmark loop).',
  'For every skill in such a group, write one note of at most 160 characters: the task it is the right pick for,',
  'and which look-alike to pick instead for the neighbouring task, by id.',
  'Example: {"id": "p:security-scan", "note": "scanning a repo for leaked secrets and risky config; reviewing a code change: p:security-review"}.',
  'Write notes from the skills\' own words; do not guess a difference that is not there.',
  'Copies of one skill under two ids (same name in mirrored plugins) are not look-alikes: skip them.',
  'You are told which skills to write notes for: look for their look-alikes in the whole catalog,',
  'but write notes only for the skills named. Skip every one with no close look-alike.',
  'Reply with a JSON array only: [{"id": string, "note": string}].',
].join('\n')

/** Skills one note call writes for: a whole catalog of notes in one reply runs out of room. */
export const NOTE_SLICE = 120

/** The changing part of one note call: which skills to write for. */
export function lookalikeAsk(ids: readonly string[]): string {
  return `Write notes only for these skills:\n${ids.join('\n')}`
}

/** The catalog as the note writer reads it: each line plus the skill's own description. */
export function lookalikePrompt(list: readonly SkillEntry[], tagMap: Readonly<Record<string, SkillTag>>): string {
  return list
    .map(s => {
      const own = s.description.replace(/\s+/g, ' ').trim().slice(0, 240)

      return own ? `${catalogText([s], tagMap)}\n  description: ${own}` : catalogText([s], tagMap)
    })
    .join('\n')
}

export function parseLookalikes(text: string, known: ReadonlySet<string>): Record<string, string> {
  const whole = extractJson(text)
  // A reply cut off mid-array still has whole rows before the cut: keep those.
  const parsed = Array.isArray(whole)
    ? whole
    : [...text.matchAll(/\{\s*"id"\s*:\s*"((?:[^"\\]|\\.)*)"\s*,\s*"note"\s*:\s*"((?:[^"\\]|\\.)*)"\s*\}/g)].map(m => {
        try {
          return { id: JSON.parse(`"${m[1]}"`), note: JSON.parse(`"${m[2]}"`) }
        } catch {
          return undefined
        }
      })
  const out: Record<string, string> = {}
  for (const row of parsed) {
    if (!row || typeof row !== 'object') continue
    const r = row as Record<string, unknown>
    const id = str(r.id, 300)
    const note = str(r.note, 400).replace(/\s+/g, ' ')
    if (known.has(id) && note) out[id] = note.slice(0, NOTE_CHARS)
  }

  return out
}

/** A short key for a skill list: the notes are written again when it changes. */
export function listKey(list: readonly { id: string; stamp: string }[]): string {
  let hash = 5381
  for (const part of list.map(s => `${s.id}@${s.stamp}`).sort()) {
    for (let i = 0; i < part.length; i++) hash = ((hash * 33) ^ part.charCodeAt(i)) >>> 0
    hash = ((hash * 33) ^ 124) >>> 0
  }

  return `${list.length}-${hash.toString(36)}`
}

/** Groups whose skills are copies of the same official skills (`''` is a bare, built-in id). */
const MIRROR_GROUPS = new Set(['', 'anthropic-skills', 'example-skills'])

/** A skill's name with its plugin, and a repeat of the plugin's name, taken off. */
function baseName(id: string): { group: string; base: string } {
  const colon = id.indexOf(':')
  if (colon < 0) return { group: '', base: id }
  const group = id.slice(0, colon)
  const name = id.slice(colon + 1)

  return { group, base: name.startsWith(`${group}-`) ? name.slice(group.length + 1) : name }
}

/**
 * The picked ids plus their twins: copies of the same skill under another
 * name in the same plugin (`canva:edit-design`, `canva:canva-edit-design`) or
 * in the official mirrors (`anthropic-skills:pptx`, `example-skills:pptx`).
 * Same-named skills of different plugins (`mempalace:audit`, `ultimate-coder:audit`) are not twins.
 */
export function withTwins(picked: readonly string[], all: readonly string[]): string[] {
  const byBase = new Map<string, string[]>()
  for (const id of all) {
    const { base } = baseName(id)
    byBase.set(base, [...(byBase.get(base) ?? []), id])
  }
  const out = new Set(picked)
  for (const id of picked) {
    const me = baseName(id)
    for (const other of byBase.get(me.base) ?? []) {
      const them = baseName(other)
      if (me.group === them.group || (MIRROR_GROUPS.has(me.group) && MIRROR_GROUPS.has(them.group))) out.add(other)
    }
  }

  return [...out]
}

export function pickPrompt(message: string, core: readonly string[], pairs: readonly CompatPair[] = []): string {
  const clashes = pairs.map(p => `${p.a} × ${p.b}: ${p.en}`).join('\n')

  return [
    `Always-on skills: ${core.join(', ') || 'none'}`,
    `Clashing plugin pairs (plugin = the part of an id before ":"):\n${clashes || 'none'}`,
    `Task message:\n${message.slice(0, PICK_PROMPT_CHARS)}`,
  ].join('\n\n')
}

/** Characters of a candidate's own SKILL.md that stage two reads. */
export const DETAIL_CHARS = 1500

const WHEN_HEADING = /^#{1,4}\s*(when to (use|activate|apply|invoke)|use (this skill )?when|when this skill)/im

/**
 * What stage two reads about one candidate: its full frontmatter description,
 * then its "when to use" section when it has one, else the start of its body.
 * That is where look-alike skills say how they differ.
 */
export function skillDetail(description: string, body: string): string {
  const flat = (text: string) => text.replace(/```[\s\S]*?```/g, ' ').replace(/\s+/g, ' ').trim()
  const head = flat(description)
  const at = body.search(WHEN_HEADING)
  const rest = flat(at >= 0 ? body.slice(at) : body)
  const room = DETAIL_CHARS - head.length - 1

  return room > 80 && rest ? `${head} ${rest.slice(0, room)}`.trim() : head.slice(0, DETAIL_CHARS)
}

/** Stage two's candidate block: the catalog line plus the skill's own words. */
export function candidateText(
  list: readonly SkillEntry[],
  tagMap: Readonly<Record<string, SkillTag>>,
  details: Readonly<Record<string, string>> = {},
): string {
  return list
    .map(s => {
      const line = catalogText([s], tagMap)
      const own = details[s.id] || s.description.trim() || tagMap[s.id]?.den || ''

      return own ? `${line}\n  description: ${own.replace(/\s+/g, ' ')}` : line
    })
    .join('\n')
}

type FinalPick = { task: string; skills: string[]; drop: string[] }

/**
 * Two final choices made apart become one. A skill both kept is surely needed;
 * one kept by a single vote is a loose extra. When the votes share nothing, or
 * only one answered, nothing is thrown away.
 */
export function voteFinal(a: FinalPick | undefined, b: FinalPick | undefined): FinalPick | undefined {
  const usable = [a, b].filter((x): x is FinalPick => x !== undefined && x.skills.length > 0)
  if (usable.length === 0) return undefined
  const [first, second] = usable
  if (!first) return undefined
  if (!second) return first
  const both = first.skills.filter(id => second.skills.includes(id))
  const skills = both.length > 0 ? both : [...new Set([...first.skills, ...second.skills])]

  // A drop switches a skill off, so it needs both votes too.
  return { task: first.task || second.task, skills, drop: first.drop.filter(id => second.drop.includes(id)) }
}

export function finalPrompt(message: string, task: string, candidates: string, core: readonly string[], pairs: readonly CompatPair[]): string {
  const clashes = pairs.map(p => `${p.a} × ${p.b}: ${p.en}`).join('\n')

  return [
    `Always-on skills: ${core.join(', ') || 'none'}`,
    `Clashing plugin pairs (plugin = the part of an id before ":"):\n${clashes || 'none'}`,
    `Candidates:\n${candidates}`,
    task ? `Task summary: ${task}` : '',
    `Task message:\n${message.slice(0, PICK_PROMPT_CHARS)}`,
  ]
    .filter(Boolean)
    .join('\n\n')
}

/** Stage one's reply: every candidate (strong fits first) and the strong fits alone. */
export function parseCandidates(
  text: string,
  known: ReadonlySet<string>,
): { task: string; all: string[]; strong: string[]; drop: string[] } | undefined {
  const fits = readFits(text, known)
  if (!fits) return undefined
  const all = [...new Set([...fits.strong, ...fits.related])].slice(0, PICK_CANDIDATES)
  const drop = Array.isArray(fits.drop) ? [...new Set(fits.drop.map(v => normalizeSkill(str(v, 300))).filter(id => known.has(id)))] : []

  return { task: fits.task, all, strong: fits.strong.filter(id => all.includes(id)), drop }
}

function readFits(text: string, known: ReadonlySet<string>): { task: string; strong: string[]; related: string[]; drop: unknown } | undefined {
  const parsed = extractJson(text)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined
  const r = parsed as Record<string, unknown>
  if (!Array.isArray(r.skills)) return undefined
  // A skill is a plain id (a strong fit) or { id, fit }.
  const strong: string[] = []
  const related: string[] = []
  for (const item of r.skills) {
    const isObject = item !== null && typeof item === 'object'
    const id = normalizeSkill(str(isObject ? (item as Record<string, unknown>).id : item, 300))
    if (!known.has(id)) continue
    const fit = isObject ? (item as Record<string, unknown>).fit : 'high'
    if (fit === 'medium' || fit === 'low') related.push(id)
    else strong.push(id)
  }

  return { task: str(r.task, 200), strong: [...new Set(strong)], related: [...new Set(related)], drop: r.drop }
}

export function parsePick(text: string, known: ReadonlySet<string>): { task: string; skills: string[]; drop: string[] } | undefined {
  const fits = readFits(text, known)
  if (!fits) return undefined
  const drop = Array.isArray(fits.drop)
    ? [...new Set(fits.drop.map(v => normalizeSkill(str(v, 300))).filter(id => known.has(id)))]
    : []
  // The strong fits are kept; the related ones only when nothing fits strongly, so a task never ends bare.
  const skills = fits.strong.length > 0 ? fits.strong : fits.related

  return { task: fits.task, skills, drop }
}

/**
 * The skills on for a task: every match and every always-on skill. A drop is
 * honoured only where an always-on skill and a match clash, and never takes both sides.
 */
export function resolvePick(input: {
  matched: readonly string[]
  core: readonly string[]
  drop: readonly string[]
  pairs: readonly CompatPair[]
  groupOf: (id: string) => string
}): string[] {
  const coreSet = new Set(input.core)
  const on = new Set([...input.matched, ...input.core])
  const clash = (x: string, y: string) => {
    const a = input.groupOf(x)
    const b = input.groupOf(y)

    return a !== b && input.pairs.some(p => (p.a === a && p.b === b) || (p.a === b && p.b === a))
  }
  for (const id of input.drop) {
    if (!on.has(id)) continue
    const isCoreSide = coreSet.has(id)
    const rival = [...on].some(other => other !== id && coreSet.has(other) !== isCoreSide && clash(id, other))
    if (rival) on.delete(id)
  }

  return [...on]
}

/** The new off list: everything not picked, except that a skill set by hand keeps its state. */
export function nextOff(all: readonly string[], on: readonly string[], manual: readonly string[], currentOff: readonly string[]): string[] {
  const onSet = new Set(on)
  const manualSet = new Set(manual)
  const offSet = new Set(currentOff)

  return all.filter(id => (manualSet.has(id) ? offSet.has(id) : !onSet.has(id)))
}

/** What the model is told: the shorter of the on list and the off list. */
export function offNote(all: readonly string[], off: readonly string[]): string {
  if (off.length === 0) return 'Skill Deck: every skill is on again for this chat.'
  const offSet = new Set(off)
  const on = all.filter(id => !offSet.has(id))
  if (on.length < off.length) {
    return `Skill Deck: only these skills are on for this chat; do not call any other skill: ${on.join(', ') || 'none'}.`
  }

  return `Skill Deck: these skills are turned off for this chat; do not call them: ${off.join(', ')}.`
}

// ---------------------------------------------------------------- context cost

/** Tokens each listed skill's line costs, about four characters a token. */
export function lineCosts(text: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    const match = LISTING_LINE.exec(line)
    if (match?.[1]) out[match[1]] = Math.ceil((line.length + 1) / 4)
  }

  return out
}

/** One skill's cost: its listed line, else an estimate from its description. */
export function costOf(entry: SkillEntry, costs: Readonly<Record<string, number>>): number {
  return costs[entry.id] ?? Math.ceil((entry.id.length + entry.description.length + 5) / 4)
}

/** Tokens the listing costs with the skills that are on, and the share saved. */
export function contextSummary(
  list: readonly SkillEntry[],
  off: ReadonlySet<string>,
  costs: Readonly<Record<string, number>>,
): { on: number; total: number; savedPct: number } {
  let on = 0
  let total = 0
  for (const entry of list) {
    const cost = costOf(entry, costs)
    total += cost
    if (!off.has(entry.id)) on += cost
  }

  return { on, total, savedPct: total > 0 ? Math.round((1 - on / total) * 100) : 0 }
}

export function formatTokens(n: number, lang: Lang): string {
  if (n < 1000) return String(n)
  const text = (n / 1000).toFixed(1)

  return `${lang === 'tr' ? text.replace('.', ',') : text}k`
}

// ---------------------------------------------------------------- skill sets

export const SETS_SYSTEM = [
  'You group Claude Code skills into named sets a user switches on with one click.',
  'A catalog of skills follows, one line each: id and what it is best at.',
  'Propose 4-6 sets for distinct kinds of work (for example game development, video making, web front end, documents),',
  'each with every skill that clearly fits it (at least 2). General coding-method skills belong in no set.',
  'Reply with JSON only: [{"tr": Turkish set name of 1-3 words, "en": English name, "ids": [skill ids]}].',
].join('\n')

export function setsPrompt(list: readonly SkillEntry[], tagMap: Readonly<Record<string, SkillTag>>): string {
  return list.map(s => `- ${s.id}: ${tagMap[s.id]?.en ?? s.description.slice(0, 80)}`).join('\n')
}

export function parseSets(text: string, known: ReadonlySet<string>, stamp: string): SkillSet[] {
  const parsed = extractJson(text)
  if (!Array.isArray(parsed)) return []
  const out: SkillSet[] = []
  for (const row of parsed) {
    if (!row || typeof row !== 'object') continue
    const r = row as Record<string, unknown>
    const ids = Array.isArray(r.ids) ? [...new Set(r.ids.map(v => normalizeSkill(str(v, 300))).filter(id => known.has(id)))] : []
    const tr = str(r.tr, 40)
    const en = str(r.en, 40)
    if (ids.length < 2 || (!tr && !en)) continue
    out.push({ id: `${stamp}-${out.length}`, tr: tr || en, en: en || tr, ids, suggested: true })
    if (out.length >= 8) break
  }

  return out
}

/** The off list for a set: everything that is neither in the set nor always on. */
export function offForSet(all: readonly string[], setIds: readonly string[], core: readonly string[]): string[] {
  const keep = new Set([...setIds, ...core])

  return all.filter(id => !keep.has(id))
}

// ---------------------------------------------------------------- eval

/** One task of an eval run: what was wanted, what the pick turned on. */
/**
 * The variants `/skill-deck eval ab` compares on the same tasks: the picker
 * model, each run twice, since the same prompt run again moves the numbers by
 * a few points. Earlier A/Bs (2026-12-01) settled stage two (off) and the
 * look-alike notes (off).
 */
export const AB_VARIANTS: readonly { key: string; choice: PickChoice; run: 1 | 2 }[] = [
  { key: 'haiku', choice: 'haiku', run: 1 },
  { key: 'sonnet', choice: 'sonnet', run: 1 },
  { key: 'opus', choice: 'opus', run: 1 },
  { key: 'haiku-again', choice: 'haiku', run: 2 },
  { key: 'sonnet-again', choice: 'sonnet', run: 2 },
  { key: 'opus-again', choice: 'opus', run: 2 },
]

export type EvalRow = {
  text: string
  gold: string[]
  /** Also acceptable beyond the gold; absent where the set does not say (no precision then). */
  ok?: string[]
  /** What the model picked (twins added): precision is judged on these. */
  matched: string[]
  /** Everything that ended up on, always-on skills included; hit and recall are judged on these. Absent: `matched`. */
  on?: string[]
  ms: number
  isAnswered: boolean
}
export type EvalSame = { expected: boolean; got?: boolean }

export type EvalScore = {
  tasks: number
  answered: number
  /** Share of tasks where the pick turned on at least one gold skill (a failed call is a miss). */
  hitRate: number
  /** Mean share of each task's gold skills that were turned on. */
  recall: number
  /** Mean number of skills the pick matched, always-on ones aside. */
  avgMatched: number
  avgMs: number
  sameAccuracy: number
  sameAnswered: number
  /** Share of picked skills that were gold or acceptable, over tasks that list `ok`; -1 when none do. */
  precision: number
}

export function scoreEval(rows: readonly EvalRow[], same: readonly EvalSame[]): EvalScore {
  const share = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 1000 : 0)
  const answered = rows.filter(r => r.isAnswered)
  let hits = 0
  let recallSum = 0
  let picked = 0
  let fitting = 0
  for (const row of rows) {
    const on = new Set(row.on ?? row.matched)
    const found = row.gold.filter(id => on.has(id)).length
    if (found > 0) hits += 1
    recallSum += row.gold.length > 0 ? found / row.gold.length : 0
    if (row.ok && row.isAnswered) {
      const fine = new Set([...row.gold, ...row.ok])
      picked += row.matched.length
      fitting += row.matched.filter(id => fine.has(id)).length
    }
  }
  const judged = same.filter(s => s.got !== undefined)

  return {
    tasks: rows.length,
    answered: answered.length,
    hitRate: share(hits, rows.length),
    recall: share(recallSum, rows.length),
    avgMatched: answered.length ? Math.round((answered.reduce((n, r) => n + r.matched.length, 0) / answered.length) * 10) / 10 : 0,
    avgMs: answered.length ? Math.round(answered.reduce((n, r) => n + r.ms, 0) / answered.length) : 0,
    sameAccuracy: share(judged.filter(s => s.got === s.expected).length, same.length),
    sameAnswered: judged.length,
    precision: rows.some(r => r.ok) ? share(fitting, picked) : -1,
  }
}

// ---------------------------------------------------------------- misc

export function chunk<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))

  return out
}

/** Runs `work` over `items`, at most `limit` at a time. */
export async function pool<T>(items: readonly T[], limit: number, work: (item: T) => Promise<void>): Promise<void> {
  let next = 0
  const lane = async () => {
    while (next < items.length) {
      const item = items[next++] as T
      try {
        await work(item)
      } catch {
        // one failure leaves the rest running
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane))
}

const TEXT = {
  title: { tr: 'Skill Deck', en: 'Skill Deck' },
  search: { tr: 'Ara…', en: 'Search…' },
  scanNew: { tr: 'Yenileri tara', en: 'Scan new' },
  compat: { tr: 'Uyumluluk', en: 'Compatibility' },
  compatPending: { tr: 'Uyumluluk henüz ölçülmedi', en: 'Compatibility not measured yet' },
  untagged: { tr: 'etiketleniyor…', en: 'tagging…' },
  noExample: { tr: 'Örnek video bulunamadı', en: 'No example video found' },
  watch: { tr: 'Videoyu aç', en: 'Open video' },
  makeVideo: {
    tr: 'Örnek video yap (bu skill bu bilgisayarda çalışır)',
    en: 'Make a sample video (runs this skill on this computer)',
  },
  makingVideo: { tr: 'Örnek video yapılıyor…', en: 'Making a sample video…' },
  videoWarn: {
    tr: 'Bu skill bu bilgisayarda bir ajanla çalıştırılacak: komut çalıştırabilir ve dosya yazabilir (yalnızca kendi klasörüne yazması istenir). Sadece güvendiğin skill için onayla.',
    en: 'An agent will run this skill on this computer: it can run commands and write files (it is told to write only to its own folder). Confirm only for a skill you trust.',
  },
  videoYes: { tr: 'Evet, yap', en: 'Yes, make it' },
  videoNo: { tr: 'Vazgeç', en: 'Cancel' },
  made: { tr: 'Bu skill ile yapılan örnek', en: 'Sample made with this skill' },
  found: { tr: 'İnternetten bulunan örnek', en: 'Example found online' },
  paid: { tr: 'ücretli', en: 'paid' },
  offNote: {
    tr: 'Bu skill Skill Deck panelinden bu sohbet için kapatıldı.',
    en: 'This skill was turned off for this chat in the Skill Deck panel.',
  },
  empty: { tr: 'Eşleşen skill yok.', en: 'No matching skill.' },
  idle: { tr: 'Hazır', en: 'Ready' },
  on: { tr: 'açık', en: 'on' },
  show: { tr: "Skill'ler ▾", en: 'Skills ▾' },
  hide: { tr: 'Gizle ▴', en: 'Hide ▴' },
  auto: { tr: 'Oto', en: 'Auto' },
  manualMode: { tr: 'Elle', en: 'Manual' },
  task: { tr: 'Görev', en: 'Task' },
  newPick: { tr: 'Skill Deck: yeni görev, açık skill', en: 'Skill Deck: new task, skills on' },
  unlock: { tr: 'Elle seçimleri sıfırla', en: 'Reset manual choices' },
  core: { tr: 'hep açık', en: 'always on' },
  picking: { tr: 'skill seçiliyor…', en: 'picking skills…' },
  tokens: { tr: 'token', en: 'tokens' },
  saved: { tr: 'tasarruf', en: 'saved' },
  sets: { tr: 'Setler', en: 'Sets' },
  setsPending: { tr: 'Setler taramadan sonra önerilir.', en: 'Sets are suggested after the scan.' },
  setName: { tr: 'Set adı…', en: 'Set name…' },
  saveSet: { tr: 'Açık olanları set olarak kaydet', en: 'Save the ones on as a set' },
  setApplied: { tr: 'Skill Deck: set açıldı, Elle moda geçildi', en: 'Skill Deck: set on, switched to manual' },
  evalStarted: { tr: 'Skill Deck ölçümü başladı; birkaç dakika sürer. Bittiğinde bildirim çıkar.', en: 'Skill Deck eval started; it takes a few minutes. A toast says when it is done.' },
  evalBusy: { tr: 'Bir ölçüm zaten sürüyor.', en: 'An eval is already running.' },
  evalNotReady: { tr: 'Önce tarama skill etiketlerini bitirmeli; etiketli skill', en: 'The scan has to tag the skills first; tagged' },
  evalDone: { tr: 'Skill Deck ölçümü bitti', en: 'Skill Deck eval done' },
  abStarted: { tr: 'Skill Deck model ölçümü başladı: Haiku, Sonnet ve Opus her biri iki kez; 15-30 dakika sürebilir. Bittiğinde bildirim çıkar.', en: 'Skill Deck model A/B started: Haiku, Sonnet and Opus twice each; it can take 15-30 minutes. A toast says when it is done.' },
  pickModel: { tr: 'Seçici model', en: 'Picker model' },
  costX: { tr: 'maliyet', en: 'cost' },
  defaultModel: { tr: 'varsayılan', en: 'default' },
  usageLine: { tr: 'Seçildi {p} · Kullanıldı {u} · Kapattın {r}', en: 'Picked {p} · Used {u} · You turned off {r}' },
  seldomMark: { tr: 'nadiren işe yarıyor; seçici artık ancak açıkça istenince açar', en: 'rarely useful; the picker now turns it on only when asked outright' },
  usageReset: { tr: 'Kullanım verisini sıfırla', en: 'Reset use data' },
  abDone: { tr:'Skill Deck A/B bitti (isabet/kapsama/kesinlik)', en: 'Skill Deck A/B done (hit/recall/precision)' },
} as const

export type TextKey = keyof typeof TEXT

export function t(lang: Lang, key: TextKey): string {
  return TEXT[key][lang]
}

export const PHASES: Record<string, Record<Lang, string>> = {
  inventory: { tr: 'Skill\'ler bulunuyor', en: 'Finding skills' },
  tagging: { tr: 'Etiketleniyor', en: 'Tagging' },
  research: { tr: 'İnternette araştırılıyor', en: 'Researching online' },
  compat: { tr: 'Uyumluluk ölçülüyor', en: 'Measuring compatibility' },
  lookalike: { tr: 'Benzer skill notları yazılıyor', en: 'Writing look-alike notes' },
  video: { tr: 'Video örnekleri', en: 'Video examples' },
  sets: { tr: 'Setler öneriliyor', en: 'Suggesting sets' },
  eval: { tr: 'Ölçülüyor', en: 'Measuring' },
}
