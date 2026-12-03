export const unwrapApiData = (response, fallback = []) => response?.data?.data ?? response?.data ?? fallback

export const normalizeRole = (role = {}) => {
  const id = role.id || role._id || ''
  const permissions = Array.isArray(role.permissions) ? role.permissions : []
  const roleType = role.role_type || (role.is_trust_role ? 'trust' : 'general')
  const isTrust = Boolean(role.is_trust_role || roleType === 'trust')

  return {
    ...role,
    id: String(id),
    name: role.name || role.role_name || '',
    description: role.description || '',
    role_type: roleType,
    is_trust_role: isTrust,
    village_id: role.village_id || '',
    village_name: role.village_name || '',
    team: role.team || role.team_name || '',
    team_name: role.team_name || role.team || '',
    designation: role.designation || '',
    designations: Array.isArray(role.designations) ? role.designations : [],
    members: Array.isArray(role.members) ? role.members : [],
    members_count: Number(role.members_count ?? (Array.isArray(role.members) ? role.members.length : 0)),
    permissions,
    permission_count: Number(role.permission_count ?? permissions.length),
    status: Number(role.status ?? 1)
  }
}

export const normalizeRoles = (value) => {
  const roles = Array.isArray(value) ? value : []
  return roles.map(normalizeRole).filter((role) => role.id && role.name)
}

export const normalizeRoleId = (role) => {
  if (!role) return ''
  if (typeof role === 'string') return role
  return String(role.id || role._id || '')
}

export const getUserRoleLabel = (user = {}) => {
  const assignedRole = user.role_name || user.role?.name || user.role_id?.name
  if (assignedRole) return assignedRole
  if (user.committee_role || user.designation) return user.committee_role || user.designation
  if (user.is_committee) return 'Committee'
  if (user.role) return String(user.role)
  return 'Member'
}

const ACTION_ORDER = ['list', 'add', 'edit', 'delete']

export const buildPermissionGroups = (config = {}) => {
  const baseActions = Array.isArray(config.actions) && config.actions.length > 0
    ? config.actions
    : ACTION_ORDER.map((key) => ({ key, label: key.charAt(0).toUpperCase() + key.slice(1) }))

  const permissions = Array.isArray(config.permissions) ? config.permissions : []
  const actionsByKey = new Map(baseActions.map((action) => [action.key, action]))
  const modulesByKey = new Map()

  permissions.forEach((permission) => {
    const moduleKey = permission.module || permission.key?.split('.')[0] || 'general'
    const moduleLabel = permission.module_label || permission.label || moduleKey
    const actionKey = permission.action || permission.key?.split('.')[1] || 'list'

    if (!actionsByKey.has(actionKey)) {
      actionsByKey.set(actionKey, {
        key: actionKey,
        label: permission.action_label || actionKey.charAt(0).toUpperCase() + actionKey.slice(1)
      })
    }

    if (!modulesByKey.has(moduleKey)) {
      modulesByKey.set(moduleKey, {
        key: moduleKey,
        label: moduleLabel,
        permissions: []
      })
    }

    modulesByKey.get(moduleKey).permissions.push({
      key: permission.key,
      label: permission.action_label || permission.label,
      action: actionKey
    })
  })

  if (modulesByKey.size === 0 && Array.isArray(config.modules)) {
    config.modules.forEach((module) => {
      modulesByKey.set(module.key, {
        ...module,
        permissions: Array.isArray(module.permissions) ? module.permissions : []
      })
    })
  }

  const actions = Array.from(actionsByKey.values())
  const actionIndex = new Map(actions.map((action, index) => [action.key, index]))
  const rawModules = Array.from(modulesByKey.values()).map((module) => ({
    ...module,
    permissions: module.permissions
      .filter((permission) => permission.key)
      .sort((a, b) => (actionIndex.get(a.action) ?? 99) - (actionIndex.get(b.action) ?? 99))
  }))

  const masterModules = ['blood_groups', 'countries', 'states', 'cities', 'degrees', 's', 'categories', 'master', 'gallery_categories', 'event_categories', 'expense_categories']
  
  let finalModules = []
  let masterGroup = {
    key: 'master',
    label: 'Master',
    permissions: []
  }

  const masterActionsMap = new Map()

  rawModules.forEach(m => {
    const k = m.key.toLowerCase()
    
    // Capitalize module label if not present properly
    if (!m.label || m.label === m.key) {
      m.label = m.key.charAt(0).toUpperCase() + m.key.slice(1).replace(/_/g, ' ')
    }

    if (masterModules.includes(k)) {
      m.permissions.forEach(p => {
        if (!masterActionsMap.has(p.action)) {
          masterActionsMap.set(p.action, {
            key: [],
            label: p.label || p.action.charAt(0).toUpperCase() + p.action.slice(1),
            action: p.action
          })
        }
        masterActionsMap.get(p.action).key.push(p.key)
      })
    } else {
      finalModules.push(m)
    }
  })

  if (masterActionsMap.size > 0) {
    masterGroup.permissions = Array.from(masterActionsMap.values()).sort((a, b) => (actionIndex.get(a.action) ?? 99) - (actionIndex.get(b.action) ?? 99))
    finalModules.push(masterGroup)
  }

  return { actions, modules: finalModules }
}
