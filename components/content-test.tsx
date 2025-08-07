"use client"

import { useActiveContent, useSaveContent } from "@/lib/content-queries"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function ContentTest() {
  const { data: content, isLoading, error, isError } = useActiveContent()
  const saveContentMutation = useSaveContent()

  const testSave = () => {
    if (content) {
      const updatedContent = {
        ...content,
        hero: {
          ...content.hero,
          title: `Updated at ${new Date().toLocaleTimeString()}`,
        },
      }
      saveContentMutation.mutate(updatedContent)
    }
  }

  if (isLoading) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-t-transparent border-blue-500 rounded-full animate-spin"></div>
            <span className="ml-2">Loading content...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (isError) {
    return (
      <Card className="w-full max-w-md border-red-200">
        <CardContent className="p-6">
          <div className="text-red-700">
            <h3 className="font-semibold">Error loading content</h3>
            <p className="text-sm mt-1">{error?.message}</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          TanStack Query Test
          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
            ✓ Working
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm text-gray-600">Current title:</p>
          <p className="font-medium">{content?.hero?.title || "No title"}</p>
        </div>
        
        <Button 
          onClick={testSave}
          disabled={saveContentMutation.isPending}
          className="w-full"
        >
          {saveContentMutation.isPending ? (
            <>
              <div className="w-4 h-4 border-2 border-t-transparent border-white rounded-full animate-spin mr-2"></div>
              Saving...
            </>
          ) : (
            "Update Title (Test Save)"
          )}
        </Button>

        <div className="text-xs text-gray-500">
          <p>Query Status: {isLoading ? "Loading" : "Ready"}</p>
          <p>Has Data: {content ? "Yes" : "No"}</p>
          <p>Mutation Status: {saveContentMutation.isPending ? "Saving" : "Idle"}</p>
        </div>
      </CardContent>
    </Card>
  )
}