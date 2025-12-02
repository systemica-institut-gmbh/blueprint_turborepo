import { H1, H2, Paragraph } from "@repo/ui";

export default function AboutPage() {
  return (
    <div className="py-20">
      <div className="wrap">
        <div className="max-w-3xl mx-auto">
          <H1 className="mb-6">About This Demo</H1>
          <Paragraph className="text-text-secondary mb-8 text-lg">
            This demo app showcases the Blueprint header component built as a
            reusable package in a Turborepo monorepo.
          </Paragraph>

          <H2 className="mb-4 mt-12">Architecture</H2>
          <Paragraph className="mb-4">
            The header component is part of the{" "}
            <code className="bg-background-secondary px-2 py-1 rounded">
              @repo/components
            </code>{" "}
            package, which is designed to house all reusable UI components
            across Blueprint applications.
          </Paragraph>

          <H2 className="mb-4 mt-12">Key Features</H2>
          <ul className="space-y-3 mb-8">
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">•</span>
              <span>
                <strong>Responsive Design:</strong> Works seamlessly on desktop,
                tablet, and mobile devices
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">•</span>
              <span>
                <strong>Scroll Effects:</strong> Dynamic header that adapts as
                you scroll
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">•</span>
              <span>
                <strong>Multi-level Menus:</strong> Supports nested navigation
                with columns and custom content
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
                <strong>Type-Safe:</strong> Fully typed with TypeScript
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">•</span>
              <span>
                <strong>Configurable:</strong> Easy to customize via props
              </span>
            </li>
          </ul>

          <H2 className="mb-4 mt-12">Technology Stack</H2>
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div className="border border-border rounded-lg p-6">
              <h3 className="font-semibold mb-2">Framework</h3>
              <Paragraph size="sm" className="text-text-secondary">
                Next.js 15, React 19, TypeScript
              </Paragraph>
            </div>
            <div className="border border-border rounded-lg p-6">
              <h3 className="font-semibold mb-2">Styling</h3>
              <Paragraph size="sm" className="text-text-secondary">
                Tailwind CSS, Design System Tokens
              </Paragraph>
            </div>
            <div className="border border-border rounded-lg p-6">
              <h3 className="font-semibold mb-2">Monorepo</h3>
              <Paragraph size="sm" className="text-text-secondary">
                Turborepo, Bun
              </Paragraph>
            </div>
            <div className="border border-border rounded-lg p-6">
              <h3 className="font-semibold mb-2">Icons</h3>
              <Paragraph size="sm" className="text-text-secondary">
                Lucide React
              </Paragraph>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
