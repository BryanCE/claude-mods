import type { Register } from 'claude-code'

import type { Brief, BriefItem, BriefSection } from '../types'

// The model hands the brief to one tool; the transcript draws that call as the
// brief itself, each line opening to its detail, and the call's result as nothing.
const TOOL_NAME = 'show'
const TOOL = 'mcp__catchup__show'
const DESCRIPTION = `Shows Bryan a catch-up brief in the terminal: a status line, then titled sections of one-line items that each open to their detail. Use it for the /catchup brief. Each item's line is a plain name and a few words; proof (paths, commits, quotes) goes in detail, one fact per entry. note is a short dim suffix, such as your pick on a decision.`

const ITEM_SCHEMA = {
  type: 'object',
  properties: {
    line: { type: 'string', description: 'The one-line summary, always shown.' },
    note: { type: 'string', description: 'A short dim suffix: your pick, a blocker, a why.' },
    detail: { type: 'array', items: { type: 'string' }, description: 'What the line opens to, one fact per entry.' },
  },
  required: ['line', 'detail'],
}

const INPUT_SCHEMA = {
  type: 'object',
  properties: {
    now: { type: 'string', description: 'One status line: what is live, the queue, the tree.' },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          hint: { type: 'string', description: 'A dim note beside the title.' },
          items: { type: 'array', items: ITEM_SCHEMA },
        },
        required: ['title', 'items'],
      },
    },
    next: { type: 'string', description: 'The one action you take once Bryan answers.' },
  },
  required: ['now', 'sections', 'next'],
}

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const parseItem = (v: unknown): BriefItem | null => {
  if (!isRecord(v) || !isText(v.line) || !Array.isArray(v.detail)) return null
  const detail = v.detail.filter(isText)
  return isText(v.note) ? { line: v.line, note: v.note, detail } : { line: v.line, detail }
}

const parseSection = (v: unknown): BriefSection | null => {
  if (!isRecord(v) || !isText(v.title) || !Array.isArray(v.items)) return null
  const items = v.items.map(parseItem)
  if (items.some(item => item === null)) return null
  const parsed = items.filter((item): item is BriefItem => item !== null)
  return isText(v.hint) ? { title: v.title, hint: v.hint, items: parsed } : { title: v.title, items: parsed }
}

export const parseBrief = (v: unknown): Brief | null => {
  if (!isRecord(v) || !isText(v.now) || !isText(v.next) || !Array.isArray(v.sections)) return null
  const sections = v.sections.map(parseSection)
  if (sections.some(section => section === null)) return null
  return { now: v.now, next: v.next, sections: sections.filter((s): s is BriefSection => s !== null) }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.tool.register({ name: TOOL_NAME, description: DESCRIPTION, inputSchema: INPUT_SCHEMA, isDeferred: false })
    return started
  })

  on('tool.call', { tool: TOOL }, ($, e) => {
    const brief = parseBrief(e)
    if (brief === null) return { deny: 'Not shown: the input does not match the schema (now, sections[].title, sections[].items[].line and detail, next).' }
    const lines = brief.sections.reduce((n, s) => n + s.items.length, 0)
    return { result: `Shown to Bryan: ${lines} lines. Do not repeat the brief in your reply.` }
  })

  on('ui.render', { component: 'ToolUse' }, ($, e, next) => {
    if (e.props.tool !== TOOL || e.props.isExpanded === true) return next(e)
    const brief = parseBrief(e.props.input)
    if (brief === null) return next(e)
    const elements = $.ui.resolve(e)
    if (!('Client' in elements)) return next(e)
    const { Client } = elements
    return <Client key={`catchup-${e.props.tool_use_id}`} module="./brief.tsx" props={brief} />
  })

  on('ui.render', { component: 'ToolResult' }, ($, e, next) => {
    if (e.props.tool !== TOOL || e.props.isErrored || e.props.isExpanded === true) return next(e)
    const { Box } = $.ui.resolve(e)
    return <Box />
  })
}
