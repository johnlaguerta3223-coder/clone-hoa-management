import "server-only"

export function normalizePhilippineMobile(value: string) {
  let phone = value.replace(/[\s()+-]/g, "")
  if (/^09\d{9}$/.test(phone)) phone = `63${phone.slice(1)}`
  if (!/^639\d{9}$/.test(phone))
    throw new Error(
      "Mother's phone must be a Philippine mobile number, such as 09XXXXXXXXX or +639XXXXXXXXX."
    )
  return phone
}

export async function sendParentSms(phone: string, message: string) {
  const token = process.env.IPROG_SMS_API_TOKEN?.trim()
  if (!token)
    throw new Error(
      "Text messaging is not configured. Contact the administrator."
    )
  // IPROG controls the actual sender. Its API has no arbitrary sender-phone parameter.
  const response = await fetch("https://www.iprogsms.com/api/v1/sms_messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_token: token,
      phone_number: normalizePhilippineMobile(phone),
      message,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  })
  const result = await response.json().catch(() => null)
  if (
    !response.ok ||
    result?.status !== 200 ||
    typeof result.message_id !== "string"
  )
    throw new Error(
      "IPROG did not confirm the message was queued. Check SMS credits, sender approval, and delivery history before retrying."
    )
  return result.message_id as string
}
