import { WithWallpaper } from '#/components/WallpaperBackground'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/tutorial')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <div className="w-full flex flex-col">
      <WithWallpaper
        color="black"
        opacity={0.05}
        className="w-full pt-20 rounded-b-[48px] mb-7 flex h-fit bg-[#e0cefd]/70 overflow-hidden flex-col pb-14 gap-6 border-b border-black/10 p-6"
      >
        <h1 className="text-6xl mt-16 text-center font-uber text-black/70 font-bold">
          How to Use the Editor
        </h1>
        <p className="text-black/50 text-base text-center font-medium leading-widest tracking-wide">
          This tutorial will guide you through the features of the ASR Human
          Evaluator.
          <br />
          Follow the instructions on each page for a seamless experience.
        </p>
      </WithWallpaper>
    </div>
  )
}
