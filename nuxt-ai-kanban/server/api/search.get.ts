import { getQuery, setResponseStatus } from 'h3'
import { searchService } from '../services/search.service'
import { toApiError } from '../utils/api-error'
import { requireUser } from '../utils/require-user'

export default defineEventHandler(async (event) => {
  try {
    const user = await requireUser(event)
    const query = getQuery(event)
    const q = typeof query.q === 'string' ? query.q : ''
    return await searchService.searchWorkspace(user.id, q)
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return { error: apiError.message }
  }
})
