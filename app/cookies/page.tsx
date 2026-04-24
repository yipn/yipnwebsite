import ContentPage from '@/components/ContentPage';

export default function CookiesPage() {
  return (
    <ContentPage
      eyebrow="Cookies"
      title="Cookie Policy"
      intro="Our website at yogaintheparknairobi.com uses cookies to ensure it works smoothly and to give you the best possible experience. This page explains what cookies are, which ones we use, and how you can manage them."
      sections={[
        {
          title: 'What Are Cookies?',
          body: 'Cookies are small text files stored on your device when you visit a website. They help websites remember your preferences, keep you logged in, and understand how visitors use the site. Cookies do not give us access to your device and contain no personally sensitive information on their own.',
        },
        {
          title: 'Essential Cookies',
          body: 'These cookies are necessary for our website to function correctly. They enable core features such as session management, page navigation, and secure checkout when purchasing yoga products or class packages. Without these cookies, key parts of the site would not work as intended. These cannot be disabled.',
        },
        {
          title: 'Performance & Analytics Cookies',
          body: 'We use limited analytics tools to understand how visitors interact with yogaintheparknairobi.com — such as which pages are most visited, how long sessions last, and where visitors come from. This data is aggregated and anonymised, helping us improve our content, booking flow, and product pages without identifying you personally.',
        },
        {
          title: 'Functional Cookies',
          body: 'Functional cookies remember choices you make on our site, such as your preferred language or region, so you do not have to re-enter them on each visit. They may also be used to personalise your experience, for example by surfacing upcoming Nairobi park sessions or products relevant to your browsing history on our site.',
        },
        {
          title: 'Social Media & Embedded Content',
          body: 'Our website may include embedded content from our Instagram page (@yogaintheparknairobi), such as photo feeds or post previews. When you view this content, Instagram may set its own cookies on your device. We do not control these third-party cookies and recommend reviewing Instagram\'s privacy and cookie policies directly if you have concerns.',
        },
        {
          title: 'Marketing Cookies',
          body: 'We may occasionally use cookies to understand how our promotional content is performing, including links shared via email campaigns or Instagram. This helps us ensure the right people hear about our sessions, workshops, and new products. We do not use your data for targeted advertising through third-party ad networks.',
        },
        {
          title: 'Managing Your Cookie Preferences',
          body: 'You can control or disable cookies at any time through your browser settings. Most browsers allow you to block all cookies, accept only certain types, or delete existing cookies. Please note that disabling essential cookies may affect the functionality of our website, including the ability to book sessions or complete purchases. For guidance on managing cookies, refer to your browser\'s help documentation.',
        },
        {
          title: 'Policy Updates',
          body: 'As our website and tools evolve, this Cookie Policy may be updated to reflect current practices. We encourage you to review this page periodically. The latest version is always available at yogaintheparknairobi.com.',
        },
      ]}
      ctaLabel="Back to Home"
      ctaHref="/"
    />
  );
}