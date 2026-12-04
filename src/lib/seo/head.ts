import { useEffect } from 'react';
import { SITE_URL } from '../../data/categories';

export interface SeoMetaOptions {
  title: string;
  description: string;
  canonicalPath: string;
  noindex?: boolean;
  ogType?: 'website' | 'article';
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href: string): void {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function useSeoMeta(options: SeoMetaOptions): void {
  const { title, description, canonicalPath, noindex = false, ogType = 'website', jsonLd } = options;

  useEffect(() => {
    const cleanPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
    const canonicalUrl = cleanPath === '/' ? `${SITE_URL}/` : `${SITE_URL}${cleanPath}`;

    document.title = title;
    setMetaTag('name', 'description', description);
    setMetaTag('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    setCanonical(canonicalUrl);

    const gscToken = (import.meta.env.VITE_GOOGLE_SITE_VERIFICATION as string | undefined) || '';
    const bingToken = (import.meta.env.VITE_BING_SITE_VERIFICATION as string | undefined) || '';
    if (gscToken) setMetaTag('name', 'google-site-verification', gscToken);
    if (bingToken) setMetaTag('name', 'msvalidate.01', bingToken);

    // OpenGraph & Twitter
    setMetaTag('property', 'og:type', ogType);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);

    // Route-specific JSON-LD structured data
    const existing = document.getElementById('gtp-route-schema');
    if (existing) existing.remove();

    if (jsonLd) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = 'gtp-route-schema';
      script.textContent = JSON.stringify(
        Array.isArray(jsonLd)
          ? { '@context': 'https://schema.org', '@graph': jsonLd }
          : { '@context': 'https://schema.org', ...jsonLd }
      );
      document.head.appendChild(script);
    }

    return () => {
      const routeScript = document.getElementById('gtp-route-schema');
      if (routeScript) routeScript.remove();
    };
  }, [title, description, canonicalPath, noindex, ogType, jsonLd]);
}
