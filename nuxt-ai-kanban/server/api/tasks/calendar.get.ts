import { setResponseStatus } from 'h3'
import { calendarService } from '../../services/calendar.service'
import { toApiError } from '../../utils/api-error'
import { requireUser } from '../../utils/require-user'

export default defineEventHandler(async (event) => {
  try {
    const user = await requireUser(event)
    return await calendarService.listDueTasks(user.id)
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return { error: apiError.message }
  }
})
