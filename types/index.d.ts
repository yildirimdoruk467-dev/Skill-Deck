/** One skill found on disk or in the skill listing. */
export type SkillEntry = {
  /** The name the Skill tool takes: `plugin:skill`, or a bare name. */
  id: string
  /** The group it is shown under: a plugin's name, `personal`, `project` or `built-in`. */
  group: string
  /** Absolute path of its SKILL.md; empty for a built-in skill. */
  path: string
  /** The description its frontmatter or the listing gives. */
  description: string
  /** size:mtime of SKILL.md, to notice a changed skill. */
  stamp: string
}

/** What the cheap model wrote about one skill, in both languages. */
export type SkillTag = {
  tr: string
  en: string
  dtr: string
  den: string
  isVideo: boolean
  isPaid: boolean
  stamp: string
  /** 3-5 short English bullets: the work it is strong at (auto mode reads these). */
  strong?: string[]
  /** Where it should not be used, one short English phrase. */
  avoid?: string
  /** A general working-method or quality skill that helps on almost any task. */
  core?: boolean
}

/** A named group of skills switched on with one click. */
export type SkillSet = {
  id: string
  tr: string
  en: string
  ids: string[]
  /** Proposed by the scan rather than saved by the user. */
  suggested: boolean
}

/** What auto mode picked for the current task. */
export type AutoPick = {
  /** One-line summary of the task the pick was made for. */
  task: string
  /** Skill ids auto mode turned on. */
  on: string[]
}

/** What the web research found about one plugin. */
export type GroupInfo = {
  tr: string
  en: string
  url?: string
}

/** One pair of plugins that may not get along, and how much it costs the bar. */
export type CompatPair = {
  a: string
  b: string
  penalty: number
  tr: string
  en: string
}

/** A video example for one skill: four or more frames as data URIs. */
export type FrameSet = {
  status: 'found' | 'made' | 'none'
  frames: string[]
  url?: string
}

/** A plugin's short best-at label, shown under its name. */
export type GroupTag = { tr: string; en: string }

export type Progress = {
  phase: string
  done: number
  total: number
}

export type Lang = 'tr' | 'en'

declare module 'claude-code' {
  interface PluginState {
    'skill-deck': {
      inventory: Shaped<SkillEntry[]>
      tags: Shaped<Record<string, SkillTag>>
      groups: Shaped<Record<string, GroupInfo>>
      groupTags: Shaped<Record<string, GroupTag>>
      compat: Shaped<CompatPair[]>
      frames: Shaped<Record<string, FrameSet>>
      off: string[]
      open: string[]
      selected: string
      query: string
      lang: Lang
      progress: Progress | null
      told: string
      bandOpen: boolean
      auto: boolean
      manual: string[]
      coreEdits: Record<string, boolean>
      pick: AutoPick | null
      picking: boolean
      sets: Shaped<SkillSet[]>
      setName: string
      costs: Shaped<Record<string, number>>
      lookalikes: Shaped<Record<string, string>>
      pickModel: 'haiku' | 'sonnet' | 'opus'
      videoAsk: string
      modelAb: Shaped<{ date: string; results: Record<string, unknown> } | null>
      usage: Shaped<Record<string, { picked: number; used: number; rejected: number }>>
    }
  }
}
