export interface TestUserCredentials {
  username: string;
  password: string;
}

const suffix = (): string =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const uniqueUser = (): TestUserCredentials => ({
  username: `e2e_${suffix()}`.slice(0, 20),
  password: 'secret123',
});

export const uniqueChannel = (prefix = 'ch'): string =>
  `${prefix}_${suffix()}`.slice(0, 20);

export const uniqueMessage = (prefix = 'msg'): string =>
  `${prefix}_${suffix()}`;
