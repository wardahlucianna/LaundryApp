import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CFormCheck,
  CFormInput,
  CFormSwitch,
  CRow,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilArrowLeft, cilPencil } from '@coreui/icons'

import MasterPageLayout from '../../../components/layout/MasterPageLayout'

import { apiBase } from '../../../../services/api'
import { getAccessFeaturePath } from '../../../utils/accessNavigation'

// Deduplicate in-flight GET requests across React StrictMode effect remounts.
const pendingAccessGetRequests = new Map()

const PosisiDetailPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const [role, setPosisi] = useState(null)
  const [permissions, setPermissions] = useState([])
  const [collapsedGroups, setCollapsedGroups] = useState({})
  const [featureSearch, setFeatureSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const request = useCallback((path) => {
    const requestOptions = {}
    const method = String(requestOptions.method || 'GET').toUpperCase()
    const requestKey = `${method}:${apiBase}${path}`
    if (method === 'GET' && pendingAccessGetRequests.has(requestKey)) return pendingAccessGetRequests.get(requestKey)

    const token = localStorage.getItem('auth_token') || localStorage.getItem('access_token') || localStorage.getItem('token') || ''
    const pendingRequest = (async () => {
      const response = await fetch(`${apiBase}${path}`, {
        ...requestOptions,
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          ...(requestOptions.body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(requestOptions.headers || {}),
        },
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        const validationMessage = payload.errors ? Object.values(payload.errors).flat().join(' ') : ''
        throw new Error(validationMessage || payload.message || 'Permintaan gagal diproses.')
      }
      return payload
    })()

    if (method === 'GET') {
      pendingAccessGetRequests.set(requestKey, pendingRequest)
      pendingRequest.finally(() => {
        if (pendingAccessGetRequests.get(requestKey) === pendingRequest) pendingAccessGetRequests.delete(requestKey)
      }).catch(() => {})
    }
    return pendingRequest
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    request(`/roles/${id}`)
      .then((rolePayload) => {
        if (!active) return
        const loadedPosisi = rolePayload.data || rolePayload
        const loadedPermissions = Array.isArray(loadedPosisi.features) ? loadedPosisi.features : []
        setPosisi(loadedPosisi)
        setPermissions(loadedPermissions)
        setCollapsedGroups(
          Object.fromEntries(
            [...new Set(loadedPermissions.map((feature) => feature.group?.name || 'Lainnya'))]
              .map((groupName) => [groupName, false]),
          ),
        )
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Gagal memuat detail posisi dan hak akses.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [id, request])

  const groupedPermissions = useMemo(() => {
    const groups = new Map()
    const keyword = featureSearch.trim().toLowerCase()

    permissions.forEach((feature) => {
      const groupId = feature.group?.groupFeatureId || feature.group?.name || 'other'
      const groupName = feature.group?.name || 'Lainnya'
      if (keyword && !String(feature.name || '').toLowerCase().includes(keyword) && !groupName.toLowerCase().includes(keyword)) return

      if (!groups.has(groupId)) {
        groups.set(groupId, {
          id: groupId,
          name: groupName,
          ordering: Number(feature.group?.ordering ?? 0),
          features: [],
        })
      }
      groups.get(groupId).features.push(feature)
    })

    return Array.from(groups.values())
      .map((group) => ({
        ...group,
        features: group.features.sort((a, b) =>
          Number(a.ordering ?? 0) - Number(b.ordering ?? 0) ||
          String(a.name || '').localeCompare(String(b.name || '')),
        ),
      }))
      .sort((a, b) => a.ordering - b.ordering || a.name.localeCompare(b.name))
  }, [permissions, featureSearch])

  const toggleGroupCollapse = (groupName) => {
    setCollapsedGroups((current) => ({
      ...current,
      [groupName]: !current[groupName],
    }))
  }

  const goBack = async () => {
    try {
      const listPath = await getAccessFeaturePath(['Management Position', 'Manajemen Posisi'])
      if (listPath) navigate(listPath)
      else setError('Path Manajemen Posisi belum terdaftar di database.')
    } catch (navigationError) {
      setError(navigationError.message || 'Gagal membaca path Manajemen Posisi dari database.')
    }
  }

  const openEdit = async () => {
    if (!role) return
    try {
      const listPath = await getAccessFeaturePath(['Management Position', 'Manajemen Posisi'])
      if (listPath) navigate(`${listPath}/form/${role.roleId}`)
      else setError('Path Manajemen Posisi belum terdaftar di database.')
    } catch (navigationError) {
      setError(navigationError.message || 'Gagal membaca path Manajemen Posisi dari database.')
    }
  }

  const grantedCount = permissions.filter((feature) => feature.hasAccess).length

  return (
    <MasterPageLayout
      title="Manajemen Posisi"
      className="role-form-page"
      error={error}
      onClearError={() => setError('')}
    >
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader
          className="d-flex align-items-center py-3"
          style={{
            backgroundColor: 'var(--cui-tertiary-bg)',
            borderBottom: '1px solid var(--cui-border-color)',
          }}
        >
          <strong className="fs-5">Detail Posisi</strong>
        </CCardHeader>

        <CCardBody>
          {loading ? (
            <div className="d-flex align-items-center gap-2 py-3 text-body-secondary">
              <CSpinner size="sm" color="warning" />
              <span>Memuat detail posisi...</span>
            </div>
          ) : role ? (
            <>
              <CRow className="g-3">
                <CCol xs={12} md={6}>
                  <CFormInput
                    label="Nama Posisi"
                    value={role.name || ''}
                    readOnly
                    aria-readonly="true"
                  />
                </CCol>

                <CCol xs={12} md={6}>
                  <div className="role-status-box d-flex align-items-center justify-content-between rounded p-3 h-100">
                    <div className="role-status-copy">
                      <div className="fw-semibold mb-1">Status</div>
                      <div className="role-status-note">
                        Aktifkan role agar dapat digunakan.
                      </div>
                    </div>

                    <CFormSwitch
                      className={`role-status-switch ${role.isActive ? 'is-active' : 'is-inactive'}`}
                      label={role.isActive ? 'Aktif' : 'Nonaktif'}
                      checked={Boolean(role.isActive)}
                      disabled
                    />
                  </div>
                </CCol>
              </CRow>

              <hr className="my-4" />

              <div className="d-flex flex-wrap justify-content-between gap-2 mb-3">
                <h5 className="mb-1">Hak Akses Fitur</h5>
                <span className="fw-semibold">{grantedCount} dipilih</span>
              </div>

              <CFormInput
                className="mb-3"
                placeholder="Cari fitur atau kelompok fitur..."
                value={featureSearch}
                onChange={(event) => setFeatureSearch(event.target.value)}
                aria-label="Cari hak akses fitur"
              />

              <style>
                {'.role-permission-checkbox .form-check-input { width: 1.15rem; height: 1.15rem; margin-top: 0.15rem; background-color: var(--cui-body-bg); border: 1.5px solid #6c757d; opacity: 1; } .role-permission-checkbox .form-check-input:disabled { opacity: 1; } .role-permission-checkbox .form-check-input:checked, .role-permission-checkbox .form-check-input:checked:disabled { background-color: #0d6efd; border-color: #0d6efd; } .role-permission-checkbox .form-check-label, .role-permission-checkbox .form-check-input:disabled ~ .form-check-label { padding-left: 0.25rem; color: var(--cui-body-color) !important; opacity: 1 !important; }'}
              </style>

              {groupedPermissions.length === 0 ? (
                <CAlert color="info">
                  {permissions.length === 0 ? 'Posisi ini belum memiliki hak akses.' : 'Fitur atau kelompok fitur tidak ditemukan.'}
                </CAlert>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {groupedPermissions.map((group) => (
                    <CCard key={group.id} className="border">
                      <CCardHeader className="py-2">
                        <CButton
                          type="button"
                          color="link"
                          className="d-flex align-items-center justify-content-between w-100 p-0 text-decoration-none text-body fw-semibold"
                          onClick={() => toggleGroupCollapse(group.name)}
                          aria-expanded={!collapsedGroups[group.name]}
                        >
                          <span>{group.name}</span>
                          <span
                            className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                            aria-hidden="true"
                            style={{
                              width: '28px',
                              height: '28px',
                              color: 'var(--cui-secondary-color)',
                              backgroundColor: 'var(--cui-tertiary-bg)',
                              border: '1px solid var(--cui-border-color)',
                            }}
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              style={{
                                transform: collapsedGroups[group.name] ? 'rotate(-90deg)' : 'rotate(0deg)',
                                transition: 'transform 180ms ease',
                              }}
                            >
                              <path d="m6 9 6 6 6-6" />
                            </svg>
                          </span>
                        </CButton>
                      </CCardHeader>

                      {!collapsedGroups[group.name] && (
                        <CCardBody>
                          <CRow className="g-2">
                            {group.features.map((feature) => (
                              <CCol xs={12} sm={6} md={4} key={feature.featureId}>
                                <CFormCheck
                                  className="fs-6 role-permission-checkbox"
                                  id={`role-permission-${feature.featureId}`}
                                  label={feature.isActive ? feature.name : `${feature.name} (Nonaktif)`}
                                  checked={Boolean(feature.hasAccess)}
                                  disabled
                                />
                              </CCol>
                            ))}
                          </CRow>
                        </CCardBody>
                      )}
                    </CCard>
                  ))}
                </div>
              )}

              <div className="d-flex justify-content-end gap-2 mt-4">
                <CButton color="secondary" size="sm" variant="outline" type="button" onClick={goBack}>
                  <CIcon icon={cilArrowLeft} className="me-1" />
                  Kembali
                </CButton>
                <CButton color="primary" size="sm" type="button" onClick={openEdit}>
                  <CIcon icon={cilPencil} className="me-1" />
                  Edit Posisi
                </CButton>
              </div>
              <div className="small text-body-secondary mt-2">
                Jumlah pengguna pada posisi ini: {role.usersCount ?? 0}
              </div>
            </>
          ) : (
            <div className="text-center text-body-secondary py-4">Data posisi tidak ditemukan.</div>
          )}
        </CCardBody>
      </CCard>
    </MasterPageLayout>
  )
}

export default PosisiDetailPage
