import React, { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  Clock,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  X
} from 'lucide-react'
import api from '../lib/api'
import { ACTIVITY_LOG_ENDPOINTS } from '../utils/endpoints'

const TABS = [
  { key: 'all', label: 'All Activity' },
  { key: 'UPDATE', label: 'Edited Records' },
  { key: 'DELETE', label: 'Deleted Records' }
]

const getActionBadge = (row) => {
  if (row.action === 'UPDATE') {
    return {
      label: 'EDITED',
      classes: 'bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400',
      icon: Pencil
    }
  }
  return {
    label: 'DELETED',
    classes: 'bg-error-bg border-error-border text-error-text',
    icon: Trash2
  }
}

export default function ActivityLog() {
  const [activeTab, setActiveTab] = useState('all')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [moduleFilter, setModuleFilter] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [limit] = useState(50)

  const [rows, setRows] = useState([])
  const [summary, setSummary] = useState({
    totalLogs: 0,
    totalUpdates: 0,
    totalDeletes: 0,
    modules: []
  })
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, limit: 50 })
  const [loading, setLoading] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const fetchLogs = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const params = {
        action: activeTab,
        page,
        limit
      }
      if (moduleFilter && moduleFilter !== 'all') params.module = moduleFilter
      if (debouncedSearch) params.search = debouncedSearch
      if (fromDate) params.from = fromDate
      if (toDate) params.to = toDate

      const res = await api.get(ACTIVITY_LOG_ENDPOINTS.GET_LOGS, { params })
      const payload = res.data || {}
      setRows(Array.isArray(payload.data) ? payload.data : [])
      if (payload.summary) setSummary(payload.summary)
      if (payload.pagination) setPagination(payload.pagination)
    } catch (err) {
      console.error('Failed to fetch activity logs:', err)
    } finally {
      if (!silent) setLoading(false)
    }
  }, [activeTab, page, limit, moduleFilter, debouncedSearch, fromDate, toDate])

  useEffect(() => {
    fetchLogs(false)
  }, [fetchLogs])

  useEffect(() => {
    if (!autoRefresh) return undefined
    const interval = setInterval(() => {
      fetchLogs(true)
    }, 30000)
    return () => clearInterval(interval)
  }, [autoRefresh, fetchLogs])

  const handleTabChange = (tabKey) => {
    setActiveTab(tabKey)
    setPage(1)
  }

  const handleClearFilters = () => {
    setSearch('')
    setDebouncedSearch('')
    setModuleFilter('all')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-text sm:text-2xl">
            <Activity className="h-6 w-6 text-primary" />
            Activity Log
          </h1>
          <p className="mt-0.5 text-sm text-text-secondary">
            Track who edited or deleted records, with date &amp; time (IST)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              autoRefresh
                ? 'bg-success-bg border-success-border text-success-text'
                : 'bg-surface border-border text-text-secondary'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${autoRefresh ? 'bg-current animate-pulse' : 'bg-current opacity-50'}`} />
            Auto Refresh: {autoRefresh ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => fetchLogs(false)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => handleTabChange('all')}
          className="rounded-2xl border border-border bg-surface p-4 text-left shadow-sm transition hover:border-primary/40 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>Total Entries</span>
            <Clock className="h-4 w-4 text-text-secondary" />
          </div>
          <div className="mt-2 text-2xl font-bold text-text">{summary.totalLogs ?? 0}</div>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('UPDATE')}
          className="rounded-2xl border border-border bg-surface p-4 text-left shadow-sm transition hover:border-primary/40 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>Edited Records</span>
            <Pencil className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600 dark:text-blue-400">{summary.totalUpdates ?? 0}</div>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('DELETE')}
          className="rounded-2xl border border-border bg-surface p-4 text-left shadow-sm transition hover:border-primary/40 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>Deleted Records</span>
            <Trash2 className="h-4 w-4 text-error-text" />
          </div>
          <div className="mt-2 text-2xl font-bold text-error-text">{summary.totalDeletes ?? 0}</div>
        </button>
      </div>

      {/* Main Card */}
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-border px-4 pt-3">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={`whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === tab.key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-text-secondary hover:text-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 gap-2.5 border-b border-border bg-surface-secondary/40 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone, record name, ID..."
              className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-3 text-sm text-text outline-none focus:border-primary"
            />
          </div>

          <select
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value)
              setPage(1)
            }}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
          >
            <option value="all">All Modules</option>
            {(summary.modules || []).map((mod) => (
              <option key={mod} value={mod}>{mod}</option>
            ))}
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value)
              setPage(1)
            }}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
            title="From Date"
          />

          <div className="flex gap-2">
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value)
                setPage(1)
              }}
              className="w-full min-w-0 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
              title="To Date"
            />
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-secondary hover:text-text cursor-pointer"
              title="Clear Filters"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] border-collapse">
            <thead>
              <tr className="border-b border-border bg-surface-secondary/60 text-left text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">User Details</th>
                <th className="px-4 py-3">Date &amp; Time (IST)</th>
                <th className="px-4 py-3">Module &amp; Record Details</th>
                <th className="px-4 py-3">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-text-secondary">
                    Loading activity logs...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-text-secondary">
                    No edited or deleted records found.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const badge = getActionBadge(row)
                  const BadgeIcon = badge.icon
                  return (
                    <tr key={row.id} className="hover:bg-surface-secondary/40 transition-colors">
                      <td className="px-4 py-3 align-top">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${badge.classes}`}>
                          <BadgeIcon className="h-3.5 w-3.5" />
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="font-semibold text-text">{row.user_name || 'Unknown User'}</div>
                        <div className="text-xs text-text-secondary">{row.user_email || 'No email'}</div>
                        {row.user_number && (
                          <div className="text-xs text-text-secondary">{row.user_number}</div>
                        )}
                        {row.user_role && (
                          <div className="mt-0.5 text-[11px] font-medium text-text-secondary">
                            Role: {row.user_role}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <div className="font-semibold text-text">{row.date || '-'}</div>
                        <div className="text-xs text-text-secondary">{row.time || '-'}</div>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <span className="inline-block rounded-md bg-surface-secondary px-2 py-0.5 text-[11px] font-semibold text-text-secondary">
                          {row.module || 'General'}
                        </span>
                        <div className="mt-1 text-text">{row.description || row.record_name || '-'}</div>
                        {row.action === 'UPDATE' && Array.isArray(row.changed_fields) && row.changed_fields.length > 0 && (
                          <div className="mt-0.5 text-xs text-text-secondary">
                            Fields: {row.changed_fields.join(', ')}
                          </div>
                        )}
                        {row.record_id && (
                          <div className="mt-0.5 font-mono text-[11px] text-text-secondary">
                            ID: {row.record_id}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="font-mono text-xs text-text-secondary">{row.ip_address || '-'}</div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-secondary/40 px-4 py-3 text-xs text-text-secondary">
          <span>
            Showing <strong className="text-text">{rows.length}</strong> of <strong className="text-text">{pagination.total}</strong> entries
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 font-semibold text-text disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="font-medium">
              Page {pagination.page || 1} of {pagination.pages || 1}
            </span>
            <button
              type="button"
              disabled={pagination.page >= pagination.pages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 font-semibold text-text disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
