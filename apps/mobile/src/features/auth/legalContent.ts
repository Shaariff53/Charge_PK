import { CONTACT } from '@/config/contact';

export type LegalBlock = { type: 'paragraph'; text: string } | { type: 'bullets'; items: string[] };

export interface LegalSection {
  heading: string;
  blocks: LegalBlock[];
}

export interface LegalDoc {
  title: string;
  /** Short facts under the title, e.g. the version and effective date. */
  meta: string[];
  /** Shown as a warning badge when the text is not final. */
  draftNotice?: string;
  intro: string;
  sections: LegalSection[];
  contactPrompt: string;
}

const p = (text: string): LegalBlock => ({ type: 'paragraph', text });

export const TERMS: LegalDoc = {
  title: 'Terms of Service',
  meta: ['Effective November 2026', 'Pakistan'],
  draftNotice: 'Draft, pending legal review',
  intro:
    "Welcome to Charge.pk, Pakistan's community EV charging network. By creating an account, using the app or charging at a community charger, you agree to these terms.",
  sections: [
    {
      heading: 'Charging access and parking',
      blocks: [
        p('Hosts agree to give safe, unobstructed access to the charging bay during booked time slots.'),
        p('Drivers must respect private property, must not block other parking bays, and should leave promptly once their charging session ends.'),
      ],
    },
    {
      heading: 'Electrical safety',
      blocks: [
        p(
          'Every charger listed on Charge.pk must meet recognised domestic electrical safety standards, including proper earthing and certified Type 2 or CCS2 hardware.'
        ),
        p('Charge.pk is not liable for electrical surges or battery faults caused by substandard domestic wiring.'),
      ],
    },
    {
      heading: 'Prices and billing',
      blocks: [
        p(
          'Each host sets their own price per kWh in Pakistani rupees. Sessions are billed to the paisa (1 rupee = 100 paisa) from the meter reading.'
        ),
        p('An overstay charge of up to Rs 150 per hour can apply from 15 minutes after your battery reaches 100%.'),
      ],
    },
    {
      heading: 'Payments and payouts',
      blocks: [
        p(
          "Payments go through the State Bank of Pakistan's Raast instant payment system and licensed providers such as Easypaisa and JazzCash."
        ),
        p("Hosts are paid to their verified Pakistani IBAN when a session is completed."),
      ],
    },
    {
      heading: 'Disputes',
      blocks: [
        p(
          'If something goes wrong with a session or a charger, either side can open a review in the app within 24 hours. Charge.pk resolves disputes using the charger and meter logs for that session.'
        ),
      ],
    },
  ],
  contactPrompt: `Questions about these terms? Email ${CONTACT.supportEmail}.`,
};

export const PRIVACY: LegalDoc = {
  title: 'Privacy Policy',
  meta: ['Version 2.4', 'Effective November 2026'],
  intro:
    'Your privacy matters to us. This policy explains what Charge.pk collects, why, and how we keep your phone number, charging history and payment details safe.',
  sections: [
    {
      heading: 'Information we collect',
      blocks: [
        {
          type: 'bullets',
          items: [
            'Your mobile number (+92), used to sign you in with a one-time code.',
            'Profile details: your name, an optional email for receipts, and a photo if you add one.',
            'Vehicle details: make, model, connector type and number plate, for gate access.',
            'For hosts: charger and solar details, and your electricity company (DISCO) for net metering.',
          ],
        },
      ],
    },
    {
      heading: 'Location',
      blocks: [
        p(
          'We use your precise location only to show verified chargers near you, in cities such as Lahore, Karachi and Islamabad and at motorway stops such as Bhera and Sukheke.'
        ),
        p("A host's exact address is shared only with a driver whose booking is confirmed, from 2 hours before it starts."),
      ],
    },
    {
      heading: 'Charging data',
      blocks: [
        p(
          'During a session we record the energy delivered (kWh), voltage, current, battery level and the share of solar versus grid power. We use it to bill you fairly to the paisa and to show your carbon savings.'
        ),
      ],
    },
    {
      heading: 'Payments and banking',
      blocks: [
        p(
          'Bank IBANs and Raast IDs are handled in line with State Bank of Pakistan data-localisation rules. Payment details are tokenised and encrypted in transit (TLS 1.3) and at rest (AES-256).'
        ),
      ],
    },
    {
      heading: 'Your rights',
      blocks: [
        p(
          `You can ask us to delete your account and history at any time by emailing ${CONTACT.supportEmail} or contacting our support desk in Lahore.`
        ),
      ],
    },
  ],
  contactPrompt: `Questions about your data? Email ${CONTACT.supportEmail}.`,
};
