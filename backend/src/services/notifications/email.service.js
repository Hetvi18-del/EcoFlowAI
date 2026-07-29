/**
 * Email Notification Service
 * Handles all email sending for EcoFlow AI
 */
const nodemailer = require('nodemailer');
const logger = require('../../utils/logger');

let transporter = null;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: process.env.EMAIL_PORT === '465',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }
  return transporter;
};

const sendEmail = async (to, subject, html, text = '') => {
  try {
    const transport = getTransporter();
    const info = await transport.sendMail({
      from: process.env.EMAIL_FROM || '"EcoFlow AI" <noreply@ecoflow.ai>',
      to,
      subject,
      html,
      text,
    });
    logger.info(`Email sent: ${info.messageId}`);
    return info;
  } catch (err) {
    logger.error(`Email failed to ${to}: ${err.message}`);
  }
};

const sendOTPEmail = async (to, name, otp, type = 'verify') => {
  const isReset = type === 'reset';
  const subject = isReset ? 'Reset Your EcoFlow AI Password' : 'Verify Your EcoFlow AI Account';

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;background:#f0fdf4;padding:30px;border-radius:12px;">
    <div style="text-align:center;margin-bottom:24px;">
      <h1 style="color:#16a34a;margin:0;">🌿 EcoFlow AI</h1>
      <p style="color:#666;margin:4px 0;">Gujarat Municipal Waste Management</p>
    </div>
    <div style="background:#fff;border-radius:8px;padding:24px;border:1px solid #d1fae5;">
      <h2 style="color:#1f2937;">${isReset ? 'Password Reset OTP' : 'Email Verification OTP'}</h2>
      <p style="color:#374151;">Hi <strong>${name}</strong>,</p>
      <p style="color:#374151;">Your OTP code is:</p>
      <div style="background:#f0fdf4;border:2px dashed #16a34a;border-radius:8px;padding:20px;
        text-align:center;margin:20px 0;">
        <span style="font-size:42px;font-weight:bold;letter-spacing:12px;color:#15803d;">${otp}</span>
      </div>
      <p style="color:#6b7280;font-size:14px;">⏰ This OTP expires in <strong>${process.env.OTP_EXPIRY_MINUTES || 10} minutes</strong>.</p>
      <p style="color:#6b7280;font-size:14px;">🔒 Never share this OTP with anyone.</p>
    </div>
    <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:20px;">
      EcoFlow AI — Powering Cleaner Cities with IBM Granite AI
    </p>
  </div>
  `;

  return sendEmail(to, subject, html);
};

const sendComplaintEmail = async (to, name, ticketId, status, note) => {
  const statusColors = { resolved: '#16a34a', assigned: '#2563eb', in_progress: '#d97706', rejected: '#dc2626' };
  const color = statusColors[status] || '#6b7280';
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:20px;">
    <h1 style="color:#16a34a;">🌿 EcoFlow AI</h1>
    <h3>Complaint Update - ${ticketId}</h3>
    <p>Hi ${name}, your complaint status has been updated:</p>
    <div style="background:${color};color:#fff;padding:12px 20px;border-radius:6px;display:inline-block;margin:12px 0;">
      <strong>${status.toUpperCase().replace(/_/g, ' ')}</strong>
    </div>
    ${note ? `<p><strong>Note from team:</strong> ${note}</p>` : ''}
    <p style="color:#6b7280;font-size:12px;">Thank you for helping keep Gujarat clean!</p>
  </div>
  `;
  return sendEmail(to, `Complaint ${ticketId} - Status Update`, html);
};

module.exports = { sendEmail, sendOTPEmail, sendComplaintEmail };
