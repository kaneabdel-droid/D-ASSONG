import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: ['GPTBot', 'ClaudeBot', 'CCBot', 'Bytespider', 'Google-Extended', 'PerplexityBot'],
        disallow: ['/'],
      },
      {
        userAgent: '*',
        allow: ['/', '/tarifs', '/checkout-local'],
        disallow: ['/api/', '/admin/', '/dashboard/', '/projets/', '/subventions/', '/budgets/', '/comptabilite/', '/tresorerie/'],
      },
    ],
  }
}

