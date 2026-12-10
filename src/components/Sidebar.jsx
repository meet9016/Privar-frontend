import React, { useContext, useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Database, Layers, Activity, CalendarDays, Briefcase, Landmark, Smartphone } from 'lucide-react'
import { AuthContext } from '../context/AuthContext'
import { useChat } from '../context/ChatContext'
import { configurationNavigation, coreNavigation, masterNavigation, mediaNavigation, engagementNavigation, activityNavigation, servicesNavigation, applicationNavigation } from '../config/navigation'
import { hasPermission } from '../lib/permissions'
import {  getCommunityFullName, getSubdomainTenant, assetUrl } from '../lib/api'

const LinkItem = ({ to, icon: Icon, label, end, onClick, badge }) => {
  const location = useLocation()
  const isDashboardActive = (to === '/admin' || to === '/admin/dashboard') &&
    (location.pathname === '/admin' || location.pathname === '/admin/' || location.pathname === '/admin/dashboard' || location.pathname === '/admin/dashboard/')

  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) => {
        const active = isActive || isDashboardActive
        return `group flex min-h-10 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[13.5px] transition-all duration-200 ${active
          ? 'text-white font-bold shadow-md border-transparent bg-primary'
          : 'border-transparent text-text-secondary/90 font-medium hover:bg-surface-secondary hover:text-text'
          }`
      }}
    >
      {({ isActive }) => {
        const active = isActive || isDashboardActive
        return (
          <>
            <Icon className={`h-4.5 w-4.5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${active ? 'text-white font-bold stroke-[2.2]' : 'text-text-secondary group-hover:text-text'}`} />
            <span className="truncate tracking-tight">{label}</span>
            {Number(badge) > 0 ? (
              <span className={`ml-auto px-2 py-0.5 rounded-full text-[11px] font-bold shadow-sm transition-all ${
                active 
                  ? 'bg-white text-primary' 
                  : 'bg-primary text-white'
              }`}>
                {Number(badge) > 99 ? '99+' : badge}
              </span>
            ) : active ? (
              <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-white shadow-sm"></span>
            ) : null}
          </>
        )
      }}
    </NavLink>
  )
}

const CollapsibleFolder = ({ icon: Icon, label, items, parentPath, onItemClick }) => {
  const location = useLocation()
  const isChildActive = items.some(item => {
    const itemPath = item.to || `${parentPath}/${item.type}`
    return location.pathname === itemPath || location.pathname.startsWith(`${itemPath}/`)
  })
  const [isOpen, setIsOpen] = useState(isChildActive)

  useEffect(() => {
    if (isChildActive) setIsOpen(true)
  }, [isChildActive])

  return (
    <div className="space-y-1">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`group flex min-h-10 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[13.5px] transition-all duration-200 ${isChildActive && !isOpen
          ? 'text-white font-bold shadow-md border-transparent bg-primary'
          : isOpen
            ? 'text-primary font-bold bg-primary/10 border-transparent'
            : 'border-transparent text-text-secondary/90 font-medium hover:bg-surface-secondary hover:text-text'
          }`}
      >
        <Icon className={`h-4.5 w-4.5 shrink-0 transition-transform duration-200 ${isChildActive || isOpen ? 'text-primary font-bold stroke-[2.2]' : 'text-text-secondary group-hover:text-text'}`} />
        <span className="truncate tracking-tight flex-1 text-left">{label}</span>
        <svg
          className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="pl-11 pr-2 py-1.5 space-y-1.5">
          {items.map(item => {
            const itemPath = item.to || `${parentPath}/${item.type}`
            return (
              <NavLink
                key={item.type || item.to}
                to={itemPath}
                onClick={onItemClick}
                className={({ isActive }) => `block px-3 py-1.5 rounded-lg text-[13px] transition-colors ${isActive || location.pathname === itemPath
                  ? 'bg-primary text-white font-semibold shadow-sm'
                  : 'text-text-secondary hover:text-text hover:bg-surface-secondary font-medium'
                  }`}
              >
                {item.label}
              </NavLink>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useContext(AuthContext)
  const { unreadChatCount } = useChat()
  const [webTheme, setWebTheme] = useState({ webLogo: '', name: '' })
  const visibleCoreNavigation = coreNavigation.filter((item) => {
    if (item.to === '/admin/chat' || item.allowedEmail) {
      const allowed = item.allowedEmail || 'chat@gmail.com'
      return user?.email?.trim().toLowerCase() === allowed.toLowerCase()
    }
    return hasPermission(user, item.permission)
  })

  useEffect(() => {
    const loadWebTheme = () => {
      const currentSubdomain = getSubdomainTenant()
      let name = localStorage.getItem('web_name') || ''
      if (currentSubdomain && name && !name.toLowerCase().includes(currentSubdomain.toLowerCase())) {
        name = `${currentSubdomain.charAt(0).toUpperCase() + currentSubdomain.slice(1)} Parivar`
        localStorage.setItem('web_name', name)
      }

      setWebTheme({
        webLogo: localStorage.getItem('web_logo') || localStorage.getItem('web_webLogo') || '',
        name: name || getCommunityFullName()
      })
    }

    loadWebTheme()
    window.addEventListener('storage', loadWebTheme)
    window.addEventListener('web-theme-updated', loadWebTheme)
    return () => {
      window.removeEventListener('storage', loadWebTheme)
      window.removeEventListener('web-theme-updated', loadWebTheme)
    }
  }, [])

  const visibleMasterNavigation = masterNavigation.filter((item) => hasPermission(user, item.permission))
  const visibleApplicationNavigation = applicationNavigation.filter((item) => hasPermission(user, item.permission))
  const visibleConfigurationNavigation = configurationNavigation.filter((item) => hasPermission(user, item.permission))
  const visibleMediaNavigation = mediaNavigation.filter((item) => hasPermission(user, item.permission))
  const visibleEngagementNavigation = engagementNavigation.filter((item) => hasPermission(user, item.permission))
  const visibleActivityNavigation = activityNavigation.filter((item) => hasPermission(user, item.permission))
  const visibleServicesNavigation = servicesNavigation.filter((item) => hasPermission(user, item.permission))

  const handleLinkClick = () => {
    if (onClose) onClose()
  }

  return (
    <aside className={`fixed left-0 top-0 z-50 lg:z-30 flex h-screen w-64 flex-col justify-between border-r border-border bg-surface px-3 py-4 shadow-glass transition-transform duration-300 ease-in-out ${
      isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
    }`}>

      {/* Brand Web Logo Section at Top of Sidebar */}
      <div className="mb-4 flex shrink-0 items-center justify-between p-3 border-b border-border/50">
        <div className="flex items-center">
          <img
            src={webTheme.webLogo ? assetUrl(webTheme.webLogo) : "/parivar.png"}
            alt={getCommunityFullName()}
            className="h-11 w-auto max-w-full object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              if (e.currentTarget.nextSibling) {
                e.currentTarget.nextSibling.style.display = 'flex';
              }
            }}
          />
          <div className="ml-3">
            <h1 className="text-sm font-bold text-text-primary leading-tight truncate max-w-[150px]" title={webTheme.name || getCommunityFullName()}>
              {webTheme.name || getCommunityFullName() || 'Our Community'}
            </h1>

            <p className="text-xs text-text-secondary mt-0.5">
              Together we grow
            </p>
          </div>
        </div>
        {/* Mobile close button */}
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-text-secondary hover:text-text hover:bg-surface-secondary lg:hidden cursor-pointer"
          title="Close sidebar"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>


      <nav className="flex-1 space-y-1.5 overflow-y-auto px-1">
        {visibleCoreNavigation.map((item) => (
          <LinkItem
            key={item.to}
            {...item}
            badge={item.to === '/admin/chat' ? unreadChatCount : undefined}
            onClick={handleLinkClick}
          />
        ))}

        {visibleServicesNavigation.length > 0 && (
          <div className="space-y-1">
            <LinkItem to="/admin/services" label="Services" icon={Briefcase} onClick={handleLinkClick} />
          </div>
        )}

        {visibleActivityNavigation.length > 0 && (
          <div className="space-y-1">
            <LinkItem to="/admin/activities" label="Activities" icon={CalendarDays} onClick={handleLinkClick} />
          </div>
        )}

        {visibleMediaNavigation.length > 0 && (
          <div className="space-y-1">
            <LinkItem to="/admin/media" label="Media & Content" icon={Layers} onClick={handleLinkClick} />
          </div>
        )}

        {visibleEngagementNavigation.length > 0 && (
          <div className="space-y-1">
            <LinkItem to="/admin/engagements" label="Expense & Donations" icon={Activity} onClick={handleLinkClick} />
          </div>
        )}

        <div className="space-y-1">
          <LinkItem to="/admin/trust" label="Trust" icon={Landmark} onClick={handleLinkClick} />
        </div>

        {visibleMasterNavigation.length > 0 && (
          <CollapsibleFolder
            icon={Database}
            label="Masters"
            items={visibleMasterNavigation}
            parentPath="/admin/masters"
            onItemClick={handleLinkClick}
          />
        )}

        {visibleApplicationNavigation.length > 0 && (
          <CollapsibleFolder
            icon={Smartphone}
            label="Application"
            items={visibleApplicationNavigation}
            parentPath="/admin/application"
            onItemClick={handleLinkClick}
          />
        )}

        {visibleConfigurationNavigation.length > 0 && (
          <div className="space-y-1">
            {visibleConfigurationNavigation.map((item) => (
              <LinkItem key={item.to} {...item} onClick={handleLinkClick} />
            ))}
          </div>
        )}
      </nav>

      <div className="mt-5 flex shrink-0 items-center justify-center p-3 border-t border-border/50">
        <div className="text-center w-full px-2">
          <h2 className="font-bold text-sm tracking-tight text-text truncate">
            {getCommunityFullName()}
          </h2>
          <span className="text-[11px] font-medium text-text-secondary block mt-0.5">Admin Panel</span>
        </div>
      </div>
    </aside>
  )
}
