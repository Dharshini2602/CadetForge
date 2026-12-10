import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'

const SRT_SITUATIONS = [
  'You are on your way to an important exam and witness a road accident with an injured cyclist. You will...',
  'While leading a college trek, one of your teammates sprains their ankle badly 5 km from the base camp. You will...',
  'You notice a fire starting in the electrical panel of your hostel corridor at night. You will...',
  'You are appointed team leader for a project, but two key members refuse to cooperate with each other. You will...',
  'You are traveling by train to your SSB center and realize your wallet with cash and ID is missing. You will...',
  'During a group discussion, another candidate constantly interrupts you and speaks aggressively. You will...',
  'You find out a close friend is planning to cheat in the final semester examination. You will...',
  'Heavy rain floods the main road just hours before an event you are organizing. You will...',
  'Your junior approaches you saying they are being ragged by seniors in the hostel. You will...',
  'You are alone at home and hear someone trying to break open the back door late at night. You will...',
  'You are assigned a critical task with a tight deadline, and your laptop crashes with unsaved work. You will...',
  'While swimming with friends at a river, one of them starts getting pulled by a strong current. You will...',
  'Your superior gives you an order that you believe has a major tactical flaw. You will...',
  'You reach the railway station and find your train to the interview is cancelled. You will...',
  'During a community blood donation camp you organized, the medical team is delayed by two hours and donors are leaving. You will...'
]

const TOTAL_TIME_SECONDS = 450

export default function SrtSimulator({ userId }) {
  const [phase, setPhase] = useState('idle')
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME_SECONDS)
  const [answers, setAnswers] = useState(Array(SRT_SITUATIONS.length).fill(''))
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
      .eq('test_type', 'SRT')
      .order('created_at', { ascending: false })
      .limit(5)

    if (data) setPastAttempts(data)
  }

  useEffect(() => {
    if (phase !== 'running') return
    if (timeLeft === 0) {
      handleSubmit()
      return
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000)
    return () => clearTimeout(timer)
  }, [phase, timeLeft])

  function startTest() {
    setAnswers(Array(SRT_SITUATIONS.length).fill(''))
    setTimeLeft(TOTAL_TIME_SECONDS)
    setSaveStatus('')
    setPhase('running')
  }

  function handleAnswerChange(index, value) {
    const updated = [...answers]
    updated[index] = value
    setAnswers(updated)
  }

  async function handleSubmit() {
    setPhase('finished')
    setSaveStatus('Saving attempt...')

    const formattedResponses = SRT_SITUATIONS.map((situation, idx) => ({
      situation,
      reaction: answers[idx].trim() || '(Skipped)'
    }))

    const completedCount = formattedResponses.filter((r) => r.reaction !== '(Skipped)').length

    const { error } = await supabase.from('test_attempts').insert({
      user_id: userId,
      test_type: 'SRT',
      responses: formattedResponses,
      completed_count: completedCount
    })

    if (error) {
      setSaveStatus(`Error: ${error.message}`)
    } else {
      setSaveStatus('Attempt saved to database!')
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
          <h2 className="text-lg font-semibold mb-1">Situation Reaction Test (SRT)</h2>
          <p className="text-xs text-slate-400 mb-6">
            {SRT_SITUATIONS.length} real-world SSB situations in 7 minutes 30 seconds (30 seconds per situation). Write short, practical, action-oriented reactions.
          </p>
          <button
            onClick={startTest}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition"
          >
            Start SRT Drill
          </button>
        </div>

        {pastAttempts.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h3 className="text-sm font-semibold text-slate-300 mb-3">Recent SRT Attempts</h3>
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

  if (phase === 'running') {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="sticky top-0 bg-slate-900/95 backdrop-blur border-b border-slate-800 pb-4 mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">SRT Active Drill</h2>
            <p className="text-xs text-slate-400">Keep responses brief and decisive.</p>
          </div>
          <div className="flex items-center gap-4">
            <span className={`font-mono text-lg font-bold ${timeLeft <= 60 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {formatTime(timeLeft)}
            </span>
            <button
              onClick={handleSubmit}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium px-4 py-2 rounded-lg"
            >
              Submit Early
            </button>
          </div>
        </div>

        <div className="space-y-5">
          {SRT_SITUATIONS.map((sit, idx) => (
            <div key={idx} className="bg-slate-950 border border-slate-800 rounded-lg p-4">
              <p className="text-sm text-slate-200 mb-2">
                <span className="font-bold text-emerald-400 mr-2">{idx + 1}.</span>
                {sit}
              </p>
              <input
                type="text"
                value={answers[idx]}
                onChange={(e) => handleAnswerChange(idx, e.target.value)}
                placeholder="Write your immediate action..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">SRT Complete</h2>
        <span className="text-xs text-emerald-400">{saveStatus}</span>
      </div>

      <div className="space-y-3 mb-6">
        {SRT_SITUATIONS.map((sit, idx) => (
          <div key={idx} className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm">
            <p className="text-xs text-slate-400 mb-1">{idx + 1}. {sit}</p>
            <p className="text-emerald-300">{answers[idx].trim() || '(Skipped)'}</p>
          </div>
        ))}
      </div>

      <button
        onClick={() => setPhase('idle')}
        className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-2 rounded-lg text-sm"
      >
        Back to SRT Home
      </button>
    </div>
  )
}