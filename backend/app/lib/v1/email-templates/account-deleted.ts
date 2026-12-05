import { renderEmailLayout, renderInfoCallout } from "./components";
import { EMAIL_FONT_STACK, EMAIL_THEME, escapeHtml, type RenderedEmailTemplate } from "./theme";

export interface AccountDeletedEmailTemplateParams {
  firstName?: string | null;
}

export function renderAccountDeletedEmailTemplate(
  params: AccountDeletedEmailTemplateParams
): RenderedEmailTemplate {
  const greetingName = params.firstName?.trim() || "there";
  const subject = "Your ParcelHub account has been deleted";

  const text = [
    `Hi ${greetingName},`,
    "",
    "Your ParcelHub account has been permanently deleted. Your personal contact details and sign-in credentials have been erased, and all active sessions have been signed out.",
    "If you did not request this deletion, please contact ParcelHub support immediately.",
    "",
    "— ParcelHub",
  ].join("\n");

  const bodyHtml = `
    <p style="margin: 0 0 24px; font-family: ${EMAIL_FONT_STACK}; font-size: 15px; line-height: 1.65; color: ${EMAIL_THEME.textSecondary};">Hi ${escapeHtml(greetingName)}, your ParcelHub account has been <span style="color: ${EMAIL_THEME.textPrimary}; font-weight: 600;">permanently deleted</span>. Your personal contact details and sign-in credentials have been erased, and all active sessions have been signed out.</p>
    ${renderInfoCallout("Didn't request this? Contact ParcelHub support immediately.")}
  `.trim();

  const html = renderEmailLayout({
    preheader: "Your ParcelHub account has been permanently deleted.",
    heading: "Your account has been deleted",
    bodyHtml,
    footerNote: "Sent to confirm the permanent deletion of your ParcelHub account.",
  });

  return {
    subject,
    text,
    html,
  };
}
