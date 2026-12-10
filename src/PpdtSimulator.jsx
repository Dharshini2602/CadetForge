import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'

const PPDT_SCENES = [
  {
    id: 1,
    title: 'Scene 1 — Field Coordination',
    imageUrl: 'https://picsum.photos/seed/ssb-field-1/800/450?grayscale'
  },
  {
    id: 2,
    title: 'Scene 2 — Group Discussion',
    imageUrl: 'https://picsum.photos/seed/ssb-team-2/800/450?grayscale'
  },
  {
    id: 3,
    title: 'Scene 3 — Outdoor Challenge',
    imageUrl: 'https://picsum.photos/seed/ssb-trek-3/800/450?grayscale'
  },
  {
    id: 4,
    title: 'Scene 4 — Community Action',
    imageUrl: 'https://picsum.photos/seed/ssb-help-4/800/450?grayscale'
  }
]

const VIEW_TIME = 30
const WRITE_TIME = 240

export default function PpdtSimulator({ userId }) {
  const [phase, setPhase] = useState('idle')
  const [selectedScene, setSelectedScene] = useState(PPDT_SCENES[0])
  const [timeLeft, setTimeLeft] = useState(VIEW_TIME)

  const [characters, setCharacters] = useState('')
  const [action, setAction] = useState('')
  const [story, setStory] = useState('')

  const [saveStatus, setSaveStatus] = useState('')
  const [pastAttempts, setPastAttempts] = useState([])

  useEffect(() => {
    fetchPastAttempts()
  }, [])

  async function fetchPastAttempts() {
    const { data } = await supabase
      .from('test_attempts')
      .select('*')
      .eq('user_id', userId)
      .eq('test_type', 'PPDT')
      .order('created_at', { ascending: false })
      .limit(5)

    if (data) setPastAttempts(data)
  }

  useEffect(() => {
    if (phase !== 'viewing' && phase !== 'writing') return

    if (timeLeft === 0) {
      if (phase === 'viewing') {
        setPhase('writing')
        setTimeLeft(WRITE_TIME)
      } else {
        handleSubmit()
      }
      return
    }

    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000)
    return () => clearTimeout(timer)
  }, [phase, timeLeft])

  function startTest(scene) {
    setSelectedScene(scene)
    setCharacters('')
    setAction('')
    setStory('')
    setSaveStatus('')
    setTimeLeft(VIEW_TIME)
    setPhase('viewing')
  }

  async function handleSubmit() {
    setPhase('finished')
    setSaveStatus('Saving story...')

    const wordCount = story.trim() ? story.trim().split(/\s+/).length : 0

    const responsePayload = [
      {
        scene: selectedScene.title,
        characters: characters.trim() || 'Not specified',
        action: action.trim() || 'Not specified',
        story: story.trim() || '(No story written)',
        word_count: wordCount
      }
    ]

    const { error } = await supabase.from('test_attempts').insert({
      user_id: userId,
      test_type: 'PPDT',
      responses: responsePayload,
      completed_count: wordCount
    })

    if (error) {
      setSaveStatus(`Error: ${error.message}`)
    } else {
      setSaveStatus('Story saved to database!')
      fetchPastAttempts()
    }
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  if (phase === 'idle') {
    return (
      <div className="space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold mb-1">PP&amp;DT / TAT Simulator</h2>
          <p className="text-xs text-slate-400 mb-6">
            Observe a hazy black-and-white picture for 30 seconds, then write a structured story (Past, Present, Future) in 4 minutes.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PPDT_SCENES.map((scene) => (
              <button
                key={scene.id}
                onClick={() => startTest(scene)}
                className="text-left bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg p-4 transition"
              >
                <p className="text-sm font-medium text-emerald-400">{scene.title}</p>
                <p className="text-xs text-slate-400 mt-1">30s View → 4m Write</p>
              </button>
            ))}
          </div>
        </div>

        {pastAttempts.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h3 className="text-sm font-semibold text-slate-300 mb-3">Recent PP&amp;DT / TAT Stories</h3>
            <div className="space-y-2">
              {pastAttempts.map((attempt) => (
                <div
                  key={attempt.id}
                  className="flex items-center justify-between text-xs bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5"
                >
                  <span className="text-slate-300">
                    {attempt.responses?.[0]?.scene || 'PP&DT'} — {new Date(attempt.created_at).toLocaleDateString()}
                  </span>
                  <span className="text-emerald-400 font-medium">
                    {attempt.completed_count} words
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  if (phase === 'viewing') {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-4">
          <span>Observe Carefully — {selectedScene.title}</span>
          <span className={`font-mono text-base font-bold ${timeLeft <= 10 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {timeLeft}s
          </span>
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-950 mb-4">
          <img
            src={selectedScene.imageUrl}
            alt="PPDT Practice Scene"
            className="w-full max-h-96 object-cover grayscale blur-[1px] contrast-125"
          />
        </div>

        <button
          onClick={() => {
            setPhase('writing')
            setTimeLeft(WRITE_TIME)
          }}
          className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg"
        >
          Skip to Writing →
        </button>
      </div>
    )
  }

  if (phase === 'writing') {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
          <div>
            <h2 className="text-base font-semibold">Write Your Story</h2>
            <p className="text-xs text-slate-400">Cover what led to the scene, what is happening, and the outcome.</p>
          </div>
          <span className={`font-mono text-lg font-bold ${timeLeft <= 30 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {formatTime(timeLeft)}
          </span>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Main Character (Age, Sex, Mood)</label>
              <input
                type="text"
                value={characters}
                onChange={(e) => setCharacters(e.target.value)}
                placeholder="e.g., Female, 22, Positive (+)"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Action / Theme</label>
              <input
                type="text"
                value={action}
                onChange={(e) => setAction(e.target.value)}
                placeholder="e.g., Organizing a village flood relief camp"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Story (Aim for 100–120 words)</label>
            <textarea
              rows="8"
              autoFocus
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="Write your story here..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            onClick={handleSubmit}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-2 rounded-lg text-sm transition"
          >
            Submit Story
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Story Submitted</h2>
        <span className="text-xs text-emerald-400">{saveStatus}</span>
      </div>

      <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-2 text-sm mb-6">
        <p><span className="text-slate-400">Character:</span> {characters || 'Not specified'}</p>
        <p><span className="text-slate-400">Action:</span> {action || 'Not specified'}</p>
        <p className="text-slate-200 whitespace-pre-wrap pt-2 border-t border-slate-800">
          {story || '(No story written)'}
        </p>
      </div>

      <button
        onClick={() => setPhase('idle')}
        className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-2 rounded-lg text-sm"
      >
        Back to PP&amp;DT Home
      </button>
    </div>
  )
}