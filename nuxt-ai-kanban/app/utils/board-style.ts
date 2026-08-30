const COLUMN_ACCENTS = [
  { dot: '#f43f5e', soft: 'rgba(244, 63, 94, 0.06)', ring: 'rgba(244, 63, 94, 0.22)' },
  { dot: '#f59e0b', soft: 'rgba(245, 158, 11, 0.07)', ring: 'rgba(245, 158, 11, 0.24)' },
  { dot: '#0ea5e9', soft: 'rgba(14, 165, 233, 0.06)', ring: 'rgba(14, 165, 233, 0.22)' },
  { dot: '#8b5cf6', soft: 'rgba(139, 92, 246, 0.06)', ring: 'rgba(139, 92, 246, 0.22)' },
  { dot: '#10b981', soft: 'rgba(16, 185, 129, 0.06)', ring: 'rgba(16, 185, 129, 0.22)' },
  { dot: '#ec4899', soft: 'rgba(236, 72, 153, 0.06)', ring: 'rgba(236, 72, 153, 0.22)' },
]

export function columnAccent(index = 0) {
  return COLUMN_ACCENTS[((index % COLUMN_ACCENTS.length) + COLUMN_ACCENTS.length) % COLUMN_ACCENTS.length]!
}

export function initials(name = ''): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('') || '?'
}

export function colorFromId(id = ''): string {
  const palette = ['#2f8159', '#2c9c8f', '#6f9b54', '#5f7da6', '#c26a45', '#9a7b3c', '#a05d7d']
  let hash = 0
  for (let index = 0; index < id.length; index += 1) {
    hash = id.charCodeAt(index) + ((hash << 5) - hash)
  }
  return palette[Math.abs(hash) % palette.length]!
}
