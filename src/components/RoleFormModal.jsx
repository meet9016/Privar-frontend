import React, { useEffect, useMemo, useState } from 'react'
import { Building2, MapPin, Plus, Trash2, Users } from 'lucide-react'
import api from '../lib/api'
import { MEMBER_ENDPOINTS, ROLES_ENDPOINTS } from '../utils/endpoints'
import { buildPermissionGroups, unwrapApiData } from '../lib/roles'
import Modal from './Modal'
import Input from './common/Input'
import Select from './common/Select'
import Button from './common/Button'
import Checkbox from './common/Checkbox'
import { toast } from '../lib/toast'

export const TRUST_TEAM_OPTIONS = [
  'મુખ્ય ટીમ',
  'યુવા ટીમ',
  'મહિલા ટીમ',
  'વડીલ માર્ગદર્શન ટીમ',
  'અન્ય ટીમ'
]

export const TRUST_DESIGNATION_OPTIONS = [
  'પ્રમુખ',
  'ઉપપ્રમુખ',
  'મહામંત્રી',
  'સહમંત્રી',
  'મંત્રી',
  'સંગઠન મંત્રી',
  'સલાહકાર',
  'ખજાનચી',
  'કારોબારી સભ્ય',
  'સભ્ય'
]

export const emptyRoleForm = {
  name: '',
  description: '',
  status: 1,
  permissions: [],
  role_type: 'general',
  is_trust_role: false,
  village_id: '',
  village_name: '',
  team: '',
  team_name: '',
  designation: '',
  designations: [],
  members: []
}

export default function RoleFormModal({
  isOpen,
  onClose,
  onSaved,
  initialRole = null,
  defaultRoleType = 'general',
  presetData = null,
  permissionConfig: permissionConfigProp = null,
  villages: villagesProp = null,
  directoryMembers: directoryMembersProp = null,
  zIndexClass = 'z-50'
}) {
  const [formData, setFormData] = useState(emptyRoleForm)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const [localPermissionConfig, setLocalPermissionConfig] = useState({ actions: [], modules: [] })
  const [localVillages, setLocalVillages] = useState([])
  const [localDirectoryMembers, setLocalDirectoryMembers] = useState([])

  const permissionConfig = permissionConfigProp || localPermissionConfig
  const villages = villagesProp || localVillages
  const directoryMembers = directoryMembersProp || localDirectoryMembers

  useEffect(() => {
    if (!isOpen) return

    setFormError('')
    setFieldErrors({})

    if (initialRole) {
      const roleType = initialRole.role_type || (initialRole.is_trust_role ? 'trust' : 'general')
      const existingMembers = Array.isArray(initialRole.members)
        ? initialRole.members.map((m, idx) => ({
          id: m._id || `${Date.now()}_${idx}`,
          designation: m.designation || '',
          user_id: m.user_id || '',
          member_id: m.member_id || '',
          name: m.name || '',
          mobile: m.mobile || ''
        }))
        : []
      setFormData({
        name: initialRole.name || '',
        description: initialRole.description || '',
        status: Number(initialRole.status ?? 1),
        permissions: Array.isArray(initialRole.permissions) ? initialRole.permissions : [],
        role_type: roleType,
        is_trust_role: roleType === 'trust',
        village_id: initialRole.village_id || '',
        village_name: initialRole.village_name || '',
        team: initialRole.team || initialRole.team_name || '',
        team_name: initialRole.team_name || initialRole.team || '',
        designation: initialRole.designation || '',
        designations: Array.isArray(initialRole.designations) ? initialRole.designations : [],
        members: existingMembers
      })
    } else if (presetData) {
      setFormData({
        ...emptyRoleForm,
        ...presetData
      })
    } else if (defaultRoleType === 'trust') {
      setFormData({
        ...emptyRoleForm,
        role_type: 'trust',
        is_trust_role: true,
        members: [{ id: Date.now(), designation: 'પ્રમુખ', user_id: '', member_id: '', name: '', mobile: '' }]
      })
    } else {
      setFormData({
        ...emptyRoleForm,
        role_type: 'general',
        is_trust_role: false
      })
    }
  }, [isOpen, initialRole, defaultRoleType, presetData])

  // Lazily load support data if parent didn't pass it
  useEffect(() => {
    if (!isOpen) return
    const effectiveRoleType = initialRole
      ? (initialRole.role_type || (initialRole.is_trust_role ? 'trust' : 'general'))
      : (presetData?.role_type || defaultRoleType)

    if (!permissionConfigProp && localPermissionConfig.modules.length === 0) {
      api.get(ROLES_ENDPOINTS.GET_PERMISSIONS, { skipErrorToast: true })
        .then((res) => {
          setLocalPermissionConfig(buildPermissionGroups(unwrapApiData(res, { actions: [], modules: [], permissions: [] })))
        })
        .catch(() => {})
    }

    if (effectiveRoleType === 'trust') {
      if (!villagesProp && localVillages.length === 0) {
        api.get(`${MEMBER_ENDPOINTS.MASTERS_VILLAGE}?limit=1000`, { skipErrorToast: true })
          .then((res) => {
            const vList = res.data?.data || res.data || []
            setLocalVillages(Array.isArray(vList) ? vList : [])
          })
          .catch(() => {})
      }
      if (!directoryMembersProp && localDirectoryMembers.length === 0) {
        api.get(`${MEMBER_ENDPOINTS.GET_MEMBERS}?limit=500`, { skipErrorToast: true })
          .then((res) => {
            const uList = res.data?.data || res.data || []
            setLocalDirectoryMembers(Array.isArray(uList) ? uList : [])
          })
          .catch(() => {})
      }
    }
  }, [
    isOpen,
    initialRole,
    defaultRoleType,
    presetData,
    permissionConfigProp,
    villagesProp,
    directoryMembersProp,
    localPermissionConfig.modules.length,
    localVillages.length,
    localDirectoryMembers.length
  ])

  const togglePermission = (keyOrKeys) => {
    setFormData((current) => {
      const keys = Array.isArray(keyOrKeys) ? keyOrKeys : [keyOrKeys]
      const exists = keys.every(k => current.permissions.includes(k))
      let nextPermissions = exists
        ? current.permissions.filter((item) => !keys.includes(item))
        : [...current.permissions, ...keys]

      // Auto-select List/View when Add, Edit, or Delete is selected
      if (!exists) {
        keys.forEach(k => {
          const parts = k.split('.')
          const moduleKey = parts[0]
          const action = parts[1]
          if (['add', 'edit', 'delete', 'create'].includes(action)) {
            const listKey = `${moduleKey}.list`
            const viewKey = `${moduleKey}.view`
            if (!nextPermissions.includes(listKey)) nextPermissions.push(listKey)
            if (!nextPermissions.includes(viewKey)) nextPermissions.push(viewKey)
          }
        })
      }

      return {
        ...current,
        permissions: [...new Set(nextPermissions)]
      }
    })
  }

  const toggleModule = (module) => {
    const keys = module.permissions.flatMap((permission) => permission.key)
    const hasAll = keys.every((key) => formData.permissions.includes(key))
    setFormData((current) => ({
      ...current,
      permissions: hasAll
        ? current.permissions.filter((key) => !keys.includes(key))
        : [...new Set([...current.permissions, ...keys])]
    }))
  }

  const selectablePermissions = useMemo(() => {
    return (permissionConfig.modules || [])
      .filter((m) => !['committee', 'roles'].includes(m.key))
      .flatMap((m) => m.permissions.flatMap((p) => p.key))
  }, [permissionConfig.modules])

  const isAllSelected = selectablePermissions.length > 0 && selectablePermissions.every((key) => formData.permissions.includes(key))
  const isSomeSelected = selectablePermissions.some((key) => formData.permissions.includes(key)) && !isAllSelected

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setFormData(prev => ({
        ...prev,
        permissions: prev.permissions.filter(k => !selectablePermissions.includes(k))
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        permissions: Array.from(new Set([...prev.permissions, ...selectablePermissions]))
      }))
    }
  }

  const villageOptions = useMemo(() => {
    const opts = villages.map((v) => ({
      label: v.name || v.village || '',
      value: String(v._id || v.id || v.name || '')
    })).filter((o) => o.label && o.value)
    if (!opts.some((o) => o.label === 'જીવાણા ગામ')) {
      opts.unshift({ label: 'જીવાણા ગામ', value: 'જીવાણા ગામ' })
    }
    if (formData.village_name && !opts.some((o) => o.value === formData.village_id || o.label === formData.village_name)) {
      opts.unshift({ label: formData.village_name, value: formData.village_id || formData.village_name })
    }
    return opts
  }, [villages, formData.village_id, formData.village_name])

  const directoryMemberOptions = useMemo(() => {
    return directoryMembers.map((u) => {
      const fullName = [u.first_name, u.middle_name, u.last_name].filter(Boolean).join(' ').trim() || u.name || 'Member'
      const phone = u.number || u.mobile || ''
      return {
        label: `${fullName}${phone ? ` (${phone})` : ''}`,
        value: String(u._id || u.id),
        name: fullName,
        mobile: phone,
        member_id: u.member_id || ''
      }
    })
  }, [directoryMembers])

  const handleSave = async (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (!formData.name.trim()) {
      setFieldErrors({ name: 'Role name is required' })
      return
    }
    setFormError('')
    setFieldErrors({})
    setSaving(true)
    try {
      const isTrustPayload = Boolean(formData.role_type === 'trust' || formData.is_trust_role)
      const cleanedMembers = isTrustPayload
        ? (formData.members || [])
          .map((m) => ({
            designation: String(m.designation || '').trim(),
            user_id: m.user_id || null,
            member_id: String(m.member_id || '').trim(),
            name: String(m.name || '').trim(),
            mobile: String(m.mobile || '').trim()
          }))
          .filter((m) => m.designation || m.name || m.mobile || m.user_id)
        : []

      const payload = {
        ...formData,
        role_type: isTrustPayload ? 'trust' : 'general',
        is_trust_role: isTrustPayload,
        team: isTrustPayload ? (formData.team || formData.team_name || '') : '',
        team_name: isTrustPayload ? (formData.team_name || formData.team || '') : '',
        members: cleanedMembers,
        designations: [...new Set(cleanedMembers.map((m) => m.designation).filter(Boolean))]
      }
      const res = initialRole
        ? await api.put(ROLES_ENDPOINTS.UPDATE_ROLE(initialRole.id), payload)
        : await api.post(ROLES_ENDPOINTS.CREATE_ROLE, payload)

      const savedRole = res?.data?.data || res?.data || null
      toast.success(payload.role_type === 'trust' ? 'Trust Role saved successfully' : 'Role saved successfully')
      if (onSaved) {
        await onSaved(savedRole, payload)
      }
      onClose()
    } catch (err) {
      if (!err.response?.data?.message) toast.error('Failed to save role')
    } finally {
      setSaving(false)
    }
  }

  const permissionGridStyle = {
    gridTemplateColumns: `minmax(150px, 1fr) repeat(${(permissionConfig.actions || []).length}, minmax(64px, 72px))`
  }

  return (
    <Modal
      isOpen={isOpen}
      maxWidth="max-w-4xl"
      zIndexClass={zIndexClass}
      title={initialRole ? (formData.role_type === 'trust' ? 'Edit Trust Role' : 'Edit Role') : (formData.role_type === 'trust' ? 'Add Trust Role' : 'Add Role')}
      onClose={onClose}
    >
      <form onSubmit={handleSave} className="text-text relative flex flex-col" style={{ maxHeight: 'calc(92vh - 80px)' }}>
        {formError && (
          <div className="bg-error-bg border border-error-border text-error-text px-3 py-2 rounded-xl text-xs mb-2">{formError}</div>
        )}
        {/* Sticky Role Name, Description, Status Row */}
        <div className="sticky top-0 z-20 bg-surface pb-3 pt-0 border-b border-border shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              label="Role Name"
              required
              placeholder="Enter Role Name"
              value={formData.name}
              onChange={(e) => {
                const val = e.target.value.replace(/[^a-zA-Z\u0A80-\u0AFF\s]/g, '')
                setFormData(prev => ({ ...prev, name: val }))
                if (val.trim()) setFieldErrors(prev => ({ ...prev, name: null }))
              }}
              disabled={saving}
              error={fieldErrors.name}
            />
            <Input
              label="Description"
              placeholder="Short role description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              disabled={saving}
            />
            <Select
              label="Status"
              placement="down"
              value={formData.status}
              onChange={(val) => setFormData({ ...formData, status: val })}
              disabled={saving}
              options={[
                { label: 'Active', value: 1 },
                { label: 'Inactive', value: 0 }
              ]}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {formData.role_type === 'trust' && (
            <div className="py-4 space-y-4 border-b border-border">
              {/* 1. ગામ પસંદ કરો */}
              <div className="p-3.5 rounded-xl bg-surface-secondary/30 border border-border space-y-2.5">
                <div className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  1. ગામ પસંદ કરો
                </div>
                <div>
                  <Select
                    label="ગામનું નામ"
                    placeholder="દા.ત. જીવાણા ગામ"
                    searchable
                    creatable
                    createPrompt="ગામ ઉમેરો"
                    value={formData.village_id || formData.village_name || ''}
                    options={villageOptions}
                    disabled={saving}
                    onCreateOption={(newName) => {
                      const clean = String(newName || '').trim()
                      if (!clean) return
                      setFormData((prev) => ({
                        ...prev,
                        village_id: clean,
                        village_name: clean
                      }))
                    }}
                    onChange={(val) => {
                      const matched = villageOptions.find((o) => o.value === String(val) || o.label === String(val))
                      setFormData((prev) => ({
                        ...prev,
                        village_id: matched ? matched.value : String(val || ''),
                        village_name: matched ? matched.label : String(val || '')
                      }))
                    }}
                  />
                </div>
              </div>

              {/* 2. ટીમ બનાવો */}
              <div className="p-3.5 rounded-xl bg-surface-secondary/30 border border-border space-y-2.5">
                <div className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  2. ટીમ બનાવો
                </div>
                <div className="flex flex-wrap gap-2">
                  {TRUST_TEAM_OPTIONS.map((teamOpt) => {
                    const isSelected = (formData.team || formData.team_name) === teamOpt
                    return (
                      <button
                        key={teamOpt}
                        type="button"
                        disabled={saving}
                        onClick={() => setFormData((prev) => ({
                          ...prev,
                          team: isSelected ? '' : teamOpt,
                          team_name: isSelected ? '' : teamOpt
                        }))}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-primary text-white border-primary shadow-xs'
                            : 'bg-surface border-border text-text hover:bg-surface-secondary'
                        }`}
                      >
                        {teamOpt}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* 3. હોદ્દા પ્રમાણે સભ્યો ઉમેરો */}
              <div className="p-3.5 rounded-xl bg-surface-secondary/30 border border-border space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    3. હોદ્દા પ્રમાણે સભ્યો ઉમેરો
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={saving}
                    onClick={() => {
                      setFormData((prev) => ({
                        ...prev,
                        members: [
                          ...(prev.members || []),
                          { id: Date.now() + Math.random(), designation: 'સભ્ય', user_id: '', member_id: '', name: '', mobile: '' }
                        ]
                      }))
                    }}
                    icon={<Plus className="w-3.5 h-3.5 text-primary" />}
                    className="h-8 text-xs font-semibold"
                  >
                    સભ્ય ઉમેરો
                  </Button>
                </div>

                {/* Quick Designation Chips to add row */}
                <div className="flex flex-wrap gap-1.5">
                  {TRUST_DESIGNATION_OPTIONS.map((desig) => (
                    <button
                      key={desig}
                      type="button"
                      disabled={saving}
                      onClick={() => {
                        setFormData((prev) => ({
                          ...prev,
                          members: [
                            ...(prev.members || []),
                            { id: Date.now() + Math.random(), designation: desig, user_id: '', member_id: '', name: '', mobile: '' }
                          ]
                        }))
                      }}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-md border border-primary/30 bg-surface text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                    >
                      + {desig}
                    </button>
                  ))}
                </div>

                {(formData.members || []).length === 0 ? (
                  <div className="text-xs text-text-secondary bg-surface border border-dashed border-border rounded-lg p-3 text-center">
                    ઉપરના હોદ્દા પર ક્લિક કરો અથવા &ldquo;સભ્ય ઉમેરો&rdquo; બટન દબાવીને હોદ્દા પ્રમાણે સભ્યો ઉમેરો.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {(formData.members || []).map((mem, idx) => (
                      <div key={mem.id || idx} className="p-2.5 rounded-lg bg-surface border border-border grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                        <div className="sm:col-span-3">
                          <Select
                            label={idx === 0 ? 'હોદ્દો' : undefined}
                            placeholder="હોદ્દો પસંદ કરો"
                            value={mem.designation || ''}
                            disabled={saving}
                            options={TRUST_DESIGNATION_OPTIONS.map((d) => ({ label: d, value: d }))}
                            onChange={(val) => {
                              setFormData((prev) => ({
                                ...prev,
                                members: (prev.members || []).map((item, i) => i === idx ? { ...item, designation: val } : item)
                              }))
                            }}
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <Select
                            label={idx === 0 ? 'ડિરેક્ટરીમાંથી પસંદ કરો' : undefined}
                            placeholder="સભ્ય પસંદ કરો (Optional)"
                            searchable
                            value={mem.user_id || ''}
                            disabled={saving}
                            options={directoryMemberOptions}
                            onChange={(val) => {
                              const picked = directoryMemberOptions.find((u) => u.value === String(val))
                              setFormData((prev) => ({
                                ...prev,
                                members: (prev.members || []).map((item, i) =>
                                  i === idx
                                    ? {
                                        ...item,
                                        user_id: picked ? picked.value : '',
                                        member_id: picked ? picked.member_id : item.member_id,
                                        name: picked ? picked.name : item.name,
                                        mobile: picked ? picked.mobile : item.mobile
                                      }
                                    : item
                                )
                              }))
                            }}
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <Input
                            label={idx === 0 ? 'સભ્યનું નામ' : undefined}
                            placeholder="સભ્યનું નામ"
                            value={mem.name || ''}
                            disabled={saving}
                            onChange={(e) => {
                              const val = e.target.value
                              setFormData((prev) => ({
                                ...prev,
                                members: (prev.members || []).map((item, i) => i === idx ? { ...item, name: val } : item)
                              }))
                            }}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <Input
                            label={idx === 0 ? 'મોબાઇલ નંબર' : undefined}
                            placeholder="મોબાઇલ"
                            value={mem.mobile || ''}
                            disabled={saving}
                            onChange={(e) => {
                              const val = e.target.value
                              setFormData((prev) => ({
                                ...prev,
                                members: (prev.members || []).map((item, i) => i === idx ? { ...item, mobile: val } : item)
                              }))
                            }}
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end pb-1">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => {
                              setFormData((prev) => ({
                                ...prev,
                                members: (prev.members || []).filter((_, i) => i !== idx)
                              }))
                            }}
                            className="p-2 rounded-lg text-error-text bg-error-bg hover:bg-error/20 border border-error-border cursor-pointer"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="sticky top-0 z-10 bg-surface grid gap-2 border-b border-border pb-2 pt-3 text-xs font-bold text-text-secondary uppercase tracking-wider items-center" style={permissionGridStyle}>
            <div className="flex items-center gap-2">
              <Checkbox
                checked={isAllSelected}
                indeterminate={isSomeSelected}
                disabled={saving}
                onChange={toggleSelectAll}
                label={<span className="font-bold text-xs uppercase tracking-wider text-text">Select All Permissions</span>}
              />
            </div>
            {(permissionConfig.actions || []).map((action) => <div key={action.key} className="text-center">{action.label}</div>)}
          </div>
          <div className="divide-y divide-border">
            {(permissionConfig.modules || []).map((module) => {
              const moduleKeys = module.permissions.flatMap((p) => p.key)
              const allChecked = moduleKeys.length > 0 && moduleKeys.every((k) => formData.permissions.includes(k))
              const someChecked = moduleKeys.some((k) => formData.permissions.includes(k))
              const isRestrictedModule = ['committee', 'roles'].includes(module.key)
              const isModuleDisabled = saving || isRestrictedModule

              return (
                <div key={module.key} className={`grid gap-2 py-3 items-center ${isModuleDisabled ? 'opacity-60' : ''}`} style={permissionGridStyle}>
                  <Checkbox
                    checked={!isRestrictedModule && allChecked}
                    disabled={isModuleDisabled}
                    indeterminate={!isRestrictedModule && !allChecked && someChecked}
                    onChange={() => !isModuleDisabled && toggleModule(module)}
                    label={<span className="font-semibold text-text">{module.label} {isRestrictedModule && <span className="text-xs text-text-secondary font-normal">(Admin Only)</span>}</span>}
                  />
                  {(permissionConfig.actions || []).map((action) => {
                    const permission = module.permissions.find((item) => item.action === action.key)
                    if (permission) {
                      const permKeys = Array.isArray(permission.key) ? permission.key : [permission.key]
                      const isPermChecked = permKeys.every(k => formData.permissions.includes(k))
                      return (
                        <div key={permKeys.join(',')} className="flex justify-center">
                          <Checkbox
                            checked={!isRestrictedModule && isPermChecked}
                            disabled={isModuleDisabled}
                            onChange={() => !isModuleDisabled && togglePermission(permission.key)}
                          />
                        </div>
                      )
                    } else {
                      return <div key={`${module.key}-${action.key}`} />
                    }
                  })}
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-border mt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={saving} disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
