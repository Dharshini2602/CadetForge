import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'

const WAT_WORDS = [
  'LEADER', 'RISK', 'FAILURE', 'TEAM', 'DISCIPLINE',
  'PRESSURE', 'INITIATIVE', 'COURAGE', 'CONFLICT', 'RESPONSIBILITY',
  'FEAR', 'ENEMY', 'COMMAND', 'OBEY', 'FRIEND',
  'DIFFICULT', 'IMPOSSIBLE', 'DUTY', 'SACRIFICE', 'HONESTY',
  'MISTAKE', 'ANGER', 'LONELY', 'CROWD', 'DANGER',
  'VICTORY', 'DEFEAT', 'TIME', 'MONEY', 'FAMILY',
  'COUNTRY', 'BORDER', 'WEAPON', 'PEACE', 'WAR',
  'TRUST', 'BETRAYAL', 'EFFORT', 'LUCK', 'DREAM',
  'GOAL', 'CHALLENGE', 'WEAKNESS', 'STRENGTH', 'HELP',
  'CRITICISM', 'DELAY', 'DECISION', 'ORDER', 'RESPECT',
  'LOYALTY', 'PATIENCE', 'FOCUS', 'ENERGY', 'HABIT',
  'CHANGE', 'FUTURE', 'PAST', 'TRUTH', 'CHARACTER'
]

export default function WatSimulator({ userId }) {
  const [phase, setPhase] = useState('idle') // 'idle' | 'running' | 'finished'
  const [currentIndex, setCurrentIndex] = useState(0)
  const [timeLeft, setTimeLeft] = useState(15)
  const [input, setInput] = useState('')
  const [responses, setResponses] = useState([])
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
      .eq('test_type', 'WAT')
      .order('created_at', { ascending: false })
      .limit(5)

    if (data) setPastAttempts(data)
  }

  // Countdown timer
  useEffect(() => {
    if (phase !== 'running') return

    if (timeLeft === 0) {
      handleNextWord()
      return
    }

    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000)
    return () => clearTimeout(timer)
  }, [phase, timeLeft])

  function startTest() {
    setResponses([])
    setCurrentIndex(0)
    setTimeLeft(15)
    setInput('')
    setSaveStatus('')
    setPhase('running')
  }

  async function handleNextWord() {
    const updatedResponses = [
      ...responses,
      { word: WAT_WORDS[currentIndex], sentence: input.trim() || '(Skipped)' }
    ]
    setResponses(updatedResponses)
    setInput('')

    if (currentIndex + 1 < WAT_WORDS.length) {
      setCurrentIndex((i) => i + 1)
      setTimeLeft(15)
    } else {
      setPhase('finished')
      await saveAttempt(updatedResponses)
    }
  }

  async function saveAttempt(finalResponses) {
    setSaveStatus('Saving attempt...')
    const completedCount = finalResponses.filter((r) => r.sentence !== '(Skipped)').length

    const { error } = await supabase.from('test_attempts').insert({
      user_id: userId,
      test_type: 'WAT',
      responses: finalResponses,
      completed_count: completedCount
    })

    if (error) {
      setSaveStatus(`Error: ${error.message}`)
    } else {
      setSaveStatus('Attempt saved to database!')
      fetchPastAttempts()
    }
  }

  // SCREEN 1: Start Screen & Past Attempts
  if (phase === 'idle') {
    return (
      <div className="space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold mb-1">Word Association Test (WAT)</h2>
          <p className="text-xs text-slate-400 mb-6">
            You will see {WAT_WORDS.length} words for 15 seconds each. Type the first positive, action-oriented sentence that comes to mind.
          </p>
          <button
            onClick={startTest}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition"
          >
            Start 15-Second WAT
          </button>
        </div>

        {pastAttempts.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h3 className="text-sm font-semibold text-slate-300 mb-3">Recent WAT Attempts</h3>
            <div className="space-y-2">
              {pastAttempts.map((attempt) => (
                <div
                  key={attempt.id}
                  className="flex items-center justify-between text-xs bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5"
                >
                  <span className="text-slate-300">
                    {new Date(attempt.created_at).toLocaleString()}
                  </span>
                  <span className="text-emerald-400 font-medium">
                    {attempt.completed_count} / {attempt.responses.length} answered
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // SCREEN 2: Active 15-Second Test
  if (phase === 'running') {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-8">
          <span>Word {currentIndex + 1} of {WAT_WORDS.length}</span>
          <span className={`font-mono text-base font-bold ${timeLeft <= 5 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {timeLeft}s
          </span>
        </div>

        <h2 className="text-4xl font-bold tracking-widest text-white my-8">
          {WAT_WORDS[currentIndex]}
        </h2>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleNextWord()
          }}
          className="max-w-xl mx-auto space-y-4"
        >
          <input
            type="text"
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your sentence and press Enter..."
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-5 py-2 rounded-lg text-xs"
          >
            Next Word →
          </button>
        </form>
      </div>
    )
  }

  // SCREEN 3: Results Summary
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">WAT Complete</h2>
        <span className="text-xs text-emerald-400">{saveStatus}</span>
      </div>

      <div className="space-y-2 mb-6">
        {responses.map((item, idx) => (
          <div key={idx} className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm">
            <span className="font-bold text-emerald-400 mr-2">{idx + 1}. {item.word}:</span>
            <span className="text-slate-200">{item.sentence}</span>
          </div>
        ))}
      </div>

      <button
        onClick={() => setPhase('idle')}
        className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-2 rounded-lg text-sm"
      >
        Back to WAT Home
      </button>
    </div>
  )
}