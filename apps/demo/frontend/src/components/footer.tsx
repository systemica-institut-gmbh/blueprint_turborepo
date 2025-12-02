import { H1, H2, Paragraph } from "@repo/ui";
import { Footer } from "@repo/components";
import { footerSections, socialLinks } from "@/config/footer-config";

export default function FooterDemoPage() {
  const handleNewsletterSubmit = async (email: string) => {
    console.log("Newsletter subscription:", email);
  };

  return (
    <div className="py-20">
      <div className="wrap">
        <div className="max-w-3xl mx-auto">
          <H1 className="mb-6">Footer Component</H1>
          <Paragraph className="text-text-secondary mb-8 text-lg">
            A comprehensive footer component built with design system tokens and
            reusable UI components.
          </Paragraph>

          <H2 className="mb-4 mt-12">Features</H2>
          <ul className="space-y-3 mb-8">
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">•</span>
              <span>
                <strong>Responsive Design:</strong> Adapts seamlessly across all
                device sizes
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">•</span>
              <span>
                <strong>Design System Integration:</strong> Uses tokens from
                @repo/design-system
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">•</span>
              <span>
                <strong>Flexible Sections:</strong> Supports multiple link
                sections with automatic grid layout
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">•</span>
              <span>
                <strong>Social Links:</strong> Easy integration of social media
                icons
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">•</span>
              <span>
                <strong>Newsletter Signup:</strong> Optional newsletter
                subscription form
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">•</span>
              <span>
                <strong>Type-Safe:</strong> Fully typed with TypeScript
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">•</span>
              <span>
                <strong>Customizable:</strong> Easy to customize via props
              </span>
            </li>
          </ul>

          <H2 className="mb-4 mt-12">Component Usage</H2>
          <div className="bg-background-secondary rounded-lg p-6 border border-border overflow-x-auto mb-8">
            <pre className="text-sm">
              <code>
                {`import { Footer } from '@repo/components';
import { footerSections, socialLinks } from '@/config/footer-config';

<Footer
  logo="/assets/images/logo.svg"
  logoAlt="Company Logo"
  description="Your company description here."
  copyright={<>© {new Date().getFullYear()} Company</>}
  sections={footerSections}
  socialLinks={socialLinks}
  showNewsletter={true}
  onNewsletterSubmit={handleNewsletterSubmit}
/>`}
              </code>
            </pre>
          </div>

          <H2 className="mb-4 mt-12">Props</H2>
          <div className="space-y-4 mb-8">
            <div className="p-4 bg-background-secondary rounded border border-border">
              <code className="font-semibold">logo?: string</code>
              <Paragraph size="sm" className="mt-2 text-text-secondary">
                Logo image URL (default: "/assets/images/logo.svg")
              </Paragraph>
            </div>
            <div className="p-4 bg-background-secondary rounded border border-border">
              <code className="font-semibold">sections?: FooterSection[]</code>
              <Paragraph size="sm" className="mt-2 text-text-secondary">
                Array of footer link sections with titles and links
              </Paragraph>
            </div>
            <div className="p-4 bg-background-secondary rounded border border-border">
              <code className="font-semibold">socialLinks?: SocialLink[]</code>
              <Paragraph size="sm" className="mt-2 text-text-secondary">
                Array of social media links with icons
              </Paragraph>
            </div>
            <div className="p-4 bg-background-secondary rounded border border-border">
              <code className="font-semibold">showNewsletter?: boolean</code>
              <Paragraph size="sm" className="mt-2 text-text-secondary">
                Show newsletter signup form (default: false)
              </Paragraph>
            </div>
            <div className="p-4 bg-background-secondary rounded border border-border">
              <code className="font-semibold">copyright?: ReactNode</code>
              <Paragraph size="sm" className="mt-2 text-text-secondary">
                Custom copyright text or JSX element
              </Paragraph>
            </div>
          </div>

          <H2 className="mb-4 mt-12">Live Example</H2>
          <Paragraph className="text-text-secondary mb-6">
            Scroll to the bottom of this page to see the footer in action, or
            check out the examples below.
          </Paragraph>
        </div>
      </div>

      {/* Example Footers */}
      <div className="mt-20 space-y-20">
        <div>
          <div className="wrap mb-6">
            <H2>Minimal Footer</H2>
            <Paragraph size="sm" textColor="secondary">
              Without newsletter, fewer sections
            </Paragraph>
          </div>
          <Footer
            logo="/assets/images/logo.svg"
            description="A minimal footer example with just the essentials."
            sections={footerSections.slice(0, 2)}
            showBorder={false}
          />
        </div>

        <div className="bg-background-secondary">
          <div className="wrap mb-6 pt-12">
            <H2>Full Footer with Newsletter</H2>
            <Paragraph size="sm" textColor="secondary">
              Complete footer with all features enabled
            </Paragraph>
          </div>
          <Footer
            logo="/assets/images/logo.svg"
            description="Building modern web applications with reusable components."
            sections={footerSections}
            socialLinks={socialLinks}
            showNewsletter={true}
            onNewsletterSubmit={handleNewsletterSubmit}
            showBorder={false}
          />
        </div>
      </div>
    </div>
  );
}
