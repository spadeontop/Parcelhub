import { v1Fetch } from './apiClient';
import { v1Storage } from '../utils/storage';
import {
  CustomerRegisterReq,
  CustomerRegisterRes,
  CustomerSendEmailVerificationReq,
  CustomerSendEmailVerificationRes,
  CustomerVerifyEmailReq,
  CustomerVerifyEmailRes,
  CustomerLoginReq,
  CustomerLoginRes,
  CustomerCreateMpinReq,
  CustomerCreateMpinRes,
  CustomerVerifyMpinReq,
  CustomerVerifyMpinRes,
  CustomerRefreshTokenReq,
  CustomerRefreshTokenRes,
  CustomerForgotPasswordReq,
  CustomerForgotPasswordRes,
  CustomerVerifyPasswordResetOtpReq,
  CustomerVerifyPasswordResetOtpRes,
  CustomerResetPasswordReq,
  CustomerResetPasswordRes,
  CustomerForgotMpinReq,
  CustomerForgotMpinRes,
  CustomerVerifyMpinResetOtpReq,
  CustomerVerifyMpinResetOtpRes,
  CustomerResetMpinReq,
  CustomerResetMpinRes,
  CustomerChangePasswordSendOtpRes,
  CustomerChangePasswordReq,
  CustomerChangePasswordRes,
} from '../types/api';

export const authApi = {
  /**
   * POST /api/v1/customer/register
   * Registers a new customer account and stores preAuthToken
   */
  async register(payload: CustomerRegisterReq): Promise<CustomerRegisterRes> {
    const res = await v1Fetch<CustomerRegisterRes>('/api/v1/customer/register', {
      method: 'POST',
      body: JSON.stringify({
        email: payload.email,
        password: payload.password,
        firstName: payload.firstName,
        lastName: payload.lastName,
        middleInitial: payload.middleInitial || undefined,
        phoneNumber: payload.phoneNumber,
      }),
    });

    if (res?.preAuthToken) {
      await v1Storage.setPreAuthToken(res.preAuthToken);
    }

    return res;
  },

  /**
   * POST /api/v1/customer/email/send-verification
   * Requests a new 6-digit email verification OTP for an unverified customer account
   */
  async sendEmailVerification(
    payload: CustomerSendEmailVerificationReq
  ): Promise<CustomerSendEmailVerificationRes> {
    return v1Fetch<CustomerSendEmailVerificationRes>('/api/v1/customer/email/send-verification', {
      method: 'POST',
      body: JSON.stringify({
        email: payload.email.trim().toLowerCase(),
      }),
    });
  },

  /**
   * POST /api/v1/customer/email/verify
   * Verifies the 6-digit email OTP and stores preAuthToken for MPIN setup
   */
  async verifyEmail(payload: CustomerVerifyEmailReq): Promise<CustomerVerifyEmailRes> {
    const res = await v1Fetch<CustomerVerifyEmailRes>('/api/v1/customer/email/verify', {
      method: 'POST',
      body: JSON.stringify({
        email: payload.email.trim().toLowerCase(),
        code: payload.code.trim(),
      }),
    });

    if (res?.preAuthToken) {
      await v1Storage.setPreAuthToken(res.preAuthToken);
    }

    return res;
  },

  /**
   * POST /api/v1/customer/login
   * Authenticates customer credentials and receives preAuthToken
   */
  async login(payload: CustomerLoginReq): Promise<CustomerLoginRes> {
    const res = await v1Fetch<CustomerLoginRes>('/api/v1/customer/login', {
      method: 'POST',
      body: JSON.stringify({
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
      }),
    });

    if (res?.preAuthToken) {
      await v1Storage.setPreAuthToken(res.preAuthToken);
    }

    return res;
  },

  /**
   * POST /api/v1/customer/create-mpin
   * Sets up initial 4-digit MPIN, returns authToken, refreshToken, and profile
   */
  async createMpin(payload: CustomerCreateMpinReq): Promise<CustomerCreateMpinRes> {
    const res = await v1Fetch<CustomerCreateMpinRes>('/api/v1/customer/create-mpin', {
      method: 'POST',
      body: JSON.stringify({
        preAuthToken: payload.preAuthToken,
        mpin: payload.mpin,
      }),
    });

    if (res?.authToken) {
      await v1Storage.setAuthToken(res.authToken);
    }
    if (res?.refreshToken) {
      await v1Storage.setRefreshToken(res.refreshToken);
    }
    if (res?.customer) {
      await v1Storage.setCustomerProfile(res.customer);
    }
    await v1Storage.clearPreAuthToken();

    return res;
  },

  /**
   * POST /api/v1/customer/mpin
   * Verifies 4-digit MPIN against preAuthToken, returns authToken, refreshToken, and profile
   */
  async verifyMpin(payload: CustomerVerifyMpinReq): Promise<CustomerVerifyMpinRes> {
    const res = await v1Fetch<CustomerVerifyMpinRes>('/api/v1/customer/mpin', {
      method: 'POST',
      body: JSON.stringify({
        preAuthToken: payload.preAuthToken,
        mpin: payload.mpin,
      }),
    });

    if (res?.authToken) {
      await v1Storage.setAuthToken(res.authToken);
    }
    if (res?.refreshToken) {
      await v1Storage.setRefreshToken(res.refreshToken);
    }
    if (res?.customer) {
      await v1Storage.setCustomerProfile(res.customer);
    }
    await v1Storage.clearPreAuthToken();

    return res;
  },

  /**
   * POST /api/v1/customer/refresh
   * Exchanges refreshToken + 4-digit MPIN for renewed authToken (Silent Session Unlock)
   */
  async refreshToken(payload: CustomerRefreshTokenReq): Promise<CustomerRefreshTokenRes> {
    const res = await v1Fetch<CustomerRefreshTokenRes>('/api/v1/customer/refresh', {
      method: 'POST',
      body: JSON.stringify({
        refreshToken: payload.refreshToken,
        mpin: payload.mpin,
      }),
    });

    if (res?.authToken) {
      await v1Storage.setAuthToken(res.authToken);
    }

    return res;
  },

  /**
   * POST /api/v1/customer/forgot-password
   * Requests a 6-digit password reset OTP for the given email
   */
  async forgotPassword(payload: CustomerForgotPasswordReq): Promise<CustomerForgotPasswordRes> {
    return v1Fetch<CustomerForgotPasswordRes>('/api/v1/customer/forgot-password', {
      method: 'POST',
      body: JSON.stringify({
        email: payload.email.trim().toLowerCase(),
      }),
    });
  },

  /**
   * POST /api/v1/customer/forgot-password/verify
   * Verifies the 6-digit password reset OTP and returns a short-lived resetToken
   */
  async verifyPasswordResetOtp(
    payload: CustomerVerifyPasswordResetOtpReq
  ): Promise<CustomerVerifyPasswordResetOtpRes> {
    return v1Fetch<CustomerVerifyPasswordResetOtpRes>('/api/v1/customer/forgot-password/verify', {
      method: 'POST',
      body: JSON.stringify({
        email: payload.email.trim().toLowerCase(),
        code: payload.code.trim(),
      }),
    });
  },

  /**
   * POST /api/v1/customer/forgot-password/reset
   * Resets the customer password using the verified resetToken
   */
  async resetPassword(payload: CustomerResetPasswordReq): Promise<CustomerResetPasswordRes> {
    return v1Fetch<CustomerResetPasswordRes>('/api/v1/customer/forgot-password/reset', {
      method: 'POST',
      body: JSON.stringify({
        resetToken: payload.resetToken,
        newPassword: payload.newPassword,
      }),
    });
  },

  /**
   * POST /api/v1/customer/forgot-mpin
   * Requests a 6-digit MPIN reset OTP for the given email
   */
  async forgotMpin(payload: CustomerForgotMpinReq): Promise<CustomerForgotMpinRes> {
    return v1Fetch<CustomerForgotMpinRes>('/api/v1/customer/forgot-mpin', {
      method: 'POST',
      body: JSON.stringify({
        email: payload.email.trim().toLowerCase(),
      }),
    });
  },

  /**
   * POST /api/v1/customer/forgot-mpin/verify
   * Verifies the 6-digit MPIN reset OTP and returns a short-lived resetToken
   */
  async verifyMpinResetOtp(
    payload: CustomerVerifyMpinResetOtpReq
  ): Promise<CustomerVerifyMpinResetOtpRes> {
    return v1Fetch<CustomerVerifyMpinResetOtpRes>('/api/v1/customer/forgot-mpin/verify', {
      method: 'POST',
      body: JSON.stringify({
        email: payload.email.trim().toLowerCase(),
        code: payload.code.trim(),
      }),
    });
  },

  /**
   * POST /api/v1/customer/forgot-mpin/reset
   * Resets the customer 4-digit MPIN using resetToken and stores renewed session tokens
   */
  async resetMpin(payload: CustomerResetMpinReq): Promise<CustomerResetMpinRes> {
    const res = await v1Fetch<CustomerResetMpinRes>('/api/v1/customer/forgot-mpin/reset', {
      method: 'POST',
      body: JSON.stringify({
        resetToken: payload.resetToken,
        newMpin: payload.newMpin,
      }),
    });

    if (res?.authToken) {
      await v1Storage.setAuthToken(res.authToken);
    }
    if (res?.refreshToken) {
      await v1Storage.setRefreshToken(res.refreshToken);
    }
    if (res?.customer) {
      await v1Storage.setCustomerProfile(res.customer);
    }
    await v1Storage.clearPreAuthToken();

    return res;
  },

  /**
   * POST /api/v1/customer/change-password/send-otp
   * Requests a 6-digit email OTP to confirm an authenticated password change
   */
  async sendChangePasswordOtp(token: string): Promise<CustomerChangePasswordSendOtpRes> {
    return v1Fetch<CustomerChangePasswordSendOtpRes>('/api/v1/customer/change-password/send-otp', {
      method: 'POST',
      token,
    });
  },

  /**
   * POST /api/v1/customer/change-password
   * Verifies currentPassword + OTP, updates password, rotates session tokens, and persists them
   */
  async changePassword(
    token: string,
    payload: CustomerChangePasswordReq
  ): Promise<CustomerChangePasswordRes> {
    const res = await v1Fetch<CustomerChangePasswordRes>('/api/v1/customer/change-password', {
      method: 'POST',
      token,
      skipUnauthorizedHandler: true,
      body: JSON.stringify({
        currentPassword: payload.currentPassword,
        newPassword: payload.newPassword,
        code: payload.code.trim(),
      }),
    });

    if (res?.authToken) {
      await v1Storage.setAuthToken(res.authToken);
    }
    if (res?.refreshToken) {
      await v1Storage.setRefreshToken(res.refreshToken);
    }
    if (res?.customer) {
      await v1Storage.setCustomerProfile(res.customer);
    }

    return res;
  },
};
