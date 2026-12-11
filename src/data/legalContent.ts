import type { LegalDecisionId, LegalDocument } from '@/domain/legal';

/**
 * Open organizer decisions behind the Privacy Policy and Terms & Conditions.
 * Each `pending` block names one of these; DECISIONS.md mirrors the list.
 */
export const LEGAL_DECISIONS: Record<LegalDecisionId, string> = {
  L1: 'Organization formally responsible for registration data, and who maintains the policy.',
  L2: 'Contact email for privacy questions and data requests.',
  L3: 'Retention periods for registration records, CNIC numbers, sender details, payment screenshots and pitch files.',
  L4: 'Organizer roles allowed to see CNIC numbers and payment screenshots; whether societies see only their own competitions.',
  L5: 'Whether judges or co-organizer societies receive participant details, and which.',
  L6: 'How access, correction and deletion requests are verified and answered, and what must be kept.',
  L7: 'Where pitch decks and product visuals are stored in production.',
  L8: 'How participants are told about status changes, and which email service (if any) sends them.',
  L9: 'Confirm one organizer-controlled Google account is used for Drive and drive.file is the only scope.',
  L10: 'Whether the last four digits of the sender account are enough to verify a payment (V3).',
  L11: 'Cancellation and refund policy, including changes to or cancellation of the event.',
  L12: 'Payment account, payment deadline, late or mismatched payments, rejection and resubmission (V2, Q16).',
  L13: 'Registration deadline (V9).',
  L14: 'Final discount code rules: 100% codes, DJ Night add-ons, code use after rejection (V4).',
  L15: 'DJ Night start time, entry checks, ticket transfers and team coverage (V5, V9).',
  L16: 'Any further clauses: photography, ownership of competition work, liability.',
};

const CONTACT_PENDING =
  'A contact email for privacy questions and requests about your information.';

export const PRIVACY_POLICY: LegalDocument = {
  id: 'privacy',
  title: 'Privacy Policy',
  summary:
    'What the BULCATHON 2026 website collects, why it is needed, where it is kept and who can see it, today in the preview and once real registration opens.',
  status: 'draft',
  preparedOn: '2026-12-12',
  effectiveDate: null,
  sections: [
    {
      id: 'about',
      title: 'About this policy',
      blocks: [
        {
          kind: 'paragraph',
          text: 'This policy explains what information the BULCATHON 2026 website collects, why it is needed, where it is kept and who can see it. BULCATHON 2026 is organized by {{event.organizer}} with its co-organizer societies and hosted at {{event.venue}}. In this policy, “we” means the BULCATHON 2026 organizing team.',
        },
        {
          kind: 'pending',
          decision: 'L1',
          text: 'The organization formally responsible for registration data, and the person who keeps this policy up to date.',
        },
      ],
    },
    {
      id: 'preview',
      title: 'The preview today',
      scope: 'now',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The website is currently a preview. While the preview notice is shown at the top of every page, registration, payment and the organizer area are demonstrations:',
        },
        {
          kind: 'list',
          items: [
            'Nothing you type into the registration form is sent to a server or saved. It stays in the open page and is gone when you reload or close it.',
            'Files you select, such as a payment screenshot or a pitch deck, stay on your device. The demo reads only each file’s name, type and size, and image previews are drawn on your own device.',
            'The demo accepts only synthetic CNIC numbers that begin with 00000, so a real CNIC number cannot be entered.',
            'No payment is taken and no payment account is published.',
            'The organizer sign-in is a demonstration and is not connected to any account.',
            'Firebase and Google Drive are not connected to the website yet.',
            'The website does not set cookies and does not use analytics or advertising trackers.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Please do not enter real personal or payment details while the preview notice is shown. The sections marked “When registration opens” describe how information will be handled once the organizers announce that real registration is open.',
        },
      ],
    },
    {
      id: 'information',
      title: 'Information we collect',
      scope: 'planned',
      blocks: [
        {
          kind: 'paragraph',
          text: 'We ask only for the information needed to register you, check your payment and run the event.',
        },
        { kind: 'subheading', text: 'Participant and contact details' },
        {
          kind: 'list',
          items: [
            'Full name, email address and WhatsApp or phone number.',
            'University, department and semester.',
            'For team entries, the name, email address, phone number and university of each teammate, given by the person who registers the team. Please tell your teammates before you share their details.',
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
          text: 'Participants who are not BULC students give their CNIC number; in a team, each of them gives their own. It is used to identify participants from outside BULC and to confirm that the correct fee applies. We ask for the number only, not a photo of the card.',
        },
        { kind: 'subheading', text: 'Competition details' },
        {
          kind: 'list',
          items: [
            'The competition you enter, your team name where the format has one, and in-game names or gaming handles for gaming competitions.',
            'MUN experience and portfolio preference, if you choose to give them.',
            'For Launchpad Live: your startup’s name and description, your pitch deck and, if you choose, a prototype link and up to three product visuals.',
          ],
        },
        { kind: 'subheading', text: 'Payment sender information' },
        {
          kind: 'paragraph',
          text: 'To match your payment with the organizers’ account statement, you give the account holder’s name, the bank or wallet you paid from and the last four digits of that account. The form does not ask for full account numbers, card numbers, PINs, passwords or one-time codes.',
        },
        {
          kind: 'pending',
          decision: 'L10',
          text: 'Whether the last four digits are enough to verify a payment, or more of the account number is needed.',
        },
        { kind: 'subheading', text: 'Payment proof screenshots' },
        {
          kind: 'paragraph',
          text: 'You upload a screenshot of your payment. Organizers use it to verify that the payment was received.',
        },
        { kind: 'subheading', text: 'Registration records' },
        {
          kind: 'paragraph',
          text: 'Your fee breakdown, any discount code you used, your registration status (pending verification, confirmed or rejected) with its history, and notes organizers add while reviewing it.',
        },
        { kind: 'subheading', text: 'Organizer accounts' },
        {
          kind: 'paragraph',
          text: 'Organizers sign in to the organizer area with an email address and password managed by Firebase Authentication. Participants do not create accounts.',
        },
        { kind: 'subheading', text: 'Information sent automatically' },
        {
          kind: 'paragraph',
          text: 'When you load a page, Vercel, which hosts the website, receives technical information such as your IP address and browser type to deliver and protect the site. This already applies to the preview.',
        },
      ],
    },
    {
      id: 'use',
      title: 'How we use it',
      scope: 'planned',
      blocks: [
        {
          kind: 'list',
          items: [
            'To register you for the competition or DJ Night ticket you choose, and to run that competition.',
            'To confirm your fee tier and verify your payment.',
            'To apply discount codes and prevent their misuse.',
            'To contact you about your registration, schedule changes and rule updates, and to send MUN delegates the agenda and allotments.',
            'To prepare participant lists and the DJ Night guest list.',
            'To prevent duplicate registrations.',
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
      scope: 'planned',
      blocks: [
        {
          kind: 'list',
          items: [
            {
              term: 'Vercel',
              text: 'Hosts the website and will run the server functions that receive registrations and pass them to Firebase and Google Drive.',
            },
            {
              term: 'Firebase Authentication (Google)',
              text: 'Will handle organizer sign-in with email and password.',
            },
            {
              term: 'Cloud Firestore (Google)',
              text: 'Will store registration records, which are the details listed above except files, together with discount codes and event settings.',
            },
            {
              term: 'Google Drive (Google Drive API)',
              text: 'Will store payment proof screenshots in a private folder of a Google Drive account controlled by the organizers.',
            },
          ],
        },
        {
          kind: 'pending',
          decision: 'L7',
          text: 'Where pitch decks and product visuals will be stored.',
        },
        {
          kind: 'pending',
          decision: 'L8',
          text: 'Whether an email service will send registration updates, and which one.',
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
      scope: 'planned',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Participants never sign in with Google, and the website never accesses participants’ Google accounts.',
        },
        {
          kind: 'paragraph',
          text: 'The website connects to one Google account controlled by the organizers, through the Google Drive API. The organizers authorized this connection using Google OAuth. The resulting authorization is kept on the server as a private Vercel setting and is never sent to browsers.',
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
              text: 'The server uploads a payment screenshot when a registration is submitted, and retrieves it when a signed-in organizer opens that registration to verify the payment.',
            },
            {
              term: 'Used',
              text: 'Only to store payment proofs and show them to organizers who verify payments.',
            },
            {
              term: 'Stored',
              text: 'Files stay in the organizers’ Google Drive. The registration record in Firestore keeps a reference to its file, not a copy.',
            },
            {
              term: 'Shared',
              text: 'Files are not made public, no sharing links are created, and they are not given to anyone outside the organizing team.',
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
        {
          kind: 'pending',
          decision: 'L9',
          text: 'Confirmation that one organizer-controlled Google account is used and that `drive.file` is the only scope requested.',
        },
      ],
    },
    {
      id: 'restricted',
      title: 'Restricted information',
      scope: 'planned',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Payment screenshots and CNIC numbers get extra protection:',
        },
        {
          kind: 'list',
          items: [
            'Payment screenshots are kept in a private Google Drive folder and are never shown on public pages.',
            'Only signed-in organizers can open a registration. Its payment screenshot is shown only on that registration’s review screen, and CNIC numbers are shown there with most digits hidden.',
            'Exported registration lists never include CNIC numbers or payment screenshots.',
          ],
        },
        {
          kind: 'pending',
          decision: 'L4',
          text: 'Which organizer roles may see CNIC numbers and payment screenshots, and whether each society sees only its own competitions.',
        },
      ],
    },
    {
      id: 'sharing',
      title: 'Who can see it',
      scope: 'planned',
      blocks: [
        {
          kind: 'list',
          items: [
            'Organizers signed in to the organizer area, to manage registrations and verify payments.',
            'The service providers listed above, which store and process it for us.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'We do not share your information with anyone else for their own purposes.',
        },
        {
          kind: 'pending',
          decision: 'L5',
          text: 'Whether judges or co-organizer societies receive participant details for their competitions, and which details.',
        },
      ],
    },
    {
      id: 'security',
      title: 'Security',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The website is served over HTTPS. When real registration opens:',
        },
        {
          kind: 'list',
          items: [
            'the organizer area will require sign-in with an organizer account;',
            'registration records will be readable only by the server and signed-in organizers;',
            'server credentials, including the Firebase and Google Drive credentials, will be kept in private Vercel settings and never included in the website’s code;',
            'payment screenshots will stay private, as described above.',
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
      scope: 'planned',
      blocks: [
        {
          kind: 'pending',
          decision: 'L3',
          text: 'How long registration records, CNIC numbers, payment sender details, payment screenshots and pitch files are kept after the event, and when they are deleted.',
        },
        {
          kind: 'paragraph',
          text: 'You can ask us what information we hold about you, or ask us to correct or delete it, using the contact details below.',
        },
        {
          kind: 'pending',
          decision: 'L6',
          text: 'How requests are checked and how quickly they are answered, and which records must be kept, for example to verify payments.',
        },
        {
          kind: 'paragraph',
          text: 'Nothing typed into the preview is stored, so there is nothing to delete from it.',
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
        { kind: 'contact', decision: 'L2', pendingText: CONTACT_PENDING },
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
    'The terms for registering for BULCATHON 2026 competitions and DJ Night tickets: registration, payment verification, discount codes, conduct and refunds.',
  status: 'draft',
  preparedOn: '2026-12-12',
  effectiveDate: null,
  sections: [
    {
      id: 'about',
      title: 'About these terms',
      blocks: [
        {
          kind: 'paragraph',
          text: 'These terms apply when you register for a BULCATHON 2026 competition or buy a DJ Night ticket through this website. Together with the [general rules](/rules) and each competition’s own rules, they set out what you can expect from the organizers and what the organizers expect from you. By submitting a registration, you agree to them.',
        },
        {
          kind: 'pending',
          decision: 'L16',
          text: 'Any further terms the organizers want, such as photography at the event, ownership of competition work or liability. None have been added.',
        },
      ],
    },
    {
      id: 'preview',
      title: 'The preview today',
      scope: 'now',
      blocks: [
        {
          kind: 'paragraph',
          text: 'While the preview notice is shown, registration is a demonstration: nothing is submitted, no payment is taken and no place in any competition is reserved. These terms apply once the organizers announce that real registration is open.',
        },
      ],
    },
    {
      id: 'registration',
      title: 'Registration',
      scope: 'planned',
      blocks: [
        {
          kind: 'list',
          items: [
            'Register through this website. You can enter a competition, or buy a DJ Night ticket on its own.',
            'Choose the fee tier that applies to you: BULC students, or other universities.',
            'Competitions run in parallel, so you can enter only one of the competitions running at the same time.',
            'If you register a team, you register the whole team and give your teammates’ details with their agreement.',
            'The total shown before you submit is the amount to pay. If fees or a discount change before you submit, you see the new total before anything is sent.',
          ],
        },
        { kind: 'pending', decision: 'L13', text: 'The registration deadline.' },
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
      scope: 'planned',
      blocks: [
        {
          kind: 'list',
          items: [
            'Fees are listed on [Fees & Prizes](/fees-prizes). Fees for participants from other universities include the DJ Night ticket.',
            'Pay to the account the organizers publish when registration opens. Then give the details of the account you paid from and upload a screenshot of the payment.',
            'Your registration starts as Pending verification. An organizer checks the payment against the account statement and marks the registration Confirmed, or Rejected if the payment cannot be found or does not match.',
          ],
        },
        {
          kind: 'pending',
          decision: 'L12',
          text: 'The payment account; the payment deadline; what happens to late, partial or mismatched payments; and whether a rejected registration can be corrected and submitted again.',
        },
      ],
    },
    {
      id: 'confirmation',
      title: 'Confirmation',
      scope: 'planned',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A registration is confirmed only when its status is Confirmed. Pending verification is not a confirmation.',
        },
        {
          kind: 'pending',
          decision: 'L8',
          text: 'How participants are told that their registration is confirmed or rejected, for example by email or WhatsApp.',
        },
      ],
    },
    {
      id: 'discount-codes',
      title: 'Discount codes',
      scope: 'planned',
      blocks: [
        {
          kind: 'list',
          items: [
            'You can use one discount code per registration.',
            'Each code applies only to the registrations it was issued for, such as one fee tier, one competition or the DJ Night ticket.',
            'The discount is shown as its own line in your fee summary before you submit.',
            'Codes are checked again when you submit. If a code has expired, been switched off or been used up, it is removed and you see the new total before submitting.',
            'The discount you were given is recorded with your registration. Later changes to the code do not change it.',
            'A registration that would leave nothing to pay cannot be submitted at the moment.',
          ],
        },
        {
          kind: 'pending',
          decision: 'L14',
          text: 'Whether 100% discount codes are allowed, whether DJ Night add-ons can be discounted, and whether a rejected registration frees its code for someone else.',
        },
      ],
    },
    {
      id: 'dj-night',
      title: 'DJ Night tickets',
      scope: 'planned',
      blocks: [
        {
          kind: 'list',
          items: [
            'Participants from other universities get a DJ Night ticket with any paid registration, and every MUN delegate gets one.',
            'BULC students in other competitions can add a DJ Night ticket for {{dj.bulcAddOn}}.',
            'A DJ Night ticket on its own costs {{dj.standalone.bulc}} for BULC students and {{dj.standalone.outsider}} for participants from other universities.',
          ],
        },
        {
          kind: 'pending',
          decision: 'L15',
          text: 'The DJ Night start time, how tickets are checked at entry, whether tickets can be transferred, and whether a team’s included ticket covers every member.',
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
            'Respect fellow participants, organizers, judges and university staff, and follow Bahria University rules on campus.',
            'Abusive language, harassment and cheating will not be tolerated.',
          ],
        },
      ],
    },
    {
      id: 'refunds',
      title: 'Cancellations and refunds',
      scope: 'planned',
      blocks: [
        { kind: 'paragraph', text: '{{payment.refundPolicy}}' },
        {
          kind: 'pending',
          decision: 'L11',
          text: 'Whether participants can cancel a registration, when refunds are given, if at all, and what happens if the event or a competition is changed, postponed or cancelled.',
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
          kind: 'contact',
          decision: 'L2',
          pendingText: 'A contact email for questions about these terms.',
        },
        {
          kind: 'paragraph',
          text: 'See also the [Privacy Policy](/privacy) and the [FAQ](/faq).',
        },
      ],
    },
  ],
};

export const LEGAL_DOCUMENTS = [PRIVACY_POLICY, TERMS_AND_CONDITIONS] as const;
