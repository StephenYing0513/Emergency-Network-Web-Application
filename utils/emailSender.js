// utils/emailSender.js
import nodemailer from 'nodemailer';

// Configure a Gmail transporter
export const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,  // e.g. 'yourtest@gmail.com'
    pass: process.env.EMAIL_PASS   // app password or less secure
  }
});

/**
 * Send email to multiple recipients
 * @param {string[]} toList - array of email addresses
 * @param {string} subject
 * @param {string} body - plain text
 */
export async function sendEmails(toList, subject, body) {
  if (!toList || toList.length === 0) return;

  console.log(`[sendEmails] Attempting to send from ${process.env.EMAIL_USER} to:`, toList);
  console.log(`[sendEmails] Subject: "${subject}"`);
  console.log(`[sendEmails] Body: "${body}"\n`);

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: toList.join(','),  // comma-separated
    subject,
    text: body
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('[sendEmails] Email sent successfully! Info:', info.response);
  } catch (err) {
    console.error('[sendEmails] Error sending email:', err);
    throw err;
  }
}