import { expect, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

import { wrapText } from '../hooks/brief'

const TOOL = 'mcp__catchup__show'
const KEY = 'catchup-t1'

const BRIEF = {
  now: 'Prod 572e1cc2 (Dec 16) · queue empty',
  sections: [
    {
      title: 'Decide',
      hint: 'answer by number',
      items: [
        { line: 'Locked stub shows the team name at lock?', note: "I'd pick yes", detail: ['ROADMAP entry 9 says it does.'] },
        { line: 'Anyone still edit goals in the DW app?', detail: ['If no, entry 11 deletes the sync.'] },
      ],
    },
  ],
  next: 'Once you answer: cleanup, then Next #1.',
}

const TOOL_USE = {
  plugin: 'catchup',
  surface: 'terminal',
  component: 'ToolUse',
  props: { tool_use_id: 't1', tool: TOOL, input: BRIEF, isRunning: false, isErrored: false, isInterrupted: false },
} as const

const start = async (...[$, on]: Parameters<TestBody>) => {
  on('session.start', (_$, e) => ({ cwd: e.cwd }))
  on('tool.register', () => ({ value: { tool: TOOL } }))
  on('ui.render', ($, e) => {
    const { Box } = $.ui.resolve(e)
    return <Box />
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
}

test('the tool answers a valid brief with a string and refuses a malformed one', async ($, on) => {
  await start($, on)
  const shown = await $.tool.call({ tool: TOOL, tool_use_id: 't1', ...BRIEF })
  expect(shown).toMatchObject({ result: 'Shown to Bryan: 2 lines. Do not repeat the brief in your reply.' })
  const refused = await $.tool.call({ tool: TOOL, tool_use_id: 't2', now: 'x', sections: [{ title: 'Decide' }], next: 'y' })
  expect(refused).toHaveProperty('deny')
})

test('a click opens a line, arrows and Enter open the next, a closes everything', async ($, on) => {
  await start($, on)
  const ui = await $.ui.mount(TOOL_USE)
  await ui.resize({ columns: 80, rows: 12, in: KEY })
  expect(await ui.find({ in: KEY, text: '    · ROADMAP entry 9 says it does.' })).toBeUndefined()

  // Rows: now, blank, title, item 1.
  await ui.pointer({ type: 'down', x: 2, y: 3, button: 'left', in: KEY })
  expect(await ui.find({ in: KEY, text: '    · ROADMAP entry 9 says it does.' })).toBeDefined()

  await ui.key({ key: 'down', in: KEY })
  await ui.key({ key: 'return', in: KEY })
  expect(await ui.find({ in: KEY, text: '    · If no, entry 11 deletes the sync.' })).toBeDefined()

  await ui.key({ key: 'a', in: KEY })
  expect(await ui.find({ in: KEY, text: '    · ROADMAP entry 9 says it does.' })).toBeUndefined()
  await ui.unmount()
})

test('alt+↓ lands on the first line, alt+Enter opens it, alt+↑ stays on the first', async ($, on) => {
  await start($, on)
  const ui = await $.ui.mount(TOOL_USE)
  await ui.resize({ columns: 80, rows: 12, in: KEY })

  await ui.press({ key: 'down' })
  await ui.press({ key: 'return' })
  expect(await ui.find({ in: KEY, text: '    · ROADMAP entry 9 says it does.' })).toBeDefined()

  await ui.press({ key: 'down' })
  await ui.press({ key: 'up' })
  await ui.press({ key: 'return' })
  expect(await ui.find({ in: KEY, text: '    · ROADMAP entry 9 says it does.' })).toBeUndefined()
  await ui.unmount()
})

test('wrapText keeps every row within the width', () => {
  const lines = wrapText('one two three four five six seven eight nine ten eleven twelve', 20)
  expect(lines.every(line => line.length <= 20)).toBe(true)
  expect(lines.join(' ')).toBe('one two three four five six seven eight nine ten eleven twelve')
})
