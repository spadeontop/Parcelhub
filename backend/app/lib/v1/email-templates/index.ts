export { EMAIL_FONT_STACK, EMAIL_THEME, escapeHtml, type RenderedEmailTemplate } from "./theme";
export {
  renderBrandHeader,
  renderEmailLayout,
  renderInfoCallout,
  renderOtpCodeBlock,
  renderParcelHubLogo,
} from "./components";
export {
  getOtpTemplateMeta,
  renderOtpEmailTemplate,
  type OtpEmailTemplateParams,
} from "./otp";
export {
  renderSecurityAlertEmailTemplate,
  type SecurityAlertEmailTemplateParams,
} from "./security-alert";
export {
  renderAccountDeletedEmailTemplate,
  type AccountDeletedEmailTemplateParams,
} from "./account-deleted";
