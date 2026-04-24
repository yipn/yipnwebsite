import ContentPage from '@/components/ContentPage';

export default function PrivacyPage() {
  return (
    <ContentPage
      eyebrow="Privacy"
      title="Privacy Policy"
      intro="At Yoga in the Park Nairobi, we are committed to protecting your personal information and being transparent about how we use it. This policy applies to all interactions with our website at yogaintheparknairobi.com and our Instagram community @yogaintheparknairobi."
      sections={[
        {
          title: 'Information We Collect',
          body: 'We collect personal details you voluntarily provide, including your name, email address, and phone number when you register for a session, enquire about our classes, or purchase products through our website. We may also collect general usage data such as pages visited and session duration to help us improve your experience.',
        },
        {
          title: 'How We Use Your Information',
          body: 'Your information is used to confirm bookings, send session reminders, process product orders, and keep you updated on upcoming events at our park sessions and special programmes. We may occasionally send newsletters or wellness content — you can opt out of these at any time by contacting us or using the unsubscribe link in any email.',
        },
        {
          title: 'Photography & Social Media',
          body: 'Sessions at the park are photographed and filmed periodically for use on our website and Instagram page (@yogaintheparknairobi). By attending a session, you acknowledge that images may be captured in a public park setting. If you do not wish to appear in any published content, please notify an instructor before the session begins and we will do our best to accommodate your preference. We will never use identifiable images of minors without explicit parental consent.',
        },
        {
          title: 'Products & Transactions',
          body: 'When you purchase yoga products, merchandise, or class packages through our website, we collect the information necessary to process and fulfil your order. Payment details are handled through secure third-party payment processors and are never stored on our servers. Order history and delivery information may be retained for accounting and customer service purposes.',
        },
        {
          title: 'Data Sharing & Third Parties',
          body: 'We do not sell, rent, or trade your personal information to third parties. We may share limited data with trusted service providers (such as email platforms or payment processors) strictly to operate our services. All such partners are required to handle your data securely and in accordance with applicable privacy laws.',
        },
        {
          title: 'Data Protection & Storage',
          body: 'We apply reasonable technical and organisational safeguards to protect your personal information from unauthorised access, loss, or misuse. Access to your data is restricted to authorised team members who require it to perform their roles.',
        },
        {
          title: 'Your Rights & Choices',
          body: 'You have the right to request access to, correction of, or deletion of your personal data at any time. To exercise these rights or raise a concern, please contact us directly via our website at yogaintheparknairobi.com or send a direct message on Instagram @yogaintheparknairobi.',
        },
        {
          title: 'Policy Updates',
          body: 'This Privacy Policy may be updated from time to time to reflect changes in our services or legal obligations. The most current version will always be available on our website. Continued use of our services after any update constitutes your acceptance of the revised policy.',
        },
      ]}
      ctaLabel="Contact Us"
      ctaHref="/contact"
    />
  );
}