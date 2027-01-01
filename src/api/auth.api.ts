
import { apiRequest } from './client';

// ─── INPUT TYPES ───────────────────────────────────────

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

// ─── RESPONSE TYPES ────────────────────────────────────

export interface Student {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

export interface RegisterResponse {
  status: string;
  message: string;
  data: {
    id: string;
    email: string;
    verificationEmailSent: boolean;
  };
}

export interface LoginResponse {
  success: boolean;
  message: string;
  student: Student;
  accessToken: string;
  accessExpiresAt: string;
  refreshToken?: string;
  refreshExpiresAt?: string;
}

export interface RefreshResponse {
  success: boolean;
  accessToken: string;
  accessExpiresAt: string;
  refreshToken?: string;
  refreshExpiresAt?: string;
}

export interface MessageResponse {
  status?: string;
  success?: boolean;
  message: string;
}

export interface CurrentStudentResponse {
  success: boolean;
  student: Student;
}

// ─── AUTHENTICATION API ────────────────────────────────

export const authApi = {
  register(input: RegisterInput) {
    return apiRequest<RegisterResponse>('/auth/register', {
      method: 'POST',
      body: input,
    });
  },

  verifyEmail(token: string) {
    return apiRequest<MessageResponse>('/auth/verify-email', {
      method: 'POST',
      body: { token },
    });
  },

  resendVerification(email: string) {
    return apiRequest<MessageResponse>('/auth/resend-verification', {
      method: 'POST',
      body: { email },
    });
  },

  forgotPassword(email: string) {
  return apiRequest<MessageResponse>('/auth/forgot-password', {
    method: 'POST',
    body: { email },
  });
},


  login(input: LoginInput) {
    return apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: input,
    });
  },

  refresh() {
    return apiRequest<RefreshResponse>('/auth/refresh', {
      method: 'POST',
    });
  },

  logout() {
    return apiRequest<MessageResponse>('/auth/logout', {
      method: 'POST',
    });
  },

  logoutAll(accessToken: string) {
    return apiRequest<MessageResponse>('/auth/logout-all', {
      method: 'POST',
      accessToken,
    });
  },

  getCurrentStudent(accessToken: string) {
    return apiRequest<CurrentStudentResponse>('/auth/me', {
      method: 'GET',
      accessToken,
    });
  },
};
