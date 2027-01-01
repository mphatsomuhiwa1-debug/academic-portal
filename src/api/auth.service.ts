
import {
  authApi,
  type LoginInput,
  type RegisterInput,
  type Student,
} from './auth.api';

let accessToken: string | null = null;

export const authService = {
  getAccessToken(): string | null {
    return accessToken;
  },

  async register(input: RegisterInput) {
    return authApi.register(input);
  },

  async verifyEmail(token: string) {
    return authApi.verifyEmail(token);
  },

  async resendVerification(email: string) {
    return authApi.resendVerification(email);
  },

  async forgotPassword(email: string) {
    return authApi.forgotPassword(email);
  },

  async login(input: LoginInput): Promise<Student> {
    const response = await authApi.login(input);

    accessToken = response.accessToken;

    return response.student;
  },

  async restoreSession(): Promise<Student | null> {
    try {
      const response = await authApi.refresh();

      accessToken = response.accessToken;

      const currentStudent = await authApi.getCurrentStudent(
        accessToken,
      );

      return currentStudent.student;
    } catch {
      accessToken = null;
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await authApi.logout();
    } finally {
      accessToken = null;
    }
  },

  async logoutAll(): Promise<void> {
    if (!accessToken) {
      throw new Error('No authenticated session found.');
    }

    try {
      await authApi.logoutAll(accessToken);
    } finally {
      accessToken = null;
    }
  },
};
