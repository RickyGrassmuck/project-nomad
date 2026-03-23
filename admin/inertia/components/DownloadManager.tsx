import { useCallback, useMemo, useState } from 'react'
import useDownloads from '~/hooks/useDownloads'
import useOllamaModelDownloads from '~/hooks/useOllamaModelDownloads'
import useEmbedJobs from '~/hooks/useEmbedJobs'
import ActiveDownloads from './ActiveDownloads'
import ActiveModelDownloads from './ActiveModelDownloads'
import ActiveEmbedJobs from './ActiveEmbedJobs'
import StyledSectionHeader from './StyledSectionHeader'
import StyledButton from './StyledButton'
import api from '~/lib/api'

const DownloadManager = () => {
  const { data: fileDownloads, invalidate: invalidateDownloads } = useDownloads({})
  const { downloads: modelDownloads, activeCount: modelCount } = useOllamaModelDownloads()
  const { data: embedJobs } = useEmbedJobs()

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isBulkLoading, setIsBulkLoading] = useState(false)

  const fileCount = fileDownloads?.length ?? 0
  const embedCount = embedJobs?.length ?? 0
  const totalCount = fileCount + modelCount + embedCount

  const allItemIds = useMemo(() => {
    const ids: string[] = []
    if (fileDownloads) {
      ids.push(...fileDownloads.map((d) => d.jobId))
    }
    if (modelDownloads) {
      ids.push(...modelDownloads.map((d) => d.model))
    }
    if (embedJobs) {
      ids.push(...embedJobs.map((j) => j.jobId))
    }
    return ids
  }, [fileDownloads, modelDownloads, embedJobs])

  const handleToggle = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  const handleSelectAll = useCallback(() => {
    setSelectedIds(new Set(allItemIds))
  }, [allItemIds])

  const handleDeselectAll = useCallback(() => {
    setSelectedIds(new Set())
  }, [])

  const handleStopSelected = useCallback(async () => {
    if (selectedIds.size === 0) return
    setIsBulkLoading(true)
    try {
      await api.stopDownloadJobs([...selectedIds])
      invalidateDownloads()
      setSelectedIds(new Set())
    } finally {
      setIsBulkLoading(false)
    }
  }, [selectedIds, invalidateDownloads])

  const handleRestartSelected = useCallback(async () => {
    if (selectedIds.size === 0) return
    setIsBulkLoading(true)
    try {
      await api.restartDownloadJobs([...selectedIds])
      invalidateDownloads()
      setSelectedIds(new Set())
    } finally {
      setIsBulkLoading(false)
    }
  }, [selectedIds, invalidateDownloads])

  const handleAction = useCallback(() => {
    invalidateDownloads()
  }, [invalidateDownloads])

  // Clean up selected IDs that no longer exist in the data
  const validSelectedIds = useMemo(() => {
    const validSet = new Set(allItemIds)
    const cleaned = new Set<string>()
    for (const id of selectedIds) {
      if (validSet.has(id)) {
        cleaned.add(id)
      }
    }
    return cleaned
  }, [selectedIds, allItemIds])

  const selectedCount = validSelectedIds.size

  return (
    <>
      <StyledSectionHeader title="Download Manager" className="mt-8 mb-4" />
      <div className="bg-surface-primary rounded-lg border border-border-subtle shadow-md p-6">
        {totalCount === 0 ? (
          <p className="text-text-muted text-center py-4">
            No active downloads or processing tasks
          </p>
        ) : (
          <div className="space-y-6">
            {/* Bulk action toolbar */}
            <div className="flex items-center justify-between border-b border-border-subtle pb-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={
                    selectedCount === allItemIds.length ? handleDeselectAll : handleSelectAll
                  }
                  className="text-sm text-desert-green hover:text-desert-green-dark font-medium"
                >
                  {selectedCount === allItemIds.length && allItemIds.length > 0
                    ? 'Deselect All'
                    : 'Select All'}
                </button>
                {selectedCount > 0 && (
                  <span className="text-sm text-text-muted">{selectedCount} selected</span>
                )}
              </div>
              {selectedCount > 0 && (
                <div className="flex items-center gap-2">
                  <StyledButton
                    variant="danger"
                    size="sm"
                    icon="IconPlayerStop"
                    onClick={handleStopSelected}
                    disabled={isBulkLoading}
                    loading={isBulkLoading}
                  >
                    Stop Selected
                  </StyledButton>
                  <StyledButton
                    variant="success"
                    size="sm"
                    icon="IconRefresh"
                    onClick={handleRestartSelected}
                    disabled={isBulkLoading}
                    loading={isBulkLoading}
                  >
                    Restart Selected
                  </StyledButton>
                </div>
              )}
            </div>

            {/* Download sections */}
            {fileCount > 0 && (
              <ActiveDownloads
                hideEmptyState
                selectable
                selectedIds={validSelectedIds}
                onToggle={handleToggle}
                onAction={handleAction}
              />
            )}
            {modelCount > 0 && (
              <ActiveModelDownloads
                hideEmptyState
                selectable
                selectedIds={validSelectedIds}
                onToggle={handleToggle}
                onAction={handleAction}
              />
            )}
            {embedCount > 0 && (
              <ActiveEmbedJobs
                hideEmptyState
                selectable
                selectedIds={validSelectedIds}
                onToggle={handleToggle}
              />
            )}
          </div>
        )}
      </div>
    </>
  )
}

export default DownloadManager
