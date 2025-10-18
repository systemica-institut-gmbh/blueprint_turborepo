import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

interface SEOMiddlewareOptions {
  gonePaths?: Set<string> | string[];
  redirects?: Record<string, string>;
  trailingSlash?: 'add' | 'remove' | 'ignore';
  enforceHttps?: boolean;
  securityHeaders?: boolean;
}

export function createSEOMiddleware(options: SEOMiddlewareOptions = {}) {
  const {
    gonePaths = new Set(),
    redirects = {},
    trailingSlash = 'ignore',
    enforceHttps = false,
    securityHeaders = true,
  } = options;

  const gonePathsSet = gonePaths instanceof Set ? gonePaths : new Set(gonePaths);

  return function middleware(request: NextRequest) {
    const { pathname, search } = request.nextUrl;
    const url = new URL(request.url);

    // Enforce HTTPS in production
    if (enforceHttps && url.protocol === 'http:' && process.env.NODE_ENV === 'production') {
      url.protocol = 'https:';
      return NextResponse.redirect(url.toString(), 301);
    }

    // Handle 410 Gone paths
    if (gonePathsSet.has(pathname)) {
      const response = new NextResponse('Gone', {
        status: 410,
        headers: {
          'X-Robots-Tag': 'noindex, nofollow',
          'Cache-Control': 'public, max-age=604800', // Cache 410s for a week
        },
      });
      return response;
    }

    // Handle redirects
    if (redirects[pathname]) {
      const destination = redirects[pathname];
      const fullDestination = destination + search;
      
      return NextResponse.redirect(new URL(fullDestination, request.url), 301);
    }

    // Handle trailing slash
    if (trailingSlash !== 'ignore') {
      const hasTrailingSlash = pathname.endsWith('/');
      const isRoot = pathname === '/';
      const hasFileExtension = pathname.includes('.') && !pathname.includes('?');

      if (!isRoot && !hasFileExtension) {
        if (trailingSlash === 'add' && !hasTrailingSlash) {
          url.pathname = pathname + '/';
          return NextResponse.redirect(url, 301);
        } else if (trailingSlash === 'remove' && hasTrailingSlash) {
          url.pathname = pathname.slice(0, -1);
          return NextResponse.redirect(url, 301);
        }
      }
    }

    // Continue with the request
    const response = NextResponse.next();

    // Add security headers
    if (securityHeaders) {
      addSecurityHeaders(response);
    }

    // Add environment-based robot headers
    if (process.env.NODE_ENV !== 'production') {
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    }

    return response;
  };
}

function addSecurityHeaders(response: NextResponse) {
  // Prevent MIME type sniffing
  response.headers.set('X-Content-Type-Options', 'nosniff');
  
  // Enable XSS filtering
  response.headers.set('X-XSS-Protection', '1; mode=block');
  
  // Control framing
  response.headers.set('X-Frame-Options', 'DENY');
  
  // Referrer policy
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Permissions policy
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), interest-cohort=()'
  );
}

// Utility functions for common middleware patterns
export function createGonePathsMiddleware(paths: string[]) {
  return createSEOMiddleware({
    gonePaths: new Set(paths),
  });
}

export function createRedirectMiddleware(redirects: Record<string, string>) {
  return createSEOMiddleware({
    redirects,
  });
}

export function createTrailingSlashMiddleware(strategy: 'add' | 'remove') {
  return createSEOMiddleware({
    trailingSlash: strategy,
  });
}

// Middleware matcher configuration helper
export const seoMiddlewareConfig = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - robots.txt
     * - sitemap.xml
     */
    '/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)',
  ],
};

// Legacy path cleanup helper
export function createLegacyCleanupMiddleware(config: {
  legacyPaths: Record<string, { action: 'redirect' | 'gone'; destination?: string }>;
  logMissing?: boolean;
}) {
  const { legacyPaths, logMissing = false } = config;

  return function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;
    
    if (legacyPaths[pathname]) {
      const { action, destination } = legacyPaths[pathname];
      
      if (action === 'gone') {
        return new NextResponse('Gone', {
          status: 410,
          headers: {
            'X-Robots-Tag': 'noindex, nofollow',
            'Cache-Control': 'public, max-age=604800',
          },
        });
      }
      
      if (action === 'redirect' && destination) {
        return NextResponse.redirect(new URL(destination, request.url), 301);
      }
    }
    
    // Log missing pages in development for analysis
    if (logMissing && process.env.NODE_ENV === 'development') {
      console.log(`🔍 Missing page accessed: ${pathname}`);
    }
    
    return NextResponse.next();
  };
}

// Bot detection and handling
export function createBotHandlingMiddleware() {
  const botUserAgents = [
    'googlebot',
    'bingbot',
    'slurp',
    'duckduckbot',
    'baiduspider',
    'yandexbot',
    'facebookexternalhit',
    'twitterbot',
    'linkedinbot',
    'whatsapp',
    'telegrambot',
  ];

  return function middleware(request: NextRequest) {
    const userAgent = request.headers.get('user-agent')?.toLowerCase() || '';
    const isBot = botUserAgents.some(bot => userAgent.includes(bot));
    
    if (isBot) {
      // Add special headers for bots
      const response = NextResponse.next();
      response.headers.set('X-Bot-Detected', 'true');
      
      // Ensure bots get properly cached content
      response.headers.set(
        'Cache-Control',
        'public, max-age=3600, stale-while-revalidate=86400'
      );
      
      return response;
    }
    
    return NextResponse.next();
  };
}