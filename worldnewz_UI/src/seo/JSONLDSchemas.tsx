import { useEffect, useMemo } from 'react';

const SITE_URL = 'https://worldnewzs.in';
const SITE_NAME = 'WorldNewzs';
const LOGO_URL = 'https://worldnewzs.in/logo-publisher.png';

const SAME_AS_URLS = [
  'https://www.facebook.com/profile.php?id=61589266599006',
  'https://x.com/ganeshkumard1',
  'https://www.youtube.com/@ganeshkumar56',
  'https://www.linkedin.com/in/ganesh-kumar-devarasetty-b4743621/recent-activity/all/',
  'https://www.instagram.com/ganeshkumard12/',
];

/**
 * React 19-safe JSON-LD injector.
 * Replaces react-helmet-async <Helmet> to prevent removeChild crashes on route unmount
 * while keeping exactly one <script type="application/ld+json"> node per schema ID.
 */
export function useJsonLdScript(id: string, payload: Record<string, unknown> | null): void {
  const serialized = useMemo(() => (payload ? JSON.stringify(payload) : ''), [payload]);

  useEffect(() => {
    if (typeof document === 'undefined' || !document.head || !serialized) return;

    const existing = document.head.querySelector(`script[data-wn-jsonld="${id}"]`);
    if (existing) {
      existing.textContent = serialized;
      return;
    }

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-wn-jsonld', id);
    script.textContent = serialized;
    document.head.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [id, serialized]);
}

function inferCountryCode(location?: string): string {
  const loc = (location || '').toLowerCase();
  if (/\b(us|usa|united states|new york|san francisco|california|texas|seattle|austin|boston|chicago)\b/.test(loc)) return 'US';
  if (/\b(uk|united kingdom|london|manchester|britain)\b/.test(loc)) return 'GB';
  if (/\b(canada|toronto|vancouver|montreal)\b/.test(loc)) return 'CA';
  if (/\b(australia|sydney|melbourne|brisbane)\b/.test(loc)) return 'AU';
  if (/\b(singapore)\b/.test(loc)) return 'SG';
  if (/\b(germany|berlin|munich)\b/.test(loc)) return 'DE';
  if (/\b(uae|dubai|abu dhabi)\b/.test(loc)) return 'AE';
  return 'IN';
}

/* ── WebSite schema (only injects if index.html does not already provide one) ── */
export const JSONLDWebSite = () => {
  const schema = useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    description: 'Breaking news in sports, business, technology, health, and world events.',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: LOGO_URL,
        width: 512,
        height: 512,
      },
      sameAs: SAME_AS_URLS,
    },
  }), []);

  useEffect(() => {
    if (typeof document === 'undefined' || !document.head) return;
    // Skip dynamic insertion if index.html already ships a static WebSite JSON-LD block
    const existingStatic = Array.from(
      document.head.querySelectorAll('script[type="application/ld+json"]:not([data-wn-jsonld])')
    ).some((el) => (el.textContent || '').includes('"@type":"WebSite"') || (el.textContent || '').includes('"@type": "WebSite"'));

    if (existingStatic) return;

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-wn-jsonld', 'website');
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [schema]);

  return null;
};

/* ── NewsMediaOrganization schema (inject in App root, once) ── */
export const JSONLDOrganization = () => {
  const schema = useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'NewsMediaOrganization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: {
      '@type': 'ImageObject',
      url: LOGO_URL,
      width: 512,
      height: 512,
    },
    description: 'Multi-category news aggregator with original editorial analysis and verified reporting across sports, business, technology, health, and world events.',
    foundingDate: '2024-01-01',
    knowsAbout: ['World News', 'Technology', 'Business', 'Sports', 'Politics', 'Science & Health'],
    publishingPrinciples: `${SITE_URL}/editorial-guidelines`,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      url: `${SITE_URL}/contact`,
      availableLanguage: ['English', 'Hindi'],
    },
    hasPart: [
      {
        '@type': 'WebPage',
        name: 'Editorial Briefings',
        url: `${SITE_URL}/editorial-briefings`,
        description: 'Original editorial analysis synthesized from multiple credible sources',
      },
      {
        '@type': 'WebPage',
        name: 'Editorial Guidelines',
        url: `${SITE_URL}/editorial-guidelines`,
        description: 'Comprehensive editorial standards covering source verification, content originality, and factual accuracy',
      },
    ],
    sameAs: SAME_AS_URLS,
  }), []);

  useJsonLdScript('organization', schema);
  return null;
};

/* ── BreadcrumbList schema ── */
interface Crumb { name: string; url: string; }
export const JSONLDBreadcrumb = ({ crumbs }: { crumbs: Crumb[] }) => {
  const schema = useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  }), [crumbs]);

  useJsonLdScript('breadcrumb', schema);
  return null;
};

/* ── NewsArticle schema ── */
interface Article {
  title: string;
  summary: string;
  url: string;
  sourceUrl?: string;
  imageUrl: string;
  publishedAt: string;
  category: string;
  authorName?: string;
  authorSlug?: string;
  dateModified?: string;
}

export const JSONLDNewsArticle = ({ article }: { article: Article }) => {
  const schema = useMemo(() => {
    const isExternalSource =
      Boolean(article.sourceUrl) &&
      /^https?:\/\//i.test(article.sourceUrl || '') &&
      !(article.sourceUrl || '').includes('worldnewzs.in');

    return {
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: article.title,
      description: article.summary,
      image: [article.imageUrl || 'https://worldnewzs.in/og-image.png'],
      datePublished: article.publishedAt,
      dateModified: article.dateModified || article.publishedAt,
      url: article.url,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': article.url,
      },
      ...(isExternalSource ? { isBasedOn: article.sourceUrl } : {}),
      articleSection: article.category,
      inLanguage: 'en-US',
      isAccessibleForFree: true,
      author: {
        '@type': 'Person',
        name: article.authorName || 'WorldNewzs Editorial Desk',
        url: article.authorSlug ? `${SITE_URL}/author/${article.authorSlug}` : `${SITE_URL}/about`,
      },
      publisher: {
        '@type': 'NewsMediaOrganization',
        name: SITE_NAME,
        url: SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: LOGO_URL,
          width: 512,
          height: 512,
        },
        sameAs: SAME_AS_URLS,
      },
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', 'article p'],
      },
    };
  }, [article]);

  useJsonLdScript('news-article', schema);
  return null;
};

/* ── CollectionPage / Hub Schema (for category & entity hubs) ── */
interface ItemListItem {
  title: string;
  url: string;
}

export const JSONLDCollectionPage = ({
  title,
  description,
  url,
  articles,
}: {
  title: string;
  description: string;
  url: string;
  articles: ItemListItem[];
}) => {
  const schema = useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    description,
    url,
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: LOGO_URL,
        width: 512,
        height: 512,
      },
    },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: articles.length,
      itemListElement: articles.map((art, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: art.url,
        name: art.title,
      })),
    },
  }), [title, description, url, articles]);

  useJsonLdScript('collection-page', schema);
  return null;
};

/* ── FAQPage schema ── */
interface FAQItem {
  question: string;
  answer: string;
}

export const JSONLDFAQPage = ({ faqs }: { faqs: FAQItem[] }) => {
  const schema = useMemo(() => (
    faqs && faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        }
      : null
  ), [faqs]);

  useJsonLdScript('faq-page', schema);
  return null;
};

/* ── CollectionPage + ItemList / Product Catalog Schema ── */
function getRollingPriceValidUntil(): string {
  const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  return future.toISOString().split('T')[0];
}

export interface ProductSchemaItem {
  asin?: string;
  brand?: string;
  title: string;
  description: string;
  imageUrl: string;
  price: number;
  originalPrice: number;
  productUrl: string;
  rating?: number;
  reviewCount?: number;
  category?: string;
}

export interface JSONLDProductListProps {
  products: ProductSchemaItem[];
  collectionName?: string;
  collectionDescription?: string;
  canonicalUrl?: string;
}

export const JSONLDProductList = ({
  products,
  collectionName = 'Amazon India Deals Hub',
  collectionDescription = 'Hand-picked Amazon India flash sales, verified price drops, and daily offers curated by WorldNewzs.',
  canonicalUrl = `${SITE_URL}/amazon-products`,
}: JSONLDProductListProps) => {
  const schema = useMemo(() => {
    if (!products || products.length === 0) return null;
    const validUntil = getRollingPriceValidUntil();
    const cappedProducts = products.slice(0, 30);

    return {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: collectionName,
      description: collectionDescription,
      url: canonicalUrl,
      publisher: {
        '@type': 'NewsMediaOrganization',
        name: SITE_NAME,
        logo: {
          '@type': 'ImageObject',
          url: LOGO_URL,
          width: 512,
          height: 512,
        },
      },
      mainEntity: {
        '@type': 'ItemList',
        name: collectionName,
        description: collectionDescription,
        numberOfItems: cappedProducts.length,
        itemListElement: cappedProducts.map((prod, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'Product',
            name: prod.title,
            description: prod.description || prod.title,
            image: prod.imageUrl,
            sku: prod.asin || undefined,
            brand: prod.brand ? { '@type': 'Brand', name: prod.brand } : undefined,
            category: prod.category || 'Shopping',
            // Only emit aggregateRating when BOTH real rating and real reviewCount exist
            ...(prod.rating && prod.rating > 0 && prod.reviewCount && prod.reviewCount > 0
              ? {
                  aggregateRating: {
                    '@type': 'AggregateRating',
                    ratingValue: Number(prod.rating.toFixed(1)),
                    reviewCount: prod.reviewCount,
                    bestRating: 5,
                    worstRating: 1,
                  },
                }
              : {}),
            offers: {
              '@type': 'Offer',
              priceCurrency: 'INR',
              price: prod.price,
              priceValidUntil: validUntil,
              itemCondition: 'https://schema.org/NewCondition',
              availability: 'https://schema.org/InStock',
              seller: {
                '@type': 'Organization',
                name: 'Amazon India',
              },
              url: prod.productUrl,
            },
          },
        })),
      },
    };
  }, [products, collectionName, collectionDescription, canonicalUrl]);

  useJsonLdScript('product-list', schema);
  return null;
};

/* ── JobPosting schema (Google for Jobs) ── */
export interface JobPostingSchemaItem {
  title: string;
  description: string;
  companyName: string;
  location: string;
  jobType?: string;
  remote?: boolean;
  url: string;
  datePosted?: string;
}

export const JSONLDJobPosting = ({ job }: { job: JobPostingSchemaItem }) => {
  const schema = useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description,
    datePosted: job.datePosted || new Date().toISOString(),
    hiringOrganization: {
      '@type': 'Organization',
      name: job.companyName,
      sameAs: SITE_URL,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: job.location || 'Remote',
        addressCountry: inferCountryCode(job.location),
      },
    },
    applicantLocationRequirements: job.remote
      ? {
          '@type': 'Country',
          name: 'Worldwide',
        }
      : undefined,
    jobLocationType: job.remote ? 'TELECOMMUTE' : undefined,
    employmentType: job.jobType ? job.jobType.toUpperCase().replace(/-/g, '_') : 'FULL_TIME',
    url: job.url,
    directApply: true,
  }), [job]);

  useJsonLdScript('job-posting', schema);
  return null;
};
