import { cn } from '#/lib/utils'
import {
  Headphone,
  Microphone,
  Teacher,
  Smileys,
  Chart1,
  LogoutCurve,
} from 'iconsax-reactjs'
import { useLocation, useNavigate } from '@tanstack/react-router'
import { useAuth } from '#/providers/auth-provider'

export function Navbar() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const baseTabs = [
    {
      lable: 'Samples',
      href: '/app/samples',
      icon: <Headphone size={16} variant="Broken" />,
    },
    {
      lable: 'Sentiment',
      href: '/app/sentiment',
      icon: <Smileys size={16} variant="Broken" />,
    },
    {
      lable: 'Record',
      href: '/app/live-record',
      icon: <Microphone size={16} variant="Broken" />,
    },
    {
      lable: 'Tutorial',
      href: '/app/tutorial',
      icon: <Teacher size={16} variant="Broken" />,
    },
  ]

  const adminTabs =
    user?.role === 'admin'
      ? [
          {
            lable: 'Analytics',
            href: '/app/analytics',
            icon: <Chart1 size={16} variant="Broken" />,
          },
        ]
      : []

  const tabs = [...baseTabs, ...adminTabs]
  return (
    <div className="fixed z-9999 top-6.25 w-full mb-4 flex items-center font-medium text-[#230c33]/70 justify-center">
      <div className="bg-white rounded-[26px]">
        <nav className="h-13 rounded-[26px] bg-[#f2f7ff] border border-[#b2c9ff] flex gap-3 p-1.5 w-fit">
          {tabs.map((tab) => {
            return (
              <a href={tab.href} key={tab.href}>
                <button
                  className={cn(
                    'h-full flex cursor-pointer gap-3 items-center p-2 px-4 rounded-4xl',
                    {
                      'bg-white text-[#230c33] shadow-sm':
                        pathname === tab.href,
                    },
                  )}
                >
                  {tab.icon}
                  <span className="text-xs text-nowrap sm:text-sm">
                    {tab.lable}
                  </span>
                </button>
              </a>
            )
          })}
        </nav>
      </div>
      <button
        className="absolute flex gap-2 cursor-pointer text-sm items-center p-1 border border-[#b2c9ff]s rounded-md bg-[#f2f7ff]s text-red-400  bg-white right-4"
        onClick={() => {
          logout()
          navigate({ to: '/login' })
        }}
      >
        <LogoutCurve variant="Broken" size={25} />
      </button>
    </div>
  )
}
