import api from './client'
import type {
  LoginInput,
  RegisterInput,
  AuthPayload,
  User,
} from '@/types'

export const authApi = {
  register: (data: RegisterInput): Promise<AuthPayload> =>
    api.post('/auth/register', data).then((r) => r.data),

  login: (data: LoginInput): Promise<AuthPayload> =>
    api.post('/auth/login', data).then((r) => r.data),

  logout: (): Promise<{ ok: true }> =>
    api.post('/auth/logout').then((r) => r.data),

  me: (): Promise<User> =>
    api.get('/auth/me').then((r) => r.data.user),
}
