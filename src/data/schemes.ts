import type { WelfareScheme } from '../types';

/**
 * Welfare scheme guidance. Kept separate from UI so it can be updated without
 * code changes to components. Amounts and rules change: every entry carries the
 * date it was last reviewed, and the team must re-check each entry against the
 * official portal before release. PARVAH gives guidance only; it does not
 * approve or process any benefit.
 */
export const SCHEMES: WelfareScheme[] = [
  {
    id: 'ignoaps',
    category: 'pension',
    name: {
      en: 'Old Age Pension (IGNOAPS)',
      hi: 'वृद्धावस्था पेंशन (IGNOAPS)',
      ne: 'वृद्धावस्था पेन्सन (IGNOAPS)',
    },
    description: {
      en: 'A monthly pension for older people from households below the poverty line, under the National Social Assistance Programme.',
      hi: 'गरीबी रेखा से नीचे के परिवारों के बुज़ुर्गों के लिए हर महीने मिलने वाली पेंशन।',
      ne: 'गरिबीको रेखामुनिका परिवारका ज्येष्ठ नागरिकलाई हरेक महिना दिइने पेन्सन।',
    },
    eligibility: 'Aged 60 or older and belonging to a household listed as below the poverty line (BPL).',
    ageCriteria: '60 years and above',
    benefits: 'A monthly pension paid to your bank or post office account. The central government share is ₹200 per month (age 60–79) and ₹500 per month (age 80+). The state may add its own amount — ask your Block office for the current total.',
    documents: ['Age proof (Aadhaar card or birth certificate)', 'BPL card or ration card', 'Bank or post office account details', 'Passport-size photograph', 'Proof of residence'],
    howToApply: ['Visit your Gram Panchayat or Block Development Office.', 'Ask for the old age pension application form and fill it in.', 'Attach copies of the documents listed.', 'Officials verify your details. The pension is then paid into your account.'],
    department: 'Ministry of Rural Development — National Social Assistance Programme (through the State Rural Development Department)',
    portal: 'https://nsap.nic.in',
    lastReviewed: '2026-12-08',
  },
  {
    id: 'pmjay70',
    category: 'health',
    name: {
      en: 'Ayushman Bharat health cover for 70+ (Ayushman Vay Vandana card)',
      hi: '70+ के लिए आयुष्मान भारत स्वास्थ्य कवर (आयुष्मान वय वंदना कार्ड)',
      ne: '७० वर्षमाथिका लागि आयुष्मान भारत स्वास्थ्य सुरक्षा (आयुष्मान वय वन्दना कार्ड)',
    },
    description: {
      en: 'Free hospital treatment cover for every person aged 70 or older, whatever their income.',
      hi: '70 वर्ष या उससे अधिक उम्र के हर व्यक्ति के लिए मुफ़्त अस्पताल इलाज कवर, आय चाहे जो हो।',
      ne: '७० वर्ष वा सोभन्दा माथिका सबैका लागि, आम्दानी जेसुकै भए पनि, निःशुल्क अस्पताल उपचार सुरक्षा।',
    },
    eligibility: 'Every Indian citizen aged 70 or older. Income does not matter.',
    ageCriteria: '70 years and above',
    benefits: 'Hospital treatment cover of up to ₹5 lakh per year at empanelled government and private hospitals. Seniors whose families are already covered get their own extra cover.',
    documents: ['Aadhaar card', 'Mobile number (helpful, not required)'],
    howToApply: ['Visit a nearby empanelled hospital, Common Service Centre or Primary Health Centre.', 'Or use the official Ayushman app or beneficiary portal.', 'Complete Aadhaar verification to receive your card.'],
    department: 'National Health Authority, Ministry of Health and Family Welfare',
    portal: 'https://beneficiary.nha.gov.in',
    phone: '14555',
    lastReviewed: '2026-12-08',
  },
  {
    id: 'rvy',
    category: 'devices',
    name: {
      en: 'Free assistive devices (Rashtriya Vayoshri Yojana)',
      hi: 'मुफ़्त सहायक उपकरण (राष्ट्रीय वयोश्री योजना)',
      ne: 'निःशुल्क सहायक उपकरण (राष्ट्रिय वयोश्री योजना)',
    },
    description: {
      en: 'Walking sticks, hearing aids, spectacles, wheelchairs and other aids for older people with low income.',
      hi: 'कम आय वाले बुज़ुर्गों के लिए छड़ी, सुनने की मशीन, चश्मा, व्हीलचेयर जैसे उपकरण।',
      ne: 'कम आम्दानी भएका ज्येष्ठ नागरिकका लागि लट्ठी, सुन्ने यन्त्र, चस्मा, ह्विलचेयर जस्ता उपकरण।',
    },
    eligibility: 'Aged 60 or older, from a BPL household or with a monthly income within the limit set by the Ministry. Ask at the camp for the current limit.',
    ageCriteria: '60 years and above',
    benefits: 'Aids and devices given free of cost at assessment and distribution camps, based on need.',
    documents: ['Age proof', 'BPL card or income certificate', 'Aadhaar card', 'Passport-size photograph'],
    howToApply: ['Watch for assessment camps announced by your district administration.', 'Attend the camp with your documents.', 'A team assesses which aid you need. Devices are given at a later distribution camp.'],
    department: 'Ministry of Social Justice and Empowerment, implemented with ALIMCO',
    portal: 'https://socialjustice.gov.in',
    lastReviewed: '2026-12-08',
  },
  {
    id: 'elderline',
    category: 'helpline',
    name: {
      en: 'Elderline — National Helpline for Senior Citizens',
      hi: 'एल्डरलाइन — वरिष्ठ नागरिकों के लिए राष्ट्रीय हेल्पलाइन',
      ne: 'एल्डरलाइन — ज्येष्ठ नागरिकका लागि राष्ट्रिय हेल्पलाइन',
    },
    description: {
      en: 'A free phone line for advice on pensions, health, legal matters, and emotional support. Help in cases of abuse.',
      hi: 'पेंशन, स्वास्थ्य, कानूनी सलाह और भावनात्मक सहारे के लिए मुफ़्त फ़ोन लाइन।',
      ne: 'पेन्सन, स्वास्थ्य, कानुनी सल्लाह र भावनात्मक सहयोगका लागि निःशुल्क फोन लाइन।',
    },
    eligibility: 'Any senior citizen, or anyone calling on behalf of one.',
    ageCriteria: '60 years and above',
    benefits: 'Information and guidance, emotional support, and field help in cases of abuse or abandonment. This is not an emergency ambulance service.',
    documents: ['None needed to call'],
    howToApply: ['Dial 14567 from any phone.', 'Explain what help you need. The team will guide you.'],
    department: 'Ministry of Social Justice and Empowerment',
    portal: 'https://socialjustice.gov.in',
    phone: '14567',
    lastReviewed: '2026-12-08',
  },
  {
    id: 'nphce',
    category: 'health',
    name: {
      en: 'Elderly health clinics (NPHCE)',
      hi: 'बुज़ुर्ग स्वास्थ्य क्लिनिक (NPHCE)',
      ne: 'ज्येष्ठ नागरिक स्वास्थ्य क्लिनिक (NPHCE)',
    },
    description: {
      en: 'Special health services for older people at government hospitals and health centres, such as geriatric clinics and physiotherapy.',
      hi: 'सरकारी अस्पतालों और स्वास्थ्य केंद्रों में बुज़ुर्गों के लिए विशेष स्वास्थ्य सेवाएँ।',
      ne: 'सरकारी अस्पताल र स्वास्थ्य केन्द्रमा ज्येष्ठ नागरिकका लागि विशेष स्वास्थ्य सेवा।',
    },
    eligibility: 'Senior citizens using government health facilities.',
    ageCriteria: '60 years and above',
    benefits: 'Geriatric outpatient clinics, physiotherapy and care for long-term illness at district hospitals, with outreach through health centres. Services available vary by facility.',
    documents: ['Any photo identity card', 'Previous prescriptions or reports, if any'],
    howToApply: ['Visit your district hospital or Community Health Centre.', 'Ask at registration for the elderly (geriatric) clinic.'],
    department: 'Ministry of Health and Family Welfare',
    portal: 'https://mohfw.gov.in',
    lastReviewed: '2026-12-08',
  },
  {
    id: 'mwpsc',
    category: 'care',
    name: {
      en: 'Right to maintenance (Senior Citizens Act, 2007)',
      hi: 'भरण-पोषण का अधिकार (वरिष्ठ नागरिक अधिनियम, 2007)',
      ne: 'भरणपोषणको अधिकार (ज्येष्ठ नागरिक ऐन, २००७)',
    },
    description: {
      en: 'If you cannot support yourself, the law lets you ask your children or relatives for monthly maintenance through a tribunal.',
      hi: 'यदि आप अपना खर्च नहीं चला सकते, तो कानून के तहत आप बच्चों या रिश्तेदारों से मासिक भरण-पोषण माँग सकते हैं।',
      ne: 'आफ्नो खर्च आफैँ धान्न नसके, कानुनअनुसार छोराछोरी वा आफन्तसँग मासिक भरणपोषण माग्न सकिन्छ।',
    },
    eligibility: 'Senior citizens and parents who are unable to maintain themselves.',
    ageCriteria: '60 years and above (parents of any age)',
    benefits: 'A Maintenance Tribunal can order children or relatives to pay a monthly maintenance allowance. Elderline (14567) can explain the process.',
    documents: ['Identity and age proof', 'Details of children or relatives', 'Any proof of income and expenses'],
    howToApply: ['Apply in writing to the Maintenance Tribunal, usually at the Sub-Divisional Magistrate office.', 'You may apply yourself, or someone you authorise can apply for you.'],
    department: 'Ministry of Social Justice and Empowerment',
    portal: 'https://socialjustice.gov.in',
    lastReviewed: '2026-12-08',
  },
];
