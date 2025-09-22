# Firebase SMS Functions with Sendinblue/Brevo

This project contains Firebase Cloud Functions for sending and verifying SMS messages using the Sendinblue (now Brevo) API.

## Setup

### 1. Install Dependencies

```bash
cd functions
npm install
```

### 2. Configure Environment Variables

Set up your Brevo API key as an environment variable:

```bash
firebase functions:config:set brevo.api_key="YOUR_BREVO_API_KEY"
```

Or for local development, create a `.env` file in the functions directory:

```
BREVO_API_KEY=your_brevo_api_key_here
```

### 3. Deploy Functions

```bash
firebase deploy --only functions
```

## Available Functions

### 1. `sendSMS` (Callable Function)

Sends an SMS with an OTP code to a specified phone number.

**Parameters:**
- `phoneNumber` (string, required): The recipient's phone number in international format
- `message` (string, optional): Custom message. If not provided, uses default OTP message
- `customOTP` (string, optional): Custom OTP code. If not provided, generates a random 6-digit code

**Example Usage:**
```javascript
const sendSMS = firebase.functions().httpsCallable('sendSMS');

const result = await sendSMS({
  phoneNumber: '+96181238678',
  message: 'Your verification code is: {otp}'
});

console.log(result.data); // { success: true, messageId: '...', otp: '123456' }
```

### 2. `verifySMS` (Callable Function)

Verifies an OTP code for a given phone number.

**Parameters:**
- `phoneNumber` (string, required): The phone number that received the OTP
- `otp` (string, required): The OTP code to verify

**Example Usage:**
```javascript
const verifySMS = firebase.functions().httpsCallable('verifySMS');

const result = await verifySMS({
  phoneNumber: '+96181238678',
  otp: '123456'
});

console.log(result.data); // { success: true, message: 'OTP verified successfully' }
```

### 3. `testSMS` (HTTP Function)

Test function that sends an SMS to the predefined number `+96181238678`.

**Usage:**
Access via HTTP GET request to: `https://your-project.cloudfunctions.net/testSMS`

**Response:**
```json
{
  "success": true,
  "message": "Test SMS sent successfully",
  "phoneNumber": "+96181238678",
  "messageId": "...",
  "otp": "123456"
}
```

## Features

- **OTP Generation**: Automatically generates 6-digit OTP codes
- **Firestore Integration**: Stores OTP codes with expiration (5 minutes)
- **OTP Verification**: Prevents reuse and checks expiration
- **Error Handling**: Comprehensive error handling and logging
- **Test Function**: Built-in test function for easy testing

## Security Notes

- OTP codes expire after 5 minutes
- OTP codes can only be used once
- All operations are logged for monitoring
- Phone numbers are validated before processing

## Environment Requirements

- Node.js 22+
- Firebase Admin SDK
- Valid Brevo API key with SMS permissions
- Firestore database enabled

## Error Handling

The functions include comprehensive error handling for:
- Missing or invalid phone numbers
- Expired OTP codes
- Already used OTP codes
- Invalid OTP codes
- API communication errors
- Missing environment variables