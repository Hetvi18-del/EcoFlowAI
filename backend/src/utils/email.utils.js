/**
 * Email Utility using Nodemailer
 * Handles OTP, complaint notifications, and system alerts
 */
const nodemailer = require('nodemailer');
const logger = require('./logger');

const createTransporter = () =>
  nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: process.env.EMAIL_PORT === '465',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const transporter = createTransporter();
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'EcoFlow AI <noreply@ecoflow.ai>',
      to,
      subject,
      html,
      text,
    });
    logger.info(`Email sent to ${to}: ${info.messageId}`);
    return info;
  } catch (err) {
    logger.error(`Email send failed to ${to}: ${err.message}`);
    throw err;
  }
};

const sendOTPEmail = async (to, name, otp, purpose) => {
  const purposeText = {
    email_verify: 'Email Verification',
    password_reset: 'Password Reset',
    phone_verify: 'Phone Verification',
  }[purpose] || 'OTP';

  const html = `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px;">
      <div style="max-width:500px;margin:auto;background:#fff;border-radius:10px;padding:30px;">
        <div style="text-align:center;margin-bottom:20px;">
          <h2 style="color:#16a34a;">🌿 EcoFlow AI</h2>
        </div>
        <h3>Hello, ${name}!</h3>
        <p>Your ${purposeText} OTP is:</p>
        <div style="font-size:36px;font-weight:bold;letter-spacing:10px;text-align:center;
          background:#f0fdf4;border:2px dashed #16a34a;border-radius:8px;padding:15px;
          color:#15803d;margin:20px 0;">
          ${otp}
        </div>
        <p style="color:#666;">This OTP is valid for <strong>${process.env.OTP_EXPIRY_MINUTES || 10} minutes</strong>. Do not share it with anyone.</p>
        <hr style="border:none;border-top:1px solid #eee;margin:20px 0;">
        <p style="color:#999;font-size:12px;text-align:center;">EcoFlow AI — Gujarat Municipal Waste Management System</p>
      </div>
    </body>
    </html>
  `;

  return sendEmail({ to, subject: `EcoFlow AI - Your ${purposeText} OTP`, html });
};

const sendComplaintUpdateEmail = async (to, name, ticketId, status, note) => {
  const statusColors = {
    assigned: '#3b82f6',
    in_progress: '#f59e0b',
    resolved: '#16a34a',
    closed: '#6b7280',
    rejected: '#ef4444',
  };
  const color = statusColors[status] || '#3b82f6';

  const html = `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px;">
      <div style="max-width:500px;margin:auto;background:#fff;border-radius:10px;padding:30px;">
        <h2 style="color:#16a34a;">🌿 EcoFlow AI</h2>
        <h3>Complaint Update - ${ticketId}</h3>
        <p>Hello ${name}, your complaint status has been updated.</p>
        <div style="background:${color};color:#fff;padding:12px 20px;border-radius:6px;display:inline-block;margin:10px 0;">
          Status: <strong>${status.replace(/_/g, ' ').toUpperCase()}</strong>
        </div>
        ${note ? `<p><strong>Note:</strong> ${note}</p>` : ''}
        <p style="color:#999;font-size:12px;margin-top:20px;">EcoFlow AI — Gujarat Municipal Waste Management</p>
      </div>
    </body>
    </html>
  `;

  return sendEmail({ to, subject: `Complaint ${ticketId} - Status Updated to ${status}`, html });
};

module.exports = { sendEmail, sendOTPEmail, sendComplaintUpdateEmail };
