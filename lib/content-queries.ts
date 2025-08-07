"use client"

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/use-toast'
import type { LandingPageContent } from '@/types/content'
import { storage } from './supabase-storage'
import { defaultContent } from './default-content'

// Query keys
export const contentKeys = {
  all: ['content'] as const,
  active: () => [...contentKeys.all, 'active'] as const,
  history: () => [...contentKeys.all, 'history'] as const,
  templates: () => ['templates'] as const,
}

// Fetch active content
export function useActiveContent() {
  return useQuery({
    queryKey: contentKeys.active(),
    queryFn: async () => {
      try {
        // Try to load from Supabase storage first
        const content = await storage.loadContent()
        if (content && Object.keys(content).length > 0 && content.hero) {
          // Merge with defaults to ensure all required properties exist
          const mergedContent: LandingPageContent = {
            ...defaultContent,
            ...content,
            hero: { ...defaultContent.hero, ...(content.hero || {}) },
            stats: { ...defaultContent.stats, ...(content.stats || {}) },
            projectSummary: { ...defaultContent.projectSummary, ...(content.projectSummary || {}) },
            lifestyle: {
              ...defaultContent.lifestyle,
              ...(content.lifestyle || {}),
              features: content.lifestyle?.features || defaultContent.lifestyle.features || []
            },
            projectDetails: {
              ...defaultContent.projectDetails,
              ...(content.projectDetails || {}),
              features: content.projectDetails?.features || defaultContent.projectDetails.features || []
            },
            investment: {
              ...defaultContent.investment,
              ...(content.investment || {}),
              plans: content.investment?.plans || defaultContent.investment.plans || []
            },
            cta: { ...defaultContent.cta, ...(content.cta || {}) },
            footer: { ...defaultContent.footer, ...(content.footer || {}) }
          }
          return mergedContent
        }

        // Fallback to API route
        const response = await fetch('/api/content', {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
          },
          cache: 'no-store',
        })

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }

        const data = await response.json()
        
        // Handle both direct content and wrapped response
        let rawContent = data.content || data
        
        // If content is empty object or missing required fields, use default
        if (!rawContent || Object.keys(rawContent).length === 0 || !rawContent.hero) {
          rawContent = defaultContent
        }
        
        // Merge with defaults to ensure all required properties exist
        const mergedContent: LandingPageContent = {
          ...defaultContent,
          ...rawContent,
          hero: { ...defaultContent.hero, ...(rawContent.hero || {}) },
          stats: { ...defaultContent.stats, ...(rawContent.stats || {}) },
          projectSummary: { ...defaultContent.projectSummary, ...(rawContent.projectSummary || {}) },
          lifestyle: {
            ...defaultContent.lifestyle,
            ...(rawContent.lifestyle || {}),
            features: rawContent.lifestyle?.features || defaultContent.lifestyle.features || []
          },
          projectDetails: {
            ...defaultContent.projectDetails,
            ...(rawContent.projectDetails || {}),
            features: rawContent.projectDetails?.features || defaultContent.projectDetails.features || []
          },
          investment: {
            ...defaultContent.investment,
            ...(rawContent.investment || {}),
            plans: rawContent.investment?.plans || defaultContent.investment.plans || []
          },
          cta: { ...defaultContent.cta, ...(rawContent.cta || {}) },
          footer: { ...defaultContent.footer, ...(rawContent.footer || {}) }
        }
        
        return mergedContent
      } catch (error) {
        console.error('Error fetching content:', error)
        throw error
      }
    },
    staleTime: 1000 * 30, // 30 seconds - shorter for more responsive updates
    gcTime: 1000 * 60 * 5, // 5 minutes
  })
}

// Save content mutation
export function useSaveContent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (content: LandingPageContent) => {
      try {
        await storage.saveContent(content)
        return content
      } catch (error) {
        console.error('Error saving content:', error)
        throw error
      }
    },
    onSuccess: (content) => {
      // Update the cache with new content
      queryClient.setQueryData(contentKeys.active(), content)
      
      // Invalidate related queries to ensure consistency
      queryClient.invalidateQueries({ queryKey: contentKeys.history() })
      
      toast({
        title: "Content saved",
        description: "Your changes have been saved successfully.",
      })
    },
    onError: (error: any) => {
      toast({
        title: "Error saving content",
        description: error.message || "Failed to save content. Please try again.",
        variant: "destructive",
      })
    },
  })
}

// Content history query
export function useContentHistory() {
  return useQuery({
    queryKey: contentKeys.history(),
    queryFn: async () => {
      const result = await storage.constructor.getContentHistory()
      if (!result.success) {
        throw new Error(result.error || 'Failed to load content history')
      }
      return result.data || []
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  })
}

// Templates queries
export function useTemplates() {
  return useQuery({
    queryKey: contentKeys.templates(),
    queryFn: async () => {
      const result = await storage.constructor.loadTemplates()
      if (!result.success) {
        throw new Error(result.error || 'Failed to load templates')
      }
      return result.data || []
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  })
}

// Save template mutation
export function useSaveTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      name,
      content,
      description,
      isPublic = false,
    }: {
      name: string
      content: LandingPageContent
      description?: string
      isPublic?: boolean
    }) => {
      const result = await storage.constructor.saveTemplate(name, content, description, isPublic)
      if (!result.success) {
        throw new Error(result.error || 'Failed to save template')
      }
      return { name, content, description, isPublic }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contentKeys.templates() })
      toast({
        title: "Template saved",
        description: "Your template has been saved successfully.",
      })
    },
    onError: (error: any) => {
      toast({
        title: "Error saving template",
        description: error.message || "Failed to save template. Please try again.",
        variant: "destructive",
      })
    },
  })
}

// Delete template mutation
export function useDeleteTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (templateId: string) => {
      const result = await storage.constructor.deleteTemplate(templateId)
      if (!result.success) {
        throw new Error(result.error || 'Failed to delete template')
      }
      return templateId
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contentKeys.templates() })
      toast({
        title: "Template deleted",
        description: "Template has been deleted successfully.",
      })
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting template",
        description: error.message || "Failed to delete template. Please try again.",
        variant: "destructive",
      })
    },
  })
}

// Real-time invalidation hook
export function useRealTimeContentSync() {
  const queryClient = useQueryClient()

  return {
    invalidateContent: () => {
      queryClient.invalidateQueries({ queryKey: contentKeys.active() })
    },
    invalidateTemplates: () => {
      queryClient.invalidateQueries({ queryKey: contentKeys.templates() })
    },
    invalidateAll: () => {
      queryClient.invalidateQueries({ queryKey: contentKeys.all })
    },
  }
}