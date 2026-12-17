/** One brief line: the summary always shown, its detail shown when opened. */
export type BriefItem = { line: string; note?: string; detail: string[] }

/** A titled group of lines: Decide, Next, Waiting, Stale. */
export type BriefSection = { title: string; hint?: string; items: BriefItem[] }

/** What the model hands the show tool: the whole brief. */
export type Brief = { now: string; sections: BriefSection[]; next: string }

declare module 'claude-code' {
  interface McpToolInputs {
    mcp__catchup__show: Brief
  }
}

/** The view's own state: which lines are open and where the cursor sits. */
export type BriefState = { open: number[]; cursor: number }
