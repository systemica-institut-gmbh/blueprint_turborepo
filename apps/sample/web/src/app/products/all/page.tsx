import { H1, Paragraph } from '@repo/ui';

export default function ProductsPage() {
  return (
    <div className="py-20">
      <div className="wrap">
        <H1 className="mb-6">All Products</H1>
        <Paragraph className="text-text-secondary mb-8">
          This is a placeholder page to demonstrate navigation from the header menu.
        </Paragraph>
        <div className="grid md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="p-6 border border-border rounded-lg">
              <div className="h-40 bg-background-secondary rounded mb-4"></div>
              <h3 className="font-semibold mb-2">Product {i}</h3>
              <Paragraph size="sm" className="text-text-secondary">
                Sample product description
              </Paragraph>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
