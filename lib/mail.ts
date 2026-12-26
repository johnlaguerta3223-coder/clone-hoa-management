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
  const fromName = process.env.SMTP_FROM_NAME?.trim() || "UHVHAI HOA Management"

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
    subject: "Reset your UHVHAI HOA account password",
    text: `Reset your UHVHAI HOA Management System password by opening this link:\n\n${resetUrl}\n\nThis link can only be used once. If you did not request this, ignore this email.`,
    html: `<div style="background:#f4f8f5;padding:32px 16px;font-family:Arial,sans-serif;color:#1e293b"><div style="max-width:560px;margin:auto;background:white;border-radius:12px;padding:28px;border:1px solid #d1e7dd"><h3>United Hillcrest Village Homeowners Association, Inc.</h3><h2>UHVHAI HOA Management System</h2><h1 style="font-size:22px">Reset your password</h1><p>Click the button below to choose a new password.</p><p style="margin:28px 0"><a href="${safeUrl}" style="display:inline-block;background:#15803d;color:white;padding:14px 24px;border-radius:8px;text-decoration:none;font-weight:bold">Change password</a></p><p>This link can only be used once. If it expires, request a new one from the login page.</p><p>If the button does not work, open this link:<br><a href="${safeUrl}">${safeUrl}</a></p></div></div>`,
  })
}

export async function sendPaymentConfirmationEmail(params: {
  email: string
  homeownerName: string
  period: string
  amount: number
  status: string
  receiptNo: string
  verifiedBy: string
}) {
  const { transporter, fromEmail, legacyFrom, fromName } = mailSettings()
  const safeName = escapeHtml(params.homeownerName)
  const safePeriod = escapeHtml(params.period)
  const safeReceipt = escapeHtml(params.receiptNo)
  const safeStatus = escapeHtml(params.status)
  const safeVerifier = escapeHtml(params.verifiedBy)
  const formattedAmount = `PHP ${params.amount.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

  await transporter.sendMail({
    from: fromEmail ? { name: fromName, address: fromEmail } : legacyFrom!,
    to: params.email,
    subject: `UHVHAI E-Receipt #${params.receiptNo} — Payment ${params.status}`,
    text: [
      `Hi ${params.homeownerName},`,
      "",
      `We have successfully received and verified your HOA dues payment for ${params.period}.`,
      `Amount Paid: ${formattedAmount}`,
      `Status: ${params.status}`,
      `E-Receipt No.: ${params.receiptNo}`,
      `Verified By: ${params.verifiedBy}`,
      "",
      "Thank you for keeping your household account updated!",
      "— United Hillcrest Village Homeowners Association, Inc. (UHVHAI)",
    ].join("\n"),
    html: `<div style="background:#f4f8f5;padding:32px 16px;font-family:Arial,sans-serif;color:#1e293b"><div style="max-width:560px;margin:auto;background:white;border-radius:12px;overflow:hidden;border:1px solid #d1e7dd"><div style="background:#15803d;padding:20px 24px;color:white"><h2 style="margin:0;font-size:18px">UHVHAI Digital E-Receipt</h2><p style="margin:4px 0 0;font-size:12px;opacity:.9">United Hillcrest Village Homeowners Association, Inc.</p></div><div style="padding:24px"><p>Hi <strong>${safeName}</strong>,</p><p>We have successfully received and verified your monthly HOA dues payment for <strong>${safePeriod}</strong>.</p><table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px"><tr><td style="padding:6px 0;color:#64748b">E-Receipt No.</td><td style="padding:6px 0;text-align:right;font-family:monospace;font-weight:bold">${safeReceipt}</td></tr><tr><td style="padding:6px 0;color:#64748b">Amount Paid</td><td style="padding:6px 0;text-align:right;font-weight:bold">${formattedAmount}</td></tr><tr><td style="padding:6px 0;color:#64748b">Status</td><td style="padding:6px 0;text-align:right;font-weight:bold;color:#15803d">${safeStatus}</td></tr><tr><td style="padding:6px 0;color:#64748b">Verified By</td><td style="padding:6px 0;text-align:right">${safeVerifier}</td></tr></table><p style="font-size:12px;color:#64748b">You may view or print your official E-Receipt anytime inside the UHVHAI HOA Management System.</p></div></div></div>`,
  })
}

export async function sendVerificationEmail(email: string, code: string) {
  const { transporter, fromEmail, legacyFrom, fromName } = mailSettings()

  const safeName = escapeHtml(fromName)
  const safeCode = escapeHtml(code)
  const subject = "Your UHVHAI HOA Account Verification Code"

  await transporter.sendMail({
    from: fromEmail ? { name: fromName, address: fromEmail } : legacyFrom!,
    to: email,
    subject,
    text: [
      "UHVHAI HOA Management System",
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
      <div style="background:#f4f8f5;padding:32px 16px;font-family:Arial,sans-serif;color:#1e293b">
        <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #d1e7dd;border-radius:12px;overflow:hidden">
          <div style="background:#15803d;padding:22px 28px;color:#ffffff;font-size:20px;font-weight:700">United Hillcrest Village Homeowners Association, Inc.<br /> <span style="font-size:14px;font-weight:400">UHVHAI HOA Management System</span></div>
          <div style="padding:30px 28px">
            <h1 style="margin:0 0 14px;font-size:24px">Verify your email address</h1>
            <p style="margin:0 0 24px;line-height:1.6;color:#475569">Use the verification code below to complete your account registration.</p>
            <div style="margin:0 0 24px;padding:18px;text-align:center;border-radius:10px;background:#ecfdf5;color:#15803d;font-size:34px;font-weight:700;letter-spacing:10px">${safeCode}</div>
            <p style="margin:0 0 10px;line-height:1.6;color:#475569">This code expires in 10 minutes.</p>
            <p style="margin:0;line-height:1.6;color:#475569">If you did not request this account, you can safely ignore this email.</p>
          </div>
        </div>
      </div>
    `,
  })
}
