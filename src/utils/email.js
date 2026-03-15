// utils/email.js
const nodemailer = require('nodemailer');
const logger     = require('./logger');

const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST   || 'smtp.gmail.com',
  port:   +process.env.SMTP_PORT  || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const templates = {
  welcome: ({ name, verifyUrl }) => ({
    subject: 'Welcome to Pathfinder 🧭 — Verify your email',
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px">
        <h2 style="color:#0B1E3D">Welcome, ${name}!</h2>
        <p style="color:#4A5568;line-height:1.7">You've joined <strong>Pathfinder</strong> — your AI-powered life navigation platform. We're excited to help you solve problems, grow your career, and discover new opportunities.</p>
        <a href="${verifyUrl}" style="display:inline-block;background:#00B4A0;color:#fff;padding:13px 28px;border-radius:10px;text-decoration:none;font-weight:700;margin:16px 0">Verify My Email →</a>
        <p style="color:#94A3B8;font-size:13px">If you didn't sign up, please ignore this email.</p>
        <hr style="border:none;border-top:1px solid #E2E8F0;margin:24px 0"/>
        <p style="color:#94A3B8;font-size:12px">Pathfinder · Helping you find your path, step by step.</p>
      </div>`,
  }),
  reset: ({ name, resetUrl }) => ({
    subject: 'Pathfinder — Reset your password',
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px">
        <h2 style="color:#0B1E3D">Password Reset Request</h2>
        <p style="color:#4A5568;line-height:1.7">Hi ${name}, we received a request to reset your Pathfinder password. Click below to set a new one. This link expires in <strong>10 minutes</strong>.</p>
        <a href="${resetUrl}" style="display:inline-block;background:#E8503A;color:#fff;padding:13px 28px;border-radius:10px;text-decoration:none;font-weight:700;margin:16px 0">Reset My Password →</a>
        <p style="color:#94A3B8;font-size:13px">If you didn't request this, you can safely ignore this email.</p>
      </div>`,
  }),
};

const sendEmail = async ({ to, subject, template, data, html }) => {
  try {
    const content = template ? templates[template](data) : { subject, html };
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'Pathfinder <noreply@pathfinder.app>',
      to,
      subject: content.subject || subject,
      html:    content.html    || html,
    });
    logger.info(`Email sent to ${to}: ${content.subject || subject}`);
  } catch (err) {
    logger.error(`Email send failed to ${to}: ${err.message}`);
    throw err;
  }
};

module.exports = sendEmail;
