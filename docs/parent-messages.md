# Parent messaging

Root administrators and prefects can use **Send email** and **Send text message**
from Manage Students and from linked students in report view/edit dialogs.
The composer shows the mother's saved recipient and an editable message. Sending
requires an explicit click. Save changed emergency contacts before composing.

Mother's and father's emails are optional during registration and can be edited
in Profile or Manage Students. Existing records display empty values. Email is
sent only to the mother's saved email; SMS only to her saved phone number. Parent
contact information is not included in staff/adviser workspace responses.

Email uses the existing server-only SMTP settings in `.env`.
SMS uses `IPROG_SMS_API_TOKEN` and the IPROG single-message endpoint. Philippine
mobile recipients can be stored as `09XXXXXXXXX`, `639XXXXXXXXX`, or
`+639XXXXXXXXX`; the server normalizes them before sending.

IPROG's documented endpoint has no sender-phone parameter. `07674021182` is included
as a contact number in the initial message text, not passed as the SMS sender.
The actual sender identity is controlled by IPROG. Configure an approved sender
with IPROG where required by the recipient network. Confirm this contact number
before using the template with parents.

Messages are limited to 1,000 characters for SMS and 3,000 for email. SMS may use
multiple credits. The server allows at most one attempt per student/channel per
minute to prevent duplicate sends. Recipient overrides are rejected. Provider
acceptance means queued/accepted, not confirmed handset/inbox delivery. For an
unconfirmed attempt, check provider history before retrying.

Server-only `parent_messages` records store student, channel, initiating user,
time, acceptance state, and SMS provider message ID. They do not store message
bodies, recipient addresses, credentials, or provider URLs containing tokens.

Provider references:
- https://www.iprogsms.com/api/v1/documentation
- https://www.iprogsms.com/faqs
