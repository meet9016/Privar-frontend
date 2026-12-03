import React, { useContext, useEffect, useMemo, useState } from 'react'
import { Building2, Edit2, MapPin, Plus, ShieldCheck, Trash2, Users } from 'lucide-react'
import api from '../lib/api'
import { MEMBER_ENDPOINTS, ROLES_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import { buildPermissionGroups, normalizeRoles, unwrapApiData } from '../lib/roles'
import { AuthContext } from '../context/AuthContext'
import Modal from '../components/Modal'
import Input from '../components/common/Input'
import Select from '../components/common/Select'
import SearchInput from '../components/common/SearchInput'
import Button from '../components/common/Button'
import Table from '../components/common/Table'
import { toast } from '../lib/toast'
import Checkbox from '../components/common/Checkbox'
import useDebounce from '../hooks/useDebounce'
import usePermissions from '../hooks/usePermissions'

const TRUST_TEAM_OPTIONS = [
  'મુખ્ય ટીમ',
  'યુવા ટીમ',
  'મહિલા ટીમ',
  'વડીલ માર્ગદર્શન ટીમ',
  'અન્ય ટીમ'
]

const TRUST_DESIGNATION_OPTIONS = [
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

const emptyRoleForm = {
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
export default function Roles() {
  const { user: currentUser } = useContext(AuthContext)
  const permissions = usePermissions('roles')
  const isSuperAdmin = currentUser?.committee_role === 'President' || currentUser?.role === 'superadmin'
  const [roles, setRoles] = useState([])
  const [limit, setLimit] = useState(15)
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 15 })
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [permissionConfig, setPermissionConfig] = useState({ actions: [], modules: [] })
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 400)
  const [activeTab, setActiveTab] = useState('general') // 'general' | 'trust'
  const [saving, setSaving] = useState(false)
  const [selected, setSelected] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState(emptyRoleForm)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [villages, setVillages] = useState([])
  const [directoryMembers, setDirectoryMembers] = useState([])

  const totalPages = Math.max(Number(pagination.totalPages) || 1, 1)
  const currentPage = Math.min(Math.max(Number(pagination.page) || page || 1, 1), totalPages)
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1)

  const handleSearch = (value) => {
    setSearch(value)
    setPage(1)
  }

  useEffect(() => {
    fetchAll()
  }, [page, debouncedSearch, limit, activeTab])

  useEffect(() => {
    const fetchTrustRoleSupportData = async () => {
      const [vRes, uRes] = await Promise.allSettled([
        api.get(`${MEMBER_ENDPOINTS.MASTERS_VILLAGE}?limit=1000`),
        api.get(`${MEMBER_ENDPOINTS.GET_MEMBERS}?limit=500`)
      ])
      if (vRes.status === 'fulfilled') {
        const vList = vRes.value.data?.data || vRes.value.data || []
        setVillages(Array.isArray(vList) ? vList : [])
      }
      if (uRes.status === 'fulfilled') {
        const uList = uRes.value.data?.data || uRes.value.data || []
        setDirectoryMembers(Array.isArray(uList) ? uList : [])
      }
    }
    fetchTrustRoleSupportData()
  }, [])

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [rolesRes, permissionsRes] = await Promise.all([
        api.get(ROLES_ENDPOINTS.GET_ROLES, {
          params: { page, limit, search: debouncedSearch, role_type: activeTab }
        }),
        api.get(ROLES_ENDPOINTS.GET_PERMISSIONS)
      ])
      const data = rolesRes.data?.data || rolesRes.data || []
      const pg = rolesRes.data?.pagination || {}
      setRoles(normalizeRoles(Array.isArray(data) ? data : []))
      setPagination({
        page: Number(pg.page || page),
        totalPages: Number(pg.totalPages || pg.total_pages || pg.last_page || 1),
        total: Number(pg.total || 0),
        limit: Number(pg.limit || limit)
      })
      setPermissionConfig(buildPermissionGroups(unwrapApiData(permissionsRes, { actions: [], modules: [], permissions: [] })))
      setError('')
    } catch (err) {
      setRoles([])
      setPagination({ page, totalPages: 1, total: 0, limit })
      setError(err.response?.data?.message || 'Failed to load roles')
    } finally {
      setLoading(false)
    }
  }

  const openCreate = () => {
    setSelected(null)
    setActiveTab('general')
    setFormData({ ...emptyRoleForm, role_type: 'general', is_trust_role: false })
    setFormError('')
    setFieldErrors({})
    setIsModalOpen(true)
  }

  const openCreateTrustRole = () => {
    setSelected(null)
    setActiveTab('trust')
    setFormData({
      ...emptyRoleForm,
      role_type: 'trust',
      is_trust_role: true,
      members: [{ id: Date.now(), designation: 'પ્રમુખ', user_id: '', member_id: '', name: '', mobile: '' }]
    })
    setFormError('')
    setFieldErrors({})
    setIsModalOpen(true)
  }

  const openEdit = (role) => {
    setSelected(role)
    const roleType = role.role_type || (role.is_trust_role ? 'trust' : 'general')
    const existingMembers = Array.isArray(role.members)
      ? role.members.map((m, idx) => ({
        id: m._id || `${Date.now()}_${idx}`,
        designation: m.designation || '',
        user_id: m.user_id || '',
        member_id: m.member_id || '',
        name: m.name || '',
        mobile: m.mobile || ''
      }))
      : []
    setFormData({
      name: role.name || '',
      description: role.description || '',
      status: Number(role.status ?? 1),
      permissions: Array.isArray(role.permissions) ? role.permissions : [],
      role_type: roleType,
      is_trust_role: roleType === 'trust',
      village_id: role.village_id || '',
      village_name: role.village_name || '',
      team: role.team || role.team_name || '',
      team_name: role.team_name || role.team || '',
      designation: role.designation || '',
      designations: Array.isArray(role.designations) ? role.designations : [],
      members: existingMembers
    })
    setFormError('')
    setFieldErrors({})
    setIsModalOpen(true)
  }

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
    return permissionConfig.modules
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
    if (!formData.name.trim()) {
      setFieldErrors({ name: 'Role name is required' })
      return
    }
    setFormError('')
    setFieldErrors({})
    setSaving(true)
    setError('')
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
      if (selected) {
        await api.put(ROLES_ENDPOINTS.UPDATE_ROLE(selected.id), payload)
      } else {
        await api.post(ROLES_ENDPOINTS.CREATE_ROLE, payload)
      }
      if (payload.role_type === 'trust') {
        setActiveTab('trust')
      } else {
        setActiveTab('general')
      }
      await fetchAll()
      toast.success(payload.role_type === 'trust' ? 'Trust Role saved successfully' : 'Role saved successfully')
      setIsModalOpen(false)
      setSelected(null)
    } catch (err) {
      if (!err.response?.data?.message) toast.error('Failed to save role')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (role) => {
    if (!await confirm(`Delete ${role.name}?`)) return
    try {
      await api.delete(ROLES_ENDPOINTS.DELETE_ROLE(role.id))
      setRoles(roles.filter((item) => item.id !== role.id))
      toast.success('Role deleted successfully')
    } catch (err) {
      if (!err.response?.data?.message) toast.error('Failed to delete role')
    }
  }

  const setSearchValue = (value) => {
    setSearch(value)
    setPage(1)
  }

  const filteredRoles = useMemo(() => {
    return roles.filter((role) => {
      const matchesSearch = JSON.stringify(role).toLowerCase().includes(search.toLowerCase())
      if (!matchesSearch) return false
      if (activeTab === 'trust') {
        return role.role_type === 'trust' || role.is_trust_role === true
      } else {
        return !(role.role_type === 'trust' || role.is_trust_role === true)
      }
    })
  }, [roles, search, activeTab])
  const permissionGridStyle = {
    gridTemplateColumns: `minmax(150px, 1fr) repeat(${permissionConfig.actions.length}, minmax(64px, 72px))`
  }

  return (
    <div className="space-y-6 text-text">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text flex items-center gap-2">
            Roles & Permissions
          </h1>
          <p className="text-sm font-medium text-text-secondary mt-1 tracking-tight">
            Manage system access and privileges
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          <div className="w-full sm:w-[240px]">
            <SearchInput
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              onClear={() => handleSearch('')}
              placeholder="Search roles..."
              wrapperClassName="relative w-full"
            />
          </div>
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto hide-scrollbar pb-1 sm:pb-0">
            {(!permissions.canAdd && !permissions.isSuperAdmin) ? null : (
              <>
                <Button
                  onClick={openCreate}
                  disabled={activeTab !== 'general'}
                  variant={activeTab === 'general' ? 'primary' : 'outline'}
                  icon={<Plus className="w-4 h-4" />}
                  className="h-10 whitespace-nowrap"
                >
                  Add Role
                </Button>
                <Button
                  onClick={openCreateTrustRole}
                  disabled={activeTab === 'general'}
                  variant={activeTab === 'trust' ? 'primary' : 'outline'}
                  icon={<Plus className="w-4 h-4" />}
                  className="h-10 whitespace-nowrap"
                >
                  Add Trust Role
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2 Tabs: General Role & Trust Role (No All Role) */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => { setActiveTab('general'); setPage(1); }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs tracking-tight transition-all ${activeTab === 'general'
            ? 'bg-primary text-white shadow-sm border border-primary'
            : 'bg-transparent border border-border text-text-secondary hover:text-text hover:bg-surface-secondary/40'
            }`}
        >
          <ShieldCheck className="w-4 h-4" />
          General Role
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('trust'); setPage(1); }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs tracking-tight transition-all ${activeTab === 'trust'
            ? 'bg-primary text-white shadow-sm border border-primary'
            : 'bg-transparent border border-border text-text-secondary hover:text-text hover:bg-surface-secondary/40'
            }`}
        >
          <Building2 className="w-4 h-4" />
          Trust Role
        </button>
      </div>

      {/* Quick Setup Presets Banner (Only on General Role tab) */}
      {activeTab === 'general' && (
        <div className="bg-primary/5 border border-primary/20 rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-text flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Standard Pramukh Role Presets (પ્રમુખ રોલ પ્રીસેટ્સ)
            </h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Quickly create or populate permissions for State, District, City, and Village level Pramukhs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { name: 'State Pramukh', desc: 'Jurisdiction: All districts, cities & villages in assigned state' },
              { name: 'District Pramukh', desc: 'Jurisdiction: All cities & villages in assigned district' },
              { name: 'City Pramukh', desc: 'Jurisdiction: All villages in assigned city' },
              { name: 'Village Pramukh', desc: 'Jurisdiction: Only assigned village' }
            ].map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  const existing = roles.find(r => r.name.toLowerCase().trim() === preset.name.toLowerCase().trim())
                  if (existing) {
                    openEdit(existing)
                  } else {
                    setSelected(null)
                    // Give them default permissions (e.g. users, registrations, dashboard)
                    const defaultPerms = [
                      'dashboard.view',
                      'members.list',
                      'members.view',
                      'registrations.list',
                      'registrations.view',
                      'registrations.edit',
                      'events.list',
                      'events.view',
                      'news.list',
                      'news.view'
                    ]
                    setFormData({
                      name: preset.name,
                      description: preset.desc,
                      status: 1,
                      permissions: defaultPerms,
                      role_type: 'general',
                      is_trust_role: false
                    })
                    setFormError('')
                    setFieldErrors({})
                    setIsModalOpen(true)
                  }
                }}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-primary/30 bg-white dark:bg-card text-primary hover:bg-primary/10 transition-colors shadow-2xs"
              >
                + {preset.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <Table
        columns={[
          {
            header: 'Role Name',
            key: 'name',
            render: (role) => {
              const isTrust = role.role_type === 'trust' || role.is_trust_role === true
              return (
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    {isTrust ? <Building2 className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-text">{role.name}</span>
                      {isTrust && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/15 text-primary border border-primary/30">
                          Trust Role
                        </span>
                      )}
                      {isTrust && (role.village_name) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-surface-secondary text-text border border-border">
                          <MapPin className="w-3 h-3 text-primary" />
                          {role.village_name}
                        </span>
                      )}
                      {isTrust && (role.team_name || role.team) && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          {role.team_name || role.team}
                        </span>
                      )}
                      {isTrust && (role.members?.length > 0) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                          <Users className="w-3 h-3" />
                          {role.members.length} સભ્યો
                        </span>
                      )}
                    </div>
                    {role.description && <div className="mt-0.5 text-sm text-text-secondary">{role.description}</div>}
                  </div>
                </div>
              )
            }
          },
          {
            header: 'Permissions',
            key: 'permissions',
            render: (role) => <span>{role.permission_count || 0} selected</span>
          },
          {
            header: 'Status',
            key: 'status',
            render: (role) => (
              <div className="flex items-center" onClick={(e) => e.stopPropagation()}>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={Number(role.status ?? 1) === 1}
                    onChange={async () => {
                      const newStatus = Number(role.status ?? 1) === 1 ? 0 : 1;
                      try {
                        await api.put(ROLES_ENDPOINTS.UPDATE_ROLE(role.id || role._id), { status: newStatus, name: role.name, permissions: role.permissions });
                        toast.success('Status updated successfully');
                        fetchAll();
                      } catch (err) {
                        console.error('Status update failed:', err);
                      }
                    }}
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
            render: (role) => {
              const isSystemRole = role.name === 'admin' || role.name === 'UserRole';
              return (
                <div className="flex items-center justify-start gap-2">
                  {!permissions.canEdit && !permissions.isSuperAdmin ? null : (
                    <button onClick={() => openEdit(role)} disabled={isSystemRole} className={`p-2 border rounded-xl transition-all ${isSystemRole ? 'text-text-secondary bg-input-bg border-border opacity-50 cursor-not-allowed' : 'text-primary bg-primary/10 hover:bg-primary/20 border-primary/20'}`} title="Edit">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {!permissions.canDelete && !permissions.isSuperAdmin ? null : (
                    <button onClick={() => handleDelete(role)} disabled={isSystemRole} className={`p-2 border rounded-xl transition-all ${isSystemRole ? 'text-text-secondary bg-input-bg border-border opacity-50 cursor-not-allowed' : 'text-error-text bg-error-bg hover:bg-error/20 border-error-border'}`} title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            }
          }
        ]}
        data={filteredRoles}
        keyField="id"
        loading={loading}
        emptyState={{
          icon: activeTab === 'trust' ? Building2 : ShieldCheck,
          title: activeTab === 'trust' ? 'No trust roles found' : 'No general roles found',
          description: activeTab === 'trust' ? 'Create a trust role for committee members' : 'Try expanding your search criteria or create a new role',
          actionLabel: activeTab === 'trust' ? 'Add Trust Role' : 'Add Role',
          onAction: activeTab === 'trust' ? openCreateTrustRole : openCreate
        }}
        pagination={{
          currentPage: page,
          totalPages: pagination.totalPages,
          total: pagination.total,
          pageNumbers,
          loading,
          onPageChange: setPage,
          limit,
          onLimitChange: (newLimit) => { setLimit(newLimit); setPage(1); }
        }}
        renderMobileCard={(role) => {
          const isSystemRole = role.name === 'admin' || role.name === 'UserRole';
          const isActive = Number(role.status ?? 1) === 1;
          const isTrust = role.role_type === 'trust' || role.is_trust_role === true;

          return (
            <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    {isTrust ? <Building2 className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="font-semibold text-text text-base leading-tight">{role.name}</div>
                      {isTrust && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/15 text-primary border border-primary/30">
                          Trust
                        </span>
                      )}
                    </div>
                    {role.description && <div className="text-xs text-text-secondary mt-0.5 line-clamp-1">{role.description}</div>}
                  </div>
                </div>
                <div>
                  <label className="relative inline-flex items-center cursor-pointer" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={isActive}
                      onChange={async () => {
                        const newStatus = isActive ? 0 : 1;
                        try {
                          await api.put(ROLES_ENDPOINTS.UPDATE_ROLE(role.id || role._id), { status: newStatus, name: role.name, permissions: role.permissions });
                          toast.success('Status updated successfully');
                          fetchAll();
                        } catch (err) {
                          console.error('Status update failed:', err);
                        }
                      }}
                    />
                    <div className="w-9 h-5 bg-surface-secondary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm bg-surface-secondary/20 p-2.5 rounded-lg border border-border/50">
                <span className="text-text-secondary text-xs">Permissions</span>
                <span className="font-medium text-text text-xs bg-surface-secondary px-2 py-0.5 rounded-md border border-border">{role.permission_count || 0} selected</span>
              </div>
              {isTrust && (role.village_name || role.team_name || role.team || role.members?.length > 0) && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {role.village_name && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-secondary border border-border text-text">
                      <MapPin className="w-3 h-3 text-primary" />
                      {role.village_name}
                    </span>
                  )}
                  {(role.team_name || role.team) && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 font-medium">
                      {role.team_name || role.team}
                    </span>
                  )}
                  {role.members?.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 border border-amber-500/20 font-medium">
                      <Users className="w-3 h-3" />
                      {role.members.length} સભ્યો
                    </span>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                {(!permissions.canEdit && !permissions.isSuperAdmin) ? null : (
                  <button onClick={() => openEdit(role)} disabled={isSystemRole} className={`flex-1 justify-center p-2 border rounded-xl transition-all flex items-center gap-1.5 text-xs font-semibold ${isSystemRole ? 'text-text-secondary bg-input-bg border-border opacity-50 cursor-not-allowed' : 'text-primary bg-primary/10 hover:bg-primary/20 border-primary/20'}`} title="Edit">
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                )}
                {(!permissions.canDelete && !permissions.isSuperAdmin) ? null : (
                  <button onClick={() => handleDelete(role)} disabled={isSystemRole} className={`flex-1 justify-center p-2 border rounded-xl transition-all flex items-center gap-1.5 text-xs font-semibold ${isSystemRole ? 'text-text-secondary bg-input-bg border-border opacity-50 cursor-not-allowed' : 'text-error-text bg-error-bg hover:bg-error/20 border-error-border'}`} title="Delete">
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                )}
              </div>
            </div>
          );
        }}
      />

      <Modal isOpen={isModalOpen} maxWidth="max-w-4xl" title={selected ? (formData.role_type === 'trust' ? 'Edit Trust Role' : 'Edit Role') : (formData.role_type === 'trust' ? 'Add Trust Role' : 'Add Role')} onClose={() => setIsModalOpen(false)}>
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
              {permissionConfig.actions.map((action) => <div key={action.key} className="text-center">{action.label}</div>)}
            </div>
            <div className="divide-y divide-border">
              {permissionConfig.modules.map((module) => {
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
                    {permissionConfig.actions.map((action) => {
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
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={saving} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}


