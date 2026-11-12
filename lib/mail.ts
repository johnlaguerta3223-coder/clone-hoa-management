import "server-only"

import nodemailer from "nodemailer"

const SMTP_CONNECTION_TIMEOUT_MS = 10_000
const SMTP_GREETING_TIMEOUT_MS = 10_000
const SMTP_SOCKET_TIMEOUT_MS = 15_000

function requireEnvironmentVariable(name: string) {
  const value = process.env[name]

  if (!value) {
    throw new Error(`Missing required server environment variable: ${name}`)
  }

  return value
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>'"]/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "'": "&#39;",
        '"': "&quot;",
      })[character] ?? character
  )
}

function mailSettings() {
  const port = Number(requireEnvironmentVariable("SMTP_PORT"))
  const fromEmail = process.env.SMTP_FROM_EMAIL?.trim()
  const legacyFrom = process.env.SMTP_FROM?.trim()
  const password = process.env.SMTP_PASSWORD || process.env.SMTP_PASS
  const fromName = process.env.SMTP_FROM_NAME?.trim() || "Student Wellbeing"

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT must be a valid port number")
  }

  if (!fromEmail && !legacyFrom) {
    throw new Error(
      "Missing required server environment variable: SMTP_FROM_EMAIL"
    )
  }

  if (!password) {
    throw new Error(
      "Missing required server environment variable: SMTP_PASSWORD"
    )
  }

  const transporter = nodemailer.createTransport({
    host: requireEnvironmentVariable("SMTP_HOST"),
    port,
    secure: port === 465,
    connectionTimeout: SMTP_CONNECTION_TIMEOUT_MS,
    greetingTimeout: SMTP_GREETING_TIMEOUT_MS,
    socketTimeout: SMTP_SOCKET_TIMEOUT_MS,
    auth: {
      user: requireEnvironmentVariable("SMTP_USER"),
      pass: password,
    },
  })

  return { transporter, fromEmail, legacyFrom, fromName }
}

export async function sendParentEmail(
  email: string,
  subject: string,
  message: string
) {
  const { transporter, fromEmail, legacyFrom, fromName } = mailSettings()
  await transporter.sendMail({
    from: fromEmail ? { name: fromName, address: fromEmail } : legacyFrom!,
    to: email,
    subject,
    text: message,
  })
}

export async function sendPasswordResetEmail(email: string, resetUrl: string) {
  const { transporter, fromEmail, legacyFrom, fromName } = mailSettings()
  const safeUrl = escapeHtml(resetUrl)
  await transporter.sendMail({
    from: fromEmail ? { name: fromName, address: fromEmail } : legacyFrom!,
    to: email,
    subject: "Change your Student Wellbeing password",
    text: `Reset your Student Wellbeing password by opening this link:\n\n${resetUrl}\n\nThis link can only be used once. If you did not request this, ignore this email.`,
    html: `<div style="background:#f7f4f8;padding:32px 16px;font-family:Arial,sans-serif;color:#342b3b"><div style="max-width:560px;margin:auto;background:white;border-radius:12px;padding:28px"><h3>St. Agnes Academy of Caloocan</h3><h2>Student Wellbeing Management System</h2><h1 style="font-size:24px">Reset your password</h1><p>Click the button below to choose a new password.</p><p style="margin:28px 0"><a href="${safeUrl}" style="display:inline-block;background:#8a4777;color:white;padding:14px 24px;border-radius:8px;text-decoration:none;font-weight:bold">Change password</a></p><p>This link can only be used once. If it expires, request a new one from the login page.</p><p>If the button does not work, open this link:<br><a href="${safeUrl}">${safeUrl}</a></p><p>If you did not request this, you can safely ignore this email.</p></div></div>`,
  })
}

export async function sendVerificationEmail(email: string, code: string) {
  const { transporter, fromEmail, legacyFrom, fromName } = mailSettings()

  const safeName = escapeHtml(fromName)
  const safeCode = escapeHtml(code)
  const subject = "Your Student Wellbeing Verification Code"

  await transporter.sendMail({
    from: fromEmail ? { name: fromName, address: fromEmail } : legacyFrom!,
    to: email,
    subject,
    text: [
      "Student Wellbeing Management System",
      "",
      "Verify your email address",
      "",
      "Use the verification code below to complete your account registration.",
      "",
      code,
      "",
      "This code expires in 10 minutes.",
      "",
      "If you did not request this account, you can safely ignore this email.",
    ].join("\n"),
    html: `
      <div style="background:#f7f4f8;padding:32px 16px;font-family:Arial,sans-serif;color:#342b3b">
        <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e6dce9;border-radius:12px;overflow:hidden">
          <div style="background:#8a4777;padding:22px 28px;color:#ffffff;font-size:20px;font-weight:700">St. Agnes Academy of Caloocan <br /> <span style="font-size:14px;font-weight:400">Student Wellbeing Management System</span></div>
          <div style="padding:30px 28px">
            <h1 style="margin:0 0 14px;font-size:24px">Verify your email address</h1>
            <p style="margin:0 0 24px;line-height:1.6;color:#655b6a">Use the verification code below to complete your account registration.</p>
            <div style="margin:0 0 24px;padding:18px;text-align:center;border-radius:10px;background:#f4edf5;color:#663653;font-size:34px;font-weight:700;letter-spacing:10px">${safeCode}</div>
            <p style="margin:0 0 10px;line-height:1.6;color:#655b6a">This code expires in 10 minutes.</p>
            <p style="margin:0;line-height:1.6;color:#655b6a">If you did not request this account, you can safely ignore this email.</p>
          </div>
        </div>
      </div>
    `,
  })
}
