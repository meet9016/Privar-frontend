import React, { useCallback, useContext, useEffect, useState, useMemo, useRef } from 'react'
import { Edit2, Trash2, Plus, RefreshCw, Users as UsersIcon, Eye, CheckCircle, XCircle, Phone, Mail, Crown, MapPin, Calendar, Filter, ChevronDown, User, Droplet, X, Download, Upload, Network, List, Heart, Baby, ZoomIn, ZoomOut, RotateCcw, Move, FileSpreadsheet, AlertCircle, CheckCircle2 } from 'lucide-react'
import * as ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import api, { getUsersList, formatDate, assetUrl } from '../lib/api'
import { MEMBER_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import { normalizeRoles, unwrapApiData } from '../lib/roles'
import { AuthContext } from '../context/AuthContext'
import Modal from '../components/Modal'
import UserForm, { getRelationDisplay } from '../components/UserForm'
import Select from '../components/common/Select'
import Button from '../components/common/Button'
import Table from '../components/common/Table'
import SearchInput from '../components/common/SearchInput'
import FilterPopover from '../components/common/FilterPopover'
import { toast } from '../lib/toast'
import useDebounce from '../hooks/useDebounce'
import usePermissions from '../hooks/usePermissions'
import ImagePreviewModal from '../components/common/ImagePreviewModal'
import RelationshipGuideModal from '../components/common/RelationshipGuideModal'

export default function Users() {
  const { user: currentUser } = useContext(AuthContext)
  const permissions = usePermissions('members')
  const [users, setUsers] = useState([])
  const [previewImage, setImagePreview] = useState(null)
  const [guideRelation, setGuideRelation] = useState(null)
  const [limit, setLimit] = useState(15)
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 15 })
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [searchQuery, setSearchValue] = useState('')
  const debouncedSearch = useDebounce(searchQuery, 400)
  const [filters, setFilters] = useState({
    gender: '',
    status: '',
    state_id: [],
    district_id: [],
    city_id: [],
    village: [],
    patti_para_pargana: []
  })
  const [draftFilters, setDraftFilters] = useState({
    gender: '',
    status: '',
    state_id: [],
    district_id: [],
    city_id: [],
    village: [],
    patti_para_pargana: []
  })
  const [showFilters, setShowFilters] = useState(false)
  const [filterStates, setFilterStates] = useState([])
  const [filterDistricts, setFilterDistricts] = useState([])
  const [filterCities, setFilterCities] = useState([])
  const [filterVillages, setFilterVillages] = useState([])
  const [filterPattis, setFilterPattis] = useState([])
  const [roles, setRoles] = useState([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [editTargetMemberId, setEditTargetMemberId] = useState(null)
  const [formLoading, setFormLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedUsers, setSelectedUsers] = useState([])
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const [viewingUser, setViewingUser] = useState(null)
  const [familyMembers, setFamilyMembers] = useState([])
  const [membersLoading, setMembersLoading] = useState(false)
  const [collapsedHeads, setCollapsedHeads] = useState([])
  const [viewTab, setViewTab] = useState('chart') // 'chart' | 'details'
  const [treeZoom, setTreeZoom] = useState(1)
  const [treePan, setTreePan] = useState({ x: 0, y: 0 })
  const [isTreeDragging, setIsTreeDragging] = useState(false)
  const treeDragStartRef = useRef({ x: 0, y: 0, startPanX: 0, startPanY: 0 })
  // --- Bulk Import State ---
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)
  const [importStep, setImportStep] = useState('upload') // 'upload' | 'preview' | 'result'
  const [importFile, setImportFile] = useState(null)
  const [importPreviewRows, setImportPreviewRows] = useState([])
  const [importPreviewErrors, setImportPreviewErrors] = useState([])
  const [importLoading, setImportLoading] = useState(false)
  const [importResult, setImportResult] = useState(null)
  const [importDragOver, setImportDragOver] = useState(false)
  const importFileRef = useRef(null)

  const toggleExpand = (headId, e) => {
    e.stopPropagation()
    setCollapsedHeads(prev =>
      prev.includes(headId)
        ? prev.filter(id => id !== headId)
        : [...prev, headId]
    )
  }

  const groupedUsers = useMemo(() => {
    const result = []

    // If users has nested members attached to heads from backend
    const hasNestedMembers = users.some(u => Array.isArray(u.members))

    if (hasNestedMembers) {
      users.forEach(head => {
        const headId = String(head.id || head._id)
        const headMembers = Array.isArray(head.members) ? head.members : []

        result.push({
          ...head,
          isGroupParent: true,
          hasChildren: headMembers.length > 0,
          childrenCount: head.childrenCount !== undefined ? head.childrenCount : headMembers.length
        })

        headMembers.forEach(m => {
          result.push({
            ...m,
            isGroupChild: true,
            parentHeadId: headId
          })
        })
      })
      return result
    }

    // Identify all heads in the list
    const heads = users.filter(u => u.familyHead || u.relation === 'Self')
    const members = users.filter(u => !u.familyHead && u.relation !== 'Self')
    const processedMemberIds = new Set()

    heads.forEach(head => {
      const headId = String(head.id || head._id)
      const headMemberId = String(head.member_id || '')
      const headMembers = members.filter(m => {
        const mHeadId = String(m.family_head?.id || m.family_head?._id || m.family_head_id || '')
        const mParentId = String(m.parent_member_id || '')
        return (mHeadId && (mHeadId === headId || mHeadId === headMemberId)) ||
               (mParentId && (mParentId === headMemberId || mParentId === headId))
      })
      
      result.push({
        ...head,
        isGroupParent: true,
        hasChildren: headMembers.length > 0,
        childrenCount: headMembers.length
      })

      headMembers.forEach(m => {
        result.push({
          ...m,
          isGroupChild: true,
          parentHeadId: headId
        })
        processedMemberIds.add(String(m.id || m._id))
      })
    });

    // Add remaining members who don't have their head in the list
    members.forEach(m => {
      const id = String(m.id || m._id)
      if (!processedMemberIds.has(id)) {
        result.push(m)
      }
    })

    return result
  }, [users])

  const visibleUsers = useMemo(() => {
    return groupedUsers.filter(u => {
      if (u.isGroupChild) {
        return !collapsedHeads.includes(u.parentHeadId)
      }
      return true
    })
  }, [groupedUsers, collapsedHeads])

  const totalPages = Math.max(Number(pagination.totalPages) || 1, 1)
  const currentPage = Math.min(Math.max(Number(pagination.page) || page || 1, 1), totalPages)
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const cleanParams = { page, limit, search: debouncedSearch }
      if (filters.gender) cleanParams.gender = filters.gender
      if (filters.status !== undefined && filters.status !== '') cleanParams.status = filters.status
      if (Array.isArray(filters.state_id) ? filters.state_id.length > 0 : filters.state_id) {
        cleanParams.state_id = Array.isArray(filters.state_id) ? filters.state_id.join(',') : filters.state_id
      }
      if (Array.isArray(filters.district_id) ? filters.district_id.length > 0 : filters.district_id) {
        cleanParams.district_id = Array.isArray(filters.district_id) ? filters.district_id.join(',') : filters.district_id
      }
      if (Array.isArray(filters.city_id) ? filters.city_id.length > 0 : filters.city_id) {
        cleanParams.city_id = Array.isArray(filters.city_id) ? filters.city_id.join(',') : filters.city_id
      }
      if (Array.isArray(filters.village) ? filters.village.length > 0 : filters.village) {
        cleanParams.village = Array.isArray(filters.village) ? filters.village.join(',') : filters.village
      }
      if (Array.isArray(filters.patti_para_pargana) ? filters.patti_para_pargana.length > 0 : filters.patti_para_pargana) {
        cleanParams.patti_para_pargana = Array.isArray(filters.patti_para_pargana) ? filters.patti_para_pargana.join(',') : filters.patti_para_pargana
      }

      const res = await getUsersList(cleanParams)
      const rows = res.data?.data || res.data || []
      const pg = res.data?.pagination || {}
      const total = Number(pg.total || 0)
      const pageLimit = Number(pg.limit || limit)
      const totalPages = Number(
        pg.totalPages ||
        pg.total_pages ||
        pg.last_page ||
        (pageLimit > 0 ? Math.ceil(total / pageLimit) : 1)
      )
      const currentPage = Number(pg.page || pg.current_page || page)

      const totalFamilies = Number(pg.totalFamilies || total)
      const totalMembers = Number(pg.totalMembers || total)

      setUsers(Array.isArray(rows) ? rows : [])
      setPagination({
        page: currentPage,
        totalPages: Number.isFinite(totalPages) && totalPages > 0 ? totalPages : 1,
        total,
        totalFamilies,
        totalMembers,
        limit: pageLimit,
        hasPrevPage: Boolean(pg.hasPrevPage ?? currentPage > 1),
        hasNextPage: Boolean(pg.hasNextPage ?? currentPage < totalPages)
      })
    } catch (err) {
      setUsers([])
      setPagination({ page, totalPages: 1, total: 0, limit, hasPrevPage: false, hasNextPage: false })
      setError(err.response?.data?.message || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [filters, page, debouncedSearch, limit])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  useEffect(() => {
    const fetchMasters = async () => {
      try {
        const [rolesRes, statesRes, districtsRes, citiesRes, villagesRes, pattisRes] = await Promise.all([
          api.get(MEMBER_ENDPOINTS.GET_ROLES, { params: { limit: 150 } }).catch(() => ({ data: [] })),
          api.get(MEMBER_ENDPOINTS.MASTERS_STATE, { params: { limit: 200 } }).catch(() => ({ data: { data: [] } })),
          api.get(MEMBER_ENDPOINTS.MASTERS_DISTRICT, { params: { limit: 200 } }).catch(() => ({ data: { data: [] } })),
          api.get(MEMBER_ENDPOINTS.MASTERS_CITY, { params: { limit: 200 } }).catch(() => ({ data: { data: [] } })),
          api.get(MEMBER_ENDPOINTS.MASTERS_VILLAGE, { params: { limit: 200 } }).catch(() => ({ data: { data: [] } })),
          api.get(MEMBER_ENDPOINTS.MASTERS_PATTI_PARA_PARGANA, { params: { limit: 200 } }).catch(() => ({ data: { data: [] } }))
        ])
        setRoles(normalizeRoles(unwrapApiData(rolesRes)))

        const stList = statesRes.data?.data || statesRes.data || []
        if (Array.isArray(stList)) {
          setFilterStates(stList.filter(s => s.status !== 0 && s.status !== '0'))
        }

        const dList = districtsRes.data?.data || districtsRes.data || []
        if (Array.isArray(dList)) {
          setFilterDistricts(dList.filter(d => d.status !== 0 && d.status !== '0'))
        }
        
        const cList = citiesRes.data?.data || citiesRes.data || []
        if (Array.isArray(cList)) {
          setFilterCities(cList.filter(c => c.status !== 0 && c.status !== '0'))
        }

        const vList = villagesRes.data?.data || villagesRes.data || []
        if (Array.isArray(vList)) {
          setFilterVillages(vList.filter(v => v.status !== 0 && v.status !== '0'))
        }

        const pList = pattisRes.data?.data || pattisRes.data || []
        if (Array.isArray(pList)) {
          setFilterPattis(pList.filter(p => p.status !== 0 && p.status !== '0'))
        }
      } catch (err) {
        console.error('Error fetching filter masters:', err)
      }
    }

    fetchMasters()
  }, [])

  const setSearchQuery = (value) => {
    setSearchValue(value)
    setPage(1)
  }

  // Create/Update user
  const handleSubmit = async (formData) => {
    setFormLoading(true)
    setError('')
    try {
      if (selectedUser) {
        // Edit
        const targetId = selectedUser.id || selectedUser._id
        await api.put(MEMBER_ENDPOINTS.UPDATE_MEMBER(targetId), formData)
        toast.success('Member updated successfully')
      } else {
        // Create
        await api.post(MEMBER_ENDPOINTS.CREATE_MEMBER, formData)
        toast.success('Member created successfully')
      }
      setIsModalOpen(false)
      setSelectedUser(null)
      await fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to save member')
    } finally {
      setFormLoading(false)
    }
  }

  // Delete user
  const handleDelete = async (userOrId) => {
    const isHead = typeof userOrId === 'object' 
      ? (userOrId.isGroupParent || userOrId.relation === 'Self' || userOrId.familyHead)
      : users.find(u => String(u.id || u._id) === String(userOrId))?.familyHead;
      
    const confirmMsg = isHead
      ? 'Are you sure you want to delete this Family Head? All linked family members under this head will also be deleted permanently.'
      : 'Are you sure you want to delete this family member? This action is permanent.';

    if (!await confirm(confirmMsg)) return
    try {
      const id = typeof userOrId === 'object' ? (userOrId.id || userOrId._id) : userOrId;
      await api.delete(MEMBER_ENDPOINTS.DELETE_MEMBER(id))
      await fetchUsers()
      toast.success(isHead ? 'Family head and all linked members deleted successfully' : 'Member deleted successfully')
    } catch (err) {
      toast.error('Failed to delete member')
    }
  }

  // Open create modal
  const handleCreate = () => {
    setSelectedUser(null)
    setEditTargetMemberId(null)
    setIsModalOpen(true)
  }

  // Open edit modal
  const handleEdit = async (user) => {
    const isHead = user.isGroupParent || user.relation === 'Self' || user.familyHead
    if (isHead) {
      const headId = user.id || user._id
      try {
        const res = await api.get(MEMBER_ENDPOINTS.GET_MEMBER(headId))
        const fullData = res.data?.data || res.data
        if (fullData) {
          setSelectedUser(fullData)
        } else {
          setSelectedUser(user)
        }
      } catch (e) {
        setSelectedUser(user)
      }
      setEditTargetMemberId(null)
      setIsModalOpen(true)
    } else {
      // Member under head: find parent head
      const headId = user.parentHeadId || user.family_head?.id || user.family_head?._id || user.family_head_id || user.parent_member_id
      let headUser = users.find(u => String(u.id || u._id) === String(headId) || (u.member_id && u.member_id === user.parent_member_id))
      
      if (headId) {
        try {
          // Fetch head user details
          const res = await api.get(MEMBER_ENDPOINTS.GET_MEMBER(headId))
          const fullHead = res.data?.data || res.data
          if (fullHead) headUser = fullHead
        } catch (e) {
          console.error('Could not fetch head user', e)
        }
      }

      if (headUser) {
        setSelectedUser(headUser)
        setEditTargetMemberId(user.id || user._id)
        setIsModalOpen(true)
      } else {
        // Fallback if no head found
        setSelectedUser(user)
        setEditTargetMemberId(null)
        setIsModalOpen(true)
      }
    }
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setSelectedUser(null)
    setEditTargetMemberId(null)
  }

  const canEditMembers = permissions.canEdit || permissions.isSuperAdmin

  const handleSelectAll = (e) => {
    const currentPageIds = groupedUsers.map(u => String(u.id || u._id)).filter(Boolean);
    if (e.target.checked) {
      const newSelected = new Set([...selectedUsers.map(String), ...currentPageIds]);
      setSelectedUsers(Array.from(newSelected));
    } else {
      setSelectedUsers(selectedUsers.filter(id => !currentPageIds.includes(String(id))));
    }
  }

  const handleSelectUser = (id) => {
    const targetIdStr = String(id);
    const isCurrentlySelected = selectedUsers.some(uid => String(uid) === targetIdStr);
    
    // Find target user in groupedUsers
    const targetUser = groupedUsers.find(u => String(u.id || u._id) === targetIdStr);
    const isHead = targetUser && (targetUser.familyHead || targetUser.relation === 'Self' || targetUser.isGroupParent);
    
    // If user is a head, find all family members under this head
    let relatedIds = [targetIdStr];
    if (isHead) {
      const childMembers = groupedUsers.filter(m => m.isGroupChild && String(m.parentHeadId) === targetIdStr);
      childMembers.forEach(m => {
        relatedIds.push(String(m.id || m._id));
      });
    }

    if (isCurrentlySelected) {
      // Deselect user and their family members if head
      setSelectedUsers(prev => prev.filter(uid => !relatedIds.includes(String(uid))));
    } else {
      // Select user and their family members if head
      const newSet = new Set([...selectedUsers.map(String), ...relatedIds]);
      setSelectedUsers(Array.from(newSet));
    }
  }

  const updateUserStatusInState = (targetId, newStatus) => {
    const targetIdStr = String(targetId);
    setUsers(prev => prev.map(u => {
      const uIdStr = String(u.id || u._id);
      const updatedHead = uIdStr === targetIdStr ? { ...u, status: newStatus } : u;
      if (Array.isArray(updatedHead.members) && updatedHead.members.length > 0) {
        return {
          ...updatedHead,
          members: updatedHead.members.map(m =>
            String(m.id || m._id) === targetIdStr ? { ...m, status: newStatus } : m
          )
        };
      }
      return updatedHead;
    }));
  }

  const handleBulkUpdateStatus = async (status, targetIds = selectedUsers) => {
    if (!canEditMembers) return
    const ids = Array.from(new Set((targetIds || []).map(String).filter(Boolean)))
    if (!ids.length) return
    const actionName = status === 1 ? 'activate' : 'deactivate'
    if (!await confirm(`Are you sure you want to ${actionName} ${ids.length} selected member${ids.length === 1 ? '' : 's'}?`, { confirmText: status === 1 ? 'Activate' : 'Deactivate', type: status === 1 ? 'primary' : 'danger' })) return
    
    setFormLoading(true)
    try {
      await api.put(
        MEMBER_ENDPOINTS.BULK_UPDATE_STATUS,
        { userIds: ids, status },
        { headers: { 'Content-Type': 'application/json' } }
      )
      toast.success(`${ids.length} member${ids.length === 1 ? '' : 's'} ${actionName}d successfully`)
      setSelectedUsers([])
      await fetchUsers()
    } catch (err) {
      if (!err.isToastShown) {
        toast.error(err.response?.data?.message || `Failed to bulk ${actionName} members`)
      }
    } finally {
      setFormLoading(false)
    }
  }

  const handleView = async (user) => {
    setViewingUser(user)
    setViewTab('chart')
    setTreeZoom(1)
    setTreePan({ x: 0, y: 0 })
    setIsViewModalOpen(true)
    
    setMembersLoading(true)
    try {
      const headId = user.parentHeadId || user.family_head?.id || user.family_head?._id || user.family_head_id || user.parent_member_id || user.id || user._id
      const res = await api.get(MEMBER_ENDPOINTS.GET_FAMILY_MEMBERS(headId), { params: { limit: 100 } })
      setFamilyMembers(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Failed to fetch family members', err)
    } finally {
      setMembersLoading(false)
    }
  }

  // Auto-focus and scroll to target member card in tree modal
  useEffect(() => {
    if (isViewModalOpen && viewingUser && viewTab === 'chart') {
      const timer = setTimeout(() => {
        const el = document.getElementById('focused-tree-node')
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' })
        }
      }, 250)
      return () => clearTimeout(timer)
    }
  }, [isViewModalOpen, viewingUser, viewTab, familyMembers])

  const closeViewModal = () => {
    setIsViewModalOpen(false)
    setViewingUser(null)
    setFamilyMembers([])
    setTreeZoom(1)
    setTreePan({ x: 0, y: 0 })
  }

  const clearFilters = () => {
    setSearchQuery('')
    setFilters({
      gender: '',
      status: ''
    })
  }

  const [exporting, setExporting] = useState(false)

  const handleExportExcel = async () => {
    try {
      setExporting(true)
      const params = { _t: Date.now() }
      if (searchQuery) params.search = searchQuery
      if (filters.gender) params.gender = filters.gender
      if (filters.status !== '') params.status = filters.status
      if (filters.city_id) params.city_id = filters.city_id
      if (filters.patti_para_pargana) params.patti_para_pargana = filters.patti_para_pargana

      const response = await api.get(MEMBER_ENDPOINTS.EXPORT_MEMBERS, {
        params,
        responseType: 'blob'
      })

      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      })
      saveAs(blob, `Family_Registry_${new Date().toISOString().slice(0, 10)}.xlsx`)
      toast.success('Family registry exported successfully')
    } catch (err) {
      console.error('Export error:', err)
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text()
          const json = JSON.parse(text)
          toast.error(json.message || 'Failed to export Excel')
        } catch {
          toast.error('Failed to export Excel')
        }
      } else {
        toast.error(err.response?.data?.message || err.message || 'Failed to export Excel')
      }
    } finally {
      setExporting(false)
    }
  }


  // ---- Bulk Import Handlers ----

  const handleDownloadTemplate = async () => {
    try {
      const wb = new ExcelJS.Workbook()
      const ws = wb.addWorksheet('Members Template')

      ws.columns = [
        { header: 'First Name', key: 'first_name', width: 18 },
        { header: 'Middle Name', key: 'middle_name', width: 18 },
        { header: 'Last Name', key: 'last_name', width: 18 },
        { header: 'Peta Jati', key: 'peta_jati', width: 18 },
        { header: 'Mobile Number', key: 'number', width: 20 },
        { header: 'Email', key: 'email', width: 28 },
        { header: 'Gender', key: 'gender', width: 14 },
        { header: 'Date of Birth', key: 'dob', width: 18 },
        { header: 'Anniversary', key: 'anniversary', width: 18 },
        { header: 'Blood Group', key: 'blood_group', width: 14 },
        { header: 'Relation', key: 'relation', width: 16 },
        { header: 'Patti / Para / Pargana', key: 'patti_para_pargana', width: 22 },
        { header: 'Address', key: 'address', width: 30 },
        { header: 'Is Family Head', key: 'is_family_head', width: 16 }
      ]

      // Style header row
      const headerRow = ws.getRow(1)
      headerRow.eachCell((cell, colNum) => {
        const isRequired = [1, 5].includes(colNum)
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isRequired ? 'FF4F46E5' : 'FF818CF8' } }
        cell.font = { color: { argb: 'FFFFFFFF' }, bold: true, size: 11 }
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
        cell.border = {
          top: { style: 'thin' }, left: { style: 'thin' },
          bottom: { style: 'thin' }, right: { style: 'thin' }
        }
      })
      headerRow.height = 30

      // Example row 1 — Family Head
      ws.addRow([
        'Ramesh', 'Kumar', 'Choudhary', 'પાયા', '9876543210', 'ramesh@email.com',
        'Male', '15-08-1975', '20-11-2000', 'O+', 'Self', 'Main Patti', '123 Main Street, Surat', 'Yes'
      ])
      // Example row 2 — Family Member
      ws.addRow([
        'Priya', 'Ramesh', 'Choudhary', 'પાયા', '9876543211', '',
        'Female', '05-06-1978', '', 'B+', 'Spouse', 'Main Patti', '', 'No'
      ])
      // Example row 3 — Child
      ws.addRow([
        'Raj', 'Ramesh', 'Choudhary', 'પાયા', '9876543212', '',
        'Male', '12-03-2005', '', 'A+', 'Son', 'Main Patti', '', 'No'
      ])

      // Style example rows
      for (let r = 2; r <= 4; r++) {
        const row = ws.getRow(r)
        row.eachCell(cell => {
          cell.alignment = { vertical: 'middle', horizontal: 'left' }
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
          }
        })
        if (r === 2) row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F9FF' } }
      }

      // Notes row
      const notesRow = ws.addRow([])
      const notesCell = ws.getCell(`A${notesRow.number}`)
      notesCell.value = '* Required fields | Relation: Self/Spouse/Son/Daughter/Father/Mother/Brother/Sister/Other | Date format: DD-MM-YYYY | Is Family Head: Yes/No | Peta Jati: પાયા / ખાગડા / વાઘડા / કાળની / Any custom'
      notesCell.font = { italic: true, color: { argb: 'FF6B7280' }, size: 9 }
      ws.mergeCells(`A${notesRow.number}:N${notesRow.number}`)

      const buffer = await wb.xlsx.writeBuffer()
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      saveAs(blob, 'Members_Import_Template.xlsx')
      toast.success('Template downloaded successfully!')
    } catch (err) {
      toast.error('Failed to download template')
      console.error(err)
    }
  }

  const IMPORT_COLUMNS = [
    'First Name', 'Middle Name', 'Last Name', 'Peta Jati', 'Mobile Number',
    'Email', 'Gender', 'Date of Birth', 'Anniversary',
    'Blood Group', 'Relation', 'Patti / Para / Pargana', 'Address', 'Is Family Head'
  ]
  const REQUIRED_COLS = ['First Name', 'Mobile Number']

  const extractCellValue = (cell) => {
    if (!cell || cell.value === null || cell.value === undefined) return ''
    const val = cell.value
    if (typeof val === 'object') {
      if (val.text !== undefined) return String(val.text).trim()
      if (Array.isArray(val.richText)) return val.richText.map(t => t.text || '').join('').trim()
      if (val.result !== undefined) return String(val.result).trim()
      if (val instanceof Date) {
        if (isNaN(val.getTime())) return ''
        const d = String(val.getDate()).padStart(2, '0')
        const m = String(val.getMonth() + 1).padStart(2, '0')
        return `${d}-${m}-${val.getFullYear()}`
      }
    }
    return String(val).trim()
  }

  const normalizeHeader = (raw) => {
    const clean = String(raw || '').replace(/[\*:]/g, '').replace(/[\s_-]+/g, ' ').trim().toLowerCase()
    if (clean === 'first name' || clean === 'firstname' || clean === 'first') return 'First Name'
    if (clean === 'middle name' || clean === 'middlename' || clean === 'middle') return 'Middle Name'
    if (clean === 'last name' || clean === 'lastname' || clean === 'surname' || clean === 'last') return 'Last Name'
    if (clean === 'peta jati' || clean === 'petajati' || clean === 'sub caste' || clean === 'subcaste' || clean === 'પેટા જાતિ' || clean === 'પેટાજાતિ') return 'Peta Jati'
    if (clean === 'mobile number' || clean === 'mobile' || clean === 'mob' || clean === 'phone' || clean === 'number' || clean === 'contact' || clean === 'phone number') return 'Mobile Number'
    if (clean === 'email' || clean === 'email id' || clean === 'mail') return 'Email'
    if (clean === 'gender' || clean === 'sex') return 'Gender'
    if (clean === 'date of birth' || clean === 'dob' || clean === 'birth date') return 'Date of Birth'
    if (clean === 'anniversary' || clean === 'anniversary date' || clean === 'wedding date') return 'Anniversary'
    if (clean === 'blood group' || clean === 'bloodgroup' || clean === 'blood') return 'Blood Group'
    if (clean === 'relation' || clean === 'relationship') return 'Relation'
    if (clean === 'patti' || clean === 'para' || clean === 'pargana' || clean === 'patti / para / pargana' || clean === 'patti/para/pargana') return 'Patti / Para / Pargana'
    if (clean === 'address' || clean === 'full address') return 'Address'
    if (clean === 'is family head' || clean === 'family head' || clean === 'head' || clean === 'is head') return 'Is Family Head'
    return String(raw || '').trim()
  }

  const parseImportFile = async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = async (e) => {
        try {
          const wb = new ExcelJS.Workbook()
          await wb.xlsx.load(e.target.result)
          const ws = wb.worksheets[0]
          if (!ws) return resolve({ rows: [], errors: [] })

          const headers = []
          ws.getRow(1).eachCell((cell, col) => {
            const rawVal = extractCellValue(cell)
            if (rawVal) {
              headers[col] = normalizeHeader(rawVal)
            }
          })

          const rows = []
          const parseErrors = []

          ws.eachRow((row, rowIndex) => {
            if (rowIndex === 1) return // skip header

            // Skip template notes/instructions row
            const firstCellVal = extractCellValue(row.getCell(1))
            if (firstCellVal.startsWith('*') && (firstCellVal.toLowerCase().includes('required') || firstCellVal.toLowerCase().includes('note'))) {
              return
            }

            const obj = {}
            headers.forEach((h, col) => {
              if (!h) return
              let val = extractCellValue(row.getCell(col))
              // Clean mobile number if float .0 was appended
              if (h === 'Mobile Number') {
                if (val.endsWith('.0')) val = val.slice(0, -2)
                val = val.replace(/[\s-]/g, '')
              }
              obj[h] = val
            })

            // Set aliases for convenience
            if (obj['First Name']) obj['first_name'] = obj['First Name']
            if (obj['Middle Name']) obj['middle_name'] = obj['Middle Name']
            if (obj['Last Name']) obj['last_name'] = obj['Last Name']
            if (obj['Mobile Number']) {
              obj['number'] = obj['Mobile Number']
              obj['mobile'] = obj['Mobile Number']
            }

            // skip completely blank rows
            const vals = Object.values(obj).filter(Boolean)
            if (vals.length === 0) return

            const rowErrors = []
            if (!String(obj['First Name'] || '').trim()) {
              rowErrors.push('First Name is required')
            }
            if (!String(obj['Mobile Number'] || '').trim()) {
              rowErrors.push('Mobile Number is required')
            }

            rows.push({ rowIndex, data: obj, errors: rowErrors })
          })

          resolve({ rows, errors: parseErrors })
        } catch (err) { reject(err) }
      }
      reader.onerror = reject
      reader.readAsArrayBuffer(file)
    })
  }

  const handleImportFileChange = async (file) => {
    if (!file) return
    const ext = file.name.split('.').pop().toLowerCase()
    if (!['xlsx', 'xls'].includes(ext)) {
      toast.error('Please upload a valid Excel file (.xlsx or .xls)')
      return
    }
    setImportFile(file)
    try {
      const { rows, errors } = await parseImportFile(file)
      setImportPreviewRows(rows)
      setImportPreviewErrors(errors)
      setImportStep('preview')
    } catch (err) {
      toast.error('Failed to read Excel file. Please use the template.')
    }
  }

  const handleImportSubmit = async () => {
    if (!importFile) return
    setImportLoading(true)
    try {
      const formData = new FormData()
      formData.append('file', importFile)
      const res = await api.post(MEMBER_ENDPOINTS.BULK_IMPORT, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      const result = res.data?.data || res.data || {}
      setImportResult(result)
      setImportStep('result')
      if ((result.created_count || 0) > 0) {
        fetchUsers()
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed. Please check your file and try again.')
    } finally {
      setImportLoading(false)
    }
  }

  const handleCloseImportModal = () => {
    setIsImportModalOpen(false)
    setImportStep('upload')
    setImportFile(null)
    setImportPreviewRows([])
    setImportPreviewErrors([])
    setImportResult(null)
    setImportDragOver(false)
    if (importFileRef.current) importFileRef.current.value = ''
  }

  return (
    <div className="space-y-4">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Family Registry</h2>
          <p className="text-xs text-text-secondary mt-0.5">Manage family units, members, and relations</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            placeholder="Search by name, phone, city, patti..."
            value={searchQuery}
            onChange={(e) => {
              setSearchValue(e.target.value)
              setPage(1)
            }}
            onClear={() => {
              setSearchValue('')
              setPage(1)
            }}
            wrapperClassName="w-64 sm:w-80"
          />

          <FilterPopover
            isOpen={showFilters}
            width="w-[300px] sm:w-[480px]"
            onToggle={() => {
              setDraftFilters(filters)
              setShowFilters(!showFilters)
            }}
            onClose={() => setShowFilters(false)}
            activeCount={
              (filters.gender ? 1 : 0) +
              (filters.status ? 1 : 0) +
              (Array.isArray(filters.state_id) ? filters.state_id.length : (filters.state_id ? 1 : 0)) +
              (Array.isArray(filters.district_id) ? filters.district_id.length : (filters.district_id ? 1 : 0)) +
              (Array.isArray(filters.city_id) ? filters.city_id.length : (filters.city_id ? 1 : 0)) +
              (Array.isArray(filters.village) ? filters.village.length : (filters.village ? 1 : 0)) +
              (Array.isArray(filters.patti_para_pargana) ? filters.patti_para_pargana.length : (filters.patti_para_pargana ? 1 : 0))
            }
            onClear={() => {
              const resetObj = {
                gender: '',
                status: '',
                state_id: [],
                district_id: [],
                city_id: [],
                village: [],
                patti_para_pargana: []
              }
              setDraftFilters(resetObj)
              setFilters(resetObj)
              setPage(1)
              setShowFilters(false)
            }}
            onApply={() => {
              setFilters(draftFilters)
              setPage(1)
              setShowFilters(false)
            }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* State Multi-Select */}
              <Select
                label="State"
                multiple={true}
                value={draftFilters.state_id || []}
                onChange={(val) => setDraftFilters(current => ({ ...current, state_id: val }))}
                placeholder="All States"
                searchable={true}
                options={filterStates.map(s => ({
                  label: s.state || s.name || '',
                  value: String(s.id || s._id)
                }))}
              />

              {/* District Multi-Select */}
              <Select
                label="District"
                multiple={true}
                value={draftFilters.district_id || []}
                onChange={(val) => setDraftFilters(current => ({ ...current, district_id: val }))}
                placeholder="All Districts"
                searchable={true}
                options={filterDistricts.map(d => ({
                  label: d.district || d.name || '',
                  value: String(d.id || d._id)
                }))}
              />

              {/* City Multi-Select */}
              <Select
                label="City"
                multiple={true}
                value={draftFilters.city_id || []}
                onChange={(val) => setDraftFilters(current => ({ ...current, city_id: val }))}
                placeholder="All Cities"
                searchable={true}
                options={filterCities.map(c => ({
                  label: c.city || c.name || '',
                  value: String(c.id || c._id)
                }))}
              />

              {/* Village Multi-Select */}
              <Select
                label="Village / Gam"
                multiple={true}
                value={draftFilters.village || []}
                onChange={(val) => setDraftFilters(current => ({ ...current, village: val }))}
                placeholder="All Villages"
                searchable={true}
                options={filterVillages.map(v => ({
                  label: v.village || v.name || '',
                  value: v.village || v.name || String(v.id || v._id)
                }))}
              />

              {/* Patti / Para / Pargana Multi-Select */}
              <Select
                label="Patti / Para / Pargana"
                multiple={true}
                value={draftFilters.patti_para_pargana || []}
                onChange={(val) => setDraftFilters(current => ({ ...current, patti_para_pargana: val }))}
                placeholder="All Patti / Para / Pargana"
                searchable={true}
                options={filterPattis.map(p => ({
                  label: p.name || p.patti_para_pargana || '',
                  value: p.name || p.patti_para_pargana || ''
                }))}
              />

              {/* Gender Select */}
              <Select
                label="Gender"
                value={draftFilters.gender || ''}
                onChange={(val) => setDraftFilters(current => ({ ...current, gender: val }))}
                placeholder="All Genders"
                searchable={false}
                options={[
                  { label: 'All Genders', value: '' },
                  { label: 'Male', value: 'Male' },
                  { label: 'Female', value: 'Female' },
                  { label: 'Other', value: 'Other' }
                ]}
              />

              {/* Status Select */}
              <Select
                label="Status"
                value={draftFilters.status || ''}
                onChange={(val) => setDraftFilters(current => ({ ...current, status: val }))}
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
          
          {canEditMembers && selectedUsers.length > 0 && (
            <div className="flex items-center gap-2 bg-surface-secondary border border-border p-1 rounded-xl shadow-sm">
              <span className="text-xs font-semibold text-text-secondary px-2">{selectedUsers.length} selected:</span>
              <button
                type="button"
                onClick={() => handleBulkUpdateStatus(1)}
                disabled={formLoading}
                className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-all disabled:opacity-50 shadow-sm cursor-pointer"
              >
                <CheckCircle className="w-3.5 h-3.5" /> Active
              </button>
              <button
                type="button"
                onClick={() => handleBulkUpdateStatus(0)}
                disabled={formLoading}
                className="flex items-center gap-1.5 bg-rose-500 hover:bg-rose-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-all disabled:opacity-50 shadow-sm cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" /> Inactive
              </button>
              <button
                type="button"
                onClick={() => setSelectedUsers([])}
                disabled={formLoading}
                className="p-1.5 text-text-secondary hover:text-text hover:bg-surface rounded-lg transition-colors cursor-pointer"
                title="Clear selection"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <Button
            onClick={handleExportExcel}
            disabled={exporting}
            isLoading={exporting}
            variant="secondary"
            icon={<Download className="w-4 h-4" />}
            className="h-10 border-border text-text hover:bg-surface-secondary"
          >
            {exporting ? 'Exporting...' : 'Export'}
          </Button>
          {/* Import button hidden temporarily */}
          {!permissions.canAdd && !permissions.isSuperAdmin ? null : (
            <Button
              onClick={handleCreate}
              variant="primary"
              icon={<Plus className="w-4 h-4" />}
              className="h-10"
            >
              Add Member
            </Button>
          )}
        </div>
      </div>

      {/* Operation Status alerts */}
      {error && (
        <div className="rounded-xl border border-error-border bg-error-bg p-3 text-sm text-error-text flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="text-xs font-semibold underline cursor-pointer">Dismiss</button>
        </div>
      )}


      {/* Removed the inline filter panel, moved it into a dropdown below the button */}

      {/* Main Table view */}
      <Table
        columns={[
          ...(canEditMembers ? [{
            key: 'select',
            header: '',
            align: 'left',
            className: 'w-12',
            headerRender: () => {
              const currentPageIds = groupedUsers.map(u => String(u.id || u._id)).filter(Boolean);
              const selectedSet = new Set(selectedUsers.map(String));
              const isAllSelected = currentPageIds.length > 0 && currentPageIds.every(id => selectedSet.has(id));
              const isSomeSelected = !isAllSelected && currentPageIds.some(id => selectedSet.has(id));
              return (
                <div className="flex items-center justify-center">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 rounded border-border text-primary focus:ring-primary cursor-pointer accent-primary disabled:opacity-40 disabled:cursor-not-allowed"
                    checked={isAllSelected}
                    ref={el => { if (el) el.indeterminate = isSomeSelected; }}
                    disabled={loading || groupedUsers.length === 0}
                    onChange={handleSelectAll}
                  />
                </div>
              );
            },
            render: (user) => {
              const uId = String(user.id || user._id);
              return (
                <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 rounded border-border text-primary focus:ring-primary cursor-pointer accent-primary"
                    checked={selectedUsers.map(String).includes(uId)}
                    onChange={() => handleSelectUser(uId)}
                  />
                </div>
              );
            }
          }] : []),
          {
            key: 'name',
            header: 'Name',
            className: 'min-w-[240px]',
            render: (user) => {
              const headId = String(user.id || user._id)
              const isCollapsed = collapsedHeads.includes(headId)
              return (
                <div className="flex items-center gap-2" style={{ paddingLeft: user.isGroupChild ? '1.75rem' : '0' }}>
                  {user.isGroupParent && user.hasChildren ? (
                    <button
                      type="button"
                      onClick={(e) => toggleExpand(headId, e)}
                      className="p-1 hover:bg-surface-secondary rounded-lg transition-colors text-text-secondary hover:text-text cursor-pointer shrink-0"
                    >
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : ''}`} />
                    </button>
                  ) : (
                    <div className="w-5.5 shrink-0" />
                  )}
                  <div className="flex items-center gap-2.5 whitespace-nowrap">
                    <div 
                      onClick={(e) => {
                        const imgSrc = user.image || user.profile_image ? assetUrl(user.image || user.profile_image) : ''
                        if (imgSrc) {
                          e.stopPropagation();
                          setImagePreview({ url: imgSrc, title: `${user.name} (${user.relation || 'Member'})` });
                        }
                      }}
                      style={{ width: '32px', height: '32px', minWidth: '32px', minHeight: '32px', maxWidth: '32px', maxHeight: '32px' }}
                      className={`w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-xs text-primary shrink-0 overflow-hidden shadow-xs ${user.image || user.profile_image ? 'cursor-pointer hover:ring-2 hover:ring-primary/40 transition-all' : ''}`}
                      title={user.image || user.profile_image ? "Click to view photo (Zoom/Pan)" : ""}
                    >
                      {user.image || user.profile_image ? (
                        <img src={assetUrl(user.image || user.profile_image)} alt={user.name} className="w-full h-full object-cover block" />
                      ) : (
                        (user.name || 'U').charAt(0).toUpperCase()
                      )}
                    </div>
                    <span className="font-semibold text-text capitalize">{user.name}</span>
                    {user.peta_jati && (
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 font-bold shrink-0">
                        {user.peta_jati}
                      </span>
                    )}
                    {user.isGroupParent || user.relation === 'Self' || user.familyHead ? (
                      <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-medium shrink-0">
                        <span>Family Head (મુખ્ય)</span>
                        <span 
                          className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary text-white text-[11px] font-bold shrink-0 select-none"
                          style={{ lineHeight: 0 }}
                        >
                          <span className="translate-y-[-0.5px]">{user.childrenCount ?? 0}</span>
                        </span>
                      </span>
                    ) : (
                      <span
                        onClick={(e) => {
                          e.stopPropagation()
                          setGuideRelation(user.relation === 'Spouse' ? 'Wife' : user.relation)
                        }}
                        className="text-xs px-2 py-0.5 rounded-full bg-surface-secondary hover:bg-primary/10 hover:text-primary hover:border-primary/30 text-text-secondary border border-border/60 font-medium shrink-0 transition-colors cursor-pointer"
                        title="Click to view relation explanation (સંબંધ સમજૂતી)"
                      >
                        {getRelationDisplay(user.relation === 'Spouse' ? 'Wife' : user.relation)}
                      </span>
                    )}
                  </div>
                </div>
              )
            }
          },
          {
            key: 'contact',
            header: 'Contact Info',
            className: 'min-w-[180px]',
            render: (user) => (
              <div className="flex flex-col gap-0.5">
                <div className="text-sm font-mono font-medium text-text flex items-center gap-1.5">
                  <Phone className="w-3 h-3 text-text-secondary opacity-70 shrink-0" />
                  <span>{user.phone || user.number || '-'}</span>
                </div>
                <div className="text-xs text-text-secondary truncate max-w-[200px] flex items-center gap-1.5">
                  <Mail className="w-3 h-3 text-text-secondary opacity-70 shrink-0" />
                  <span className="truncate">{user.email || <span className="opacity-50 italic">No Email</span>}</span>
                </div>
              </div>
            )
          },
          {
            key: 'location',
            header: 'Location (સ્થળ)',
            className: 'min-w-[200px]',
            render: (user) => {
              const village = user.village_name || user.village
              const city = user.city_name || user.city
              const district = user.district_name || user.district
              const taluka = user.taluka_name || user.taluka
              const patti = user.patti_name || user.patti_para_pargana || user.patti

              const primaryPlace = [village, city].filter(Boolean).join(' / ')
              const subPlace = [taluka, district].filter(Boolean).join(', ')

              if (!primaryPlace && !subPlace && !patti) {
                return <span className="text-sm text-text-secondary opacity-50">-</span>
              }

              return (
                <div className="flex flex-col gap-1 text-xs">
                  {primaryPlace && (
                    <div className="font-semibold text-text flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span>{primaryPlace}</span>
                    </div>
                  )}
                  {subPlace && (
                    <div className="text-text-secondary pl-5 text-[11px]">
                      {subPlace}
                    </div>
                  )}
                  {patti && (
                    <div className="pl-5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20">
                        {patti}
                      </span>
                    </div>
                  )}
                </div>
              )
            }
          },
          {
            key: 'gender',
            header: 'Gender',
            render: (user) => (
              <div className="text-sm text-text-secondary">{user.gender || '-'}</div>
            )
          },
          {
            key: 'status',
            header: 'Status',
            render: (user) => {
              const targetId = user.id || user._id;
              const prevStatus = Number(user.status ?? 1);
              return (
                <div className="flex items-center gap-2">
                  <label className={`relative inline-flex items-center ${canEditMembers ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}>
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      disabled={!canEditMembers}
                      checked={prevStatus === 1}
                      onChange={async (e) => {
                        if (!canEditMembers || !targetId) return;
                        const newStatus = e.target.checked ? 1 : 0;
                        updateUserStatusInState(targetId, newStatus);
                        try {
                          await api.put(MEMBER_ENDPOINTS.UPDATE_MEMBER(targetId), { status: newStatus }, { headers: { 'Content-Type': 'application/json' } });
                          toast.success(`Member marked as ${newStatus === 1 ? 'Active' : 'Inactive'}`);
                        } catch (err) {
                          console.error("Failed to update status", err);
                          updateUserStatusInState(targetId, prevStatus);
                          if (!err.isToastShown) {
                            toast.error(err.response?.data?.message || 'Failed to update status');
                          }
                        }
                      }}
                    />
                    <div className="w-9 h-5 bg-surface-secondary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                    <span className="ml-2 text-sm font-medium text-text-secondary">
                      {prevStatus === 1 ? 'Active' : 'Inactive'}
                    </span>
                  </label>
                </div>
              );
            }
          },
          {
            key: 'actions',
            header: 'Actions',
            align: 'left',
            render: user=> ( <div className="flex items-center justify-start gap-2">
                <button onClick={() => handleView(user)} className="p-2 text-indigo-500 hover:text-indigo-600 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-xl transition-all" title="View Profile">
                  <Eye className="w-3.5 h-3.5" />
                </button>
                {!permissions.canEdit && !permissions.isSuperAdmin ? null : (
                  <button onClick={() => handleEdit(user)} className="p-2 text-primary hover:text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl transition-all" title="Edit Profile">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
                {!permissions.canDelete && !permissions.isSuperAdmin ? null : (
                  <button onClick={() => handleDelete(user)} className="p-2 text-error-text hover:text-error bg-error-bg hover:bg-error/20 border border-error-border rounded-xl transition-all" title="Delete Member">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )
          }
        ]}
        data={visibleUsers}
        keyField="id"
        loading={loading}
        disableMobileCard={true}
        selectedRows={selectedUsers}
        onSelectionChange={setSelectedUsers}
        onBulkStatus={canEditMembers ? (ids, newStatus) => handleBulkUpdateStatus(newStatus, ids) : undefined}
        bulkStatusLabels={{ active: 'Active', inactive: 'Inactive' }}
        rowClassName={(user) => selectedUsers.map(String).includes(String(user.id || user._id)) ? 'bg-primary/5' : ''}
        emptyState={{
          icon: UsersIcon,
          title: 'No Members found',
          description: 'Try expanding your search criteria or register a new member',
          actionLabel: (permissions.canAdd || permissions.isSuperAdmin) ? 'Add Member' : undefined,
          onAction: (permissions.canAdd || permissions.isSuperAdmin) ? handleCreate : undefined
        }}
        pagination={{
          currentPage,
          totalPages,
          total: pagination.total,
          pageNumbers,
          loading,
          onPageChange: setPage,
          limit,
          onLimitChange: (newLimit) => { setLimit(newLimit); setPage(1); }
        }}
      />

      {/* Editor Modal overlay */}
      <Modal
        isOpen={isModalOpen}
        title={selectedUser ? 'Edit Member' : 'Add New Member'}
        onClose={handleCloseModal}
        maxWidth="max-w-6xl"
      >
        <UserForm user={selectedUser} targetMemberId={editTargetMemberId} roles={roles} onSubmit={handleSubmit} isLoading={formLoading} onCancel={handleCloseModal} />
      </Modal>

      {/* View Details & Family Tree Modal */}
      <Modal
        isOpen={isViewModalOpen}
        title="Family & Member Details"
        onClose={closeViewModal}
        maxWidth="max-w-5xl"
      >
        {viewingUser && (
          <div className="space-y-4">
            {/* View Mode Tabs */}
            {/* View Mode Tabs & Zoom Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/80 pb-3">
              <div className="flex items-center gap-2 bg-surface-secondary/80 p-1 rounded-2xl border border-border/60">
                <button
                  type="button"
                  onClick={() => setViewTab('chart')}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    viewTab === 'chart'
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-text-secondary hover:text-text'
                  }`}
                >
                  <Network className="w-3.5 h-3.5" />
                  <span>Family Tree Chart</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewTab('details')}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    viewTab === 'details'
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-text-secondary hover:text-text'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>Profile & Members List</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                {/* Interactive Zoom & Pan Controls for Family Tree */}
                {viewTab === 'chart' && (
                  <div className="flex items-center gap-2">
                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-text-secondary bg-surface-secondary/70 border border-border px-2.5 py-1 rounded-full select-none">
                      <Move className="w-3 h-3 text-primary" /> Drag to move
                    </span>
                    <div className="flex items-center gap-1 bg-surface-secondary border border-border/80 px-2 py-1 rounded-2xl shadow-xs">
                      <button
                        type="button"
                        onClick={() => setTreeZoom(z => Math.max(0.4, Number((z - 0.15).toFixed(2))))}
                        className="p-1.5 hover:bg-surface rounded-xl text-text-secondary hover:text-text cursor-pointer transition-colors"
                        title="Zoom Out (-)"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => { setTreeZoom(1); setTreePan({ x: 0, y: 0 }); }}
                        className="px-2 py-0.5 text-[11px] font-bold text-text-secondary hover:text-primary hover:bg-surface rounded-lg cursor-pointer transition-colors"
                        title="Reset View (100%)"
                      >
                        {Math.round(treeZoom * 100)}%
                      </button>
                      <button
                        type="button"
                        onClick={() => setTreeZoom(z => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
                        className="p-1.5 hover:bg-surface rounded-xl text-text-secondary hover:text-text cursor-pointer transition-colors"
                        title="Zoom In (+)"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => { setTreeZoom(1); setTreePan({ x: 0, y: 0 }); }}
                        className="p-1.5 hover:bg-surface rounded-xl text-text-secondary hover:text-text cursor-pointer transition-colors"
                        title="Reset Pan & Zoom"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="text-xs text-text-secondary font-medium">
                  Family Total: <span className="font-bold text-primary">{Math.max(1, familyMembers.length)} Members</span>
                </div>
              </div>
            </div>

            {/* TAB 1: VISUAL FAMILY TREE CHART (MATCHING REFERENCE DIAGRAM) */}
            {viewTab === 'chart' && (
              <div className="py-2">
                {membersLoading ? (
                  <div className="py-20 text-center text-xs text-text-secondary font-medium">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto text-primary mb-2" />
                    Loading family tree...
                  </div>
                ) : (() => {
                  const allList = familyMembers.length > 0 ? familyMembers : [viewingUser]
                  const head = allList.find(m => m.relation === 'Self' || m.familyHead || String(m.id || m._id) === String(viewingUser.family_head?.id || viewingUser.id)) || viewingUser
                  const others = allList.filter(m => String(m.id || m._id) !== String(head.id || head._id) && m.relation !== 'Self')
                  
                  // Categorize relatives (handling multiple naming & case variations)
                  const isMatchRelation = (rel, target) => {
                    if (!rel) return false
                    const clean = rel.toString().trim().toLowerCase().replace(/[^a-z0-9]/g, '')
                    const targetClean = target.toLowerCase().replace(/[^a-z0-9]/g, '')
                    return clean === targetClean || clean.includes(targetClean)
                  }

                  const grandfather = others.find(m => isMatchRelation(m.relation, 'grandfather') || isMatchRelation(m.relation, 'dada') || isMatchRelation(m.relation, 'nana'))
                  const grandmother = others.find(m => isMatchRelation(m.relation, 'grandmother') || isMatchRelation(m.relation, 'dadi') || isMatchRelation(m.relation, 'nani'))

                  const father = others.find(m => isMatchRelation(m.relation, 'father') || isMatchRelation(m.relation, 'pappa') || isMatchRelation(m.relation, 'pitaji'))
                  const mother = others.find(m => isMatchRelation(m.relation, 'mother') || isMatchRelation(m.relation, 'mummy') || isMatchRelation(m.relation, 'mataji'))

                  const uncles = others.filter(m => isMatchRelation(m.relation, 'uncle') || isMatchRelation(m.relation, 'kaka') || isMatchRelation(m.relation, 'mama') || isMatchRelation(m.relation, 'fua'))
                  const aunts = others.filter(m => isMatchRelation(m.relation, 'aunt') || isMatchRelation(m.relation, 'kaki') || isMatchRelation(m.relation, 'mami') || isMatchRelation(m.relation, 'foi'))

                  // Spouses & In-Laws
                  const rawSpouses = others.filter(m => ['spouse', 'wife', 'husband', 'patni', 'pati'].some(r => isMatchRelation(m.relation, r)))
                  const bhabhis = others.filter(m => ['bhabhi', 'bhabhiji', 'sister-in-law', 'sisterinlaw'].some(r => isMatchRelation(m.relation, r)))

                  const brothers = others.filter(m => isMatchRelation(m.relation, 'brother') || isMatchRelation(m.relation, 'bhai'))
                  const sisters = others.filter(m => isMatchRelation(m.relation, 'sister') || isMatchRelation(m.relation, 'ben') || isMatchRelation(m.relation, 'bahen'))
                  const cousins = others.filter(m => isMatchRelation(m.relation, 'cousin'))
                  const nephews = others.filter(m => isMatchRelation(m.relation, 'nephew') || isMatchRelation(m.relation, 'bhatrijo'))
                  const nieces = others.filter(m => isMatchRelation(m.relation, 'niece') || isMatchRelation(m.relation, 'bhatriji'))

                  const sons = others.filter(m => isMatchRelation(m.relation, 'son') || isMatchRelation(m.relation, 'dikro') || isMatchRelation(m.relation, 'beta'))
                  const daughters = others.filter(m => isMatchRelation(m.relation, 'daughter') || isMatchRelation(m.relation, 'dikri') || isMatchRelation(m.relation, 'beti'))
                  const sonsInLaw = others.filter(m => isMatchRelation(m.relation, 'son-in-law') || isMatchRelation(m.relation, 'jamai'))
                  const daughtersInLaw = others.filter(m => isMatchRelation(m.relation, 'daughter-in-law') || isMatchRelation(m.relation, 'vahu') || isMatchRelation(m.relation, 'bahu'))
                  const otherChildren = others.filter(m => isMatchRelation(m.relation, 'child'))
                  const allChildren = [...sons, ...daughters, ...sonsInLaw, ...daughtersInLaw, ...otherChildren]

                  const grandsons = others.filter(m => isMatchRelation(m.relation, 'grandson') || isMatchRelation(m.relation, 'poutra') || isMatchRelation(m.relation, 'dohitra'))
                  const granddaughters = others.filter(m => isMatchRelation(m.relation, 'granddaughter') || isMatchRelation(m.relation, 'poutri') || isMatchRelation(m.relation, 'dohitri'))
                  const allGrandchildren = [...grandsons, ...granddaughters]

                  // Match Head Spouse vs Brother's Wife (Bhabhi)
                  const headSpouseCandidates = rawSpouses.filter(s => {
                    if (s.spouse_id && String(s.spouse_id) === String(head.id || head._id)) return true
                    // Check if middle name matches brother
                    const sMiddle = (s.middle_name || '').toLowerCase()
                    const isBrotherSpouse = brothers.some(b => {
                      const bFirst = (b.first_name || '').toLowerCase()
                      return bFirst && sMiddle && (sMiddle.includes(bFirst) || bFirst.includes(sMiddle))
                    })
                    return !isBrotherSpouse
                  })
                  const spouse = headSpouseCandidates[0] || rawSpouses[0] || null

                  // Pool of available Bhabhis (either explicitly marked Bhabhi, or extra Wife matching brother)
                  const availableBhabhis = [
                    ...bhabhis,
                    ...rawSpouses.filter(s => String(s.id || s._id) !== String(spouse?.id || spouse?._id))
                  ]
                  
                  // Uncategorized / Remaining members
                  const processedIds = new Set([
                    head?.id || head?._id,
                    grandfather?.id || grandfather?._id,
                    grandmother?.id || grandmother?._id,
                    father?.id || father?._id,
                    mother?.id || mother?._id,
                    ...uncles.map(u => u.id || u._id),
                    ...aunts.map(a => a.id || a._id),
                    spouse?.id || spouse?._id,
                    ...availableBhabhis.map(bh => bh.id || bh._id),
                    ...brothers.map(b => b.id || b._id),
                    ...sisters.map(s => s.id || s._id),
                    ...cousins.map(c => c.id || c._id),
                    ...nephews.map(n => n.id || n._id),
                    ...nieces.map(n => n.id || n._id),
                    ...allChildren.map(c => c.id || c._id),
                    ...allGrandchildren.map(g => g.id || g._id)
                  ].filter(Boolean).map(String))

                  const extraMembers = others.filter(m => !processedIds.has(String(m.id || m._id)))

                  const formatTitleCase = (str) => {
                    if (!str) return ''
                    return str
                      .toString()
                      .trim()
                      .replace(/[_-]+/g, ' ')
                      .split(/\s+/)
                      .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
                      .join(' ')
                  }
                  const EdrawCard = ({ member, roleLabel, isHead = false }) => {
                    if (!member) return null
                    const fullName = member.name || [member.first_name, member.middle_name, member.last_name].filter(Boolean).join(' ') || roleLabel
                    let rawRole = isHead ? 'Head' : (roleLabel || member.relation || 'Member')
                    if (rawRole && rawRole.toLowerCase() === 'spouse') {
                      rawRole = member.gender === 'Male' ? 'Husband' : 'Wife'
                    }
                    let displayRole = isHead ? 'Head (મુખ્ય)' : getRelationDisplay(rawRole)
                    const imageSrc = member.image || member.profile_image ? assetUrl(member.image || member.profile_image) : ''

                    const isFocused = Boolean(
                      viewingUser && member && (
                        String(viewingUser.id || viewingUser._id) === String(member.id || member._id) ||
                        (viewingUser.member_id && member.member_id && String(viewingUser.member_id) === String(member.member_id)) ||
                        (viewingUser.name && (viewingUser.name.toLowerCase() === (member.name || '').toLowerCase() || viewingUser.name.toLowerCase() === fullName.toLowerCase()))
                      )
                    )
                    return (
                      <div className="flex flex-col items-center">
                        <div 
                          id={isFocused ? 'focused-tree-node' : undefined}
                          className={`w-36 sm:w-40 bg-white dark:bg-slate-900 rounded-2xl transition-all duration-300 flex flex-col items-center select-none relative ${
                            isFocused && isHead
                              ? 'border-2 border-emerald-500 ring-4 ring-emerald-500/30 shadow-2xl scale-105 z-30'
                              : isFocused
                                ? 'border-2 border-emerald-500 ring-4 ring-emerald-500/35 shadow-2xl scale-105 z-30'
                                : isHead 
                                  ? 'border-2 border-amber-400 dark:border-amber-400/90 shadow-lg ring-2 ring-amber-400/25 z-20' 
                                  : 'border border-slate-300 dark:border-slate-700 shadow-xs'
                          } p-2.5 hover:shadow-md`}>
                          
                          {/* Focused Viewing Badge (Emerald Green) */}
                          {isFocused && (
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-[9px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-lg z-30 whitespace-nowrap ring-2 ring-white dark:ring-slate-900">
                              <Eye className="w-2.5 h-2.5 fill-white" />
                              <span>Viewing</span>
                            </div>
                          )}

                          {/* Head Badge (Amber / Gold) */}
                          {isHead && (
                            <div className={`absolute ${isFocused ? 'top-2 right-2' : '-top-3 left-1/2 -translate-x-1/2'} bg-gradient-to-r from-amber-500 to-yellow-500 text-amber-950 text-[9px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-md z-20 border border-yellow-300 ring-2 ring-white dark:ring-slate-900`}>
                              <Crown className="w-2.5 h-2.5 text-yellow-100 fill-yellow-200" />
                              <span>Head</span>
                            </div>
                          )}

                          {/* Photo Box */}
                          <div 
                            className={`w-full h-24 sm:h-28 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center overflow-hidden border border-slate-200 dark:border-slate-700 ${imageSrc ? 'cursor-pointer group/photo' : ''}`}
                            onClick={(e) => {
                              if (imageSrc) {
                                e.stopPropagation();
                                setImagePreview({ url: imageSrc, title: `${fullName} (${displayRole})` });
                              }
                            }}
                            title={imageSrc ? 'Click to preview photo (Zoom/Pan)' : ''}
                          >
                            {imageSrc ? (
                              <div className="relative w-full h-full">
                                <img src={imageSrc} alt={fullName} className="w-full h-full object-cover rounded-xl block group-hover/photo:scale-105 transition-transform duration-200" />
                                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/photo:opacity-100 flex items-center justify-center transition-opacity rounded-xl">
                                  <Eye className="w-5 h-5 text-white drop-shadow-md" />
                                </div>
                              </div>
                            ) : (
                              <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
                                isHead ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                              } shrink-0`}>
                                <User className="w-7 h-7" />
                              </div>
                            )}
                          </div>

                          {/* Name (Title Case) */}
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 text-center mt-2 truncate w-full block" title={fullName}>
                            {formatTitleCase(fullName)}
                          </span>

                          {/* Role Badge (Title Case) */}
                          <div className={`w-full py-0.5 px-2 text-[10px] font-semibold rounded-xl text-center border truncate mt-1 ${
                            isHead 
                              ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/50 font-bold' 
                              : 'bg-blue-50/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-blue-100 dark:border-slate-700'
                          }`}>
                            {formatTitleCase(displayRole)}
                          </div>
                        </div>
                      </div>
                    )
                  }
                  const renderTreeNode = ({
                    member1,
                    member2 = null,
                    label1,
                    label2 = null,
                    isHead1 = false,
                    isHead2 = false,
                    spouseBadge = 'Married',
                    children = [],
                    childrenBadge = null
                  }) => {
                    const validChildren = (children || []).filter(Boolean)
                    const hasChildren = validChildren.length > 0

                    return (
                      <div className="flex flex-col items-center">
                        {/* Node Header (Single Member or Married Couple) */}
                        <div className="flex items-center justify-center relative">
                          <EdrawCard member={member1} roleLabel={label1} isHead={isHead1} />

                          {member2 && (
                            <>
                              <div className="w-12 sm:w-16 h-[2.5px] bg-[#3B5998] relative flex items-center justify-center shrink-0">
                                <span className="px-2.5 py-0.5 rounded-full bg-[#3B5998] text-white font-semibold text-[9px] shadow-sm select-none z-20">
                                  {spouseBadge}
                                </span>
                              </div>
                              <EdrawCard member={member2} roleLabel={label2} isHead={isHead2} />
                            </>
                          )}
                        </div>
                        {hasChildren && (
                          <div className="flex flex-col items-center w-full">
                            <div className="w-[2.5px] h-10 bg-[#3B5998]" />
                            {/* Children Row with Spanning Horizontal Bar */}
                            <div className="flex items-start justify-center relative pt-0">
                              {/* Children Badge pill */}
                              {childrenBadge && (
                                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20">
                                  <span className="px-3.5 py-0.5 rounded-full bg-[#3B5998] text-white font-bold text-[10px] shadow-sm select-none">
                                    {childrenBadge}
                                  </span>
                                </div>
                              )}

                              {validChildren.map((childNode, idx) => (
                                <div key={idx} className="relative flex flex-col items-center px-6 sm:px-10">
                                  {/* Horizontal line starting at 50% of first child, ending at 50% of last child */}
                                  {validChildren.length > 1 && (
                                    <div 
                                      className="absolute top-0 h-[2.5px] bg-[#3B5998]"
                                      style={{
                                        left: idx === 0 ? '50%' : '0%',
                                        right: idx === validChildren.length - 1 ? '50%' : '0%'
                                      }}
                                    />
                                  )}

                                  {/* Vertical stem dropping from horizontal bar into top center of child node with directional arrowhead */}
                                  <div className="flex flex-col items-center">
                                    <div className="w-[2.5px] h-8 bg-[#3B5998]" />
                                    <div className="w-0 h-0 border-l-[4.5px] border-l-transparent border-r-[4.5px] border-r-transparent border-t-[6px] border-t-[#3B5998] -mt-[0.5px]" />
                                  </div>

                                  {/* Child Node */}
                                  {childNode}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  }

                  // ─── BUILD GENEALOGICAL SUB-TREES FROM BOTTOM TO TOP ──────────────────

                  // 1. Grandchildren Level (Level 5) - Grandson / Granddaughter (Beta ka Beta / Beti)
                  const grandchildNodes = allGrandchildren.map(g => (
                    renderTreeNode({
                      member1: g,
                      label1: g.relation
                    })
                  ))

                  // 2. Head's Children Level (Level 4)
                  const pairedChildNodes = []
                  const usedChildIds = new Set()
                  let attachedGrandchildren = false

                  // First: Sons (Beta) + Daughters-in-law (Bahu) -> Grandchildren (Grandson/Granddaughter) attach UNDER SONS!
                  sons.forEach((s, idx) => {
                    const sId = String(s.id || s._id)
                    usedChildIds.add(sId)
                    const dil = daughtersInLaw[idx]
                    const childGrandchildren = !attachedGrandchildren && grandchildNodes.length > 0 ? grandchildNodes : []
                    if (childGrandchildren.length > 0) attachedGrandchildren = true

                    if (dil) {
                      const dilId = String(dil.id || dil._id)
                      usedChildIds.add(dilId)
                      pairedChildNodes.push(
                        renderTreeNode({
                          member1: s,
                          member2: dil,
                          label1: 'Son',
                          label2: 'Daughter In Law',
                          spouseBadge: 'Married',
                          children: childGrandchildren,
                          childrenBadge: childGrandchildren.length > 0 ? 'Children' : null
                        })
                      )
                    } else {
                      pairedChildNodes.push(
                        renderTreeNode({
                          member1: s,
                          label1: 'Son',
                          children: childGrandchildren,
                          childrenBadge: childGrandchildren.length > 0 ? 'Children' : null
                        })
                      )
                    }
                  })

                  // Second: Daughters (Beti) -> Direct child cards in lineage chart (No Son-in-law)
                  daughters.forEach(d => {
                    const dId = String(d.id || d._id)
                    usedChildIds.add(dId)
                    pairedChildNodes.push(
                      renderTreeNode({
                        member1: d,
                        label1: 'Daughter'
                      })
                    )
                  })

                  // Other direct children (excluding in-laws)
                  otherChildren.forEach(c => {
                    const cId = String(c.id || c._id)
                    if (!usedChildIds.has(cId)) {
                      pairedChildNodes.push(
                        renderTreeNode({
                          member1: c,
                          label1: c.relation || 'Child'
                        })
                      )
                    }
                  })

                  // Fallback: If grandchildren exist but no sons were present, attach directly
                  if (!attachedGrandchildren && grandchildNodes.length > 0) {
                    pairedChildNodes.push(...grandchildNodes)
                  }

                  // 3. Head Couple (Me + Wife / Husband) (Level 3)
                  const headCoupleNode = renderTreeNode({
                    member1: head,
                    member2: spouse,
                    label1: 'Head (Self)',
                    label2: spouse ? (['Spouse', 'wife', 'Wife'].includes(spouse.relation) ? (spouse.gender === 'Male' ? 'Husband' : 'Wife') : (spouse.relation || 'Wife')) : null,
                    isHead1: true,
                    spouseBadge: 'Married',
                    children: pairedChildNodes,
                    childrenBadge: pairedChildNodes.length > 0 ? 'Children' : null
                  })

                  // 4. Sibling Children (Nephews / Nieces / Brother's kids under Brother / Sister) (Level 4 under Level 3)
                  const brotherCousins = cousins.filter(c => {
                    if (c.father_id && brothers.some(b => String(b.id || b._id) === String(c.father_id))) return true
                    const cMiddle = (c.middle_name || '').toLowerCase()
                    return brothers.some(b => {
                      const bFirst = (b.first_name || '').toLowerCase()
                      return bFirst && cMiddle && (cMiddle.includes(bFirst) || bFirst.includes(cMiddle))
                    })
                  })
                  const trueCousins = cousins.filter(c => !brotherCousins.some(bc => String(bc.id || bc._id) === String(c.id || c._id)))
                  const siblingChildren = [...nephews, ...nieces, ...brotherCousins]

                  const usedBhabhiIds = new Set()
                  const usedSiblingChildIds = new Set()

                  const brotherNodes = brothers.map((b, idx) => {
                    const bId = String(b.id || b._id)
                    const bFirst = (b.first_name || '').toLowerCase()

                    // Match bhabhi by spouse_id, name match, or sequence
                    const pairedBhabhi = availableBhabhis.find(bh => {
                      const bhId = String(bh.id || bh._id)
                      if (usedBhabhiIds.has(bhId)) return false
                      if (bh.spouse_id && String(bh.spouse_id) === bId) return true
                      const bhMiddle = (bh.middle_name || '').toLowerCase()
                      if (bFirst && bhMiddle && (bhMiddle.includes(bFirst) || bFirst.includes(bhMiddle))) return true
                      return false
                    }) || availableBhabhis.find(bh => !usedBhabhiIds.has(String(bh.id || bh._id)))

                    if (pairedBhabhi) {
                      usedBhabhiIds.add(String(pairedBhabhi.id || pairedBhabhi._id))
                    }

                    // Match children (Nephews / Nieces / Son of Brother) belonging to this brother
                    const brotherKids = siblingChildren.filter(c => {
                      const cId = String(c.id || c._id)
                      if (usedSiblingChildIds.has(cId)) return false
                      if (c.father_id && String(c.father_id) === bId) return true
                      const cMiddle = (c.middle_name || '').toLowerCase()
                      if (bFirst && cMiddle && (cMiddle.includes(bFirst) || bFirst.includes(cMiddle))) return true
                      if (brothers.length === 1) return true
                      return false
                    })

                    brotherKids.forEach(k => usedSiblingChildIds.add(String(k.id || k._id)))

                    const kidNodes = brotherKids.map(c => (
                      renderTreeNode({
                        member1: c,
                        label1: ['Son', 'Cousin'].includes(c.relation) ? 'Nephew (ભત્રીજો)' : (c.relation || 'Nephew')
                      })
                    ))

                    if (pairedBhabhi) {
                      return renderTreeNode({
                        member1: b,
                        member2: pairedBhabhi,
                        label1: 'Brother',
                        label2: 'Bhabhi (ભાભી)',
                        spouseBadge: 'Married',
                        children: kidNodes,
                        childrenBadge: kidNodes.length > 0 ? 'Children' : null
                      })
                    }

                    return renderTreeNode({
                      member1: b,
                      label1: 'Brother',
                      children: kidNodes,
                      childrenBadge: kidNodes.length > 0 ? 'Children' : null
                    })
                  })

                  // Remaining nephew/niece nodes under sisters (if any)
                  const sisterNodes = sisters.map((s) => {
                    const sId = String(s.id || s._id)
                    const sKids = siblingChildren.filter(c => {
                      const cId = String(c.id || c._id)
                      if (usedSiblingChildIds.has(cId)) return false
                      if (c.mother_id && String(c.mother_id) === sId) return true
                      return false
                    })
                    sKids.forEach(k => usedSiblingChildIds.add(String(k.id || k._id)))

                    const sKidNodes = sKids.map(c => renderTreeNode({ member1: c, label1: c.relation }))

                    return renderTreeNode({
                      member1: s,
                      label1: 'Sister',
                      children: sKidNodes,
                      childrenBadge: sKidNodes.length > 0 ? 'Children' : null
                    })
                  })

                  // 5. True Cousin Nodes (Uncle's Children)
                  const cousinNodes = trueCousins.map(c => (
                    renderTreeNode({
                      member1: c,
                      label1: 'Cousin'
                    })
                  ))

                  // 6. Uncle & Aunt Couple + Cousins (Level 2 & Level 3)
                  const uncleAuntNodes = []
                  const maxUncles = Math.max(uncles.length, aunts.length)
                  for (let i = 0; i < maxUncles; i++) {
                    const u = uncles[i]
                    const a = aunts[i]
                    const attachCousins = i === 0 && cousinNodes.length > 0 ? cousinNodes : []
                    if (u && a) {
                      uncleAuntNodes.push(
                        renderTreeNode({
                          member1: u,
                          member2: a,
                          label1: 'Uncle',
                          label2: 'Aunt',
                          spouseBadge: 'Married',
                          children: attachCousins,
                          childrenBadge: attachCousins.length > 0 ? 'Children' : null
                        })
                      )
                    } else if (u) {
                      uncleAuntNodes.push(
                        renderTreeNode({
                          member1: u,
                          label1: 'Uncle',
                          children: attachCousins,
                          childrenBadge: attachCousins.length > 0 ? 'Children' : null
                        })
                      )
                    } else if (a) {
                      uncleAuntNodes.push(
                        renderTreeNode({
                          member1: a,
                          label1: 'Aunt',
                          children: attachCousins,
                          childrenBadge: attachCousins.length > 0 ? 'Children' : null
                        })
                      )
                    }
                  }

                  // 7. Siblings + Head Node Array under Parents (Level 3)
                  // If no Uncle/Aunt was registered, true cousins render on the sibling level (Level 3), never on Level 2 with Father!
                  const siblingsAndHeadNodes = [
                    ...sisterNodes,
                    headCoupleNode,
                    ...brotherNodes,
                    ...(uncleAuntNodes.length === 0 ? cousinNodes : [])
                  ]

                  // 7. Parents Generation Tree (Father + Mother) (Level 2)
                  const hasParents = Boolean(father || mother)
                  const parentsNode = hasParents
                    ? renderTreeNode({
                        member1: father || mother,
                        member2: father && mother ? mother : null,
                        label1: father ? 'Father' : 'Mother',
                        label2: father && mother ? 'Mother' : null,
                        spouseBadge: 'Married',
                        children: siblingsAndHeadNodes
                      })
                    : null

                  // 8. Grandparents Generation Tree (Level 1)
                  const hasGrandparents = Boolean(grandfather || grandmother)
                  
                  const grandparentsChildrenNodes = [
                    parentsNode || (hasGrandparents ? siblingsAndHeadNodes : null),
                    ...uncleAuntNodes
                  ].flat().filter(Boolean)

                  const fullTree = hasGrandparents ? (
                    renderTreeNode({
                      member1: grandfather || grandmother,
                      member2: grandfather && grandmother ? grandmother : null,
                      label1: grandfather ? 'Grandfather' : 'Grandmother',
                      label2: grandfather && grandmother ? 'Grandmother' : null,
                      spouseBadge: 'Married',
                      children: grandparentsChildrenNodes
                    })
                  ) : hasParents ? (
                    uncleAuntNodes.length > 0 ? (
                      <div className="flex items-start justify-center relative">
                        {[parentsNode, ...uncleAuntNodes].filter(Boolean).map((node, idx, arr) => (
                          <div key={idx} className="relative flex flex-col items-center px-4 sm:px-8">
                            {arr.length > 1 && (
                              <div
                                className="absolute top-0 h-[2.5px] bg-[#3B5998]"
                                style={{
                                  left: idx === 0 ? '50%' : '0%',
                                  right: idx === arr.length - 1 ? '50%' : '0%'
                                }}
                              />
                            )}
                            <div className="flex flex-col items-center">
                              <div className="w-[2.5px] h-6 bg-[#3B5998]" />
                              <div className="w-0 h-0 border-l-[4.5px] border-l-transparent border-r-[4.5px] border-r-transparent border-t-[6px] border-t-[#3B5998] -mt-[0.5px]" />
                            </div>
                            {node}
                          </div>
                        ))}
                      </div>
                    ) : parentsNode
                  ) : uncleAuntNodes.length > 0 ? (
                    <div className="flex items-start justify-center relative">
                      {[headCoupleNode, ...sisterNodes, ...brotherNodes, ...uncleAuntNodes].filter(Boolean).map((node, idx, arr) => (
                        <div key={idx} className="relative flex flex-col items-center px-4 sm:px-8">
                          {arr.length > 1 && (
                            <div
                              className="absolute top-0 h-[2.5px] bg-[#3B5998]"
                              style={{
                                left: idx === 0 ? '50%' : '0%',
                                right: idx === arr.length - 1 ? '50%' : '0%'
                              }}
                            />
                          )}
                          <div className="flex flex-col items-center">
                            <div className="w-[2.5px] h-6 bg-[#3B5998]" />
                            <div className="w-0 h-0 border-l-[4.5px] border-l-transparent border-r-[4.5px] border-r-transparent border-t-[6px] border-t-[#3B5998] -mt-[0.5px]" />
                          </div>
                          {node}
                        </div>
                      ))}
                    </div>
                  ) : (
                    (brothers.length > 0 || sisters.length > 0)
                      ? (
                        <div className="flex items-start justify-center relative">
                          {siblingsAndHeadNodes.filter(Boolean).map((node, idx, arr) => (
                            <div key={idx} className="relative flex flex-col items-center px-4 sm:px-8">
                              {arr.length > 1 && (
                                <div
                                  className="absolute top-0 h-[2.5px] bg-[#3B5998]"
                                  style={{
                                    left: idx === 0 ? '50%' : '0%',
                                    right: idx === arr.length - 1 ? '50%' : '0%'
                                  }}
                                />
                              )}
                              <div className="flex flex-col items-center">
                                <div className="w-[2.5px] h-6 bg-[#3B5998]" />
                                <div className="w-0 h-0 border-l-[4.5px] border-l-transparent border-r-[4.5px] border-r-transparent border-t-[6px] border-t-[#3B5998] -mt-[0.5px]" />
                              </div>
                              {node}
                            </div>
                          ))}
                        </div>
                      )
                      : headCoupleNode
                  )

                  const handleTreeMouseDown = (e) => {
                    if (e.target.closest('button') || e.target.closest('input') || e.target.closest('.group\\/photo')) return
                    if (e.button !== 0) return
                    e.preventDefault()
                    setIsTreeDragging(true)
                    treeDragStartRef.current = {
                      x: e.clientX,
                      y: e.clientY,
                      startPanX: treePan.x,
                      startPanY: treePan.y
                    }
                  }

                  const handleTreeMouseMove = (e) => {
                    if (!isTreeDragging) return
                    e.preventDefault()
                    const deltaX = e.clientX - treeDragStartRef.current.x
                    const deltaY = e.clientY - treeDragStartRef.current.y
                    setTreePan({
                      x: treeDragStartRef.current.startPanX + deltaX,
                      y: treeDragStartRef.current.startPanY + deltaY
                    })
                  }

                  const handleTreeMouseUp = () => {
                    if (isTreeDragging) {
                      setIsTreeDragging(false)
                    }
                  }

                  const handleTreeTouchStart = (e) => {
                    if (e.touches.length === 1) {
                      const t = e.touches[0]
                      setIsTreeDragging(true)
                      treeDragStartRef.current = {
                        x: t.clientX,
                        y: t.clientY,
                        startPanX: treePan.x,
                        startPanY: treePan.y
                      }
                    }
                  }

                  const handleTreeTouchMove = (e) => {
                    if (!isTreeDragging || e.touches.length !== 1) return
                    const t = e.touches[0]
                    const deltaX = t.clientX - treeDragStartRef.current.x
                    const deltaY = t.clientY - treeDragStartRef.current.y
                    setTreePan({
                      x: treeDragStartRef.current.startPanX + deltaX,
                      y: treeDragStartRef.current.startPanY + deltaY
                    })
                  }

                  return (
                    <div 
                      className={`bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-8 overflow-hidden min-h-[500px] max-h-[75vh] flex flex-col items-center justify-start relative select-none ${
                        isTreeDragging ? 'cursor-grabbing' : 'cursor-grab'
                      }`}
                      style={{
                        scrollbarWidth: 'none',
                        msOverflowStyle: 'none'
                      }}
                      onMouseDown={handleTreeMouseDown}
                      onMouseMove={handleTreeMouseMove}
                      onMouseUp={handleTreeMouseUp}
                      onMouseLeave={handleTreeMouseUp}
                      onTouchStart={handleTreeTouchStart}
                      onTouchMove={handleTreeTouchMove}
                      onTouchEnd={handleTreeMouseUp}
                    >
                      {/* Main Dynamic Tree with Zoom & Pan Transform */}
                      <div 
                        className="min-w-max py-4 flex flex-col items-center origin-top pointer-events-auto"
                        style={{ 
                          transform: `translate(${treePan.x}px, ${treePan.y}px) scale(${treeZoom})`,
                          transition: isTreeDragging ? 'none' : 'transform 150ms cubic-bezier(0.2, 0, 0, 1)'
                        }}
                      >
                        {fullTree}
                      </div>

                      {/* Extra / Unlinked Members (if any) */}
                      {extraMembers.length > 0 && (
                        <div 
                          className="mt-8 pt-6 border-t border-border/70 w-full flex flex-col items-center origin-top pointer-events-auto"
                          style={{ 
                            transform: `translate(${treePan.x}px, ${treePan.y}px) scale(${treeZoom})`,
                            transition: isTreeDragging ? 'none' : 'transform 150ms cubic-bezier(0.2, 0, 0, 1)'
                          }}
                        >
                          <span className="text-[11px] font-bold text-text-secondary bg-surface-secondary px-3.5 py-1 rounded-full border border-border mb-4">
                            Other Relatives ({extraMembers.length})
                          </span>
                          <div className="flex flex-wrap items-center justify-center gap-4">
                            {extraMembers.map(m => (
                              <EdrawCard key={m.id || m._id} member={m} roleLabel={m.relation} />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })()}
              </div>
            )}

            {/* TAB 2: COMPLETE FAMILY MEMBERS LIST (FULL TABLE) */}
            {viewTab === 'details' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold">
                      <UsersIcon className="w-3.5 h-3.5" />
                    </div>
                    <h4 className="text-sm font-bold text-text uppercase tracking-wide">
                      Complete Family List ({(() => {
                        const list = [
                          ...(familyMembers.some(m => m.relation === 'Self' || m.familyHead) ? [] : (viewingUser ? [viewingUser] : [])),
                          ...familyMembers
                        ]
                        const uniqueList = []
                        const seen = new Set()
                        list.forEach(m => {
                          const id = String(m.id || m._id)
                          if (id && !seen.has(id)) {
                            seen.add(id)
                            uniqueList.push(m)
                          }
                        })
                        return uniqueList.length
                      })()})
                    </h4>
                  </div>
                </div>

                {membersLoading ? (
                  <div className="py-12 text-center text-text-secondary animate-pulse text-sm">
                    Loading family members...
                  </div>
                ) : (
                  <div className="overflow-x-auto bg-card border border-border rounded-2xl shadow-xs">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-surface-secondary/70 text-text-secondary text-[11px] uppercase tracking-wider font-bold border-b border-border">
                          <th className="p-3.5 text-center w-12">#</th>
                          <th className="p-3.5">Member Name</th>
                          <th className="p-3.5">Sub-Caste (પેટા જાતિ)</th>
                          <th className="p-3.5">Relationship</th>
                          <th className="p-3.5">Gender</th>
                          <th className="p-3.5">Mobile Number</th>
                          <th className="p-3.5">Location</th>
                          <th className="p-3.5 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {(() => {
                          const list = [
                            ...(familyMembers.some(m => m.relation === 'Self' || m.familyHead) ? [] : (viewingUser ? [viewingUser] : [])),
                            ...familyMembers
                          ]
                          const uniqueList = []
                          const seen = new Set()
                          list.forEach(m => {
                            const id = String(m.id || m._id)
                            if (id && !seen.has(id)) {
                              seen.add(id)
                              uniqueList.push(m)
                            }
                          })

                          // Sort so Head is on top
                          uniqueList.sort((a, b) => {
                            const aIsHead = a.relation === 'Self' || a.familyHead
                            const bIsHead = b.relation === 'Self' || b.familyHead
                            if (aIsHead && !bIsHead) return -1
                            if (!aIsHead && bIsHead) return 1
                            return 0
                          })

                          return uniqueList.map((member, idx) => {
                            const isCurrentViewing = viewingUser && (
                              String(member.id || member._id) === String(viewingUser.id || viewingUser._id) ||
                              (viewingUser.member_id && member.member_id && String(viewingUser.member_id) === String(member.member_id)) ||
                              (viewingUser.name && viewingUser.name.toLowerCase() === (member.name || '').toLowerCase())
                            )

                            const isHeadMember = member.relation === 'Self' || member.familyHead
                            const locStr = [
                              member.village_name || member.village,
                              member.city_name || member.city,
                              member.district_name || member.district
                            ].filter(Boolean).join(', ')

                            return (
                              <tr 
                                key={member.id || member._id || idx} 
                                className={`transition-all text-sm ${
                                  isCurrentViewing 
                                    ? 'bg-primary/10 border-l-4 border-l-primary font-semibold' 
                                    : 'hover:bg-surface-secondary/40'
                                }`}
                              >
                                <td className="p-3.5 text-xs text-text-secondary font-mono text-center">{idx + 1}</td>
                                <td className="p-3.5 font-medium text-text">
                                  <div className="flex items-center gap-3">
                                    <div 
                                      onClick={(e) => {
                                        const imgSrc = member.image || member.profile_image ? assetUrl(member.image || member.profile_image) : ''
                                        if (imgSrc) {
                                          e.stopPropagation();
                                          setImagePreview({ url: imgSrc, title: `${member.name || 'Member'} (${member.relation || 'Member'})` });
                                        }
                                      }}
                                      style={{ width: '32px', height: '32px', minWidth: '32px', minHeight: '32px', maxWidth: '32px', maxHeight: '32px' }}
                                      className={`w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs shrink-0 overflow-hidden shadow-xs ${member.image || member.profile_image ? 'cursor-pointer hover:ring-2 hover:ring-primary/40 transition-all' : ''}`}
                                      title={member.image || member.profile_image ? "Click to view photo (Zoom/Pan)" : ""}
                                    >
                                      {member.image || member.profile_image ? (
                                        <img src={assetUrl(member.image || member.profile_image)} alt={member.name} className="w-full h-full object-cover block" />
                                      ) : (
                                        (member.name || 'M').charAt(0).toUpperCase()
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="capitalize font-semibold text-text">
                                        {member.name || [member.first_name, member.middle_name, member.last_name].filter(Boolean).join(' ')}
                                      </span>
                                      {isCurrentViewing && (
                                        <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow-xs">
                                          Viewing
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td className="p-3.5 text-xs font-semibold text-primary">
                                  {member.peta_jati || viewingUser?.peta_jati || '-'}
                                </td>
                                <td className="p-3.5 text-text-secondary capitalize">
                                  {isHeadMember ? (
                                    <span className="px-2.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold">
                                      Family Head (મુખ્ય)
                                    </span>
                                  ) : (
                                    <span className="px-2.5 py-0.5 rounded-md bg-surface-secondary text-text border border-border/60 text-xs font-medium">
                                      {getRelationDisplay(member.relation === 'Spouse' ? 'Wife' : member.relation)}
                                    </span>
                                  )}
                                </td>
                                <td className="p-3.5 text-text-secondary">{member.gender || '-'}</td>
                                <td className="p-3.5 text-text-secondary font-mono text-xs">{member.number || member.phone || '-'}</td>
                                <td className="p-3.5 text-text-secondary text-xs">{locStr || '-'}</td>
                                <td className="p-3.5 text-center">
                                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${Number(member.status ?? 1) === 1 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-surface-secondary text-text-secondary'}`}>
                                    {Number(member.status ?? 1) === 1 ? 'Active' : 'Inactive'}
                                  </span>
                                </td>
                              </tr>
                            )
                          })
                        })()}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Interactive Isolated Image Preview Popup with Zoom & Pan */}
      <ImagePreviewModal
        isOpen={Boolean(previewImage)}
        imageUrl={previewImage?.url}
        title={previewImage?.title || 'Member Photo'}
        onClose={() => setImagePreview(null)}
      />

      {/* Relationship Guide Modal */}
      <RelationshipGuideModal
        isOpen={Boolean(guideRelation)}
        onClose={() => setGuideRelation(null)}
        selectedRelation={guideRelation}
      />


      {/* ========== Bulk Import Modal ========== */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={handleCloseImportModal}
        title="Bulk Import Members"
        maxWidth="max-w-3xl"
      >
        {/* Step indicator */}
        <div className="flex items-center mb-5">
          {[{ id: 'upload', label: 'Upload File' }, { id: 'preview', label: 'Preview' }, { id: 'result', label: 'Result' }].map((step, idx, arr) => {
            const steps = ['upload', 'preview', 'result']
            const currentIdx = steps.indexOf(importStep)
            const stepIdx = steps.indexOf(step.id)
            const isActive = importStep === step.id
            const isDone = currentIdx > stepIdx
            return (
              <React.Fragment key={step.id}>
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all shrink-0 ${isActive ? 'bg-primary border-primary text-white' : isDone ? 'bg-primary/10 border-primary text-primary' : 'bg-surface-secondary border-border text-text-secondary'}`}>
                    {isDone ? '\u2713' : idx + 1}
                  </div>
                  <span className={`text-xs font-semibold whitespace-nowrap ${isActive ? 'text-primary' : isDone ? 'text-primary/80' : 'text-text-secondary'}`}>{step.label}</span>
                </div>
                {idx < arr.length - 1 && (
                  <div className={`flex-1 h-px mx-3 rounded transition-all ${isDone ? 'bg-primary/50' : 'bg-border'}`} />
                )}
              </React.Fragment>
            )
          })}
        </div>

        {/* === STEP 1: Upload === */}
        {importStep === 'upload' && (
          <div className="space-y-4">
            {/* Template download banner */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 rounded-xl border border-border bg-surface-secondary/40">
              <div className="flex-1">
                <p className="text-sm font-semibold text-text">Download Import Template</p>
                <p className="text-xs text-text-secondary mt-0.5">Download the Excel template, fill in your member data, and upload it below. Fields marked <span className="text-red-500 font-semibold">*</span> are mandatory.</p>
              </div>
              <Button
                onClick={handleDownloadTemplate}
                variant="secondary"
                icon={<Download className="w-4 h-4" />}
                className="whitespace-nowrap shrink-0"
              >
                Download Template
              </Button>
            </div>

            {/* File upload drop zone */}
            <div>
              <label className="block text-sm font-semibold text-text-secondary mb-1.5">
                Upload Excel File <span className="text-red-500">*</span>
              </label>
              <div
                className={`border-2 border-dashed rounded-xl py-10 px-6 flex flex-col items-center gap-3 transition-all cursor-pointer ${importDragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-surface-secondary/40'}`}
                onClick={() => importFileRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setImportDragOver(true) }}
                onDragLeave={() => setImportDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setImportDragOver(false)
                  const file = e.dataTransfer.files[0]
                  if (file) handleImportFileChange(file)
                }}
              >
                <div className={`w-14 h-14 rounded-xl flex items-center justify-center transition-all ${importDragOver ? 'bg-primary/10 text-primary' : 'bg-surface-secondary text-text-secondary'}`}>
                  <FileSpreadsheet className="w-7 h-7" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-text">Drag &amp; drop your file here, or click to browse</p>
                  <p className="text-xs text-text-secondary mt-1">Supported formats: .xlsx, .xls</p>
                </div>
                <input
                  ref={importFileRef}
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleImportFileChange(file)
                  }}
                />
              </div>
            </div>

            {/* Column guide */}
            <div className="rounded-xl border border-border bg-surface-secondary/30 p-4">
              <p className="text-xs font-semibold text-text-secondary mb-2 uppercase tracking-wider">Required Column Headers</p>
              <div className="flex flex-wrap gap-2">
                {['First Name*', 'Middle Name', 'Last Name', 'Peta Jati', 'Mobile Number*', 'Email', 'Gender', 'Date of Birth', 'Anniversary', 'Blood Group', 'Relation', 'Patti / Para / Pargana', 'Address', 'Is Family Head'].map(col => (
                  <span key={col} className={`text-xs px-2.5 py-1 rounded-lg font-medium border ${col.includes('*') ? 'bg-red-50 text-red-500 border-red-200' : 'bg-surface-secondary text-text-secondary border-border'}`}>
                    {col}
                  </span>
                ))}
              </div>
              <p className="text-[10px] text-text-secondary mt-2.5">
                <span className="text-red-500 font-semibold">*</span> Required &nbsp;|&nbsp; Date format: <strong>DD-MM-YYYY</strong> &nbsp;|&nbsp; Is Family Head: <strong>Yes / No</strong> &nbsp;|&nbsp; Relation: Self / Spouse / Son / Daughter / Father / Mother / etc.
              </p>
            </div>
          </div>
        )}

        {/* === STEP 2: Preview === */}
        {importStep === 'preview' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-text">
                  Preview: <span className="text-primary">{importPreviewRows.length} rows</span> found in <span className="text-text-secondary italic">{importFile?.name}</span>
                </p>
                <p className="text-xs text-text-secondary mt-0.5">
                  <span className="text-green-600 font-semibold">{importPreviewRows.filter(r => r.errors.length === 0).length} valid</span>
                  {importPreviewRows.filter(r => r.errors.length > 0).length > 0 && (
                    <span> &middot; <span className="text-red-500 font-semibold">{importPreviewRows.filter(r => r.errors.length > 0).length} with errors</span> (these rows will be skipped)</span>
                  )}
                </p>
              </div>
              <button
                onClick={() => { setImportStep('upload'); setImportFile(null); setImportPreviewRows([]) }}
                className="text-xs text-text-secondary hover:text-primary underline cursor-pointer transition-colors"
              >
                Change file
              </button>
            </div>

            <div className="rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto max-h-72">
                <table className="w-full text-xs">
                  <thead className="bg-surface-secondary sticky top-0 z-10">
                    <tr>
                      <th className="px-3 py-2.5 text-left font-semibold text-text-secondary border-b border-border">#</th>
                      {['First Name', 'Middle Name', 'Last Name', 'Mobile', 'Gender', 'Relation', 'Patti / Para', 'Is Head', 'Status'].map(h => (
                        <th key={h} className="px-3 py-2.5 text-left font-semibold text-text-secondary border-b border-border whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {importPreviewRows.map((row, idx) => {
                      const d = row.data
                      const hasError = row.errors.length > 0
                      return (
                        <tr key={idx} className={`border-b border-border/50 last:border-0 ${hasError ? 'bg-red-50/70' : idx % 2 === 0 ? 'bg-surface' : 'bg-surface-secondary/20'}`}>
                          <td className="px-3 py-2 text-text-secondary font-medium">{row.rowIndex}</td>
                          <td className="px-3 py-2 font-semibold text-text whitespace-nowrap">{String(d['First Name'] || d['first_name'] || '-')}</td>
                          <td className="px-3 py-2 text-text-secondary">{String(d['Middle Name'] || d['middle_name'] || '-')}</td>
                          <td className="px-3 py-2 text-text-secondary">{String(d['Last Name'] || d['last_name'] || '-')}</td>
                          <td className="px-3 py-2 text-text-secondary">{String(d['Mobile Number'] || d['mobile'] || d['number'] || '-')}</td>
                          <td className="px-3 py-2 text-text-secondary">{String(d['Gender'] || d['gender'] || '-')}</td>
                          <td className="px-3 py-2 text-text-secondary">{String(d['Relation'] || d['relation'] || '-')}</td>
                          <td className="px-3 py-2 text-text-secondary">{String(d['Patti / Para / Pargana'] || d['patti_para_pargana'] || d['patti'] || '-')}</td>
                          <td className="px-3 py-2 text-text-secondary">{String(d['Is Family Head'] || d['is family head'] || 'No')}</td>
                          <td className="px-3 py-2">
                            {hasError ? (
                              <div className="flex items-center gap-1 text-red-500">
                                <AlertCircle className="w-3 h-3 shrink-0" />
                                <span className="text-[10px] font-semibold">{row.errors.join(', ')}</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 text-green-600">
                                <CheckCircle2 className="w-3 h-3" />
                                <span className="text-[10px] font-medium">Valid</span>
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <Button onClick={() => setImportStep('upload')} variant="secondary">← Back</Button>
              <Button
                onClick={handleImportSubmit}
                variant="primary"
                disabled={importLoading || importPreviewRows.filter(r => r.errors.length === 0).length === 0}
                isLoading={importLoading}
                icon={!importLoading ? <Upload className="w-4 h-4" /> : null}
              >
                {importLoading ? 'Importing...' : `Import ${importPreviewRows.filter(r => r.errors.length === 0).length} Members`}
              </Button>
            </div>
          </div>
        )}

        {/* === STEP 3: Result === */}
        {importStep === 'result' && importResult && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-border bg-surface-secondary/30 p-5 text-center">
                <div className="text-3xl font-bold text-primary">{importResult.created_count || 0}</div>
                <div className="text-sm font-semibold text-text-secondary mt-1">Members Created</div>
              </div>
              <div className={`rounded-xl border p-5 text-center ${(importResult.failed_count || 0) > 0 ? 'border-red-200 bg-red-50/50' : 'border-border bg-surface-secondary/30'}`}>
                <div className={`text-3xl font-bold ${(importResult.failed_count || 0) > 0 ? 'text-red-500' : 'text-text-secondary'}`}>{importResult.failed_count || 0}</div>
                <div className={`text-sm font-semibold mt-1 ${(importResult.failed_count || 0) > 0 ? 'text-red-500' : 'text-text-secondary'}`}>Failed / Skipped</div>
              </div>
            </div>

            {importResult.created && importResult.created.length > 0 && (
              <div className="rounded-xl border border-border overflow-hidden">
                <div className="px-4 py-2.5 bg-surface-secondary border-b border-border">
                  <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">\u2713 Successfully Created</p>
                </div>
                <div className="max-h-40 overflow-y-auto divide-y divide-border/50">
                  {importResult.created.map((m, i) => (
                    <div key={i} className="flex items-center gap-3 px-4 py-2.5">
                      <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                        {(m.name || '?').charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm font-medium text-text flex-1">{m.name}</span>
                      <span className="text-xs text-text-secondary">{m.number}</span>
                      <span className="text-xs bg-surface-secondary border border-border px-2 py-0.5 rounded-lg text-text-secondary font-medium">ID: {m.member_id}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {importResult.errors && importResult.errors.length > 0 && (
              <div className="rounded-xl border border-red-200 overflow-hidden">
                <div className="px-4 py-2.5 bg-red-50 border-b border-red-200">
                  <p className="text-xs font-semibold text-red-500 uppercase tracking-wider">\u2717 Failed / Skipped Rows</p>
                </div>
                <div className="max-h-40 overflow-y-auto divide-y divide-red-100">
                  {importResult.errors.map((e, i) => (
                    <div key={i} className="flex items-start gap-3 px-4 py-2.5">
                      <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-xs text-text-secondary">Row {e.row}{e.name ? ` (${e.name})` : ''}: </span>
                        <span className="text-xs text-red-500 font-semibold">{e.reason}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <Button onClick={handleCloseImportModal} variant="primary" icon={<CheckCircle2 className="w-4 h-4" />}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
