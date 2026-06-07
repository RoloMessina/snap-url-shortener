export interface AuthUser {
  id: number
  email: string
  name: string
  createdAt: string
}

export interface AuthResult {
  token: string
  user: AuthUser
}
