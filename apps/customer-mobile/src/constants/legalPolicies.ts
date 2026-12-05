import { HUB_INFO } from './terminology';

export interface LegalPolicySection {
  readonly heading: string;
  readonly paragraphs: readonly string[];
  readonly bullets?: readonly string[];
}

export interface LegalPolicyDocument {
  readonly title: string;
  readonly effectiveDate: string;
  readonly intro: string;
  readonly sections: readonly LegalPolicySection[];
}

export const LEGAL_CONTACT_EMAIL = 'support@parcelhub.ph';

export const TERMS_AND_CONDITIONS_DOC: LegalPolicyDocument = {
  title: `${HUB_INFO.brandName} Terms & Conditions`,
  effectiveDate: 'Effective Date: December 5, 2026',
  intro: `These Terms & Conditions ("Terms") govern your access to and use of the ${HUB_INFO.brandName} Customer Mobile application ("App") and parcel receiving hub services operated by ${HUB_INFO.brandName} at ${HUB_INFO.name} (${HUB_INFO.address}). By creating an account or using the App, you agree to be bound by these Terms.`,
  sections: [
    {
      heading: '1. Eligibility & Account Registration',
      paragraphs: [
        'To use the App, you must be at least 18 years old or have the consent of a parent or legal guardian, and you must provide accurate, complete, and up-to-date registration details (full name, email address, and mobile phone number).',
        'You are responsible for verifying your email address and maintaining the confidentiality of your password, 6-digit MPIN, and device access. Any activity performed under your authenticated account is your responsibility.',
      ],
    },
    {
      heading: '2. Scope of Hub Receiving Services',
      paragraphs: [
        `${HUB_INFO.brandName} provides a local parcel receiving, holding, and counter pickup service at ${HUB_INFO.name}. An "Order" refers to your digital transaction record in the App, while a "Parcel" refers to the physical package delivered by a third-party courier.`,
        `${HUB_INFO.brandName} is not a courier or shipping carrier and is not responsible for transit delays, loss, or damage occurring prior to confirmed physical receipt of a Parcel at the hub counter.`,
      ],
    },
    {
      heading: '3. Order Submission & Receipt Accuracy',
      paragraphs: [
        'When creating an Order, you must submit accurate details including item description, recipient name, courier tracking number, order total, and a clear delivery receipt screenshot.',
        'Submitting falsified receipts, mismatched tracking numbers, or inaccurate payment amounts may result in verification delays, refusal of parcel acceptance, or account suspension.',
      ],
    },
    {
      heading: '4. Payments, Cash on Delivery (COD) & Prepaid Orders',
      paragraphs: [
        'For Cash on Delivery (COD) Orders, you must settle the exact Order Total at the hub counter using your Payment Pass QR code before the hub can advance or release your Parcel. Applicable cash change is recorded and returned at the counter.',
        'For Already Paid (Prepaid) Orders, you must present your Verification Pass QR code at the hub counter so staff can verify your Order prior to courier arrival.',
      ],
    },
    {
      heading: '5. Parcel Claiming & Proof of Delivery',
      paragraphs: [
        'Once your Parcel arrives and is marked Ready to Claim, you may claim it during hub operating hours by presenting a valid, unexpired Pickup Pass QR code at the counter.',
        'Hub staff may capture Proof of Delivery documentation (such as parcel handover confirmation or photo records) to verify release. You are advised to inspect the outer condition of your Parcel at the counter upon claiming.',
      ],
    },
    {
      heading: '6. Cancellations, Refunds & Unclaimed Parcels',
      paragraphs: [
        'Orders may be cancelled through the App prior to parcel claiming, subject to current order status. If you have already paid for a cancelled COD Order, a Refund Pass QR code will be issued so you can claim your refund in person at the hub counter.',
        'Parcels should be claimed promptly once Ready to Claim. Unclaimed Parcels held beyond the hub’s posted holding period may be subject to storage notice, return-to-sender handling, or disposal in accordance with hub policy.',
      ],
    },
    {
      heading: '7. Prohibited Conduct & Account Suspension',
      paragraphs: [
        'You agree not to use the hub for illegal, hazardous, perishable, or prohibited items under Philippine law, nor to abuse hub staff, submit fraudulent orders, or attempt unauthorized access to the App or other customer accounts.',
        `${HUB_INFO.brandName} reserves the right to restrict, suspend, or blacklist accounts that violate these Terms or pose operational or safety risks.`,
      ],
    },
    {
      heading: '8. Limitation of Liability & Force Majeure',
      paragraphs: [
        `To the fullest extent permitted by Philippine law, ${HUB_INFO.brandName} shall not be liable for indirect, incidental, or consequential damages, or for delays or losses caused by third-party couriers, natural disasters, typhoons, power outages, government directives, or other force majeure events.`,
        'Where liability for a confirmed hub-handling error is established, liability shall not exceed the declared Order Total recorded in the App.',
      ],
    },
    {
      heading: '9. Amendments & Governing Law',
      paragraphs: [
        `We may update these Terms from time to time to reflect service, operational, or legal changes. Continued use of the App after notice of updated Terms constitutes acceptance of the revised Terms.`,
        'These Terms are governed by and construed in accordance with the laws of the Republic of the Philippines, including the Electronic Commerce Act of 2000 (RA 8792) and the Consumer Act of the Philippines (RA 7394).',
      ],
    },
    {
      heading: '10. Contact Information',
      paragraphs: [
        `For questions regarding these Terms, please visit ${HUB_INFO.counterTitle} at ${HUB_INFO.address} (${HUB_INFO.hours}; ${HUB_INFO.closedNotice.toLowerCase()}) or email ${LEGAL_CONTACT_EMAIL}.`,
      ],
    },
  ],
};

export const PRIVACY_POLICY_DOC: LegalPolicyDocument = {
  title: `${HUB_INFO.brandName} Privacy Policy`,
  effectiveDate: 'Effective Date: December 5, 2026',
  intro: `${HUB_INFO.brandName}, operated at ${HUB_INFO.name} (${HUB_INFO.address}), respects your privacy and is committed to protecting your personal data in compliance with the Philippine Data Privacy Act of 2012 (Republic Act No. 10173) and its Implementing Rules and Regulations (IRR).`,
  sections: [
    {
      heading: '1. Personal Data We Collect',
      paragraphs: [
        'We collect only the personal information necessary to create your account, verify your identity, and process your parcel orders:',
      ],
      bullets: [
        'Identity & Contact Data: First name, last name, optional middle initial, email address, and mobile phone number.',
        'Account & Security Data: Hashed password, hashed 6-digit MPIN, email verification status, and authentication session tokens.',
        'Order & Transaction Data: Item names, recipient names, courier tracking numbers, order totals, payment/refund records, delivery receipt screenshots, and Proof of Delivery records.',
        'Device & Notification Data: Firebase Cloud Messaging (FCM) push notification tokens and notification preferences.',
      ],
    },
    {
      heading: '2. Purpose & Lawful Basis of Processing',
      paragraphs: [
        'Your personal data is processed on the basis of your consent and contractual necessity to deliver our hub services, specifically to:',
      ],
      bullets: [
        'Register, authenticate, and secure your customer account.',
        'Verify, receive, track, and release your Parcels at the hub counter using QR passes.',
        'Process COD payments, prepaid verifications, cancellations, and counter refunds.',
        'Send real-time push notifications and email verification codes regarding your Orders and account security.',
        'Prevent fraud, resolve disputes, and comply with applicable Philippine laws.',
      ],
    },
    {
      heading: '3. Data Sharing & Third-Party Processors',
      paragraphs: [
        'We do not sell, rent, or trade your personal data. We share personal data only when strictly necessary with:',
      ],
      bullets: [
        `Authorized ${HUB_INFO.name} counter staff for order verification, payment handling, and parcel release.`,
        'Trusted infrastructure providers (such as cloud hosting, email delivery, and Firebase Cloud Messaging) bound by confidentiality and security obligations.',
        'Government authorities or law enforcement when required by valid legal process or Philippine law.',
      ],
    },
    {
      heading: '4. Data Security & Retention',
      paragraphs: [
        'We implement reasonable organizational, physical, and technical safeguards—including encrypted transport (HTTPS), hashed credentials/MPINs, and role-based staff access—to protect your data against unauthorized access, alteration, or disclosure.',
        'We retain your personal and transaction records only for as long as your account remains active or as required to fulfill hub operations, resolve disputes, and satisfy statutory retention requirements.',
      ],
    },
    {
      heading: '5. Your Rights Under the Data Privacy Act (RA 10173)',
      paragraphs: [
        'As a data subject under Philippine law, you have the following rights:',
      ],
      bullets: [
        'Right to be Informed: Know how your personal data is collected, processed, and stored.',
        'Right to Access: Request reasonable access to the personal data we hold about you.',
        'Right to Rectification: Correct inaccurate or incomplete personal information via Profile or hub support.',
        'Right to Object: Object to processing or opt out of push notifications in Profile preferences.',
        'Right to Erasure or Blocking: Request account deactivation or deletion of personal data via Profile > Privacy & Data Rights, subject to legal retention obligations.',
        'Right to Data Portability: Request a copy of your personal data in a structured electronic format.',
        'Right to File a Complaint & Damages: Lodge a complaint with the National Privacy Commission (NPC) or seek indemnity for proven violations of your privacy rights.',
      ],
    },
    {
      heading: '6. Changes to This Privacy Policy',
      paragraphs: [
        'We may update this Privacy Policy periodically to reflect changes in our practices or legal requirements. Material updates will be communicated through the App with a revised effective date.',
      ],
    },
    {
      heading: '7. Data Protection Contact',
      paragraphs: [
        `To exercise your data privacy rights or raise questions about this Privacy Policy, please contact our Data Protection desk at ${LEGAL_CONTACT_EMAIL} or visit ${HUB_INFO.counterTitle}, ${HUB_INFO.address} (${HUB_INFO.hours}; ${HUB_INFO.closedNotice.toLowerCase()}).`,
      ],
    },
  ],
};
