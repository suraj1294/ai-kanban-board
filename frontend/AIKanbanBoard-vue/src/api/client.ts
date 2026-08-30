import axios from 'axios'
import type { AxiosResponse } from 'axios'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
})

api.interceptors.response.use(
  (res: AxiosResponse) => res,
  (error) => {
    const message =
      error.response?.data?.error || error.message || 'Something went wrong'

    if (error.response?.status === 401 && !location.pathname.startsWith('/login')) {
      location.assign('/login')
    }

    return Promise.reject(new Error(message))
  },
)

export default api
