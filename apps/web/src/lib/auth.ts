import type { UserRole } from './routes';

export type Session = {
  user: {
    displayName: string;
    email: string;
    role: UserRole;
  };
  accessToken: string;
};

export const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
