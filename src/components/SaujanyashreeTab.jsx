import React, { useCallback, useEffect, useState } from 'react'
import { Edit2, Image as ImageIcon, Plus, Trash2 } from 'lucide-react'
import api, { assetUrl } from '../lib/api'
import { SAUJANYASHREE_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import { toast } from '../lib/toast'
import Modal from './Modal'
import Button from './common/Button'
import FileDropzone from './common/FileDropzone'
import ImagePreviewModal from './common/ImagePreviewModal'
import Loader from './common/Loader'

export default function SaujanyashreeTab() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 24 })

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [existingImage, setExistingImage] = useState('')
  const [selectedFiles, setSelectedFiles] = useState([])
  const [fileError, setFileError] = useState('')
  const [saving, setSaving] = useState(false)
  const [previewUrl, setPreviewUrl] = useState(null)

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(SAUJANYASHREE_ENDPOINTS.GET_LIST, {
        params: { page, limit: 24 }
      })
      const data = res.data?.data || []
      const pg = res.data?.pagination || {}
      setItems(Array.isArray(data) ? data : [])
      setPagination({
        page: Number(pg.page || page),
        totalPages: Number(pg.totalPages || 1),
        total: Number(pg.total || 0),
        limit: Number(pg.limit || 24)
      })
    } catch (err) {
      setItems([])
      if (!err.isToastShown) {
        toast.error(err.response?.data?.message || 'Failed to load Saujanyashree images')
      }
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  const openCreate = () => {
    setSelected(null)
    setExistingImage('')
    setSelectedFiles([])
    setFileError('')
    setIsModalOpen(true)
  }

  const openEdit = (item) => {
    setSelected(item)
    setExistingImage(item.image || '')
    setSelectedFiles([])
    setFileError('')
    setIsModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()

    if (!selected && selectedFiles.length === 0) {
      setFileError('Please select at least one image')
      return
    }
    if (selected && selectedFiles.length === 0 && !existingImage) {
      setFileError('Please select an image')
      return
    }

    setFileError('')
    setSaving(true)
    try {
      const payload = new FormData()

      if (selected) {
        if (selectedFiles[0]) {
          payload.append('image', selectedFiles[0])
        } else {
          payload.append('image', existingImage)
        }
        const res = await api.put(SAUJANYASHREE_ENDPOINTS.UPDATE(selected._id || selected.id), payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        toast.success(res.data?.message || 'Saujanyashree image updated successfully')
      } else {
        selectedFiles.forEach((file) => {
          payload.append('images', file)
        })
        const res = await api.post(SAUJANYASHREE_ENDPOINTS.CREATE, payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        toast.success(res.data?.message || 'Saujanyashree image uploaded successfully')
      }

      setIsModalOpen(false)
      setSelected(null)
      setSelectedFiles([])
      await fetchItems()
    } catch (err) {
      if (!err.isToastShown && !err.response?.data?.message) {
        toast.error('Failed to save Saujanyashree image')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (item) => {
    const id = item?._id || item?.id
    if (!id) return
    const nextStatus = Number(item.status ?? 1) === 1 ? 0 : 1
    try {
      await api.put(SAUJANYASHREE_ENDPOINTS.UPDATE(id), { status: nextStatus })
      toast.success('Status updated successfully')
      await fetchItems()
    } catch (err) {
      if (!err.isToastShown && !err.response?.data?.message) {
        toast.error('Failed to update status')
      }
    }
  }

  const handleDelete = async (item) => {
    const id = item?._id || item?.id
    if (!id) return
    if (!await confirm('Delete this Saujanyashree image?')) return

    try {
      await api.delete(SAUJANYASHREE_ENDPOINTS.DELETE(id))
      toast.success('Saujanyashree image deleted successfully')
      await fetchItems()
    } catch (err) {
      if (!err.isToastShown && !err.response?.data?.message) {
        toast.error('Failed to delete Saujanyashree image')
      }
    }
  }

  const totalPages = Math.max(Number(pagination.totalPages) || 1, 1)

  return (
    <div className="space-y-5 text-text">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text tracking-tight">Saujanyashree</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Upload and manage Saujanyashree images
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={openCreate}
          icon={<Plus className="w-4 h-4" />}
          className="whitespace-nowrap self-start sm:self-auto"
        >
          Add Image
        </Button>
      </div>

      {loading ? (
        <div className="py-16">
          <Loader text="Loading Saujanyashree images..." />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
            <ImageIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-text">No Saujanyashree images uploaded</h3>
          <p className="text-xs text-text-secondary max-w-sm mx-auto">
            Upload Saujanyashree images to display in the application.
          </p>
          <Button type="button" variant="primary" onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
            Upload Image
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((item) => {
            const imgSrc = assetUrl(item.image)
            const isActive = Number(item.status ?? 1) === 1
            return (
              <div
                key={item._id || item.id}
                className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs flex flex-col group"
              >
                <div
                  className="aspect-[4/3] bg-surface-secondary overflow-hidden cursor-zoom-in relative"
                  onClick={() => imgSrc && setPreviewUrl(imgSrc)}
                >
                  <img
                    src={imgSrc}
                    alt="Saujanyashree"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="p-3 flex items-center justify-between gap-2 border-t border-border">
                  <label className="relative inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={isActive}
                      onChange={() => handleToggleStatus(item)}
                    />
                    <div className="w-9 h-5 bg-surface-secondary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                    <span className="text-xs font-medium text-text-secondary">
                      {isActive ? 'Active' : 'Inactive'}
                    </span>
                  </label>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl transition-all cursor-pointer"
                      title="Edit Image"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl transition-all cursor-pointer"
                      title="Delete Image"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-xs font-semibold text-text-secondary px-2">
            Page {page} of {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        maxWidth="max-w-xl"
        title={selected ? 'Edit Saujanyashree Image' : 'Add Saujanyashree Image'}
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleSave} noValidate className="space-y-4 text-text">
          <div>
            <label className="block text-sm font-semibold text-text-secondary mb-1.5">
              Image <span className="text-red-500">*</span>
            </label>
            <FileDropzone
              accept="image/*"
              multiple={!selected}
              className="min-h-[200px]"
              error={fileError}
              disabled={saving}
              label={selected ? 'Click or Drag Image to Replace' : 'Click or Drag Image(s) to Upload'}
              onFilesSelected={(files) => {
                setFileError('')
                if (selected) {
                  setSelectedFiles(files.slice(0, 1))
                } else {
                  setSelectedFiles((prev) => [...prev, ...files])
                }
              }}
              previews={[
                ...(existingImage && selectedFiles.length === 0
                  ? [
                      {
                        url: assetUrl(existingImage),
                        onRemove: () => setExistingImage('')
                      }
                    ]
                  : []),
                ...selectedFiles.map((file, idx) => ({
                  url: URL.createObjectURL(file),
                  onRemove: () =>
                    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))
                }))
              ]}
            />
            {fileError && (
              <p className="text-xs text-red-500 font-medium mt-1.5">{fileError}</p>
            )}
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
              {saving ? 'Uploading...' : selected ? 'Update' : 'Upload'}
            </Button>
          </div>
        </form>
      </Modal>

      <ImagePreviewModal
        isOpen={Boolean(previewUrl)}
        imageUrl={previewUrl}
        onClose={() => setPreviewUrl(null)}
      />
    </div>
  )
}
