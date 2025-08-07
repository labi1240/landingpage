"use client"

import { createContext, useContext, useState, useEffect, useRef, type ReactNode } from "react"
import { supabase } from "./supabase"
import { defaultContent } from "./default-content"
import type { LandingPageContent } from "@/types/content"
import { useActiveContent, useSaveContent, useRealTimeContentSync } from "./content-queries"

interface ContentContextType {
  content: LandingPageContent
  setContent: (content: LandingPageContent) => void
  saveContent: () => Promise<void>
  loading: boolean
  hasChanges: boolean
  lastSaved: Date | null
  autoSave: boolean
  setAutoSave: (enabled: boolean) => void
  isSaving: boolean
}

const ContentContext = createContext<ContentContextType | undefined>(undefined)

export function ContentProvider({ children }: { children: ReactNode }) {
  // Use TanStack Query hooks
  const { data: queryContent, isLoading: loading } = useActiveContent()
  const saveContentMutation = useSaveContent()
  const { invalidateContent } = useRealTimeContentSync()

  // Local state for content editing
  const [content, setContent] = useState<LandingPageContent>(defaultContent)
  const [originalContent, setOriginalContent] = useState<LandingPageContent>(defaultContent)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [autoSave, setAutoSave] = useState(true)
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Sync content from query to local state
  useEffect(() => {
    if (queryContent && JSON.stringify(queryContent) !== JSON.stringify(content)) {
      setContent(queryContent)
      setOriginalContent(queryContent)
    }
  }, [queryContent])

  // Check if content has changes
  const hasChanges = JSON.stringify(content) !== JSON.stringify(originalContent)
  const isSaving = saveContentMutation.isPending

  // Auto-save functionality with debouncing
  useEffect(() => {
    if (!autoSave || !hasChanges || loading) {
      return
    }

    // Clear existing timeout
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current)
    }

    // Set new timeout for auto-save (2 seconds after last change)
    autoSaveTimeoutRef.current = setTimeout(() => {
      saveContent()
    }, 2000)

    // Cleanup timeout on unmount
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }
    }
  }, [content, autoSave, hasChanges, loading])

  useEffect(() => {
    // Set up real-time subscription for content changes
    const subscription = supabase
      .channel("landing_page_content_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "landing_page_content",
          filter: "is_active=eq.true",
        },
        (payload) => {
          if (payload.eventType === "UPDATE" || payload.eventType === "INSERT") {
            if (payload.new.is_active) {
              // Invalidate React Query cache to trigger refetch
              invalidateContent()
            }
          }
        },
      )
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [invalidateContent])

  const saveContent = () => {
    if (isSaving) return // Prevent concurrent saves
    
    saveContentMutation.mutate(content, {
      onSuccess: () => {
        setOriginalContent(content)
        setLastSaved(new Date())
      },
    })
  }

  return (
    <ContentContext.Provider
      value={{
        content,
        setContent,
        saveContent,
        loading,
        hasChanges,
        lastSaved,
        autoSave,
        setAutoSave,
        isSaving,
      }}
    >
      {children}
    </ContentContext.Provider>
  )
}

export function useContent() {
  const context = useContext(ContentContext)
  if (context === undefined) {
    throw new Error("useContent must be used within a ContentProvider")
  }
  return context
}
