const nodemailer = require('nodemailer');
const { wrapEmailHtml } = require('../utils/emailDesign');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

/**
 * Send an email using the configured transporter.
 * Automatically wraps body in styled HTML if not already wrapped.
 *
 * @param {Object} options - { to, subject, html, text, skipWrapper }
 *   skipWrapper: true  → send html as-is (for internal admin notifications)
 *   skipWrapper: false → wrap in the styled template (default for influencer emails)
 */
const sendEmail = async (options) => {
  const transporter = createTransporter();

  // Wrap in designed template unless caller opts out
  const htmlContent = options.skipWrapper
    ? (options.html || options.text || '')
    : wrapEmailHtml({
        subject: options.subject,
        body: options.html || options.text || '',
        previewText: options.previewText || '',
      });

  const mailOptions = {
    from: `"Influencer Management" <${process.env.SMTP_USER}>`,
    to: options.to,
    subject: options.subject,
    html: htmlContent,
    text: options.text || options.html?.replace(/<[^>]+>/g, '') || '',
  };

  const info = await transporter.sendMail(mailOptions);
  return info;
};

module.exports = { sendEmail };
