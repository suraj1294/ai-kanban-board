interface StreamSummaryOptions {
  onChunk?: (text: string, fullText: string) => void
  onThinking?: (message: string) => void
  smooth?: boolean
}

interface SseEvent {
  event: string
  data: string
}

export async function streamAiBoardSummary(boardId: string, options: StreamSummaryOptions = {}): Promise<string> {
  const response = await fetch(`/api/boards/${encodeURIComponent(boardId)}/ai/summary/stream`, {
    method: 'POST',
    headers: { Accept: 'text/event-stream' },
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }
  if (!response.body) throw new Error('AI summary stream is not available')

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let streamedText = ''
  let displayedText = ''
  let pendingText = ''
  let markdown = ''
  let drainPromise: Promise<void> | null = null
  const smooth = options.smooth !== false

  const drainPendingText = async () => {
    while (pendingText) {
      const next = smooth ? pendingText.slice(0, nextTypewriterSliceSize(pendingText)) : pendingText
      pendingText = pendingText.slice(next.length)
      displayedText += next
      options.onChunk?.(next, displayedText)
      if (smooth && pendingText) await delay(14)
    }
  }

  const enqueueChunk = (text: string) => {
    streamedText += text
    pendingText += text
    drainPromise ||= drainPendingText().finally(() => {
      drainPromise = null
    })
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const events = buffer.split(/\n\n|\r\n\r\n/)
    buffer = events.pop() || ''

    for (const event of events) {
      const parsed = parseSseEvent(event)
      if (!parsed) continue

      if (parsed.event === 'thinking') {
        const payload = JSON.parse(parsed.data) as { message?: string }
        if (payload.message) options.onThinking?.(payload.message)
        continue
      }

      if (parsed.event === 'chunk') {
        const payload = JSON.parse(parsed.data) as { text?: string }
        const text = payload.text || ''
        if (!text) continue
        enqueueChunk(text)
        continue
      }

      if (parsed.event === 'done') {
        const payload = JSON.parse(parsed.data) as { markdown?: string }
        markdown = payload.markdown || streamedText
        continue
      }

      if (parsed.event === 'error') {
        const payload = JSON.parse(parsed.data) as { error?: string }
        throw new Error(payload.error || 'Could not summarize board')
      }
    }
  }

  if (buffer.trim()) {
    const parsed = parseSseEvent(buffer)
    if (parsed?.event === 'thinking') {
      const payload = JSON.parse(parsed.data) as { message?: string }
      if (payload.message) options.onThinking?.(payload.message)
    } else if (parsed?.event === 'done') {
      const payload = JSON.parse(parsed.data) as { markdown?: string }
      markdown = payload.markdown || streamedText
    } else if (parsed?.event === 'error') {
      const payload = JSON.parse(parsed.data) as { error?: string }
      throw new Error(payload.error || 'Could not summarize board')
    }
  }

  if (drainPromise) await drainPromise

  const result = (markdown || streamedText).trim()
  if (!result) throw new Error('AI returned an unexpected response')
  return result
}

function nextTypewriterSliceSize(text: string): number {
  if (text.startsWith('\n')) return 1
  if (text.length < 24) return 2
  return 4
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => globalThis.setTimeout(resolve, ms))
}

function parseSseEvent(raw: string): SseEvent | null {
  const lines = raw.split(/\r?\n/)
  let event = 'message'
  const data: string[] = []

  for (const line of lines) {
    if (line.startsWith('event:')) event = line.slice(6).trim()
    if (line.startsWith('data:')) data.push(line.slice(5).trim())
  }

  if (!data.length) return null
  return { event, data: data.join('\n') }
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const payload = await response.json() as { error?: string }
    return payload.error || 'Could not summarize board'
  } catch {
    return 'Could not summarize board'
  }
}
