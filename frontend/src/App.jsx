
import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Construction,
  Droplets,
  Globe,
  Lightbulb,
  MapPin,
  Menu,
  Mic,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  ImagePlus,
  Pencil,
  RotateCcw
} from 'lucide-react'

const API_BASE = (import.meta.env.VITE_API_BASE ?? 'http://localhost:8000').replace(/\/$/, '')
const API_URL = `${API_BASE}/api/actions`
const TRANSCRIBE_URL = `${API_BASE}/api/transcribe`
const UNDERSTAND_URL = `${API_BASE}/api/understand`
const LOCATION_INSIGHTS_URL = `${API_BASE}/api/analytics/location-hotspots`

const MAX_FILE_SIZE = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// Whisper language codes are supplied only where the model has a known
// language token. Other selections use automatic detection instead.
const languages = [
  { label: 'English (India)', code: 'en-IN', whisper: 'en' },
  { label: 'অসমীয়া (Assamese)', code: 'as-IN', whisper: 'as' },
  { label: 'বাংলা (Bengali)', code: 'bn-IN', whisper: 'bn' },
  { label: 'बड़ो (Bodo)', code: 'brx-IN', whisper: '' },
  { label: 'डोगरी (Dogri)', code: 'doi-IN', whisper: '' },
  { label: 'ગુજરાતી (Gujarati)', code: 'gu-IN', whisper: 'gu' },
  { label: 'हिन्दी (Hindi)', code: 'hi-IN', whisper: 'hi' },
  { label: 'ಕನ್ನಡ (Kannada)', code: 'kn-IN', whisper: 'kn' },
  { label: 'कॉशुर (Kashmiri)', code: 'ks-IN', whisper: '' },
  { label: 'कोंकणी (Konkani)', code: 'kok-IN', whisper: '' },
  { label: 'मैथिली (Maithili)', code: 'mai-IN', whisper: '' },
  { label: 'മലയാളം (Malayalam)', code: 'ml-IN', whisper: 'ml' },
  { label: 'মেইতেই (Manipuri)', code: 'mni-IN', whisper: '' },
  { label: 'मराठी (Marathi)', code: 'mr-IN', whisper: 'mr' },
  { label: 'नेपाली (Nepali)', code: 'ne-IN', whisper: 'ne' },
  { label: 'ଓଡ଼ିଆ (Odia)', code: 'or-IN', whisper: '' },
  { label: 'ਪੰਜਾਬੀ (Punjabi)', code: 'pa-IN', whisper: 'pa' },
  { label: 'संस्कृतम् (Sanskrit)', code: 'sa-IN', whisper: 'sa' },
  { label: 'संताली (Santali)', code: 'sat-IN', whisper: '' },
  { label: 'سنڌي (Sindhi)', code: 'sd-IN', whisper: 'sd' },
  { label: 'தமிழ் (Tamil)', code: 'ta-IN', whisper: 'ta' },
  { label: 'తెలుగు (Telugu)', code: 'te-IN', whisper: 'te' },
  { label: 'اردو (Urdu)', code: 'ur-IN', whisper: 'ur' },
  { label: 'Tanglish (Tamil + English)', code: 'ta-IN-x-tanglish', whisper: '' },
  { label: 'Hinglish (Hindi + English)', code: 'hi-IN-x-hinglish', whisper: '' }
]

const categories = [
  {
    title: 'Garbage collection',
    value: 'GARBAGE_COLLECTION',
    icon: Trash2,
    color: 'text-emerald-400',
    bg: 'bg-emerald-400/10',
    message: 'Garbage is not being collected in my street.'
  },
  {
    title: 'Road damage',
    value: 'ROAD_DAMAGE',
    icon: Construction,
    color: 'text-orange-400',
    bg: 'bg-orange-400/10',
    message: 'There is damage to the road in my area.'
  },
  {
    title: 'Water problems',
    value: 'WATER_PROBLEM',
    icon: Droplets,
    color: 'text-sky-400',
    bg: 'bg-sky-400/10',
    message: 'I am facing a water supply or leakage problem.'
  },
  {
    title: 'Streetlights',
    value: 'STREETLIGHT',
    icon: Lightbulb,
    color: 'text-yellow-400',
    bg: 'bg-yellow-400/10',
    message: 'The streetlight in my area is not working.'
  }
]

function detectCategory(text) {
  const value = text.toLowerCase()

  if (/garbage|trash|rubbish|waste|dustbin|litter|dump|kuppai|kuppa|kachra|kachda|kooda|koora|gandagi|குப்பை|कचरा|कूड़ा/.test(value))
    return 'GARBAGE_COLLECTION'

  if (/road|pothole|street damage|sadak|gaddha|gadda|pallam|rasta|raasta|சாலை|குழி|பள்ளம்|सड़क|गड्ढा/.test(value))
    return 'ROAD_DAMAGE'

  if (/water|leakage|water supply|pipe|sewage|paani|pani|tanni|thanni|thanneer|kudineer|தண்ணீர்|குடிநீர்|पानी|नल/.test(value))
    return 'WATER_PROBLEM'

  if (/street ?light|streetlight|lamps?|bulbs?|\blight\b|vilakku|minvilakku|theruvilakku|batti|bijli|மின்விளக்கு|தெருவிளக்கு|बत्ती|लाइट/.test(value))
    return 'STREETLIGHT'

  return null
}

function getCategoryName(value) {
  return categories.find(item => item.value === value)?.title ||
    value ||
    'Not specified'
}

function formatDate(value) {
  if (!value) return ''

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleString('en-IN')
}

function getNextDepartmentStatus(status) {
  if (status === 'DRAFT') return 'SUBMITTED'
  if (status === 'SUBMITTED') return 'IN_PROGRESS'
  if (status === 'IN_PROGRESS') return 'RESOLVED'
  return null
}


function getPriorityStyle(priority) {
  if (priority === 'CRITICAL') return 'border-red-400/30 bg-red-400/10 text-red-300'
  if (priority === 'HIGH') return 'border-orange-400/30 bg-orange-400/10 text-orange-300'
  if (priority === 'MEDIUM') return 'border-amber-400/30 bg-amber-400/10 text-amber-300'
  return 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
}

function App() {
  // GENERAL STATE
  const [language, setLanguage] = useState('en-IN')
  const [message, setMessage] = useState('')
  const [chatMessages, setChatMessages] = useState([])
  const [conversationStep, setConversationStep] = useState('start')

  const [complaintDraft, setComplaintDraft] = useState(null)
  const [taskResult, setTaskResult] = useState(null)

  const [isSending, setIsSending] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [status, setStatus] = useState('')

  // NEW COMPLAINT EDITING STATE
  const [isEditing, setIsEditing] = useState(false)
  const [editDraft, setEditDraft] = useState(null)

  // SAVED COMPLAINT EDITING STATE
  const [editingActionId, setEditingActionId] = useState(null)
  const [savedEditDraft, setSavedEditDraft] = useState(null)
  const [savingSavedAction, setSavingSavedAction] = useState(false)
  const [savedEditError, setSavedEditError] = useState('')
  const [withdrawingActionId, setWithdrawingActionId] = useState(null)
  const [updatingStatusId, setUpdatingStatusId] = useState(null)
  const [statusUpdateError, setStatusUpdateError] = useState('')
  // GCC COMPLAINT AUTOFILL STATE
  const [gccCopiedField, setGccCopiedField] = useState('')
  const [gccCopyError, setGccCopyError] = useState('')
  const [governmentReferenceInputs, setGovernmentReferenceInputs] = useState({})
  const [governmentReferenceSavingId, setGovernmentReferenceSavingId] = useState(null)
  const [governmentReferenceErrors, setGovernmentReferenceErrors] = useState({})
  const [followUpForms, setFollowUpForms] = useState({})
  const [followUpSavingId, setFollowUpSavingId] = useState(null)
  const [followUpErrors, setFollowUpErrors] = useState({})

  // PHOTO EVIDENCE STATE
  const [evidenceFile, setEvidenceFile] = useState(null)
  const [evidencePreview, setEvidencePreview] = useState('')
  const [evidenceError, setEvidenceError] = useState('')
  const [evidenceUploading, setEvidenceUploading] = useState(false)

  // SAVED-COMPLAINT PHOTO STATE
  const [savedEvidenceTargetId, setSavedEvidenceTargetId] = useState(null)
  const [savedEvidenceUploadingId, setSavedEvidenceUploadingId] = useState(null)
  const [savedEvidenceErrors, setSavedEvidenceErrors] = useState({})

  // MY ACTIONS STATE
  const [actions, setActions] = useState([])
  const [loadingActions, setLoadingActions] = useState(false)
  const [actionsError, setActionsError] = useState('')
  const [actionSearch, setActionSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [locationInsights, setLocationInsights] = useState(null)
  const [locationInsightsError, setLocationInsightsError] = useState('')

// REFERENCES
const chatContainerRef = useRef(null)
const fileInputRef = useRef(null)
const savedEvidenceInputRef = useRef(null)
const mediaRecorderRef = useRef(null)
const audioStreamRef = useRef(null)
const audioChunksRef = useRef([])
const busyRef = useRef(false)
const actionsRequestRef = useRef(null)

  // SCROLL CHAT TO BOTTOM
  useEffect(() => {
    const container = chatContainerRef.current

    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth'
      })
    }
  }, [chatMessages, isSending])

  // LOAD ACTIONS WHEN APP OPENS
  useEffect(() => {
    loadActions()
    // Runs once on mount; loadActions is a stable function declaration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // CLEAN UP MICROPHONE RECORDING
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop()
      }

      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach(track => track.stop())
      }
    }
  }, [])

  // CLEAN UP PHOTO PREVIEW URL
  useEffect(() => {
    if (!evidenceFile) {
      setEvidencePreview('')
      return
    }

    const previewUrl = URL.createObjectURL(evidenceFile)
    setEvidencePreview(previewUrl)

    return () => {
      URL.revokeObjectURL(previewUrl)
    }
  }, [evidenceFile])

  // CLEAR THE "COPIED" FEEDBACK AFTER A MOMENT
  useEffect(() => {
    if (!gccCopiedField) return undefined

    const timer = setTimeout(() => setGccCopiedField(''), 2000)
    return () => clearTimeout(timer)
  }, [gccCopiedField])

  // ABORT IN-FLIGHT ACTION REQUESTS ON UNMOUNT
  useEffect(() => {
    return () => {
      const controller = actionsRequestRef.current
      actionsRequestRef.current = null
      controller?.abort()
    }
  }, [])

  // CHAT MESSAGE HELPERS
  const addUserMessage = text => {
    setChatMessages(previous => [
      ...previous,
      { role: 'user', text }
    ])
  }

  const addAssistantMessage = text => {
    setChatMessages(previous => [
      ...previous,
      { role: 'assistant', text }
    ])
  }
  // COPY A PREPARED GCC COMPLAINT FIELD
  const copyGccField = async (field, value) => {
    try {
      await navigator.clipboard.writeText(value || '')
      setGccCopiedField(field)
      setGccCopyError('')
    } catch {
      setGccCopyError('Unable to copy. Please select and copy the text manually.')
    }
  }

  // LOAD LOCATION INSIGHTS
  async function loadLocationInsights(signal) {
    try {
      const insightsResponse = await fetch(
        LOCATION_INSIGHTS_URL,
        signal ? { signal } : undefined
      )

      if (!insightsResponse.ok) {
        throw new Error(`Location insights request failed: ${insightsResponse.status}`)
      }

      const insights = await insightsResponse.json()
      setLocationInsights(insights)
      setLocationInsightsError('')
    } catch (insightsError) {
      if (insightsError.name === 'AbortError') return

      console.error('Loading location insights failed:', insightsError)
      setLocationInsightsError('Location insights are temporarily unavailable.')
    }
  }

  // LOAD SAVED REQUESTS
  async function loadActions() {
    actionsRequestRef.current?.abort()

    const controller = new AbortController()
    actionsRequestRef.current = controller

    setLoadingActions(true)
    setActionsError('')

    try {
      const response = await fetch(API_URL, { signal: controller.signal })

      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`)
      }

      const data = await response.json()

      const records = Array.isArray(data)
        ? data
        : data.actions

      if (!Array.isArray(records)) {
        throw new Error('Invalid actions response')
      }

      setActions(records)
      await loadLocationInsights(controller.signal)

    } catch (error) {
      if (error.name === 'AbortError') return

      console.error('Loading actions failed:', error)

      setActionsError(
        'Saved requests could not be loaded. Please check your backend and the GET /api/actions endpoint.'
      )

    } finally {
      if (actionsRequestRef.current === controller) {
        actionsRequestRef.current = null
        setLoadingActions(false)
      }
    }
  }

  // QUICK ACCESS
  const startRequest = text => {
    if (
      conversationStep !== 'start' &&
      conversationStep !== 'completed'
    ) {
      setStatus(
        'Finish or reset your current request before starting another one.'
      )

      document.getElementById('assistant')?.scrollIntoView({
        behavior: 'smooth'
      })

      return
    }

    setMessage(text)
    setStatus('Your request is ready. Press Send to continue.')

    document.getElementById('assistant')?.scrollIntoView({
      behavior: 'smooth'
    })
  }

  // CLEAR PHOTO
  const clearEvidence = () => {
    setEvidenceFile(null)
    setEvidenceError('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // RESET CONVERSATION
  const resetConversation = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }

    setChatMessages([])
    setComplaintDraft(null)
    setTaskResult(null)
    setConversationStep('start')
    setMessage('')
    setStatus('')
    setIsEditing(false)
    setEditDraft(null)

    clearEvidence()
  }

  // PHOTO VALIDATION
  const handleEvidenceChange = event => {
    const file = event.target.files?.[0]

    setEvidenceError('')

    if (!file) return

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setEvidenceError('Please select a JPG, PNG or WebP image.')
      event.target.value = ''
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setEvidenceError('Image size must be less than 5 MB.')
      event.target.value = ''
      return
    }

    setEvidenceFile(file)
  }

  // UNDERSTAND A MESSAGE WITH THE BACKEND
  const understandMessage = async (text, expect = null) => {
    const response = await fetch(UNDERSTAND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        language,
        expect
      })
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new Error(data.detail || `Understanding failed: ${response.status}`)
    }

    return data
  }

  // APPLY UNDERSTOOD FIELDS AND ASK ONLY FOR WHAT IS STILL MISSING
  const applyUnderstanding = (result, fallbackText) => {
    const draft = {
      category: result.category || detectCategory(fallbackText),
      description: result.description || fallbackText,
      location: result.location || '',
      duration: result.duration || '',
      severity: result.severity || 'NORMAL'
    }

    setComplaintDraft(draft)

    if (!draft.category) {
      setConversationStep('category')

      addAssistantMessage(
        'I can help you report a civic issue. Is it about garbage collection, road damage, water problems or streetlights?'
      )

      return
    }

    if (!draft.location) {
      setConversationStep('location')

      addAssistantMessage(
        'I understand your problem. Which area or street is affected?'
      )

      return
    }

    if (!draft.duration) {
      setConversationStep('duration')

      addAssistantMessage(
        `I understand the problem in ${draft.location}. How long have you been facing it?`
      )

      return
    }

    setConversationStep('preview')

    addAssistantMessage(
      'I have collected your complaint details. Please review the preview below. Your complaint will only be saved after your approval.'
    )
  }

  // MAIN CHAT FLOW
  const sendMessage = async () => {
    const text = message.trim()

    if (!text || busyRef.current || isEditing) return

    busyRef.current = true
    setIsSending(true)

    addUserMessage(text)
    setMessage('')
    setStatus('')

    const currentStep = conversationStep

    try {
      // STEP 1: IDENTIFY ISSUE
      if (
        currentStep === 'start' ||
        currentStep === 'completed'
      ) {
        if (currentStep === 'completed') {
          setComplaintDraft(null)
          setTaskResult(null)
          clearEvidence()
        }

        try {
          const result = await understandMessage(text)
          applyUnderstanding(result, text)
        } catch (error) {
          console.error('Understanding failed, using local fallback:', error)

          setStatus(
            'The understanding service is unavailable, so I used a simpler check.'
          )

          applyUnderstanding({
            category: detectCategory(text),
            description: text,
            location: '',
            duration: '',
            severity: 'NORMAL'
          }, text)
        }

        return
      }

      // STEP 2: IDENTIFY CATEGORY
      if (currentStep === 'category') {
        try {
          const result = await understandMessage(text)
          applyUnderstanding(result, text)
        } catch (error) {
          console.error('Understanding failed, using local fallback:', error)

          const category = detectCategory(text)

          if (!category) {
            addAssistantMessage(
              'I could not identify the issue. Please mention garbage, road damage, water problems or streetlights.'
            )

            return
          }

          applyUnderstanding({
            category,
            description: text,
            location: '',
            duration: '',
            severity: 'NORMAL'
          }, text)
        }

        return
      }

      // STEP 3: COLLECT LOCATION
      if (currentStep === 'location') {
        let location = text

        try {
          const result = await understandMessage(text, 'location')
          location = result.location || text
        } catch (error) {
          console.error('Location understanding failed, using typed text:', error)
        }

        const nextDraft = { ...(complaintDraft || {}), location }
        setComplaintDraft(nextDraft)

        if (!nextDraft.duration) {
          setConversationStep('duration')

          addAssistantMessage(
            'Thank you! How long have you been facing this problem?'
          )
        } else {
          setConversationStep('preview')

          addAssistantMessage(
            'I have collected your complaint details. Please review the preview below.'
          )
        }

        return
      }

      // STEP 4: COLLECT DURATION
      if (currentStep === 'duration') {
        let duration = text

        try {
          const result = await understandMessage(text, 'duration')
          duration = result.duration || text
        } catch (error) {
          console.error('Duration understanding failed, using typed text:', error)
        }

        setComplaintDraft(previous => ({
          ...previous,
          duration
        }))

        setConversationStep('preview')

        addAssistantMessage(
          'I have collected your complaint details. Please review the preview below. Your complaint will only be saved after your approval.'
        )

        return
      }

      // STEP 5: HANDLE MESSAGES AFTER PREVIEW
      if (currentStep === 'preview') {
        addAssistantMessage(
          'Your complaint preview is ready. Use Edit Details to make changes or Confirm & Save when everything is correct.'
        )
      }
    } finally {
      busyRef.current = false
      setIsSending(false)
    }
  }

  // CONFIRM AND SAVE COMPLAINT
  const confirmComplaint = async () => {
    if (!complaintDraft || busyRef.current) return

    busyRef.current = true
    setIsSending(true)
    setStatus('Saving your approved complaint...')

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          category: complaintDraft.category,
          description: complaintDraft.description,
          location: complaintDraft.location,
          duration: complaintDraft.duration
        })
      })

      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`)
      }

      const data = await response.json()

      if (!data.task_id) {
        throw new Error('The backend did not return a task ID.')
      }

      setTaskResult(data)
      setConversationStep('completed')

      addAssistantMessage(
        `Your request has been saved successfully! Your CivicVoice Task ID is ${data.task_id}. This is a CivicVoice draft and has not been submitted to a government department.`
      )

      setStatus('Your complaint has been saved to CivicVoice.')

      // UPLOAD PHOTO IF SELECTED
      if (evidenceFile) {
        setEvidenceUploading(true)

        try {
          const formData = new FormData()
          formData.append('file', evidenceFile)

          const uploadResponse = await fetch(
            `${API_URL}/${encodeURIComponent(data.task_id)}/evidence`,
            {
              method: 'POST',
              body: formData
            }
          )

          if (!uploadResponse.ok) {
            throw new Error('Photo upload failed.')
          }

          addAssistantMessage(
            'Your photo evidence has also been uploaded successfully.'
          )

        } catch (uploadError) {
          console.error('Evidence upload failed:', uploadError)

          setStatus(
            'Your complaint was saved, but the photo could not be uploaded. You can try again after checking the evidence upload endpoint.'
          )

          addAssistantMessage(
            'Your complaint is saved, but your photo evidence could not be uploaded.'
          )

        } finally {
          setEvidenceUploading(false)
        }
      }

      await loadActions()

    } catch (error) {
      console.error('Saving complaint failed:', error)

      setStatus(
        'Unable to save your complaint. Check that the backend is running, then try again.'
      )

      addAssistantMessage(
        'Sorry, I could not confirm that your complaint was saved. Please check your connection and try again.'
      )

    } finally {
      busyRef.current = false
      setIsSending(false)
    }
  }

  // EDIT NEW COMPLAINT BEFORE SAVING
  const editComplaint = () => {
    if (!complaintDraft) return

    setEditDraft({ ...complaintDraft })
    setIsEditing(true)
    setStatus('')
  }

  const updateEditField = (field, value) => {
    setEditDraft(previous => ({
      ...previous,
      [field]: value
    }))
  }

  const saveEditedDetails = () => {
    if (
      !editDraft?.description?.trim() ||
      !editDraft?.location?.trim() ||
      !editDraft?.duration?.trim()
    ) {
      setStatus(
        'Please complete the description, location and duration before saving your edits.'
      )

      return
    }

    setComplaintDraft({ ...editDraft })
    setIsEditing(false)
    setEditDraft(null)

    setStatus('Your changes have been added to the preview.')

    addAssistantMessage(
      'Your complaint details have been updated. Please review them before confirming.'
    )
  }

  const cancelEditing = () => {
    setIsEditing(false)
    setEditDraft(null)
    setStatus('')
  }

  // START EDITING AN ALREADY-SAVED COMPLAINT
  const startSavedActionEdit = action => {
    const actionId = action.id || action.task_id

    if (!actionId) {
      setSavedEditError(
        'This request does not have a valid ID and cannot be edited.'
      )
      return
    }

    setEditingActionId(actionId)

    setSavedEditDraft({
      category: action.category || 'GARBAGE_COLLECTION',
      description: action.description || '',
      location: action.location || '',
      duration: action.duration || ''
    })

    setSavedEditError('')
  }

  // UPDATE SAVED COMPLAINT EDIT FORM
  const updateSavedEditField = (field, value) => {
    setSavedEditDraft(previous => ({
      ...previous,
      [field]: value
    }))
  }

  // CANCEL SAVED COMPLAINT EDITING
  const cancelSavedActionEdit = () => {
    setEditingActionId(null)
    setSavedEditDraft(null)
    setSavedEditError('')
  }

  // SAVE CHANGES TO BACKEND USING PUT
  const saveSavedActionEdit = async () => {
    if (!editingActionId || !savedEditDraft || savingSavedAction) {
      return
    }

    if (
      !savedEditDraft.category ||
      !savedEditDraft.description.trim() ||
      !savedEditDraft.location.trim()
    ) {
      setSavedEditError(
        'Please complete the category, description and location.'
      )
      return
    }

    setSavingSavedAction(true)
    setSavedEditError('')

    try {
      const response = await fetch(
        `${API_URL}/${encodeURIComponent(editingActionId)}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            category: savedEditDraft.category,
            description: savedEditDraft.description.trim(),
            location: savedEditDraft.location.trim(),
            duration: (savedEditDraft.duration || '').trim()
          })
        }
      )

      if (!response.ok) {
        let errorMessage = `Update failed: ${response.status}`

        try {
          const errorData = await response.json()

          if (errorData.detail) {
            errorMessage = typeof errorData.detail === 'string'
              ? errorData.detail
              : JSON.stringify(errorData.detail)
          }
        } catch {
          // Keep the original error message.
        }

        throw new Error(errorMessage)
      }

      setEditingActionId(null)
      setSavedEditDraft(null)
      setSavedEditError('')

      await loadActions()

      setStatus('Saved complaint updated successfully.')

    } catch (error) {
      console.error('Updating saved complaint failed:', error)

      setSavedEditError(
        error.message || 'Unable to update this complaint. Please try again.'
      )

    } finally {
      setSavingSavedAction(false)
    }
  }

  // SAVE OFFICIAL GOVERNMENT REFERENCE NUMBER
const saveGovernmentReference = async action => {
  const actionId = action.id || action.task_id
  const referenceId = (
    governmentReferenceInputs[actionId] ??
    action.government_reference_id ??
    ''
  ).trim()

  if (!referenceId || governmentReferenceSavingId) {
    setGovernmentReferenceErrors(previous => ({
      ...previous,
      [actionId]: 'Please enter the official reference number.'
    }))
    return
  }

  setGovernmentReferenceSavingId(actionId)

  setGovernmentReferenceErrors(previous => ({
    ...previous,
    [actionId]: ''
  }))

  try {
    const response = await fetch(
      `${API_URL}/${encodeURIComponent(actionId)}/government-reference`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          government_reference_id: referenceId
        })
      }
    )

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new Error(data.detail || 'Unable to save the reference number.')
    }

    await loadActions()
    setStatus('Official government reference number saved successfully.')

  } catch (error) {
    setGovernmentReferenceErrors(previous => ({
      ...previous,
      [actionId]: error.message || 'Unable to save the reference number.'
    }))
  } finally {
    setGovernmentReferenceSavingId(null)
  }
}

  // ADD OR REPLACE PHOTO EVIDENCE FOR A SAVED COMPLAINT
  const chooseSavedEvidence = actionId => {
    setSavedEvidenceTargetId(actionId)
    setSavedEvidenceErrors(previous => ({ ...previous, [actionId]: '' }))

    if (savedEvidenceInputRef.current) {
      savedEvidenceInputRef.current.value = ''
      savedEvidenceInputRef.current.click()
    }
  }

  const handleSavedEvidenceChange = async event => {
    const file = event.target.files?.[0]
    const actionId = savedEvidenceTargetId

    event.target.value = ''

    if (!file || !actionId) return

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setSavedEvidenceErrors(previous => ({
        ...previous,
        [actionId]: 'Please select a JPG, PNG or WebP image.'
      }))
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setSavedEvidenceErrors(previous => ({
        ...previous,
        [actionId]: 'Image size must be less than 5 MB.'
      }))
      return
    }

    setSavedEvidenceUploadingId(actionId)
    setSavedEvidenceErrors(previous => ({ ...previous, [actionId]: '' }))

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch(
        `${API_URL}/${encodeURIComponent(actionId)}/evidence`,
        { method: 'POST', body: formData }
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.detail || 'Photo upload failed.')
      }

      await loadActions()
      setStatus('Photo evidence uploaded successfully.')
    } catch (error) {
      setSavedEvidenceErrors(previous => ({
        ...previous,
        [actionId]: error.message || 'Photo upload failed.'
      }))
    } finally {
      setSavedEvidenceUploadingId(null)
      setSavedEvidenceTargetId(null)
    }
  }

  const updateFollowUpField = (actionId, field, value) => {
    setFollowUpForms(previous => ({
      ...previous,
      [actionId]: { ...(previous[actionId] || {}), [field]: value }
    }))
  }

  const saveFollowUpUpdate = async action => {
    const actionId = action.id || action.task_id
    const form = followUpForms[actionId] || {}
    const note = (form.note ?? '').trim()
    const followUpDate = form.follow_up_date ?? action.next_follow_up_date ?? ''
    const citizenStatus = form.citizen_status ?? action.citizen_status ?? 'NOT_UPDATED'

    if (!note && !followUpDate && citizenStatus === 'NOT_UPDATED') {
      setFollowUpErrors(previous => ({
        ...previous,
        [actionId]: 'Add a follow-up note, date, or status update.'
      }))
      return
    }

    setFollowUpSavingId(actionId)
    setFollowUpErrors(previous => ({ ...previous, [actionId]: '' }))

    try {
      const response = await fetch(
        `${API_URL}/${encodeURIComponent(actionId)}/follow-ups`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            note,
            follow_up_date: followUpDate || null,
            citizen_status: citizenStatus
          })
        }
      )

      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.detail || 'Unable to save the follow-up update.')
      }
      if (!data.action) {
        throw new Error('The backend did not return the updated complaint.')
      }

      setActions(previous => previous.map(item =>
        (item.id || item.task_id) === actionId ? data.action : item
      ))
      setFollowUpForms(previous => ({
        ...previous,
        [actionId]: {
          note: '',
          follow_up_date: data.action.next_follow_up_date || '',
          citizen_status: data.action.citizen_status || 'NOT_UPDATED'
        }
      }))
      await loadLocationInsights()
      setStatus('Your follow-up update has been saved.')
    } catch (error) {
      setFollowUpErrors(previous => ({
        ...previous,
        [actionId]: error.message || 'Unable to save the follow-up update.'
      }))
    } finally {
      setFollowUpSavingId(null)
    }
  }

  // WITHDRAW A SAVED COMPLAINT
  const withdrawSavedAction = async action => {
    const actionId = action.id || action.task_id

    if (!actionId || withdrawingActionId) return

    if (action.status === 'WITHDRAWN') return

    const confirmed = window.confirm(
      `Are you sure you want to withdraw complaint ${actionId}? This will keep the record in My Actions but mark it as WITHDRAWN.`
    )

    if (!confirmed) return

    setWithdrawingActionId(actionId)

    try {
      const response = await fetch(
        `${API_URL}/${encodeURIComponent(actionId)}/withdraw`,
        { method: 'PATCH' }
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          data.detail || `Unable to withdraw complaint: ${response.status}`
        )
      }

      if (!data.action) {
        throw new Error('The backend did not return the updated complaint.')
      }

      setActions(previous =>
        previous.map(item =>
          (item.id || item.task_id) === actionId
            ? data.action
            : item
        )
      )

      if (editingActionId === actionId) {
        cancelSavedActionEdit()
      }

      await loadLocationInsights()
      window.alert(`Complaint ${actionId} has been withdrawn successfully.`)

    } catch (error) {
      console.error('Withdrawing complaint failed:', error)
      window.alert(
        error.message || 'Unable to withdraw this complaint. Please try again.'
      )

    } finally {
      setWithdrawingActionId(null)
    }
  }

  // SIMULATED DEPARTMENT STATUS UPDATE
  const updateDepartmentStatus = async (action, nextStatus) => {
    const actionId = action.id || action.task_id
    if (!actionId || !nextStatus || updatingStatusId) return

    const confirmed = window.confirm(
      `Demo department action: change ${actionId} from ${action.status} to ${nextStatus}? This is only a local CivicVoice simulation.`
    )
    if (!confirmed) return

    setUpdatingStatusId(actionId)
    setStatusUpdateError('')

    try {
      const response = await fetch(
        `${API_URL}/${encodeURIComponent(actionId)}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: nextStatus,
            note: `Status changed to ${nextStatus} in the simulated department panel`
          })
        }
      )

      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.detail || `Status update failed: ${response.status}`)
      }
      if (!data.action) {
        throw new Error('The backend did not return the updated complaint.')
      }

      setActions(previous => previous.map(item =>
        (item.id || item.task_id) === actionId ? data.action : item
      ))
      await loadLocationInsights()
    } catch (error) {
      console.error('Department status update failed:', error)
      setStatusUpdateError(error.message || 'Unable to update complaint status.')
    } finally {
      setUpdatingStatusId(null)
    }
  }

  // VOICE INPUT USING LOCAL WHISPER BACKEND
  const stopVoice = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
      setStatus('Recording stopped. Transcribing your speech...')
    }
  }

  const startVoice = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setStatus('Audio recording is not supported in this browser. Please type your request.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      audioStreamRef.current = stream
      audioChunksRef.current = []

      const preferredType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : ''

      const recorder = preferredType
        ? new MediaRecorder(stream, { mimeType: preferredType })
        : new MediaRecorder(stream)

      mediaRecorderRef.current = recorder

      recorder.ondataavailable = event => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      recorder.onerror = event => {
        console.error('Audio recording error:', event.error)
        setIsListening(false)
        setStatus('Audio recording failed. Please try again or type your request.')
      }

      recorder.onstop = async () => {
        setIsListening(false)
        stream.getTracks().forEach(track => track.stop())
        audioStreamRef.current = null

        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm'
        })
        audioChunksRef.current = []

        if (!audioBlob.size) {
          setStatus('No audio was recorded. Please try again.')
          return
        }

        const extension = audioBlob.type.includes('mp4') ? 'mp4' : 'webm'
        const audioFile = new File([audioBlob], `civicvoice-recording.${extension}`, {
          type: audioBlob.type || 'audio/webm'
        })
        const formData = new FormData()
        formData.append('file', audioFile)
        formData.append('language', languages.find(item => item.code === language)?.whisper || '')

        setStatus('Sending audio to Whisper for transcription...')

        try {
          const response = await fetch(TRANSCRIBE_URL, {
            method: 'POST',
            body: formData
          })

          const data = await response.json()

          if (!response.ok) {
            const detail = typeof data.detail === 'string'
              ? data.detail
              : `Transcription failed (${response.status}).`
            throw new Error(detail)
          }

          const transcript = (data.transcript || '').trim()

          if (!transcript) {
            throw new Error('Whisper did not detect any speech. Please try again.')
          }

          setMessage(transcript)
          setStatus(`Speech transcribed successfully (${data.detected_language || 'language detected'}). Review your message and press Send.`)
        } catch (error) {
          console.error('Whisper transcription failed:', error)
          setStatus(error.message || 'Unable to transcribe your audio. Please try again or type your request.')
        }
      }

      recorder.start()
      setIsListening(true)
      setStatus('Listening... Speak now. Tap the microphone again when you finish.')
    } catch (error) {
      console.error('Unable to access microphone:', error)
      setIsListening(false)

      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        setStatus('Microphone permission was denied. Allow microphone access in your browser and try again.')
      } else {
        setStatus('Unable to start the microphone. Please check your microphone and try again.')
      }
    }
  }

  // FILTER MY ACTIONS
  const filteredActions = actions.filter(action => {
    const searchText = `
      ${action.task_id || ''}
      ${action.id || ''}
      ${action.category || ''}
      ${action.description || ''}
      ${action.location || ''}
      ${action.status || ''}
      ${action.priority || ''}
      ${action.priority_reason || ''}
    `.toLowerCase()

    const matchesSearch = searchText.includes(
      actionSearch.trim().toLowerCase()
    )

    const matchesCategory =
      categoryFilter === 'ALL' ||
      action.category === categoryFilter

    return matchesSearch && matchesCategory
  })

  // RENDER
  return (
    <div className="min-h-screen overflow-hidden bg-[#090B18] text-white">

      {/* BACKGROUND */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-48 left-1/4 h-[500px] w-[500px] rounded-full bg-violet-700/15 blur-[150px]" />
        <div className="absolute right-0 top-1/3 h-[400px] w-[400px] rounded-full bg-blue-600/10 blur-[140px]" />
      </div>

      {/* NAVIGATION */}
      <header className="relative z-20 border-b border-white/10 bg-[#090B18]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 lg:px-10">

          <a href="#home" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 shadow-lg shadow-violet-500/20">
              <Sparkles size={21} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight">
                CivicVoice<span className="text-violet-400">.</span>
              </h1>

              <p className="text-[10px] tracking-[0.2em] text-slate-400">
                YOUR VOICE. YOUR RIGHTS.
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
            <a href="#home" className="transition hover:text-white">Home</a>
            <a href="#services" className="transition hover:text-white">Services</a>
            <a href="#passport" className="transition hover:text-white">My Actions</a>
          </nav>

          <div className="flex items-center gap-3">

            <div className="relative hidden sm:block">
              <Globe
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-violet-300"
              />

              <select
                value={language}
                onChange={event => setLanguage(event.target.value)}
                className="max-w-48 appearance-none rounded-xl border border-violet-400/50 bg-[#15172A] py-2.5 pl-9 pr-3 text-xs text-white outline-none focus:border-violet-400"
                aria-label="Speech input language"
              >
                {languages.map(item => (
                  <option key={item.code} value={item.code} className="bg-[#15172A]">
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-lg p-2 text-slate-300 md:hidden"
              aria-label="Toggle menu"
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="space-y-4 border-t border-white/10 px-6 py-5 text-sm text-slate-300 md:hidden">
            <a className="block" href="#home" onClick={() => setMenuOpen(false)}>Home</a>
            <a className="block" href="#services" onClick={() => setMenuOpen(false)}>Services</a>
            <a className="block" href="#passport" onClick={() => setMenuOpen(false)}>My Actions</a>

            <select
              value={language}
              onChange={event => setLanguage(event.target.value)}
              className="w-full rounded-lg bg-[#20233A] p-3"
              aria-label="Speech input language"
            >
              {languages.map(item => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </header>

      {/* MAIN */}
      <main
        id="home"
        className="relative z-10 mx-auto max-w-7xl px-5 pb-20 pt-14 lg:px-10 lg:pt-20"
      >

        {/* HERO */}
        <section className="mx-auto max-w-3xl text-center">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-4 py-2 text-xs font-medium text-violet-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            A new way to access public services
          </div>

          <h2 className="text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            Your voice can
            <br />
            <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-sky-400 bg-clip-text text-transparent">
              make things happen.
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-slate-400 sm:text-base">
            No complicated forms. No confusing websites.
            Just tell us what you need, in the language you speak.
            We will help you take the next step.
          </p>
        </section>

        {/* VOICE ASSISTANT */}
        <section id="assistant" className="mx-auto mt-14 max-w-2xl">
          <div className="relative rounded-[2rem] border border-white/10 bg-white/[0.04] p-7 shadow-2xl shadow-violet-950/20 backdrop-blur-xl sm:p-10">

            <div className="absolute inset-x-1/4 -top-px h-px bg-gradient-to-r from-transparent via-violet-400 to-transparent" />

            <div className="text-center">
              <p className="text-sm font-medium text-slate-300">
                What can we help you with today?
              </p>

              {/* MICROPHONE */}
              <button
                onClick={isListening ? stopVoice : startVoice}
                disabled={isSending || isEditing}
                className={`group relative mx-auto my-8 flex h-28 w-28 items-center justify-center rounded-full shadow-[0_0_55px_rgba(124,58,237,0.35)] transition duration-300 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-violet-400/30 disabled:cursor-not-allowed disabled:opacity-50 ${
                  isListening
                    ? 'animate-pulse bg-gradient-to-br from-rose-500 to-red-600 shadow-[0_0_65px_rgba(244,63,94,0.45)]'
                    : 'bg-gradient-to-br from-violet-500 to-indigo-600 hover:shadow-[0_0_75px_rgba(124,58,237,0.55)]'
                }`}
                aria-label={isListening ? 'Stop voice recording' : 'Start voice input'}
                aria-pressed={isListening}
                type="button"
              >
                <span className="absolute inset-[-10px] rounded-full border border-violet-400/20 transition group-hover:scale-110" />
                <span className="absolute inset-[-20px] rounded-full border border-violet-400/10" />
                <Mic size={40} strokeWidth={1.7} />
              </button>

              <p className={`text-lg font-semibold ${isListening ? 'text-rose-300' : 'text-white'}`}>
                {isListening ? 'Recording — tap the microphone to stop' : 'Tap to speak'}
              </p>

              {isListening && (
                <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200" role="status" aria-live="polite">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
                  Microphone is recording
                </div>
              )}

              <p className="mt-1 text-xs text-slate-500">
                Speech input: {languages.find(item => item.code === language)?.label}. {languages.find(item => item.code === language)?.whisper ? 'Selected language mode' : 'Automatic detection mode; mixed-language accuracy may vary'} · Local Whisper
              </p>

              {/* DIVIDER */}
              <div className="my-7 flex items-center gap-4">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-xs text-slate-500">OR TYPE YOUR MESSAGE</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              {/* MESSAGE INPUT */}
              <form
                onSubmit={event => {
                  event.preventDefault()
                  sendMessage()
                }}
                className="flex items-center gap-2 rounded-2xl border border-violet-400/50 bg-[#111426] p-2 transition focus-within:border-violet-400"
              >
                <input
                  value={message}
                  onChange={event => setMessage(event.target.value)}
                  placeholder="Tell us what happened..."
                  disabled={isSending || isEditing}
                  className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-slate-600"
                />

                <button
                  type="submit"
                  disabled={isSending || isEditing || !message.trim()}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label="Send message"
                >
                  <Send size={18} />
                </button>
              </form>

              {/* STATUS */}
              {status && (
                <div
                  role="status"
                  className="mt-4 rounded-xl bg-violet-400/10 p-3 text-left text-sm text-violet-200"
                >
                  {status}
                </div>
              )}

              {/* CHAT DISPLAY */}
              {chatMessages.length > 0 && (
                <div
                  ref={chatContainerRef}
                  className="mt-5 max-h-80 space-y-4 overflow-y-auto rounded-2xl border border-white/10 bg-[#0D1020] p-4 text-left"
                >
                  {chatMessages.map((chat, index) => (
                    <div
                      key={`${index}-${chat.role}`}
                      className={`flex ${
                        chat.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                          chat.role === 'user'
                            ? 'bg-violet-600 text-white'
                            : 'border border-white/10 bg-[#1B1D30] text-slate-200'
                        }`}
                      >
                        {chat.role === 'assistant' && (
                          <p className="mb-1 text-xs font-semibold text-violet-300">
                            CIVICVOICE
                          </p>
                        )}

                        {chat.text}
                      </div>
                    </div>
                  ))}

                  {isSending && (
                    <p className="text-xs text-violet-300">
                      CivicVoice is processing your request...
                    </p>
                  )}
                </div>
              )}

              {/* COMPLAINT PREVIEW */}
              {conversationStep === 'preview' && complaintDraft && !isEditing && (
                <div className="mt-5 rounded-2xl border border-violet-400/30 bg-[#17182D] p-5 text-left">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-white">
                      Complaint Preview
                    </h3>

                    <span className="rounded-full bg-violet-400/10 px-3 py-1 text-xs text-violet-300">
                      Awaiting approval
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-slate-500">CATEGORY</p>
                      <p className="mt-1 font-medium text-white">
                        {getCategoryName(complaintDraft.category)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">DESCRIPTION</p>
                      <p className="mt-1 text-sm text-slate-200">
                        {complaintDraft.description}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">LOCATION</p>
                      <p className="mt-1 text-sm text-slate-200">
                        {complaintDraft.location}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">DURATION</p>
                      <p className="mt-1 text-sm text-slate-200">
                        {complaintDraft.duration}
                      </p>
                    </div>
                  </div>

                  {/* PHOTO EVIDENCE */}
                  <div className="mt-5 border-t border-white/10 pt-4">
                    <p className="mb-3 text-sm font-semibold text-white">
                      Add photo evidence (optional)
                    </p>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleEvidenceChange}
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isSending}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-violet-400/40 bg-violet-400/5 px-4 py-4 text-sm text-violet-300 hover:bg-violet-400/10 disabled:opacity-50"
                    >
                      <ImagePlus size={18} />
                      {evidenceFile ? 'Change photo' : 'Choose a photo'}
                    </button>

                    {evidenceFile && (
                      <div className="mt-3 rounded-xl border border-white/10 bg-[#0D1020] p-3">
                        {evidencePreview && (
                          <img
                            src={evidencePreview}
                            alt="Complaint evidence preview"
                            className="max-h-48 w-full rounded-lg object-contain"
                          />
                        )}

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-xs text-slate-300">
                              {evidenceFile.name}
                            </p>

                            <p className="text-xs text-slate-500">
                              {(evidenceFile.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={clearEvidence}
                            className="rounded-lg p-2 text-red-400 hover:bg-red-400/10"
                            aria-label="Remove photo"
                          >
                            <X size={17} />
                          </button>
                        </div>
                      </div>
                    )}

                    {evidenceError && (
                      <p className="mt-2 text-xs text-red-400">
                        {evidenceError}
                      </p>
                    )}

                    <p className="mt-2 text-xs text-slate-500">
                      JPG, PNG or WebP only. Maximum size: 5 MB.
                    </p>
                  </div>

                  <div className="mt-5 border-t border-white/10 pt-4">
                    <p className="mb-4 text-xs leading-5 text-slate-400">
                      Please check these details carefully. Your request will only be saved after you approve it.
                    </p>

                    <div className="flex flex-col gap-3 sm:flex-row">
                      <button
                        onClick={confirmComplaint}
                        disabled={isSending || evidenceUploading}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
                      >
                        <ShieldCheck size={17} />
                        {isSending ? 'Saving...' : 'Confirm & Save'}
                      </button>

                      <button
                        onClick={editComplaint}
                        disabled={isSending}
                        className="flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                      >
                        <Pencil size={16} />
                        Edit Details
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* EDIT NEW COMPLAINT FORM */}
              {isEditing && editDraft && (
                <div className="mt-5 space-y-4 rounded-2xl border border-violet-400/30 bg-[#17182D] p-5 text-left">
                  <h3 className="text-lg font-bold">
                    Edit complaint details
                  </h3>

                  <label className="block text-xs text-slate-400">
                    CATEGORY

                    <select
                      value={editDraft.category}
                      onChange={event => updateEditField('category', event.target.value)}
                      className="mt-2 w-full rounded-xl border border-white/10 bg-[#0D1020] p-3 text-sm text-white"
                    >
                      {categories.map(category => (
                        <option key={category.value} value={category.value}>
                          {category.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-xs text-slate-400">
                    DESCRIPTION

                    <textarea
                      value={editDraft.description}
                      onChange={event => updateEditField('description', event.target.value)}
                      rows={3}
                      className="mt-2 w-full rounded-xl border border-white/10 bg-[#0D1020] p-3 text-sm text-white outline-none"
                    />
                  </label>

                  <label className="block text-xs text-slate-400">
                    LOCATION

                    <input
                      value={editDraft.location}
                      onChange={event => updateEditField('location', event.target.value)}
                      className="mt-2 w-full rounded-xl border border-white/10 bg-[#0D1020] p-3 text-sm text-white outline-none"
                    />
                  </label>

                  <label className="block text-xs text-slate-400">
                    DURATION

                    <input
                      value={editDraft.duration}
                      onChange={event => updateEditField('duration', event.target.value)}
                      className="mt-2 w-full rounded-xl border border-white/10 bg-[#0D1020] p-3 text-sm text-white outline-none"
                    />
                  </label>

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={saveEditedDetails}
                      className="flex-1 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold hover:bg-violet-500"
                    >
                      Save changes
                    </button>

                    <button
                      type="button"
                      onClick={cancelEditing}
                      className="rounded-xl border border-white/15 px-4 py-3 text-sm text-slate-300 hover:bg-white/5"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* TASK ID */}
              {taskResult && (
                <div className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-left">
                  <p className="text-xs text-emerald-300">
                    YOUR CIVICVOICE TASK ID
                  </p>

                  <p className="mt-2 break-all text-xl font-bold text-white">
                    {taskResult.task_id}
                  </p>

                  <p className="mt-2 text-xs text-emerald-300">
                    Status: {taskResult.status || 'DRAFT'}
                  </p>

                  <p className="mt-3 text-xs leading-5 text-slate-400">
                    This is your CivicVoice tracking ID, not an official government complaint reference.
                  </p>

                  <a
                    href="https://erp.chennaicorporation.gov.in/pgr/citizen/BeforeReg.do"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
                  >
                    <ArrowRight size={16} />
                    Continue to Government Portal
                  </a>

                  <p className="mt-2 text-xs leading-5 text-slate-400">
                    Complete the official form and OTP verification on the
                    government website. Your CivicVoice ID is not an official
                    government complaint number.
                  </p>
                </div>
              )}

              {/* GCC OFFICIAL COMPLAINT PREPARATION */}
              {taskResult && complaintDraft && (() => {
                const gccCategory = getCategoryName(complaintDraft.category)
                const gccLocation = complaintDraft.location || ''
                const gccTitle = `${gccCategory} - ${gccLocation || 'Location to be confirmed'}`
                const gccDescription = [
                  complaintDraft.description,
                  complaintDraft.duration ? `Duration: ${complaintDraft.duration}` : ''
                ]
                  .filter(Boolean)
                  .join(' ')
                  .slice(0, 400)

                return (
                  <div className="mt-5 rounded-xl border border-sky-400/20 bg-sky-400/5 p-4 text-left">
                    <div className="flex items-center gap-2">
                      <Globe size={18} className="text-sky-300" />
                      <p className="text-sm font-semibold text-sky-300">
                        GCC OFFICIAL COMPLAINT PREPARATION
                      </p>
                    </div>

                    <p className="mt-2 text-xs leading-5 text-slate-400">
                      We prepared these details from your conversation.
                      Review and correct them before entering them in the
                      Greater Chennai Corporation portal.
                    </p>

                    <div className="mt-4 space-y-4">
                      <div>
                        <p className="text-xs font-semibold text-slate-400">
                          COMPLAINT CATEGORY
                        </p>
                        <p className="mt-1 text-sm text-white">{gccCategory}</p>
                        <button
                          type="button"
                          onClick={() => copyGccField('category', gccCategory)}
                          className="mt-2 text-xs font-semibold text-sky-300 hover:text-sky-200"
                        >
                          {gccCopiedField === 'category' ? 'Copied!' : 'Copy category'}
                        </button>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-400">
                          COMPLAINT TITLE
                        </p>
                        <p className="mt-1 text-sm text-white">{gccTitle}</p>
                        <button
                          type="button"
                          onClick={() => copyGccField('title', gccTitle)}
                          className="mt-2 text-xs font-semibold text-sky-300 hover:text-sky-200"
                        >
                          {gccCopiedField === 'title' ? 'Copied!' : 'Copy title'}
                        </button>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-400">
                          REPORTED LOCATION
                        </p>
                        <p className="mt-1 text-sm text-white">
                          {gccLocation || 'Not provided'}
                        </p>
                        <button
                          type="button"
                          onClick={() => copyGccField('location', gccLocation)}
                          className="mt-2 text-xs font-semibold text-sky-300 hover:text-sky-200"
                        >
                          {gccCopiedField === 'location' ? 'Copied!' : 'Copy location'}
                        </button>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-400">
                          COMPLAINT DESCRIPTION
                        </p>
                        <textarea
                          readOnly
                          value={gccDescription}
                          maxLength={400}
                          rows={4}
                          className="mt-2 w-full rounded-lg border border-white/10 bg-[#0D1020] p-3 text-sm text-slate-200"
                        />
                        <p className="mt-1 text-right text-xs text-slate-500">
                          {gccDescription.length}/400 characters
                        </p>
                        <button
                          type="button"
                          onClick={() => copyGccField('description', gccDescription)}
                          className="mt-2 text-xs font-semibold text-sky-300 hover:text-sky-200"
                        >
                          {gccCopiedField === 'description' ? 'Copied!' : 'Copy description'}
                        </button>
                      </div>
                    </div>

                    {gccCopyError && (
                      <p className="mt-3 text-xs text-red-400">{gccCopyError}</p>
                    )}

                    <div className="mt-5 rounded-lg border border-amber-400/20 bg-amber-400/5 p-3">
                      <p className="text-xs font-semibold text-amber-300">
                        DETAILS YOU MUST COMPLETE ON THE GCC PORTAL
                      </p>
                      <p className="mt-2 text-xs leading-5 text-slate-400">
                        Enter your personal and contact details, complete OTP
                        verification, and provide the full address and any other
                        fields requested by the official portal. Confirm the
                        complaint category and location before submitting.
                      </p>
                    </div>

                    <a
                      href="https://erp.chennaicorporation.gov.in/pgr/citizen/BeforeReg.do"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-500"
                    >
                      Open Official GCC Complaint Portal
                      <ArrowRight size={16} />
                    </a>

                    <p className="mt-3 text-center text-xs text-slate-500">
                      CivicVoice prepares the details; the official complaint
                      must be reviewed and submitted separately on the GCC portal.
                    </p>
                  </div>
                )
              })()}

              {evidenceUploading && (
                <p className="mt-3 text-xs text-violet-300">
                  Uploading your photo evidence...
                </p>
              )}

              {/* START ANOTHER COMPLAINT */}
              {conversationStep === 'completed' && (
                <button
                  onClick={resetConversation}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-violet-400/30 px-5 py-3 text-sm font-medium text-violet-300 transition hover:bg-violet-400/10"
                >
                  <RotateCcw size={16} />
                  Start another complaint
                </button>
              )}
            </div>
          </div>
        </section>

        {/* QUICK ACCESS */}
        <section id="services" className="mx-auto mt-20 max-w-5xl">
          <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-400">
                Quick access
              </p>

              <h3 className="mt-2 text-2xl font-bold">
                What would you like to report?
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Choose an issue to get started. You can also describe it yourself.
              </p>
            </div>

            <span className="text-xs text-slate-500">
              More services coming soon
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map(({
              title,
              icon: Icon,
              color,
              bg,
              message: categoryMessage
            }) => (
              <button
                key={title}
                onClick={() => startRequest(categoryMessage)}
                className="group rounded-2xl border border-white/10 bg-white/[0.035] p-5 text-left transition duration-300 hover:-translate-y-1 hover:border-violet-400/40 hover:bg-white/[0.07]"
              >
                <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl ${bg} ${color}`}>
                  <Icon size={23} />
                </div>

                <h4 className="font-semibold">{title}</h4>

                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span>Report an issue</span>

                  <ArrowRight
                    size={15}
                    className="transition group-hover:translate-x-1 group-hover:text-violet-300"
                  />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* MY ACTIONS */}
        <section id="passport" className="mx-auto mt-20 max-w-5xl">
          <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-400">
                Citizen Action Passport
              </p>

              <h3 className="mt-2 text-2xl font-bold">
                My Actions
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Review the CivicVoice requests saved through this prototype.
              </p>
            </div>

            <button
              onClick={loadActions}
              disabled={loadingActions || savingSavedAction}
              className="flex items-center justify-center gap-2 rounded-xl border border-violet-400/30 px-4 py-2 text-sm text-violet-300 hover:bg-violet-400/10 disabled:opacity-50"
            >
              <RotateCcw size={15} className={loadingActions ? 'animate-spin' : ''} />
              {loadingActions ? 'Refreshing...' : 'Refresh actions'}
            </button>
          </div>

          {/* LOCATION INTELLIGENCE */}
          <div className="mb-7 rounded-2xl border border-sky-400/20 bg-sky-400/[0.04] p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
                  Location Intelligence
                </p>
                <h4 className="mt-2 text-lg font-semibold text-white">
                  Civic issue hotspots
                </h4>
                <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">
                  Areas with repeated reports are highlighted so recurring civic problems are easier to spot.
                </p>
              </div>
              <button
                type="button"
                onClick={loadActions}
                disabled={loadingActions}
                className="self-start rounded-lg border border-sky-300/20 px-3 py-2 text-xs text-sky-200 transition hover:bg-sky-300/10 disabled:opacity-50"
              >
                Refresh insights
              </button>
            </div>

            {locationInsightsError ? (
              <p className="mt-4 text-xs text-amber-300">{locationInsightsError}</p>
            ) : locationInsights ? (
              <>
                <div className="mt-5 grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <p className="text-xl font-bold text-white">{locationInsights.total_active_complaints ?? 0}</p>
                    <p className="mt-1 text-[10px] leading-4 text-slate-400">Active reports</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <p className="text-xl font-bold text-white">{locationInsights.locations_with_reports ?? 0}</p>
                    <p className="mt-1 text-[10px] leading-4 text-slate-400">Areas reported</p>
                  </div>
                  <div className="rounded-xl border border-amber-300/20 bg-amber-300/[0.05] p-3">
                    <p className="text-xl font-bold text-amber-200">{locationInsights.hotspot_count ?? 0}</p>
                    <p className="mt-1 text-[10px] leading-4 text-slate-400">Repeat hotspots</p>
                  </div>
                </div>

                {locationInsights.hotspots?.length > 0 ? (
                  <div className="mt-5 space-y-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Areas with multiple complaints
                    </p>
                    {locationInsights.hotspots.map((hotspot, index) => (
                      <div key={`${hotspot.location}-${index}`} className="flex flex-col justify-between gap-2 rounded-xl border border-white/10 bg-[#0D1020]/70 p-3 sm:flex-row sm:items-center">
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 break-words text-sm font-medium text-slate-200">
                            <MapPin size={13} className="shrink-0 text-sky-300" />
                            {hotspot.location}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-500">
                            Main issue: {getCategoryName(hotspot.top_category)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {(hotspot.critical_count > 0 || hotspot.high_priority_count > 0) && (
                            <span className="text-[10px] text-amber-300">
                              {hotspot.critical_count + hotspot.high_priority_count} high-priority
                            </span>
                          )}
                          <span className="rounded-full bg-amber-300/10 px-2.5 py-1 text-[10px] font-semibold text-amber-200">
                            {hotspot.complaint_count} reports
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs text-slate-400">
                    No repeat hotspots yet. An area appears here after at least two complaints are recorded for the same location label.
                  </p>
                )}
                <p className="mt-4 text-[10px] leading-4 text-slate-500">
                  {locationInsights.note || 'Area grouping is based on citizen-entered location text, not verified GPS coordinates.'}
                </p>
              </>
            ) : (
              <p className="mt-4 text-xs text-slate-400">Loading location insights...</p>
            )}
          </div>

          {/* SHARED INPUT FOR ADDING EVIDENCE TO A SAVED COMPLAINT */}
          <input
            ref={savedEvidenceInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleSavedEvidenceChange}
            className="hidden"
          />

          {/* SEARCH AND FILTER */}
          <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_220px]">
            <input
              value={actionSearch}
              onChange={event => setActionSearch(event.target.value)}
              placeholder="Search by task ID, issue or location..."
              className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none focus:border-violet-400/50"
            />

            <select
              value={categoryFilter}
              onChange={event => setCategoryFilter(event.target.value)}
              className="rounded-xl border border-white/10 bg-[#15172A] px-4 py-3 text-sm text-white outline-none"
            >
              <option value="ALL">All categories</option>

              {categories.map(category => (
                <option key={category.value} value={category.value}>
                  {category.title}
                </option>
              ))}
            </select>
          </div>

          {/* SIMULATED DEPARTMENT PANEL NOTICE */}
          <div className="mb-5 rounded-xl border border-sky-400/20 bg-sky-400/5 p-4">
            <p className="text-sm font-semibold text-sky-200">Department workflow · Demo mode</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Use the controls on each complaint to simulate department processing. These updates are stored locally in CivicVoice and are not sent to a government office.
            </p>
          </div>

          {statusUpdateError && (
            <div className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300">
              {statusUpdateError}
            </div>
          )}

          {/* SUMMARY */}
          {!actionsError && !loadingActions && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                Showing {filteredActions.length} of {actions.length} saved requests
              </span>

              <span>
                {actions.length} total requests
              </span>
            </div>
          )}

          {/* ERROR */}
          {actionsError && (
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-200">
              <p>{actionsError}</p>

              <button
                onClick={loadActions}
                className="mt-3 rounded-lg border border-amber-300/30 px-3 py-2 text-xs hover:bg-amber-400/10"
              >
                Try again
              </button>
            </div>
          )}

          {/* LOADING */}
          {loadingActions && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-8 text-center">
              <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-violet-400/20 border-t-violet-400" />

              <p className="mt-3 text-sm text-slate-400">
                Loading your saved requests...
              </p>
            </div>
          )}

          {/* EMPTY STATE */}
          {!loadingActions &&
            !actionsError &&
            filteredActions.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-8 text-center">
                <Clock className="mx-auto text-slate-500" size={26} />

                <p className="mt-3 font-medium">
                  {actions.length === 0
                    ? 'No saved requests yet'
                    : 'No matching requests found'}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  {actions.length === 0
                    ? 'Your saved CivicVoice requests will appear here.'
                    : 'Try changing your search or category filter.'}
                </p>
              </div>
            )}

          {/* ACTION CARDS */}
          {!loadingActions && !actionsError && (
            <div className="space-y-3">
              {filteredActions.map((action, index) => {
                const actionId = action.id || action.task_id
                const isThisActionEditing = editingActionId === actionId
                const evidenceUrl = action.evidence_url
                  ? action.evidence_url.startsWith('http')
                    ? action.evidence_url
                    : `${API_BASE}${action.evidence_url}`
                  : null

                return (
                  <div
                    key={actionId || index}
                    className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 transition hover:border-violet-400/30"
                  >
                    {isThisActionEditing && savedEditDraft ? (
                      /* SAVED COMPLAINT EDIT FORM */
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs text-violet-300">
                              EDITING SAVED REQUEST
                            </p>

                            <h4 className="mt-1 font-semibold">
                              {actionId}
                            </h4>
                          </div>

                          <span className="rounded-full bg-amber-400/10 px-3 py-1 text-xs text-amber-300">
                            Unsaved changes
                          </span>
                        </div>

                        <label className="block text-xs text-slate-400">
                          CATEGORY

                          <select
                            value={savedEditDraft.category}
                            onChange={event =>
                              updateSavedEditField('category', event.target.value)
                            }
                            className="mt-2 w-full rounded-xl border border-white/10 bg-[#0D1020] p-3 text-sm text-white outline-none focus:border-violet-400/50"
                          >
                            {categories.map(category => (
                              <option
                                key={category.value}
                                value={category.value}
                              >
                                {category.title}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="block text-xs text-slate-400">
                          DESCRIPTION

                          <textarea
                            value={savedEditDraft.description}
                            onChange={event =>
                              updateSavedEditField('description', event.target.value)
                            }
                            rows={4}
                            className="mt-2 w-full rounded-xl border border-white/10 bg-[#0D1020] p-3 text-sm text-white outline-none focus:border-violet-400/50"
                            placeholder="Describe the civic issue..."
                          />
                        </label>

                        <label className="block text-xs text-slate-400">
                          LOCATION

                          <input
                            value={savedEditDraft.location}
                            onChange={event =>
                              updateSavedEditField('location', event.target.value)
                            }
                            className="mt-2 w-full rounded-xl border border-white/10 bg-[#0D1020] p-3 text-sm text-white outline-none focus:border-violet-400/50"
                            placeholder="Enter the affected area or street"
                          />
                        </label>

                        <label className="block text-xs text-slate-400">
                          DURATION

                          <input
                            value={savedEditDraft.duration}
                            onChange={event =>
                              updateSavedEditField('duration', event.target.value)
                            }
                            className="mt-2 w-full rounded-xl border border-white/10 bg-[#0D1020] p-3 text-sm text-white outline-none focus:border-violet-400/50"
                            placeholder="How long has this issue existed?"
                          />
                        </label>

                        {savedEditError && (
                          <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300">
                            {savedEditError}
                          </div>
                        )}

                        <div className="flex flex-col gap-3 sm:flex-row">
                          <button
                            type="button"
                            onClick={saveSavedActionEdit}
                            disabled={savingSavedAction}
                            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <ShieldCheck size={16} />
                            {savingSavedAction ? 'Saving changes...' : 'Save Changes'}
                          </button>

                          <button
                            type="button"
                            onClick={cancelSavedActionEdit}
                            disabled={savingSavedAction}
                            className="rounded-xl border border-white/15 px-4 py-3 text-sm text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* NORMAL SAVED COMPLAINT CARD */
                      <div className="flex flex-col justify-between gap-4 sm:flex-row">
                        <div className="min-w-0">
                          <p className="text-xs text-violet-300">
                            {actionId || 'CivicVoice request'}
                          </p>

                          <p className="mt-2 break-words text-sm leading-6 text-slate-300">
                            {action.description || 'No description provided.'}
                          </p>

                          <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                            <MapPin size={13} />
                            {action.location || 'Location not specified'}
                          </p>

                          {action.duration && (
                            <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                              <Clock size={13} />
                              {action.duration}
                            </p>
                          )}

                          <p className="mt-2 flex items-center gap-2 text-xs text-violet-300">
                            <ShieldCheck size={13} />
                            Assigned to: {action.assigned_department || 'Department pending'}
                          </p>
                          <div className="mt-4 max-w-md rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4">
                            <p className="text-xs font-semibold text-emerald-300">
                              OFFICIAL GOVERNMENT REFERENCE
                            </p>

                            <p className="mt-1 text-xs leading-5 text-slate-400">
                              Enter the reference number issued by the GCC government portal.
                            </p>

                            <input
                              type="text"
                              value={
                                governmentReferenceInputs[actionId] ??
                                action.government_reference_id ??
                                ''
                              }
                              onChange={event =>
                                setGovernmentReferenceInputs(previous => ({
                                  ...previous,
                                  [actionId]: event.target.value
                                }))
                              }
                              placeholder="Enter official complaint reference"
                              className="mt-3 w-full rounded-lg border border-white/10 bg-[#0D1020] px-3 py-3 text-sm text-white outline-none focus:border-emerald-400/50"
                            />

                            {governmentReferenceErrors[actionId] && (
                              <p className="mt-2 text-xs text-red-400">
                                {governmentReferenceErrors[actionId]}
                              </p>
                            )}

                            <button
                              type="button"
                              onClick={() => saveGovernmentReference(action)}
                              disabled={governmentReferenceSavingId === actionId}
                              className="mt-3 w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                            >
                              {governmentReferenceSavingId === actionId
                                ? 'Saving...'
                                : action.government_reference_id
                                  ? 'Update Reference Number'
                                  : 'Save Reference Number'}
                            </button>

                            {action.government_reference_id && (
                              <p className="mt-2 break-all text-xs text-emerald-300">
                                Saved reference: {action.government_reference_id}
                              </p>
                            )}
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className="text-xs text-slate-400">Suggested priority:</span>
                            <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-wide ${getPriorityStyle(action.priority || 'LOW')}`}>
                              {action.priority || 'LOW'}
                            </span>
                            {action.priority_score !== null && action.priority_score !== undefined && (
                              <span className="text-[10px] text-slate-500">
                                Score: {action.priority_score}/100
                              </span>
                            )}
                          </div>
                          {action.priority_reason && (
                            <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
                              {action.priority_reason}
                            </p>
                          )}

                          {action.duplicate_of && (
                            <div className="mt-3 max-w-2xl rounded-xl border border-amber-400/25 bg-amber-400/10 p-3">
                              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                                <AlertTriangle size={14} />
                                Possible duplicate complaint
                              </div>
                              <p className="mt-1 text-xs leading-5 text-amber-100/80">
                                Similar report: {action.duplicate_of}
                                {action.duplicate_score !== null && action.duplicate_score !== undefined
                                  ? ` · Similarity: ${action.duplicate_score}%`
                                  : ''}
                              </p>
                              <p className="mt-1 text-xs leading-5 text-slate-400">
                                {action.duplicate_reason || 'Please review the related complaint. Your report is still saved.'}
                              </p>
                            </div>
                          )}

                          {evidenceUrl && (
                            <div className="mt-4">
                              <p className="mb-2 text-xs font-medium text-slate-400">
                                PHOTO EVIDENCE
                              </p>

                              <a
                                href={evidenceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-block"
                              >
                                <img
                                  src={evidenceUrl}
                                  alt={`Photo evidence for ${actionId}`}
                                  loading="lazy"
                                  className="max-h-56 max-w-full rounded-xl border border-white/10 object-contain"
                                />
                              </a>

                              <p className="mt-1 text-xs text-slate-500">
                                Select the photo to open it in a new tab.
                              </p>
                            </div>
                          )}

                          {action.status !== 'WITHDRAWN' && action.status !== 'RESOLVED' && (
                            <div className="mt-3">
                              <button
                                type="button"
                                onClick={() => chooseSavedEvidence(actionId)}
                                disabled={savedEvidenceUploadingId === actionId}
                                className="flex items-center gap-2 rounded-lg border border-violet-400/30 px-3 py-2 text-xs font-medium text-violet-300 transition hover:bg-violet-400/10 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <ImagePlus size={14} />
                                {savedEvidenceUploadingId === actionId
                                  ? 'Uploading...'
                                  : evidenceUrl
                                    ? 'Replace photo'
                                    : 'Add photo'}
                              </button>

                              {savedEvidenceErrors[actionId] && (
                                <p className="mt-2 text-xs text-red-400">
                                  {savedEvidenceErrors[actionId]}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-start">
                          <span className={`inline-flex rounded-full px-3 py-1 text-xs ${
                            action.status === 'WITHDRAWN'
                              ? 'bg-red-400/10 text-red-300'
                              : action.status === 'RESOLVED'
                                ? 'bg-emerald-400/10 text-emerald-300'
                                : action.status === 'IN_PROGRESS'
                                  ? 'bg-amber-400/10 text-amber-300'
                                  : 'bg-violet-400/10 text-violet-300'
                          }`}>
                            {(action.status || 'DRAFT').replace('_', ' ')}
                          </span>

                          {action.created_at && (
                            <p className="text-xs text-slate-500">
                              {formatDate(action.created_at)}
                            </p>
                          )}

                          {action.status_history?.length > 0 && (
                            <div className="mt-2 w-full max-w-xs text-left">
                              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                CivicVoice status history
                              </p>
                              <div className="space-y-2 border-l border-white/10 pl-3">
                                {action.status_history.map((entry, historyIndex) => (
                                  <div key={`${entry.status}-${entry.changed_at}-${historyIndex}`}>
                                    <p className="text-xs font-medium text-slate-200">
                                      {entry.status.replace('_', ' ')}
                                    </p>
                                    <p className="text-[10px] text-slate-500">
                                      {formatDate(entry.changed_at)}
                                    </p>
                                    {entry.note && (
                                      <p className="text-[10px] leading-4 text-slate-500">
                                        {entry.note}
                                      </p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="mt-3 w-full max-w-xs rounded-xl border border-violet-400/20 bg-violet-400/5 p-3 text-left">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                              Your follow-up tracker
                            </p>
                            <p className="mt-1 text-[10px] leading-4 text-slate-500">
                              Record updates you personally received. These are not live government status updates.
                            </p>

                            <label className="mt-3 block text-[10px] text-slate-400">
                              STATUS YOU REPORTED
                              <select
                                value={followUpForms[actionId]?.citizen_status ?? action.citizen_status ?? 'NOT_UPDATED'}
                                onChange={event => updateFollowUpField(actionId, 'citizen_status', event.target.value)}
                                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0D1020] px-2 py-2 text-xs text-white"
                              >
                                <option value="NOT_UPDATED">Not updated</option>
                                <option value="SUBMITTED_TO_GOVERNMENT">Submitted to government</option>
                                <option value="AWAITING_RESPONSE">Awaiting response</option>
                                <option value="IN_PROGRESS">Work in progress</option>
                                <option value="RESOLVED">Resolved (as informed)</option>
                              </select>
                            </label>

                            <label className="mt-3 block text-[10px] text-slate-400">
                              NEXT FOLLOW-UP DATE
                              <input
                                type="date"
                                value={followUpForms[actionId]?.follow_up_date ?? action.next_follow_up_date ?? ''}
                                onChange={event => updateFollowUpField(actionId, 'follow_up_date', event.target.value)}
                                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0D1020] px-2 py-2 text-xs text-white"
                              />
                            </label>

                            <label className="mt-3 block text-[10px] text-slate-400">
                              FOLLOW-UP NOTES
                              <textarea
                                rows={3}
                                maxLength={1000}
                                value={followUpForms[actionId]?.note ?? ''}
                                onChange={event => updateFollowUpField(actionId, 'note', event.target.value)}
                                placeholder="Example: Called the department. They asked me to wait 2 days."
                                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0D1020] px-2 py-2 text-xs text-white outline-none"
                              />
                            </label>

                            {followUpErrors[actionId] && (
                              <p className="mt-2 text-[10px] text-red-400">{followUpErrors[actionId]}</p>
                            )}

                            <button
                              type="button"
                              onClick={() => saveFollowUpUpdate(action)}
                              disabled={followUpSavingId === actionId}
                              className="mt-3 w-full rounded-lg bg-violet-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
                            >
                              {followUpSavingId === actionId ? 'Saving...' : 'Save Follow-up Update'}
                            </button>
                          </div>

                          {action.follow_up_history?.length > 0 && (
                            <div className="mt-3 w-full max-w-xs text-left">
                              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                Follow-up history
                              </p>
                              <div className="space-y-3 border-l border-violet-400/20 pl-3">
                                {[...action.follow_up_history].reverse().map((entry, historyIndex) => (
                                  <div key={`${entry.created_at}-${historyIndex}`}>
                                    <p className="text-[10px] font-medium text-violet-200">
                                      {(entry.citizen_status || 'NOT_UPDATED').replace(/_/g, ' ')}
                                    </p>
                                    {entry.follow_up_date && (
                                      <p className="mt-1 text-[10px] text-slate-400">
                                        Next follow-up: {entry.follow_up_date}
                                      </p>
                                    )}
                                    {entry.note && (
                                      <p className="mt-1 whitespace-pre-wrap text-[10px] leading-4 text-slate-400">
                                        {entry.note}
                                      </p>
                                    )}
                                    <p className="mt-1 text-[10px] text-slate-600">
                                      Recorded {formatDate(entry.created_at)}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {action.status === 'DRAFT' && (
                              <button
                                type="button"
                                onClick={() => startSavedActionEdit(action)}
                                disabled={savingSavedAction || editingActionId !== null || withdrawingActionId !== null}
                                className="flex items-center gap-2 rounded-lg border border-violet-400/30 px-4 py-2 text-xs font-medium text-violet-300 transition hover:bg-violet-400/10 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Pencil size={14} />
                                Edit
                              </button>
                            )}

                            {getNextDepartmentStatus(action.status) && (
                              <button
                                type="button"
                                onClick={() => updateDepartmentStatus(action, getNextDepartmentStatus(action.status))}
                                disabled={savingSavedAction || editingActionId !== null || withdrawingActionId !== null || updatingStatusId !== null}
                                className="flex items-center gap-2 rounded-lg border border-sky-400/30 px-4 py-2 text-xs font-medium text-sky-300 transition hover:bg-sky-400/10 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                {updatingStatusId === actionId
                                  ? 'Updating...'
                                  : `Advance to ${getNextDepartmentStatus(action.status).replace('_', ' ')}`}
                              </button>
                            )}

                            {action.status !== 'WITHDRAWN' && action.status !== 'RESOLVED' && (
                              <button
                                type="button"
                                onClick={() => withdrawSavedAction(action)}
                                disabled={savingSavedAction || editingActionId !== null || withdrawingActionId !== null || updatingStatusId !== null}
                                className="flex items-center gap-2 rounded-lg border border-red-400/30 px-4 py-2 text-xs font-medium text-red-300 transition hover:bg-red-400/10 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                {withdrawingActionId === actionId ? 'Withdrawing...' : 'Withdraw'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* INFORMATION */}
        <section className="mx-auto mt-16 grid max-w-5xl gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.035] p-5">
            <div className="rounded-xl bg-emerald-400/10 p-3 text-emerald-400">
              <ShieldCheck size={22} />
            </div>

            <div>
              <h4 className="font-semibold">
                You stay in control
              </h4>

              <p className="mt-1 text-xs leading-6 text-slate-400">
                Nothing gets saved until you review and approve your complaint.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.035] p-5">
            <div className="rounded-xl bg-sky-400/10 p-3 text-sky-400">
              <Clock size={22} />
            </div>

            <div>
              <h4 className="font-semibold">
                Your actions, in one place
              </h4>

              <p className="mt-1 text-xs leading-6 text-slate-400">
                Review the requests saved in your CivicVoice prototype.
              </p>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-20 border-t border-white/10 pt-7 text-center">
          <p className="text-sm font-semibold">
            CivicVoice<span className="text-violet-400">.</span>
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Your voice. Your rights. Your services.
          </p>

          <p className="mt-4 text-[10px] text-slate-600">
            Prototype demonstration · Government submissions are not yet connected.
          </p>
        </footer>
      </main>
    </div>
  )
}

export default App
