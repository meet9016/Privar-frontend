import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Edit2, ImageOff, Landmark, MapPin, Plus, Trash2 } from 'lucide-react'
import api, { assetUrl } from '../lib/api'
import { MANDIR_ENDPOINTS, MASTER_ENDPOINTS } from '../utils/endpoints'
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

const stripHtml = (html = '') => {
  if (!html) return ''
  return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

const emptyMandirForm = {
  title: '',
  description: '',
  image: null,
  remove_image: false,
  state_id: '',
  state_name: '',
  district_id: '',
  district_name: '',
  city_id: '',
  city_name: '',
  status: 1
}

export default function Mandir() {
  const permissions = usePermissions('mandir')
  const [rows, setRows] = useState([])
  const [limit, setLimit] = useState(15)
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 15 })
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 400)

  // Master data: State, District, City
  const [states, setStates] = useState([])
  const [districts, setDistricts] = useState([])
  const [cities, setCities] = useState([])

  // List filters
  const [filters, setFilters] = useState({ status: '', state_id: '', district_id: '', city_id: '' })
  const [draftFilters, setDraftFilters] = useState({ status: '', state_id: '', district_id: '', city_id: '' })
  const [showFilters, setShowFilters] = useState(false)

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [existingImage, setExistingImage] = useState('')
  const [formData, setFormData] = useState(emptyMandirForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const totalPages = Math.max(Number(pagination.totalPages) || 1, 1)
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1)

  // Load State, District, City from Master module
  useEffect(() => {
    const fetchLocationMasters = async () => {
      const [sRes, dRes, cRes] = await Promise.allSettled([
        api.get(`${MASTER_ENDPOINTS.STATE}?limit=1000`),
        api.get(`${MASTER_ENDPOINTS.DISTRICT}?limit=1000`),
        api.get(`${MASTER_ENDPOINTS.CITY}?limit=1000`)
      ])
      if (sRes.status === 'fulfilled') {
        const sList = sRes.value.data?.data || sRes.value.data || []
        setStates(Array.isArray(sList) ? sList : [])
      }
      if (dRes.status === 'fulfilled') {
        const dList = dRes.value.data?.data || dRes.value.data || []
        setDistricts(Array.isArray(dList) ? dList : [])
      }
      if (cRes.status === 'fulfilled') {
        const cList = cRes.value.data?.data || cRes.value.data || []
        setCities(Array.isArray(cList) ? cList : [])
      }
    }
    fetchLocationMasters()
  }, [])

  const fetchMandirList = useCallback(async () => {
    try {
      setLoading(true)
      const params = { page, limit, search: debouncedSearch }
      if (filters.status !== '') params.status = filters.status
      if (filters.state_id) params.state_id = filters.state_id
      if (filters.district_id) params.district_id = filters.district_id
      if (filters.city_id) params.city_id = filters.city_id

      const res = await api.get(MANDIR_ENDPOINTS.GET_LIST, { params })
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
        toast.error(err.response?.data?.message || 'Failed to load Mandir records')
      }
    } finally {
      setLoading(false)
    }
  }, [page, limit, debouncedSearch, filters])

  useEffect(() => {
    fetchMandirList()
  }, [fetchMandirList])

  // Helper to filter districts by state
  const getFilteredDistricts = useCallback(
    (stateId, currentDistrictId = '') => {
      if (!stateId) return districts
      const sObj = states.find((s) => String(s._id || s.id) === String(stateId))
      const sId = String(stateId).trim().toLowerCase()
      const sName = String(sObj?.name || sObj?.state || '').trim().toLowerCase()
      return districts.filter((d) => {
        if (currentDistrictId && String(d._id || d.id) === String(currentDistrictId)) return true
        const dParent = String(d.state_id || d.parent_id || '').trim().toLowerCase()
        if (!dParent) return true
        return dParent === sId || (sName && dParent === sName)
      })
    },
    [districts, states]
  )

  // Helper to filter cities by district / state
  const getFilteredCities = useCallback(
    (districtId, stateId, currentCityId = '') => {
      if (!districtId && !stateId) return cities
      const dObj = districts.find((d) => String(d._id || d.id) === String(districtId))
      const sObj = states.find((s) => String(s._id || s.id) === String(stateId))
      const dId = String(districtId || '').trim().toLowerCase()
      const dName = String(dObj?.name || dObj?.district || '').trim().toLowerCase()
      const sId = String(stateId || '').trim().toLowerCase()
      const sName = String(sObj?.name || sObj?.state || '').trim().toLowerCase()
      return cities.filter((c) => {
        if (currentCityId && String(c._id || c.id) === String(currentCityId)) return true
        const cParent = String(c.district_id || c.parent_id || c.state_id || '').trim().toLowerCase()
        if (!cParent) return true
        if (dId && (cParent === dId || (dName && cParent === dName))) return true
        if (sId && (cParent === sId || (sName && cParent === sName))) return true
        return false
      })
    },
    [cities, districts, states]
  )

  const stateOptions = useMemo(
    () =>
      states.map((s) => ({
        label: s.name || s.state || '',
        value: String(s._id || s.id)
      })),
    [states]
  )

  const formDistrictOptions = useMemo(
    () =>
      getFilteredDistricts(formData.state_id, formData.district_id).map((d) => ({
        label: d.name || d.district || '',
        value: String(d._id || d.id)
      })),
    [getFilteredDistricts, formData.state_id, formData.district_id]
  )

  const formCityOptions = useMemo(
    () =>
      getFilteredCities(formData.district_id, formData.state_id, formData.city_id).map((c) => ({
        label: c.name || c.city || '',
        value: String(c._id || c.id)
      })),
    [getFilteredCities, formData.district_id, formData.state_id, formData.city_id]
  )

  const filterDistrictOptions = useMemo(
    () =>
      getFilteredDistricts(draftFilters.state_id, draftFilters.district_id).map((d) => ({
        label: d.name || d.district || '',
        value: String(d._id || d.id)
      })),
    [getFilteredDistricts, draftFilters.state_id, draftFilters.district_id]
  )

  const filterCityOptions = useMemo(
    () =>
      getFilteredCities(draftFilters.district_id, draftFilters.state_id, draftFilters.city_id).map((c) => ({
        label: c.name || c.city || '',
        value: String(c._id || c.id)
      })),
    [getFilteredCities, draftFilters.district_id, draftFilters.state_id, draftFilters.city_id]
  )

  const openCreate = () => {
    setSelected(null)
    setExistingImage('')
    setFormData(emptyMandirForm)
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
      state_id: row.state_id || '',
      state_name: row.state_name || '',
      district_id: row.district_id || '',
      district_name: row.district_name || '',
      city_id: row.city_id || '',
      city_name: row.city_name || '',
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
    if (!formData.state_id) {
      errors.state_id = 'State is required'
    }
    if (!formData.district_id) {
      errors.district_id = 'District is required'
    }
    if (!formData.city_id) {
      errors.city_id = 'City is required'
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
      payload.append('state_id', formData.state_id || '')
      payload.append('state_name', formData.state_name || '')
      payload.append('district_id', formData.district_id || '')
      payload.append('district_name', formData.district_name || '')
      payload.append('city_id', formData.city_id || '')
      payload.append('city_name', formData.city_name || '')
      payload.append('status', String(Number(formData.status ?? 1)))

      if (formData.image instanceof File) {
        payload.append('image', formData.image)
      } else if (formData.remove_image) {
        payload.append('remove_image', 'true')
      }

      if (selected) {
        const res = await api.put(MANDIR_ENDPOINTS.UPDATE(selected._id || selected.id), payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        toast.success(res.data?.message || 'Mandir updated successfully')
      } else {
        const res = await api.post(MANDIR_ENDPOINTS.CREATE, payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        toast.success(res.data?.message || 'Mandir added successfully')
      }

      setIsModalOpen(false)
      setSelected(null)
      await fetchMandirList()
    } catch (err) {
      if (!err.isToastShown && !err.response?.data?.message) {
        toast.error('Failed to save Mandir record')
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
      await api.delete(MANDIR_ENDPOINTS.DELETE(id))
      toast.success('Mandir deleted successfully')
      await fetchMandirList()
    } catch (err) {
      if (!err.isToastShown && !err.response?.data?.message) {
        toast.error('Failed to delete Mandir record')
      }
    }
  }

  const handleToggleStatus = async (row) => {
    const id = row?._id || row?.id
    if (!id) return
    const nextStatus = Number(row.status ?? 1) === 1 ? 0 : 1
    try {
      await api.put(MANDIR_ENDPOINTS.UPDATE(id), { status: nextStatus })
      toast.success('Status updated successfully')
      await fetchMandirList()
    } catch (err) {
      if (!err.isToastShown && !err.response?.data?.message) {
        toast.error('Failed to update status')
      }
    }
  }

  const activeFilterCount = [filters.status !== '', filters.state_id, filters.district_id, filters.city_id].filter(Boolean).length

  return (
    <div className="space-y-6 text-text">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Mandir</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Manage Mandirs by State, District, and City
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <SearchInput
            placeholder="Search mandir..."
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
            activeCount={activeFilterCount}
            onClear={() => {
              const empty = { status: '', state_id: '', district_id: '', city_id: '' }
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
                label="State"
                value={draftFilters.state_id}
                onChange={(val) =>
                  setDraftFilters((curr) => ({ ...curr, state_id: val, district_id: '', city_id: '' }))
                }
                placeholder="All States"
                options={[{ label: 'All States', value: '' }, ...stateOptions]}
              />
              <Select
                label="District"
                value={draftFilters.district_id}
                onChange={(val) =>
                  setDraftFilters((curr) => ({ ...curr, district_id: val, city_id: '' }))
                }
                placeholder="All Districts"
                options={[{ label: 'All Districts', value: '' }, ...filterDistrictOptions]}
              />
              <Select
                label="City"
                value={draftFilters.city_id}
                onChange={(val) => setDraftFilters((curr) => ({ ...curr, city_id: val }))}
                placeholder="All Cities"
                options={[{ label: 'All Cities', value: '' }, ...filterCityOptions]}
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
              Add Mandir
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
                  alt={row.title || 'Mandir'}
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
            header: 'Location (State / District / City)',
            key: 'location',
            render: (row) => {
              const parts = [row.city_name, row.district_name, row.state_name].filter(Boolean)
              return (
                <div className="flex items-start gap-1.5 text-xs text-text-secondary max-w-xs">
                  <MapPin className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                  <span>{parts.length > 0 ? parts.join(', ') : '-'}</span>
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
          icon: Landmark,
          title: 'No Mandir records found',
          description: 'Add a new Mandir with title, description, image, and location',
          actionLabel: (!permissions.canAdd && !permissions.isSuperAdmin) ? undefined : 'Add Mandir',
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
        title={selected ? 'Edit Mandir' : 'Add Mandir'}
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleSave} noValidate className="space-y-4 text-text">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
            <div className="sm:col-span-2">
              <Input
                label="Title"
                required
                placeholder="Enter Mandir title"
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

          {/* State, District, City (from Masters module) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
            <Select
              label="State"
              required
              placeholder="Select State"
              value={formData.state_id}
              options={stateOptions}
              disabled={saving}
              error={fieldErrors.state_id}
              onChange={(val) => {
                const sObj = states.find((s) => String(s._id || s.id) === String(val))
                setFormData((prev) => ({
                  ...prev,
                  state_id: val,
                  state_name: sObj?.name || sObj?.state || '',
                  district_id: '',
                  district_name: '',
                  city_id: '',
                  city_name: ''
                }))
                if (fieldErrors.state_id) setFieldErrors((prev) => ({ ...prev, state_id: null }))
              }}
            />

            <Select
              label="District"
              required
              placeholder="Select District"
              value={formData.district_id}
              options={formDistrictOptions}
              disabled={saving}
              error={fieldErrors.district_id}
              onChange={(val) => {
                const dObj = districts.find((d) => String(d._id || d.id) === String(val))
                setFormData((prev) => ({
                  ...prev,
                  district_id: val,
                  district_name: dObj?.name || dObj?.district || '',
                  city_id: '',
                  city_name: ''
                }))
                if (fieldErrors.district_id) setFieldErrors((prev) => ({ ...prev, district_id: null }))
              }}
            />

            <Select
              label="City"
              required
              placeholder="Select City"
              value={formData.city_id}
              options={formCityOptions}
              disabled={saving}
              error={fieldErrors.city_id}
              onChange={(val) => {
                const cObj = cities.find((c) => String(c._id || c.id) === String(val))
                setFormData((prev) => ({
                  ...prev,
                  city_id: val,
                  city_name: cObj?.name || cObj?.city || ''
                }))
                if (fieldErrors.city_id) setFieldErrors((prev) => ({ ...prev, city_id: null }))
              }}
            />
          </div>

          <CKEditorField
            label="Description"
            value={formData.description}
            placeholder="Write Mandir description..."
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
              label="Click or Drag Mandir Image"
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
