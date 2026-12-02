export interface UserCredentials {
  username: string
  password: string
}

export interface AuthResponse {
  token: string
  username: string
}

export interface TokenState {
  token: string | null
}

export interface Channel {
  id: string
  name: string
  removable: boolean
}

export interface Message {
  id: string
  body: string
  channelID: string
  username: string
}

export type NewMessage = Pick<Message, 'body' | 'channelID' | 'username'>
