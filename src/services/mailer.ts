import nodemailer from 'nodemailer';
import env from '../../config/env.cjs';
import { ApiError } from '../lib/api-error';

export function assertEmailConfigured(): void {
  if (!env.SMTP_HOST || !env.SMTP_FROM) {
    throw new ApiError(
      503,
      'EMAIL_NOT_CONFIGURED',
      'Password reset email is not configured on this server',
    );
  }
  if (Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASSWORD)) {
    throw new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'SMTP authentication is incomplete');
  }
}

export async function sendPasswordResetEmail(email: string, token: string): Promise<void> {
  assertEmailConfigured();
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } } : {}),
  });
  const resetUrl = new URL('/admin/reset-password', env.FRONTEND_ORIGIN);
  resetUrl.searchParams.set('token', token);

  try {
    await transport.sendMail({
      from: env.SMTP_FROM,
      to: email,
      subject: 'Reset your Mughal Optical admin password',
      text: `Use this link within 15 minutes to reset your admin password: ${resetUrl.toString()}`,
      html: `<p>Use this link within 15 minutes to reset your admin password:</p><p><a href="${resetUrl.toString()}">Reset password</a></p>`,
    });
  } finally {
    transport.close();
  }
}
