import React from 'react'
import { Landmark, ShieldCheck, Users, Plus, RefreshCw, Phone, Award } from 'lucide-react'
import { assetUrl } from '../lib/api'
import Button from './common/Button'

const EXECUTIVE_ACCENTS = [
  {
    badgeBg: '#1e3a8a',
    ribbonGrad: 'linear-gradient(90deg, #172554 0%, #1e40af 100%)',
    borderAccent: '#bfdbfe'
  },
  {
    badgeBg: '#0f766e',
    ribbonGrad: 'linear-gradient(90deg, #134e4a 0%, #0f766e 100%)',
    borderAccent: '#99f6e4'
  },
  {
    badgeBg: '#881337',
    ribbonGrad: 'linear-gradient(90deg, #4c0519 0%, #9f1239 100%)',
    borderAccent: '#fecdd3'
  },
  {
    badgeBg: '#3730a3',
    ribbonGrad: 'linear-gradient(90deg, #1e1b4b 0%, #4338ca 100%)',
    borderAccent: '#c7d2fe'
  },
  {
    badgeBg: '#166534',
    ribbonGrad: 'linear-gradient(90deg, #14532d 0%, #15803d 100%)',
    borderAccent: '#bbf7d0'
  },
  {
    badgeBg: '#9a3412',
    ribbonGrad: 'linear-gradient(90deg, #431407 0%, #b45309 100%)',
    borderAccent: '#fed7aa'
  }
]

const PosterRoleGroupCard = ({ group, number, onMemberClick }) => {
  const accent = EXECUTIVE_ACCENTS[(number - 1) % EXECUTIVE_ACCENTS.length]

  return (
    <div className="rounded-lg bg-white border border-slate-200/90 shadow-2xs overflow-hidden hover:border-slate-300 transition-all">
      {/* Top Bar: Number Badge + Sleek Angled Designation Ribbon */}
      <div className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-50/90 border-b border-slate-100">
        <span
          className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-white font-bold text-[11px] shadow-2xs ring-2 ring-white"
          style={{ backgroundColor: accent.badgeBg }}
        >
          {number}
        </span>

        <div
          className="flex-1 min-w-0 py-0.5 pl-2.5 pr-4 text-white font-semibold text-xs tracking-wide flex items-center"
          style={{
            background: accent.ribbonGrad,
            clipPath: 'polygon(0% 0%, calc(100% - 10px) 0%, 100% 50%, calc(100% - 10px) 100%, 0% 100%)'
          }}
          title={group.designation}
        >
          <span className="truncate">{group.designation}</span>
        </div>

        {group.members.length > 1 && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-600 shrink-0">
            {group.members.length}
          </span>
        )}
      </div>

      {/* Grouped Members List (each designation appears only once) */}
      <div className="px-3 py-1.5 divide-y divide-slate-100">
        {group.members.map((member, idx) => {
          const displayName = member.gujarati_name || member.name || '-'
          const tooltipParts = [displayName, group.designation, member.mobile, member.village_name].filter(Boolean)
          return (
            <div
              key={member._id || member.id || idx}
              onClick={() => onMemberClick && onMemberClick(member)}
              title={tooltipParts.join(' • ')}
              className={`flex items-center justify-between gap-2 py-1 group ${
                onMemberClick ? 'cursor-pointer' : ''
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0 opacity-75"
                  style={{ backgroundColor: accent.badgeBg }}
                />
                <span className="text-[13px] font-bold text-slate-800 group-hover:text-[#0d275c] transition-colors truncate">
                  {displayName}
                </span>
              </div>

              {onMemberClick && (
                <Award className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#0d275c] shrink-0 transition-colors" />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function TrustDirectoryPoster({
  trust,
  members = [],
  loading = false,
  onMemberClick,
  onAddMember,
  isPrintable = false
}) {
  if (!trust) return null

  const trustLogo = (() => {
    if (trust.logo) return trust.logo
    const webLogo = typeof window !== 'undefined' ? localStorage.getItem('web_webLogo') || '' : ''
    return webLogo ? assetUrl(webLogo) : ''
  })()

  // Group members by designation so each designation appears only once
  const roleGroups = React.useMemo(() => {
    const groupsMap = new Map()
    members.forEach((m) => {
      const label = (m.gujarati_designation || m.designation || 'Member').trim() || 'Member'
      const key = label.toLowerCase()
      if (!groupsMap.has(key)) {
        groupsMap.set(key, { designation: label, members: [] })
      }
      groupsMap.get(key).members.push(m)
    })
    return Array.from(groupsMap.values())
  }, [members])

  // Split grouped designations into 2 balanced columns
  const midIndex = Math.ceil(roleGroups.length / 2)
  const leftColumn = roleGroups.slice(0, midIndex)
  const rightColumn = roleGroups.slice(midIndex)

  return (
    <div
      id={isPrintable ? 'printable-trust-poster' : undefined}
      className="w-full max-w-2xl mx-auto rounded-xl overflow-hidden bg-white text-slate-900 shadow-md border border-slate-200 ring-1 ring-amber-500/20"
    >
      {/* Executive Navy & Gold Header */}
      <div
        className="px-4 py-3.5 text-white border-b-2 border-[#d4a024]"
        style={{
          background: 'linear-gradient(135deg, #071739 0%, #0d275c 55%, #071a42 100%)'
        }}
      >
        <div className="flex items-center justify-between gap-3">
          {/* Left: Trust Logo */}
          <div className="w-12 h-12 rounded-full bg-white p-0.5 shrink-0 ring-2 ring-[#d4a024]/80 shadow-sm flex items-center justify-center overflow-hidden">
            {trustLogo ? (
              <img
                src={trustLogo}
                alt={trust.trust_name}
                className="w-full h-full object-cover rounded-full"
              />
            ) : (
              <Landmark className="w-5 h-5 text-[#0d275c]" />
            )}
          </div>

          {/* Center: Trust Identity */}
          <div className="flex-1 min-w-0 text-center px-1">
            {trust.trust_type && (
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-300/95 truncate">
                {trust.trust_type}
              </p>
            )}
            <h3 className="text-base sm:text-lg font-extrabold text-white tracking-wide leading-tight truncate">
              {trust.trust_name}
            </h3>
            <div className="mt-0.5 flex items-center justify-center flex-wrap gap-x-2 text-[10.5px] text-blue-100/85 font-medium">
              {trust.registration_number && (
                <span>Reg. No: {trust.registration_number}</span>
              )}
              {trust.registration_number && trust.jurisdiction_label && (
                <span className="text-amber-300/70">•</span>
              )}
              {trust.jurisdiction_label && (
                <span>{trust.jurisdiction_label}</span>
              )}
            </div>
          </div>

          {/* Right: Official Verified Pill */}
          <div className="shrink-0 rounded-lg bg-white/10 border border-white/15 px-2.5 py-1.5 text-center">
            <div className="flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-300">
                {trust.is_verified !== false ? 'Verified' : 'Trust'}
              </span>
            </div>
            <p className="text-[11px] font-bold text-white mt-0.5">
              {members.length} સભ્યો
            </p>
          </div>
        </div>
      </div>

      {/* Sub-header Banner ("હોદ્દેદારો") */}
      <div className="px-4 py-2 bg-gradient-to-r from-amber-50/90 via-[#fef9eb] to-amber-50/90 border-b border-amber-200/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-4 rounded-full bg-[#b45309]" />
          <span className="text-sm font-extrabold text-[#0d275c] tracking-wide">
            હોદ્દેદારો
          </span>
          <span className="text-[11px] font-semibold text-amber-800/80">
            / Committee Directory
          </span>
        </div>
        <span className="text-[10.5px] font-semibold text-slate-600">
          {roleGroups.length} હોદ્દા • {members.length} સભ્યો
        </span>
      </div>

      {/* Main 2-Column Compact Directory */}
      <div className="p-3.5 sm:p-4 bg-slate-50/75">
        {loading ? (
          <div className="py-8 text-center space-y-2 text-slate-500">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#0d275c]" />
            <p className="text-xs font-semibold">Loading committee members...</p>
          </div>
        ) : roleGroups.length === 0 ? (
          <div className="py-8 text-center space-y-2.5 bg-white rounded-lg border border-slate-200 p-4">
            <Users className="w-8 h-8 mx-auto text-slate-300" />
            <div>
              <p className="text-sm font-bold text-slate-800">No Members Registered Yet</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Add members to this trust to display them in this directory.
              </p>
            </div>
            {onAddMember && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={onAddMember}
                icon={<Plus className="w-3.5 h-3.5" />}
              >
                Add Member
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-start">
            {/* Left Column */}
            <div className="space-y-2.5">
              {leftColumn.map((group, idx) => (
                <PosterRoleGroupCard
                  key={group.designation}
                  group={group}
                  number={idx + 1}
                  onMemberClick={onMemberClick}
                />
              ))}
            </div>

            {/* Right Column */}
            {rightColumn.length > 0 && (
              <div className="space-y-2.5">
                {rightColumn.map((group, idx) => (
                  <PosterRoleGroupCard
                    key={group.designation}
                    group={group}
                    number={midIndex + idx + 1}
                    onMemberClick={onMemberClick}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Clean Executive Footer */}
      <div
        className="px-4 py-2 text-white flex flex-wrap items-center justify-between gap-2 border-t border-[#d4a024]/60 text-[11px]"
        style={{ backgroundColor: '#081a40' }}
      >
        <span className="font-semibold text-amber-200 truncate">
          સમસ્ત {trust.trust_name} ટીમ તરફથી હાર્દિક શુભેચ્છાઓ
        </span>
        {trust.contact_number && (
          <span className="inline-flex items-center gap-1 text-blue-100/90 font-medium shrink-0">
            <Phone className="w-3 h-3 text-amber-300" />
            {trust.contact_number}
          </span>
        )}
      </div>
    </div>
  )
}
