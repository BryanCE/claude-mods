import type { ClientKeyEvent, ClientModule, ClientPointerEvent, ClientSurface, RenderNode } from 'claude-code'

import type { Brief, BriefState } from '../types'

// Every row is exactly one terminal row (summaries truncate, longer text is
// wrapped here), so a click's row picks its line without measuring.
type Row = { node: RenderNode; item: number | null }

const FALLBACK_COLUMNS = 80
const DETAIL_INDENT = '    · '
const WRAP_INDENT = '      '
const CLOSED: BriefState = { open: [], cursor: -1 }

export const wrapText = (text: string, width: number): string[] => {
  const limit = Math.max(10, width)
  return text.split(/\s+/).filter(Boolean).reduce<string[]>((lines, word) => {
    const last = lines.at(-1)
    if (last !== undefined && last.length + 1 + word.length <= limit) {
      lines[lines.length - 1] = `${last} ${word}`
      return lines
    }
    const pieces = word.match(new RegExp(`.{1,${limit}}`, 'g')) ?? [word]
    return [...lines, ...pieces]
  }, [])
}

const toggled = (state: BriefState, item: number): BriefState => ({
  cursor: item,
  open: state.open.includes(item) ? state.open.filter(n => n !== item) : [...state.open, item],
})

const allToggled = (state: BriefState, count: number): BriefState => ({
  cursor: state.cursor,
  open: state.open.length === count ? [] : Array.from({ length: count }, (_, i) => i),
})

const keyed = (state: BriefState, key: string, count: number): BriefState | null => {
  const cursor = Math.max(0, state.cursor)
  if (key === 'down') return { ...state, cursor: Math.min(count - 1, state.cursor + 1) }
  if (key === 'up') return { ...state, cursor: Math.max(0, state.cursor - 1) }
  if (key === 'return' || key === ' ' || key === 'right' || key === 'left') return toggled(state, cursor)
  if (key === 'a') return allToggled(state, count)
  return null
}

// ctrl+alt+↑, ctrl+alt+↓ and ctrl+alt+Enter reach the brief from the prompt: each footer
// Button carries an engine action that ~/.claude/keybindings.json binds to
// that chord, so the press is the key the brief's own onKey would get.
const HOTKEYS = [
  { key: 'up', label: 'ctrl+alt+↑', action: 'pane:previous' },
  { key: 'down', label: 'ctrl+alt+↓', action: 'pane:next' },
  { key: 'return', label: 'ctrl+alt+Enter open', action: 'pane:close' },
] as const

const buildRows = (brief: Brief, state: BriefState, surface: ClientSurface<BriefState>, width: number, press: (key: string) => void): Row[] => {
  const { Box, Button, Text } = surface.elements
  const blank: Row = { node: <Text> </Text>, item: null }
  const rows: Row[] = wrapText(brief.now, width).map(line => ({ node: <Text bold>{line}</Text>, item: null }))
  let flat = 0

  for (const section of brief.sections) {
    rows.push(blank, {
      item: null,
      node: (
        <Text wrap="truncate">
          <Text bold color="claude">{section.title}</Text>
          {section.hint === undefined ? null : <Text dimColor>{`  ${section.hint}`}</Text>}
        </Text>
      ),
    })
    section.items.forEach((entry, n) => {
      const item = flat++
      const isOpen = state.open.includes(item)
      rows.push({
        item,
        node: (
          <Text wrap="truncate">
            <Text color={state.cursor === item ? 'suggestion' : 'claude'}>{isOpen ? '▾ ' : '▸ '}</Text>
            <Text bold={state.cursor === item}>{`${n + 1}. ${entry.line}`}</Text>
            {entry.note === undefined ? null : <Text dimColor>{`  ${entry.note}`}</Text>}
          </Text>
        ),
      })
      if (!isOpen) return
      for (const fact of entry.detail) {
        wrapText(fact, width - DETAIL_INDENT.length).forEach((line, k) => {
          rows.push({ item, node: <Text>{`${k === 0 ? DETAIL_INDENT : WRAP_INDENT}${line}`}</Text> })
        })
      }
    })
  }

  rows.push(blank, ...wrapText(brief.next, width).map(line => ({ node: <Text bold>{line}</Text>, item: null })))
  rows.push({
    item: null,
    node: (
      <Box flexDirection="row">
        {HOTKEYS.map(hotkey => (
          <Button key={hotkey.key} plain dimColor action={hotkey.action} onPress={() => press(hotkey.key)}>{`${hotkey.label} `}</Button>
        ))}
        <Text dimColor wrap="truncate">· click a line · ↑↓ Enter · a opens all</Text>
      </Box>
    ),
  })
  return rows
}

const BriefView: ClientModule<Brief, BriefState> = (brief, surface) => {
  const { Box } = surface.elements
  const state = surface.state ?? CLOSED
  const width = surface.columns > 0 ? surface.columns : FALLBACK_COLUMNS
  const count = brief.sections.reduce((n, s) => n + s.items.length, 0)
  const pressKey = (key: string) => {
    const nextState = count > 0 ? keyed(surface.state ?? CLOSED, key, count) : null
    if (nextState !== null) surface.setState(nextState)
  }
  const rows = buildRows(brief, state, surface, width, pressKey)

  surface.onPointer((event: ClientPointerEvent) => {
    const item = event.type === 'down' && event.button === 'left' ? rows[event.y]?.item : undefined
    if (item !== undefined && item !== null) surface.setState(toggled(surface.state ?? CLOSED, item))
  })
  surface.onKey((event: ClientKeyEvent) => pressKey(event.key))

  return <Box flexDirection="column">{rows.map(row => row.node)}</Box>
}

export default BriefView
