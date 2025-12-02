import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import type { JSX } from 'react';

export const runtime = 'edge';
export const revalidate = 60 * 60; // 1 hour

interface OGImageProps {
  title: string;
  description?: string;
  template?: string;
  width?: number;
  height?: number;
  theme?: 'light' | 'dark';
  logo?: string;
  background?: string;
}

const templates = {
  default: ({ title, description, theme = 'light' }: OGImageProps) => (
    <div
      style={{
        height: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme === 'dark' ? '#000' : '#fff',
        backgroundImage: theme === 'dark' 
          ? 'radial-gradient(circle at 25% 25%, #333 0%, #000 50%)'
          : 'radial-gradient(circle at 25% 25%, #f0f0f0 0%, #fff 50%)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 120px',
          textAlign: 'center',
        }}
      >
        <h1
          style={{
            fontSize: '60px',
            fontWeight: 'bold',
            color: theme === 'dark' ? '#fff' : '#000',
            lineHeight: 1.2,
            marginBottom: description ? '20px' : '0',
            maxWidth: '800px',
          }}
        >
          {title}
        </h1>
        {description && (
          <p
            style={{
              fontSize: '24px',
              color: theme === 'dark' ? '#ccc' : '#666',
              lineHeight: 1.4,
              margin: '0',
              maxWidth: '600px',
            }}
          >
            {description}
          </p>
        )}
      </div>
    </div>
  ),

  blog: ({ title, description, theme = 'light' }: OGImageProps) => (
    <div
      style={{
        height: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: theme === 'dark' ? '#1a1a1a' : '#ffffff',
        padding: '80px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          height: '100%',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '24px',
              color: theme === 'dark' ? '#888' : '#666',
              marginBottom: '20px',
              textTransform: 'uppercase',
              letterSpacing: '2px',
            }}
          >
            Blog Post
          </div>
          <h1
            style={{
              fontSize: '54px',
              fontWeight: 'bold',
              color: theme === 'dark' ? '#fff' : '#000',
              lineHeight: 1.1,
              margin: '0 0 30px 0',
            }}
          >
            {title}
          </h1>
          {description && (
            <p
              style={{
                fontSize: '28px',
                color: theme === 'dark' ? '#bbb' : '#555',
                lineHeight: 1.4,
                margin: '0',
              }}
            >
              {description}
            </p>
          )}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            fontSize: '20px',
            color: theme === 'dark' ? '#888' : '#666',
          }}
        >
          yoursite.com
        </div>
      </div>
    </div>
  ),

  product: ({ title, description, theme = 'light' }: OGImageProps) => (
    <div
      style={{
        height: '100%',
        width: '100%',
        display: 'flex',
        backgroundColor: theme === 'dark' ? '#000' : '#fff',
      }}
    >
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
        }}
      >
        <div
          style={{
            fontSize: '20px',
            color: '#0066cc',
            marginBottom: '20px',
            fontWeight: '600',
          }}
        >
          PRODUCT
        </div>
        <h1
          style={{
            fontSize: '48px',
            fontWeight: 'bold',
            color: theme === 'dark' ? '#fff' : '#000',
            lineHeight: 1.2,
            margin: '0 0 24px 0',
          }}
        >
          {title}
        </h1>
        {description && (
          <p
            style={{
              fontSize: '24px',
              color: theme === 'dark' ? '#ccc' : '#666',
              lineHeight: 1.4,
              margin: '0',
            }}
          >
            {description}
          </p>
        )}
      </div>
      <div
        style={{
          width: '400px',
          background: theme === 'dark' 
            ? 'linear-gradient(135deg, #333 0%, #111 100%)'
            : 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: '200px',
            height: '200px',
            backgroundColor: theme === 'dark' ? '#222' : '#fff',
            borderRadius: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '72px',
          }}
        >
          📦
        </div>
      </div>
    </div>
  ),
};

export function createOGRoute(
  customTemplates?: Record<string, (props: OGImageProps) => JSX.Element>
) {
  const allTemplates = { ...templates, ...customTemplates };

  return async function GET(request: NextRequest) {
    try {
      const { searchParams } = new URL(request.url);
      
      const title = (searchParams.get('title') || 'Default Title').slice(0, 100);
      const description = searchParams.get('description')?.slice(0, 160);
      const template = searchParams.get('template') || 'default';
      const width = parseInt(searchParams.get('width') || '1200');
      const height = parseInt(searchParams.get('height') || '630');
      const theme = (searchParams.get('theme') as 'light' | 'dark') || 'light';

      const templateFn = (allTemplates as any)[template] || allTemplates.default;
      
      const element = templateFn({
        title,
        description,
        template,
        width,
        height,
        theme,
      });

      return new ImageResponse(element, {
        width,
        height,
        headers: {
          // Cache for 1 hour at edge, allow 24 hours on CDN, stale-while-revalidate for a week
          'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
        },
      });
    } catch (error) {
      console.error('Error generating OG image:', error);
      
      // Return a simple fallback image
      return new ImageResponse(
        (
          <div
            style={{
              height: '100%',
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#f8f9fa',
              fontSize: '48px',
              color: '#333',
            }}
          >
            Image Error
          </div>
        ),
        {
          width: 1200,
          height: 630,
        }
      );
    }
  };
}

// Default export for easy usage
export default createOGRoute();