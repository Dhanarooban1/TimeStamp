import { useEffect, useRef, useState } from 'react'
import './App.css'
import Header from './components/Header'
import VideoBar from './components/VideoBar'
import SearchSection from './components/SearchSection'
import ApiSection from './components/ApiSection'
import Feedback from './components/Feedback'
import ResultsSection from './components/ResultsSection'
import EmptyState from './components/EmptyState'
import UpgradeBanner from './components/UpgradeBanner'
import { formatSeconds } from './utils/formatSeconds'

const FREE_LIMIT = 5
const STORAGE_KEYS = {
  apiKey: 'tm_apiKey',
  usage: 'tm_usage',
  isPro: 'tm_isPro',
}

function App() {
  const [currentVideoId, setCurrentVideoId] = useState(null)
  const [currentVideoTitle, setCurrentVideoTitle] = useState('No YouTube video detected')
  const [isVideoActive, setIsVideoActive] = useState(false)
  const [question, setQuestion] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [showApiSection, setShowApiSection] = useState(false)
  const [usage, setUsage] = useState(0)
  const [isPro, setIsPro] = useState(false)
  const [results, setResults] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [showUpgradeBanner, setShowUpgradeBanner] = useState(false)
  const feedbackTimerRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    async function init() {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })

        if (tab?.url?.includes('youtube.com/watch')) {
          const url = new URL(tab.url)

          if (!cancelled) {
            setCurrentVideoId(url.searchParams.get('v'))
            setCurrentVideoTitle(tab.title?.replace(' - YouTube', '') || 'YouTube Video')
            setIsVideoActive(true)
          }
        }

        const stored = await chrome.storage.local.get([
          STORAGE_KEYS.apiKey,
          STORAGE_KEYS.usage,
          STORAGE_KEYS.isPro,
        ])

        if (cancelled) {
          return
        }

        const storedApiKey = stored[STORAGE_KEYS.apiKey] || ''
        setApiKey(storedApiKey)
        setShowApiSection(!storedApiKey)
        setUsage(stored[STORAGE_KEYS.usage] || 0)
        setIsPro(Boolean(stored[STORAGE_KEYS.isPro]))
      } catch (error) {
        if (!cancelled) {
          setFeedback({ type: 'error', text: error.message || 'Failed to initialize the popup.' })
        }
      }
    }

    init()

    return () => {
      cancelled = true

      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current)
      }
    }
  }, [])

  const canSearch = Boolean(question.trim() && currentVideoId && !isLoading)

  function setFeedbackMessage(type, text) {
    setFeedback({ type, text })

    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current)
    }

    feedbackTimerRef.current = setTimeout(() => {
      setFeedback(null)
    }, 2500)
  }

  async function handleSaveApiKey() {
    const key = apiKey.trim()
    if (!key) {
      return
    }

    await chrome.storage.local.set({ [STORAGE_KEYS.apiKey]: key })
    setShowApiSection(false)
    setFeedbackMessage('success', 'API key saved!')
  }

  async function getTranscript(videoId) {
    return new Promise((resolve, reject) => {
      chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        if (!tab?.id) {
          reject(new Error('Could not find the active YouTube tab.'))
          return
        }

        chrome.tabs.sendMessage(tab.id, { action: 'getTranscript', videoId }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error('Could not connect to YouTube page. Please refresh and try again.'))
            return
          }

          if (response?.error) {
            reject(new Error(response.error))
            return
          }

          resolve(response?.transcript || [])
        })
      })
    })
  }

  async function findTimestampsWithAI(transcript, currentQuestion, currentApiKey) {
    const transcriptText = transcript
      .map((segment) => `[${formatSeconds(segment.start)}] ${segment.text}`)
      .join('\n')

    const condensed =
      transcriptText.length > 12000 ? `${transcriptText.slice(0, 12000)}\n...[transcript truncated]` : transcriptText

    const prompt = `You are a video timestamp expert. Given the transcript below (with timestamps), find the most relevant moments that answer the user's question.

Video transcript:
${condensed}

User question: "${currentQuestion}"

Return a JSON array of 2-4 most relevant timestamps. Each object must have:
- "start": start time in seconds (number)
- "end": end time in seconds (number)
- "explanation": 1-2 sentence explanation of why this segment answers the question
- "relevance": relevance score 1-10 (number)
- "excerpt": a short direct quote from the transcript at that moment (max 15 words)

Return ONLY valid JSON array, no markdown, no extra text.`

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${currentApiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 800,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))

      if (response.status === 401) {
        throw new Error('Invalid API key. Please check your OpenAI API key.')
      }

      if (response.status === 429) {
        throw new Error('Rate limit reached. Please wait a moment and try again.')
      }

      throw new Error(errorData.error?.message || `API error (${response.status})`)
    }

    const data = await response.json()
    const raw = data.choices?.[0]?.message?.content?.trim()

    let parsedResults
    try {
      parsedResults = JSON.parse(raw.replace(/```json|```/g, '').trim())
    } catch {
      throw new Error('Could not parse AI response. Please try again.')
    }

    if (!Array.isArray(parsedResults) || parsedResults.length === 0) {
      throw new Error('No relevant timestamps found for your question.')
    }

    return parsedResults.sort((left, right) => right.relevance - left.relevance)
  }

  function jumpToTimestamp(seconds) {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
      if (!tab?.id) {
        return
      }

      chrome.tabs.sendMessage(tab.id, { action: 'seekTo', seconds })
    })
  }

  async function handleFindTimestamps() {
    if (isLoading || !currentVideoId || !question.trim()) {
      return
    }

    const stored = await chrome.storage.local.get([
      STORAGE_KEYS.apiKey,
      STORAGE_KEYS.usage,
      STORAGE_KEYS.isPro,
    ])

    const currentUsage = stored[STORAGE_KEYS.usage] || 0
    const proStatus = Boolean(stored[STORAGE_KEYS.isPro])
    const savedApiKey = stored[STORAGE_KEYS.apiKey] || apiKey.trim()

    if (!proStatus && currentUsage >= FREE_LIMIT) {
      setShowUpgradeBanner(true)
      return
    }

    if (!savedApiKey) {
      setShowApiSection(true)
      setFeedback({ type: 'error', text: 'Please enter your OpenAI API key first.' })
      return
    }

    const promptQuestion = question.trim()
    setIsLoading(true)
    setShowUpgradeBanner(false)
    setFeedback(null)
    setResults([])

    try {
      const transcript = await getTranscript(currentVideoId)

      if (!transcript || transcript.length === 0) {
        throw new Error('Could not generate a transcript for this video.')
      }

      const aiResults = await findTimestampsWithAI(transcript, promptQuestion, savedApiKey)

      if (!proStatus) {
        const nextUsage = currentUsage + 1
        await chrome.storage.local.set({ [STORAGE_KEYS.usage]: nextUsage })
        setUsage(nextUsage)

        if (nextUsage >= FREE_LIMIT) {
          setShowUpgradeBanner(true)
        }
      }

      setResults(aiResults)
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Something went wrong. Please try again.' })
    } finally {
      setIsLoading(false)
    }
  }

  function handleUpgrade() {
    chrome.tabs.create({ url: 'https://your-payment-link.lemonsqueezy.com' })
  }

  return (
    <div className="app">
      <Header isPro={isPro} usage={usage} freeLimit={FREE_LIMIT} />

      <VideoBar isVideoActive={isVideoActive} currentVideoTitle={currentVideoTitle} />

      <SearchSection
        question={question}
        setQuestion={setQuestion}
        onSearch={handleFindTimestamps}
        isLoading={isLoading}
        canSearch={canSearch}
      />

      {showApiSection ? (
        <ApiSection apiKey={apiKey} setApiKey={setApiKey} onSave={handleSaveApiKey} />
      ) : null}

      {feedback ? <Feedback feedback={feedback} /> : null}

      {results.length > 0 ? <ResultsSection results={results} jumpToTimestamp={jumpToTimestamp} /> : null}

      {!results.length && !feedback && !showUpgradeBanner ? <EmptyState /> : null}

      {showUpgradeBanner ? <UpgradeBanner handleUpgrade={handleUpgrade} /> : null}
    </div>
  )
}

export default App
