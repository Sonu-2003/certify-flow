# Google OAuth 2.0 & Gmail API Setup Guide for CertifyFlow

CertifyFlow uses **Google OAuth 2.0 & the Gmail API (v1)** to send automated certificate emails directly from your Google account. This eliminates traditional SMTP credentials, App Passwords, and plain-text passwords while providing a completely free email dispatching setup.

---

## 📋 Step-by-Step Setup Guide

### Step 1: Create a Google Cloud Project
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Sign in with your Google account.
3. Click the project dropdown in the top bar and click **New Project**.
4. Enter Project Name: `CertifyFlow Automation` and click **Create**.

---

### Step 2: Enable the Gmail API & Google People API
1. In the Google Cloud Console search bar, search for **Gmail API**.
2. Select **Gmail API** from the results and click **Enable**.
3. Search for **Google People API** or **Google OAuth2 API** and click **Enable**.

---

### Step 3: Configure the OAuth Consent Screen
1. In the left sidebar, navigate to **APIs & Services** > **OAuth consent screen**.
2. Select **External** (or Internal if using Workspace) and click **Create**.
3. Fill in the required fields:
   - **App name**: `CertifyFlow`
   - **User support email**: Your Google email
   - **Developer contact information**: Your Google email
4. Click **Save and Continue**.
5. On the **Scopes** page, click **Add or Remove Scopes** and add:
   - `https://www.googleapis.com/auth/gmail.send`
   - `https://www.googleapis.com/auth/userinfo.email`
   - `https://www.googleapis.com/auth/userinfo.profile`
6. Click **Save and Continue**.
7. On the **Test users** page, click **Add Users** and enter your Google email address.
8. Click **Save and Continue**.

---

### Step 4: Create OAuth 2.0 Client Credentials
1. In the left sidebar, navigate to **APIs & Services** > **Credentials**.
2. Click **+ Create Credentials** at the top and select **OAuth client ID**.
3. Select **Application type**: `Web application`.
4. Name: `CertifyFlow Web Client`.
5. Under **Authorized redirect URIs**, click **+ Add URI** and enter:
   ```
   http://localhost:3000/api/v1/auth/google/callback
   ```
6. Click **Create**.
7. Copy your **Client ID** and **Client Secret**.

---

### Step 5: Configure `.env` in CertifyFlow
Open the `.env` file in your `certify-flow` root directory and set:

```env
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/v1/auth/google/callback
```

---

## 🚀 How to Authenticate & Send Emails

1. Start your CertifyFlow application:
   ```bash
   npm start
   ```
2. Open your browser at [http://localhost:3000](http://localhost:3000) and go to **Settings**.
3. Click **Connect Google Account**.
4. Sign in with your Google account on the Google consent screen and grant permissions.
5. Once redirected back to CertifyFlow, your status will display **Connected**!
6. Click **Send Test Email to Myself** to verify PDF generation and delivery to your inbox.
