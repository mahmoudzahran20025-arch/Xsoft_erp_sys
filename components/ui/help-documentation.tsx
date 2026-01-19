'use client'

import { useState } from 'react'
import { Search, Book, ExternalLink } from 'lucide-react'
import { Input } from './input'
import { ScrollArea } from './scroll-area'
import { cn } from '@/lib/utils'

/**
 * Help documentation component
 * Requirements: 30.7, 30.9
 */

export interface HelpArticle {
  id: string
  title: string
  content: string
  category: string
  keywords: string[]
}

interface HelpDocumentationProps {
  articles: HelpArticle[]
  className?: string
}

export function HelpDocumentation({ articles, className }: HelpDocumentationProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedArticle, setSelectedArticle] = useState<HelpArticle | null>(null)

  const filteredArticles = articles.filter(
    (article) =>
      article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      article.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      article.keywords.some((keyword) =>
        keyword.toLowerCase().includes(searchTerm.toLowerCase())
      )
  )

  const categories = Array.from(new Set(articles.map((a) => a.category)))

  return (
    <div className={cn('flex h-full', className)}>
      {/* Sidebar */}
      <div className="w-64 border-r bg-muted/10">
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              placeholder="Search help..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
              aria-label="Search help documentation"
            />
          </div>
        </div>

        <ScrollArea className="h-[calc(100%-5rem)]">
          <div className="p-4 space-y-4">
            {categories.map((category) => {
              const categoryArticles = filteredArticles.filter(
                (a) => a.category === category
              )
              if (categoryArticles.length === 0) return null

              return (
                <div key={category}>
                  <h3 className="text-sm font-semibold mb-2">{category}</h3>
                  <ul className="space-y-1">
                    {categoryArticles.map((article) => (
                      <li key={article.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedArticle(article)}
                          className={cn(
                            'w-full text-left text-sm px-2 py-1 rounded',
                            'hover:bg-accent transition-colors',
                            'focus-visible:outline-none focus-visible:ring-2',
                            'focus-visible:ring-ring',
                            selectedArticle?.id === article.id && 'bg-accent'
                          )}
                        >
                          {article.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </ScrollArea>
      </div>

      {/* Content */}
      <div className="flex-1">
        {selectedArticle ? (
          <ScrollArea className="h-full">
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-2xl font-bold mb-1">{selectedArticle.title}</h1>
                  <p className="text-sm text-muted-foreground">{selectedArticle.category}</p>
                </div>
                <Book className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
              </div>
              <div className="prose prose-sm max-w-none">
                {selectedArticle.content}
              </div>
            </div>
          </ScrollArea>
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <div className="text-center">
              <Book className="h-12 w-12 mx-auto mb-4 opacity-50" aria-hidden="true" />
              <p>Select an article to view</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Help link component for footer
 * Requirements: 30.7
 */
interface HelpLinkProps {
  href: string
  children: React.ReactNode
  external?: boolean
}

export function HelpLink({ href, children, external = false }: HelpLinkProps) {
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className={cn(
        'inline-flex items-center gap-1 text-sm text-muted-foreground',
        'hover:text-foreground transition-colors',
        'focus-visible:outline-none focus-visible:ring-2',
        'focus-visible:ring-ring focus-visible:ring-offset-2',
        'rounded px-1'
      )}
    >
      {children}
      {external && <ExternalLink className="h-3 w-3" aria-hidden="true" />}
    </a>
  )
}
