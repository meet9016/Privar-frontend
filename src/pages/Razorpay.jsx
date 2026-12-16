import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  CreditCard,
  IndianRupee,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Copy,
  ShieldCheck,
  Smartphone,
  Building2,
  Wallet,
  AlertCircle,
  Loader2,
  Plus
} from 'lucide-react'
import api, { formatDate, getCommunityFullName } from '../lib/api'
import { RAZORPAY_ENDPOINTS } from '../utils/endpoints'
import { AuthContext } from '../context/AuthContext'
import usePagination from '../hooks/usePagination'
import useDebounce from '../hooks/useDebounce'
import usePermissions from '../hooks/usePermissions'
import Table from '../components/common/Table'
import Modal from '../components/Modal'
import Input from '../components/common/Input'
import Select from '../components/common/Select'
import Button from '../components/common/Button'
import SearchInput from '../components/common/SearchInput'
import { toast } from '../lib/toast'

const STATUS_OPTIONS = [
  { label: 'All Statuses', value: 'all' },
  { label: 'Captured / Paid', value: 'captured' },
  { label: 'Authorized', value: 'authorized' },
  { label: 'Created (Pending)', value: 'created' },
  { label: 'Failed', value: 'failed' },
  { label: 'Refunded', value: 'refunded' }
]

const METHOD_OPTIONS = [
  { label: 'All Methods', value: 'all' },
  { label: 'UPI', value: 'upi' },
  { label: 'Card', value: 'card' },
  { label: 'Netbanking', value: 'netbanking' },
  { label: 'Wallet', value: 'wallet' }
]

const PURPOSE_OPTIONS = [
  { label: 'Lillah', value: 'Lillah' },
  { label: 'Sadkah', value: 'Sadkah' },
  { label: 'Zakat', value: 'Zakat' },
  { label: 'Fitra', value: 'Fitra' },
  { label: 'Aashirvad school', value: 'Aashirvad school' },
  { label: 'Sirajul uloom madrasa', value: 'Sirajul uloom madrasa' }
]

const QUICK_AMOUNTS = [100, 500, 1000, 2500, 5000]

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true)
      return
    }
    const existing = document.getElementById('razorpay-checkout-js')
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true })
      existing.addEventListener('error', () => resolve(false), { once: true })
      return
    }
    const script = document.createElement('script')
    script.id = 'razorpay-checkout-js'
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

const getStatusBadge = (status = '') => {
  const s = String(status).toLowerCase()
  if (s === 'captured' || s === 'paid') {
    return {
      label: s === 'paid' ? 'Paid' : 'Captured',
      classes: 'bg-success-bg border-success-border text-success-text',
      icon: CheckCircle2
    }
  }
  if (s === 'authorized') {
    return {
      label: 'Authorized',
      classes: 'bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400',
      icon: Clock
    }
  }
  if (s === 'failed') {
    return {
      label: 'Failed',
      classes: 'bg-error-bg border-error-border text-error-text',
      icon: XCircle
    }
  }
  if (s === 'refunded') {
    return {
      label: 'Refunded',
      classes: 'bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400',
      icon: RefreshCw
    }
  }
  return {
    label: status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Created',
    classes: 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400',
    icon: Clock
  }
}

const getMethodIcon = (method = '') => {
  const m = String(method).toLowerCase()
  if (m === 'upi') return Smartphone
  if (m === 'netbanking') return Building2
  if (m === 'wallet') return Wallet
  return CreditCard
}

const formatMethodDetail = (tx) => {
  if (!tx) return '-'
  if (tx.vpa) return tx.vpa
  if (tx.card_last4) return `${tx.card_network ? tx.card_network + ' ' : ''}•••• ${tx.card_last4}`
  if (tx.bank) return tx.bank
  if (tx.wallet) return tx.wallet
  return ''
}

const formatDateTime = (value) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return formatDate(value)
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(Number(amount || 0))

export default function Razorpay({ headerLeftContent }) {
  const { user } = useContext(AuthContext)
  const permissions = usePermissions('razorpay')
  const donationPerms = usePermissions('donations')
  const canPay = permissions.canAdd || permissions.isSuperAdmin || donationPerms.canAdd

  const [transactions, setTransactions] = useState([])
  const [summary, setSummary] = useState({
    total_count: 0,
    captured_count: 0,
    failed_count: 0,
    pending_count: 0,
    refunded_count: 0,
    total_amount: 0,
    captured_amount: 0
  })
  const [config, setConfig] = useState({ key_id: '', is_test_mode: true })
  const [syncWarning, setSyncWarning] = useState('')
  const { page, totalPages, total, setPage, limit, setLimit, setPaginationData, getParams, resetPage } = usePagination(15)

  const [loading, setLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 400)
  const [statusFilter, setStatusFilter] = useState('all')
  const [methodFilter, setMethodFilter] = useState('all')
  const [purposeFilter, setPurposeFilter] = useState('all')
  const [purposeSummary, setPurposeSummary] = useState([])

  const purposeFilterOptions = useMemo(() => {
    const seen = new Map()
    PURPOSE_OPTIONS.forEach((opt) => {
      seen.set(opt.value.toLowerCase(), opt)
    })
    purposeSummary.forEach((item) => {
      const label = String(item?.purpose || '').trim()
      if (label && !seen.has(label.toLowerCase())) {
        seen.set(label.toLowerCase(), { label, value: label })
      }
    })
    return [{ label: 'All Purposes', value: 'all' }, ...seen.values()]
  }, [purposeSummary])

  const [isPayModalOpen, setIsPayModalOpen] = useState(false)
  const [payLoading, setPayLoading] = useState(false)
  const [selectedTx, setSelectedTx] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const defaultPayerName = user?.name || [user?.first_name, user?.last_name].filter(Boolean).join(' ') || ''
  const [payForm, setPayForm] = useState({
    payer_name: defaultPayerName,
    payer_contact: user?.number || '',
    payer_email: user?.email || '',
    amount: '500',
    purpose: 'Lillah',
    description: '',
    create_donation: false
  })
  const [fieldErrors, setFieldErrors] = useState({})

  const fetchTransactions = useCallback(async (withSync = true) => {
    setLoading(true)
    try {
      const res = await api.get(RAZORPAY_ENDPOINTS.GET_TRANSACTIONS, {
        params: getParams({
          search: debouncedSearch,
          status: statusFilter,
          method: methodFilter,
          purpose: purposeFilter,
          sync: withSync ? 'true' : 'false'
        })
      })

      const rows = Array.isArray(res.data?.data) ? res.data.data : []
      setTransactions(rows)
      setPurposeSummary(Array.isArray(res.data?.purpose_summary) ? res.data.purpose_summary : [])
      setSummary(res.data?.summary || {
        total_count: rows.length,
        captured_count: 0,
        failed_count: 0,
        pending_count: 0,
        refunded_count: 0,
        total_amount: 0,
        captured_amount: 0
      })
      if (res.data?.config) setConfig(res.data.config)
      setSyncWarning(res.data?.sync_status?.error || '')
      if (res.data?.pagination) setPaginationData(res.data.pagination)
    } catch (err) {
      setTransactions([])
      setPurposeSummary([])
      setPaginationData({ page: 1, totalPages: 1, total: 0 })
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, statusFilter, methodFilter, purposeFilter, page, limit, getParams, setPaginationData])

  useEffect(() => {
    fetchTransactions(true)
  }, [fetchTransactions])

  const handleManualSync = async () => {
    setSyncing(true)
    try {
      const res = await api.post(RAZORPAY_ENDPOINTS.SYNC, { count: 100 })
      const syncData = res.data?.data || {}
      toast.success(`Synced ${syncData.fetched || 0} Razorpay payment(s)`)
      await fetchTransactions(false)
    } catch (err) {
      // Interceptor shows toast error
    } finally {
      setSyncing(false)
    }
  }

  const handleOpenPayModal = () => {
    setPayForm({
      payer_name: defaultPayerName,
      payer_contact: user?.number || '',
      payer_email: user?.email || '',
      amount: '500',
      purpose: 'Lillah',
      description: '',
      create_donation: false
    })
    setFieldErrors({})
    setIsPayModalOpen(true)
  }

  const handleViewDetails = async (tx) => {
    setSelectedTx(tx)
    setDetailLoading(true)
    try {
      const id = tx.razorpay_payment_id || tx.id || tx._id
      const res = await api.get(RAZORPAY_ENDPOINTS.GET_TRANSACTION(id))
      if (res.data?.data) {
        setSelectedTx(res.data.data)
      }
    } catch {
      // Keep initial row data
    } finally {
      setDetailLoading(false)
    }
  }

  const handleCopyText = (value, label) => {
    if (!value) return
    navigator.clipboard.writeText(value)
    toast.success(`${label} copied`)
  }

  const handlePaymentSubmit = async (e) => {
    e.preventDefault()
    const errors = {}
    if (!payForm.payer_name.trim()) errors.payer_name = 'Payer name is required'
    const amt = Number(payForm.amount)
    if (!Number.isFinite(amt) || amt < 1) errors.amount = 'Enter a valid amount (minimum ₹1)'

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setPayLoading(true)
    try {
      const scriptLoaded = await loadRazorpayScript()
      if (!scriptLoaded || !window.Razorpay) {
        toast.error('Failed to load Razorpay Checkout SDK. Please check your internet connection.')
        setPayLoading(false)
        return
      }

      const orderRes = await api.post(RAZORPAY_ENDPOINTS.CREATE_ORDER, {
        amount: amt,
        currency: 'INR',
        payer_name: payForm.payer_name.trim(),
        payer_contact: payForm.payer_contact.trim(),
        payer_email: payForm.payer_email.trim(),
        purpose: payForm.purpose || 'Lillah',
        description: payForm.description.trim() || payForm.purpose || 'Razorpay Payment',
        reference_type: payForm.create_donation ? 'donation' : 'general',
        create_donation: payForm.create_donation
      })

      const orderData = orderRes.data?.data
      if (!orderData?.order_id || !orderData?.key_id) {
        toast.error('Invalid Razorpay order response from server')
        setPayLoading(false)
        return
      }

      const primaryColor = getComputedStyle(document.documentElement).getPropertyValue('--color-primary')?.trim() || '#0F766E'

      const options = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: getCommunityFullName(),
        description: payForm.description.trim() || payForm.purpose || 'Razorpay Payment',
        order_id: orderData.order_id,
        prefill: {
          name: payForm.payer_name.trim(),
          email: payForm.payer_email.trim(),
          contact: payForm.payer_contact.trim()
        },
        notes: {
          purpose: payForm.purpose || 'Lillah',
          payer_name: payForm.payer_name.trim()
        },
        theme: {
          color: primaryColor.startsWith('#') ? primaryColor : '#0F766E'
        },
        handler: async (response) => {
          try {
            await api.post(RAZORPAY_ENDPOINTS.VERIFY_PAYMENT, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              create_donation: payForm.create_donation
            })
            toast.success('Payment successful and verified!')
            setIsPayModalOpen(false)
            await fetchTransactions(false)
          } catch (verifyErr) {
            toast.error(verifyErr.response?.data?.message || 'Payment verification failed')
            await fetchTransactions(true)
          } finally {
            setPayLoading(false)
          }
        },
        modal: {
          ondismiss: () => {
            setPayLoading(false)
            fetchTransactions(false)
          }
        }
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', async (response) => {
        try {
          await api.post(RAZORPAY_ENDPOINTS.PAYMENT_FAILED, {
            razorpay_order_id: response?.error?.metadata?.order_id || orderData.order_id,
            razorpay_payment_id: response?.error?.metadata?.payment_id || '',
            error_code: response?.error?.code || 'PAYMENT_FAILED',
            error_description: response?.error?.description || 'Payment failed'
          })
        } catch {
          // Ignore secondary failure logging error
        }
        toast.error(response?.error?.description || 'Payment failed')
        setPayLoading(false)
        await fetchTransactions(false)
      })

      setIsPayModalOpen(false)
      rzp.open()
    } catch (err) {
      setPayLoading(false)
    }
  }

  return (
    <div className="space-y-6 animate-slide-up text-text">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex-1 overflow-x-auto hide-scrollbar">
          {headerLeftContent ? headerLeftContent : (
            <h2 className="text-2xl font-bold text-text tracking-tight">Razorpay Transactions</h2>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <SearchInput
            value={search}
            onChange={(e) => { setSearch(e.target.value); resetPage() }}
            onClear={() => { setSearch(''); resetPage() }}
            placeholder="Search payment ID, order, payer..."
            wrapperClassName="w-64 sm:w-72"
          />

          <Button
            type="button"
            variant="outline"
            onClick={handleManualSync}
            isLoading={syncing}
            icon={RefreshCw}
            title="Sync latest payments from Razorpay"
          >
            Sync
          </Button>

          {canPay && (
            <button
              type="button"
              onClick={handleOpenPayModal}
              className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-glow-primary cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Make Payment
            </button>
          )}
        </div>
      </div>

      {/* Razorpay Key Status + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-card border border-border rounded-2xl p-4 shadow-glass-sm">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
            config.is_test_mode
              ? 'bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-400'
              : 'bg-success-bg border-success-border text-success-text'
          }`}>
            <ShieldCheck className="w-3.5 h-3.5" />
            {config.is_test_mode ? 'Razorpay Test Mode' : 'Razorpay Live Mode'}
          </span>

          {config.key_id && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-surface-secondary border border-border text-text-secondary">
              Key: <strong className="text-text">{config.key_id}</strong>
            </span>
          )}

          {syncWarning && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">
              <AlertCircle className="w-3.5 h-3.5" />
              Live sync note: {syncWarning}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-52">
            <Select
              value={purposeFilter}
              onChange={(val) => { setPurposeFilter(val); resetPage() }}
              options={purposeFilterOptions}
              searchable={false}
              placeholder="Filter purpose"
            />
          </div>
          <div className="w-44">
            <Select
              value={statusFilter}
              onChange={(val) => { setStatusFilter(val); resetPage() }}
              options={STATUS_OPTIONS}
              searchable={false}
              placeholder="Filter status"
            />
          </div>
          <div className="w-40">
            <Select
              value={methodFilter}
              onChange={(val) => { setMethodFilter(val); resetPage() }}
              options={METHOD_OPTIONS}
              searchable={false}
              placeholder="Filter method"
            />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-success-bg border border-success-border rounded-2xl p-4">
          <p className="text-success-text text-xs sm:text-sm font-semibold tracking-wider mb-1 truncate">
            Captured Amount{purposeFilter !== 'all' ? ` • ${purposeFilter}` : ''}
          </p>
          <p className="text-text text-lg sm:text-xl font-bold">{formatCurrency(summary.captured_amount)}</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-4">
          <p className="text-text-secondary text-xs sm:text-sm font-semibold tracking-wider mb-1">Total Transactions</p>
          <p className="text-text text-lg sm:text-xl font-bold">{summary.total_count}</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-4">
          <p className="text-text-secondary text-xs sm:text-sm font-semibold tracking-wider mb-1">Successful / Captured</p>
          <p className="text-success font-bold text-lg sm:text-xl">{summary.captured_count}</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-4">
          <p className="text-text-secondary text-xs sm:text-sm font-semibold tracking-wider mb-1">Failed / Pending</p>
          <p className="text-text text-lg sm:text-xl font-bold">
            <span className="text-error-text">{summary.failed_count}</span>
            <span className="text-text-secondary text-sm font-normal"> / {summary.pending_count} pending</span>
          </p>
        </div>
      </div>

      {/* Payment Purpose Breakdown */}
      {purposeSummary.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-4 shadow-glass-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-semibold text-text-secondary uppercase tracking-wider">
              Payment by Purpose
            </h3>
            {purposeFilter !== 'all' && (
              <button
                type="button"
                onClick={() => { setPurposeFilter('all'); resetPage() }}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                Show All Purposes
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {purposeSummary.map((item) => {
              const isSelected = purposeFilter !== 'all' && purposeFilter.toLowerCase() === String(item.purpose || '').toLowerCase()
              return (
                <button
                  key={item.purpose}
                  type="button"
                  onClick={() => {
                    setPurposeFilter(isSelected ? 'all' : item.purpose)
                    resetPage()
                  }}
                  className={`text-left rounded-xl p-3 border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-primary/10 border-primary shadow-xs'
                      : 'bg-surface-secondary/60 border-border hover:border-primary/40'
                  }`}
                >
                  <p className="text-xs font-semibold text-text-secondary truncate" title={item.purpose}>
                    {item.purpose}
                  </p>
                  <p className="text-sm sm:text-base font-bold text-text mt-0.5">
                    {formatCurrency(item.captured_amount)}
                  </p>
                  <p className="text-[11px] text-text-secondary mt-0.5">
                    {item.captured_count} paid • {item.total_count} total
                  </p>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Transactions Table */}
      <Table
        columns={[
          {
            header: 'Payment / Order ID',
            key: 'payment_id',
            render: (tx) => (
              <div className="space-y-1 min-w-[175px]">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-semibold text-text">
                    {tx.razorpay_payment_id || 'Pending Payment'}
                  </span>
                  {tx.razorpay_payment_id && (
                    <button
                      type="button"
                      onClick={() => handleCopyText(tx.razorpay_payment_id, 'Payment ID')}
                      className="p-1 rounded hover:bg-surface-secondary text-text-secondary hover:text-primary transition-colors cursor-pointer"
                      title="Copy Payment ID"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {tx.razorpay_order_id && (
                  <p className="font-mono text-[11px] text-text-secondary truncate max-w-[190px]" title={tx.razorpay_order_id}>
                    {tx.razorpay_order_id}
                  </p>
                )}
              </div>
            )
          },
          {
            header: 'Payer',
            key: 'payer',
            render: (tx) => (
              <div className="space-y-0.5 min-w-[140px]">
                <p className="font-semibold text-sm text-text">{tx.payer_name || '-'}</p>
                {(tx.payer_contact || tx.payer_email) && (
                  <p className="text-xs text-text-secondary truncate max-w-[180px]">
                    {tx.payer_contact || tx.payer_email}
                  </p>
                )}
              </div>
            )
          },
          {
            header: 'Purpose',
            key: 'purpose',
            render: (tx) => (
              <div className="space-y-0.5 max-w-[200px]">
                <p className="text-sm font-medium text-text truncate">{tx.purpose || 'Razorpay Payment'}</p>
                {tx.description && tx.description !== tx.purpose && (
                  <p className="text-xs text-text-secondary truncate">{tx.description}</p>
                )}
              </div>
            )
          },
          {
            header: 'Amount',
            key: 'amount',
            render: (tx) => (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-success/10 border border-success/20 text-success font-semibold text-sm">
                <IndianRupee className="w-3.5 h-3.5" />
                {Number(tx.amount || 0).toLocaleString('en-IN')}
              </span>
            )
          },
          {
            header: 'Method',
            key: 'method',
            render: (tx) => {
              const MethodIcon = getMethodIcon(tx.method)
              const detail = formatMethodDetail(tx)
              return (
                <div className="space-y-0.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-secondary border border-border text-text-secondary text-xs font-semibold uppercase">
                    <MethodIcon className="w-3 h-3" />
                    {tx.method || '-'}
                  </span>
                  {detail && <p className="text-[11px] text-text-secondary font-mono">{detail}</p>}
                </div>
              )
            }
          },
          {
            header: 'Status',
            key: 'status',
            render: (tx) => {
              const badge = getStatusBadge(tx.status)
              const StatusIcon = badge.icon
              return (
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold ${badge.classes}`}>
                  <StatusIcon className="w-3.5 h-3.5" />
                  {badge.label}
                </span>
              )
            }
          },
          {
            header: 'Date & Time',
            key: 'paid_at',
            render: (tx) => (
              <div className="text-text-secondary text-xs sm:text-sm whitespace-nowrap">
                {formatDateTime(tx.paid_at || tx.createdAt)}
              </div>
            )
          },
          {
            header: 'Actions',
            key: 'actions',
            align: 'left',
            render: (tx) => (
              <div className="flex items-center justify-start gap-2">
                <button
                  type="button"
                  onClick={() => handleViewDetails(tx)}
                  className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl transition-all cursor-pointer"
                  title="View Transaction Details"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
              </div>
            )
          }
        ]}
        data={transactions}
        keyField={(tx) => tx.id || tx._id || tx.razorpay_payment_id || tx.razorpay_order_id}
        loading={loading}
        emptyState={{
          icon: CreditCard,
          title: 'No Razorpay transactions found',
          description: 'Make a payment or sync existing transactions from your Razorpay account.',
          actionLabel: canPay ? 'Make Payment' : undefined,
          onAction: canPay ? handleOpenPayModal : undefined
        }}
        pagination={{
          currentPage: page,
          totalPages,
          total,
          loading,
          onPageChange: setPage,
          limit,
          onLimitChange: (newLimit) => { setLimit(newLimit); setPage(1) }
        }}
      />

      {/* Make Payment Modal */}
      <Modal
        isOpen={isPayModalOpen}
        title="Make Payment via Razorpay"
        onClose={() => !payLoading && setIsPayModalOpen(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handlePaymentSubmit} className="space-y-4 text-text" noValidate>
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs">
            <span className="font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              {config.is_test_mode ? 'Test Mode Active' : 'Live Mode Active'}
            </span>
            <span className="font-mono text-text-secondary">{config.key_id || 'rzp_test_...'}</span>
          </div>

          <Input
            type="text"
            label="Payer Name"
            name="payer_name"
            value={payForm.payer_name}
            onChange={(e) => {
              setPayForm((prev) => ({ ...prev, payer_name: e.target.value }))
              if (fieldErrors.payer_name) setFieldErrors((prev) => ({ ...prev, payer_name: null }))
            }}
            required
            placeholder="Enter full name"
            error={fieldErrors.payer_name}
            disabled={payLoading}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              type="tel"
              label="Contact Number"
              name="payer_contact"
              value={payForm.payer_contact}
              onChange={(e) => setPayForm((prev) => ({ ...prev, payer_contact: e.target.value }))}
              placeholder="10-digit mobile number"
              disabled={payLoading}
            />
            <Input
              type="email"
              label="Email (Optional)"
              name="payer_email"
              value={payForm.payer_email}
              onChange={(e) => setPayForm((prev) => ({ ...prev, payer_email: e.target.value }))}
              placeholder="name@example.com"
              disabled={payLoading}
            />
          </div>

          <div>
            <Input
              type="number"
              label="Amount (₹)"
              name="amount"
              value={payForm.amount}
              onChange={(e) => {
                setPayForm((prev) => ({ ...prev, amount: e.target.value }))
                if (fieldErrors.amount) setFieldErrors((prev) => ({ ...prev, amount: null }))
              }}
              required
              min="1"
              step="1"
              placeholder="Enter amount in INR"
              error={fieldErrors.amount}
              disabled={payLoading}
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setPayForm((prev) => ({ ...prev, amount: String(amt) }))
                    if (fieldErrors.amount) setFieldErrors((prev) => ({ ...prev, amount: null }))
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    Number(payForm.amount) === amt
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface-secondary text-text-secondary border-border hover:border-primary/40 hover:text-text'
                  }`}
                >
                  ₹{amt.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>

          <Select
            label="Payment Purpose"
            value={payForm.purpose}
            onChange={(val) => setPayForm((prev) => ({ ...prev, purpose: val }))}
            options={PURPOSE_OPTIONS}
            searchable={false}
            disabled={payLoading}
          />

          <Input
            type="text"
            label="Description / Note (Optional)"
            name="description"
            value={payForm.description}
            onChange={(e) => setPayForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="e.g. Testing Razorpay checkout payment"
            disabled={payLoading}
          />

          <label className="flex items-center gap-2.5 text-sm text-text-secondary cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={payForm.create_donation}
              onChange={(e) => setPayForm((prev) => ({ ...prev, create_donation: e.target.checked }))}
              className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
              disabled={payLoading}
            />
            <span>Also record this payment in Donations list</span>
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsPayModalOpen(false)}
              disabled={payLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={payLoading}
              disabled={payLoading}
              icon={CreditCard}
            >
              {payLoading ? 'Opening Razorpay...' : `Pay ₹${Number(payForm.amount || 0).toLocaleString('en-IN')}`}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Transaction Details Modal */}
      <Modal
        isOpen={Boolean(selectedTx)}
        title="Razorpay Transaction Details"
        onClose={() => setSelectedTx(null)}
        maxWidth="max-w-xl"
      >
        {selectedTx && (
          <div className="space-y-4 text-sm text-text">
            {detailLoading && (
              <div className="flex items-center gap-2 text-xs text-text-secondary">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Refreshing latest status from Razorpay...
              </div>
            )}

            <div className="flex items-center justify-between p-4 rounded-xl bg-surface-secondary/60 border border-border">
              <div>
                <p className="text-xs text-text-secondary font-medium">Amount</p>
                <p className="text-2xl font-bold text-text">{formatCurrency(selectedTx.amount)}</p>
              </div>
              <div className="text-right space-y-1">
                {(() => {
                  const badge = getStatusBadge(selectedTx.status)
                  const StatusIcon = badge.icon
                  return (
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold ${badge.classes}`}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      {badge.label}
                    </span>
                  )
                })()}
                {selectedTx.signature_verified && (
                  <p className="text-[11px] text-success-text flex items-center justify-end gap-1 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" /> Signature Verified
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-surface border border-border">
                <p className="text-xs text-text-secondary mb-1">Payment ID</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold break-all">{selectedTx.razorpay_payment_id || '-'}</span>
                  {selectedTx.razorpay_payment_id && (
                    <button
                      type="button"
                      onClick={() => handleCopyText(selectedTx.razorpay_payment_id, 'Payment ID')}
                      className="p-1 rounded hover:bg-surface-secondary text-text-secondary hover:text-primary cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-surface border border-border">
                <p className="text-xs text-text-secondary mb-1">Order ID</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold break-all">{selectedTx.razorpay_order_id || '-'}</span>
                  {selectedTx.razorpay_order_id && (
                    <button
                      type="button"
                      onClick={() => handleCopyText(selectedTx.razorpay_order_id, 'Order ID')}
                      className="p-1 rounded hover:bg-surface-secondary text-text-secondary hover:text-primary cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-surface border border-border">
                <p className="text-xs text-text-secondary mb-1">Payer Name</p>
                <p className="font-semibold">{selectedTx.payer_name || '-'}</p>
              </div>

              <div className="p-3 rounded-xl bg-surface border border-border">
                <p className="text-xs text-text-secondary mb-1">Contact / Email</p>
                <p className="font-medium break-all">{selectedTx.payer_contact || selectedTx.payer_email || '-'}</p>
                {selectedTx.payer_contact && selectedTx.payer_email && (
                  <p className="text-xs text-text-secondary break-all">{selectedTx.payer_email}</p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-surface border border-border">
                <p className="text-xs text-text-secondary mb-1">Payment Method</p>
                <p className="font-semibold uppercase">{selectedTx.method || '-'}</p>
                {formatMethodDetail(selectedTx) && (
                  <p className="text-xs text-text-secondary font-mono">{formatMethodDetail(selectedTx)}</p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-surface border border-border">
                <p className="text-xs text-text-secondary mb-1">Date & Time</p>
                <p className="font-medium">{formatDateTime(selectedTx.paid_at || selectedTx.createdAt)}</p>
              </div>

              <div className="p-3 rounded-xl bg-surface border border-border">
                <p className="text-xs text-text-secondary mb-1">Purpose</p>
                <p className="font-medium">{selectedTx.purpose || '-'}</p>
                {selectedTx.description && (
                  <p className="text-xs text-text-secondary mt-0.5">{selectedTx.description}</p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-surface border border-border">
                <p className="text-xs text-text-secondary mb-1">Razorpay Fee & Tax</p>
                <p className="font-medium">
                  Fee: {formatCurrency(selectedTx.fee || 0)} • Tax: {formatCurrency(selectedTx.tax || 0)}
                </p>
              </div>
            </div>

            {selectedTx.donation_id && (
              <div className="p-3 rounded-xl bg-success-bg border border-success-border text-success-text text-xs font-medium">
                Linked Donation ID: <span className="font-mono font-bold">{selectedTx.donation_id}</span>
              </div>
            )}

            {selectedTx.error_description && (
              <div className="p-3 rounded-xl bg-error-bg border border-error-border text-error-text text-xs">
                <p className="font-semibold">Error ({selectedTx.error_code || 'FAILED'})</p>
                <p>{selectedTx.error_description}</p>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button type="button" variant="outline" onClick={() => setSelectedTx(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
