import { Info } from 'lucide-react'

interface HandoffBannerProps {
  authorName: string | null
  note: string
}

export function HandoffBanner({ authorName, note }: HandoffBannerProps) {
  return (
    <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 mb-6">
      <div className="flex gap-3">
        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-blue-900">
            Note from {authorName || 'previous volunteer'}
          </p>
          <p className="text-sm text-blue-800 mt-1">{note}</p>
        </div>
      </div>
    </div>
  )
}
