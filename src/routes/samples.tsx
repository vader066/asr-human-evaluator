import { RecordingList } from '#/components/RecordingList'
import { InfinitySpinner } from '#/components/spinner'
import { useGetPreRecordings } from '#/hooks/usePreRecordings'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/samples')({
  component: RouteComponent,
})

function RouteComponent() {
  const { isLoading, error, data } = useGetPreRecordings()

  return (
    <main className="page-wrap flex flex-col gap-5 items-center w-full pb-20">
      <div className="pt-20 w-full bg-[#e0cefd]/70 flex flex-col pb-14 gap-6 border-b border-black/10 p-6 rounded-b-[48px]">
        <h1 className="text-6xl mt-16 text-center font-uber text-black/70 font-bold">
          Pre-Transcribed Samples
        </h1>
        <p className="text-black/50 text-base text-center font-medium leading-widest tracking-wide">
          Here you can review and refine{' '}
          <span className="font-bold">Khaya AI ASR</span> outputs with
          precision.
          <br />
          This workspace allows you to listen to prerecorded audio, inspect its
          transcription,
          <br /> and make detailed corrections at the word level.
        </p>
      </div>
      {isLoading && (
        <div className="w-full h-[40dvh] flex items-center flex-col justify-center">
          <InfinitySpinner className="text-black/50" size={120} />
          <span className="text-sm text-black/50">Loading...</span>
        </div>
      )}
      {error && <div className="text-red-500">Error: {error}</div>}

      {data && (
        <div className="flex flex-col w-[90%] md:w-[80%] lg:w-[60%] max-w-212.5 gap-6">
          <RecordingList recordings={data} />
        </div>
      )}
    </main>
  )
}
