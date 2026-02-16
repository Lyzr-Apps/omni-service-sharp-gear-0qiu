'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { useLyzrAgentEvents, LyzrAgentEvent } from '@/lib/lyzrAgentEvents'
import { getDocuments, uploadAndTrainDocument, deleteDocuments, crawlWebsite } from '@/lib/ragKnowledgeBase'
import { cn, generateUUID } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip'
import {
  HiChatBubbleLeftRight,
  HiPhone,
  HiChartBar,
  HiBookOpen,
  HiBell,
  HiMagnifyingGlass,
  HiPaperAirplane,
  HiArrowTrendingUp,
  HiClock,
  HiCheckCircle,
  HiExclamationCircle,
  HiXCircle,
  HiDocumentText,
  HiArrowUpTray,
  HiGlobeAlt,
  HiTrash,
  HiPhoneArrowUpRight,
  HiPhoneXMark,
  HiMicrophone,
  HiSpeakerXMark,
  HiSpeakerWave,
  HiChevronDown,
  HiChevronUp,
  HiEnvelope,
  HiSignal,
  HiUserCircle,
  HiArrowPath,
  HiInformationCircle,
  HiEllipsisVertical,
} from 'react-icons/hi2'
import { RiWhatsappLine, RiHeadphoneLine, RiChatSmile2Line } from 'react-icons/ri'
import { FiActivity, FiDownload } from 'react-icons/fi'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

// ============================================================================
// CONSTANTS
// ============================================================================

const CHAT_AGENT_ID = '69935e17865ba709e42ce378'
const VOICE_AGENT_ID = '69935e2896cbde6a643c0a13'
const RAG_ID = '69935dfd869797813b0971d0'

const GLASS_CARD = 'bg-white/75 backdrop-blur-[16px] border border-white/[0.18] rounded-xl shadow-md'
const GLASS_SIDEBAR = 'bg-white/60 backdrop-blur-[20px] border-r border-white/[0.18]'
const PAGE_BG = 'linear-gradient(135deg, hsl(160 40% 94%) 0%, hsl(180 35% 93%) 30%, hsl(160 35% 95%) 60%, hsl(140 40% 94%) 100%)'

// ============================================================================
// TYPES
// ============================================================================

type NavSection = 'chat' | 'voice' | 'analytics' | 'kb'
type ChannelFilter = 'all' | 'chat' | 'whatsapp' | 'email'
type ChannelType = 'chat' | 'whatsapp' | 'email'
type ConversationStatus = 'active' | 'resolved' | 'pending'

interface ChatMessage {
  id: string
  sender: 'customer' | 'agent'
  text: string
  timestamp: string
  queryCategory?: string
  confidenceLevel?: string
  followUpNeeded?: boolean
  suggestedActions?: string[]
}

interface Conversation {
  id: string
  customerName: string
  channel: ChannelType
  lastMessage: string
  timestamp: string
  status: ConversationStatus
  messages: ChatMessage[]
  sessionId: string
}

interface CallLogEntry {
  id: string
  dateTime: string
  customerPhone: string
  duration: string
  topicCategory: string
  resolutionStatus: 'resolved' | 'escalated' | 'pending'
  transcript: string
}

// ============================================================================
// MOCK DATA
// ============================================================================

const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: 'c1',
    customerName: 'Sarah Mitchell',
    channel: 'chat',
    lastMessage: 'I need help with my recent order #4521',
    timestamp: '2 min ago',
    status: 'active',
    sessionId: generateUUID(),
    messages: [
      { id: 'm1', sender: 'customer', text: 'Hi, I need help with my recent order #4521. It seems to be delayed.', timestamp: '10:32 AM' },
      { id: 'm2', sender: 'agent', text: 'I understand your concern about order #4521. Let me look into that for you right away. According to our system, your order is currently in transit and expected to arrive within 2 business days.', timestamp: '10:33 AM', queryCategory: 'order_status', confidenceLevel: 'high', suggestedActions: ['Track shipment', 'Request expedited delivery', 'Contact carrier'] },
      { id: 'm3', sender: 'customer', text: 'Can I get expedited shipping?', timestamp: '10:34 AM' },
    ],
  },
  {
    id: 'c2',
    customerName: 'James Rodriguez',
    channel: 'whatsapp',
    lastMessage: 'What are the specs for Model X200?',
    timestamp: '5 min ago',
    status: 'active',
    sessionId: generateUUID(),
    messages: [
      { id: 'm1', sender: 'customer', text: 'What are the specs for Model X200?', timestamp: '10:28 AM' },
      { id: 'm2', sender: 'agent', text: 'The Model X200 features a 6.7-inch AMOLED display, 128GB storage, 8GB RAM, and a 5000mAh battery with 65W fast charging. It also includes a triple camera system with 108MP main sensor.', timestamp: '10:29 AM', queryCategory: 'product_info', confidenceLevel: 'high', suggestedActions: ['View pricing', 'Compare models', 'Check availability'] },
    ],
  },
  {
    id: 'c3',
    customerName: 'Emily Chen',
    channel: 'email',
    lastMessage: 'My device keeps restarting randomly...',
    timestamp: '12 min ago',
    status: 'pending',
    sessionId: generateUUID(),
    messages: [
      { id: 'm1', sender: 'customer', text: 'My device keeps restarting randomly. I have tried factory reset but the issue persists. Can you help?', timestamp: '10:20 AM' },
    ],
  },
  {
    id: 'c4',
    customerName: 'Michael Thompson',
    channel: 'chat',
    lastMessage: 'Thank you for the quick resolution!',
    timestamp: '25 min ago',
    status: 'resolved',
    sessionId: generateUUID(),
    messages: [
      { id: 'm1', sender: 'customer', text: 'I was charged twice for my subscription', timestamp: '10:05 AM' },
      { id: 'm2', sender: 'agent', text: 'I apologize for the duplicate charge. I have processed a refund for the extra payment. You should see it reflected in your account within 3-5 business days.', timestamp: '10:06 AM', queryCategory: 'order_status', confidenceLevel: 'high', suggestedActions: ['View refund status', 'Contact billing'] },
      { id: 'm3', sender: 'customer', text: 'Thank you for the quick resolution!', timestamp: '10:07 AM' },
    ],
  },
  {
    id: 'c5',
    customerName: 'Priya Sharma',
    channel: 'whatsapp',
    lastMessage: 'How do I set up the smart home integration?',
    timestamp: '30 min ago',
    status: 'active',
    sessionId: generateUUID(),
    messages: [
      { id: 'm1', sender: 'customer', text: 'How do I set up the smart home integration?', timestamp: '10:02 AM' },
    ],
  },
  {
    id: 'c6',
    customerName: 'David Park',
    channel: 'email',
    lastMessage: 'Request for bulk pricing on enterprise plan',
    timestamp: '45 min ago',
    status: 'pending',
    sessionId: generateUUID(),
    messages: [
      { id: 'm1', sender: 'customer', text: 'We are interested in the enterprise plan for our team of 50. Could you provide bulk pricing details?', timestamp: '9:47 AM' },
    ],
  },
  {
    id: 'c7',
    customerName: 'Lisa Wang',
    channel: 'chat',
    lastMessage: 'Can you help me compare the Pro and Plus plans?',
    timestamp: '1 hr ago',
    status: 'resolved',
    sessionId: generateUUID(),
    messages: [
      { id: 'm1', sender: 'customer', text: 'Can you help me compare the Pro and Plus plans?', timestamp: '9:30 AM' },
      { id: 'm2', sender: 'agent', text: 'The Pro plan includes unlimited API calls, priority support, and advanced analytics at $49/mo. The Plus plan offers 10,000 API calls, standard support, and basic analytics at $29/mo.', timestamp: '9:31 AM', queryCategory: 'product_info', confidenceLevel: 'high', suggestedActions: ['Start free trial', 'View full comparison', 'Speak to sales'] },
    ],
  },
  {
    id: 'c8',
    customerName: 'Robert Kim',
    channel: 'whatsapp',
    lastMessage: 'My warranty claim was rejected...',
    timestamp: '1.5 hr ago',
    status: 'active',
    sessionId: generateUUID(),
    messages: [
      { id: 'm1', sender: 'customer', text: 'My warranty claim was rejected but the product is only 3 months old. Can you review this?', timestamp: '9:00 AM' },
    ],
  },
]

const MOCK_CALL_LOGS: CallLogEntry[] = [
  { id: 'v1', dateTime: '2026-02-16 09:15 AM', customerPhone: '+1 (555) 234-5678', duration: '4:32', topicCategory: 'Technical Support', resolutionStatus: 'resolved', transcript: 'Customer called regarding WiFi connectivity issues with their smart hub. Guided through network reset procedure. Issue resolved after restarting the router and re-pairing the device.' },
  { id: 'v2', dateTime: '2026-02-16 09:45 AM', customerPhone: '+1 (555) 876-5432', duration: '8:17', topicCategory: 'Order Status', resolutionStatus: 'resolved', transcript: 'Customer inquired about delayed shipment for order #7823. Confirmed the order was held at customs. Provided updated delivery estimate of 3-5 business days. Customer satisfied with the resolution.' },
  { id: 'v3', dateTime: '2026-02-16 10:02 AM', customerPhone: '+1 (555) 345-6789', duration: '12:45', topicCategory: 'Product Info', resolutionStatus: 'escalated', transcript: 'Customer requested detailed technical specifications for the industrial-grade Model Z500 for a large deployment. Required custom configuration options not available in standard documentation. Escalated to enterprise solutions team.' },
  { id: 'v4', dateTime: '2026-02-15 02:30 PM', customerPhone: '+1 (555) 456-7890', duration: '3:15', topicCategory: 'General', resolutionStatus: 'resolved', transcript: 'Customer asked about return policy for items purchased during holiday sale. Confirmed 30-day return window with full refund. Provided return label via email.' },
  { id: 'v5', dateTime: '2026-02-15 04:10 PM', customerPhone: '+1 (555) 567-8901', duration: '6:22', topicCategory: 'Technical Support', resolutionStatus: 'pending', transcript: 'Customer reported intermittent bluetooth disconnections. Performed basic troubleshooting steps. Issue requires firmware update which is scheduled for next week. Follow-up call scheduled.' },
  { id: 'v6', dateTime: '2026-02-15 05:45 PM', customerPhone: '+1 (555) 678-9012', duration: '2:48', topicCategory: 'Order Status', resolutionStatus: 'resolved', transcript: 'Customer verified delivery address change for order #9102. Updated shipping address and confirmed the package will be rerouted. No additional charges applied.' },
]

const CHART_COLORS = ['hsl(160, 85%, 35%)', 'hsl(180, 60%, 40%)', 'hsl(45, 95%, 50%)', 'hsl(200, 70%, 50%)', 'hsl(340, 65%, 50%)']

const CHANNEL_BAR_DATA = [
  { name: 'Chat', count: 142 },
  { name: 'WhatsApp', count: 98 },
  { name: 'Email', count: 67 },
  { name: 'Voice', count: 43 },
]

const DAILY_TREND_DATA = [
  { day: 'Mon', conversations: 48 },
  { day: 'Tue', conversations: 62 },
  { day: 'Wed', conversations: 55 },
  { day: 'Thu', conversations: 71 },
  { day: 'Fri', conversations: 83 },
  { day: 'Sat', conversations: 39 },
  { day: 'Sun', conversations: 28 },
]

const CATEGORY_PIE_DATA = [
  { name: 'Product Info', value: 35 },
  { name: 'Order Status', value: 28 },
  { name: 'Tech Support', value: 22 },
  { name: 'General', value: 15 },
]

// ============================================================================
// HELPERS
// ============================================================================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getChannelIcon(channel: ChannelType, size?: string) {
  const cls = size || 'w-4 h-4'
  switch (channel) {
    case 'chat': return <RiChatSmile2Line className={cls} />
    case 'whatsapp': return <RiWhatsappLine className={cls} />
    case 'email': return <HiEnvelope className={cls} />
  }
}

function getChannelColor(channel: ChannelType) {
  switch (channel) {
    case 'chat': return 'bg-emerald-100 text-emerald-700 border-emerald-200'
    case 'whatsapp': return 'bg-green-100 text-green-700 border-green-200'
    case 'email': return 'bg-blue-100 text-blue-700 border-blue-200'
  }
}

function getStatusColor(status: ConversationStatus | string) {
  switch (status) {
    case 'active': return 'bg-emerald-100 text-emerald-700'
    case 'resolved': return 'bg-gray-100 text-gray-600'
    case 'pending': return 'bg-amber-100 text-amber-700'
    case 'escalated': return 'bg-red-100 text-red-700'
    case 'in_progress': return 'bg-blue-100 text-blue-700'
    case 'completed': case 'success': return 'bg-emerald-100 text-emerald-700'
    case 'failed': return 'bg-red-100 text-red-700'
    default: return 'bg-gray-100 text-gray-600'
  }
}

function getCategoryBadge(category: string) {
  const labels: Record<string, string> = {
    product_info: 'Product Info',
    order_status: 'Order Status',
    technical_support: 'Tech Support',
    general: 'General',
  }
  return labels[category] || category
}

function getConfidenceColor(level: string) {
  switch (level) {
    case 'high': return 'bg-emerald-100 text-emerald-700'
    case 'medium': return 'bg-amber-100 text-amber-700'
    case 'low': return 'bg-red-100 text-red-700'
    default: return 'bg-gray-100 text-gray-600'
  }
}

// ============================================================================
// SIDEBAR COMPONENT
// ============================================================================

function AppSidebar({ activeNav, setActiveNav }: { activeNav: NavSection; setActiveNav: (n: NavSection) => void }) {
  const navItems: { key: NavSection; label: string; icon: React.ReactNode }[] = [
    { key: 'chat', label: 'Chat Console', icon: <HiChatBubbleLeftRight className="w-5 h-5" /> },
    { key: 'voice', label: 'Voice Calls', icon: <HiPhone className="w-5 h-5" /> },
    { key: 'analytics', label: 'Analytics', icon: <HiChartBar className="w-5 h-5" /> },
    { key: 'kb', label: 'Knowledge Base', icon: <HiBookOpen className="w-5 h-5" /> },
  ]

  return (
    <div className={cn('w-64 h-screen flex flex-col', GLASS_SIDEBAR)}>
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'hsl(160, 85%, 35%)' }}>
          <RiHeadphoneLine className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-gray-900 tracking-tight">OmniServe</h1>
          <p className="text-xs text-gray-500">Customer Service</p>
        </div>
      </div>
      <Separator className="mx-4 w-auto" />
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.key}
            onClick={() => setActiveNav(item.key)}
            className={cn(
              'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
              activeNav === item.key
                ? 'text-white shadow-lg'
                : 'text-gray-600 hover:bg-white/50 hover:text-gray-900'
            )}
            style={activeNav === item.key ? { background: 'hsl(160, 85%, 35%)' } : undefined}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>
      <div className="p-4">
        <div className={cn('p-4 rounded-xl', GLASS_CARD)}>
          <div className="flex items-center gap-2 mb-2">
            <HiSignal className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-medium text-gray-700">System Status</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs text-gray-500">All agents online</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// HEADER COMPONENT
// ============================================================================

function AppHeader({ activeNav, sampleData }: { activeNav: NavSection; sampleData: boolean }) {
  const titles: Record<NavSection, string> = {
    chat: 'Chat Console',
    voice: 'Voice Call Log',
    analytics: 'Analytics Overview',
    kb: 'Knowledge Base',
  }

  return (
    <div className={cn('h-16 flex items-center justify-between px-6 border-b border-white/[0.18]', 'bg-white/50 backdrop-blur-[12px]')}>
      <h2 className="text-lg font-semibold text-gray-900">{titles[activeNav]}</h2>
      <div className="flex items-center gap-4">
        {sampleData && (
          <div className="flex items-center gap-2">
            <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100">
              <RiChatSmile2Line className="w-3 h-3 mr-1" /> Chat 142
            </Badge>
            <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100">
              <RiWhatsappLine className="w-3 h-3 mr-1" /> WhatsApp 98
            </Badge>
            <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100">
              <HiEnvelope className="w-3 h-3 mr-1" /> Email 67
            </Badge>
          </div>
        )}
        <button className="relative p-2 rounded-xl hover:bg-white/50 transition-colors">
          <HiBell className="w-5 h-5 text-gray-600" />
          {sampleData && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
          )}
        </button>
      </div>
    </div>
  )
}

// ============================================================================
// CHAT CONSOLE SCREEN
// ============================================================================

interface AgentLiveStatus {
  isConnected: boolean
  isProcessing: boolean
  lastThinkingMessage: string | null
  eventCount: number
  activeAgentName: string | null
}

function ChatConsoleScreen({ sampleData, onLiveStatusChange }: { sampleData: boolean; onLiveStatusChange?: (status: AgentLiveStatus) => void }) {
  const [conversations, setConversations] = useState<Conversation[]>(sampleData ? MOCK_CONVERSATIONS : [])
  const [selectedConvId, setSelectedConvId] = useState<string | null>(sampleData ? MOCK_CONVERSATIONS[0].id : null)
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [inputMessage, setInputMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [showActivityLog, setShowActivityLog] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const selectedConvForHook = conversations.find((c) => c.id === selectedConvId) || null
  const agentEvents = useLyzrAgentEvents(selectedConvForHook?.sessionId || null)

  // Report live status to parent for AgentStatusPanel
  useEffect(() => {
    onLiveStatusChange?.({
      isConnected: agentEvents.isConnected,
      isProcessing: agentEvents.isProcessing,
      lastThinkingMessage: agentEvents.lastThinkingMessage,
      eventCount: agentEvents.events.length,
      activeAgentName: agentEvents.activeAgentName,
    })
  }, [agentEvents.isConnected, agentEvents.isProcessing, agentEvents.lastThinkingMessage, agentEvents.events.length, agentEvents.activeAgentName, onLiveStatusChange])

  useEffect(() => {
    if (sampleData) {
      setConversations(MOCK_CONVERSATIONS)
      if (!selectedConvId) setSelectedConvId(MOCK_CONVERSATIONS[0].id)
    } else {
      setConversations([])
      setSelectedConvId(null)
    }
  }, [sampleData])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversations, selectedConvId])

  const filteredConversations = conversations.filter((c) => {
    const matchesChannel = channelFilter === 'all' || c.channel === channelFilter
    const matchesSearch = !searchQuery || c.customerName.toLowerCase().includes(searchQuery.toLowerCase()) || c.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesChannel && matchesSearch
  })

  const selectedConv = conversations.find((c) => c.id === selectedConvId) || null

  const handleSendMessage = useCallback(async (text?: string) => {
    const msg = text || inputMessage.trim()
    if (!msg || sending) return

    let convToUse = selectedConv
    if (!convToUse) {
      const newConv: Conversation = {
        id: generateUUID(),
        customerName: 'You',
        channel: 'chat',
        lastMessage: msg,
        timestamp: 'Just now',
        status: 'active',
        sessionId: generateUUID(),
        messages: [],
      }
      setConversations((prev) => [newConv, ...prev])
      setSelectedConvId(newConv.id)
      convToUse = newConv
    }

    const customerMsg: ChatMessage = {
      id: generateUUID(),
      sender: 'customer',
      text: msg,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === (convToUse?.id ?? '')
          ? { ...c, messages: [...c.messages, customerMsg], lastMessage: msg, timestamp: 'Just now' }
          : c
      )
    )
    setInputMessage('')
    setSending(true)
    agentEvents.setProcessing(true)

    try {
      const result = await callAIAgent(msg, CHAT_AGENT_ID, { session_id: convToUse.sessionId })
      if (result.success) {
        const agentResult = result?.response?.result
        const responseText = agentResult?.response_text || result?.response?.message || 'I apologize, I could not process your request. Please try again.'
        const queryCategory = agentResult?.query_category || 'general'
        const confidenceLevel = agentResult?.confidence_level || 'medium'
        const followUpNeeded = agentResult?.follow_up_needed || false
        const suggestedActions = Array.isArray(agentResult?.suggested_actions) ? agentResult.suggested_actions : []

        const agentMsg: ChatMessage = {
          id: generateUUID(),
          sender: 'agent',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          queryCategory,
          confidenceLevel,
          followUpNeeded,
          suggestedActions,
        }

        setConversations((prev) =>
          prev.map((c) =>
            c.id === (convToUse?.id ?? '')
              ? { ...c, messages: [...c.messages, agentMsg], lastMessage: responseText.slice(0, 60) + '...' }
              : c
          )
        )
      } else {
        const errorMsg: ChatMessage = {
          id: generateUUID(),
          sender: 'agent',
          text: 'Sorry, I encountered an error. Please try again.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setConversations((prev) =>
          prev.map((c) =>
            c.id === (convToUse?.id ?? '') ? { ...c, messages: [...c.messages, errorMsg] } : c
          )
        )
      }
    } catch {
      const errorMsg: ChatMessage = {
        id: generateUUID(),
        sender: 'agent',
        text: 'Connection error. Please check your network and try again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      setConversations((prev) =>
        prev.map((c) =>
          c.id === (convToUse?.id ?? '') ? { ...c, messages: [...c.messages, errorMsg] } : c
        )
      )
    } finally {
      setSending(false)
      agentEvents.setProcessing(false)
    }
  }, [inputMessage, sending, selectedConv, agentEvents])

  return (
    <div className="flex h-full">
      {/* Left Panel - Conversation List */}
      <div className={cn('w-[35%] border-r border-white/[0.18] flex flex-col', 'bg-white/30')}>
        {/* Channel Filters */}
        <div className="p-4 space-y-3">
          <Tabs defaultValue="all" value={channelFilter} onValueChange={(v) => setChannelFilter(v as ChannelFilter)}>
            <TabsList className="w-full bg-white/50">
              <TabsTrigger value="all" className="flex-1 text-xs">All</TabsTrigger>
              <TabsTrigger value="chat" className="flex-1 text-xs gap-1">
                <RiChatSmile2Line className="w-3 h-3" /> Chat
              </TabsTrigger>
              <TabsTrigger value="whatsapp" className="flex-1 text-xs gap-1">
                <RiWhatsappLine className="w-3 h-3" /> WA
              </TabsTrigger>
              <TabsTrigger value="email" className="flex-1 text-xs gap-1">
                <HiEnvelope className="w-3 h-3" /> Email
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative">
            <HiMagnifyingGlass className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-white/60 border-white/30 h-9 text-sm"
            />
          </div>
        </div>

        {/* Conversation List */}
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {filteredConversations.length === 0 ? (
              <div className="text-center py-12 px-4">
                <HiChatBubbleLeftRight className="w-10 h-10 mx-auto text-gray-300 mb-3" />
                <p className="text-sm text-gray-500">No conversations yet</p>
                <p className="text-xs text-gray-400 mt-1">Start a new conversation using the chat input</p>
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setSelectedConvId(conv.id)}
                  className={cn(
                    'w-full text-left p-3 rounded-xl transition-all duration-200',
                    selectedConvId === conv.id
                      ? 'bg-white/80 shadow-md border border-emerald-200/50'
                      : 'hover:bg-white/40'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={cn('w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border', getChannelColor(conv.channel))}>
                        {getChannelIcon(conv.channel, 'w-4 h-4')}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{conv.customerName}</p>
                        <p className="text-xs text-gray-500 truncate mt-0.5">{conv.lastMessage}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <span className="text-[10px] text-gray-400">{conv.timestamp}</span>
                      <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full font-medium', getStatusColor(conv.status))}>
                        {conv.status}
                      </span>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Right Panel - Active Conversation */}
      <div className="flex-1 flex flex-col bg-white/20">
        {selectedConv ? (
          <>
            {/* Conversation Header */}
            <div className="p-4 border-b border-white/[0.18] bg-white/40 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn('w-10 h-10 rounded-full flex items-center justify-center border', getChannelColor(selectedConv.channel))}>
                  {getChannelIcon(selectedConv.channel, 'w-5 h-5')}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">{selectedConv.customerName}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full font-medium capitalize', getChannelColor(selectedConv.channel))}>{selectedConv.channel}</span>
                    <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full font-medium', getStatusColor(selectedConv.status))}>{selectedConv.status}</span>
                  </div>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="rounded-xl">
                <HiEllipsisVertical className="w-5 h-5" />
              </Button>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4 max-w-3xl mx-auto">
                {Array.isArray(selectedConv?.messages) && selectedConv.messages.map((msg) => (
                  <div key={msg.id} className={cn('flex', msg.sender === 'agent' ? 'justify-end' : 'justify-start')}>
                    <div className={cn('max-w-[75%] rounded-2xl px-4 py-3', msg.sender === 'agent' ? 'rounded-br-md text-white' : 'bg-white/80 border border-white/30 rounded-bl-md text-gray-900')} style={msg.sender === 'agent' ? { background: 'hsl(160, 85%, 35%)' } : undefined}>
                      <div className="text-sm">{renderMarkdown(msg.text)}</div>
                      <div className={cn('flex items-center gap-2 mt-2', msg.sender === 'agent' ? 'justify-end' : 'justify-start')}>
                        <span className={cn('text-[10px]', msg.sender === 'agent' ? 'text-white/70' : 'text-gray-400')}>{msg.timestamp}</span>
                        {msg.queryCategory && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/20 text-white/90">{getCategoryBadge(msg.queryCategory)}</span>
                        )}
                        {msg.confidenceLevel && (
                          <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full', msg.sender === 'agent' ? 'bg-white/20 text-white/90' : getConfidenceColor(msg.confidenceLevel))}>{msg.confidenceLevel}</span>
                        )}
                      </div>
                      {Array.isArray(msg.suggestedActions) && msg.suggestedActions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-white/20">
                          {msg.suggestedActions.map((action, idx) => (
                            <button
                              key={idx}
                              onClick={() => {
                                setInputMessage(action)
                                handleSendMessage(action)
                              }}
                              className="text-[11px] px-2.5 py-1 rounded-full bg-white/20 text-white hover:bg-white/30 transition-colors"
                            >
                              {action}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md px-4 py-3 space-y-2" style={{ background: 'hsl(160, 85%, 30%)' }}>
                      {/* Connection & Agent Info */}
                      <div className="flex items-center gap-2">
                        {agentEvents.isConnected ? (
                          <div className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                        ) : (
                          <HiArrowPath className="w-3 h-3 text-white/60 animate-spin" />
                        )}
                        <span className="text-[11px] text-white/80 font-medium">
                          {agentEvents.activeAgentName || 'Agent'} {agentEvents.isConnected ? 'processing' : 'connecting'}...
                        </span>
                      </div>
                      {/* Live Thinking Message */}
                      {agentEvents.lastThinkingMessage ? (
                        <div className="text-[11px] text-white/70 leading-relaxed border-t border-white/10 pt-2">
                          <div className="flex items-start gap-1.5">
                            <FiActivity className="w-3 h-3 text-white/50 mt-0.5 flex-shrink-0" />
                            <span className="line-clamp-3">{agentEvents.lastThinkingMessage}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 pt-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-white/50 animate-bounce" />
                          <div className="w-1.5 h-1.5 rounded-full bg-white/50 animate-bounce" style={{ animationDelay: '0.1s' }} />
                          <div className="w-1.5 h-1.5 rounded-full bg-white/50 animate-bounce" style={{ animationDelay: '0.2s' }} />
                        </div>
                      )}
                      {/* Event Count */}
                      {agentEvents.events.length > 0 && (
                        <div className="flex items-center gap-2 text-[10px] text-white/50">
                          <span>{agentEvents.events.length} event{agentEvents.events.length !== 1 ? 's' : ''} received</span>
                          <button
                            onClick={(e) => { e.stopPropagation(); setShowActivityLog(!showActivityLog) }}
                            className="underline hover:text-white/70 transition-colors"
                          >
                            {showActivityLog ? 'hide log' : 'view log'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Agent Activity Log Panel */}
            {showActivityLog && agentEvents.events.length > 0 && (
              <div className="border-t border-white/[0.18] bg-gray-50/80 backdrop-blur-[8px]">
                <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200/50">
                  <div className="flex items-center gap-2">
                    <FiActivity className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-xs font-semibold text-gray-700">Agent Activity Log</span>
                    <Badge className="bg-emerald-100 text-emerald-700 text-[9px] px-1.5 py-0 hover:bg-emerald-100">
                      {agentEvents.events.length}
                    </Badge>
                  </div>
                  <button
                    onClick={() => setShowActivityLog(false)}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <HiChevronDown className="w-4 h-4" />
                  </button>
                </div>
                <ScrollArea className="h-36">
                  <div className="p-3 space-y-1.5">
                    {agentEvents.events.map((evt, idx) => {
                      const isThinking = evt.event_type === 'thinking_log' || !!evt.thinking
                      const isTool = evt.event_type === 'tool_calling' || evt.feature === 'tool_calling'
                      const isError = evt.level === 'ERROR' || evt.level === 'error'
                      const isCompleted = evt.status === 'completed' || evt.status === 'success'

                      return (
                        <div
                          key={evt.log_id || idx}
                          className={cn(
                            'flex items-start gap-2 px-3 py-2 rounded-lg text-[11px] leading-relaxed',
                            isError ? 'bg-red-50 text-red-700' :
                            isThinking ? 'bg-purple-50 text-purple-700' :
                            isTool ? 'bg-blue-50 text-blue-700' :
                            isCompleted ? 'bg-emerald-50 text-emerald-700' :
                            'bg-white/60 text-gray-600'
                          )}
                        >
                          <div className="flex-shrink-0 mt-0.5">
                            {isError ? <HiExclamationCircle className="w-3 h-3" /> :
                             isThinking ? <HiInformationCircle className="w-3 h-3" /> :
                             isTool ? <HiArrowPath className="w-3 h-3" /> :
                             isCompleted ? <HiCheckCircle className="w-3 h-3" /> :
                             <HiClock className="w-3 h-3" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="font-medium truncate">
                                {evt.agent_name || evt.feature || evt.event_type}
                              </span>
                              {evt.tool_name && (
                                <Badge variant="outline" className="text-[8px] px-1 py-0">{evt.tool_name}</Badge>
                              )}
                              <span className={cn('text-[8px] px-1 py-0 rounded-full', getStatusColor(evt.status))}>
                                {evt.status}
                              </span>
                            </div>
                            <p className="truncate">{evt.thinking || evt.message}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </ScrollArea>
              </div>
            )}

            {/* Input Area */}
            <div className="p-4 border-t border-white/[0.18] bg-white/40">
              <div className="flex gap-2 max-w-3xl mx-auto">
                <Input
                  placeholder="Type your message..."
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleSendMessage()
                    }
                  }}
                  disabled={sending}
                  className="flex-1 bg-white/70 border-white/30 rounded-xl"
                />
                <Button
                  onClick={() => handleSendMessage()}
                  disabled={!inputMessage.trim() || sending}
                  className="rounded-xl px-4"
                  style={{ background: 'hsl(160, 85%, 35%)' }}
                >
                  <HiPaperAirplane className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <HiChatBubbleLeftRight className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-700">Select a conversation</h3>
              <p className="text-sm text-gray-400 mt-1">Choose from the list or start a new chat</p>
              <Button
                onClick={() => {
                  const newConv: Conversation = {
                    id: generateUUID(),
                    customerName: 'New Customer',
                    channel: 'chat',
                    lastMessage: 'New conversation',
                    timestamp: 'Just now',
                    status: 'active',
                    sessionId: generateUUID(),
                    messages: [],
                  }
                  setConversations((prev) => [newConv, ...prev])
                  setSelectedConvId(newConv.id)
                }}
                className="mt-4 rounded-xl"
                style={{ background: 'hsl(160, 85%, 35%)' }}
              >
                Start New Chat
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// VOICE CALL LOG SCREEN
// ============================================================================

function VoiceCallScreen({ sampleData }: { sampleData: boolean }) {
  const [callState, setCallState] = useState<'idle' | 'connecting' | 'connected' | 'speaking' | 'error'>('idle')
  const [callDuration, setCallDuration] = useState(0)
  const [transcript, setTranscript] = useState<{ role: string; text: string }[]>([])
  const [isMuted, setIsMuted] = useState(false)
  const [expandedLog, setExpandedLog] = useState<string | null>(null)

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const silentGainRef = useRef<GainNode | null>(null)
  const nextPlayTimeRef = useRef(0)
  const isMutedRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    return () => {
      endCall()
    }
  }, [])

  const startCall = useCallback(async () => {
    setCallState('connecting')
    setTranscript([])
    setCallDuration(0)
    nextPlayTimeRef.current = 0

    try {
      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID }),
      })

      if (!res.ok) {
        throw new Error('Failed to start voice session')
      }

      const data = await res.json()
      const wsUrl = data?.wsUrl
      const sampleRate = data?.audioConfig?.sampleRate || 24000

      if (!wsUrl) throw new Error('No WebSocket URL returned')

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = async () => {
        setCallState('connected')
        timerRef.current = setInterval(() => {
          setCallDuration((prev) => prev + 1)
        }, 1000)

        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
          streamRef.current = stream

          const audioCtx = new AudioContext({ sampleRate })
          audioContextRef.current = audioCtx

          const source = audioCtx.createMediaStreamSource(stream)
          sourceNodeRef.current = source

          const processor = audioCtx.createScriptProcessor(4096, 1, 1)
          processorRef.current = processor

          const silentGain = audioCtx.createGain()
          silentGain.gain.value = 0
          silentGain.connect(audioCtx.destination)
          silentGainRef.current = silentGain

          source.connect(processor)
          processor.connect(silentGain)

          processor.onaudioprocess = (e) => {
            if (isMutedRef.current) return
            if (ws.readyState !== WebSocket.OPEN) return

            const inputData = e.inputBuffer.getChannelData(0)
            const pcm16 = new Int16Array(inputData.length)
            for (let i = 0; i < inputData.length; i++) {
              const s = Math.max(-1, Math.min(1, inputData[i]))
              pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff
            }

            const uint8 = new Uint8Array(pcm16.buffer)
            let binary = ''
            for (let i = 0; i < uint8.length; i++) {
              binary += String.fromCharCode(uint8[i])
            }
            const base64 = btoa(binary)

            ws.send(JSON.stringify({ type: 'audio', audio: base64, sampleRate }))
          }
        } catch (micError) {
          setCallState('error')
          setTranscript((prev) => [...prev, { role: 'system', text: 'Microphone access denied. Please allow microphone access and try again.' }])
        }
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)

          if (msg.type === 'audio' && msg.audio) {
            setCallState('speaking')
            const binaryStr = atob(msg.audio)
            const bytes = new Uint8Array(binaryStr.length)
            for (let i = 0; i < binaryStr.length; i++) {
              bytes[i] = binaryStr.charCodeAt(i)
            }

            const pcm16 = new Int16Array(bytes.buffer)
            const float32 = new Float32Array(pcm16.length)
            for (let i = 0; i < pcm16.length; i++) {
              float32[i] = pcm16[i] / 32768
            }

            const audioCtx = audioContextRef.current
            if (audioCtx) {
              const audioBuffer = audioCtx.createBuffer(1, float32.length, audioCtx.sampleRate)
              audioBuffer.getChannelData(0).set(float32)

              const sourceNode = audioCtx.createBufferSource()
              sourceNode.buffer = audioBuffer

              sourceNode.connect(audioCtx.destination)

              const now = audioCtx.currentTime
              const startTime = Math.max(now, nextPlayTimeRef.current)
              sourceNode.start(startTime)
              nextPlayTimeRef.current = startTime + audioBuffer.duration

              sourceNode.onended = () => {
                setCallState((prev) => (prev === 'speaking' ? 'connected' : prev))
              }
            }
          } else if (msg.type === 'transcript') {
            const text = msg.text || msg.transcript || ''
            const role = msg.role || 'agent'
            if (text) {
              setTranscript((prev) => [...prev, { role, text }])
            }
          } else if (msg.type === 'thinking') {
            // Agent is processing
          } else if (msg.type === 'clear') {
            // Clear audio queue
            nextPlayTimeRef.current = 0
          } else if (msg.type === 'error') {
            setTranscript((prev) => [...prev, { role: 'system', text: msg.message || 'An error occurred' }])
          }
        } catch {
          // Ignore parse errors
        }
      }

      ws.onclose = () => {
        setCallState('idle')
        if (timerRef.current) {
          clearInterval(timerRef.current)
          timerRef.current = null
        }
      }

      ws.onerror = () => {
        setCallState('error')
        setTranscript((prev) => [...prev, { role: 'system', text: 'WebSocket connection error' }])
      }
    } catch (err) {
      setCallState('error')
      setTranscript((prev) => [...prev, { role: 'system', text: err instanceof Error ? err.message : 'Failed to start call' }])
    }
  }, [])

  const endCall = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (sourceNodeRef.current) {
      sourceNodeRef.current.disconnect()
      sourceNodeRef.current = null
    }
    if (silentGainRef.current) {
      silentGainRef.current.disconnect()
      silentGainRef.current = null
    }
    if (audioContextRef.current) {
      audioContextRef.current.close()
      audioContextRef.current = null
    }
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    nextPlayTimeRef.current = 0
    setCallState('idle')
  }, [])

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const callLogs = sampleData ? MOCK_CALL_LOGS : []

  return (
    <div className="p-6 space-y-6">
      {/* Call Control Card */}
      <Card className={cn(GLASS_CARD)}>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={cn('w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300', callState === 'idle' || callState === 'error' ? 'bg-gray-100' : '')} style={callState !== 'idle' && callState !== 'error' ? { background: 'hsl(160, 85%, 90%)' } : undefined}>
                {callState === 'idle' || callState === 'error' ? (
                  <HiPhone className="w-8 h-8 text-gray-400" />
                ) : callState === 'connecting' ? (
                  <HiArrowPath className="w-8 h-8 text-emerald-600 animate-spin" />
                ) : callState === 'speaking' ? (
                  <HiSpeakerWave className="w-8 h-8 text-emerald-600 animate-pulse" />
                ) : (
                  <HiMicrophone className="w-8 h-8 text-emerald-600" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {callState === 'idle' ? 'Voice Support' : callState === 'connecting' ? 'Connecting...' : callState === 'speaking' ? 'Agent Speaking...' : callState === 'error' ? 'Connection Error' : 'Connected - Listening'}
                </h3>
                {callState !== 'idle' && callState !== 'error' && (
                  <p className="text-sm text-gray-500 flex items-center gap-2">
                    <HiClock className="w-4 h-4" />
                    {formatDuration(callDuration)}
                  </p>
                )}
                {callState === 'error' && (
                  <p className="text-sm text-red-500">Please try again</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              {callState !== 'idle' && callState !== 'error' && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setIsMuted(!isMuted)}
                        className={cn('rounded-xl', isMuted ? 'bg-red-50 border-red-200 text-red-600' : '')}
                      >
                        {isMuted ? <HiSpeakerXMark className="w-5 h-5" /> : <HiMicrophone className="w-5 h-5" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{isMuted ? 'Unmute' : 'Mute'}</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
              {callState === 'idle' || callState === 'error' ? (
                <Button
                  onClick={startCall}
                  className="rounded-xl gap-2 px-6"
                  style={{ background: 'hsl(160, 85%, 35%)' }}
                >
                  <HiPhoneArrowUpRight className="w-5 h-5" />
                  Start Call
                </Button>
              ) : (
                <Button
                  onClick={endCall}
                  variant="destructive"
                  className="rounded-xl gap-2 px-6"
                >
                  <HiPhoneXMark className="w-5 h-5" />
                  End Call
                </Button>
              )}
            </div>
          </div>

          {/* Live Transcript */}
          {transcript.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Live Transcript</h4>
              <ScrollArea className="h-40">
                <div className="space-y-2">
                  {transcript.map((entry, idx) => (
                    <div key={idx} className={cn('text-sm px-3 py-2 rounded-lg', entry.role === 'agent' ? 'bg-emerald-50 text-emerald-800' : entry.role === 'system' ? 'bg-yellow-50 text-yellow-800' : 'bg-gray-50 text-gray-800')}>
                      <span className="font-medium capitalize">{entry.role}: </span>
                      {entry.text}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Call Log Table */}
      <Card className={cn(GLASS_CARD)}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold">Call History</CardTitle>
            {callLogs.length > 0 && (
              <Button variant="outline" size="sm" className="rounded-xl gap-2 text-xs">
                <FiDownload className="w-3 h-3" /> Export
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {callLogs.length === 0 ? (
            <div className="text-center py-12">
              <HiPhone className="w-10 h-10 mx-auto text-gray-300 mb-3" />
              <p className="text-sm text-gray-500">No call history yet</p>
              <p className="text-xs text-gray-400 mt-1">Start a voice call to see records here</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Date / Time</TableHead>
                  <TableHead className="text-xs">Customer Phone</TableHead>
                  <TableHead className="text-xs">Duration</TableHead>
                  <TableHead className="text-xs">Topic</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {callLogs.map((log) => (
                  <React.Fragment key={log.id}>
                    <TableRow className="cursor-pointer" onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}>
                      <TableCell className="text-xs text-gray-700">{log.dateTime}</TableCell>
                      <TableCell className="text-xs text-gray-700 font-mono">{log.customerPhone}</TableCell>
                      <TableCell className="text-xs text-gray-700">{log.duration}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[10px]">{log.topicCategory}</Badge>
                      </TableCell>
                      <TableCell>
                        <span className={cn('text-[10px] px-2 py-0.5 rounded-full font-medium', getStatusColor(log.resolutionStatus))}>
                          {log.resolutionStatus}
                        </span>
                      </TableCell>
                      <TableCell>
                        {expandedLog === log.id ? <HiChevronUp className="w-4 h-4 text-gray-400" /> : <HiChevronDown className="w-4 h-4 text-gray-400" />}
                      </TableCell>
                    </TableRow>
                    {expandedLog === log.id && (
                      <TableRow>
                        <TableCell colSpan={6} className="bg-gray-50/50">
                          <div className="p-3">
                            <h5 className="text-xs font-medium text-gray-700 mb-1">Transcript</h5>
                            <p className="text-xs text-gray-600 leading-relaxed">{log.transcript}</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================================
// ANALYTICS SCREEN
// ============================================================================

function AnalyticsScreen({ sampleData }: { sampleData: boolean }) {
  if (!sampleData) {
    return (
      <div className="p-6 flex items-center justify-center h-full">
        <div className="text-center">
          <HiChartBar className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-700">No analytics data</h3>
          <p className="text-sm text-gray-400 mt-1">Enable Sample Data to see analytics</p>
        </div>
      </div>
    )
  }

  const statCards = [
    { label: 'Total Conversations', value: '350', change: '+12%', icon: <HiChatBubbleLeftRight className="w-5 h-5" /> },
    { label: 'Avg Response Time', value: '1.2s', change: '-8%', icon: <HiClock className="w-5 h-5" /> },
    { label: 'Resolution Rate', value: '94.2%', change: '+3%', icon: <HiCheckCircle className="w-5 h-5" /> },
    { label: 'Active Channels', value: '4/4', change: 'All Active', icon: <FiActivity className="w-5 h-5" /> },
  ]

  return (
    <div className="p-6 space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, idx) => (
          <Card key={idx} className={cn(GLASS_CARD)}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-medium">{stat.label}</p>
                  <p className="text-2xl font-semibold text-gray-900 mt-1">{stat.value}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <HiArrowTrendingUp className="w-3 h-3 text-emerald-600" />
                    <span className="text-xs text-emerald-600 font-medium">{stat.change}</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'hsl(160, 85%, 90%)', color: 'hsl(160, 85%, 35%)' }}>
                  {stat.icon}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart - Conversations by Channel */}
        <Card className={cn(GLASS_CARD)}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Conversations by Channel</CardTitle>
            <CardDescription className="text-xs">Distribution across all channels today</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={CHANNEL_BAR_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <RechartsTooltip contentStyle={{ borderRadius: '12px', border: '1px solid rgba(255,255,255,0.18)', backdropFilter: 'blur(16px)' }} />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {CHANNEL_BAR_DATA.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Line Chart - Daily Volume Trend */}
        <Card className={cn(GLASS_CARD)}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Daily Volume Trend</CardTitle>
            <CardDescription className="text-xs">7-day conversation volume</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={DAILY_TREND_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <RechartsTooltip contentStyle={{ borderRadius: '12px', border: '1px solid rgba(255,255,255,0.18)' }} />
                <Line type="monotone" dataKey="conversations" stroke="hsl(160, 85%, 35%)" strokeWidth={2} dot={{ r: 4, fill: 'hsl(160, 85%, 35%)' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart - Query Categories */}
        <Card className={cn(GLASS_CARD)}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Top Query Categories</CardTitle>
            <CardDescription className="text-xs">Breakdown by topic type</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={CATEGORY_PIE_DATA} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={{ stroke: '#9ca3af' }}>
                  {CATEGORY_PIE_DATA.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip contentStyle={{ borderRadius: '12px', border: '1px solid rgba(255,255,255,0.18)' }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Resolution Rate Progress */}
        <Card className={cn(GLASS_CARD)}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Resolution Metrics</CardTitle>
            <CardDescription className="text-xs">Performance breakdown</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-600">First Contact Resolution</span>
                <span className="font-medium text-gray-900">87%</span>
              </div>
              <Progress value={87} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-600">Customer Satisfaction</span>
                <span className="font-medium text-gray-900">92%</span>
              </div>
              <Progress value={92} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-600">Agent Confidence (High)</span>
                <span className="font-medium text-gray-900">78%</span>
              </div>
              <Progress value={78} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-600">Auto-Resolution Rate</span>
                <span className="font-medium text-gray-900">65%</span>
              </div>
              <Progress value={65} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-600">Escalation Rate</span>
                <span className="font-medium text-gray-900">8%</span>
              </div>
              <Progress value={8} className="h-2" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// ============================================================================
// KNOWLEDGE BASE SCREEN
// ============================================================================

function KnowledgeBaseScreen() {
  const [documents, setDocuments] = useState<Array<{ fileName: string; fileType?: string; status?: string; uploadedAt?: string }>>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [crawling, setCrawling] = useState(false)
  const [crawlUrl, setCrawlUrl] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const fetchDocs = useCallback(async () => {
    setLoading(true)
    try {
      const result = await getDocuments(RAG_ID)
      if (result.success && Array.isArray(result.documents)) {
        setDocuments(result.documents)
      }
    } catch {
      // Silently handle
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDocs()
  }, [fetchDocs])

  const handleFileUpload = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files)
    if (fileArray.length === 0) return

    setUploading(true)
    setStatusMessage(null)

    let successCount = 0
    let failCount = 0

    for (const file of fileArray) {
      try {
        const result = await uploadAndTrainDocument(RAG_ID, file)
        if (result.success) {
          successCount++
        } else {
          failCount++
        }
      } catch {
        failCount++
      }
    }

    setUploading(false)
    if (successCount > 0) {
      setStatusMessage({ type: 'success', text: `${successCount} file(s) uploaded successfully${failCount > 0 ? `, ${failCount} failed` : ''}` })
    } else {
      setStatusMessage({ type: 'error', text: 'Failed to upload files. Supported formats: PDF, DOCX, TXT' })
    }
    await fetchDocs()
  }, [fetchDocs])

  const handleCrawl = useCallback(async () => {
    if (!crawlUrl.trim()) return
    setCrawling(true)
    setStatusMessage(null)
    try {
      const result = await crawlWebsite(RAG_ID, crawlUrl.trim())
      if (result.success) {
        setStatusMessage({ type: 'success', text: 'Website crawled and indexed successfully' })
        setCrawlUrl('')
        await fetchDocs()
      } else {
        setStatusMessage({ type: 'error', text: result.error || 'Failed to crawl website' })
      }
    } catch {
      setStatusMessage({ type: 'error', text: 'Failed to crawl website' })
    } finally {
      setCrawling(false)
    }
  }, [crawlUrl, fetchDocs])

  const handleDelete = useCallback(async (fileName: string) => {
    try {
      const result = await deleteDocuments(RAG_ID, [fileName])
      if (result.success) {
        setDocuments((prev) => prev.filter((d) => d.fileName !== fileName))
        setStatusMessage({ type: 'success', text: `"${fileName}" deleted successfully` })
      } else {
        setStatusMessage({ type: 'error', text: result.error || 'Failed to delete document' })
      }
    } catch {
      setStatusMessage({ type: 'error', text: 'Failed to delete document' })
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files)
    }
  }, [handleFileUpload])

  return (
    <div className="p-6 space-y-6">
      {/* Status Message */}
      {statusMessage && (
        <div className={cn('flex items-center gap-2 p-3 rounded-xl text-sm', statusMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200')}>
          {statusMessage.type === 'success' ? <HiCheckCircle className="w-4 h-4" /> : <HiExclamationCircle className="w-4 h-4" />}
          {statusMessage.text}
          <button onClick={() => setStatusMessage(null)} className="ml-auto">
            <HiXCircle className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* File Upload */}
        <Card className={cn(GLASS_CARD)}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <HiArrowUpTray className="w-4 h-4" /> Upload Documents
            </CardTitle>
            <CardDescription className="text-xs">Drag and drop files or click to browse. Supported: PDF, DOCX, TXT</CardDescription>
          </CardHeader>
          <CardContent>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200',
                dragOver ? 'border-emerald-400 bg-emerald-50/50' : 'border-gray-200 hover:border-emerald-300 hover:bg-emerald-50/30',
                uploading ? 'pointer-events-none opacity-60' : ''
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".pdf,.docx,.txt"
                multiple
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleFileUpload(e.target.files)
                    e.target.value = ''
                  }
                }}
              />
              {uploading ? (
                <div className="space-y-2">
                  <HiArrowPath className="w-8 h-8 mx-auto text-emerald-500 animate-spin" />
                  <p className="text-sm text-gray-600">Uploading and indexing...</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <HiArrowUpTray className="w-8 h-8 mx-auto text-gray-400" />
                  <p className="text-sm text-gray-600">Drop files here or click to browse</p>
                  <p className="text-xs text-gray-400">PDF, DOCX, TXT up to 10MB each</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Website Crawl */}
        <Card className={cn(GLASS_CARD)}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <HiGlobeAlt className="w-4 h-4" /> Crawl Website
            </CardTitle>
            <CardDescription className="text-xs">Enter a URL to crawl and index its content into the knowledge base</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="https://example.com/docs"
                value={crawlUrl}
                onChange={(e) => setCrawlUrl(e.target.value)}
                disabled={crawling}
                className="flex-1 bg-white/60 border-white/30 rounded-xl"
              />
              <Button
                onClick={handleCrawl}
                disabled={!crawlUrl.trim() || crawling}
                className="rounded-xl gap-2"
                style={{ background: 'hsl(160, 85%, 35%)' }}
              >
                {crawling ? <HiArrowPath className="w-4 h-4 animate-spin" /> : <HiGlobeAlt className="w-4 h-4" />}
                Crawl
              </Button>
            </div>
            <div className="bg-gray-50/50 rounded-xl p-4">
              <div className="flex items-start gap-2">
                <HiInformationCircle className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="text-xs text-gray-500 space-y-1">
                  <p>The crawler will extract text content from the provided URL and index it for the AI agents to reference.</p>
                  <p>Best results with documentation pages, help articles, and FAQ pages.</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Document List */}
      <Card className={cn(GLASS_CARD)}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <HiDocumentText className="w-4 h-4" /> Indexed Documents
            </CardTitle>
            <Button variant="outline" size="sm" onClick={fetchDocs} disabled={loading} className="rounded-xl gap-2 text-xs">
              <HiArrowPath className={cn('w-3 h-3', loading ? 'animate-spin' : '')} /> Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading && documents.length === 0 ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="w-8 h-8 rounded-lg" />
                  <div className="flex-1 space-y-1">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              ))}
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-12">
              <HiDocumentText className="w-10 h-10 mx-auto text-gray-300 mb-3" />
              <p className="text-sm text-gray-500">No documents indexed yet</p>
              <p className="text-xs text-gray-400 mt-1">Upload files or crawl a website to get started</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">File Name</TableHead>
                  <TableHead className="text-xs">Type</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {documents.map((doc, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="text-xs text-gray-700 font-medium">{doc.fileName}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-[10px]">{doc.fileType || 'unknown'}</Badge>
                    </TableCell>
                    <TableCell>
                      <span className={cn('text-[10px] px-2 py-0.5 rounded-full font-medium', doc.status === 'active' ? 'bg-emerald-100 text-emerald-700' : doc.status === 'processing' ? 'bg-amber-100 text-amber-700' : doc.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600')}>
                        {doc.status || 'indexed'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(doc.fileName)}
                        className="rounded-xl h-8 w-8 text-gray-400 hover:text-red-600"
                      >
                        <HiTrash className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================================
// AGENT STATUS COMPONENT
// ============================================================================

function AgentStatusPanel({ activeAgentId, liveStatus }: {
  activeAgentId: string | null
  liveStatus?: {
    isConnected: boolean
    isProcessing: boolean
    lastThinkingMessage: string | null
    eventCount: number
    activeAgentName: string | null
  }
}) {
  const agents = [
    { id: CHAT_AGENT_ID, name: 'Chat Support Agent', purpose: 'Handles text-based customer interactions across chat, WhatsApp, and email', type: 'JSON' },
    { id: VOICE_AGENT_ID, name: 'Voice Support Agent', purpose: 'Handles inbound phone/voice customer interactions with speech-to-speech', type: 'Voice' },
  ]

  return (
    <Card className={cn(GLASS_CARD, 'mx-6 mb-6')}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FiActivity className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-semibold text-gray-700">Agent Status</span>
          </div>
          {liveStatus && liveStatus.isConnected && (
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] text-emerald-600 font-medium">WebSocket Connected</span>
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {agents.map((agent) => {
            const isActive = activeAgentId === agent.id
            const isLiveAgent = liveStatus?.isProcessing && isActive

            return (
              <div key={agent.id} className={cn('flex items-center gap-3 p-3 rounded-xl border transition-all duration-200', isLiveAgent ? 'border-emerald-400 bg-emerald-50/70 shadow-sm' : isActive ? 'border-emerald-300 bg-emerald-50/50' : 'border-gray-100 bg-white/30')}>
                <div className={cn('w-2 h-2 rounded-full flex-shrink-0', isLiveAgent ? 'bg-emerald-500 animate-pulse' : isActive ? 'bg-emerald-400' : 'bg-gray-300')} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-medium text-gray-900 truncate">{agent.name}</p>
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0">{agent.type}</Badge>
                    {isLiveAgent && (
                      <Badge className="bg-emerald-100 text-emerald-700 text-[8px] px-1.5 py-0 hover:bg-emerald-100 animate-pulse">
                        Processing
                      </Badge>
                    )}
                  </div>
                  {isLiveAgent && liveStatus?.lastThinkingMessage ? (
                    <p className="text-[10px] text-emerald-600 truncate mt-0.5">{liveStatus.lastThinkingMessage}</p>
                  ) : (
                    <p className="text-[10px] text-gray-500 truncate">{agent.purpose}</p>
                  )}
                  {isLiveAgent && liveStatus && liveStatus.eventCount > 0 && (
                    <div className="flex items-center gap-1 mt-1">
                      <HiSignal className="w-3 h-3 text-emerald-500" />
                      <span className="text-[9px] text-emerald-500">{liveStatus.eventCount} events</span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// MAIN PAGE
// ============================================================================

export default function Page() {
  const [activeNav, setActiveNav] = useState<NavSection>('chat')
  const [sampleData, setSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [agentLiveStatus, setAgentLiveStatus] = useState<AgentLiveStatus | undefined>(undefined)

  const handleLiveStatusChange = useCallback((status: AgentLiveStatus) => {
    setAgentLiveStatus(status)
  }, [])

  // Track active agent based on current section
  useEffect(() => {
    if (activeNav === 'chat') {
      setActiveAgentId(CHAT_AGENT_ID)
    } else if (activeNav === 'voice') {
      setActiveAgentId(VOICE_AGENT_ID)
    } else {
      setActiveAgentId(null)
    }
  }, [activeNav])

  return (
    <div className="flex h-screen overflow-hidden font-sans" style={{ background: PAGE_BG }}>
      {/* Mobile sidebar toggle */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className={cn('fixed top-4 left-4 z-50 p-2 rounded-xl lg:hidden', GLASS_CARD)}
      >
        <HiChatBubbleLeftRight className="w-5 h-5 text-gray-700" />
      </button>

      {/* Sidebar */}
      <div className={cn('flex-shrink-0 z-40 transition-all duration-300', sidebarOpen ? 'translate-x-0' : '-translate-x-full', 'lg:translate-x-0 fixed lg:relative h-full')}>
        <AppSidebar activeNav={activeNav} setActiveNav={(n) => { setActiveNav(n); if (window.innerWidth < 1024) setSidebarOpen(false) }} />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <AppHeader activeNav={activeNav} sampleData={sampleData} />
          </div>
          <div className="flex items-center gap-2 pr-6 h-16 border-b border-white/[0.18] bg-white/50 backdrop-blur-[12px]">
            <Label htmlFor="sample-toggle" className="text-xs text-gray-500">Sample Data</Label>
            <Switch
              id="sample-toggle"
              checked={sampleData}
              onCheckedChange={setSampleData}
            />
          </div>
        </div>

        {/* Screen Content */}
        <div className="flex-1 overflow-y-auto">
          {activeNav === 'chat' && <ChatConsoleScreen sampleData={sampleData} onLiveStatusChange={handleLiveStatusChange} />}
          {activeNav === 'voice' && <VoiceCallScreen sampleData={sampleData} />}
          {activeNav === 'analytics' && <AnalyticsScreen sampleData={sampleData} />}
          {activeNav === 'kb' && <KnowledgeBaseScreen />}

          {/* Agent Status */}
          <AgentStatusPanel activeAgentId={activeAgentId} liveStatus={activeNav === 'chat' ? agentLiveStatus : undefined} />
        </div>
      </div>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  )
}
