import { v1Fetch } from './apiClient';
import { v1Storage } from '../utils/storage';
import {
  CustomerDeleteAccountReq,
  CustomerDeleteAccountRes,
  CustomerDeleteAccountSendOtpRes,
  CustomerDeleteAccountVerifyOtpReq,
  CustomerDeleteAccountVerifyOtpRes,
  CustomerProfileRes,
  CustomerProfileSendOtpRes,
  CustomerProfileUpdateReq,
  CustomerProfileUpdateRes,
} from '../types/api';

export const customerApi = {
  /**
   * GET /api/v1/customer/profile
   * Retrieves sanitized profile of currently authenticated customer
   */
  async getProfile(authToken: string): Promise<CustomerProfileRes> {
    const res = await v1Fetch<CustomerProfileRes>('/api/v1/customer/profile', {
      method: 'GET',
      token: authToken,
    });

    if (res?.customer) {
      await v1Storage.setCustomerProfile(res.customer);
    }

    return res;
  },

  /**
   * POST /api/v1/customer/profile/send-otp
   * Emails a 6-digit verification code to confirm contact detail updates.
   */
  async sendUpdateProfileOtp(
    authToken: string
  ): Promise<CustomerProfileSendOtpRes> {
    return v1Fetch<CustomerProfileSendOtpRes>(
      '/api/v1/customer/profile/send-otp',
      {
        method: 'POST',
        token: authToken,
      }
    );
  },

  /**
   * PATCH /api/v1/customer/profile
   * Updates authenticated customer's name and phone number after email OTP verification.
   */
  async updateProfile(
    authToken: string,
    payload: CustomerProfileUpdateReq
  ): Promise<CustomerProfileUpdateRes> {
    const res = await v1Fetch<CustomerProfileUpdateRes>(
      '/api/v1/customer/profile',
      {
        method: 'PATCH',
        token: authToken,
        body: JSON.stringify(payload),
      }
    );

    if (res?.customer) {
      await v1Storage.setCustomerProfile(res.customer);
    }

    return res;
  },

  /**
   * POST /api/v1/customer/account/delete/send-otp
   * Checks for blocking orders upfront and emails a 6-digit account deletion OTP.
   */
  async sendDeleteAccountOtp(
    authToken: string
  ): Promise<CustomerDeleteAccountSendOtpRes> {
    return v1Fetch<CustomerDeleteAccountSendOtpRes>(
      '/api/v1/customer/account/delete/send-otp',
      {
        method: 'POST',
        token: authToken,
      }
    );
  },

  /**
   * POST /api/v1/customer/account/delete/verify-otp
   * Verifies the 6-digit email OTP and returns a short-lived deleteAccountToken.
   */
  async verifyDeleteAccountOtp(
    authToken: string,
    payload: CustomerDeleteAccountVerifyOtpReq
  ): Promise<CustomerDeleteAccountVerifyOtpRes> {
    return v1Fetch<CustomerDeleteAccountVerifyOtpRes>(
      '/api/v1/customer/account/delete/verify-otp',
      {
        method: 'POST',
        token: authToken,
        body: JSON.stringify(payload),
      }
    );
  },

  /**
   * POST /api/v1/customer/account/delete
   * Soft-deletes and anonymizes the authenticated customer's account after OTP + password verification.
   */
  async deleteAccount(
    authToken: string,
    payload: CustomerDeleteAccountReq
  ): Promise<CustomerDeleteAccountRes> {
    return v1Fetch<CustomerDeleteAccountRes>('/api/v1/customer/account/delete', {
      method: 'POST',
      token: authToken,
      body: JSON.stringify(payload),
      skipUnauthorizedHandler: true,
    });
  },
};
