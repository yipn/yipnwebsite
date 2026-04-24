import ContentPage from '@/components/ContentPage';

export default function TermsPage() {
  return (
    <ContentPage
      eyebrow="Terms"
      title="Terms of Use"
      intro="Welcome to Yoga in the Park Nairobi. By using our website at yogaintheparknairobi.com, attending our sessions, or purchasing products, you agree to the following terms. Please read them carefully — they exist to keep our community safe, respectful, and enjoyable for everyone."
      sections={[
        {
          title: 'Using Our Website',
          body: 'All content on yogaintheparknairobi.com — including text, images, session schedules, and product listings — is the property of Yoga in the Park Nairobi and may not be reproduced, redistributed, or used commercially without prior written permission. You agree to use this website lawfully and respectfully, and not to attempt to interfere with its security or functionality.',
        },
        {
          title: 'Session Bookings & Attendance',
          body: 'Park sessions may have limited capacity. Bookings are confirmed only upon receipt of any applicable payment or registration confirmation. Please arrive a few minutes early to set up and settle in before class begins. If you are unable to attend, kindly cancel your booking in advance so your spot can be offered to someone else. We reserve the right to refuse entry or remove anyone behaving in a manner that disrupts the session or disrespects other participants.',
        },
        {
          title: 'Health, Safety & Personal Responsibility',
          body: 'Yoga in the Park Nairobi sessions are suitable for a wide range of fitness levels, but all participants practice at their own risk. You are responsible for knowing your physical limits and practicing within them. If you have an existing medical condition, injury, or are pregnant, please consult a healthcare professional before attending and inform your instructor before the session. We are not liable for any injury, illness, or loss that occurs during or as a result of participation in our sessions.',
        },
        {
          title: 'Photography, Video & Social Media',
          body: 'Photography and videography take place at our sessions periodically for use on our website and Instagram page (@yogaintheparknairobi). By attending, you acknowledge this may occur in a public park environment. If you do not wish to be photographed or featured in any online content, please inform an instructor before the session. Any personal photography or recording during sessions must be respectful of other participants — do not publish images of other attendees without their consent.',
        },
        {
          title: 'Products & Purchases',
          body: 'Products listed on our website, including yoga mats, accessories, apparel, and class packages, are subject to availability. Prices are listed in Kenyan Shillings (Ksh) unless otherwise stated. We strive to ensure all product descriptions and images are accurate, but minor variations may occur. Orders are confirmed upon successful payment. For queries regarding an order, delivery, or a return, please contact us directly via our website or Instagram.',
        },
        {
          title: 'Refunds & Cancellations',
          body: 'Session bookings cancelled with sufficient notice (as communicated at the time of booking) may be eligible for a credit or rescheduling. Product returns are accepted within 7 days of receipt for items that are unused and in their original condition. We do not offer refunds on digital products or downloadable content. Please contact us to initiate any return or cancellation request.',
        },
        {
          title: 'Intellectual Property',
          body: 'All branding, logos, session content, photography, and written materials associated with Yoga in the Park Nairobi are protected by intellectual property rights. You may share our content on social media for personal, non-commercial purposes provided you credit @yogaintheparknairobi. Any other use requires our express written consent.',
        },
        {
          title: 'External Links',
          body: 'Our website may contain links to third-party websites or platforms such as Instagram. These are provided for your convenience only. We are not responsible for the content, privacy practices, or accuracy of any external websites and recommend reviewing their terms and policies independently.',
        },
        {
          title: 'Updates to These Terms',
          body: 'We may update these Terms of Use as our services grow and evolve. The most current version will always be published on yogaintheparknairobi.com. Continued use of our website or attendance at our sessions following any update constitutes your acceptance of the revised terms.',
        },
      ]}
      ctaLabel="View Sessions"
      ctaHref="/events"
    />
  );
}