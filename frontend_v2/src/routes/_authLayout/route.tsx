import { Outlet, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authLayout')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <div className="min-h-screen flex bg-white">
      <div className="flex-5 bg-[#fae4e5] hidden lg:flex">
        <img
          src="login-illustration-bg.png"
          alt="Login Illustration"
          className="w-full h-full object-contain"
        />
      </div>
      <div className="flex-3 min-w-[350px] max-h-screen overflow-auto p-3 text-[#525252] flex justify-center">
        <Outlet />
      </div>
    </div>
  )
}
