const functions = require("firebase-functions");
const admin = require("firebase-admin");
const SibApiV3Sdk = require("sib-api-v3-sdk");

admin.initializeApp();

const db = admin.firestore();

// Setup Sendinblue client
const client = SibApiV3Sdk.ApiClient.instance;
const apiKey = client.authentications["api-key"];
apiKey.apiKey =
  "xkeysib-1b996192e29da5460a11e457eda88d5749eba6cffec76ac00cf0c889ef493d1e-" +
  "LkD5xr4JMtjcTX9S";

const smsApi = new SibApiV3Sdk.TransactionalSMSApi();

/**
 * Generate and send OTP via SMS
 */
exports.sendOtp = functions.https.onRequest(async (req, res) => {
  try {
    const {countryCode, phoneNumber} = req.body;
    if (!countryCode || !phoneNumber) {
      res.status(400).json({error: "Missing countryCode or phoneNumber"});
      return;
    }

    // Generate 4-digit OTP
    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    // Combine country code and phone number
    const fullPhoneNumber = `${countryCode}${phoneNumber}`;

    // Save OTP in Firestore (expires in 5 min)
    await db.collection("otp_verifications").doc(fullPhoneNumber).set({
      otp,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      expiresAt: admin.firestore.Timestamp.fromMillis(
          Date.now() + 5 * 60 * 1000,
      ),
    });

    // ✅ Send SMS via Sendinblue
    const smsData = new SibApiV3Sdk.SendTransacSms();
    smsData.sender = "OEG"; // must be 3–11 chars (letters/numbers, no spaces)
    smsData.recipient = fullPhoneNumber; // should be in +1234567890 format
    smsData.content = `Your OTP is: ${otp}`;
    smsData.type = "transactional";

    const response = await smsApi.sendTransacSms(smsData);

    res.status(200).json({
      success: true,
      message: "OTP sent successfully",
      response,
    });
  } catch (error) {
    console.error("Error sending OTP:", error);
    res.status(500).json({error: "Internal server error"});
  }
});

/**
 * Verify OTP
 */
exports.verifyOtp = functions.https.onRequest(async (req, res) => {
  try {
    const {countryCode, phoneNumber, otp} = req.body;
    if (!countryCode || !phoneNumber || !otp) {
      res.status(400).json({error: "Missing countryCode, phoneNumber or otp"});
      return;
    }

    // Combine country code and phone number
    const fullPhoneNumber = `${countryCode}${phoneNumber}`;

    const doc = await db.collection("otp_verifications").doc(fullPhoneNumber).get();

    if (!doc.exists) {
      res.status(400).json({error: "No OTP request found"});
      return;
    }

    const data = doc.data();
    if (!data) {
      res.status(400).json({error: "OTP data missing"});
      return;
    }

    if (Date.now() > data.expiresAt.toMillis()) {
      res.status(400).json({error: "OTP expired"});
      return;
    }

    if (data.otp !== otp) {
      res.status(400).json({error: "Invalid OTP"});
      return;
    }

    // Success → delete OTP doc (optional)
    await db.collection("otp_verifications").doc(fullPhoneNumber).delete();

    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (error) {
    console.error("Error verifying OTP:", error);
    res.status(500).json({error: "Internal server error"});
  }
});
