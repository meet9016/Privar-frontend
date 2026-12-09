import React, { useContext, useEffect, useMemo, useState } from 'react'
import { Building2, Edit2, MapPin, Plus, ShieldCheck, Trash2, Users } from 'lucide-react'
import api from '../lib/api'
import { MEMBER_ENDPOINTS, ROLES_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import { buildPermissionGroups, normalizeRoles, unwrapApiData } from '../lib/roles'
import { AuthContext } from '../context/AuthContext'
import SearchInput from '../components/common/SearchInput'
import Button from '../components/common/Button'
import Table from '../components/common/Table'
import { toast } from '../lib/toast'
import RoleFormModal from '../components/RoleFormModal'
import useDebounce from '../hooks/useDebounce'
import usePermissions from '../hooks/usePermissions'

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
  const [selected, setSelected] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalRoleType, setModalRoleType] = useState('general')
  const [presetData, setPresetData] = useState(null)
  const [error, setError] = useState('')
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
    setPresetData(null)
    setModalRoleType('general')
    setActiveTab('general')
    setIsModalOpen(true)
  }

  const openCreateTrustRole = () => {
    setSelected(null)
    setPresetData(null)
    setModalRoleType('trust')
    setActiveTab('trust')
    setIsModalOpen(true)
  }

  const openEdit = (role) => {
    setSelected(role)
    setPresetData(null)
    setModalRoleType(role.role_type || (role.is_trust_role ? 'trust' : 'general'))
    setIsModalOpen(true)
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
                    setModalRoleType('general')
                    setPresetData({
                      name: preset.name,
                      description: preset.desc,
                      status: 1,
                      permissions: defaultPerms,
                      role_type: 'general',
                      is_trust_role: false
                    })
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

      <RoleFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setPresetData(null)
        }}
        initialRole={selected}
        defaultRoleType={modalRoleType}
        presetData={presetData}
        permissionConfig={permissionConfig}
        villages={villages}
        directoryMembers={directoryMembers}
        onSaved={async (_savedRole, payload) => {
          if (payload.role_type === 'trust') {
            setActiveTab('trust')
          } else {
            setActiveTab('general')
          }
          await fetchAll()
          setSelected(null)
          setPresetData(null)
        }}
      />
    </div>
  )
}


