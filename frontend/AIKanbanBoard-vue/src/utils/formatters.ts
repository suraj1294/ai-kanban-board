import { formatDistanceToNow, format, isPast, isToday, isTomorrow } from 'date-fns'

export const relativeTime = (date: string | null | undefined): string => {
  if (!date) return ''
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true })
  } catch {
    return ''
  }
}

export const formatDueDate = (
  date: string | null | undefined,
): { label: string; overdue: boolean } | null => {
  if (!date) return null
  const d = new Date(date)
  if (isToday(d)) return { label: 'Today', overdue: false }
  if (isTomorrow(d)) return { label: 'Tomorrow', overdue: false }
  return { label: format(d, 'MMM d'), overdue: isPast(d) }
}
