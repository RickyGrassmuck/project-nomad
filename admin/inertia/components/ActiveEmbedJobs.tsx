import useEmbedJobs from '~/hooks/useEmbedJobs'
import HorizontalBarChart from './HorizontalBarChart'
import StyledSectionHeader from './StyledSectionHeader'

interface ActiveEmbedJobsProps {
  withHeader?: boolean
  hideEmptyState?: boolean
  selectable?: boolean
  selectedIds?: Set<string>
  onToggle?: (jobId: string) => void
}

const ActiveEmbedJobs = ({
  withHeader = false,
  hideEmptyState = false,
  selectable = false,
  selectedIds,
  onToggle,
}: ActiveEmbedJobsProps) => {
  const { data: jobs } = useEmbedJobs()

  if (hideEmptyState && (!jobs || jobs.length === 0)) {
    return null
  }

  return (
    <>
      {withHeader && <StyledSectionHeader title="Processing Queue" className="mt-12 mb-4" />}
      <div className="space-y-3">
        {jobs && jobs.length > 0 ? (
          jobs.map((job) => (
            <div
              key={job.jobId}
              className="bg-desert-white rounded-lg p-4 border border-desert-stone-light shadow-sm hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center gap-3">
                {selectable && (
                  <input
                    type="checkbox"
                    checked={selectedIds?.has(job.jobId) ?? false}
                    onChange={() => onToggle?.(job.jobId)}
                    className="h-4 w-4 rounded border-gray-300 text-desert-green focus:ring-desert-green flex-shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <HorizontalBarChart
                    items={[
                      {
                        label: job.fileName,
                        value: job.progress,
                        total: '100%',
                        used: `${job.progress}%`,
                        type: job.status,
                      },
                    ]}
                  />
                </div>
              </div>
            </div>
          ))
        ) : (
          <p className="text-text-muted">No files are currently being processed</p>
        )}
      </div>
    </>
  )
}

export default ActiveEmbedJobs
