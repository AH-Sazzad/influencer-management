/**
 * Wraps plain-text or raw body content in a styled HTML email template.
 * Used for both test emails and reminder emails.
 */
const wrapEmailHtml = ({ subject, body, previewText = '' }) => {
  // Convert newlines to <br> for plain text bodies
  const htmlBody = body.includes('<') ? body : body.replace(/\n/g, '<br>');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <meta http-equiv="X-UA-Compatible" content="IE=edge"/>
  <title>${subject}</title>
  <!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
    a { color: #0284c7; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body style="background-color:#f3f4f6; padding: 32px 16px;">

  <!-- Preview text (hidden) -->
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${previewText || subject}</div>

  <!-- Outer wrapper -->
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;margin:0 auto;">
    <tr>
      <td>

        <!-- Header -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0"
          style="background: linear-gradient(135deg, #0369a1 0%, #0ea5e9 100%); border-radius:12px 12px 0 0; padding:32px 40px;">
          <tr>
            <td>
              <table cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="background:rgba(255,255,255,0.15);border-radius:10px;padding:10px 14px;display:inline-block;">
                    <span style="font-size:22px;">📣</span>
                  </td>
                  <td style="padding-left:14px;">
                    <p style="color:rgba(255,255,255,0.75);font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;margin-bottom:4px;">Influencer Management</p>
                    <p style="color:#ffffff;font-size:20px;font-weight:700;line-height:1.2;">${subject}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <!-- Body card -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0"
          style="background:#ffffff; padding:36px 40px; border-left:1px solid #e5e7eb; border-right:1px solid #e5e7eb;">
          <tr>
            <td style="color:#374151;font-size:15px;line-height:1.7;">
              ${htmlBody}
            </td>
          </tr>
        </table>

        <!-- CTA divider -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0"
          style="background:#f8fafc;padding:24px 40px;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;border-top:1px solid #e5e7eb;">
          <tr>
            <td align="center">
              <a href="#"
                style="display:inline-block;background:#0284c7;color:#ffffff;font-size:14px;font-weight:600;padding:12px 32px;border-radius:8px;text-decoration:none;letter-spacing:0.3px;">
                Manage My Subscription →
              </a>
            </td>
          </tr>
        </table>

        <!-- Footer -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0"
          style="background:#1e293b;border-radius:0 0 12px 12px;padding:24px 40px;">
          <tr>
            <td align="center">
              <p style="color:#94a3b8;font-size:12px;line-height:1.6;margin-bottom:8px;">
                © ${new Date().getFullYear()} Influencer Management System · All rights reserved
              </p>
              <p style="color:#64748b;font-size:11px;">
                You received this email because you have an active subscription.
                <br/>If you believe this was sent in error, please contact support.
              </p>
            </td>
          </tr>
        </table>

      </td>
    </tr>
  </table>

</body>
</html>`;
};

module.exports = { wrapEmailHtml };
