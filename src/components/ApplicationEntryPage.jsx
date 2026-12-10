import React, { useCallback, useEffect, useState } from 'react'
import { BookOpen, Edit2, ImageOff, Plus, Trash2 } from 'lucide-react'
import api, { assetUrl } from '../lib/api'
import { confirm } from '../lib/confirm'
import Modal from './Modal'
import FileDropzone from './common/FileDropzone'
import Input from './common/Input'
import Select from './common/Select'
import Button from './common/Button'
import Switch from './common/Switch'
import Table from './common/Table'
import SearchInput from './common/SearchInput'
import FilterPopover from './common/FilterPopover'
import CKEditorField from './common/CKEditorField'
import { toast } from '../lib/toast'
import useDebounce from '../hooks/useDebounce'
import usePermissions from '../hooks/usePermissions'

const stripHtml = (html = '') => {
  if (!html) return ''
  return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

const emptyEntryForm = {
  title: '',
  description: '',
  image: null,
  remove_image: false,
  status: 1
}

export default function ApplicationEntryPage({
  title = 'Module',
  subtitle = '',
  entityLabel = 'Record',
  permissionKey,
  endpoints,
  icon = BookOpen
}) {
  const permissions = usePermissions(permissionKey)
  const [rows, setRows] = useState([])
  const [limit, setLimit] = useState(15)
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 15 })
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 400)
  const [filters, setFilters] = useState({ status: '' })
  const [draftFilters, setDraftFilters] = useState({ status: '' })
  const [showFilters, setShowFilters] = useState(false)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [existingImage, setExistingImage] = useState('')
  const [formData, setFormData] = useState(emptyEntryForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const totalPages = Math.max(Number(pagination.totalPages) || 1, 1)
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1)

  const fetchList = useCallback(async () => {
    try {
      setLoading(true)
      const params = { page, limit, search: debouncedSearch }
      if (filters.status !== '') params.status = filters.status
      const res = await api.get(endpoints.GET_LIST, { params })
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
        toast.error(err.response?.data?.message || `Failed to load ${entityLabel} records`)
      }
    } finally {
      setLoading(false)
    }
  }, [page, limit, debouncedSearch, filters, endpoints.GET_LIST, entityLabel])

  useEffect(() => {
    fetchList()
  }, [fetchList])

  const openCreate = () => {
    setSelected(null)
    setExistingImage('')
    setFormData(emptyEntryForm)
    setFieldErrors({})
    setIsModalOpen(true)
  }

  const openEdit = (row) => {
    setSelected(row)
    setExistingImage(row.image || '')
    setFormData({
      title: row.title || '',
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
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setSaving(true)
    try {
      const payload = new FormData()
      payload.append('title', formData.title.trim())
      payload.append('description', formData.description || '')
      payload.append('status', String(Number(formData.status ?? 1)))

      if (formData.image instanceof File) {
        payload.append('image', formData.image)
      } else if (formData.remove_image) {
        payload.append('remove_image', 'true')
      }

      if (selected) {
        const res = await api.put(endpoints.UPDATE(selected._id || selected.id), payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        toast.success(res.data?.message || `${entityLabel} updated successfully`)
      } else {
        const res = await api.post(endpoints.CREATE, payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        toast.success(res.data?.message || `${entityLabel} added successfully`)
      }

      setIsModalOpen(false)
      setSelected(null)
      await fetchList()
    } catch (err) {
      if (!err.isToastShown && !err.response?.data?.message) {
        toast.error(`Failed to save ${entityLabel} record`)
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
      await api.delete(endpoints.DELETE(id))
      toast.success(`${entityLabel} deleted successfully`)
      await fetchList()
    } catch (err) {
      if (!err.isToastShown && !err.response?.data?.message) {
        toast.error(`Failed to delete ${entityLabel} record`)
      }
    }
  }

  const handleToggleStatus = async (row) => {
    const id = row?._id || row?.id
    if (!id) return
    const nextStatus = Number(row.status ?? 1) === 1 ? 0 : 1
    try {
      await api.put(endpoints.UPDATE(id), { status: nextStatus })
      toast.success('Status updated successfully')
      await fetchList()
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
          <h2 className="text-2xl font-bold text-text tracking-tight">{title}</h2>
          {subtitle && (
            <p className="text-sm text-text-secondary mt-0.5">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <SearchInput
            placeholder={`Search ${entityLabel.toLowerCase()}...`}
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
            activeCount={filters.status !== '' ? 1 : 0}
            onClear={() => {
              setDraftFilters({ status: '' })
              setFilters({ status: '' })
              setPage(1)
              setShowFilters(false)
            }}
            onApply={() => {
              setFilters(draftFilters)
              setPage(1)
              setShowFilters(false)
            }}
          >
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
          </FilterPopover>

          {(!permissions.canAdd && !permissions.isSuperAdmin) ? null : (
            <Button
              onClick={openCreate}
              variant="primary"
              icon={<Plus className="w-4 h-4" />}
              className="whitespace-nowrap"
            >
              Add {entityLabel}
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
                  alt={row.title || entityLabel}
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
          icon,
          title: `No ${entityLabel} records found`,
          description: `Add a new ${entityLabel} entry with title, description, and image`,
          actionLabel: (!permissions.canAdd && !permissions.isSuperAdmin) ? undefined : `Add ${entityLabel}`,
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
        title={selected ? `Edit ${entityLabel}` : `Add ${entityLabel}`}
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleSave} noValidate className="space-y-4 text-text">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
            <div className="sm:col-span-2">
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
            </div>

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
            placeholder={`Write ${entityLabel} description...`}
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
              label={`Click or Drag ${entityLabel} Image`}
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
