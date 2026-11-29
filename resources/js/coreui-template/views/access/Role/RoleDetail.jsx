import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CFormCheck,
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
        if (!active) {
          return
        }

        const loadedPosisi = rolePayload.data || rolePayload
        setPosisi(loadedPosisi)
        setPermissions(Array.isArray(loadedPosisi.features) ? loadedPosisi.features : [])
      })
      .catch((loadError) => {
        if (active) {
          setError(
            loadError.message ||
              'Gagal memuat detail peran dan permission.',
          )
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [id, request])

  const groupedPermissions = useMemo(() => {
    const groups = new Map()

    permissions.forEach((feature) => {
      const groupId = feature.group?.groupFeatureId || feature.group?.name || 'other'
      const groupName = feature.group?.name || 'Lainnya'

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
      .sort((a, b) =>
        a.ordering - b.ordering || a.name.localeCompare(b.name),
      )
  }, [permissions])

  const toggleGroupCollapse = (groupName) => {
    setCollapsedGroups((current) => ({
      ...current,
      [groupName]: !current[groupName],
    }))
  }

  const goBack = async () => {
    try {
      const listPath = await getAccessFeaturePath(['Management Position', 'Manajemen Posisi', 'Manajemen Posisi'])
      if (listPath) navigate(listPath)
      else setError('Path Management Position belum terdaftar di database.')
    } catch (navigationError) {
      setError(navigationError.message || 'Gagal membaca path Management Position dari database.')
    }
  }

  const openEdit = async () => {
    if (role) {
      try {
        const listPath = await getAccessFeaturePath(['Management Position', 'Manajemen Posisi', 'Manajemen Posisi'])
        if (listPath) navigate(`${listPath}/form/${role.roleId}`)
      } catch {
        setError('Gagal membaca path Manajemen Posisi dari database.')
      }
    }
  }

  const headingActions = (
    <>
      <CButton
        color="secondary"
        variant="outline"
        size="sm"
        onClick={goBack}
      >
        <CIcon icon={cilArrowLeft} className="me-1" />
        Kembali
      </CButton>

      {role && (
        <CButton
          color="primary"
          size="sm"
          onClick={openEdit}
        >
          <CIcon icon={cilPencil} className="me-1" />
          Edit Posisi
        </CButton>
      )}
    </>
  )

  return (
    <MasterPageLayout
      title="Manajemen Posisi"
      className="role-detail-page"
      headingActions={headingActions}
      error={error}
      onClearError={() => setError('')}
    >
      <div className="role-detail-page">
        {loading ? (
          <CCard className="mb-4">
            <CCardHeader>
              <strong>Detail Posisi</strong>
            </CCardHeader>
            <CCardBody>
              <div className="d-flex align-items-center gap-2 py-3 text-body-secondary">
                <CSpinner size="sm" color="warning" />
                Memuat detail peran...
              </div>
            </CCardBody>
          </CCard>
        ) : (
          role && (
            <>
              <CCard className="mb-4">
                <CCardHeader>
                  <strong>Informasi Posisi</strong>
                </CCardHeader>

                <CCardBody>
                  <CRow className="g-3">
                    <CCol xs={12} md={6}>
                      <div className="small text-body-secondary mb-1">
                        Nama Posisi
                      </div>
                      <div className="fw-semibold">
                        {role.name || '-'}
                      </div>
                    </CCol>

                    <CCol xs={12} md={6}>
                      <div className="small text-body-secondary mb-1">
                        Status
                      </div>
                      <CBadge
                        style={{ fontSize: '0.8rem' }}
                        color={role.isActive ? 'success' : 'secondary'}
                      >
                        {role.isActive ? 'Aktif' : 'Nonaktif'}
                      </CBadge>
                    </CCol>

                    <CCol xs={12} md={6}>
                      <div className="small text-body-secondary mb-1">
                        Jumlah Pengguna
                      </div>
                      <div className="fw-semibold">
                        {role.usersCount ?? 0}
                      </div>
                    </CCol>
                  </CRow>
                </CCardBody>
              </CCard>

              <CCard className="mb-4">
                <CCardHeader className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <strong>Rincian Hak Akses</strong>
                  <span className="text-body fw-semibold">
                    {permissions.filter((feature) => feature.hasAccess).length} akses diberikan dari{' '}
                    {permissions.length} tersedia
                  </span>
                </CCardHeader>

                <CCardBody>
                  {groupedPermissions.length === 0 ? (
                    <div className="text-body-secondary text-center py-3">
                      Posisi ini belum memiliki hak akses.
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      <style>
                        {'.role-permission-checkbox .form-check-input { width: 1.15rem; height: 1.15rem; margin-top: 0.15rem; background-color: var(--cui-body-bg); border: 1.5px solid #6c757d; opacity: 1; } .role-permission-checkbox .form-check-input:disabled { opacity: 1; } .role-permission-checkbox .form-check-input:checked, .role-permission-checkbox .form-check-input:checked:disabled { background-color: #0d6efd; border-color: #0d6efd; } .role-permission-checkbox .form-check-label, .role-permission-checkbox .form-check-input:disabled ~ .form-check-label { padding-left: 0.25rem; color: var(--cui-body-color) !important; opacity: 1 !important; }'}
                      </style>

                      {groupedPermissions.map((group) => (
                        <CCard key={group.name} className="border">
                          <CCardHeader className="py-2">
                            <CButton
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
                                    transform: collapsedGroups[group.name]
                                      ? 'rotate(-90deg)'
                                      : 'rotate(0deg)',
                                    transition: 'transform 180ms ease',
                                  }}
                                >
                                  <path d="m6 9 6 6 6-6" />
                                </svg>
                              </span>
                            </CButton>
                          </CCardHeader>

                          {!collapsedGroups[group.name] && (
                            <CCardBody className="d-flex flex-column gap-3">
                              <CRow className="g-2">
                                {group.features.map((feature) => (
                                  <CCol
                                    xs={12}
                                    sm={6}
                                    md={4}
                                    key={feature.featureId}
                                  >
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
                </CCardBody>
              </CCard>
            </>
          )
        )}
      </div>
    </MasterPageLayout>
  )
}

export default PosisiDetailPage
