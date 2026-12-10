import React, { useCallback, useEffect, useState } from 'react'
import { Award, Edit2, ImageOff, Plus, Trash2 } from 'lucide-react'
import api, { assetUrl } from '../lib/api'
import { AMARA_HERO_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import Modal from '../components/Modal'
import FileDropzone from '../components/common/FileDropzone'
import Input from '../components/common/Input'
import Select from '../components/common/Select'
import Button from '../components/common/Button'
import Switch from '../components/common/Switch'
import Table from '../components/common/Table'
import SearchInput from '../components/common/SearchInput'
import FilterPopover from '../components/common/FilterPopover'
import CKEditorField from '../components/common/CKEditorField'
import { toast } from '../lib/toast'
import useDebounce from '../hooks/useDebounce'
import usePermissions from '../hooks/usePermissions'

const HERO_CATEGORIES = [
  { label: 'Samajik', value: 'samajik' },
  { label: 'Rajkiy', value: 'rajkiy' },
  { label: 'Shashnik', value: 'shashnik' },
  { label: 'Business', value: 'business' },
  { label: 'Farmer', value: 'farmer' }
]

const getCategoryLabel = (val = '') => {
  const norm = String(val || '').trim().toLowerCase()
  return HERO_CATEGORIES.find((c) => c.value === norm)?.label || val || '-'
}

const getCategoryBadgeClass = (val = '') => {
  switch (String(val || '').trim().toLowerCase()) {
    case 'samajik':
      return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25'
    case 'rajkiy':
      return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'
    case 'shashnik':
      return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25'
    case 'business':
      return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
    case 'farmer':
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
    default:
      return 'bg-surface-secondary text-text-secondary border-border'
  }
}

const stripHtml = (html = '') => {
  if (!html) return ''
  return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

const emptyHeroForm = {
  title: '',
  category: '',
  description: '',
  image: null,
  remove_image: false,
  status: 1
}

export default function AmaraHero() {
  const permissions = usePermissions('amara-hero')
  const [rows, setRows] = useState([])
  const [limit, setLimit] = useState(15)
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 15 })
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 400)

  const [filters, setFilters] = useState({ status: '', category: '' })
  const [draftFilters, setDraftFilters] = useState({ status: '', category: '' })
  const [showFilters, setShowFilters] = useState(false)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [existingImage, setExistingImage] = useState('')
  const [formData, setFormData] = useState(emptyHeroForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const totalPages = Math.max(Number(pagination.totalPages) || 1, 1)
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1)

  const fetchHeroList = useCallback(async () => {
    try {
      setLoading(true)
      const params = { page, limit, search: debouncedSearch }
      if (filters.category && filters.category !== 'all') {
        params.category = filters.category
      }
      if (filters.status !== '') {
        params.status = filters.status
      }
      const res = await api.get(AMARA_HERO_ENDPOINTS.GET_LIST, { params })
      const data = res.data?.data || []
      const pg = res.data?.pagination || {}
      setRows(Array.isArray(data) ? data : [])
      setPagination({
        page: Number(pg.page || page),
        totalPages: Number(pg.totalPages || 1),
        total: Number(pg.total || 0),
        limit: Number(pg.limit || limit)
      })
    } catch (err) {
      setRows([])
      if (!err.isToastShown) {
        toast.error(err.response?.data?.message || 'Failed to load Amara Hero records')
      }
    } finally {
      setLoading(false)
    }
  }, [page, limit, debouncedSearch, filters])

  useEffect(() => {
    fetchHeroList()
  }, [fetchHeroList])

  const openCreate = () => {
    setSelected(null)
    setExistingImage('')
    setFormData(emptyHeroForm)
    setFieldErrors({})
    setIsModalOpen(true)
  }

  const openEdit = (row) => {
    setSelected(row)
    setExistingImage(row.image || '')
    setFormData({
      title: row.title || '',
      category: row.category ? String(row.category).trim().toLowerCase() : '',
      description: row.description || '',
      image: null,
      remove_image: false,
      status: Number(row.status ?? 1)
    })
    setFieldErrors({})
    setIsModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()

    const errors = {}
    if (!formData.title?.trim()) {
      errors.title = 'Title is required'
    }
    if (!formData.category) {
      errors.category = 'Category is required'
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setSaving(true)
    try {
      const payload = new FormData()
      payload.append('title', formData.title.trim())
      payload.append('category', formData.category)
      payload.append('description', formData.description || '')
      payload.append('status', String(Number(formData.status ?? 1)))

      if (formData.image instanceof File) {
        payload.append('image', formData.image)
      } else if (formData.remove_image) {
        payload.append('remove_image', 'true')
      }

      if (selected) {
        const res = await api.put(AMARA_HERO_ENDPOINTS.UPDATE(selected._id || selected.id), payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        toast.success(res.data?.message || 'Amara Hero updated successfully')
      } else {
        const res = await api.post(AMARA_HERO_ENDPOINTS.CREATE, payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        toast.success(res.data?.message || 'Amara Hero added successfully')
      }

      setIsModalOpen(false)
      setSelected(null)
      await fetchHeroList()
    } catch (err) {
      if (!err.isToastShown && !err.response?.data?.message) {
        toast.error('Failed to save Amara Hero record')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (row) => {
    const id = row?._id || row?.id
    if (!id) return
    if (!await confirm(`Delete "${row.title || 'this record'}"?`)) return

    try {
      await api.delete(AMARA_HERO_ENDPOINTS.DELETE(id))
      toast.success('Amara Hero deleted successfully')
      await fetchHeroList()
    } catch (err) {
      if (!err.isToastShown && !err.response?.data?.message) {
        toast.error('Failed to delete Amara Hero record')
      }
    }
  }

  const handleToggleStatus = async (row) => {
    const id = row?._id || row?.id
    if (!id) return
    const nextStatus = Number(row.status ?? 1) === 1 ? 0 : 1
    try {
      await api.put(AMARA_HERO_ENDPOINTS.UPDATE(id), { status: nextStatus })
      toast.success('Status updated successfully')
      await fetchHeroList()
    } catch (err) {
      if (!err.isToastShown && !err.response?.data?.message) {
        toast.error('Failed to update status')
      }
    }
  }

  return (
    <div className="space-y-6 text-text">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Amara Hero</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Manage community heroes across Samajik, Rajkiy, Shashnik, Business, and Farmer categories
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <SearchInput
            placeholder="Search amara hero..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            onClear={() => {
              setSearch('')
              setPage(1)
            }}
          />

          <FilterPopover
            isOpen={showFilters}
            onToggle={() => {
              setDraftFilters(filters)
              setShowFilters(!showFilters)
            }}
            onClose={() => setShowFilters(false)}
            activeCount={(filters.status !== '' ? 1 : 0) + (filters.category && filters.category !== 'all' ? 1 : 0)}
            onClear={() => {
              const empty = { status: '', category: '' }
              setDraftFilters(empty)
              setFilters(empty)
              setPage(1)
              setShowFilters(false)
            }}
            onApply={() => {
              setFilters(draftFilters)
              setPage(1)
              setShowFilters(false)
            }}
          >
            <div className="space-y-3">
              <Select
                label="Category"
                value={draftFilters.category}
                onChange={(val) => setDraftFilters((curr) => ({ ...curr, category: val }))}
                placeholder="Select Category"
                searchable={false}
                options={[
                  { label: 'All', value: 'all' },
                  ...HERO_CATEGORIES
                ]}
              />
              <Select
                label="Status"
                value={draftFilters.status}
                onChange={(val) => setDraftFilters((curr) => ({ ...curr, status: val }))}
                placeholder="All Status"
                searchable={false}
                options={[
                  { label: 'All Status', value: '' },
                  { label: 'Active', value: '1' },
                  { label: 'Inactive', value: '0' }
                ]}
              />
            </div>
          </FilterPopover>

          {(!permissions.canAdd && !permissions.isSuperAdmin) ? null : (
            <Button
              onClick={openCreate}
              variant="primary"
              icon={<Plus className="w-4 h-4" />}
              className="whitespace-nowrap"
            >
              Add Amara Hero
            </Button>
          )}
        </div>
      </div>

      <Table
        columns={[
          {
            header: 'Image',
            key: 'image',
            render: (row) =>
              row.image ? (
                <img
                  src={assetUrl(row.image)}
                  alt={row.title || 'Amara Hero'}
                  className="h-12 w-16 rounded-lg object-cover border border-border"
                />
              ) : (
                <div className="h-12 w-16 rounded-lg border border-border/60 bg-surface-secondary flex items-center justify-center">
                  <ImageOff className="h-5 w-5 text-text-secondary/40" />
                </div>
              )
          },
          {
            header: 'Title',
            key: 'title',
            render: (row) => {
              const plainDesc = stripHtml(row.description)
              return (
                <div className="max-w-md">
                  <div className="font-semibold text-text">{row.title || '-'}</div>
                  <div className="text-text-secondary text-sm line-clamp-2 mt-0.5">
                    {plainDesc || '-'}
                  </div>
                </div>
              )
            }
          },
          {
            header: 'Category',
            key: 'category',
            render: (row) => (
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getCategoryBadgeClass(
                  row.category
                )}`}
              >
                {getCategoryLabel(row.category)}
              </span>
            )
          },
          {
            header: 'Status',
            key: 'status',
            render: (row) => (
              <div className="flex items-center">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={Number(row.status ?? 1) === 1}
                    onChange={() => handleToggleStatus(row)}
                  />
                  <div className="w-9 h-5 bg-surface-secondary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
              </div>
            )
          },
          {
            header: 'Actions',
            key: 'actions',
            align: 'left',
            render: (row) => (
              <div className="flex items-center justify-start gap-2">
                {(!permissions.canEdit && !permissions.isSuperAdmin) ? null : (
                  <button
                    type="button"
                    onClick={() => openEdit(row)}
                    className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl transition-all cursor-pointer"
                    title="Edit"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
                {(!permissions.canDelete && !permissions.isSuperAdmin) ? null : (
                  <button
                    type="button"
                    onClick={() => handleDelete(row)}
                    className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl transition-all cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )
          }
        ]}
        data={rows}
        keyField="id"
        loading={loading}
        emptyState={{
          icon: Award,
          title: 'No Amara Hero records found',
          description: 'Add a new Amara Hero entry with title, category, description, and image',
          actionLabel: (!permissions.canAdd && !permissions.isSuperAdmin) ? undefined : 'Add Amara Hero',
          onAction: (!permissions.canAdd && !permissions.isSuperAdmin) ? undefined : openCreate
        }}
        pagination={{
          currentPage: page,
          totalPages: pagination.totalPages,
          total: pagination.total,
          pageNumbers,
          loading,
          onPageChange: setPage,
          limit,
          onLimitChange: (newLimit) => {
            setLimit(newLimit)
            setPage(1)
          }
        }}
      />

      <Modal
        isOpen={isModalOpen}
        maxWidth="max-w-3xl"
        title={selected ? 'Edit Amara Hero' : 'Add Amara Hero'}
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleSave} noValidate className="space-y-4 text-text">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
            <Input
              label="Title"
              required
              placeholder="Enter title"
              value={formData.title}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, title: e.target.value }))
                if (fieldErrors.title) setFieldErrors((prev) => ({ ...prev, title: null }))
              }}
              disabled={saving}
              error={fieldErrors.title}
            />

            <Select
              label="Category"
              required
              placeholder="Select Category"
              searchable={false}
              value={formData.category}
              options={HERO_CATEGORIES}
              disabled={saving}
              error={fieldErrors.category}
              onChange={(val) => {
                setFormData((prev) => ({ ...prev, category: val }))
                if (fieldErrors.category) setFieldErrors((prev) => ({ ...prev, category: null }))
              }}
            />

            <Switch
              label="Status"
              checked={Number(formData.status ?? 1) === 1}
              onChange={(val) => setFormData((prev) => ({ ...prev, status: val ? 1 : 0 }))}
              disabled={saving}
              activeLabel="Active"
              inactiveLabel="Inactive"
            />
          </div>

          <CKEditorField
            label="Description"
            value={formData.description}
            placeholder="Write Amara Hero description..."
            disabled={saving}
            error={fieldErrors.description}
            minHeight="200px"
            onChange={(html) => {
              setFormData((prev) => ({ ...prev, description: html }))
              if (fieldErrors.description) setFieldErrors((prev) => ({ ...prev, description: null }))
            }}
          />

          <div>
            <label className="block text-sm font-semibold text-text-secondary mb-1.5">Image</label>
            <FileDropzone
              accept="image/*"
              className="min-h-[175px]"
              onFilesSelected={(files) =>
                setFormData((prev) => ({ ...prev, image: files[0] || null, remove_image: false }))
              }
              disabled={saving}
              label="Click or Drag Hero Image"
              previews={[
                ...(existingImage && !formData.remove_image
                  ? [
                      {
                        url: assetUrl(existingImage),
                        onRemove: () => setFormData((prev) => ({ ...prev, remove_image: true }))
                      }
                    ]
                  : []),
                ...(formData.image instanceof File
                  ? [
                      {
                        url: URL.createObjectURL(formData.image),
                        onRemove: () =>
                          setFormData((prev) => ({ ...prev, image: null, remove_image: false }))
                      }
                    ]
                  : [])
              ]}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={saving} disabled={saving}>
              {saving ? 'Saving...' : selected ? 'Update' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
