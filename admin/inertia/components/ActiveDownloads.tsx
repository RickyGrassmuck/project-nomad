import useDownloads, { useDownloadsProps } from '~/hooks/useDownloads'
import HorizontalBarChart from './HorizontalBarChart'
import { extractFileName } from '~/lib/util'
import StyledSectionHeader from './StyledSectionHeader'
import { IconAlertTriangle, IconPlayerStop, IconRefresh, IconX } from '@tabler/icons-react'
import api from '~/lib/api'

interface ActiveDownloadProps {
  filetype?: useDownloadsProps['filetype']
  withHeader?: boolean
  hideEmptyState?: boolean
  selectable?: boolean
  selectedIds?: Set<string>
  onToggle?: (jobId: string) => void
  onAction?: () => void
}

const ActiveDownloads = ({
  filetype,
  withHeader = false,
  hideEmptyState = false,
  selectable = false,
  selectedIds,
  onToggle,
  onAction,
}: ActiveDownloadProps) => {
  const { data: downloads, invalidate } = useDownloads({ filetype })

  const handleDismiss = async (jobId: string) => {
    await api.removeDownloadJob(jobId)
    invalidate()
    onAction?.()
  }

  const handleStop = async (jobId: string) => {
    await api.stopDownloadJobs([jobId])
    invalidate()
    onAction?.()
  }

  const handleRestart = async (jobId: string) => {
    await api.restartDownloadJobs([jobId])
    invalidate()
    onAction?.()
  }

  if (hideEmptyState && (!downloads || downloads.length === 0)) {
    return null
  }

  return (
    <>
      {withHeader && <StyledSectionHeader title="Active Downloads" className="mt-12 mb-4" />}
      <div className="space-y-3">
        {downloads && downloads.length > 0 ? (
          downloads.map((download) => (
            <div
              key={download.jobId}
              className={`bg-desert-white rounded-lg p-4 border shadow-sm hover:shadow-lg transition-shadow ${
                download.status === 'failed' || download.status === 'cancelled'
                  ? 'border-red-300'
                  : 'border-desert-stone-light'
              }`}
            >
              <div className="flex items-center gap-3">
                {selectable && (
                  <input
                    type="checkbox"
                    checked={selectedIds?.has(download.jobId) ?? false}
                    onChange={() => onToggle?.(download.jobId)}
                    className="h-4 w-4 rounded border-gray-300 text-desert-green focus:ring-desert-green flex-shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  {download.status === 'failed' || download.status === 'cancelled' ? (
                    <div className="flex items-center gap-2">
                      <IconAlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {extractFileName(download.filepath) || download.url}
                        </p>
                        <p className="text-xs text-red-600 mt-0.5">
                          {download.status === 'cancelled'
                            ? 'Download cancelled'
                            : `Download failed${download.failedReason ? `: ${download.failedReason}` : ''}`}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <HorizontalBarChart
                      items={[
                        {
                          label: extractFileName(download.filepath) || download.url,
                          value: download.progress,
                          total: '100%',
                          used: `${download.progress}%`,
                          type: download.filetype,
                        },
                      ]}
                    />
                  )}
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {download.status === 'active' && (
                    <button
                      onClick={() => handleStop(download.jobId)}
                      className="p-1.5 rounded hover:bg-gray-100 transition-colors"
                      title="Stop download"
                    >
                      <IconPlayerStop className="w-4 h-4 text-gray-500 hover:text-gray-700" />
                    </button>
                  )}
                  {download.canRestart && (
                    <button
                      onClick={() => handleRestart(download.jobId)}
                      className="p-1.5 rounded hover:bg-green-100 transition-colors"
                      title="Restart download"
                    >
                      <IconRefresh className="w-4 h-4 text-green-600 hover:text-green-700" />
                    </button>
                  )}
                  {(download.status === 'failed' || download.status === 'cancelled') && (
                    <button
                      onClick={() => handleDismiss(download.jobId)}
                      className="p-1.5 rounded hover:bg-red-100 transition-colors"
                      title="Dismiss"
                    >
                      <IconX className="w-4 h-4 text-red-400 hover:text-red-600" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <p className="text-text-muted">No active downloads</p>
        )}
      </div>
    </>
  )
}

export default ActiveDownloads
