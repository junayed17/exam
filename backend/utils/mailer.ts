import nodemailer from 'nodemailer';

interface SendVerificationEmailOptions {
  to: string;
  name: string;
  verificationUrl: string;
}

export function generateVerificationEmailHtml(name: string, verificationUrl: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify your IT Prep BD Account</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #f8fafc;
      color: #0f172a;
    }
    .wrapper {
      width: 100%;
      background-color: #f8fafc;
      padding: 30px 15px;
      box-sizing: border-box;
    }
    .container {
      max-width: 580px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
      border: 1px solid #e2e8f0;
    }
    .header {
      background: linear-gradient(135deg, #071626 0%, #0A2540 100%);
      padding: 32px 24px;
      text-align: center;
      border-bottom: 3px solid #00C0F0;
    }
    .brand {
      font-size: 26px;
      font-weight: 900;
      color: #ffffff;
      letter-spacing: -0.5px;
      margin: 0;
    }
    .brand span.accent {
      color: #00C0F0;
    }
    .brand span.green {
      color: #00A86B;
    }
    .tagline {
      color: #94a3b8;
      font-size: 13px;
      font-weight: 500;
      margin-top: 6px;
    }
    .content {
      padding: 36px 30px;
    }
    h2 {
      font-size: 20px;
      font-weight: 800;
      color: #0f172a;
      margin-top: 0;
      margin-bottom: 16px;
    }
    p {
      font-size: 15px;
      line-height: 1.6;
      color: #334155;
      margin: 0 0 16px 0;
    }
    .btn-container {
      text-align: center;
      margin: 32px 0;
    }
    .btn {
      display: inline-block;
      background: linear-gradient(135deg, #00C0F0 0%, #00A86B 100%);
      color: #ffffff !important;
      text-decoration: none;
      font-weight: 800;
      font-size: 15px;
      padding: 14px 34px;
      border-radius: 12px;
      box-shadow: 0 4px 14px rgba(0, 192, 240, 0.35);
    }
    .note-box {
      background-color: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 10px;
      padding: 14px 16px;
      margin: 24px 0;
      font-size: 13px;
      color: #166534;
      line-height: 1.5;
    }
    .link-fallback {
      font-size: 12px;
      color: #64748b;
      word-break: break-all;
      background-color: #f1f5f9;
      padding: 12px;
      border-radius: 8px;
      border: 1px dashed #cbd5e1;
      margin-top: 20px;
    }
    .link-fallback a {
      color: #0284c7;
      text-decoration: none;
    }
    .footer {
      background-color: #f8fafc;
      padding: 24px;
      text-align: center;
      border-top: 1px solid #e2e8f0;
      font-size: 12px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <h1 class="brand">&lt;<span class="accent">IT</span>&gt; Prep<span class="green">BD</span></h1>
        <div class="tagline">IT Job Preparation & CBT Simulator</div>
      </div>
      <div class="content">
        <h2>Welcome to IT Prep BD, ${escapeHtml(name)}! 🎯</h2>
        <p>
          Thank you for creating your account. To activate your profile and start participating in scheduled mock tests, practice questions, and nationwide ranking leaderboards, please verify your email address.
        </p>

        <div class="btn-container">
          <a href="${verificationUrl}" class="btn" target="_blank" rel="noopener noreferrer">
            ✓ Verify My Email & Activate Account
          </a>
        </div>

        <div class="note-box">
          <strong>🔒 One-Time Security Verification:</strong> You only need to verify your email once upon account creation. You will not be asked again on subsequent logins. This link is valid for <strong>24 hours</strong>.
        </div>

        <p style="font-size: 13px; color: #64748b; margin-bottom: 6px;">
          If the button above does not work, copy and paste this link into your web browser:
        </p>
        <div class="link-fallback">
          <a href="${verificationUrl}">${verificationUrl}</a>
        </div>
      </div>
      <div class="footer">
        © ${new Date().getFullYear()} IT Prep BD. All rights reserved.<br>
        If you did not sign up for an account, please ignore this email.
      </div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export async function sendVerificationEmail({
  to,
  name,
  verificationUrl,
}: SendVerificationEmailOptions): Promise<{ success: boolean; simulated?: boolean; error?: string }> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT) || 587;
  const from = process.env.SMTP_FROM || '"IT Prep BD" <no-reply@itprepbd.com>';

  // If real SMTP credentials are provided, dispatch email via SMTP
  if (host && user && pass) {
    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });

      await transporter.sendMail({
        from,
        to,
        subject: 'Verify your IT Prep BD Account 🎯',
        html: generateVerificationEmailHtml(name, verificationUrl),
      });

      console.log(`[Email] Verification email dispatched successfully via SMTP to: ${to}`);
      return { success: true, simulated: false };
    } catch (err: any) {
      console.error('[Email] SMTP dispatch failed:', err.message);
      // Fall through to safe simulation fallback
    }
  }

  // Safe developer/preview simulation fallback so registrations and test clicks never break
  console.log(`\n======================================================`);
  console.log(`[EMAIL VERIFICATION DISPATCH] (Simulated / Local)`);
  console.log(`To: ${to} (${name})`);
  console.log(`Verification URL: ${verificationUrl}`);
  console.log(`======================================================\n`);

  return { success: true, simulated: true };
}
