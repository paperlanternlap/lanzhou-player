import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import ExplorationResultsCard from './components/ExplorationResultsCard'
import FollowerCard from './components/FollowerCard'
import InventoryCard from './components/InventoryCard'
import PalaceHero from './components/PalaceHero'
import RequestsCard from './components/RequestsCard'
import TargetNoticeCard from './components/TargetNoticeCard'
import RoleSubmissionCard from './components/RoleSubmissionCard'
import { useAuth } from './hooks/useAuth'
import { getExplorationHistory } from './services/explorationService'
import { countUnreadResults, onSeenChange } from './utils/explorationSeen'
import DashboardLayout from './layouts/DashboardLayout'
import Login from './pages/Login'
import {
  acknowledgeAcquisition,
  acknowledgeRole,
  attemptNpcPurchase,
  createItemUseRequest,
  exchangeFavor,
  getAcquisitionRequests,
  getCharacterChoices,
  getItemCatalog,
  getItemUseRequests,
  getTargetNotices,
  getGuardToday,
  applySilverNeedle,
  rollTargetDefense,
  rollItemUse,
  choosePlayerFate,
  answerTargetNotice,
  setItemUseAccess,
  getItemUseDraft,
  resubmitItemUseRequest,
  getPlayerActivities,
  getPlayerCharacter,
  getPlayerFollowers,
  getPlayerInventory,
  getPlayerRoleSubmissions,
  getRankRequirement,
  getShopFollowers,
  getPlayerContacts,
  getCurrentWeek,
  promotePlayerCharacter,
  getResidenceOptions,
  purchaseCatalogItem,
  purchaseFollower,
  submitAcquisitionRequest,
  submitRole,
} from './services/playerService'
import './pages/exploration.css'
import './styles/palace-v4.css'

import { lazyLoad } from './utils/lazyLoad'
const ResidenceDialog = lazyLoad(() => import('./components/ResidenceDialog'))
const FavorExchangeModal = lazyLoad(() => import('./components/FavorExchangeModal'))
const Exploration = lazyLoad(() => import('./pages/Exploration'))
const Guide = lazyLoad(() => import('./pages/Guide'))
const GuidePreview = lazyLoad(() => import('./pages/GuidePreview'))
const LogDialog = lazyLoad(() => import('./components/LogDialog'))
const ItemDetailModal = lazyLoad(() => import('./components/ItemDetailModal'))
const PlantDollModal = lazyLoad(() => import('./components/PlantDollModal'))
const ArsonModal = lazyLoad(() => import('./components/ArsonModal'))
const ItemTransferModal = lazyLoad(() => import('./components/ItemTransferModal'))
const DiscardItemModal = lazyLoad(() => import('./components/DiscardItemModal'))
const NpcPurchaseRollModal = lazyLoad(() => import('./components/NpcPurchaseRollModal'))
const SealDecree = lazyLoad(() => import('./components/SealDecree'))
import Toaster from './components/Toaster'
import ErrorBoundary from './components/ErrorBoundary'
import Motif from './components/Motif'
import { toast } from './utils/toast'
const ShopDialog = lazyLoad(() => import('./components/ShopDialog'))
const ContactDialog = lazyLoad(() => import('./components/ContactDialog'))

function App() {
  const { characterId, logout } = useAuth()
  const navigate = useNavigate()
  const [showShop, setShowShop] = useState(false)
  const [showFavorExchange, setShowFavorExchange] = useState(false)
  const [residenceChoices, setResidenceChoices] = useState(null)
  const promotingRef = useRef(false)
  const [favorAmount, setFavorAmount] = useState(100)
  const [character, setCharacter] = useState(null)
  const [inventory, setInventory] = useState([])
  const [activities, setActivities] = useState([])
  const [roleSubmissions, setRoleSubmissions] = useState([])
  const [submittingRole, setSubmittingRole] = useState(false)
  const [roleFormRequest, setRoleFormRequest] = useState(null)
  const [followers, setFollowers] = useState([])
  const [explorations, setExplorations] = useState([])
  const [showLog, setShowLog] = useState(false)
  const [seenVersion, setSeenVersion] = useState(0)
  useEffect(() => onSeenChange(() => setSeenVersion((value) => value + 1)), [])
  const unreadResults = seenVersion >= 0 ? countUnreadResults(explorations) : 0
  const [explorationTab, setExplorationTab] = useState(null)
  const [shopFollowers, setShopFollowers] = useState([])
  const [shopItems, setShopItems] = useState([])
  const [acquisitionRequests, setAcquisitionRequests] = useState([])
  const [itemUseRequests, setItemUseRequests] = useState([])
  const [targetNotices, setTargetNotices] = useState([])
  const [guardedToday, setGuardedToday] = useState(false)
  const [characterChoices, setCharacterChoices] = useState([])
  const [selectedItem, setSelectedItem] = useState(null)
  const [useDraft, setUseDraft] = useState(null)
  const [transferItem, setTransferItem] = useState(null)
  const [showArson, setShowArson] = useState(false)
  const [showPlantDoll, setShowPlantDoll] = useState(false)
  const [discardItem, setDiscardItem] = useState(null)
  const [mapFollowerId, setMapFollowerId] = useState(null)
  const [npcPurchaseItem, setNpcPurchaseItem] = useState(null)
  const [shopLoading, setShopLoading] = useState(false)
  // Dev only: open http://localhost:5173/?preview=promotion to see the decree without promoting anyone.
  const [promotionDecree, setPromotionDecree] = useState(() => (
    import.meta.env.DEV && new URLSearchParams(window.location.search).get('preview') === 'promotion'
      ? { from: 'เจี๋ยอวี๋', to: 'ชงเยวี่ยน', favorRequired: 40 }
      : null
  ))
  const shopDataLoaded = useRef(false)
  const shopRequestInFlight = useRef(false)
  const characterChoicesLoaded = useRef(false)
  const characterChoicesRequest = useRef(null)

  const loadCharacter = useCallback(async () => {
    if (!characterId) return
    const { data, error } = await getPlayerCharacter(characterId)
    if (error) {
      console.error(error)
      return
    }
    setCharacter(data)
    const promotionResult = await getRankRequirement(data.position)
    if (promotionResult.error) return
    setCharacter((current) => current?.id === data.id ? {
      ...current,
      next_position: promotionResult.data?.next_position ?? null,
      favor_required: promotionResult.data?.favor_required ?? null,
      max_slots: promotionResult.data?.max_slots ?? null,
    } : current)
  }, [characterId])

  const loadInventory = useCallback(async () => {
    if (!characterId) return
    const result = await getPlayerInventory(characterId)
    if (result.error) console.error(result.error)
    else setInventory(result.data || [])
  }, [characterId])

  const loadActivities = useCallback(async () => {
    if (!characterId) return
    const { data, error } = await getPlayerActivities(characterId)
    if (error) console.error(error)
    else setActivities(data || [])
  }, [characterId])

  const loadRoleSubmissions = useCallback(async () => {
    if (!characterId) return
    const { data, error } = await getPlayerRoleSubmissions(characterId)
    if (error) console.error(error)
    else setRoleSubmissions(data || [])
  }, [characterId])

  const loadFollowers = useCallback(async () => {
    if (!characterId) return
    getExplorationHistory(characterId).then(({ data, error }) => { if (!error) setExplorations(data || []) })
    const result = await getPlayerFollowers(characterId)
    if (result.error) {
      console.error(result.error)
      return
    }
    setFollowers(result.data || [])
  }, [characterId])

  const loadShopFollowers = useCallback(async () => {
    const result = await getShopFollowers()
    if (result.error) {
      console.error(result.error)
      return false
    }
    setShopFollowers(result.data || [])
    return true
  }, [])

  const loadShopItems = useCallback(async () => {
    if (!characterId) return false
    const { data, error } = await getItemCatalog(characterId)
    if (error) {
      console.error(error)
      return false
    }
    setShopItems(data || [])
    return true
  }, [characterId])

  const loadAcquisitionRequests = useCallback(async () => {
    if (!characterId) return
    getTargetNotices(characterId).then(({ data, error }) => { if (!error) setTargetNotices(data || []) })
    getGuardToday(characterId).then(({ data, error }) => { if (!error) setGuardedToday(Boolean(data)) })
    getItemUseRequests(characterId).then(({ data, error }) => { if (!error) setItemUseRequests(data || []) })
    const { deliveryResult, requestsResult } = await getAcquisitionRequests(characterId)
    const { data, error } = requestsResult
    if (error) console.error(error)
    else setAcquisitionRequests(data || [])
    if (!deliveryResult.error && Number(deliveryResult.data || 0) > 0) {
      await Promise.all([loadCharacter(), loadInventory(), loadActivities()])
    }
  }, [characterId, loadActivities, loadCharacter, loadInventory])

  const loadCharacterChoices = useCallback(async () => {
    if (characterChoicesRequest.current) return characterChoicesRequest.current
    characterChoicesRequest.current = getCharacterChoices().then(({ data, error }) => {
      characterChoicesRequest.current = null
      if (error) {
        console.error(error)
        return false
      }
      setCharacterChoices(data || [])
      characterChoicesLoaded.current = true
      return true
    })
    return characterChoicesRequest.current
  }, [])

  useEffect(() => {
    if (!characterId) return
    const timer = window.setTimeout(() => {
      void Promise.all([
        loadCharacter(),
        loadInventory(),
        loadActivities(),
        loadRoleSubmissions(),
        loadFollowers(),
        loadAcquisitionRequests(),
      ])
    }, 0)
    return () => window.clearTimeout(timer)
  }, [
    characterId,
    loadActivities,
    loadRoleSubmissions,
    loadCharacter,
    loadFollowers,
    loadInventory,
    loadAcquisitionRequests,
  ])

  const [contactData, setContactData] = useState(null)
  const [showContacts, setShowContacts] = useState(false)
  const [contactsLoading, setContactsLoading] = useState(false)

  async function loadContacts() {
    if (!characterId) return
    const { data, error } = await getPlayerContacts(characterId)
    if (error) console.error(error)
    setContactData(error ? { contacts: [], unknown_count: 0 } : data)
  }

  async function handleOpenContacts() {
    setShowContacts(true)
    setContactsLoading(true)
    await Promise.all([loadContacts(), loadShopItems()])
    setContactsLoading(false)
  }

  const [currentWeek, setCurrentWeek] = useState(null)

  async function handleOpenShop() {
    setShowShop(true)
    if (currentWeek == null) getCurrentWeek().then(({ data }) => { if (data != null) setCurrentWeek(data) })
    if (shopDataLoaded.current || shopRequestInFlight.current) return
    shopRequestInFlight.current = true
    setShopLoading(true)
    const results = await Promise.all([loadShopFollowers(), loadShopItems()])
    shopDataLoaded.current = results.every(Boolean)
    shopRequestInFlight.current = false
    setShopLoading(false)
  }

  async function handleSelectItem(item) {
    setSelectedItem(item)
    if (!characterChoicesLoaded.current) await loadCharacterChoices()
  }

  async function handleExchange(follower) {
    const { error } = await purchaseFollower(characterId, follower.id)
    if (error) {
      toast(
        error.message?.includes('already has an owner')
          ? 'ผู้นี้ถูกรับเข้าตำหนักอื่นไปแล้ว'
          : error.message?.includes('Rank not allowed')
            ? 'ตำแหน่งของท่านยังไม่มีสิทธิ์ใช้สิ่งของชิ้นนี้'
          : error.message?.includes('Insufficient RP')
            ? 'RP ไม่เพียงพอ'
            : error.message?.includes('not available yet')
              ? `ผู้นี้ยังไม่เปิดรับ จะเปิดรับในสัปดาห์ที่ ${follower.available_from_week || '?'}`
              : error.message?.includes('not for sale')
                ? 'ผู้นี้ไม่ได้เปิดรับเข้าตำหนัก'
                : 'ขออภัย รับผู้ติดตามไม่สำเร็จ โปรดลองใหม่อีกคราเถิด',
      )
      return
    }

    toast(`ได้รับ ${follower.name} แล้ว`)
    await Promise.all([
      loadCharacter(),
      loadFollowers(),
      loadShopFollowers(),
      loadActivities(),
    ])
  }

  async function handleFavorExchange() {
    if (favorAmount <= 0) return
    if (favorAmount > character.rp) {
      toast('RP ไม่เพียงพอ')
      return
    }

    const { error } = await exchangeFavor({
      characterId,
      currentRp: character.rp,
      currentFavor: character.favor,
      rpAmount: favorAmount,
    })
    if (error) {
      toast('ขออภัย ถวายผลงานไม่สำเร็จ โปรดลองใหม่อีกคราเถิด')
      return
    }

    setShowFavorExchange(false)
    setFavorAmount(100)
    await Promise.all([loadCharacter(), loadActivities()])
  }

  async function handleBuyItem(item) {
    if (item.fulfillment_type === 'staff_request') {

      const { error } = await purchaseCatalogItem(characterId, item.id)
      if (error) {
        toast(
          error.message?.includes('Insufficient Favor')
            ? 'โปรดปรานไม่เพียงพอ'
            : error.message?.includes('Contact locked')
              ? 'ท่านยังไม่รู้จักผู้นี้'
              : error.message?.includes('relationship too low')
                ? 'ท่านยังสนิทกับผู้นี้ไม่พอ'
            : error.message?.includes('Rank not allowed')
              ? 'ตำแหน่งของท่านยังไม่มีสิทธิ์ใช้สิ่งของชิ้นนี้'
            : error.message?.includes('Insufficient RP')
              ? 'RP ไม่เพียงพอ'
              : error.message?.includes('out of stock')
                ? 'รายการนี้หมดแล้ว'
                : 'ขออภัย แลกสิทธิ์ไม่สำเร็จ โปรดลองใหม่อีกคราเถิด',
        )
        return
      }

      toast(`แลก ${item.name} เรียบร้อย ทีมงานจะดำเนินเรื่องต่อ`)
      await Promise.all([
        loadCharacter(),
        loadActivities(),
        loadShopItems(),
      ])
      return
    }

    if (item.acquisition_type === 'restricted') {
      setNpcPurchaseItem(item)
      return
    }
    const { data, error } = await submitAcquisitionRequest(characterId, item.id)
    if (error) {
      toast(
        error.message?.includes('Rank not allowed')
          ? 'ตำแหน่งของท่านยังไม่มีสิทธิ์ใช้สิ่งของชิ้นนี้'
        : error.message?.includes('Insufficient RP')
          ? 'RP ไม่เพียงพอ'
          : error.message?.includes('Favor threshold')
            ? 'โปรดปรานไม่พอ'
            : error.message?.includes('locked')
              ? 'ท่านยังไม่ได้รู้จักผู้นี้'
            : error.message?.includes('out of stock')
              ? 'รายการนี้หมดแล้ว'
              : 'ขออภัย การแลกไม่สำเร็จ โปรดลองใหม่อีกคราเถิด',
      )
      return
    }

    toast(data?.status === 'completed'
      ? `เบิก ${item.name} สำเร็จ ไอเท็มถูกเพิ่มเข้าคลังแล้ว`
      : data?.auto_delivery && data?.available_at
        ? `รับเรื่องจัดหา ${item.name} แล้ว คาดว่าจะเข้าคลังวันที่ ${new Date(data.available_at).toLocaleString('th-TH')}`
        : item.acquisition_type === 'restricted'
          ? `ส่งคำขอเจรจาซื้อ ${item.name} แล้ว โปรดรอทีมงานแจ้งผล`
          : `ส่งคำร้องสำหรับ ${item.name} แล้ว โปรดรอทีมงานแจ้งผล`)
    await Promise.all([
      loadCharacter(),
      loadInventory(),
      loadActivities(),
      loadShopItems(),
      loadAcquisitionRequests(),
    ])
  }

  async function handleNpcPurchaseAttempt(item) {
    const { data, error } = await attemptNpcPurchase(characterId, item.id)
    if (error) {
      console.error('NPC purchase attempt failed', error)
      return {
        data: null,
        error: error.message?.includes('roll_phase')
          || error.message?.includes('item_acquisition_requests_roll_phase_check')
          ? 'ขออภัย ยังไม่อาจเสี่ยงทายได้ในยามนี้ โปรดแจ้งทีมงาน'
          : error.message?.includes('Catalog item is not available')
            ? 'สิ่งของชิ้นนี้ยังไม่เปิดให้เบิก'
          : error.message?.includes('Rank not allowed')
            ? 'ตำแหน่งของท่านยังไม่มีสิทธิ์ใช้สิ่งของชิ้นนี้'
          : error.message?.includes('Insufficient RP')
          ? 'RP ไม่เพียงพอ'
          : error.message?.includes('already active')
            ? 'คำขอสิ่งของชิ้นนี้ยังรอผลอยู่'
            : error.message?.includes('locked')
              ? 'ท่านยังไม่ได้รู้จักผู้นี้'
              : error.message?.includes('out of stock')
                ? 'รายการนี้หมดแล้ว'
                : 'ขออภัย การเจรจาไม่สำเร็จ โปรดลองใหม่อีกคราเถิด',
      }
    }
    await Promise.all([
      loadCharacter(),
      loadInventory(),
      loadActivities(),
      loadShopItems(),
      loadAcquisitionRequests(),
    ])
    return { data, error: null }
  }

  async function handleAcknowledgeAcquisition(requestId) {
    const { error } = await acknowledgeAcquisition(characterId, requestId)
    if (error) {
      console.error('Acknowledge acquisition result failed', error)
      toast('ขออภัย ดำเนินการไม่สำเร็จ โปรดลองใหม่อีกคราเถิด')
      return
    }
    setAcquisitionRequests((current) => current.filter((request) => request.id !== requestId))
  }

  async function handleRequestItem(values) {
    const result = await createItemUseRequest(characterId, values)
    if (!result.error && values.accessMethod && result.data) {
      await setItemUseAccess(characterId, result.data, values.accessMethod)
    }

    if (!result.error) {
      setSelectedItem(null)
      toast('ข้าน้อยส่งคำขอใช้สิ่งของให้แล้ว ทีมงานจะแจ้งผลแก่ท่านในภายหลัง')
      await Promise.all([loadInventory(), loadActivities(), loadAcquisitionRequests()])
    }
    return result
  }

  async function handleEditUse(request) {
    const { data, error } = await getItemUseDraft(characterId, request.id)
    if (error || !data) {
      toast('ขออภัย เปิดคำขอนี้ไม่สำเร็จ โปรดลองใหม่อีกคราเถิด')
      if (!error) await loadAcquisitionRequests()
      return
    }
    if (!characterChoicesLoaded.current) await loadCharacterChoices()
    setUseDraft(data)
  }

  async function handleResubmitUse(values) {
    const result = await resubmitItemUseRequest(characterId, useDraft.id, values)
    if (!result.error) {
      setUseDraft(null)
      toast('ข้าน้อยส่งคำขอที่แก้แล้วให้ทีมงานอีกครั้ง')
      await loadAcquisitionRequests()
    }
    return result
  }

  async function handleSubmitRole(values) {
    if (submittingRole) {
      return { ok: false, message: 'กำลังส่งเรื่อง…' }
    }

    setSubmittingRole(true)
    let error
    try {
      const result = await submitRole(characterId, values)
      error = result.error
    } catch {
      error = { message: 'Connection failed' }
    } finally { setSubmittingRole(false) }

    if (error) {
      return {
        ok: false,
        message: error.code === '23505' || error.message?.includes('duplicate')
          ? 'ผลงานนี้ได้ส่งไว้แล้ว'
          : error.message?.includes('reload')
            ? 'ข้อมูลมีการเปลี่ยนแปลง โปรดรีเฟรชหน้าแล้วส่งใหม่'
          : error.code === 'PGRST202'
            ? 'ขออภัย ยังไม่อาจถวายผลงานได้ในยามนี้ โปรดแจ้งทีมงาน'
            : 'ขออภัย ถวายผลงานไม่สำเร็จ โปรดลองใหม่อีกคราเถิด',
      }
    }

    await loadRoleSubmissions()
    return { ok: true }
  }

  async function handlePromote() {
    if (character?.promotion_locked) {
      toast('ท่านถูกระงับการเลื่อนขั้นอยู่ โปรดสอบถามทีมงาน')
      return
    }
    if (!character?.next_position) {
      toast('ตำแหน่งนี้สูงสุดแล้ว')
      return
    }
    if (character.favor < character.favor_required) {
      toast('โปรดปรานไม่เพียงพอ')
      return
    }

    if (promotingRef.current) return
    promotingRef.current = true
    try {
      const { data: choices, error } = await getResidenceOptions(characterId)
      // ฐานข้อมูลที่ยังไม่มีรายชื่อเรือน ให้เลื่อนแบบเดิมไปก่อน
      if (error && error.code !== 'PGRST202') {
        toast('ขออภัย เปิดรายชื่อตำหนักไม่สำเร็จ โปรดลองใหม่อีกคราเถิด')
        return
      }
      if (choices?.position_full) {
        toast('ตำแหน่งนี้ไม่มีที่ว่าง')
        return
      }
      if (choices?.status === 'choose' || choices?.status === 'full') {
        setResidenceChoices(choices)
        return
      }
      await promoteTo(null)
    } finally { promotingRef.current = false }
  }

  async function promoteTo(palace) {
    const { error } = await promotePlayerCharacter(characterId, palace)
    if (error) console.error('promote failed', error)
    if (error && /Residence is full|Residence choice required/.test(error.message || '')) {
      const { data: choices } = await getResidenceOptions(characterId)
      if (choices) setResidenceChoices(choices)
      toast(import.meta.env.DEV ? `รายชื่อเรือนว่างเปลี่ยนไปแล้ว (${error.message})` : 'รายชื่อเรือนว่างเปลี่ยนไปแล้ว โปรดเลือกใหม่')
      return
    }
    setResidenceChoices(null)
    if (error) {
      toast(
        error.message?.includes('slots are full')
          ? 'ตำแหน่งนี้ไม่มีที่ว่าง'
          : import.meta.env.DEV
            ? `เลื่อนขั้นไม่สำเร็จ: ${error.message} ${error.details || ''} ${error.hint || ''}`
            : 'ขออภัย การเลื่อนขั้นไม่สำเร็จ โปรดลองใหม่อีกคราเถิด',
      )
      return
    }
    setPromotionDecree({
      from: character.position,
      to: character.next_position,
      favorRequired: character.favor_required,
      palace,
    })
    await Promise.all([loadCharacter(), loadActivities()])
  }

  const dashboard = !characterId ? (
    <Navigate to="/login" replace />
  ) : !character ? (
    <div className="loading-page">
      <Motif name="lantern" size={64} />
      <p>ข้าน้อยกำลังเปิดประตูตำหนัก…</p>
    </div>
  ) : (
    <div className="player-app pv-app">
      <DashboardLayout
        exploreBadge={unreadResults}
        onExplore={() => {
          setMapFollowerId(null)
          setExplorationTab(null)
          navigate('/exploration')
        }}
        hero={
          <PalaceHero
            character={character}
            onLogout={logout}
            onExplore={() => {
              setMapFollowerId(null)
              setExplorationTab(null)
              navigate('/exploration')
            }}
            onOpenShop={handleOpenShop}
            onOpenContacts={handleOpenContacts}
            onOpenFavorExchange={() => setShowFavorExchange(true)}
            onSubmitRole={() => setRoleFormRequest({ submission: null })}
            onOpenLog={() => setShowLog(true)}
            unreadResults={unreadResults}
            onPromote={handlePromote}
          />
        }
        followers={
          <FollowerCard
            followers={followers}
            onExplore={() => {
              setMapFollowerId(null)
              setExplorationTab(null)
              navigate('/exploration')
            }}
          />
        }
        inventory={
          <InventoryCard
            inventory={inventory}
            onSelectItem={handleSelectItem}
            onTransferItem={async (item) => {
              if (!characterChoicesLoaded.current) await loadCharacterChoices()
              setTransferItem(item)
            }}
            onDiscardItem={(item) => setDiscardItem(item)}
            guardedToday={guardedToday}
            onPlantDoll={async () => {
              if (!characterChoicesLoaded.current) await loadCharacterChoices()
              setShowPlantDoll(true)
            }}
            onStartFire={async () => {
              if (!characterChoicesLoaded.current) await loadCharacterChoices()
              setShowArson(true)
            }}
            onUseNeedle={async () => {
              const { data, error } = await applySilverNeedle(characterId)
              if (error) { toast('ขออภัย ไม่พบเข็มเงินในคลัง โปรดรีเฟรชหน้า'); return }
              setGuardedToday(true)
              toast(data === 'already' ? 'วันนี้ท่านตรวจอาหารไปแล้ว' : 'ข้าน้อยตรวจอาหารวันนี้ด้วยเข็มเงินแล้ว (จนถึง 22:00)')
              await loadInventory()
            }}
          />
        }
        right={
          <>
            <RoleSubmissionCard
              formOnly
              submissions={roleSubmissions}
              loading={submittingRole}
              openRequest={roleFormRequest}
              onSubmit={handleSubmitRole}
              onAcknowledge={async () => ({ ok: true })}
            />
            <ExplorationResultsCard
              missions={explorations}
              followers={followers}
              onOpenAll={() => {
                setMapFollowerId(null)
                setExplorationTab('results')
                navigate('/exploration')
              }}
            />
            <TargetNoticeCard
              notices={targetNotices}
              onRoll={async (requestId, useItem) => {
                const { data, error } = await rollTargetDefense(characterId, requestId, useItem)
                if (/Defense item not available/i.test(error?.message || '')) {
                  const { data: latest } = await getTargetNotices(characterId)
                  if (latest) setTargetNotices(latest)
                  toast('ของชิ้นนี้ไม่อยู่ในคลังแล้ว โปรดเลือกใหม่')
                  return null
                }
                if (error) { toast('ขออภัย ทอยไม่สำเร็จ โปรดลองใหม่อีกคราเถิด'); return null }
                if (useItem !== '') loadInventory()
                return data
              }}
              onFate={async (requestId, choice) => {
                const { error } = await choosePlayerFate(characterId, requestId, choice)
                if (error) { toast('ขออภัย บันทึกไม่สำเร็จ โปรดลองใหม่อีกคราเถิด'); return false }
                toast('ข้าน้อยแจ้งทีมงานแล้ว')
                return true
              }}
              onDone={(requestId) => setTargetNotices((current) => current.filter((notice) => notice.id !== requestId))}
              onAnswer={async (requestId, choice) => {
                const { error } = await answerTargetNotice(characterId, requestId, choice)
                if (error) { toast('ขออภัย ส่งคำตอบไม่สำเร็จ โปรดลองใหม่อีกคราเถิด'); return }
                setTargetNotices((current) => current.filter((notice) => notice.id !== requestId))
                toast('ข้าน้อยแจ้งทีมงานแล้ว')
              }}
            />
            <RequestsCard
              roleSubmissions={roleSubmissions}
              acquisitions={acquisitionRequests}
              itemUses={itemUseRequests}
              onEditRole={(submission) => setRoleFormRequest({ submission })}
              onAcknowledgeRole={async (submissionId) => {
                const { error } = await acknowledgeRole(characterId, submissionId)
                if (!error) await loadRoleSubmissions()
              }}
              onAcknowledgeAcquisition={handleAcknowledgeAcquisition}
              onEditUse={handleEditUse}
              onRollUse={async (request) => {
                const { data, error } = await rollItemUse(characterId, request.id)
                if (error) { toast('ขออภัย ทอยไม่สำเร็จ โปรดลองใหม่อีกคราเถิด'); return }
                const label = { success: 'สำเร็จ', failure: 'พลาด ข่าวลือจะย้อนถึงท่าน', critical_failure: 'พลาดร้ายแรง' }[data.result]
                toast(`ทอยได้ ${data.roll} (ต้องมากกว่า ${data.target}) · ${label} · ทีมงานจะแจ้งผลต่อ`)
                await loadAcquisitionRequests()
              }}
            />
          </>
        }
      />

      <ErrorBoundary><Suspense fallback={null}>
      {promotionDecree && (
        <SealDecree
          glyph="陞"
          eyebrow="พระราชโองการ"
          title="ได้รับพระราชโองการเลื่อนขั้น"
          actionLabel="รับพระราชโองการ"
          onClose={() => setPromotionDecree(null)}
        >
          <Motif name="flower" size={56} className="decree-flower" />
          <div className="decree-route">
            <span>{promotionDecree.from}</span>
            <b aria-label="เป็น">→</b>
            <strong>{promotionDecree.to}</strong>
          </div>
          <p>ใช้ {Number(promotionDecree.favorRequired || 0).toLocaleString('th-TH')} โปรดปราน</p>
          {promotionDecree.palace && <p>ย้ายไป{promotionDecree.palace}แล้ว</p>}
        </SealDecree>
      )}
      {residenceChoices && (
        <ResidenceDialog
          nextPosition={character.next_position}
          favorRequired={character.favor_required}
          choices={residenceChoices}
          onClose={() => setResidenceChoices(null)}
          onConfirm={promoteTo}
        />
      )}
      {showLog && (
        <Suspense fallback={null}>
          <LogDialog activities={activities} onClose={() => setShowLog(false)} />
        </Suspense>
      )}
      {showFavorExchange && (
        <FavorExchangeModal
          character={character}
          amount={favorAmount}
          onAmountChange={setFavorAmount}
          onClose={() => setShowFavorExchange(false)}
          onConfirm={handleFavorExchange}
        />
      )}

      {showShop && (
        <ShopDialog
          shopFollowers={shopFollowers}
          shopItems={shopItems}
          onBuyItem={handleBuyItem}
          onBuyFollower={handleExchange}
          onClose={() => setShowShop(false)}
          loading={shopLoading}
          rp={character?.rp}
          favor={character?.favor}
          currentWeek={currentWeek}
        />
      )}

      {selectedItem && (
        <ItemDetailModal
          item={selectedItem}
          characters={characterChoices}
          currentCharacterId={characterId}
          followers={followers}
          onClose={() => setSelectedItem(null)}
          onSubmit={handleRequestItem}
          onDiscard={() => {
            setDiscardItem(selectedItem)
            setSelectedItem(null)
          }}
          onTransfer={() => {
            setTransferItem(selectedItem)
            setSelectedItem(null)
          }}
        />
      )}

      {useDraft && (
        <ItemDetailModal
          item={useDraft.item}
          draft={useDraft}
          characters={characterChoices}
          currentCharacterId={characterId}
          followers={followers}
          onClose={() => setUseDraft(null)}
          onSubmit={handleResubmitUse}
        />
      )}

      {showContacts && (
        <ContactDialog
          contacts={contactData?.contacts}
          unknownCount={contactData?.unknown_count || 0}
          shopItems={shopItems}
          rp={character?.rp}
          favor={character?.favor}
          loading={contactsLoading}
          onBuyItem={handleBuyItem}
          onClose={() => setShowContacts(false)}
        />
      )}

      <Toaster />

      {npcPurchaseItem && (
        <NpcPurchaseRollModal
          item={npcPurchaseItem}
          rp={character?.rp}
          onClose={() => setNpcPurchaseItem(null)}
          onAttempt={handleNpcPurchaseAttempt}
        />
      )}

      {showPlantDoll && (
        <PlantDollModal
          characters={characterChoices}
          currentCharacterId={characterId}
          onClose={() => setShowPlantDoll(false)}
          onDone={() => Promise.all([loadInventory(), loadActivities()])}
        />
      )}

      {showArson && (
        <ArsonModal
          inventory={inventory}
          characters={characterChoices}
          currentCharacterId={characterId}
          onClose={() => setShowArson(false)}
          onDone={() => Promise.all([loadInventory(), loadActivities()])}
        />
      )}

      {transferItem && (
        <ItemTransferModal
          item={transferItem}
          currentCharacterId={characterId}
          onClose={() => setTransferItem(null)}
          onTransferred={async () => {
            setTransferItem(null)
            await Promise.all([loadInventory(), loadActivities()])
            toast('ข้าน้อยนำสิ่งของไปมอบให้แล้ว')
          }}
        />
      )}

      {discardItem && (
        <DiscardItemModal item={discardItem} characterId={characterId}
          onClose={() => setDiscardItem(null)}
          onDiscarded={async () => {
            setDiscardItem(null)
            await Promise.all([loadInventory(), loadActivities()])
            toast('ข้าน้อยนำสิ่งของไปทิ้งแล้ว')
          }} />
      )}

      </Suspense></ErrorBoundary>
    </div>
  )

  return (
    <Routes>
      <Route
        path="/login"
        element={characterId ? <Navigate to="/dashboard" replace /> : <Login />}
      />
      <Route path="/dashboard" element={dashboard} />
      <Route path="/exploration" element={
        <Suspense fallback={<div className="loading-page"><Motif name="lantern" size={64} /><p>กำลังเปิดแผนที่…</p></div>}>
          <Exploration key={characterId || 'visitor'} characterId={characterId} initialFollowerId={mapFollowerId} initialTab={explorationTab}
            onChanged={() => Promise.all([loadFollowers(), loadInventory(), loadActivities()])} />
        </Suspense>
      } />
      {['/guide', '/guide/:slug'].map((path) => (
        <Route key={path} path={path} element={<Suspense fallback={<div className="loading-page"><p>กำลังเปิดคู่มือ…</p></div>}><Guide characterId={characterId} /></Suspense>} />
      ))}
      <Route path="/guide-preview" element={<Suspense fallback={null}><GuidePreview /></Suspense>} />
      <Route
        path="*"
        element={<Navigate to={characterId ? '/dashboard' : '/login'} replace />}
      />
    </Routes>
  )
}

export default App
