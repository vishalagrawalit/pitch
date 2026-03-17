export interface EmailTemplateVariables {
  recipientName: string;
  previewUrl: string;
  senderName: string;
  senderBusiness: string;
  primaryColor?: string;
}

export const DEFAULT_PITCH_SUBJECT =
  "Your new website preview is ready, {{recipient_name}}!";

export const DEFAULT_PITCH_TEMPLATE = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: system-ui; max-width: 600px; margin: 0 auto; padding: 20px; color: #333; }
    .cta-button { display: inline-block; background: {{primary_color}}; color: white !important;
      padding: 16px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; }
    .cta-wrapper { text-align: center; margin: 32px 0; }
    .footer { margin-top: 40px; border-top: 1px solid #eee; padding-top: 20px; color: #666; }
  </style>
</head>
<body>
  <h1 style="color: {{primary_color}};">Hi {{recipient_name}},</h1>
  <p>I've created a modern website preview for your business.</p>
  <div class="cta-wrapper">
    <a href="{{preview_url}}" class="cta-button">View Your Preview</a>
  </div>
  <div class="footer">
    <p>Best regards,<br><strong>{{sender_name}}</strong><br>{{sender_business}}</p>
  </div>
</body>
</html>`;

export function renderEmailTemplate(template: string, variables: EmailTemplateVariables) {
  return template
    .replace(/\{\{recipient_name\}\}/g, variables.recipientName)
    .replace(/\{\{preview_url\}\}/g, variables.previewUrl)
    .replace(/\{\{sender_name\}\}/g, variables.senderName)
    .replace(/\{\{sender_business\}\}/g, variables.senderBusiness || "")
    .replace(/\{\{primary_color\}\}/g, variables.primaryColor || "#3b82f6");
}

export function renderSubject(subject: string, recipientName: string) {
  return subject.replace(/\{\{recipient_name\}\}/g, recipientName);
}
