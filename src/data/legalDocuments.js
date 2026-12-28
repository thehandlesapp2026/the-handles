/**
 * Legal copy sourced from the Handles public site:
 * https://handles.thehandlesapp2026.workers.dev/terms
 * https://handles.thehandlesapp2026.workers.dev/privacy
 */

export const LEGAL_CONTACT = {
  company: 'Dude Media Agency',
  office: 'Sura Enclave 1C, EVP Santhosh Nagar 1st Street, Ramapuram – 600089',
  website: 'www.handlesapp.in',
  websiteUrl: 'https://www.handlesapp.in',
  email: 'support@handlesapp.in',
  termsUrl: 'https://handles.thehandlesapp2026.workers.dev/terms',
  privacyUrl: 'https://handles.thehandlesapp2026.workers.dev/privacy',
};

export const TERMS_DOCUMENT = {
  id: 'terms',
  kicker: 'Terms',
  title: 'Terms & Conditions',
  lead: 'The rules for using Handles. Effective Date: 01/12/2026.',
  effectiveDate: '01/12/2026',
  lastUpdated: '09/12/2026',
  intro: [
    'Welcome to Handles! These Terms & Conditions explain the rules for using our website, mobile application and related services. By creating an account or using Handles, you agree to these Terms.',
    'If you do not agree, please do not use our services.',
  ],
  sections: [
    {
      id: 'about',
      title: 'About Handles',
      blocks: [
        {
          type: 'p',
          text: 'Handles is an online platform designed to help adults discover and connect with others for dating, relationships, friendships and social interactions.',
        },
        {
          type: 'p',
          text: 'Handles is operated by Dude Media Agency, registered in Chennai, Tamil Nadu, India (“Handles”, “we”, “us” or “our”).',
        },
      ],
    },
    {
      id: 'eligibility',
      title: 'Eligibility – 18+ only',
      blocks: [
        {
          type: 'ul',
          items: [
            'You must be at least 18 years old to use Handles.',
            'You must provide accurate registration information.',
            'You may not create an account using another person’s identity.',
            'You must not use Handles if your account has previously been permanently suspended, unless we permit it.',
          ],
        },
      ],
    },
    {
      id: 'account',
      title: 'Your account and profile',
      blocks: [
        {
          type: 'p',
          text: 'You are responsible for maintaining the confidentiality of your login details and all activity under your account.',
        },
        { type: 'p', text: 'You agree to:' },
        {
          type: 'ul',
          items: [
            'Provide genuine and up-to-date information.',
            'Use your own photographs and identity.',
            'Keep your account secure.',
            'Use Handles respectfully and lawfully.',
          ],
        },
        {
          type: 'p',
          text: 'We may restrict or suspend accounts containing false, misleading or inappropriate information.',
        },
      ],
    },
    {
      id: 'acceptable-use',
      title: 'Acceptable use',
      blocks: [
        {
          type: 'p',
          text: 'Handles is intended for genuine connections. You must not use the platform to:',
        },
        {
          type: 'ul',
          items: [
            'Harass, threaten, stalk or intimidate anyone.',
            'Share abusive, hateful, discriminatory or sexually exploitative content.',
            'Impersonate another person or create fake profiles.',
            'Scam, defraud or solicit money from other users.',
            'Share another person’s private information without consent.',
            'Promote illegal activities, spam or unauthorised commercial services.',
          ],
        },
        {
          type: 'p',
          text: 'We may remove content or take action against accounts that violate these rules.',
        },
      ],
    },
    {
      id: 'matching',
      title: 'Matching and communication',
      blocks: [
        {
          type: 'p',
          text: 'Handles may provide features such as profile discovery, likes, mutual matches and messaging.',
        },
        {
          type: 'p',
          text: 'A match or conversation does not guarantee compatibility, a relationship or any particular outcome. You are responsible for your interactions and decisions when communicating with other users.',
        },
      ],
    },
    {
      id: 'content',
      title: 'User content',
      blocks: [
        {
          type: 'p',
          text: 'You retain ownership of the photos, text and other content you upload.',
        },
        {
          type: 'p',
          text: 'By posting content on Handles, you grant us a limited, non-exclusive, royalty-free licence to host, store, display and use that content as necessary to operate, maintain and improve our services, subject to applicable law and our Privacy Policy.',
          linkPrivacy: true,
        },
        {
          type: 'p',
          text: 'You must have the necessary rights and permissions to upload any content.',
        },
      ],
    },
    {
      id: 'safety',
      title: 'Safety, blocking and reporting',
      blocks: [
        {
          type: 'p',
          text: 'Your safety matters to us. You can report suspicious behaviour or inappropriate content and use available blocking features.',
        },
        {
          type: 'p',
          text: 'We may investigate reports and take appropriate action, including removing content or suspending accounts. However, we cannot guarantee the identity, intentions or conduct of every user. Always exercise caution, particularly when meeting someone in person.',
        },
      ],
    },
    {
      id: 'premium',
      title: 'Premium membership and payments',
      blocks: [
        {
          type: 'p',
          text: 'Handles may offer paid subscriptions, including monthly and yearly plans.',
        },
        {
          type: 'ul',
          items: [
            'Subscription prices, benefits and billing periods will be displayed before purchase.',
            'Payments must be made through the available payment methods.',
            'Subscriptions may renew automatically if disclosed at purchase.',
            'You can cancel renewal through the relevant payment platform or account settings, as applicable.',
            'Cancellation does not normally provide a refund for an already-paid period, except where required by law or the applicable payment provider’s terms.',
          ],
        },
      ],
    },
    {
      id: 'suspension',
      title: 'Account suspension and termination',
      blocks: [
        {
          type: 'p',
          text: 'We may restrict, suspend or terminate your account if you violate these Terms, misuse the platform, engage in unlawful activity or pose a risk to other users or Handles.',
        },
        {
          type: 'p',
          text: 'You may stop using Handles and request account deletion at any time.',
        },
      ],
    },
    {
      id: 'deletion',
      title: 'Account deletion and data retention',
      blocks: [
        { type: 'p', text: 'When you request account deletion:' },
        {
          type: 'ul',
          items: [
            'Your account will first enter a 30-day deactivation period.',
            'During this period, your profile will be hidden from public discovery.',
            'After 30 days, we will initiate permanent deletion of eligible personal data from our active systems.',
            'Certain information may be retained where required by law, for legitimate security purposes, dispute resolution, fraud prevention or financial and regulatory obligations.',
          ],
        },
        {
          type: 'p',
          text: 'Some data may remain in backups for a limited period before being overwritten or deleted. Further details are available in our Privacy Policy.',
          linkPrivacy: true,
        },
      ],
    },
    {
      id: 'disclaimer',
      title: 'Disclaimer and limitation of liability',
      blocks: [
        {
          type: 'p',
          text: 'Handles is provided on an “as available” basis. We do not guarantee uninterrupted service, successful matches, relationships or the accuracy of information provided by users.',
        },
        {
          type: 'p',
          text: 'To the extent permitted by applicable law, Handles shall not be liable for indirect or consequential losses arising from user interactions, third-party services or temporary service interruptions.',
        },
        {
          type: 'p',
          text: 'Nothing in these Terms excludes liability that cannot legally be excluded.',
        },
      ],
    },
    {
      id: 'changes',
      title: 'Changes to these terms',
      blocks: [
        {
          type: 'p',
          text: 'We may update these Terms from time to time. Any changes will be published on this page with an updated date. Continued use of Handles after the changes take effect means you accept the revised Terms, to the extent permitted by law.',
        },
      ],
    },
    {
      id: 'law',
      title: 'Governing law and jurisdiction',
      blocks: [
        {
          type: 'p',
          text: 'These Terms are governed by the laws of India. Subject to applicable law, the courts of Chennai, Tamil Nadu, shall have jurisdiction over disputes relating to these Terms.',
        },
      ],
    },
    {
      id: 'contact',
      title: 'Contact us',
      blocks: [
        {
          type: 'p',
          text: 'For questions, complaints or support, contact us:',
        },
        { type: 'contact' },
      ],
    },
  ],
};

export const PRIVACY_DOCUMENT = {
  id: 'privacy',
  kicker: 'Privacy',
  title: 'Privacy policy',
  lead: 'Effective Date: 01/12/2026. How we collect, use and protect your information.',
  effectiveDate: '01 December 2026',
  lastUpdated: null,
  intro: [
    'Handles (“we,” “our,” or “us”) respects your privacy and is committed to protecting your personal data. This Privacy Policy explains how we collect, use, store, and safeguard your information when you use the Handles mobile application and related services.',
  ],
  sections: [
    {
      id: 'collect',
      title: 'Information we collect',
      blocks: [
        {
          type: 'p',
          text: 'To provide a safe and tailored dating experience, we may collect and process the following categories of personal data:',
        },
        {
          type: 'ul',
          items: [
            {
              label: 'Identity & Contact Details:',
              text: 'Full name, date of birth, age-verification records, email address, and mobile number.',
            },
            {
              label: 'Profile & Preference Data:',
              text: 'Photographs, bio descriptions, gender preferences, interests, and matching criteria.',
            },
            {
              label: 'Activity & Communication Records:',
              text: 'Swipes, likes, matches, in-app messages, and interaction logs.',
            },
            {
              label: 'Location & Device Data:',
              text: 'Approximate or precise location (only when permission is granted via your device settings), IP address, device identifiers, and technical diagnostics.',
            },
            {
              label: 'Transaction Records:',
              text: 'Subscription status, purchase history, and payment confirmation details (processed securely via third-party payment gateways; we do not store full card or UPI credentials).',
            },
          ],
        },
      ],
    },
    {
      id: 'use',
      title: 'How we use your information',
      blocks: [
        {
          type: 'p',
          text: 'We process your personal data strictly for legitimate operational purposes, including:',
        },
        {
          type: 'ul',
          items: [
            'Creating, verifying, and managing your Handles account.',
            'Suggesting compatible profiles and enabling in-app messaging between matches.',
            'Maintaining platform safety, moderating content, and preventing fraud, spam, or unauthorized access.',
            'Processing premium subscriptions, resolving customer support queries, and complying with applicable legal obligations.',
          ],
        },
      ],
    },
    {
      id: 'sharing',
      title: 'Sharing & disclosure of information',
      blocks: [
        {
          type: 'p',
          text: 'We do not sell your personal data to third parties. Information is shared only in the following circumstances:',
        },
        {
          type: 'ul',
          items: [
            {
              label: 'With Other Users:',
              text: 'Your public profile details (name, age, photos, bio, and interests) are visible to potential matches based on your discovery settings.',
            },
            {
              label: 'Service Providers:',
              text: 'Trusted vendors assisting with cloud hosting, identity verification, analytics, and payment processing under strict confidentiality agreements.',
            },
            {
              label: 'Legal & Safety Requirements:',
              text: 'Law enforcement or regulatory authorities when required by law, or to protect the safety and rights of Handles and its users.',
            },
          ],
        },
      ],
    },
    {
      id: 'retention',
      title: 'Data retention & security',
      blocks: [
        {
          type: 'p',
          text: 'We implement industry-standard encryption and access controls to protect your information. Your personal data is retained only as long as your account remains active or as required by applicable law. Upon account deletion, your profile is immediately hidden, and personal records are permanently purged within [30–90] days, except where retention is legally mandated.',
        },
      ],
    },
    {
      id: 'rights',
      title: 'Your rights & choices',
      blocks: [
        {
          type: 'p',
          text: 'Depending on your jurisdiction, you have the right to:',
        },
        {
          type: 'ul',
          items: [
            'Access, review, or update your profile information directly within the app.',
            'Revoke location or notification permissions at any time through your device settings.',
            'Request a copy of your personal data or permanently delete your account and associated records.',
          ],
        },
      ],
    },
    {
      id: 'age',
      title: 'Age restriction',
      blocks: [
        {
          type: 'p',
          text: 'Handles is strictly intended for individuals aged 18 years and older. We do not knowingly collect data from minors, and any account found to belong to an underage user will be terminated immediately.',
        },
      ],
    },
  ],
};

export const getLegalDocument = (doc) =>
  doc === 'privacy' ? PRIVACY_DOCUMENT : TERMS_DOCUMENT;
