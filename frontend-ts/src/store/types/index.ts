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

// Контракт согласован с @hexlet/chat-server:
// POST/GET /api/v1/messages и событие сокета newMessage возвращают
// { id, body, channelID, username, removable }.
// token / timestamp / text / channelId в контракте бэкенда отсутствуют.
export interface Message {
  id: string
  body: string
  channelID: string
  username: string
  removable: boolean
}

export type NewMessage = Pick<Message, 'body' | 'channelID' | 'username'>

// Полезная нагрузка события сокета removeChannel
// (см. @hexlet/chat-server: app.io.emit('removeChannel', { id }))
export interface RemovedChannel {
  id: string
}
