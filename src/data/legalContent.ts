import type { LegalDocument, LegalOpenItemId } from '@/domain/legal';

/** Data controller (D01) and privacy contact (D02), confirmed 12 Dec 2026. */
export const DATA_CONTROLLER = 'BULCATHON 2026 Organizing Committee';
export const PRIVACY_CONTACT_EMAIL = 'usama.flutterdev@gmail.com';
const CONTACT_LINK = `[${PRIVACY_CONTACT_EMAIL}](mailto:${PRIVACY_CONTACT_EMAIL})`;

/** Days after the event by which sensitive participant data is deleted (D03). */
export const RETENTION_DAYS_AFTER_EVENT = 30;

/**
 * Policy decisions D01–D16, confirmed by the project representative on
 * 12 Dec 2026. They replace open decisions L1–L16. They are not a formal
 * university or legal approval.
 */
export const CONFIRMED_POLICY_DECISIONS = {
  D01: 'Data controller: BULCATHON 2026 Organizing Committee.',
  D02: 'Privacy contact email.',
  D03: 'Sensitive participant data deleted within 30 days after the event; legal and payment-dispute exceptions; anonymized statistics may be kept.',
  D04: 'Only authorized administrators access CNICs, payment screenshots and payment details, enforced on the server.',
  D05: 'Judges and societies receive names, team names, universities and competition details only; submissions to assigned judges for evaluation.',
  D06: 'Access, correction and deletion requests by email, after identity verification.',
  D07: 'Pitch decks and payment screenshots in separate private Google Drive folders.',
  D08: 'Participant communications are manual (email or WhatsApp); no automated messaging.',
  D09: 'Existing organizer Google account, drive.file scope, no participant Google sign-in.',
  D10: 'Payment details: sender name, transaction ID and screenshot (amount-paid field removed by the owner on 13 Dec 2026; the amount due is calculated by the website).',
  D11: 'Participant cancellations are non-refundable; full refund if the organizers cancel the competition; subject to law.',
  D12: 'Manual verification; incorrect, duplicate or late payments reviewed; screenshots never confirm automatically.',
  D13: 'Per-competition deadlines in Pakistan Standard Time, managed in the admin and enforced on the server.',
  D14: 'Percentage and fixed coupons; no 100% codes; a code never reduces a paid registration to zero.',
  D15: 'DJ Night pricing unchanged; verified registrations only; passes non-transferable; timings announced later.',
  D16: 'Photography with notice and opt-out; participants keep their IP; liability limited only as the law allows.',
} as const;

/** Points still open on the legal pages. */
export const LEGAL_OPEN_ITEMS: Record<LegalOpenItemId, string> = {
  V5: 'Whether teammates in a team registration are also admitted to DJ Night.',
};

const refundTerms =
  'Registrations cancelled by participants are non-refundable. If the organizers cancel a competition you registered for, you are entitled to a full refund of the applicable registration fee. These provisions are subject to applicable law.';

export const PRIVACY_POLICY: LegalDocument = {
  id: 'privacy',
  title: 'Privacy Policy',
  summary:
    'What the BULCATHON 2026 website collects, why it is needed, where it is kept, who can see it and when it is deleted.',
  status: 'confirmed',
  lastUpdated: '2026-12-12',
  effectiveDate: null,
  sections: [
    {
      id: 'about',
      title: 'About this policy',
      blocks: [
        {
          kind: 'paragraph',
          text: `This policy explains what information the BULCATHON 2026 website collects, why it is needed, where it is kept, who can see it and when it is deleted. The data controller is the ${DATA_CONTROLLER} (“we”). BULCATHON 2026 is organized by {{event.organizer}} with its co-organizer societies and hosted at {{event.venue}}.`,
        },
      ],
    },
    {
      id: 'preview',
      title: 'The preview today',
      scope: 'preview',
      blocks: [
        {
          kind: 'paragraph',
          text: 'While the preview notice is shown at the top of every page, registration, payment and the organizer area are demonstrations:',
        },
        {
          kind: 'list',
          items: [
            'Nothing you type into the registration form is sent to a server or saved. It stays in the open page and is gone when you reload or close it.',
            'Files you select, such as a payment screenshot or a pitch deck, stay on your device. The demo reads only each file’s name, type and size.',
            'The demo accepts only synthetic CNIC numbers that begin with 00000.',
            'No payment is taken. Do not transfer money while the preview notice is shown.',
            'The organizer sign-in is a demonstration and is not connected to any account.',
            'The website does not set cookies and does not use analytics or advertising trackers.',
          ],
        },
      ],
    },
    {
      id: 'information',
      title: 'Information we collect',
      scope: 'live',
      blocks: [
        {
          kind: 'paragraph',
          text: 'We ask only for the information needed to register you, verify your payment and run the event.',
        },
        { kind: 'subheading', text: 'Participant and contact details' },
        {
          kind: 'list',
          items: [
            'Full name, email address and WhatsApp or phone number.',
            'University, department and semester.',
            'For team entries, the name, email address and phone number of each teammate, given by the team leader who registers the team. Teammates are recorded under the team leader’s university and fee category and are not asked for their own. Please tell your teammates before you share their details.',
          ],
        },
        { kind: 'subheading', text: 'University enrollment numbers' },
        {
          kind: 'paragraph',
          text: 'BULC students give their Bahria University enrollment number. It is used to confirm that the BULC fee applies.',
        },
        { kind: 'subheading', text: 'CNIC numbers' },
        {
          kind: 'paragraph',
          text: 'Participants who are not BULC students give their CNIC number; in a team whose leader is not a BULC student, each member gives their own. It is used to identify participants from outside BULC and to confirm that the correct fee applies. We ask for the number only, not a photo of the card.',
        },
        { kind: 'subheading', text: 'Competition details and submissions' },
        {
          kind: 'list',
          items: [
            'The competition you enter, your team name where the format has one, and in-game names or gaming handles for gaming competitions.',
            'MUN experience and portfolio preference, if you choose to give them.',
            'For Launchpad Live: your startup’s name and description and, if you choose, a prototype link. The pitch deck is submitted separately, as the organizers will explain.',
          ],
        },
        { kind: 'subheading', text: 'Payment information' },
        {
          kind: 'paragraph',
          text: 'The sender’s name, the transaction ID and a screenshot of the payment. The amount due is calculated by the website. We do not ask for your bank account number, card numbers, PINs, passwords or one-time codes.',
        },
        { kind: 'subheading', text: 'Registration records' },
        {
          kind: 'paragraph',
          text: 'Your fee breakdown, any discount code you used, your registration status (pending verification, confirmed or rejected) with its history, and notes organizers add while reviewing it.',
        },
        { kind: 'subheading', text: 'Organizer accounts' },
        {
          kind: 'paragraph',
          text: 'Administrators sign in with an email address and password managed by Firebase Authentication. Participants do not create accounts.',
        },
        { kind: 'subheading', text: 'Information sent automatically' },
        {
          kind: 'paragraph',
          text: 'When you load a page, Vercel, which hosts the website, receives technical information such as your IP address and browser type to deliver and protect the site. To limit abuse of the registration form, the server keeps short-lived counters keyed to a one-way code derived from your IP address, not the address itself.',
        },
        { kind: 'subheading', text: 'Photos and video at the event' },
        {
          kind: 'paragraph',
          text: 'Photography and video may be taken at the event and used to promote it. The organizers will announce this in advance, together with how to opt out.',
        },
      ],
    },
    {
      id: 'use',
      title: 'How we use it',
      blocks: [
        {
          kind: 'list',
          items: [
            'To register you for the competition or DJ Night ticket you choose, and to run that competition.',
            'To confirm your fee tier and verify your payment.',
            'To apply discount codes and prevent their misuse.',
            'To contact you by email or WhatsApp about your registration, your payment and the event. These messages are sent by the organizers by hand; the website does not send automated messages.',
            'To prepare participant lists and the DJ Night guest list.',
            'To prevent duplicate registrations and the reuse of transaction IDs.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'We do not sell your information or use it for advertising.',
        },
      ],
    },
    {
      id: 'services',
      title: 'Services we use',
      blocks: [
        {
          kind: 'list',
          items: [
            {
              term: 'Vercel',
              text: 'Hosts the website and runs the server functions that receive registrations and pass them to Firebase and Google Drive.',
            },
            {
              term: 'Firebase Authentication (Google)',
              text: 'Handles administrator sign-in with email and password.',
            },
            {
              term: 'Cloud Firestore (Google)',
              text: 'Stores registration records, discount codes and event settings.',
            },
            {
              term: 'Google Drive (Google Drive API)',
              text: 'Stores payment screenshots, and pitch decks and other competition submissions, in separate private folders of a Google Drive account controlled by the organizers.',
            },
          ],
        },
        {
          kind: 'paragraph',
          text: 'Each provider processes information for us under its own terms. See the [Vercel Privacy Policy](https://vercel.com/legal/privacy-policy), [Firebase privacy information](https://firebase.google.com/support/privacy) and the [Google Privacy Policy](https://policies.google.com/privacy).',
        },
      ],
    },
    {
      id: 'google-user-data',
      title: 'Google user data',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Participants never sign in with Google, and the website never accesses participants’ Google accounts or Google Drive.',
        },
        {
          kind: 'paragraph',
          text: 'The website connects to one Google account controlled by the organizers, through the Google Drive API. The organizers authorized this connection using Google OAuth. The resulting credentials are kept on the server as private Vercel settings and are never sent to browsers.',
        },
        { kind: 'subheading', text: 'The drive.file scope' },
        {
          kind: 'paragraph',
          text: 'The website requests only the `drive.file` scope (`https://www.googleapis.com/auth/drive.file`). It lets the website create files and use the files it created. It cannot see or open any other file in the organizers’ Google Drive.',
        },
        { kind: 'subheading', text: 'How this data is accessed, used, stored and shared' },
        {
          kind: 'list',
          items: [
            {
              term: 'Accessed',
              text: 'The server uploads a file when a registration is submitted, and retrieves it when an authorized administrator opens that registration.',
            },
            {
              term: 'Used',
              text: 'Only to store payment proofs and competition submissions, show payment proofs to administrators who verify payments, and make submissions available to the judges assigned to evaluate them.',
            },
            {
              term: 'Stored',
              text: 'Files stay in the organizers’ Google Drive, with payment screenshots and competition submissions in separate folders. The registration record in Firestore keeps a reference to its files, not copies.',
            },
            {
              term: 'Shared',
              text: 'Files are never made public and no public sharing links are created.',
            },
          ],
        },
        { kind: 'subheading', text: 'Limited Use' },
        {
          kind: 'paragraph',
          text: 'BULCATHON’s use and transfer to any other app of information received from Google APIs will adhere to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements.',
        },
        {
          kind: 'paragraph',
          text: 'Information received from Google APIs is not used for advertising, is not sold, and is not used to develop, improve or train artificial intelligence or machine learning models.',
        },
        {
          kind: 'paragraph',
          text: 'The organizers can withdraw the website’s access at any time from the third-party access settings of their Google Account.',
        },
      ],
    },
    {
      id: 'restricted',
      title: 'Restricted information',
      blocks: [
        {
          kind: 'list',
          items: [
            'Only authorized administrators can see CNIC numbers, payment screenshots and payment details (sender name and transaction ID). The server checks the administrator’s sign-in on every request; hiding information in the interface is not relied on.',
            'CNIC numbers are shown to administrators with most digits hidden.',
            'Payment screenshots are kept in a private Google Drive folder and are never shown on public pages.',
            'Exported registration lists never include CNIC numbers or payment screenshots.',
          ],
        },
      ],
    },
    {
      id: 'sharing',
      title: 'Who can see it',
      blocks: [
        {
          kind: 'list',
          items: [
            'Authorized administrators, to manage registrations, verify payments and contact participants.',
            'Judges and organizing societies receive only participant names, team names, university names and competition details. They never receive CNIC numbers, phone numbers, email addresses or payment information.',
            'Competition submissions, such as pitch decks, may be made available to the judges assigned to that competition, solely to evaluate them.',
            'The service providers listed above, which store and process information for us.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'We do not share your information with anyone else for their own purposes.',
        },
      ],
    },
    {
      id: 'security',
      title: 'Security',
      blocks: [
        {
          kind: 'list',
          items: [
            'The website is served over HTTPS.',
            'The organizer area requires sign-in, and the server verifies every administrator request.',
            'Registration records can be read only by the server; the database refuses all direct access from browsers.',
            'Server credentials, including the Firebase and Google Drive credentials, are kept in private Vercel settings and never included in the website’s code.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'No website or storage service is completely secure, so we cannot promise that information will never be lost or accessed without permission.',
        },
      ],
    },
    {
      id: 'retention',
      title: 'Retention and deletion',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Registration records, including names, contact details, CNIC numbers and payment details, and the files attached to them (payment screenshots, pitch decks and other submissions) are deleted from Firestore and Google Drive within 30 days after the event, by {{retention.deleteBy}}.',
        },
        {
          kind: 'list',
          items: [
            'Some information may be kept longer where it is needed for legal recordkeeping or to resolve an open payment dispute.',
            'Anonymized statistics, such as the number of registrations per competition, may be kept.',
            'The organizers carry out this deletion; it is not automatic.',
          ],
        },
      ],
    },
    {
      id: 'your-rights',
      title: 'Access, correction and deletion',
      blocks: [
        {
          kind: 'paragraph',
          text: `You can ask to see the information we hold about you, or ask us to correct or delete it, by emailing ${CONTACT_LINK}. We verify your identity before we disclose, correct or delete anything.`,
        },
      ],
    },
    {
      id: 'changes',
      title: 'Changes',
      blocks: [
        {
          kind: 'paragraph',
          text: 'If this policy changes, the new version will be posted on this page with a new date.',
        },
      ],
    },
    {
      id: 'contact',
      title: 'Contact',
      blocks: [
        {
          kind: 'paragraph',
          text: `Privacy questions and requests: ${CONTACT_LINK}.`,
        },
        {
          kind: 'paragraph',
          text: 'See also the [Terms & Conditions](/terms) and the [general rules](/rules).',
        },
      ],
    },
  ],
};

export const TERMS_AND_CONDITIONS: LegalDocument = {
  id: 'terms',
  title: 'Terms & Conditions',
  summary:
    'The terms for registering for BULCATHON 2026 competitions and DJ Night tickets: registration, payment verification, discount codes, conduct, ownership and refunds.',
  status: 'confirmed',
  lastUpdated: '2026-12-12',
  effectiveDate: null,
  sections: [
    {
      id: 'about',
      title: 'About these terms',
      blocks: [
        {
          kind: 'paragraph',
          text: `These terms apply when you register for a BULCATHON 2026 competition or buy a DJ Night ticket through this website. The event is run by the ${DATA_CONTROLLER}. Together with the [general rules](/rules) and each competition’s own rules, these terms set out what you can expect from the organizers and what the organizers expect from you. By submitting a registration, you agree to them.`,
        },
      ],
    },
    {
      id: 'preview',
      title: 'The preview today',
      scope: 'preview',
      blocks: [
        {
          kind: 'paragraph',
          text: 'While the preview notice is shown, registration is a demonstration: nothing is submitted, no payment is taken and no place in any competition is reserved.',
        },
      ],
    },
    {
      id: 'registration',
      title: 'Registration',
      blocks: [
        {
          kind: 'list',
          items: [
            'Register through this website. You can enter a competition, or buy a DJ Night ticket on its own.',
            'Choose the fee tier that applies to you: BULC students, or other universities.',
            'Competitions run in parallel, so you can enter only one of the competitions running at the same time.',
            'If you register a team, you register the whole team as its leader and give your teammates’ details with their agreement.',
            'The team leader’s university and fee category apply to the whole team. The team fee is paid once and is not multiplied by the number of members.',
            'For Launchpad Live, submitting a pitch deck is mandatory. Submission instructions and the deadline will be communicated separately by the organizers.',
            'The total shown before you submit is the amount to pay. If fees or a discount change before you submit, you see the new total before anything is sent.',
            'Each competition has its own registration deadline, shown in Pakistan Standard Time. The organizers may close, reopen or extend registration.',
          ],
        },
      ],
    },
    {
      id: 'responsibilities',
      title: 'Your responsibilities',
      blocks: [
        {
          kind: 'list',
          items: [
            'Give accurate details. BULC students give their own enrollment number; participants who are not BULC students give their own CNIC number.',
            'Carry a valid student ID on the event day. Participants from other universities may also carry their CNIC.',
            'Read the general rules and your competition’s rules before the event, and follow rule updates posted on this website.',
            'Bring your own device and internet if you can; the organizers will also provide them.',
            'Look after your own devices and work, and save your work regularly.',
          ],
        },
      ],
    },
    {
      id: 'competition-rules',
      title: 'Competition rules',
      blocks: [
        {
          kind: 'list',
          items: [
            'The [general rules](/rules) apply to every competition. Where a competition’s own rules differ, its own rules apply.',
            'All work must be your own and created during the competition. Plagiarism, copying, sharing solutions or unauthorized help leads to disqualification.',
            'Judges’ and organizers’ decisions are final.',
            'Rule updates will be posted on this website and shared with registered participants.',
            'Prizes are listed on [Fees & Prizes](/fees-prizes).',
          ],
        },
      ],
    },
    {
      id: 'payment',
      title: 'Payment verification',
      blocks: [
        {
          kind: 'list',
          items: [
            'Fees are listed on [Fees & Prizes](/fees-prizes). Fees for participants from other universities include the DJ Night ticket.',
            'Pay the exact amount payable by bank transfer to the official account shown on the payment step of the registration form.',
            'Then give the sender’s name, the transaction ID and a screenshot of the payment. The amount due is calculated by the website; an administrator checks the amount received.',
            'A transaction ID can be used for only one registration.',
            'Uploading a screenshot does not confirm your registration. Every paid registration stays Pending verification until an authorized administrator has checked the payment.',
            'Incorrect, incomplete, duplicate or late payments are reviewed manually, and the organizers may contact you to resolve them.',
          ],
        },
      ],
    },
    {
      id: 'confirmation',
      title: 'Confirmation',
      blocks: [
        {
          kind: 'list',
          items: [
            'A paid registration is confirmed only after its payment has been verified. Pending verification is not a confirmation.',
            'Keep the registration ID shown after you submit; you will need it if you contact the organizers.',
            'The organizers send confirmations, payment updates and rejection notices themselves, by email or WhatsApp.',
          ],
        },
      ],
    },
    {
      id: 'discount-codes',
      title: 'Discount codes',
      blocks: [
        {
          kind: 'list',
          items: [
            'You can use one discount code per registration. Codes give a percentage or a fixed amount off.',
            'Each code applies only to the registrations it was issued for, and may have an expiry date and a usage limit.',
            'A discount code never reduces the amount payable to zero, and 100% discount codes are not offered.',
            'The discount is shown as its own line in your fee summary before you submit.',
            'Codes are checked again when you submit. If a code has expired, been switched off or been used up, it is removed and you see the new total before submitting.',
            'The discount you were given is recorded with your registration. Later changes to the code do not change it.',
          ],
        },
      ],
    },
    {
      id: 'dj-night',
      title: 'DJ Night tickets',
      blocks: [
        {
          kind: 'list',
          items: [
            'Participants from other universities get a DJ Night ticket with any paid competition registration, at no extra charge, and every MUN delegate gets one.',
            'BULC students in any competition other than MUN can add a DJ Night ticket for {{dj.bulcAddOn}}, or register without one.',
            'In a team registration, the DJ Night ticket, included or added, is for the team leader who registers the team.',
            'Nobody is charged for a second DJ Night ticket: someone who already holds one cannot buy another.',
            'A DJ Night ticket on its own costs {{dj.standalone.bulc}} for BULC students and {{dj.standalone.outsider}} for participants from other universities.',
            'Only verified registrations are eligible for DJ Night admission.',
            'DJ Night passes are non-transferable.',
            'Exact timings and admission instructions will be announced by the organizers.',
          ],
        },
        {
          kind: 'pending',
          item: 'V5',
          text: 'Whether teammates in a team registration are also admitted to DJ Night.',
        },
      ],
    },
    {
      id: 'conduct',
      title: 'Event conduct',
      blocks: [
        {
          kind: 'list',
          items: [
            'Respect fellow participants, organizers, judges and university staff, and follow Bahria University and event rules.',
            'Misconduct, cheating or harassment may result in disqualification.',
          ],
        },
      ],
    },
    {
      id: 'photography',
      title: 'Photography and video',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Photography and video may be taken at the event and used to promote it. The organizers will give advance notice and explain how to opt out.',
        },
      ],
    },
    {
      id: 'ownership',
      title: 'Ownership of your work',
      blocks: [
        {
          kind: 'paragraph',
          text: 'You keep ownership of your projects, ideas, code, pitch decks and other submissions. The organizers use competition submissions only to evaluate them. No ownership is transferred, and no licence to use your work for promotion is granted.',
        },
      ],
    },
    {
      id: 'refunds',
      title: 'Cancellations and refunds',
      blocks: [
        { kind: 'paragraph', text: refundTerms },
        {
          kind: 'paragraph',
          text: 'Refunds for competitions cancelled by the organizers are handled manually by the organizing committee.',
        },
      ],
    },
    {
      id: 'liability',
      title: 'Liability',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Any limitation of the organizers’ liability applies only to the extent permitted by applicable law. These terms contain no general waiver of liability.',
        },
      ],
    },
    {
      id: 'changes',
      title: 'Changes',
      blocks: [
        {
          kind: 'paragraph',
          text: 'If these terms change, the new version will be posted on this page with a new date.',
        },
      ],
    },
    {
      id: 'contact',
      title: 'Contact',
      blocks: [
        {
          kind: 'paragraph',
          text: `Questions about these terms or your information: ${CONTACT_LINK}.`,
        },
        {
          kind: 'paragraph',
          text: 'See also the [Privacy Policy](/privacy) and the [FAQ](/faq).',
        },
      ],
    },
  ],
};

/** The refund policy shown in the FAQ and on the payment step (D11). */
export const REFUND_POLICY_TEXT = refundTerms;

export const LEGAL_DOCUMENTS = [PRIVACY_POLICY, TERMS_AND_CONDITIONS] as const;
