import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { TestUserCredentials } from './data';

export interface AuthResponse {
  token: string;
  username: string;
}

export interface Channel {
  id: string;
  name: string;
  removable: boolean;
}

export interface Message {
  id: string;
  body: string;
  channelID: string;
  username: string;
  removable: boolean;
}

export type AuthenticatedUser = TestUserCredentials & AuthResponse;

const authHeaders = (token: string): Record<string, string> => ({
  Authorization: `Bearer ${token}`,
});

const fail = async (response: APIResponse, action: string): Promise<never> => {
  throw new Error(`${action} failed: ${response.status()} ${await response.text()}`);
};

const requireOk = async <T>(response: APIResponse, action: string): Promise<T> => {
  if (!response.ok()) {
    return fail(response, action);
  }

  return response.json() as Promise<T>;
};

export const signupViaApi = async (
  request: APIRequestContext,
  user: TestUserCredentials,
): Promise<AuthResponse> => {
  const response = await request.post('/api/v1/signup', { data: user });

  return requireOk<AuthResponse>(response, `signup "${user.username}"`);
};

export const loginViaApi = async (
  request: APIRequestContext,
  user: TestUserCredentials,
): Promise<AuthResponse> => {
  const response = await request.post('/api/v1/login', { data: user });

  return requireOk<AuthResponse>(response, `login "${user.username}"`);
};

export const createChannelViaApi = async (
  request: APIRequestContext,
  token: string,
  name: string,
): Promise<Channel> => {
  const response = await request.post('/api/v1/channels', {
    headers: authHeaders(token),
    data: { name },
  });

  return requireOk<Channel>(response, `create channel "${name}"`);
};

export const renameChannelViaApi = async (
  request: APIRequestContext,
  token: string,
  id: string,
  name: string,
): Promise<Channel> => {
  const response = await request.patch(`/api/v1/channels/${id}`, {
    headers: authHeaders(token),
    data: { name },
  });

  return requireOk<Channel>(response, `rename channel "${id}"`);
};

export const deleteChannelViaApi = async (
  request: APIRequestContext,
  token: string,
  id: string,
): Promise<void> => {
  const response = await request.delete(`/api/v1/channels/${id}`, {
    headers: authHeaders(token),
  });

  if (!response.ok() && response.status() !== 404) {
    await fail(response, `delete channel "${id}"`);
  }
};

export const sendMessageViaApi = async (
  request: APIRequestContext,
  token: string,
  message: Pick<Message, 'body' | 'channelID' | 'username'>,
): Promise<Message> => {
  const response = await request.post('/api/v1/messages', {
    headers: authHeaders(token),
    data: message,
  });

  return requireOk<Message>(response, 'send message');
};
