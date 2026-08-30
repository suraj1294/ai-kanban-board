export interface User {
  id: string
  name: string
  email: string
  avatar_url?: string | null
  created_at?: string
}

export interface AuthPayload {
  user: User
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput extends LoginInput {
  name: string
}

export interface ProfileUpdateInput {
  name: string
  avatar_url?: string | null
}
