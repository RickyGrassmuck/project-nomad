import useOllamaModelDownloads from '~/hooks/useOllamaModelDownloads'
import HorizontalBarChart from './HorizontalBarChart'
import StyledSectionHeader from './StyledSectionHeader'
import { IconPlayerStop } from '@tabler/icons-react'
import api from '~/lib/api'

interface ActiveModelDownloadsProps {
  withHeader?: boolean
  hideEmptyState?: boolean
  selectable?: boolean
  selectedIds?: Set<string>
  onToggle?: (jobId: string) => void
  onAction?: () => void
}

const ActiveModelDownloads = ({
  withHeader = false,
  hideEmptyState = false,
  selectable = false,
  selectedIds,
  onToggle,
  onAction,
}: ActiveModelDownloadsProps) => {
  const { downloads } = useOllamaModelDownloads()

  const handleStop = async (model: string) => {
    // Model downloads use model name hash as job ID — stop via API
    await api.stopDownloadJobs([model])
    onAction?.()
  }

  if (hideEmptyState && (!downloads || downloads.length === 0)) {
    return null
  }

  return (
    <>
      {withHeader && <StyledSectionHeader title="Active Model Downloads" className="mt-12 mb-4" />}
      <div className="space-y-3">
        {downloads && downloads.length > 0 ? (
          downloads.map((download) => (
            <div
              key={download.model}
              className="bg-desert-white rounded-lg p-4 border border-desert-stone-light shadow-sm hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center gap-3">
                {selectable && (
                  <input
                    type="checkbox"
                    checked={selectedIds?.has(download.model) ?? false}
                    onChange={() => onToggle?.(download.model)}
                    className="h-4 w-4 rounded border-gray-300 text-desert-green focus:ring-desert-green flex-shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <HorizontalBarChart
                    items={[
                      {
                        label: download.model,
                        value: download.percent,
                        total: '100%',
                        used: `${download.percent.toFixed(1)}%`,
                        type: 'ollama-model',
                      },
                    ]}
                  />
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => handleStop(download.model)}
                    className="p-1.5 rounded hover:bg-gray-100 transition-colors"
                    title="Stop model download"
                  >
                    <IconPlayerStop className="w-4 h-4 text-gray-500 hover:text-gray-700" />
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <p className="text-text-muted">No active model downloads</p>
        )}
      </div>
    </>
  )
}

export default ActiveModelDownloads
