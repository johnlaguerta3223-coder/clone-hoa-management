## Personal Google Drive (OAuth)

Use this option to store pictures in a personal Google account, including an
account different from the one managing Firebase. The server uses that account's
storage. Firebase configuration does not need to change.

1. In [Google Cloud Console](https://console.cloud.google.com/), select the
   project for your Drive integration and enable **Google Drive API**.
2. Configure the OAuth consent screen (Google Auth Platform): enter the app name
   and contact email, choose the appropriate audience, and add your storage
   account as a test user if the app is External and in Testing.
3. Create an **OAuth client ID**, application type **Web application**. Add this
   exact authorized redirect URI: `https://developers.google.com/oauthplayground`.
4. Open [OAuth Playground](https://developers.google.com/oauthplayground/).
   In its settings, enable **Use your own OAuth credentials**, enter the client
   ID and client secret from step 3, and use **Offline** access with consent
   prompted. Using your own client avoids Playground's default 24-hour revocation.
5. In step 1, enter scope `https://www.googleapis.com/auth/drive.file`, click
   **Authorize APIs**, and sign in as the account that should store pictures.
   In step 2, click **Exchange authorization code for tokens**.
6. Copy the **refresh token** (not the access token) into your local `.env` along
   with the OAuth client ID and secret:

   ```dotenv
   GOOGLE_DRIVE_OAUTH_CLIENT_ID="your-client-id.apps.googleusercontent.com"
   GOOGLE_DRIVE_OAUTH_CLIENT_SECRET="your-client-secret"
   GOOGLE_DRIVE_OAUTH_REFRESH_TOKEN="your-refresh-token"
   ```

7. Create the report folder through this same OAuth app so the limited
   `drive.file` scope can access it. In Playground step 3, send a request with:
   - HTTP method: `POST`
   - Request URI: `https://www.googleapis.com/drive/v3/files?fields=id,name`
   - Content-Type: `application/json`
   - Request body:

   ```json
   {"name":"Student Wellbeing Reports","mimeType":"application/vnd.google-apps.folder"}
   ```

   Copy the returned `id` into `GOOGLE_DRIVE_FOLDER_ID` in `.env`. An arbitrary
   folder created in the Drive website is not automatically authorized under
   `drive.file`. Do not use the old folder ID unless it was authorized for this app.
8. Restart the application and submit a report with a small JPG or PNG.

All three OAuth values are required together and take priority over service-account
credentials. Keep them server-only; do not use `NEXT_PUBLIC_` prefixes or commit
them. Existing attachments still require access through the configured account
and OAuth app; changing accounts does not migrate or authorize old files.

For External apps in **Testing**, Google normally expires Drive refresh tokens
after seven days. Before ongoing use, move the consent screen to **Production**
and meet any requirements Google presents, then authorize again. Revoked or
expired tokens require reauthorization.

## Google Workspace Shared Drive (service account)

With OAuth values empty, report pictures use `GOOGLE_DRIVE_CLIENT_EMAIL` and `GOOGLE_DRIVE_PRIVATE_KEY`
when both are configured in `.env`. Otherwise they use the server-side service
account file referenced by `GOOGLE_APPLICATION_CREDENTIALS`. The private key
can contain escaped `\n` newlines. Restart the application after changing `.env`.

1. Enable the Google Drive API in that service account's Google Cloud project.
2. Give the service account permission to add files to a folder in a Google
   Workspace Shared Drive. Service accounts cannot own files in personal My Drive.
3. Set `GOOGLE_DRIVE_FOLDER_ID` in `.env` to the folder ID (the part after
   `/folders/` in its Drive URL), then restart the application.

The form accepts one optional JPG, PNG, or WebP picture up to 5 MB. Files inherit
the destination folder's permissions; use a folder restricted to the intended
school administrators. The application does not create public sharing links.
It stores the Drive file ID with the report and checks report visibility before
serving a picture. Staff summary views omit attachments.

If saving the report fails after upload, the application attempts to delete the
new upload. A failed cleanup is logged with its file ID for administrator cleanup.

Google documentation:
- https://developers.google.com/identity/protocols/oauth2/web-server
- https://developers.google.com/identity/protocols/oauth2#expiration
- https://developers.google.com/oauthplayground/
- https://developers.google.com/workspace/drive/api/guides/manage-uploads
- https://developers.google.com/workspace/drive/api/guides/about-shareddrives
