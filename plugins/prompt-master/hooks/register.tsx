import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderSurface } from 'claude-code'

const COMMAND = 'prompt-master'
const MODEL = 'sonnet'

const isBusy = atom({ plugin: 'prompt-master', key: 'isBusy' } as const, false)
const original = atom({ plugin: 'prompt-master', key: 'original' } as const, null)

const SYSTEM = `You are Prompt Master, an expert prompt engineer. The user gives you a rough prompt they are about to send to Claude, an AI coding and writing assistant. Rewrite it into a clearer, more effective prompt.

Rules:
- Keep the user's intent, scope and every concrete detail (names, paths, ticket numbers, code, error text). Never invent facts, files or requirements.
- State the goal first, then the relevant context, then constraints, then the expected output (format, length, done criteria) where the rough prompt implies them.
- Fix spelling and grammar; remove filler and ambiguity; split a run-on request into short numbered steps when it has several parts.
- Keep code blocks, quoted errors and file paths exactly as written.
- If something essential is missing, add a short bracketed placeholder such as [which environment?] instead of guessing.
- Match the user's language. Keep it concise: a better prompt, not a longer one.
- Write the prompt in the user's voice, addressed to the assistant.

Reply with the rewritten prompt only: no preamble, no explanation, no surrounding quotes or code fence.`

function cleanReply(text: string): string {
  let result = text.trim()
  const fenced = result.match(/^```[a-zA-Z]*\n([\s\S]*?)\n```$/)
  const inner = fenced?.[1]
  if (inner !== undefined) {
    result = inner.trim()
  }
  return result
}

async function improve($: EngineInterface, rough: string): Promise<string | null> {
  const reply = await $.model.complete({
    model: MODEL,
    system: SYSTEM,
    prompt: `<rough_prompt>\n${rough}\n</rough_prompt>`,
    maxTokens: 2048,
    effort: 'low',
    timeoutMs: 60000,
  })

  if (!reply.isAnswered) {
    $.ui.toast(`Prompt Master could not rewrite the prompt (${reply.reason}).`)
    return null
  }

  const better = cleanReply(reply.text)
  if (better.length === 0) {
    $.ui.toast('Prompt Master got an empty reply; your draft is unchanged.')
    return null
  }
  return better
}

// The desktop app may draw its own composer, which a fill cannot reach: fall back to the clipboard so the rewrite is never lost.
async function putInBox($: EngineInterface, text: string, surface: RenderSurface | undefined): Promise<void> {
  const filled = await $.prompt.fill({ text, mode: 'replace' })
  if (filled.isFilled) {
    return
  }
  await $.ui.copy({ text, surface })
  $.ui.toast('Rewritten prompt copied to the clipboard; paste it into the box.')
}

async function rewrite($: EngineInterface, rough: string, surface: RenderSurface | undefined): Promise<boolean> {
  if (await read($, isBusy)) {
    return false
  }
  if (rough.trim().length === 0) {
    $.ui.toast('Type a rough prompt first, then press Prompt Master.')
    return false
  }

  await update($, isBusy, () => true)
  $.ui.status('Prompt Master: rewriting…')
  try {
    const better = await improve($, rough)
    if (better === null) {
      return false
    }
    await update($, original, () => rough)
    await putInBox($, better, surface)
    return true
  } finally {
    $.ui.status(undefined)
    await update($, isBusy, () => false)
  }
}

async function undo($: EngineInterface, surface: RenderSurface): Promise<void> {
  const previous = await read($, original)
  if (previous === null) {
    return
  }
  await putInBox($, previous, surface)
  await update($, original, () => null)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: COMMAND,
      description: 'Rewrite a rough prompt into a better one: /prompt-master <rough prompt>',
    })
    return next(e)
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    const rough = e.args.trim().length > 0 ? e.args : (await $.prompt.read()).text
    const isDone = await rewrite($, rough, undefined)
    return { text: isDone ? 'Prompt Master put the rewritten prompt in your box. Review it, then send.' : 'Prompt Master left your prompt unchanged.' }
  }).catch(() => ({ text: 'Prompt Master hit an error; your prompt is unchanged.' }))

  // A sent prompt makes the stored original stale, so Undo disappears.
  on('prompt.submit', async ($, e, next) => {
    if ((await read($, original)) !== null) {
      await update($, original, () => null)
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) {
      return next(e)
    }

    const { Box, Button, Text } = $.ui.resolve(e)
    const busy = await read($, isBusy)
    const canUndo = (await read($, original)) !== null

    return (
      <Box flexDirection="row" gap={1}>
        <Button
          key="prompt-master"
          label={busy ? '✨ Rewriting…' : '✨ Prompt Master'}
          onPress={async press => {
            const { text } = await $.prompt.read()
            await rewrite($, text, press.surface)
          }}
        />
        {canUndo && !busy && (
          <Button key="prompt-master-undo" label="Undo" onPress={press => undo($, press.surface)} />
        )}
        {busy && <Text dimColor>improving your prompt…</Text>}
      </Box>
    )
  })
}
